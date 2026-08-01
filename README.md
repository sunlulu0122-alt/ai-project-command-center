# AI 项目指挥群

一个本地优先、可审计的多模型项目协作工作台：用群聊管理沟通，用任务图管理依赖、审查、返工、授权和交付。

![AI 项目指挥群界面](design/implementation-final.png)

> 当前版本：`0.1.0` 公开预览。项目已具备本地工作区、任务路由、质量门禁、伴侣服务和 Provider 契约；自动执行完整多 Agent 项目闭环仍在建设中。

当前版本已在 macOS 完成真实运行验证。生命周期脚本按 Node.js 跨平台方式实现，但 Windows 和 Linux 尚未完成真实机器验证，欢迎社区协助测试。

仓库包含 [`docs/ci-template.yml`](docs/ci-template.yml) CI 模板；维护者当前 GitHub OAuth 会话缺少 `workflow` 权限，因此自动 CI 尚未激活。所有公开版门禁已在本机执行，激活任务会作为公开 Issue 跟踪。

## 为什么做这个项目

- 让低成本模型处理适合它们的开发工作，把高能力模型留给审查、视觉和高风险决策。
- 让小白用户只关注目标、进度和必要确认，同时让专业开发者查看路由、证据、成本和质量门禁。
- 用可执行任务图约束开发、审查、返工和发布顺序，减少多 Agent 同时修改造成的混乱。
- 保持 Codex 原生执行与第三方模型网络隔离，避免第三方 Provider 故障影响 Codex 主通道。

## 已实现

- 群聊式项目界面与可执行任务图。
- 小白模式和专业模式，共用同一份项目状态。
- 浏览器本地持久化的项目、群组、任务、通知和设置。
- 能力、成本、速度和风险驱动的模型路由内核。
- 审查、返工、用户授权和执行状态机。
- 本地伴侣服务：只绑定回环地址，提供健康检查、路由和 Provider 契约。
- 可选 DeepSeek OpenAI-compatible 适配器；密钥只从 `.env.local` 读取。
- Codex 原生交接适配器；不代理电脑、浏览器、Git 或发布操作。
- Obsidian 记忆摘要生成与敏感字段过滤。
- 上下文仪表交接判定：只接受真实 `usedPercent`，支持阈值和关闭开关。
- 可安装、启动、诊断、更新和卸载的 Codex Skill。

## 快速开始

需要 Node.js 20+、npm 和 Git。

```bash
git clone https://github.com/sunlulu0122-alt/ai-project-command-center.git
cd ai-project-command-center
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev
```

打开 <http://127.0.0.1:4173/>。未配置外部 Provider 时，项目仍可使用安全的本地规划模式。

### 可选：连接 DeepSeek

在本机 `.env.local` 中填写：

```dotenv
DEEPSEEK_API_KEY=your-local-key
DEEPSEEK_MODEL=your-provider-model-id
```

不要把 `.env.local`、密钥或真实调用日志提交到 Git。实际模型调用会消耗额度，伴侣服务要求显式批准头；健康检查不会发起付费请求。

## 作为 Codex Skill 安装

把本仓库链接发给 Codex，并说：

> 安装这个 AI 项目指挥群

Skill 位于 [`skill/ai-project-command-center`](skill/ai-project-command-center)，包含确定性的安装、启动、诊断、更新和卸载脚本。

## 架构与安全边界

```mermaid
flowchart LR
  UI["群聊 + 任务图"] --> Local["本地编排内核"]
  Local --> Companion["回环地址伴侣服务"]
  Companion --> DeepSeek["可选 DeepSeek Provider"]
  Local --> Handoff["Codex 原生交接"]
  Handoff --> Codex["Codex 原生工具与授权"]
  Local --> Memory["过滤后的 Obsidian 摘要"]
```

- 不读取 `~/.codex/auth.json`，不写 Codex SQLite。
- 不修改全局代理，不把 Codex/OpenAI 流量转发给 DeepSeek。
- 外部模型调用、Git 推送、发布、浏览器提交、电脑控制和删除始终需要用户授权。
- 成本与 Token 只展示 Provider 返回的可验证数据，不使用演示数字冒充真实账单。

详细设计见 [架构说明](docs/ARCHITECTURE.md) 和 [安全政策](SECURITY.md)。

## 开发与测试

```bash
npm test
npm run test:skill
```

当前自动测试覆盖路由、状态机、授权、上下文交接、敏感信息过滤、本地状态、Provider 适配器、伴侣服务和静态站点打包。

## 一起完善

欢迎产品、前端、后端、模型适配、安全、测试、文档和跨平台开发者参与。请先阅读 [贡献指南](CONTRIBUTING.md) 和 [路线图](ROADMAP.md)，再从带有 `good first issue` 或 `help wanted` 标签的任务开始。

## 许可证

[MIT](LICENSE)。第三方品牌图标许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。品牌名称和标识归各自权利人所有。
