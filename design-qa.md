# Design QA

## Evidence

- Source visual truth: `/Users/sunlulu/Desktop/Codex开发专用/AI项目指挥群/design/selected-interface-reference.png`
- Browser-rendered implementation: `/Users/sunlulu/Desktop/Codex开发专用/AI项目指挥群/design/implementation-final.png`
- Combined full-view comparison: `/Users/sunlulu/Desktop/Codex开发专用/AI项目指挥群/design/design-comparison.png`
- Combined focused inspector comparison: `/Users/sunlulu/Desktop/Codex开发专用/AI项目指挥群/design/design-comparison-inspector.png`
- Source pixels: 1487 × 1058.
- Implementation pixels: 1487 × 1038, captured from a 1487 × 1058 CSS viewport in the Codex in-app browser at device density 1. The browser capture omits 20 px of its surrounding surface; the comparison board top-aligns both native-resolution images and leaves the implementation's 20 px remainder blank. No image was scaled for final comparison.
- State: desktop, light theme, project group open, backend permission node selected, professional mode active.

## Full-view comparison

The implementation preserves the selected fusion design's main information architecture: project/room rail, group conversation, executable task graph, and selected-node action panel. The green/white/gray token system, dense desktop rhythm, compact status chips, three-region hierarchy, and red blocked-task action remain visually consistent. The new novice/professional switch and the truthful prototype-data badge are intentional product additions.

## Focused-region comparison

The inspector was compared separately because full-view text was too small to judge. The final implementation keeps the source's title, blocked status, owner/model metadata, issue summary, evidence location, quality gates, and red rework action. Values now stay inside a 260 px panel and have measured 162 px text columns with no scroll-width overflow.

## Required fidelity surfaces

- Fonts and typography: Noto Sans SC/PingFang SC fallbacks preserve the compact Chinese UI hierarchy; weights, wrapping and small metadata remain readable. No actionable mismatch remains.
- Spacing and layout rhythm: primary columns, borders, compact rows and task-card spacing follow the source. The responsive 1024 px layout intentionally hides the duplicate inline inspector in split view; full task-graph view retains it.
- Colors and visual tokens: semantic green, blue, amber and red states map consistently to success, running, waiting and blocked states. Contrast is sufficient for the tested desktop states.
- Image quality and asset fidelity: built-in agents use maintained DeepSeek/OpenAI/Codex brand icons, per the user's updated instruction. There are no placeholder portraits, emoji, CSS drawings or handcrafted SVG substitutes.
- Copy and content: novice copy uses plain actions and hides implementation detail; professional mode exposes routing, cost and evidence. Demo values are explicitly labeled and no context percentage is fabricated.
- Icons: Phosphor interface icons and maintained model brand icons are aligned and stylistically consistent.
- Accessibility: semantic buttons, labels, headings, text alternatives and keyboard-addressable controls are present. No console errors were recorded.

## Interaction and browser verification

- Switched between novice and professional modes; professional-only budget and model-routing details appeared, and mode choice persisted locally.
- Published a task from the group composer; the new task message appeared in the conversation.
- Switched between group chat and full task graph.
- Selected a completed node; generic evidence appeared and the rework action stayed hidden.
- Selected the blocked backend node; the rework action appeared, changed the node to reworking, and wrote the action back to group chat.
- Tested 1024 × 768, 1280 × 800 and 1487 × 1058 desktop viewports. Final page-level horizontal overflow: none.
- Browser console errors: none.

## Comparison history

### Iteration 1

- [P2] At 1024 px, the split-view workflow minimum columns extended beyond the visible workspace and clipped the duplicate inspector.
  - Fix: added the 1100 px responsive layout, removed the duplicate inline inspector only in compact split view, and retained a 250 px inspector in full task-graph view.
  - Post-fix evidence: viewport, workspace and workflow right edges all measured 1024 px; body scroll width remained 1024 px.
- [P2] At the selected desktop viewport, the initial graph/inspector minimums could push part of the inspector beyond the workflow region.
  - Fix: changed the desktop workflow grid to `minmax(380px, 1fr) 260px` and converted metadata rows to a bounded two-column grid.
  - Post-fix evidence: inspector measured exactly 260 px; each value column measured 162 px with `scrollWidth === clientWidth`.

### Iteration 2

- Re-captured the implementation at the same selected state and compared the full view plus focused inspector region.
- No actionable P0, P1 or P2 findings remain.

## Accepted P3 differences

- The source mock includes an inspector discussion-history subpanel. The MVP keeps the same evidence in group chat to reduce duplicate UI; a threaded inspector history can be added after the local event store is connected.
- The implementation places the novice/professional controls in the project header and adds a thin truthful-data strip. These are required by the updated product scope.
- Model portraits from the mock were replaced by maintained provider/model brand marks, following the user's explicit direction.

## Implementation checklist

- [x] Match the fusion layout and semantic state palette.
- [x] Keep core controls functional.
- [x] Remove fabricated context readings and clearly label demo data.
- [x] Verify responsive desktop widths and console state.
- [x] Re-compare final browser evidence with the source visual.

final result: passed
