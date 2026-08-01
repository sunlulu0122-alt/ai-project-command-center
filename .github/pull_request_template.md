## 变更内容

<!-- 说明做了什么。 -->

## 原因与影响

<!-- 说明为什么要改，以及对用户、兼容性、成本或安全的影响。 -->

## 验证

- [ ] `npm test`
- [ ] `npm run test:skill`
- [ ] UI 变更附截图
- [ ] Provider 测试使用 mock，未提交凭据或真实用户数据

## 安全边界

- [ ] 未读取 Codex 私有认证文件或写 Codex SQLite
- [ ] 未绕过用户批准或把 Codex 流量转发给第三方 Provider
- [ ] 未提交 `.env.local`、API Key、令牌、构建缓存或本机私有文件
