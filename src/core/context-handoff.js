const activeStates = new Set(["running", "review", "rework", "executing"]);

export function evaluateContextHandoff(reading, settings = {}, task = {}) {
  const threshold = settings.threshold ?? 80;
  const enabled = settings.autoCreateNextTask ?? true;

  if (!Number.isFinite(reading?.usedPercent)) {
    return { status: "unavailable", shouldCreate: false, reason: "没有读取到真实 usedPercent，禁止估算或触发" };
  }
  if (reading.usedPercent < 0 || reading.usedPercent > 100) throw new RangeError("usedPercent 必须在 0 到 100 之间");
  if (!enabled) return { status: "disabled", shouldCreate: false, reason: "用户已关闭自动创建新任务" };
  if (reading.alreadyTriggered) return { status: "already-triggered", shouldCreate: false, reason: "该来源任务已经交接过一次" };
  if (reading.usedPercent < threshold) return { status: "below-threshold", shouldCreate: false, reason: `已用 ${reading.usedPercent}% 未达到 ${threshold}%` };
  if (activeStates.has(task.status)) return { status: "pending-current-task", shouldCreate: false, reason: "阈值已达到，等待当前原子任务完成" };
  return { status: "ready", shouldCreate: true, reason: `真实已用比例达到 ${reading.usedPercent}%` };
}
