# Safety contract

- Treat `.env.local` and all provider credentials as local secrets. Never include their values in terminal output, Git, issues, pull requests, chat messages, screenshots, logs, or Obsidian.
- Do not inspect Codex authentication files or databases. Codex execution remains native and user-owned.
- The companion service may call only explicitly configured external Provider endpoints. It must not change global proxy variables or operating-system security settings.
- Actual external model invocation consumes quota and requires explicit user approval. Health checks and contract tests must use configuration state or mocks, not paid calls.
- Computer control, browser submission, Git push, release, deletion, purchase, and external messages always require user authorization.
- Uninstall only the resolved `ai-project-command-center` installation directory after the user confirms the exact path. Never delete a home directory, repository root, or unresolved path.
