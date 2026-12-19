# Vần Vui — Agent & Engineering Guide

## Project Overview

**Vần Vui** ("Ngôi Làng Đánh Vần") là ứng dụng web tương tác hỗ trợ trẻ em 3–6 tuổi học đánh vần Tiếng Việt theo chuẩn Chương trình GDPT 2018 (SGK *Tiếng Việt 1 — Kết nối tri thức với cuộc sống*), tách biệt rõ ràng Frontend (`apps/web`) và Backend (`apps/api`), vận hành 100% miễn phí trên Cloudflare (Workers Static Assets + Workers + D1 SQLite).

## Workspace Layout

- `packages/phonics-engine` — Deep module thuần TypeScript: quy tắc đánh vần SGK, tách âm–vần–thanh, kiểm tra chính tả (`c/k/q`, `g/gh`, `ng/ngh`, `gi+i/iê`, `qu`, vần khép), lộ trình 5 chặng, thuật toán SRS Leitner.
- `packages/shared-contracts` — Schema Zod và DTO chia sẻ giữa Frontend và Backend.
- `apps/api` — Backend Cloudflare Worker (Hono + D1 SQLite + OpenAPI) sử dụng `StorageRepositoryPort` seam (`D1Repository` + `MemoryRepository`).
- `apps/web` — Frontend React 19 + Vite + Tailwind v4 + `shadcn/ui` + GSAP + PWA + Multi-tier Vietnamese Audio Engine.
- `data/eval-decisions.sqlite` & `data/eval-decisions.csv` — Cơ sở dữ liệu ghi nhận mọi quyết định tự chủ để chủ dự án rà soát.
- `plans/reports/` — Essential Questions Charter, Deep Research Findings Packet, Verification Log, Mobbin UX Architecture Study.

## Commands

- `pnpm typecheck` — Typecheck toàn bộ workspaces.
- `pnpm test` — Chạy toàn bộ Vitest seam tests (`phonics-engine` + `api`).
- `pnpm build` — Build packages và production bundles (`web` + `api` dry-run).
- `pnpm dev:api` — Chạy Cloudflare Worker + D1 cục bộ (port `8787`).
- `pnpm dev:web` — Chạy Vite Frontend dev server (port `5173`).
- `pnpm qa:visual` — Chạy kiểm thử tự động đa độ rộng màn hình (375, 390, 768, 1440px) bằng Chromium.
- `node scripts/eval-db.mjs verify` — Kiểm tra đồng bộ giữa `data/eval-decisions.sqlite` và `data/eval-decisions.csv`.

## Coding & Design Standards

- Luôn dùng thuật ngữ chuẩn trong `GLOSSARY.md`; tôn trọng các quyết định kiến trúc trong `docs/adr/`.
- Kiểm thử tại **seam** công khai (giao diện module và HTTP routes), không mock chi tiết nội bộ.
- Mọi màn hình trẻ em phải dùng font nét đơn (`Playpen Sans`, `Andika`), mục tiêu chạm ≥ 56px, không dùng hiệu ứng `transition: all`, luôn tôn trọng `prefers-reduced-motion` và `@media (hover: hover)`.
- Đánh giá mọi thay đổi UI theo `docs/ui-so-chon-skill-audit.md` (`/so-chon-skill`).

## Agent skills

### Issue tracker

Product specs and tracer-bullet vertical-slice tickets live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Use the single-context domain layout rooted at `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
