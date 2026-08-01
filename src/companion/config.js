const DEFAULT_ORIGINS = ["http://127.0.0.1:4173", "http://localhost:4173"];

function numberInRange(value, fallback, min, max) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

function loopbackHost(value = "127.0.0.1") {
  if (!["127.0.0.1", "localhost", "::1"].includes(value)) throw new Error("伴侣服务默认只允许绑定本机回环地址");
  return value;
}

function localOrigins(value) {
  const origins = value ? value.split(",").map((item) => item.trim()).filter(Boolean) : DEFAULT_ORIGINS;
  for (const origin of origins) {
    const url = new URL(origin);
    if (!["127.0.0.1", "localhost", "::1"].includes(url.hostname)) throw new Error("只允许本机来源访问伴侣服务");
  }
  return origins;
}

export function readCompanionConfig(env = {}) {
  return {
    host: loopbackHost(env.COMMAND_CENTER_HOST),
    port: numberInRange(env.COMMAND_CENTER_PORT, 8787, 1024, 65535),
    allowedOrigins: localOrigins(env.COMMAND_CENTER_ALLOWED_ORIGINS),
    deepseek: {
      apiKey: env.DEEPSEEK_API_KEY ?? "",
      model: env.DEEPSEEK_MODEL ?? "",
      baseUrl: env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
      timeoutMs: numberInRange(env.DEEPSEEK_TIMEOUT_MS, 120_000, 1_000, 600_000),
    },
  };
}
