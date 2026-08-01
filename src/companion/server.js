import http from "node:http";
import { createDeepSeekAdapter, ProviderConfigurationError, ProviderRequestError } from "../adapters/deepseek.js";
import { createNativeCodexAdapter } from "../adapters/native-codex.js";
import { defaultModels } from "../core/catalog.js";
import { ProviderRegistry } from "../core/provider-registry.js";
import { routeTask } from "../core/router.js";

const MAX_BODY_BYTES = 256 * 1024;
const APPROVAL_HEADER = "x-command-center-approval";

function sendJson(response, status, payload, origin) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...(origin ? { "access-control-allow-origin": origin, vary: "origin" } : {}),
  });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("请求体过大"), { status: 413, code: "PAYLOAD_TOO_LARGE" });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("请求体必须是 JSON"), { status: 400, code: "INVALID_JSON" });
  }
}

function publicError(error) {
  if (error instanceof ProviderConfigurationError) return { status: 503, code: error.code, message: error.message };
  if (error instanceof ProviderRequestError) return { status: error.status >= 400 && error.status <= 599 ? error.status : 502, code: error.code, message: error.message };
  if (error instanceof TypeError || error instanceof RangeError) return { status: 400, code: "INVALID_REQUEST", message: error.message };
  return { status: error.status ?? 500, code: error.code ?? "INTERNAL_ERROR", message: error.status ? error.message : "本地伴侣服务发生错误" };
}

export function createCompanionServer({ config, fetchImpl } = {}) {
  if (!config) throw new TypeError("缺少伴侣服务配置");
  const registry = new ProviderRegistry();
  const deepseek = createDeepSeekAdapter({ ...config.deepseek, fetchImpl });
  const codex = createNativeCodexAdapter();
  registry.register(deepseek.descriptor, deepseek).register(codex.descriptor, codex);

  const providerStatus = () => ([
    { id: "deepseek", transport: "external-provider", status: deepseek.descriptor.configured ? "ready" : "missing-config", model: deepseek.descriptor.model },
    { id: "codex", transport: "native-codex", status: "native-only", model: null },
  ]);

  const server = http.createServer(async (request, response) => {
    const origin = request.headers.origin;
    const allowedOrigin = origin && config.allowedOrigins.includes(origin) ? origin : null;
    if (origin && !allowedOrigin) return sendJson(response, 403, { error: { code: "ORIGIN_DENIED", message: "该来源无权访问本地伴侣服务" } });
    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        ...(allowedOrigin ? { "access-control-allow-origin": allowedOrigin } : {}),
        "access-control-allow-methods": "GET,POST,OPTIONS",
        "access-control-allow-headers": `content-type,${APPROVAL_HEADER}`,
        ...(allowedOrigin ? { vary: "origin" } : {}),
      });
      return response.end();
    }

    const url = new URL(request.url, "http://127.0.0.1");
    try {
      if (request.method === "GET" && url.pathname === "/api/health") {
        return sendJson(response, 200, { status: "ok", service: "ai-project-command-center", version: "0.1.0", providers: providerStatus() }, allowedOrigin);
      }
      if (request.method === "GET" && url.pathname === "/api/providers") return sendJson(response, 200, { providers: providerStatus() }, allowedOrigin);
      if (request.method === "POST" && url.pathname === "/api/route") {
        const task = await readJson(request);
        const providerReady = new Map(providerStatus().map((item) => [item.id, item.status]));
        const models = defaultModels.map((model) => model.provider === "deepseek" ? { ...model, enabled: providerReady.get("deepseek") === "ready" } : model);
        return sendJson(response, 200, routeTask(task, { models }), allowedOrigin);
      }
      if (request.method === "POST" && url.pathname === "/api/providers/deepseek/invoke") {
        if (request.headers[APPROVAL_HEADER] !== "approved") {
          return sendJson(response, 428, { error: { code: "APPROVAL_REQUIRED", message: "实际模型调用会消耗额度，必须先获得用户明确批准" } }, allowedOrigin);
        }
        const body = await readJson(request);
        return sendJson(response, 200, await registry.invoke("deepseek", body), allowedOrigin);
      }
      if (request.method === "POST" && url.pathname === "/api/providers/codex/handoff") {
        const body = await readJson(request);
        return sendJson(response, 200, await registry.invoke("codex", body), allowedOrigin);
      }
      return sendJson(response, 404, { error: { code: "NOT_FOUND", message: "接口不存在" } }, allowedOrigin);
    } catch (error) {
      const safe = publicError(error);
      return sendJson(response, safe.status, { error: { code: safe.code, message: safe.message } }, allowedOrigin);
    }
  });

  return { server, registry, providerStatus };
}

export async function listenCompanion({ config, fetchImpl } = {}) {
  const runtime = createCompanionServer({ config, fetchImpl });
  await new Promise((resolve, reject) => {
    runtime.server.once("error", reject);
    runtime.server.listen(config.port, config.host, resolve);
  });
  return runtime;
}
