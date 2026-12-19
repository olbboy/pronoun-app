# 08: Full-Stack Integration, Iterative Visual QA Loop & Cloudflare Deploy Docs

**What to build:** Run full-stack integration against live local `wrangler dev --local` D1 + built `apps/web`, execute multi-round Playwright Chromium visual/mobile/a11y QA (`scripts/qa-visual-audit.mjs` + `render-check.mjs`), visually inspect screenshots across 375px/768px/1440px, iterate fixes until passing Awwwards/Webby/FWA rubric, finalize `README.md`, and verify Eval DB.

**Blocked by:** 07: Blending Stage Sandbox, Tone Pitch Playground, Letter Garden & Parent Corner

**Status:** ready-for-agent

- [ ] `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm qa:visual` all pass with exit code 0
- [ ] Minimum 2 visual critique-fix-recheck rounds logged with rubric score ≥ 22/24 and zero items < 2
- [ ] Zero horizontal overflow at 375px, fonts verified loaded, zero console/network errors, zero orphan processes
