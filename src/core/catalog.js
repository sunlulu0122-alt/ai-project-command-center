export const RISK_LEVELS = Object.freeze({ low: 1, medium: 2, high: 3, critical: 4 });

export const defaultModels = Object.freeze([
  {
    id: "deepseek-v4-flash",
    provider: "deepseek",
    transport: "external-provider",
    capabilities: ["text", "code", "analysis", "documentation"],
    specialties: ["discovery", "planning", "routine-code", "documentation"],
    costTier: 1,
    speedTier: 3,
    maxRisk: "medium",
    enabled: true,
  },
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    transport: "external-provider",
    capabilities: ["text", "code", "analysis", "long-task"],
    specialties: ["architecture", "implementation", "refactor", "debugging"],
    costTier: 2,
    speedTier: 2,
    maxRisk: "high",
    enabled: true,
  },
  {
    id: "gpt-5.6-sol",
    provider: "openai",
    transport: "native-codex",
    capabilities: ["text", "code", "analysis", "vision", "review", "security"],
    specialties: ["independent-review", "vision", "security", "high-risk-decision"],
    costTier: 3,
    speedTier: 2,
    maxRisk: "critical",
    enabled: true,
  },
  {
    id: "codex-executor",
    provider: "openai",
    transport: "native-codex",
    capabilities: ["code", "computer-control", "browser-control", "git", "test", "release"],
    specialties: ["privileged-execution", "verification", "git", "release"],
    costTier: 3,
    speedTier: 2,
    maxRisk: "critical",
    enabled: true,
  },
]);

export const defaultRoles = Object.freeze([
  { id: "director", name: "项目总监", responsibilities: ["decompose", "route", "resolve-conflict", "report"] },
  { id: "product", name: "产品经理", responsibilities: ["requirements", "acceptance", "scope"] },
  { id: "architect", name: "架构师", responsibilities: ["architecture", "boundaries", "risk"] },
  { id: "developer", name: "主开发", responsibilities: ["implementation", "refactor", "debugging"] },
  { id: "reviewer", name: "独立审查", responsibilities: ["review", "security", "quality-gate"] },
  { id: "tester", name: "测试工程师", responsibilities: ["test-plan", "regression", "evidence"] },
  { id: "executor", name: "执行员", responsibilities: ["computer-control", "browser-control", "git", "release"] },
  { id: "memory", name: "知识管理员", responsibilities: ["obsidian", "decisions", "handoff"] },
]);

export const defaultGovernance = Object.freeze({
  approvalActions: [
    "publish",
    "git-push",
    "merge",
    "browser-submit",
    "computer-control",
    "external-message",
    "secret-access",
    "delete",
    "purchase",
  ],
  nativeCodexOnlyCapabilities: ["computer-control", "browser-control", "git", "release"],
  independentReviewForRisk: ["high", "critical"],
  storeHiddenReasoning: false,
});
