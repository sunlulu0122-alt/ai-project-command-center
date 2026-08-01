export function createNativeCodexAdapter() {
  return {
    descriptor: {
      id: "codex",
      transport: "native-codex",
      configured: true,
      model: null,
    },

    async invoke(request = {}) {
      return {
        status: "native-execution-required",
        provider: "codex",
        transport: "native-codex",
        task: request.task ?? null,
        reason: "Codex 的电脑、浏览器、Git 与发布操作必须由当前 Codex 原生任务在用户授权后执行，伴侣服务不会代理这些操作。",
      };
    },
  };
}
