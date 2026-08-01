# 贡献指南

感谢你帮助完善 AI 项目指挥群。我们欢迎代码、测试、产品设计、文档、Provider 适配和安全研究贡献。

## 开始之前

1. 搜索现有 Issue，避免重复工作。
2. Bug 可以直接提交修复；较大的功能或架构变化先创建 Issue 讨论边界。
3. 不要在 Issue、PR、日志、截图或测试夹具中提交 API Key、访问令牌、私人路径数据或真实用户内容。

## 本地开发

```bash
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev
```

提交前运行：

```bash
npm test
npm run test:skill
```

Provider 适配器测试必须使用 mock，不得依赖付费 API 或贡献者私有凭据。

## 分支与提交

- 从 `main` 创建短生命周期分支，例如 `feat/provider-glm`、`fix/task-state`。
- 一个 PR 解决一个清晰问题，避免混入无关格式化或本机文件。
- 提交信息使用简短动词开头，例如“新增 Kimi Provider 契约测试”。
- UI 变更请附截图；行为变更请附测试或可复现步骤。

## PR 验收

- 说明改了什么、为什么改、用户影响和验证方式。
- 新 Provider 必须说明传输协议、能力、失败语义、用量字段和安全边界。
- 不得绕过用户授权、禁用系统安全、读取 Codex 私有认证文件或写 Codex SQLite。
- Codex 的电脑、浏览器、Git 与发布能力必须保持原生执行，不得通过第三方模型代理。

## 推荐贡献方向

- Windows/macOS/Linux 安装与诊断改进。
- GLM、Kimi 和其他 Provider 的独立适配器与契约测试。
- 多 worktree 文件所有权和合并队列。
- 可访问性、国际化、性能和端到端测试。
- Obsidian 写入审批、上下文仪表只读适配和可验证成本统计。

参与项目即表示同意遵守 [行为准则](CODE_OF_CONDUCT.md)。安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。
