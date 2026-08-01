import { defaultGovernance, RISK_LEVELS } from "./catalog.js";

export function evaluateApproval(action, task = {}, governance = defaultGovernance) {
  const explicit = governance.approvalActions.includes(action);
  const highRisk = RISK_LEVELS[task.risk ?? "low"] >= RISK_LEVELS.high;
  const externalSideEffect = Boolean(task.externalSideEffect);
  const required = explicit || highRisk || externalSideEffect;

  return {
    required,
    status: required ? "waiting-user" : "not-required",
    reason: explicit
      ? `${action} 属于必须由用户确认的操作`
      : highRisk
        ? "高风险任务必须由用户确认"
        : externalSideEffect
          ? "操作会改变外部状态，必须由用户确认"
          : "当前操作在已授权的本地可逆范围内",
  };
}
