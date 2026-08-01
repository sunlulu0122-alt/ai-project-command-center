import test from "node:test";
import assert from "node:assert/strict";
import {
  WORKSPACE_STORAGE_KEY,
  addAttachmentReference,
  createInitialWorkspace,
  createLocalProject,
  createMemorySnapshot,
  loadWorkspace,
  markNotificationsRead,
  publishLocalTask,
  reassignLocalTask,
  recordRework,
  saveWorkspace,
  updateWorkspaceSettings,
} from "../src/local-workspace.js";

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test("creates and persists an isolated local project", () => {
  const storage = memoryStorage();
  let workspace = createInitialWorkspace();
  workspace = createLocalProject(workspace, { id: "new-project", name: "新项目", goal: "交付第一版" });
  saveWorkspace(storage, workspace);
  const restored = loadWorkspace(storage);
  assert.equal(storage.getItem(WORKSPACE_STORAGE_KEY) !== null, true);
  assert.equal(restored.activeProjectId, "new-project");
  assert.equal(restored.projects.at(-1).rooms.general.length, 1);
});

test("publishes a task, routes it locally, and never marks a model call as completed", () => {
  const workspace = publishLocalTask(createInitialWorkspace(), { projectId: "davinci", roomId: "development", taskId: "local-task", text: "实现新的权限模块", at: "2026-08-01T10:30:00.000Z" });
  const project = workspace.projects.find((item) => item.id === "davinci");
  const task = project.tasks.find((item) => item.id === "local-task");
  const node = project.nodes.find((item) => item.id === "local-task");
  assert.equal(task.assignment, "deepseek-v4-pro");
  assert.equal(task.status, "ready");
  assert.equal(node.data.status, "待模型连接");
  assert.equal(project.rooms.development.at(-2).stateLabel, "已发布，未调用模型");
  assert.match(project.rooms.development.at(-1).body, /当前未调用模型/);
});

test("records rework and reassignment as local-only events", () => {
  let workspace = publishLocalTask(createInitialWorkspace(), { projectId: "davinci", roomId: "general", taskId: "t1", text: "修复权限问题" });
  workspace = recordRework(workspace, { projectId: "davinci", roomId: "general", nodeId: "t1" });
  workspace = reassignLocalTask(workspace, { projectId: "davinci", roomId: "general", nodeId: "t1", modelId: "gpt-5.6-sol" });
  const project = workspace.projects.find((item) => item.id === "davinci");
  assert.equal(project.nodes.find((item) => item.id === "t1").data.actor, "GPT-5.6 Sol");
  assert.match(project.rooms.general.at(-1).body, /尚未调用模型/);
});

test("stores attachment references without file contents", () => {
  const workspace = addAttachmentReference(createInitialWorkspace(), { projectId: "davinci", roomId: "general", name: "需求说明.pdf" });
  const message = workspace.projects.find((item) => item.id === "davinci").rooms.general.at(-1);
  assert.match(message.body, /只保存文件名/);
});

test("updates settings, notifications, and local memory snapshots", () => {
  let workspace = updateWorkspaceSettings(createInitialWorkspace(), { budgetLimit: 88, requireApproval: false });
  workspace = markNotificationsRead(workspace);
  workspace = createMemorySnapshot(workspace, "davinci", "2026-08-01T12:00:00.000Z");
  assert.equal(workspace.settings.budgetLimit, 88);
  assert.equal(workspace.notifications.every((item) => item.read), true);
  assert.match(workspace.projects[0].memoryEntries[0].content, /AI项目指挥群/);
});

test("invalid persisted state falls back to a clean workspace", () => {
  const storage = memoryStorage();
  storage.setItem(WORKSPACE_STORAGE_KEY, "not-json");
  assert.equal(loadWorkspace(storage).activeProjectId, "davinci");
});
