# Domain Documentation Layout

This repository uses a **single-context** domain documentation layout:

- Root glossary: `GLOSSARY.md` — pure domain vocabulary shared across pedagogy, product, backend, frontend, and tests. Contains zero implementation details.
- Architectural Decision Records: `docs/adr/<NNNN>-<slug>.md` — recorded only for decisions that are hard to reverse, surprising without context, and the result of a genuine trade-off.

## Consumer Rules

- Read `GLOSSARY.md` before designing interfaces, writing specs/tickets, or naming tests.
- Use the canonical terms from `GLOSSARY.md` in copy, schemas, API routes, and test descriptions; avoid the "Không gọi là" aliases.
- Respect active ADRs in `docs/adr/`; supersede rather than silently contradict an accepted ADR.
