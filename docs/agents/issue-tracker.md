# Issue Tracker — Local Markdown

Issues and implementation specs for this repository are tracked as local markdown files under `.scratch/<feature-slug>/`.

## Layout

- Spec: `.scratch/<feature-slug>/spec.md`
- Tickets: `.scratch/<feature-slug>/issues/<NN>-<slug>.md` (one ticket per file, numbered `01`, `02`, ... in dependency order).

## Conventions

- Each ticket represents a **vertical tracer-bullet slice** delivering end-to-end verifiable behavior across relevant layers.
- Each ticket explicitly declares `Blocked by:` listing blocking ticket numbers/titles or `None (can start immediately)`.
- Track status inline via `**Status:** ready-for-agent | in-progress | done` and acceptance criteria checkboxes.
- PRs as a request surface: **off**.
