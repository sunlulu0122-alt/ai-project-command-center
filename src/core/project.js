import { defaultGovernance } from "./catalog.js";
import { routeTask } from "./router.js";

export function createProject(input) {
  if (!input?.id || !input?.name || !input?.goal) throw new TypeError("项目需要 id、name 和 goal");
  return {
    version: 1,
    id: input.id,
    name: input.name,
    goal: input.goal,
    interfaceMode: input.interfaceMode ?? "novice",
    governance: { ...defaultGovernance, ...(input.governance ?? {}) },
    contextSettings: { threshold: 80, autoCreateNextTask: true, ...(input.contextSettings ?? {}) },
    tasks: [],
    decisions: [],
    nextSteps: [],
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function addTaskToProject(project, input, routingOptions = {}) {
  if (!input?.id || !input?.title) throw new TypeError("任务需要 id 和 title");
  if (project.tasks.some((task) => task.id === input.id)) throw new Error(`任务已存在：${input.id}`);
  const task = {
    status: "created",
    risk: "low",
    requiredCapabilities: [],
    evidence: [],
    audit: [],
    ...input,
  };
  const route = routeTask(task, { governance: project.governance, ...routingOptions });
  return {
    ...project,
    tasks: [...project.tasks, { ...task, assignment: route.modelId, routeStatus: route.status, routeReasons: route.reasons }],
  };
}
