import test from "node:test";
import assert from "node:assert/strict";
import { createDeepSeekAdapter, ProviderConfigurationError } from "../src/adapters/deepseek.js";
import { createNativeCodexAdapter } from "../src/adapters/native-codex.js";
import { loadCompanionStatus } from "../src/companion-client.js";
import { readCompanionConfig } from "../src/companion/config.js";

test("DeepSeek adapter fails closed when local credentials are absent", async () => {
  const adapter = createDeepSeekAdapter({ fetchImpl: async () => { throw new Error("network should not be reached"); } });
  assert.equal(adapter.descriptor.configured, false);
  await assert.rejects(() => adapter.invoke({ messages: [{ role: "user", content: "test" }] }), ProviderConfigurationError);
});

test("DeepSeek adapter uses only the configured provider endpoint and returns verifiable usage", async () => {
  let captured = null;
  const adapter = createDeepSeekAdapter({
    apiKey: "test-only-key",
    model: "provider-model-id",
    baseUrl: "https://provider.example/v1",
    fetchImpl: async (url, init) => {
      captured = { url, init, body: JSON.parse(init.body) };
      return new Response(JSON.stringify({
        model: "provider-model-id",
        choices: [{ message: { content: "done" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 12, completion_tokens: 4, total_tokens: 16 },
      }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  const result = await adapter.invoke({ messages: [{ role: "user", content: "test" }] });
  assert.equal(captured.url, "https://provider.example/v1/chat/completions");
  assert.equal(captured.init.headers.authorization, "Bearer test-only-key");
  assert.equal(captured.body.stream, false);
  assert.equal(result.content, "done");
  assert.deepEqual(result.usage, { inputTokens: 12, outputTokens: 4, totalTokens: 16 });
});

test("provider transport rejects insecure non-local HTTP endpoints", () => {
  assert.throws(() => createDeepSeekAdapter({ baseUrl: "http://provider.example", fetchImpl: async () => null }), ProviderConfigurationError);
});

test("native Codex adapter creates a handoff instead of proxying execution", async () => {
  const result = await createNativeCodexAdapter().invoke({ task: { id: "release" } });
  assert.equal(result.status, "native-execution-required");
  assert.equal(result.transport, "native-codex");
  assert.deepEqual(result.task, { id: "release" });
});

test("companion configuration only permits loopback binding and origins", () => {
  assert.equal(readCompanionConfig({}).host, "127.0.0.1");
  assert.throws(() => readCompanionConfig({ COMMAND_CENTER_HOST: "0.0.0.0" }), /回环地址/);
  assert.throws(() => readCompanionConfig({ COMMAND_CENTER_ALLOWED_ORIGINS: "https://example.com" }), /本机来源/);
});

test("browser client treats static hosting fallback as unavailable", async () => {
  const status = await loadCompanionStatus({
    fetchImpl: async () => new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }),
  });
  assert.equal(status.status, "unavailable");
  assert.equal(status.reason, "http-200");
});
