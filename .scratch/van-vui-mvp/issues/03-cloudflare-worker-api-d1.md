# 03: Cloudflare Worker Backend API & Indexed D1 Layer

**What to build:** Deliver standalone `apps/api` (Hono + Cloudflare Workers + D1 SQLite migrations + `StorageRepositoryPort` seam) supporting health, OpenAPI 3.1, phonics spell/blend API, anonymous Family Sync Code households, child profiles, idempotent batched progress sync, custom family words, and parent settings.

**Blocked by:** 02: Vietnamese SGK Phonics Engine & Shared Contracts (TDD)

**Status:** ready-for-agent

- [ ] Indexed D1 migration applies cleanly locally (`wrangler d1 migrations apply --local`)
- [ ] Full HTTP seam Vitest suite passes covering validation, idempotent sync, custom words, and dashboard queries
- [ ] `pnpm --filter @vanvui/api typecheck && pnpm --filter @vanvui/api test` passes
