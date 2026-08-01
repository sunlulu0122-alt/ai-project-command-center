import { defaultGovernance } from "./core/catalog.js";
import { buildObsidianProjectNote } from "./core/memory.js";
import { addTaskToProject } from "./core/project.js";
import { avatars, baseEdges, baseNodes, initialMessages, projects as seedProjects, rooms as seedRooms } from "./data.js";

export const WORKSPACE_STORAGE_KEY = "ai-project-command-center-workspace-v1";

export const modelPresentation = Object.freeze({
  "deepseek-v4-flash": { actor: "DeepSeek V4 Flash", avatar: avatars.deepseek },
  "deepseek-v4-pro": { actor: "DeepSeek V4 Pro", avatar: avatars.deepseek },
  "gpt-5.6-sol": { actor: "GPT-5.6 Sol", avatar: avatars.reviewer },
  "codex-executor": { actor: "Codex", avatar: avatars.codex },
});

function clone(value) {
  return structuredClone(value);
}

function isoDate(at) {
  return new Date(at).toISOString().slice(0, 10);
}

function clock(at) {
  return new Date(at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function starterNodes(name) {
  return [
    { id: "requirements", type: "task", position: { x: 200, y: 40 }, data: { label: "需求确认", actor: "项目负责人", status: "待确认", tone: "waiting", summary: `${name} 的目标和验收条件等待确认。`, gates: ["确认项目目标", "确认首个里程碑"] } },
    { id: "implementation", type: "task", position: { x: 80, y: 220 }, data: { label: "实现任务", actor: "待本地编排", status: "等待中", tone: "waiting", summary: "发布首个任务后自动选择合适模型。", gates: ["等待任务发布"] } },
    { id: "review", type: "task", position: { x: 320, y: 220 }, data: { label: "独立审查", actor: "GPT-5.6 Sol", status: "等待中", tone: "waiting", avatar: avatars.reviewer, summary: "开发产物完成后进入独立审查。", gates: ["等待开发证据"] } },
    { id: "release", type: "task", position: { x: 200, y: 410 }, data: { label: "测试与发布", actor: "Codex", status: "等待授权", tone: "waiting", avatar: avatars.codex, summary: "测试、Git 和发布需要用户确认后由 Codex 执行。", gates: ["等待审查通过", "等待用户授权"] } },
  ];
}

function starterEdges() {
  return [
    { id: "requirements-implementation", source: "requirements", target: "implementation", type: "smoothstep" },
    { id: "implementation-review", source: "implementation", target: "review", type: "smoothstep" },
    { id: "review-release", source: "review", target: "release", type: "smoothstep" },
  ];
}

function starterMessages(project) {
  return [{
    id: `${project.id}-welcome`,
    actor: "项目总监",
    role: "本地编排",
    avatar: avatars.codex,
    time: "刚刚",
    title: "项目工作区已就绪",
    body: `${project.name} 已建立本地任务图。当前没有调用任何外部模型，发布任务后只会先完成本地规划。`,
    type: "waiting",
  }];
}

function buildRooms(project, isDemo) {
  const messagesByRoom = Object.fromEntries(seedRooms.map((room) => [room.id, []]));
  if (isDemo) {
    messagesByRoom.general = clone(initialMessages);
    messagesByRoom.product = [clone(initialMessages[0])];
    messagesByRoom.development = [clone(initialMessages[0]), clone(initialMessages[2])];
    messagesByRoom.quality = [clone(initialMessages[1])];
    messagesByRoom.release = [clone(initialMessages[3])];
    messagesByRoom.knowledge = [{ ...clone(initialMessages[3]), id: "demo-memory", title: "知识记录等待接入", body: "可先在本地生成精炼记忆摘要；真实 Obsidian 写入将在适配器接通后启用。" }];
  } else {
    messagesByRoom.general = starterMessages(project);
  }
  return messagesByRoom;
}

function buildProject(seed, isDemo = false) {
  return {
    version: 1,
    id: seed.id,
    name: seed.name,
    goal: seed.goal ?? `${seed.name} 的首个可验收版本`,
    status: seed.status,
    tone: seed.tone,
    governance: clone(defaultGovernance),
    contextSettings: { threshold: 80, autoCreateNextTask: true },
    tasks: [],
    decisions: [],
    nextSteps: ["发布首个真实任务"],
    rooms: buildRooms(seed, isDemo),
    nodes: isDemo ? clone(baseNodes) : starterNodes(seed.name),
    edges: isDemo ? clone(baseEdges) : starterEdges(),
    memoryEntries: [],
    createdAt: "2026-08-01T00:00:00.000Z",
  };
}

export function createInitialWorkspace() {
  return {
    version: 1,
    activeProjectId: "davinci",
    activeRoomId: "general",
    projects: seedProjects.map((project) => buildProject(project, project.id === "davinci")),
    rooms: clone(seedRooms),
    settings: {
      budgetLimit: 50,
      requireApproval: true,
      autoContextHandoff: true,
      contextThreshold: 80,
      localOnly: true,
    },
    notifications: [
      { id: "local-mode", title: "当前为本地模式", body: "模型适配器尚未接通，不会调用 DeepSeek 或改变外部系统。", read: false, at: "刚刚" },
    ],
  };
}

export function loadWorkspace(storage) {
  try {
    const parsed = JSON.parse(storage?.getItem(WORKSPACE_STORAGE_KEY) ?? "null");
    if (parsed?.version === 1 && Array.isArray(parsed.projects) && parsed.projects.length) return parsed;
  } catch {
    // Invalid local state is replaced with a deterministic clean workspace.
  }
  return createInitialWorkspace();
}

export function saveWorkspace(storage, workspace) {
  storage?.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(workspace));
}

export function createLocalProject(workspace, input) {
  const name = input.name?.trim();
  const goal = input.goal?.trim();
  if (!name || !goal) throw new TypeError("项目名称和目标不能为空");
  const id = input.id ?? `project-${Date.now()}`;
  if (workspace.projects.some((project) => project.id === id)) throw new Error(`项目已存在：${id}`);
  const project = buildProject({ id, name, goal, status: "规划中", tone: "blue" });
  return {
    ...workspace,
    activeProjectId: id,
    activeRoomId: "general",
    projects: [...workspace.projects, project],
    notifications: [{ id: `${id}-created`, title: "项目已创建", body: `${name} 已建立本地工作区。`, read: false, at: "刚刚" }, ...workspace.notifications],
  };
}

function updateProject(workspace, projectId, updater) {
  let found = false;
  const projects = workspace.projects.map((project) => {
    if (project.id !== projectId) return project;
    found = true;
    return updater(project);
  });
  if (!found) throw new Error(`项目不存在：${projectId}`);
  return { ...workspace, projects };
}

export function publishLocalTask(workspace, input) {
  const text = input.text?.trim();
  if (!text) return workspace;
  const at = input.at ?? new Date().toISOString();
  const taskId = input.taskId ?? `task-${Date.now()}`;
  let assignment = null;

  let next = updateProject(workspace, input.projectId, (project) => {
    const routedProject = addTaskToProject(project, {
      id: taskId,
      title: text,
      kind: input.kind ?? "implementation",
      complexity: input.complexity ?? "high",
      risk: input.risk ?? "medium",
      requiredCapabilities: input.requiredCapabilities ?? ["code"],
    });
    const routedTask = routedProject.tasks.find((task) => task.id === taskId);
    assignment = routedTask.assignment;
    const presentation = modelPresentation[assignment] ?? { actor: "等待人工分配", avatar: avatars.codex };
    const roomId = input.roomId ?? "general";
    const userMessage = {
      id: `${taskId}-user`, actor: "项目负责人", role: "老板", avatar: avatars.reviewer, time: clock(at),
      title: "新任务已发布", body: text, type: "waiting", stateLabel: "已发布，未调用模型",
    };
    const routeMessage = {
      id: `${taskId}-route`, actor: "项目总监", role: "本地编排", avatar: avatars.codex, time: clock(at),
      title: "本地任务规划完成",
      body: `建议由 ${presentation.actor} 处理。当前未调用模型，任务已进入待连接队列。`,
      type: "waiting",
      checklist: routedTask.routeReasons,
    };
    const nodeIndex = project.nodes.length;
    const taskNode = {
      id: taskId,
      type: "task",
      position: { x: 50 + (nodeIndex % 3) * 170, y: 560 + Math.floor(nodeIndex / 3) * 150 },
      data: {
        label: text.length > 12 ? `${text.slice(0, 12)}…` : text,
        actor: presentation.actor,
        avatar: presentation.avatar,
        status: "待模型连接",
        tone: "waiting",
        taskId,
        summary: text,
        scope: "本地任务草稿",
        gates: ["等待模型适配器连接", "完成后进入独立审查"],
      },
    };
    return {
      ...routedProject,
      status: "运行中",
      tone: "green",
      tasks: routedProject.tasks.map((task) => task.id === taskId ? { ...task, status: "ready" } : task),
      rooms: { ...project.rooms, [roomId]: [...(project.rooms[roomId] ?? []), userMessage, routeMessage] },
      nodes: [...project.nodes, taskNode],
      edges: [...project.edges, { id: `${taskId}-review`, source: taskId, target: project.nodes.some((node) => node.id === "review") ? "review" : "release", type: "smoothstep" }],
      nextSteps: [`连接 ${presentation.actor} 后执行：${text}`, ...project.nextSteps.filter((step) => !step.startsWith("发布首个"))],
    };
  });
  next = {
    ...next,
    notifications: [{ id: `${taskId}-queued`, title: "任务已本地排队", body: `${text} → ${modelPresentation[assignment]?.actor ?? "等待人工分配"}`, read: false, at: clock(at) }, ...next.notifications],
  };
  return next;
}

export function recordRework(workspace, input) {
  const at = input.at ?? new Date().toISOString();
  return updateProject(workspace, input.projectId, (project) => {
    const node = project.nodes.find((item) => item.id === input.nodeId);
    if (!node) throw new Error(`任务节点不存在：${input.nodeId}`);
    const roomId = input.roomId ?? "general";
    const message = {
      id: `${input.nodeId}-rework-${Date.now()}`, actor: "项目总监", role: "本地编排", avatar: avatars.codex, time: clock(at),
      title: `${node.data.label} 已记录返工`, body: `返工要求已保存到本地队列。当前未调用 ${node.data.actor}。`, type: "waiting",
    };
    return {
      ...project,
      nodes: project.nodes.map((item) => item.id === input.nodeId ? { ...item, data: { ...item.data, status: "待重新调度", tone: "waiting" } } : item),
      tasks: project.tasks.map((task) => task.id === (node.data.taskId ?? input.nodeId) ? { ...task, status: "rework" } : task),
      rooms: { ...project.rooms, [roomId]: [...(project.rooms[roomId] ?? []), message] },
    };
  });
}

export function reassignLocalTask(workspace, input) {
  const presentation = modelPresentation[input.modelId];
  if (!presentation) throw new Error(`未知模型：${input.modelId}`);
  return updateProject(workspace, input.projectId, (project) => {
    const node = project.nodes.find((item) => item.id === input.nodeId);
    if (!node) throw new Error(`任务节点不存在：${input.nodeId}`);
    const roomId = input.roomId ?? "general";
    const message = {
      id: `${input.nodeId}-assigned-${Date.now()}`, actor: "项目总监", role: "本地编排", avatar: avatars.codex, time: "刚刚",
      title: "任务负责人已调整", body: `${node.data.label} 已改为 ${presentation.actor}。当前只更新本地计划，尚未调用模型。`, type: "waiting",
    };
    return {
      ...project,
      nodes: project.nodes.map((item) => item.id === input.nodeId ? { ...item, data: { ...item.data, actor: presentation.actor, avatar: presentation.avatar, status: "待模型连接", tone: "waiting" } } : item),
      tasks: project.tasks.map((task) => task.id === (node.data.taskId ?? input.nodeId) ? { ...task, assignment: input.modelId, status: "ready" } : task),
      rooms: { ...project.rooms, [roomId]: [...(project.rooms[roomId] ?? []), message] },
    };
  });
}

export function addAttachmentReference(workspace, input) {
  return updateProject(workspace, input.projectId, (project) => {
    const roomId = input.roomId ?? "general";
    const message = {
      id: `attachment-${Date.now()}`, actor: "项目负责人", role: "本地附件", avatar: avatars.reviewer, time: "刚刚",
      title: "已关联本地附件", body: `${input.name}（当前只保存文件名，不上传文件内容）`, type: "success",
    };
    return { ...project, rooms: { ...project.rooms, [roomId]: [...(project.rooms[roomId] ?? []), message] } };
  });
}

export function updateWorkspaceSettings(workspace, patch) {
  return { ...workspace, settings: { ...workspace.settings, ...patch } };
}

export function markNotificationsRead(workspace) {
  return { ...workspace, notifications: workspace.notifications.map((item) => ({ ...item, read: true })) };
}

export function createMemorySnapshot(workspace, projectId, at = new Date().toISOString()) {
  return updateProject(workspace, projectId, (project) => {
    const content = buildObsidianProjectNote(project, { date: isoDate(at) });
    const entry = { id: `memory-${Date.now()}`, title: `${project.name} · ${isoDate(at)}`, content, createdAt: at };
    return { ...project, memoryEntries: [entry, ...project.memoryEntries] };
  });
}

export function resetLocalWorkspace() {
  return createInitialWorkspace();
}
