export async function loadCompanionStatus(options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 1_500;
  if (typeof fetchImpl !== "function") return { status: "unavailable", providers: [], reason: "fetch-unavailable" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl("/api/health", { headers: { accept: "application/json" }, signal: controller.signal });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return { status: "unavailable", providers: [], reason: `http-${response.status}` };
    const payload = await response.json();
    if (payload?.status !== "ok" || !Array.isArray(payload.providers)) return { status: "unavailable", providers: [], reason: "invalid-payload" };
    return { status: "ok", version: payload.version ?? null, providers: payload.providers, checkedAt: new Date().toISOString() };
  } catch (error) {
    return { status: "unavailable", providers: [], reason: error?.name === "AbortError" ? "timeout" : "network" };
  } finally {
    clearTimeout(timer);
  }
}
