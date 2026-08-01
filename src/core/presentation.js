import { progressOf } from "./workflow.js";

const plainStatus = Object.freeze({
  created: "待安排",
  ready: "即将开始",
  running: "正在处理",
  review: "正在检查",
  rework: "正在修改",
  approved: "检查通过",
  "awaiting-approval": "等你确认",
  executing: "正在执行",
  blocked: "需要处理",
  failed: "执行失败",
  completed: "已完成",
});

export function projectForMode(project, mode = "novice") {
  const tasks = project.tasks.map((task) => {
    const shared = {
      id: task.id,
      title: task.title,
      status: task.status,
      statusText: plainStatus[task.status] ?? task.status,
      needsUser: task.status === "awaiting-approval" || task.status === "blocked",
    };
    if (mode === "novice") return shared;
    return {
      ...shared,
      assignment: task.assignment ?? null,
      routeReasons: task.routeReasons ?? [],
      risk: task.risk,
      requiredCapabilities: task.requiredCapabilities ?? [],
      evidence: task.evidence ?? [],
      audit: task.audit ?? [],
      cost: task.cost ?? null,
      context: task.context ?? null,
    };
  });

  return {
    id: project.id,
    name: project.name,
    goal: project.goal,
    mode,
    progress: progressOf(project.tasks),
    tasks,
    nextUserAction: tasks.find((task) => task.needsUser) ?? null,
    ...(mode === "expert" ? { governance: project.governance, contextSettings: project.contextSettings } : {}),
  };
}
