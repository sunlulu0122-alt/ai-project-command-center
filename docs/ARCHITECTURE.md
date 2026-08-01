# 架构说明

## 核心原则

1. 本地优先：项目状态、队列、权限和审计默认留在用户设备。
2. 职位与模型解耦：任务声明能力和风险，路由器选择满足条件的模型。
3. 原生 Codex 隔离：电脑、浏览器、Git、测试和发布通过 Codex 原生任务交接，不经过第三方 Provider。
4. 证据优先：只记录决定、结果、错误、用量和验证证据，不保存隐藏推理。
5. 失败关闭：缺少配置、真实上下文读数或用户批准时停止，不猜测成功。

## 分层

- `src/core/`：纯函数编排内核，包括路由、审批、状态机、记忆和上下文判定。
- `src/adapters/`：Provider 隔离适配器。每个 Provider 必须有独立配置、错误语义和 mock 契约测试。
- `src/companion/`：只绑定本机回环地址的 HTTP 服务，暴露健康、路由和受控调用接口。
- `src/` UI：群聊、任务图、控制台和本地持久化。
- `skill/`：供 Codex 安装、启动、诊断、更新和卸载的确定性入口。

## Provider 生命周期

1. 健康检查只读取配置是否完整，不发起付费调用。
2. 路由时禁用未配置的外部 Provider。
3. 外部调用必须附带 `x-command-center-approval: approved`。
4. 响应只保留内容、模型、完成原因和可验证用量。
5. Codex Provider 永远返回 `native-execution-required` 交接，不在伴侣服务中代理执行。

## 扩展 Provider

新增 Provider 时：

1. 在 `src/adapters/` 实现 `descriptor` 和 `invoke(request)`。
2. 不在描述符或健康接口中返回凭据。
3. 明确 HTTPS、超时、请求大小、流式语义和错误映射。
4. 使用 mock 覆盖成功、配置缺失、超时、限流和畸形响应。
5. 在路由目录中声明能力、风险上限、成本和速度等级。
6. 更新 `.env.example`、README 和安全文档。
