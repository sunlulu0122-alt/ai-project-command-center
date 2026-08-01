import { spawn } from "node:child_process";
import { loadLocalEnv } from "./load-local-env.mjs";
import { readCompanionConfig } from "../src/companion/config.js";
import { listenCompanion } from "../src/companion/server.js";

loadLocalEnv();
const config = readCompanionConfig(process.env);
const runtime = await listenCompanion({ config });
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const ui = spawn(npmCommand, ["run", "dev:ui"], { stdio: "inherit", env: process.env });
console.log(`本地伴侣服务：http://${config.host}:${config.port}`);

let closing = false;
async function close(code = 0) {
  if (closing) return;
  closing = true;
  if (!ui.killed) ui.kill("SIGTERM");
  await new Promise((resolve) => runtime.server.close(resolve));
  process.exitCode = code;
}

ui.once("exit", (code) => close(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => close(0));
