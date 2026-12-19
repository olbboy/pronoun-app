# 01: Governance, Research Artifacts & Eval Decision Database

**What to build:** Establish Matt Pocock domain docs (`GLOSSARY.md`, `docs/adr/`, `CLAUDE.md`), persist Deep Research Findings Packet + Verification Log + Essential Questions Charter + Mobbin UX Study, and create synchronized `data/eval-decisions.sqlite` + `data/eval-decisions.csv`.

**Blocked by:** None (can start immediately)

**Status:** in-progress

- [ ] Domain glossary (`GLOSSARY.md`) and 4 ADRs written without implementation leakage
- [ ] Deep research packet, verification log, essential questions charter, and Mobbin study saved under `plans/reports/`
- [ ] `node scripts/eval-db.mjs verify` passes with matching SQLite and CSV rows
