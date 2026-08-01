const DEFAULT_BASE_URL = "https://api.deepseek.com";
const MAX_MESSAGES = 100;
const MAX_CONTENT_LENGTH = 200_000;

export class ProviderConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ProviderConfigurationError";
    this.code = "PROVIDER_NOT_CONFIGURED";
  }
}

export class ProviderRequestError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "ProviderRequestError";
    this.code = "PROVIDER_REQUEST_FAILED";
    this.status = status;
  }
}

function normalizeBaseUrl(value = DEFAULT_BASE_URL) {
  const url = new URL(value);
  const localHttp = url.protocol === "http:" && ["127.0.0.1", "localhost", "::1"].includes(url.hostname);
  if (url.protocol !== "https:" && !localHttp) throw new ProviderConfigurationError("Provider 地址必须使用 HTTPS，只有本机回环地址允许 HTTP");
  return url.toString().replace(/\/$/, "");
}

function normalizeMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    throw new TypeError(`messages 必须包含 1 到 ${MAX_MESSAGES} 条消息`);
  }
  return messages.map((message) => {
    if (!message || !["system", "user", "assistant", "tool"].includes(message.role) || typeof message.content !== "string") {
      throw new TypeError("每条消息都必须包含合法 role 和字符串 content");
    }
    if (message.content.length > MAX_CONTENT_LENGTH) throw new RangeError("单条消息内容过长");
    return { role: message.role, content: message.content };
  });
}

function providerMessage(payload, fallback) {
  const message = typeof payload?.error?.message === "string" ? payload.error.message : fallback;
  return message.replace(/[\r\n]+/g, " ").slice(0, 500);
}

export function createDeepSeekAdapter(options = {}) {
  const apiKey = options.apiKey?.trim() ?? "";
  const model = options.model?.trim() ?? "";
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 120_000;

  if (typeof fetchImpl !== "function") throw new TypeError("当前运行环境不支持 fetch");

  return {
    descriptor: {
      id: "deepseek",
      transport: "external-provider",
      configured: Boolean(apiKey && model),
      model: model || null,
    },

    async invoke(request = {}) {
      if (!apiKey || !model) throw new ProviderConfigurationError("请在本机 .env.local 中配置 DEEPSEEK_API_KEY 和 DEEPSEEK_MODEL");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetchImpl(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${apiKey}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model: request.model?.trim() || model,
            messages: normalizeMessages(request.messages),
            temperature: Number.isFinite(request.temperature) ? request.temperature : 0.2,
            stream: false,
          }),
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new ProviderRequestError(providerMessage(payload, `DeepSeek 请求失败（HTTP ${response.status}）`), response.status);
        const choice = payload?.choices?.[0];
        if (typeof choice?.message?.content !== "string") throw new ProviderRequestError("DeepSeek 响应缺少可用内容");
        return {
          status: "completed",
          provider: "deepseek",
          model: payload.model ?? request.model ?? model,
          content: choice.message.content,
          finishReason: choice.finish_reason ?? null,
          usage: {
            inputTokens: payload.usage?.prompt_tokens ?? null,
            outputTokens: payload.usage?.completion_tokens ?? null,
            totalTokens: payload.usage?.total_tokens ?? null,
          },
        };
      } catch (error) {
        if (error?.name === "AbortError") throw new ProviderRequestError("DeepSeek 请求超时", 504);
        throw error;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
