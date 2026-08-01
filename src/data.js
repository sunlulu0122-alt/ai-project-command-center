export const avatars = {
  deepseek: "deepseek",
  reviewer: "gpt",
  codex: "codex",
};

export const projects = [
  { id: "davinci", name: "达芬奇商净 · 权限系统", status: "运行中", tone: "green" },
  { id: "data", name: "星链数据中台", status: "规划中", tone: "blue" },
  { id: "service", name: "星语智能客服", status: "待启动", tone: "gray" },
  { id: "erp", name: "轻舟 ERP", status: "待启动", tone: "gray" },
];

export const rooms = [
  { id: "general", name: "项目总群" },
  { id: "product", name: "需求与产品" },
  { id: "development", name: "开发与实现" },
  { id: "quality", name: "质量与测试" },
  { id: "release", name: "运维与发布" },
  { id: "knowledge", name: "知识与文档" },
];

export const initialMessages = [
  {
    id: "implementation",
    actor: "DeepSeek V4 Pro",
    role: "主开发",
    avatar: avatars.deepseek,
    time: "10:15",
    title: "功能实现完成：用户权限分级管理",
    body: "已完成角色权限配置、资源访问控制和操作日志记录，并通过本地静态检查。",
    type: "success",
    artifact: { branch: "feat/permission-module", commit: "7f3a9c2", additions: 1248, deletions: 312 },
  },
  {
    id: "review",
    actor: "GPT-5.6 Sol",
    role: "质量审查",
    avatar: avatars.reviewer,
    time: "10:23",
    title: "发现 2 个阻断问题",
    body: "独立代码审查发现以下问题，修复并补充证据后才能进入测试。",
    type: "blocked",
    findings: [
      { level: "高危", title: "权限校验绕过风险", text: "删除接口未校验资源所有者与操作者关系。" },
      { level: "中危", title: "日志记录不完整", text: "部分关键操作未记录操作者 ID 与请求来源。" },
    ],
  },
  {
    id: "rework",
    actor: "DeepSeek V4 Pro",
    role: "主开发",
    avatar: avatars.deepseek,
    time: "10:28",
    title: "已接收返工任务",
    body: "开始补充资源归属校验与审计日志，预计 15 分钟内重新提交。",
    type: "working",
  },
  {
    id: "waiting-test",
    actor: "Codex",
    role: "执行员",
    avatar: avatars.codex,
    time: "10:28",
    title: "等待测试",
    body: "已准备在审查通过后运行 42 项测试，并在用户授权后提交和推送。",
    type: "waiting",
    checklist: ["测试环境：已就绪", "测试用例：42 项", "推送策略：审查通过后询问授权"],
  },
];

export const baseNodes = [
  { id: "requirements", type: "task", position: { x: 260, y: 20 }, data: { label: "需求确认", actor: "产品经理", status: "已完成", tone: "done", cost: "示例 ¥0.08", context: "示例 18K" } },
  { id: "product", type: "task", position: { x: 20, y: 170 }, data: { label: "产品设计", actor: "DeepSeek V4 Flash", status: "已完成", tone: "done", cost: "示例 ¥0.04", context: "示例 42K" } },
  { id: "frontend", type: "task", position: { x: 180, y: 170 }, data: { label: "前端实现", actor: "DeepSeek V4 Pro", status: "运行中", tone: "running", cost: "示例 ¥0.12", context: "示例 96K", avatar: avatars.deepseek } },
  { id: "backend", type: "task", position: { x: 340, y: 170 }, data: { label: "后端权限接口", actor: "DeepSeek V4 Pro", status: "阻断", tone: "blocked", cost: "示例 ¥0.07", context: "示例 128K", avatar: avatars.deepseek } },
  { id: "migration", type: "task", position: { x: 500, y: 170 }, data: { label: "数据迁移", actor: "DeepSeek V4 Flash", status: "等待中", tone: "waiting", cost: "示例 ¥0.02", context: "示例 32K" } },
  { id: "review", type: "task", position: { x: 260, y: 340 }, data: { label: "GPT 合并审查", actor: "GPT-5.6 Sol", status: "等待中", tone: "waiting", avatar: avatars.reviewer } },
  { id: "release", type: "task", position: { x: 260, y: 500 }, data: { label: "Codex 测试与发布", actor: "Codex", status: "等待中", tone: "waiting", avatar: avatars.codex } },
];

export const baseEdges = [
  { id: "r-p", source: "requirements", target: "product", type: "smoothstep" },
  { id: "r-f", source: "requirements", target: "frontend", type: "smoothstep" },
  { id: "r-b", source: "requirements", target: "backend", type: "smoothstep", animated: true },
  { id: "r-m", source: "requirements", target: "migration", type: "smoothstep" },
  { id: "p-v", source: "product", target: "review", type: "smoothstep" },
  { id: "f-v", source: "frontend", target: "review", type: "smoothstep" },
  { id: "b-v", source: "backend", target: "review", type: "smoothstep", animated: true, style: { stroke: "#e64b4b" } },
  { id: "m-v", source: "migration", target: "review", type: "smoothstep" },
  { id: "v-x", source: "review", target: "release", type: "smoothstep" },
];
