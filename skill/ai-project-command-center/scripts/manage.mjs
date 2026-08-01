#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const REPOSITORY = "https://github.com/sunlulu0122-alt/ai-project-command-center.git";
const APP_NAME = "ai-project-command-center";
const defaultTarget = path.join(os.homedir(), ".codex", APP_NAME);
const target = path.resolve(process.env.AI_PROJECT_COMMAND_CENTER_HOME || defaultTarget);
const command = process.argv[2] || "doctor";
const yes = process.argv.includes("--yes");

function run(program, args, options = {}) {
  const executable = process.platform === "win32" && program === "npm" ? "npm.cmd" : program;
  const result = spawnSync(executable, args, { cwd: options.cwd, encoding: "utf8", stdio: options.capture ? "pipe" : "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${program} ${args.join(" ")} 失败（退出码 ${result.status}）`);
  return result.stdout?.trim() ?? "";
}

function exists(program, versionArgs = ["--version"]) {
  try {
    return run(program, versionArgs, { capture: true }).split(/\r?\n/)[0];
  } catch {
    return null;
  }
}

function assertSafeTarget() {
  if (path.basename(target) !== APP_NAME) throw new Error(`拒绝操作不安全的目标路径：${target}`);
  if (target === path.parse(target).root || target === os.homedir()) throw new Error("拒绝操作系统根目录或用户主目录");
}

function ensureEnvironmentFile() {
  const output = path.join(target, ".env.local");
  const example = path.join(target, ".env.example");
  if (!fs.existsSync(output) && fs.existsSync(example)) fs.copyFileSync(example, output, fs.constants.COPYFILE_EXCL);
}

async function health() {
  try {
    const response = await fetch("http://127.0.0.1:8787/api/health", { signal: AbortSignal.timeout(1200) });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return "未运行";
    const payload = await response.json();
    return payload.status === "ok" ? `已运行 v${payload.version ?? "unknown"}` : "响应异常";
  } catch {
    return "未运行";
  }
}

async function doctor() {
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  const npmVersion = exists("npm");
  const gitVersion = exists("git");
  const healthStatus = await health();
  const checks = [
    ["Node.js >= 20", nodeMajor >= 20, process.version],
    ["npm", Boolean(npmVersion), npmVersion || "未找到"],
    ["Git", Boolean(gitVersion), gitVersion || "未找到"],
    ["安装目录", fs.existsSync(target), target],
    ["项目清单", fs.existsSync(path.join(target, "package.json")), path.join(target, "package.json")],
    ["本地配置", fs.existsSync(path.join(target, ".env.local")), "只检查文件是否存在，不读取或显示密钥"],
    ["伴侣服务", healthStatus.startsWith("已运行"), healthStatus],
  ];
  for (const [name, passed, detail] of checks) console.log(`${passed ? "✓" : "·"} ${name}: ${detail}`);
  const required = checks.slice(0, 6).every((item) => item[1]);
  if (!required) process.exitCode = 1;
}

async function install() {
  assertSafeTarget();
  if (!exists("git") || !exists("npm")) throw new Error("安装需要 Git 和 npm");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target)) {
    if (!fs.existsSync(path.join(target, ".git"))) throw new Error(`目标目录已存在但不是 Git 仓库：${target}`);
    console.log(`复用现有安装：${target}`);
  } else {
    run("git", ["clone", "--depth", "1", REPOSITORY, target]);
  }
  run("npm", ["ci", "--ignore-scripts"], { cwd: target });
  ensureEnvironmentFile();
  console.log(`安装完成：${target}`);
  await doctor();
}

async function update() {
  assertSafeTarget();
  if (!fs.existsSync(path.join(target, ".git"))) throw new Error(`未找到安装：${target}`);
  const dirty = run("git", ["status", "--porcelain"], { cwd: target, capture: true });
  if (dirty) throw new Error("安装目录存在未提交修改，拒绝覆盖；请先保存或提交这些修改");
  run("git", ["pull", "--ff-only"], { cwd: target });
  run("npm", ["ci", "--ignore-scripts"], { cwd: target });
  ensureEnvironmentFile();
  console.log(`更新完成：${target}`);
  await doctor();
}

function start() {
  if (!fs.existsSync(path.join(target, "package.json"))) throw new Error(`未找到安装：${target}`);
  const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
  const child = spawn(npmCommand, ["run", "dev"], { cwd: target, stdio: "inherit", env: process.env });
  child.once("exit", (code) => { process.exitCode = code ?? 0; });
}

function uninstall() {
  assertSafeTarget();
  if (!yes) throw new Error(`卸载会删除 ${target}；取得用户明确确认后使用 uninstall --yes`);
  if (!fs.existsSync(target)) return console.log(`未找到安装：${target}`);
  fs.rmSync(target, { recursive: true, force: false });
  console.log(`已删除安装目录：${target}`);
}

try {
  if (command === "install") await install();
  else if (command === "update") await update();
  else if (command === "start") start();
  else if (command === "doctor" || command === "diagnose") await doctor();
  else if (command === "uninstall") uninstall();
  else throw new Error(`未知命令：${command}`);
} catch (error) {
  console.error(`错误：${error.message}`);
  process.exitCode = 1;
}
