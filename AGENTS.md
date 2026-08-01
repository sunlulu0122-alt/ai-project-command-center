# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Product decisions

- The product is a reusable project-development operating system, not a single-project dashboard.
- Support both novice and professional users. Novice mode favors plain-language guidance and safe defaults; professional mode exposes model routing, context, cost, file scope, branches, and quality gates. Both modes operate on the same project state.
- The primary experience combines a WeChat-familiar project group conversation with a first-class executable task graph.
- Keep native Codex execution isolated from third-party model provider routes. Never require all GPT traffic to pass through a third-party model proxy.
- Use provider/model brand marks from a maintained icon library for built-in agents. Let users replace those marks in settings; do not spend product time on custom agent portrait generation.
- Do not display hidden chain-of-thought. Show decisions, evidence, errors, approvals, and next actions only.
