---
name: ai-project-command-center
description: Install, start, diagnose, update, configure, or uninstall the open-source AI Project Command Center local app and its Codex Skill. Use when a user shares this repository or Skill link and asks Codex to install the AI 项目指挥群, run its local group-chat/task-graph interface, connect an optional DeepSeek provider safely, check the companion service, update an existing installation, or remove it on macOS, Windows, or Linux.
---

# AI Project Command Center

Use the deterministic manager script for lifecycle actions. Keep Codex native execution isolated from external providers.

## Safety gate

Read [references/safety.md](references/safety.md) before installation, provider configuration, external model invocation, or uninstall.

- Never read `~/.codex/auth.json` or write Codex SQLite.
- Never route Codex/OpenAI traffic through the DeepSeek channel.
- Never echo, log, commit, or upload API keys.
- Require explicit user approval before an external model call, Git push, browser submission, computer control, publication, purchase, or deletion.
- Bind the companion service to a loopback address only.

## Choose the workflow

- Install: run `node scripts/manage.mjs install`, then `node scripts/manage.mjs doctor`.
- Start: run `node scripts/manage.mjs start`; keep it running while the user uses the app.
- Diagnose: run `node scripts/manage.mjs doctor` and report each failed check without inventing success.
- Update: ensure the installation has no uncommitted user changes, then run `node scripts/manage.mjs update` and `node scripts/manage.mjs doctor`.
- Uninstall: explain the exact target, obtain explicit confirmation, then run `node scripts/manage.mjs uninstall --yes`.
- Configure a provider: read [references/configuration.md](references/configuration.md), create or update `.env.local` without exposing values, restart, then diagnose. Do not perform a paid test call unless the user separately approves it.

Set `AI_PROJECT_COMMAND_CENTER_HOME` only when the user requests a custom install directory. Otherwise use the manager default under the user's `.codex` directory.

## Installation result

Confirm all of the following:

1. Repository checkout exists at the resolved install directory.
2. `npm ci --ignore-scripts` completed successfully.
3. `.env.local` exists and contains no committed credentials.
4. `doctor` reports Node, npm, Git, project files, and companion health honestly.
5. The UI is available at `http://127.0.0.1:4173/` after start.

If Node, npm, Git, the network, or a port is unavailable, stop and report the exact blocker. Do not weaken system security or expose the service publicly.
