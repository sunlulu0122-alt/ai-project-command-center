import test from "node:test";
import assert from "node:assert/strict";
import { createCompanionServer } from "../src/companion/server.js";
import { readCompanionConfig } from "../src/companion/config.js";

async function withServer(env, fetchImpl, callback) {
  const config = readCompanionConfig({ ...env, COMMAND_CENTER_PORT: "8787" });
  const runtime = createCompanionServer({ config, fetchImpl });
  await new Promise((resolve, reject) => {
    runtime.server.once("error", reject);
    runtime.server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = runtime.server.address();
  try {
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => runtime.server.close(resolve));
  }
}

test("health reports provider state without exposing secrets", async () => {
  await withServer({ DEEPSEEK_API_KEY: "test-secret", DEEPSEEK_MODEL: "provider-model" }, async () => { throw new Error("network should not be reached"); }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    const text = await response.text();
    const payload = JSON.parse(text);
    assert.equal(response.status, 200);
    assert.equal(payload.providers.find((item) => item.id === "deepseek").status, "ready");
    assert.equal(text.includes("test-secret"), false);
  });
});

test("routing disables unconfigured external providers", async () => {
  await withServer({}, async () => { throw new Error("network should not be reached"); }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/route`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "implementation", risk: "medium", requiredCapabilities: ["code"] }),
    });
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.transport, "native-codex");
  });
});

test("external model invocation requires explicit approval", async () => {
  await withServer({ DEEPSEEK_API_KEY: "test-secret", DEEPSEEK_MODEL: "provider-model" }, async () => { throw new Error("network should not be reached"); }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/providers/deepseek/invoke`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "test" }] }),
    });
    assert.equal(response.status, 428);
    assert.equal((await response.json()).error.code, "APPROVAL_REQUIRED");
  });
});

test("approved DeepSeek invocation uses the isolated adapter", async () => {
  const fakeFetch = async () => new Response(JSON.stringify({
    model: "provider-model",
    choices: [{ message: { content: "adapter-ok" }, finish_reason: "stop" }],
    usage: { prompt_tokens: 2, completion_tokens: 1, total_tokens: 3 },
  }), { status: 200, headers: { "content-type": "application/json" } });

  await withServer({ DEEPSEEK_API_KEY: "test-secret", DEEPSEEK_MODEL: "provider-model" }, fakeFetch, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/providers/deepseek/invoke`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-command-center-approval": "approved" },
      body: JSON.stringify({ messages: [{ role: "user", content: "test" }] }),
    });
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.content, "adapter-ok");
    assert.equal(payload.usage.totalTokens, 3);
  });
});

test("Codex endpoint returns a native handoff and never proxies execution", async () => {
  await withServer({}, async () => { throw new Error("network should not be reached"); }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/providers/codex/handoff`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ task: { id: "git-push" } }),
    });
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.status, "native-execution-required");
    assert.equal(payload.transport, "native-codex");
  });
});

test("non-local browser origins are denied", async () => {
  await withServer({}, async () => { throw new Error("network should not be reached"); }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`, { headers: { origin: "https://example.com" } });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "ORIGIN_DENIED");
  });
});

test("origin-less local preflight does not emit an invalid CORS header", async () => {
  await withServer({}, async () => { throw new Error("network should not be reached"); }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`, { method: "OPTIONS" });
    assert.equal(response.status, 204);
    assert.equal(response.headers.has("access-control-allow-origin"), false);
  });
});
