# Implementation Plan — Vần Vui (Nền tảng Học Đánh Vần Tiếng Việt 3–6 Tuổi)

- **Plan Slug:** `261220-van-vui-platform`
- **Status:** In Execution
- **Related Artifacts:**
  - Essential Questions Charter: `plans/reports/essential-questions-charter.md`
  - Deep Research Findings Packet: `plans/reports/findings-packet-261220-0200-vietnamese-kids-phonics.md`
  - Verification Log: `plans/reports/verification-log-261220-0200-vietnamese-kids-phonics.md`
  - Mobbin UX Architecture: `plans/reports/mobbin-ux-architecture-261220.md`
  - Product Spec: `.scratch/van-vui-mvp/spec.md`
  - Domain Glossary & ADRs: `GLOSSARY.md`, `docs/adr/`
  - Autonomous Eval Database: `data/eval-decisions.sqlite`, `data/eval-decisions.csv`

## Phases

| Phase | Scope | Primary Verification |
|---|---|---|
| 01 | Governance, Research Reports, Domain Model, Eval SQLite/CSV DB | `node scripts/eval-db.mjs verify` |
| 02 | Monorepo + `@vanvui/phonics-engine` (TDD) + `@vanvui/shared-contracts` | `pnpm --filter @vanvui/phonics-engine test` |
| 03 | Backend `apps/api` (Cloudflare Worker + Hono + D1 SQLite) | `pnpm --filter @vanvui/api test` + local D1 migration |
| 04 | Bespoke Gouache Illustrations + Pre-rendered Vietnamese MP3 Audio | Asset audit + `ffprobe` stream validation |
| 05 | Frontend `apps/web` (React 19 + shadcn/ui + Tailwind v4 + GSAP + 8 screens) | `pnpm --filter @vanvui/web build` |
| 06 | Full-Stack Local D1 Integration Verification | End-to-end sync persistence test |
| 07 | Multi-Round Awwwards/Webby/FWA + `/so-chon-skill` Visual & Mobile QA Loop | `pnpm qa:visual` + `render-check.mjs` + visual inspection |
| 08 | Final Standards/Spec Review, Cleanup & Cloudflare 100% Free Deploy Guide | All checks green + zero orphan servers |
