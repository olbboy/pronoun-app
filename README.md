# Vần Vui — Ngôi Làng Đánh Vần Tiếng Việt (3–6 Tuổi)

Ứng dụng web tương tác hỗ trợ trẻ em **3–6 tuổi** học đánh vần Tiếng Việt đúng chuẩn Chương trình GDPT 2018 (*SGK Tiếng Việt 1 — Kết nối tri thức với cuộc sống*), được thiết kế theo thẩm mỹ **Montessori Picture-Book Craft** trên nền `shadcn/ui`, phân tách hoàn toàn Frontend & Backend, và kiến trúc vận hành **100% miễn phí trên Cloudflare (không cần thẻ tín dụng)**.

---

## Kiến trúc Hệ thống (Tách biệt Frontend / Backend — 100% Free trên Cloudflare)

```text
┌──────────────────────────────────────────────────────────┐
│  apps/web (Cloudflare Workers Static Assets — UNLIMITED) │
│  React 19 · Vite 6 · Tailwind v4 · shadcn/ui · GSAP · PWA│
│  + 20 tranh gouache WebP (440 KB)                        │
│  + 135 file âm thanh VieNeu Trúc Ly + multix QA (1.47 MB)│
│  + Offline-first localStorage + Batched Sync Queue       │
└───────────────────────────┬──────────────────────────────┘
                            │ REST /api/v1/* (JSON + Zod)
┌───────────────────────────▼──────────────────────────────┐
│  apps/api (Cloudflare Worker — 100k req/ngày Free)       │
│  Hono · Zod · OpenAPI 3.1 · StorageRepositoryPort seam   │
│  ├── D1Repository (Production, 100% indexed SQL)         │
│  └── MemoryRepository (Vitest seam tests)                │
└───────────────────────────┬──────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────┐
│  Cloudflare D1 SQLite (5M reads / 100k writes / 5GB Free)│
│  households · child_profiles · mastery_records ·         │
│  practice_sessions · custom_words · parent_settings      │
└──────────────────────────────────────────────────────────┘

Shared Deep Modules:
- packages/phonics-engine    (Thuần TS: 29 chữ cái, 11 phụ âm ghép, 6 thanh điệu,
                              128 vần, quy tắc gi/qu/c-k-q/g-gh/ng-ngh, vần khép,
                              lộ trình 5 chặng, Leitner SRS)
- packages/shared-contracts  (Zod DTOs dùng chung giữa FE và BE)
```

---

## Tính năng Nổi bật

1. **Đánh vần chuẩn âm vị SGK GDPT 2018:** Đọc đúng âm vị (`bờ, cờ, chờ, á, ớ, ca`) thay vì tên chữ (`bê, xê`), kèm 3 tầng âm thanh: 135 file MP3 neural sinh sẵn + fallback Web Speech API `vi-VN` + đàn marimba Web Audio mô phỏng cao độ 6 thanh điệu.
2. **Bàn Ghép Vần Montessori (`/ghep-van`):** Tự do ghép âm đầu (Xanh) + vần (Đỏ san hô) + 6 thanh điệu (Vàng mật), karaoke sáng từng nhịp đánh vần và **Phép màu chính tả** tự động biến hình & giải thích sinh động (`c + e → kẻ`, `g + ê → ghế`, `ng + i → nghỉ`, `giếng`, `quyển`, vần khép `-c, -ch, -p, -t`).
3. **Lộ trình 5 Chặng & Bài học nhỏ 5 bước (`/hoc`, `/bai-hoc/:id`):** Cá nhân hóa điểm bắt đầu theo độ tuổi 3–6, gồm Nghe–Chọn, Ghép tiếng, Thanh điệu, Bảng Tập Tô Nét Đơn (`touch-action: none`) và Truyện tranh từ vựng — phản hồi trượt đáy không popup, không trừ mạng.
4. **Sân Chơi 6 Thanh Điệu (`/thanh-dieu`):** Đường cong cao độ trực quan kèm âm thanh marimba biến điệu và nghĩa từ theo từng dấu.
5. **Kho Chữ & Vần (`/kho-chu`):** 29 chữ cái nét đơn (`Playpen Sans` + `Andika`), 11 phụ âm ghép, 128 vần SGK và danh sách Từ gia đình.
6. **Góc Ba Mẹ sau Cổng Phụ Huynh (`/phu-huynh`):** 4 thẻ KPI, chuỗi 7 ngày mã hóa kép, bản đồ nhiệt Mức làm chủ 40 âm, nhật ký học gần đây, bộ thêm Từ gia đình tự động đánh vần, nhắc nghỉ mắt 10–30 phút và đồng bộ đa thiết bị bằng **Mã gia đình ẩn danh** (0 email, 0 SĐT, 0 quảng cáo).

