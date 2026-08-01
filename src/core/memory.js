const secretPattern = /(api[_-]?key|access[_-]?token|refresh[_-]?token|\btoken\b|password|secret)/i;

function safeText(value) {
  if (typeof value !== "string") return "";
  return secretPattern.test(value) ? "[已过滤敏感信息]" : value.replaceAll("\u0000", "");
}

export function buildObsidianProjectNote(project, metadata = {}) {
  const date = metadata.date ?? new Date().toISOString().slice(0, 10);
  const taskLines = project.tasks.map((task) => `- [${task.status === "completed" ? "x" : " "}] ${safeText(task.title)}（${task.status}）`);
  const decisionLines = (project.decisions ?? []).map((decision) => `- ${safeText(decision)}`);
  const nextLines = (project.nextSteps ?? []).map((step) => `- ${safeText(step)}`);

  return [
    "---",
    `project_id: ${safeText(project.id)}`,
    `updated: ${date}`,
    "source: AI项目指挥群",
    "status: evidence-backed",
    "---",
    `# ${safeText(project.name)}`,
    "",
    "## 目标",
    safeText(project.goal),
    "",
    "## 任务状态",
    ...(taskLines.length ? taskLines : ["- 暂无任务"]),
    "",
    "## 已确认决定",
    ...(decisionLines.length ? decisionLines : ["- 暂无"]),
    "",
    "## 下一步",
    ...(nextLines.length ? nextLines : ["- 等待规划"]),
    "",
  ].join("\n");
}
