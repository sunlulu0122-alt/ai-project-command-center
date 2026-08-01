import test from "node:test";
import assert from "node:assert/strict";
import {
  ProviderRegistry,
  addModel,
  addTaskToProject,
  applyTaskEvent,
  buildObsidianProjectNote,
  createProject,
  evaluateApproval,
  evaluateContextHandoff,
  projectForMode,
  routeTask,
} from "../src/core/index.js";

test("routes economical discovery work to DeepSeek Flash", () => {
  const route = routeTask({ kind: "discovery", risk: "low", requiredCapabilities: ["text"], costPreference: "economy" });
  assert.equal(route.modelId, "deepseek-v4-flash");
});

test("routes complex implementation to DeepSeek Pro", () => {
  const route = routeTask({ kind: "implementation", complexity: "high", risk: "medium", requiredCapabilities: ["code"] });
  assert.equal(route.modelId, "deepseek-v4-pro");
});

test("routes independent review and vision to GPT", () => {
  assert.equal(routeTask({ kind: "review", risk: "high", requiredCapabilities: ["code"] }).modelId, "gpt-5.6-sol");
  assert.equal(routeTask({ requiresVision: true, risk: "low" }).modelId, "gpt-5.6-sol");
});

test("keeps privileged execution on native Codex", () => {
  const route = routeTask({ requiresPrivilegedExecution: true, risk: "high", requiredCapabilities: ["git"] });
  assert.equal(route.modelId, "codex-executor");
  assert.equal(route.transport, "native-codex");
});

test("new models can join without changing the router", () => {
  const catalog = addModel([], { id: "glm-5.2", provider: "zhipu", transport: "external-provider", capabilities: ["text", "code"], specialties: ["implementation"], maxRisk: "high" });
  assert.equal(routeTask({ kind: "implementation", requiredCapabilities: ["code"] }, { models: catalog }).modelId, "glm-5.2");
});

test("project task routing is stored as evidence-backed metadata", () => {
  const project = createProject({ id: "demo", name: "演示项目", goal: "交付可用版本", createdAt: "2026-08-01T00:00:00.000Z" });
  const next = addTaskToProject(project, { id: "build", title: "实现核心功能", kind: "implementation", complexity: "high", requiredCapabilities: ["code"] });
  assert.equal(next.tasks[0].assignment, "deepseek-v4-pro");
  assert.ok(next.tasks[0].routeReasons.length > 0);
});

test("workflow enforces review, rework, approval, and execution order", () => {
  let task = { id: "t1", title: "权限模块", status: "created", evidence: [], audit: [] };
  task = applyTaskEvent(task, { type: "PLAN", at: "2026-08-01T10:00:00.000Z" });
  task = applyTaskEvent(task, { type: "START", at: "2026-08-01T10:01:00.000Z" });
  task = applyTaskEvent(task, { type: "SUBMIT_REVIEW", evidence: ["commit:abc"], at: "2026-08-01T10:02:00.000Z" });
  task = applyTaskEvent(task, { type: "REVIEW_BLOCK", summary: "缺少越权测试", at: "2026-08-01T10:03:00.000Z" });
  assert.equal(task.status, "rework");
  task = applyTaskEvent(task, { type: "START_REWORK", at: "2026-08-01T10:04:00.000Z" });
  task = applyTaskEvent(task, { type: "SUBMIT_REVIEW", evidence: ["test:passed"], at: "2026-08-01T10:05:00.000Z" });
  task = applyTaskEvent(task, { type: "REVIEW_APPROVE", at: "2026-08-01T10:06:00.000Z" });
  task = applyTaskEvent(task, { type: "REQUEST_EXECUTION", at: "2026-08-01T10:07:00.000Z" });
  task = applyTaskEvent(task, { type: "APPROVE_ACTION", actor: "user", at: "2026-08-01T10:08:00.000Z" });
  task = applyTaskEvent(task, { type: "COMPLETE", evidence: ["push:ok"], at: "2026-08-01T10:09:00.000Z" });
  assert.equal(task.status, "completed");
  assert.deepEqual(task.evidence, ["commit:abc", "test:passed", "push:ok"]);
  assert.equal(task.audit.length, 10);
});

test("invalid workflow transitions fail closed", () => {
  assert.throws(() => applyTaskEvent({ id: "t1", status: "created" }, { type: "COMPLETE" }), /不允许/);
});

test("novice and expert projections share state but expose different detail", () => {
  const project = { id: "p", name: "项目", goal: "目标", tasks: [{ id: "t", title: "开发", status: "running", assignment: "deepseek-v4-pro", routeReasons: ["匹配"], risk: "medium", evidence: ["commit:abc"], audit: [] }], governance: {}, contextSettings: {} };
  const novice = projectForMode(project, "novice");
  const expert = projectForMode(project, "expert");
  assert.equal(novice.tasks[0].assignment, undefined);
  assert.equal(expert.tasks[0].assignment, "deepseek-v4-pro");
  assert.equal(novice.progress, expert.progress);
});

test("external side effects and high risk actions require user approval", () => {
  assert.equal(evaluateApproval("git-push").required, true);
  assert.equal(evaluateApproval("local-read", { externalSideEffect: false, risk: "low" }).required, false);
  assert.equal(evaluateApproval("local-read", { risk: "high" }).required, true);
});

test("context handoff never estimates a missing used percentage", () => {
  assert.equal(evaluateContextHandoff({ remainingPercent: 20 }, {}, { status: "completed" }).status, "unavailable");
});

test("context handoff uses usedPercent and waits for the active task", () => {
  const pending = evaluateContextHandoff({ usedPercent: 80 }, { threshold: 80 }, { status: "running" });
  const ready = evaluateContextHandoff({ usedPercent: 80 }, { threshold: 80 }, { status: "completed" });
  assert.equal(pending.status, "pending-current-task");
  assert.equal(ready.shouldCreate, true);
});

test("context handoff can be disabled and only triggers once", () => {
  assert.equal(evaluateContextHandoff({ usedPercent: 95 }, { autoCreateNextTask: false }, { status: "completed" }).status, "disabled");
  assert.equal(evaluateContextHandoff({ usedPercent: 95, alreadyTriggered: true }, {}, { status: "completed" }).status, "already-triggered");
});

test("provider registry rejects routing Codex through an external proxy", () => {
  const registry = new ProviderRegistry();
  assert.throws(() => registry.register({ id: "codex", transport: "external-provider" }, { invoke: async () => ({}) }), /原生直连/);
  registry.register({ id: "codex", transport: "native-codex" }, { invoke: async () => ({ ok: true }) });
  assert.equal(registry.has("codex"), true);
});

test("Obsidian memory output filters secret-looking content", () => {
  const note = buildObsidianProjectNote({ id: "p", name: "项目", goal: "api_key=private", tasks: [], decisions: ["token=private"], nextSteps: ["继续开发"] }, { date: "2026-08-01" });
  assert.doesNotMatch(note, /private/);
  assert.match(note, /已过滤敏感信息/);
});
