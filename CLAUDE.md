# Vần Vui — Agent & Engineering Guide

## Project Overview

**Vần Vui** ("Ngôi Làng Đánh Vần") là ứng dụng web tương tác hỗ trợ trẻ em 3–6 tuổi học đánh vần Tiếng Việt theo chuẩn Chương trình GDPT 2018 (SGK *Tiếng Việt 1 — Kết nối tri thức với cuộc sống*), tách biệt rõ ràng Frontend (`apps/web`) và Backend (`apps/api`), vận hành 100% miễn phí trên Cloudflare (Workers Static Assets + Workers + D1 SQLite).

## Workspace Layout

- `packages/phonics-engine` — Deep module thuần TypeScript: quy tắc đánh vần SGK, tách âm–vần–thanh, kiểm tra chính tả (`c/k/q`, `g/gh`, `ng/ngh`, `gi+i/iê`, `qu`, vần khép), lộ trình 5 chặng, thuật toán SRS Leitner.
- `packages/shared-contracts` — Schema Zod và DTO chia sẻ giữa Frontend và Backend.
- `apps/api` — Backend Cloudflare Worker (Hono + D1 SQLite + OpenAPI) sử dụng `StorageRepositoryPort` seam (`D1Repository` + `MemoryRepository`).
- `apps/web` — Frontend React 19 + Vite + Tailwind v4 + `shadcn/ui` + GSAP + PWA + Multi-tier Vietnamese Audio Engine.
- `apps/web/ios` + `apps/web/capacitor.config.ts` — Vỏ iOS (Capacitor 9) bọc bản web cho iPhone và iPad; mọi khác biệt nền tảng đi qua `apps/web/src/lib/platform/` (xem `docs/adr/0005-ios-capacitor-shell.md`).
- `apps/native-ios` — Bản native iOS (SwiftUI, iPhone và iPad, iOS 18+). Gói Swift `Packages/VanVuiCore` chạy chính lõi `phonics-engine` trong JavaScriptCore; âm thanh và tranh tham chiếu thẳng `apps/web/public`; dự án Xcode sinh từ `project.yml` bằng XcodeGen (xem `docs/adr/0006-native-ios-swiftui-app.md` và `docs/native-ios-guide.md`).
- `data/eval-decisions.sqlite` & `data/eval-decisions.csv` — Cơ sở dữ liệu ghi nhận mọi quyết định tự chủ để chủ dự án rà soát.
- `plans/reports/` — Essential Questions Charter, Deep Research Findings Packet, Verification Log, Mobbin UX Architecture Study.

## Commands

- `pnpm typecheck` — Typecheck toàn bộ workspaces.
- `pnpm test` — Chạy toàn bộ Vitest seam tests (`phonics-engine` + `api` + `web`).
- `pnpm build` — Build packages và production bundles (`web` + `api` dry-run).
- `pnpm dev:api` — Chạy Cloudflare Worker + D1 cục bộ (port `8787`).
- `pnpm dev:web` — Chạy Vite Frontend dev server (port `5173`).
- `pnpm qa:visual` — Chạy kiểm thử tự động đa độ rộng màn hình (375, 390, 768, 820, 1024, 1440px) bằng Chromium.
- `pnpm qa:ios` — Cùng bộ kiểm thử trên ma trận iPhone và iPad (393×852, 852×393, 820×1180, 1180×820, 590×820, có giả lập chạm).
- `pnpm build:ios` — Dựng web ở chế độ `ios` rồi chép sang dự án Xcode (`cap sync ios`); `pnpm ios:open` mở Xcode.
- `pnpm native:engine` — Đóng gói lại lõi đánh vần cho bản native (bắt buộc sau mỗi thay đổi ở `packages/phonics-engine`); `pnpm native:test` kiểm gói còn mới rồi chạy kiểm thử Swift; `pnpm native:open` sinh dự án và mở Xcode; `pnpm native:tokens`, `pnpm native:fonts` sinh lại bảng màu và phông.
- `node scripts/generate-spoken-lines.mjs --check` — Kiểm mọi câu nói của bản native đã có giọng cô giáo hai miền; bỏ `--check` để thu câu còn thiếu (cần khóa Vbee).
- `python3 scripts/ios-brand-assets.py` — Sinh lại biểu tượng ứng dụng và màn chờ iOS từ ảnh linh vật.
- `node scripts/eval-db.mjs verify` — Kiểm tra đồng bộ giữa `data/eval-decisions.sqlite` và `data/eval-decisions.csv`.

## Coding & Design Standards

- Luôn dùng thuật ngữ chuẩn trong `GLOSSARY.md`; tôn trọng các quyết định kiến trúc trong `docs/adr/`.
- Kiểm thử tại **seam** công khai (giao diện module và HTTP routes), không mock chi tiết nội bộ.
- Mọi màn hình trẻ em phải dùng font nét đơn (`Playpen Sans`, `Andika`), mục tiêu chạm ≥ 56px, không dùng hiệu ứng `transition: all`, luôn tôn trọng `prefers-reduced-motion` và `@media (hover: hover)`.
- Đánh giá mọi thay đổi UI theo `docs/ui-so-chon-skill-audit.md` (`/so-chon-skill`).
- Bố cục theo cỡ và tư thế, không theo tên máy: dùng biến thể `short:` (iPhone nằm ngang), `roomy:` (iPad dọc), `native:`/`standalone:` (vỏ ứng dụng) và biến vùng an toàn `--sat/--sar/--sab/--sal` trong `apps/web/src/index.css`.
- Bản native dùng thành phần trong `apps/native-ios/VanVui/DesignSystem/` (`Palette`, `CraftButtonStyle`, `TileButtonStyle`, `craftCard`, `KidScreen`), không tự đặt màu hay phông; bố cục theo `verticalSizeClass` và bề rộng, không theo tên máy; mỗi màn mở thẳng được bằng `-seed`, `-route`, `-step` để kiểm.
- Không gọi máy chủ bên thứ ba từ giao diện (phông chữ, phân tích, quảng cáo); trang và thành phần không nhập thẳng `@capacitor/*` mà đi qua `@/lib/platform`.

## Quy trình riêng của dự án

Quy trình chung ở `~/.claude/workflows/` vẫn áp dụng. Trong dự án này, các điểm sau thay cho quy định tương ứng ở đó:

- **Giao việc cho tác tử phụ** (thay các bước "delegate to…" và "Spawn…" trong `primary-workflow.md`): mặc định làm trực tiếp trong phiên. Chỉ gọi tác tử phụ khi việc chia được thành các mảng lớn, độc lập, mỗi mảng cần tìm hiểu rộng, vì mỗi tác tử phải dựng lại bối cảnh từ đầu và báo cáo của nó còn phải đọc lại. Sáu giai đoạn, thứ tự và các cổng kiểm giữ nguyên.
- **Rà soát** (giữ như quy trình chung): vẫn gọi `code-reviewer` sau mỗi thay đổi lớn, và vẫn chạy rà soát phản biện cùng quét bảo mật ở giai đoạn Harden.
- **Bản tổng quan `plan.md`** (thay giới hạn 80 dòng trong `plan-format.md`): đọc lướt là thấy các giai đoạn, trạng thái và phụ thuộc chính; chi tiết nằm ở file của từng giai đoạn.

## Agent skills

### Issue tracker

Product specs and tracer-bullet vertical-slice tickets live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Use the single-context domain layout rooted at `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
