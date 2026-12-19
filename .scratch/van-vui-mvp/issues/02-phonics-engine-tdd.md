# 02: Vietnamese SGK Phonics Engine & Shared Contracts (TDD)

**What to build:** Deliver `@vanvui/phonics-engine` (pure TypeScript deep module handling all 29 letters, 11 digraphs, 6 tones, 115+ rimes, SGK spelling decomposition, orthographic rules `c/k/q`, `g/gh`, `ng/ngh`, `gi+i/iê`, `qu`, checked-syllable rules, 5-stage curriculum, and Leitner SRS) and `@vanvui/shared-contracts` Zod DTOs.

**Blocked by:** 01: Governance, Research Artifacts & Eval Decision Database

**Status:** ready-for-agent

- [ ] All SGK edge-case spelling tests pass (`giếng, gì, gìn, quạt, quyển, mướp, cặp, kiến, ghế, nghệ, áo, yên`)
- [ ] `blendSyllable` enforces orthography & checked-rime rules with child-friendly Vietnamese explanations
- [ ] `pnpm --filter @vanvui/phonics-engine test` and `pnpm --filter @vanvui/shared-contracts typecheck` pass
