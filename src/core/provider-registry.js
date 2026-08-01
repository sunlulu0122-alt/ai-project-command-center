export class ProviderRegistry {
  #providers = new Map();

  register(descriptor, adapter) {
    if (!descriptor?.id || !descriptor?.transport) throw new TypeError("Provider 配置缺少 id 或 transport");
    if (descriptor.id === "codex" && descriptor.transport !== "native-codex") {
      throw new Error("Codex 必须保持原生直连，不能通过第三方模型代理");
    }
    if (typeof adapter?.invoke !== "function") throw new TypeError("Provider adapter 必须实现 invoke");
    this.#providers.set(descriptor.id, { descriptor: { ...descriptor }, adapter });
    return this;
  }

  has(id) {
    return this.#providers.has(id);
  }

  descriptor(id) {
    const entry = this.#providers.get(id);
    return entry ? { ...entry.descriptor } : null;
  }

  async invoke(id, request) {
    const entry = this.#providers.get(id);
    if (!entry) throw new Error(`Provider 未注册：${id}`);
    return entry.adapter.invoke(request);
  }
}