---

## Chạy Cục bộ (Local Development)

Yêu cầu: Node.js ≥ 22, `pnpm@9.15.4`.

```bash
# 1. Cài đặt toàn bộ workspaces
pnpm install

# 2. Áp dụng migration cơ sở dữ liệu Cloudflare D1 cục bộ
pnpm db:migrate:local

# 3. Chạy Backend Worker (port 8787)
pnpm dev:api

# 4. Mở terminal thứ hai chạy Frontend (port 5173, tự proxy /api -> 8787)
pnpm dev:web

# (Tùy chọn) Sinh lại & kiểm định tự động 135 clip đánh vần chuẩn nhịp mầm non (1.6–2.6 syll/s)
cp .env.example .env        # Cấu hình VIENEU_PYTHON (mặc định Trúc Ly) hoặc VBEE_APP_ID/VBEE_API_TOKEN
pnpm audio:gen -- --force   # Sinh 135 clip + ghép khoảng nghỉ 320–420ms + ffprobe check
pnpm audio:audit            # Kiểm định toàn bộ 135 clip bằng @mrgoonie/multix (media verify + gemini analyze)
```

---

## Kiểm thử & Xác minh Chất lượng

```bash
pnpm typecheck              # Kiểm tra TypeScript toàn monorepo
pnpm test                   # Chạy toàn bộ Vitest seam tests (phonics-engine + api)
pnpm build                  # Build production bundle web + dry-run Cloudflare Worker
pnpm eval:verify            # Kiểm tra đồng bộ data/eval-decisions.sqlite <-> .csv
pnpm qa:visual              # Chạy kiểm định D1 + Chrome đa màn hình (375/390/768/1440px)
pnpm audio:audit            # Cổng kiểm định âm thanh 2 lớp qua @mrgoonie/multix (5 cuộn / 135 clip)
```

---

## Triển khai 100% Miễn phí lên Cloudflare (0 đồng, không cần thẻ tín dụng)

```bash
# 1. Đăng nhập tài khoản Cloudflare miễn phí
pnpm --filter @vanvui/api exec wrangler login

# 2. Tạo D1 database miễn phí (ghi database_id nhận được vào apps/api/wrangler.jsonc)
pnpm --filter @vanvui/api exec wrangler d1 create van-vui-db

# 3. Áp dụng migration lên D1 production
pnpm --filter @vanvui/api db:migrate:remote

# 4. Deploy Backend Worker (https://van-vui-api.<subdomain>.workers.dev)
pnpm --filter @vanvui/api deploy

# 5. Deploy Frontend lên Workers Static Assets (không giới hạn request tĩnh!)
VITE_API_BASE_URL=https://van-vui-api.<subdomain>.workers.dev pnpm --filter @vanvui/web deploy
```

> **Bảo vệ hạn mức Free Cloudflare:** Frontend + 20 ảnh WebP + 135 file MP3 phục vụ hoàn toàn qua Workers Static Assets (miễn phí không giới hạn). Backend chỉ nhận 1 request đồng bộ gộp (idempotent batch sync) mỗi khi kết thúc bài học, và 100% truy vấn D1 đi qua chỉ mục nên dễ dàng phục vụ hàng nghìn bé mỗi ngày mà vẫn nằm gọn trong hạn mức miễn phí (100k Worker req/ngày, 5M D1 rows read/ngày, 100k D1 rows write/ngày).

---

## Tài liệu Nghiên cứu, Kiến trúc & Cơ sở dữ liệu Quyết định

- **Cơ sở dữ liệu quyết định tự chủ (Eval DB):** `data/eval-decisions.sqlite` & `data/eval-decisions.csv`
- **Essential Questions Inquiry Charter:** `plans/reports/essential-questions-charter.md`
- **Deep Research Findings Packet & Verification Log:** `plans/reports/findings-packet-261220-0200-vietnamese-kids-phonics.md` · `plans/reports/findings-packet-261220-0255-vietnamese-preschool-phonics-speech-rate.md` · `plans/reports/verification-log-261220-0255-vietnamese-preschool-phonics-speech-rate.md` · `plans/reports/audio-audit-multix-latest.json`
- **Mobbin MCP UX Architecture Study:** `plans/reports/mobbin-ux-architecture-261220.md`
- **Đánh giá `/so-chon-skill` & Nhật ký Kiểm định Awwwards:** `docs/ui-so-chon-skill-audit.md`
- **Thuật ngữ miền & ADRs (Matt Pocock):** `GLOSSARY.md` · `docs/adr/` · `.scratch/van-vui-mvp/spec.md`
