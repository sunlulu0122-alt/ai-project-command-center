import fs from "node:fs";
import path from "node:path";

const root = path.resolve("skill/ai-project-command-center");
const required = ["SKILL.md", "agents/openai.yaml", "scripts/manage.mjs", "references/safety.md", "references/configuration.md"];
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Skill 缺少文件：${file}`);
}

const skill = fs.readFileSync(path.join(root, "SKILL.md"), "utf8");
if (!skill.startsWith("---\nname: ai-project-command-center\ndescription:")) throw new Error("SKILL.md frontmatter 无效");
if (!skill.includes("references/safety.md")) throw new Error("SKILL.md 未引用安全规则");
if (/\[TODO|TODO:/.test(skill)) throw new Error("SKILL.md 仍包含占位内容");

const openai = fs.readFileSync(path.join(root, "agents/openai.yaml"), "utf8");
if (!openai.includes("$ai-project-command-center")) throw new Error("openai.yaml 默认提示未引用 Skill 名称");
console.log("Skill package validation passed");
