import { loadLocalEnv } from "./load-local-env.mjs";
import { readCompanionConfig } from "../src/companion/config.js";
import { listenCompanion } from "../src/companion/server.js";

loadLocalEnv();
const config = readCompanionConfig(process.env);
const runtime = await listenCompanion({ config });
console.log(`AI 项目指挥群伴侣服务已启动：http://${config.host}:${config.port}`);

for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => runtime.server.close(() => process.exit(0)));
