const transitions = Object.freeze({
  created: { PLAN: "ready" },
  ready: { START: "running" },
  running: { SUBMIT_REVIEW: "review", FAIL: "failed" },
  review: { REVIEW_BLOCK: "rework", REVIEW_APPROVE: "approved" },
  rework: { START_REWORK: "running" },
  approved: { REQUEST_EXECUTION: "awaiting-approval", COMPLETE: "completed" },
  "awaiting-approval": { APPROVE_ACTION: "executing", REJECT_ACTION: "blocked" },
  executing: { COMPLETE: "completed", FAIL: "failed" },
  blocked: { RESUME: "ready" },
  failed: { RETRY: "ready" },
  completed: {},
});

export function applyTaskEvent(task, event) {
  const nextStatus = transitions[task.status]?.[event.type];
  if (!nextStatus) throw new Error(`不允许从 ${task.status} 执行 ${event.type}`);

  const auditEntry = {
    id: event.id ?? `${task.id}-${event.type}-${Date.now()}`,
    type: event.type,
    at: event.at ?? new Date().toISOString(),
    actor: event.actor ?? "system",
    summary: event.summary ?? "",
    evidence: event.evidence ?? [],
  };

  return {
    ...task,
    status: nextStatus,
    blocker: event.type === "REVIEW_BLOCK" ? event.summary : event.type === "RESUME" ? null : task.blocker,
    evidence: [...(task.evidence ?? []), ...(event.evidence ?? [])],
    audit: [...(task.audit ?? []), auditEntry],
    updatedAt: auditEntry.at,
  };
}

export function progressOf(tasks) {
  if (!tasks.length) return 0;
  const weight = { created: 0, ready: 0.1, running: 0.35, review: 0.65, rework: 0.5, approved: 0.85, "awaiting-approval": 0.9, executing: 0.95, blocked: 0.45, failed: 0.25, completed: 1 };
  return Math.round((tasks.reduce((sum, task) => sum + (weight[task.status] ?? 0), 0) / tasks.length) * 100);
}
