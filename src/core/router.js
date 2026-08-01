import { defaultGovernance, defaultModels, RISK_LEVELS } from "./catalog.js";

function hasEvery(model, capabilities) {
  return capabilities.every((capability) => model.capabilities.includes(capability));
}

function riskAllows(model, risk) {
  return RISK_LEVELS[model.maxRisk] >= RISK_LEVELS[risk];
}

function scoreModel(model, task) {
  let score = 0;
  if (task.preferredSpecialty && model.specialties.includes(task.preferredSpecialty)) score += 10;
  if (task.kind === "implementation" && model.specialties.includes("implementation")) score += 8;
  if (task.kind === "review" && model.capabilities.includes("review")) score += 12;
  if (task.kind === "security" && model.capabilities.includes("security")) score += 14;
  if (task.complexity === "high" && model.capabilities.includes("long-task")) score += 6;
  if (task.costPreference === "economy") score += 5 - model.costTier;
  if (task.speedPreference === "fast") score += model.speedTier;
  return score;
}

export function routeTask(task, options = {}) {
  const models = options.models ?? defaultModels;
  const governance = options.governance ?? defaultGovernance;
  const risk = task.risk ?? "low";
  const requiredCapabilities = [...new Set(task.requiredCapabilities ?? [])];

  if (task.requiresVision) requiredCapabilities.push("vision");
  if (task.requiresPrivilegedExecution) {
    for (const capability of governance.nativeCodexOnlyCapabilities) {
      if (task.requiredCapabilities?.includes(capability)) requiredCapabilities.push(capability);
    }
    if (requiredCapabilities.length === 0) requiredCapabilities.push("computer-control");
  }
  if (task.kind === "review") requiredCapabilities.push("review");
  if (task.kind === "security") requiredCapabilities.push("security");

  const uniqueCapabilities = [...new Set(requiredCapabilities)];
  const candidates = models
    .filter((model) => model.enabled)
    .filter((model) => hasEvery(model, uniqueCapabilities))
    .filter((model) => riskAllows(model, risk))
    .filter((model) => !task.requiresPrivilegedExecution || model.transport === "native-codex")
    .map((model) => ({ model, score: scoreModel(model, task) }))
    .sort((left, right) => right.score - left.score || left.model.costTier - right.model.costTier);

  if (!candidates.length) {
    return {
      status: "unroutable",
      modelId: null,
      reasons: [`没有已启用模型同时满足：${uniqueCapabilities.join("、") || "当前任务约束"}`],
    };
  }

  const selected = candidates[0].model;
  const reasons = [];
  if (task.requiresPrivilegedExecution) reasons.push("需要本机或外部系统操作，固定走 Codex 原生执行通道");
  if (task.requiresVision) reasons.push("任务包含图片，需要视觉能力");
  if (["high", "critical"].includes(risk)) reasons.push("高风险任务需要更高质量门禁");
  if (task.costPreference === "economy") reasons.push("在满足能力与风险边界后优先低成本模型");
  if (!reasons.length) reasons.push("能力、成本和速度综合匹配当前任务");

  return { status: "routed", modelId: selected.id, transport: selected.transport, reasons };
}

export function addModel(catalog, model) {
  if (!model?.id || !model?.provider || !Array.isArray(model.capabilities)) throw new TypeError("模型配置缺少 id、provider 或 capabilities");
  if (catalog.some((item) => item.id === model.id)) throw new Error(`模型已存在：${model.id}`);
  return [...catalog, { enabled: true, costTier: 2, speedTier: 2, maxRisk: "medium", specialties: [], ...model }];
}
