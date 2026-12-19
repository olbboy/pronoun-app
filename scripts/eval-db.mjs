#!/usr/bin/env node
/**
 * Autonomous Decision Eval Database (SQLite + CSV synchronized)
 * Uses Node 24 built-in `node:sqlite` (zero external deps).
 *
 * Commands:
 *   node scripts/eval-db.mjs seed     # Create DB, upsert baseline decisions, export CSV
 *   node scripts/eval-db.mjs add --id ... --category ... --question ... --options ... --chosen ... --rationale ... --evidence ... --confidence high --reversible yes
 *   node scripts/eval-db.mjs export   # Re-export SQLite -> CSV
 *   node scripts/eval-db.mjs verify   # Verify SQLite & CSV parity and print summary
 */

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DB_PATH = resolve(ROOT, 'data/eval-decisions.sqlite');
const CSV_PATH = resolve(ROOT, 'data/eval-decisions.csv');

const COLUMNS = [
  'id',
  'created_at',
  'category',
  'question',
  'options_considered',
  'chosen_option',
  'rationale',
  'evidence_source',
  'confidence',
  'reversible',
  'review_status',
  'user_notes',
];

const SEED_DECISIONS = [
  {
    id: 'DEC-001',
    category: 'product',
    question: 'Tên thương hiệu & bản sắc sản phẩm cho ứng dụng đánh vần Tiếng Việt 3–6 tuổi là gì?',
    options_considered: 'Pronoun App (tên thư mục cũ) | Vần Vui — Ngôi Làng Đánh Vần | Bé Tập Đọc',
    chosen_option: 'Vần Vui — Ngôi Làng Đánh Vần (với linh vật Bé Gà Nắng)',
    rationale: 'Tên Tiếng Việt ngắn gọn, giàu nhạc tính, phản ánh đúng trọng tâm học vần & đánh vần cho trẻ 3–6 tuổi và dễ nhớ với cả trẻ lẫn phụ huynh.',
    evidence_source: 'Essential Questions EQ-5 + Brand Positioning',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-002',
    category: 'pedagogy',
    question: 'Bám theo bộ chuẩn chương trình đánh vần Tiếng Việt nào?',
    options_considered: 'Bảng chữ cái ABC truyền thống (đọc bê/xê) | SGK Tiếng Việt 1 Kết nối tri thức (GDPT 2018) | Tiếng Việt Công nghệ giáo dục (Hồ Ngọc Đại)',
    chosen_option: 'SGK Tiếng Việt 1 — Kết nối tri thức với cuộc sống (Bộ GD&ĐT GDPT 2018)',
    rationale: 'Là bộ SGK phổ biến nhất hiện nay; sắp xếp theo nhóm nét đơn giản giúp trẻ ghép tiếng có nghĩa ngay từ bài đầu (a, b, c → ba, bà, cá) và đọc chuẩn theo âm vị (bờ, cờ, á, ớ) thay vì tên chữ.',
    evidence_source: 'Deep Research C1, C2, C3 + MIT repo trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-003',
    category: 'pedagogy',
    question: 'Cách xử lý khi trẻ 3–6 tuổi chọn sai đáp án hoặc ghép sai quy tắc chính tả (c+e, g+ê)?',
    options_considered: 'Báo đỏ X + trừ tim/mạng (như Duolingo người lớn) | Montessori không trừng phạt + gợi ý biến hình kỳ diệu',
    chosen_option: 'Không trừ mạng, không báo đỏ gắt; rung nhẹ + giọng ấm khích lệ + biến hình phép màu quy tắc chính tả (c+e → ke)',
    rationale: 'Trẻ 3–6 tuổi dễ nản và sợ sai nếu bị phạt; triết lý Pok Pok & Montessori ưu tiên tự sửa lỗi an toàn và biến quy tắc chính tả c/k/q, g/gh, ng/ngh thành khám phá vui.',
    evidence_source: 'Deep Research (Pok Pok, Duolingo ABC, Montessori ECE) + EQ-6 Red-Team',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-004',
    category: 'pedagogy',
    question: 'Phân tầng độ tuổi 3–6 như thế nào để phù hợp cả bé 3 tuổi mới làm quen lẫn bé 6 tuổi chuẩn bị vào lớp 1?',
    options_considered: 'Một lộ trình cố định cho mọi tuổi | Cá nhân hóa điểm bắt đầu & nhịp độ theo tuổi (3, 4, 5, 6 tuổi) nhưng vẫn mở kho tự khám phá',
    chosen_option: 'Chọn tuổi trong Onboarding (3–4 tuổi bắt đầu Chặng 1 nét to chậm; 5 tuổi gợi ý Chặng 2–3; 6 tuổi mở nhanh tới Chặng 4–5 vần ghép)',
    rationale: 'Học từ Duolingo ABC Onboarding (Mobbin MCP) và khuyến nghị sư phạm: trẻ 3–4 tuổi cần nhận diện âm & chữ đơn không áp lực viết, trẻ 5–6 tuổi sẵn sàng phân tích vần ghép và vần khép.',
    evidence_source: 'Mobbin Duolingo ABC flow + Deep Research SGK 3–6 tuổi',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-005',
    category: 'pedagogy',
    question: 'Có tích hợp nhận diện giọng nói trẻ em (ASR chấm phát âm) trong MVP không?',
    options_considered: 'Dùng Web Speech Recognition / Workers AI Whisper | Tạm để ngoài MVP, ưu tiên nghe chuẩn + chạm ghép + tô chữ + đọc cùng ba mẹ',
    chosen_option: 'Loại khỏi MVP (Out of Scope)',
    rationale: 'ASR thương mại/Whisper kém chính xác với giọng ngọng mầm non 3–5 tuổi, gây chấm sai oan làm nản trẻ, đồng thời Workers AI giới hạn 10k Neurons/ngày khó gánh lưu lượng audio miễn phí.',
    evidence_source: 'Essential Questions OQ/Peripheral + Cloudflare Workers AI Free limits',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-006',
    category: 'architecture',
    question: 'Cấu trúc mã nguồn tách biệt Frontend và Backend theo mô hình nào?',
    options_considered: 'Next.js full-stack đơn khối | Hai git repo tách rời | pnpm Monorepo (apps/web + apps/api + packages/phonics-engine + packages/shared-contracts)',
    chosen_option: 'pnpm Workspace Monorepo với 2 app deploy độc lập (apps/web, apps/api) và 2 deep modules dùng chung',
    rationale: 'Phân tách hoàn toàn vòng đời deploy FE/BE (theo ADR-0001), tránh lệch quy tắc đánh vần giữa client và server, và sẵn sàng mở rộng thêm ứng dụng mobile Expo trong tương lai.',
    evidence_source: 'ADR-0001 + Matt Pocock codebase-design',
    confidence: 'high',
    reversible: 'no',
  },
  {
    id: 'DEC-007',
    category: 'architecture',
    question: 'Chọn framework nào cho Backend trên Cloudflare Workers?',
    options_considered: 'Hono | itty-router | Express (Node compat) | Cloudflare Pages Functions',
    chosen_option: 'Hono + Zod (@hono/zod-validator) + D1 Prepared Statements',
    rationale: 'Hono siêu nhẹ (chạy <2ms CPU, an toàn tuyệt đối dưới trần 10ms CPU của Workers Free), type-safe, chuẩn Web Standards và dễ kiểm thử HTTP seam bằng app.request().',
    evidence_source: 'Cloudflare Workers Free 10ms CPU limit + ak-backend-development',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-008',
    category: 'architecture',
    question: 'Chọn framework nào cho Frontend?',
    options_considered: 'Next.js App Router | React 19 + Vite 6 + Tailwind v4 + shadcn/ui + TanStack Query + GSAP | Astro + React Islands',
    chosen_option: 'React 19 + Vite 6 + Tailwind CSS v4 + shadcn/ui + TanStack Query + React Router + GSAP',
    rationale: 'Tạo SPA/PWA siêu nhẹ triển khai trực tiếp lên Cloudflare Workers Static Assets (0ms cold start, không giới hạn request tĩnh), hỗ trợ hoàn hảo shadcn/ui, canvas tô chữ và âm thanh offline.',
    evidence_source: 'ADR-0001 + ADR-0002 + ak-ui-styling',
    confidence: 'high',
    reversible: 'no',
  },
  {
    id: 'DEC-009',
    category: 'cloudflare',
    question: 'Deploy Frontend trên Cloudflare Pages hay Cloudflare Workers Static Assets?',
    options_considered: 'Cloudflare Pages (500 builds/tháng Free) | Cloudflare Workers Static Assets (không giới hạn request tĩnh, khuyến nghị chính thức 2026)',
    chosen_option: 'Cloudflare Workers Static Assets (wrangler.jsonc với assets + SPA fallback)',
    rationale: 'Cloudflare chính thức khuyến nghị Workers Static Assets cho ứng dụng mới; phục vụ tệp tĩnh (SPA, PNG, MP3) hoàn toàn miễn phí và không giới hạn request (tối đa 20.000 tệp, 25 MiB/tệp).',
    evidence_source: 'developers.cloudflare.com/workers/platform/pricing/ (verified 20/12/2026)',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-010',
    category: 'cloudflare',
    question: 'Lưu trữ audio phonics MP3 và tranh minh họa ở Cloudflare R2 hay Workers Static Assets?',
    options_considered: 'Cloudflare R2 (10GB free nhưng thường cần thẻ tín dụng kích hoạt) | Workers Static Assets (<5MB tổng, 0 thẻ tín dụng, không giới hạn băng thông)',
    chosen_option: 'Workers Static Assets cho MVP + giữ seam AudioAssetResolver để chuyển sang R2 khi kho truyện mở rộng',
    rationale: 'Đảm bảo triển khai 100% miễn phí KHÔNG CẦN THẺ TÍN DỤNG ngay lập tức, vẫn hưởng cache CDN toàn cầu 300+ điểm nút với độ trễ cực thấp.',
    evidence_source: 'ADR-0002 + Cloudflare Pricing verification C6 & C9',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-011',
    category: 'cloudflare',
    question: 'Làm sao đảm bảo cơ sở dữ liệu Cloudflare D1 không bao giờ vượt hạn mức Free (5M rows read/ngày, 100k rows write/ngày)?',
    options_considered: 'Gọi API ghi D1 sau mỗi câu hỏi/chạm | Lưu offline-first localStorage + Idempotent Batch Sync cuối bài học + Index mọi bảng D1',
    chosen_option: 'Offline-first + Idempotent Batch Sync (POST /api/v1/profiles/:id/sync) + Composite Indexes trên toàn bộ bảng D1',
    rationale: 'Từ 01/09/2026 D1 chặn cứng khi vượt hạn mức đọc/ghi ngày; gộp đồng bộ giảm >95% lượng request Worker & write D1, còn index tránh full-table scan.',
    evidence_source: 'developers.cloudflare.com/d1/platform/pricing/ (verified 20/12/2026)',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-012',
    category: 'product',
    question: 'Xác thực & đồng bộ tiến độ đa thiết bị cho gia đình như thế nào để bảo vệ quyền riêng tư trẻ em?',
    options_considered: 'Email + Mật khẩu / Google OAuth | Mã gia đình ẩn danh ngắn gọn (Family Sync Code, vd: GA-4829) + zero PII',
    chosen_option: 'Mã gia đình ẩn danh (Family Sync Code) sinh tự động, không yêu cầu email/SĐT/họ tên thật của trẻ',
    rationale: 'Giảm ma sát onboarding xuống 20 giây cho phụ huynh, tuân thủ tuyệt đối tinh thần bảo vệ dữ liệu trẻ nhỏ (COPPA/GDPR-K) và không cần dịch vụ gửi email trả phí.',
    evidence_source: 'Essential Questions SQ-2 + GCompris privacy model',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-013',
    category: 'audio',
    question: 'Giải pháp phát âm đánh vần Tiếng Việt (đặc biệt âm vị rời bờ/cờ/chờ) nào đáng tin cậy nhất?',
    options_considered: 'Chỉ dùng Web Speech API | Chỉ dùng audio thu sẵn | Kiến trúc 3 tầng: MP3 neural sinh sẵn + Web Speech vi-VN fallback + Web Audio marimba synth',
    chosen_option: 'Kiến trúc Âm thanh 3 Tầng (Pre-rendered MP3 → Web Speech vi-VN chuẩn hóa dấu chấm → Web Audio marimba 6 thanh điệu)',
    rationale: 'Khắc phục lỗi trình duyệt đọc sai chữ đơn thành "bê/xê", hoạt động nhất quán trên iOS/Android/Desktop, đồng thời vẫn đọc được bất kỳ từ tự ghép hoặc từ gia đình mới nào.',
    evidence_source: 'ADR-0003 + Deep Research TTS isolated consonant analysis',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-014',
    category: 'audio',
    question: 'Công cụ sinh bộ file audio Tiếng Việt ban đầu nào vừa sắc nét vừa miễn phí 100%?',
    options_considered: 'ElevenLabs trả phí | edge-tts vi-VN-HoaiMyNeural (ưu tiên) với fallback macOS say -v Linh + ffmpeg nén MP3 48kbps mono',
    chosen_option: 'Script tự động scripts/generate-audio.mjs thử edge-tts vi-VN-HoaiMyNeural trước và fallback sạch sang macOS Linh + ffmpeg',
    rationale: 'Cho ra giọng Tiếng Việt tự nhiên rõ ràng, kích thước chỉ ~8–15 KB/clip (tổng <4 MB), tái tạo hoàn toàn tự động bằng một lệnh.',
    evidence_source: 'Local machine toolchain check (uvx, ffmpeg, say -v Linh)',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-015',
    category: 'ui_ux',
    question: 'Chọn hệ thống phông chữ nào để đạt cả chuẩn sư phạm mầm non lẫn thẩm mỹ biên tập?',
    options_considered: 'Nunito + Inter (chữ a, g 2 tầng) | Quicksand (chữ g 2 tầng) | Playpen Sans + Andika (cả a & g đều 1 tầng, dấu Tiếng Việt chuẩn)',
    chosen_option: 'Playpen Sans (Display & khối chữ của bé) + Andika (SIL literacy print & nội dung)',
    rationale: 'Cả hai họ chữ đều có a/g một tầng khớp hoàn toàn chữ tập viết mầm non & lớp 1 Việt Nam, hỗ trợ đầy đủ dấu chồng tầng (ế, ộ, ử, ặ) và giữ giới hạn ≤ 2 họ chữ.',
    evidence_source: 'Deep Research C4, C5 + ak-frontend-design aesthetic-recipes',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-016',
    category: 'ui_ux',
    question: 'Định hướng mỹ thuật (Art Direction) để đạt tầm Awwwards / Webby / FWA nhưng không làm trẻ bị quá tải kích thích?',
    options_considered: 'Hoạt hình neon sặc sỡ nhiều hiệu ứng | SaaS tối giản lạnh màu xám | Tactile Montessori Atelier × Tranh màu bột Việt Nam (giấy nắng ấm + mã màu sư phạm)',
    chosen_option: 'Tactile Montessori Atelier × Vietnamese Picture-Book Craft trên nền giấy nắng ấm oklch(0.985 0.012 85)',
    rationale: 'Vừa dịu mắt cho trẻ 3–6 tuổi, vừa sang trọng và khác biệt hoàn toàn khỏi "AI slop", biến màu sắc thành công cụ sư phạm (Nguyên âm Đỏ san hô, Phụ âm Xanh đại dương, Thanh điệu Vàng mật ong).',
    evidence_source: 'ADR-0004 + build-awwwards-quality-sites + audit-ai-design-slop',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-017',
    category: 'ui_ux',
    question: 'Nguồn tranh minh họa cho linh vật và từ vựng nên vẽ bằng SVG tay hay sinh tranh gốc đồng nhất?',
    options_considered: 'Vẽ minh họa nhân vật/vật thể bằng SVG thủ công | Dùng emoji hệ thống | Sinh bộ tranh gouache gốc đồng nhất bằng Nano Banana (image-generator)',
    chosen_option: 'Sinh bộ tranh gouache gốc đồng nhất qua image-generator + tối ưu PNG/WebP nhẹ (chỉ dùng SVG cho icon Lucide, đồ họa đường cong thanh điệu và nét dẫn tô chữ)',
    rationale: 'Tuân thủ nghiêm quy tắc build-awwwards-quality-sites §2 (không vẽ minh họa bằng SVG ghép tay) và tạo chất lượng sách tranh nghệ thuật tầm Webby/Awwwards.',
    evidence_source: 'mengto-skills/build-awwwards-quality-sites §2',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-018',
    category: 'ui_ux',
    question: 'Cấu trúc luồng Onboarding, Lộ trình học và Màn bài học tham khảo mẫu nào từ Mobbin MCP?',
    options_considered: 'Menu danh sách văn bản truyền thống | Tổng hợp trực tiếp từ Mobbin MCP: Duolingo ABC Onboarding + Duolingo Winding Path + Learning the letters Single-Question Shell',
    chosen_option: 'Áp dụng khung đã kiểm chứng từ Mobbin MCP: Onboarding 3 bước, Đường học uốn lượn 5 chặng, Màn bài học 1 câu/màn + dải phản hồi trượt đáy (không popup)',
    rationale: 'Giảm tối đa tải nhận thức cho trẻ 3–6 tuổi; dải phản hồi đáy giữ nguyên ngữ cảnh câu hỏi mà không làm giật màn hình.',
    evidence_source: 'Live Mobbin MCP query (plans/reports/mobbin-ux-architecture-261220.md)',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-019',
    category: 'ui_ux',
    question: 'Cơ chế Cổng Phụ Huynh (Parent Gate) nên thiết kế ra sao?',
    options_considered: 'Không khóa (trẻ dễ bấm nhầm cài đặt) | Đăng nhập mật khẩu phức tạp | Hộp thoại phép cộng nhỏ hoặc giữ nút 2 giây (shadcn/ui Dialog)',
    chosen_option: 'ParentGateDialog bằng phép toán đơn giản dành cho người lớn (vd: 7 + 5 = ?) kèm tùy chọn giữ nút 2 giây',
    rationale: 'Ngăn trẻ 3–6 tuổi vô tình đổi giới hạn thời lượng hoặc xóa từ gia đình nhưng chỉ tốn 2 giây với phụ huynh.',
    evidence_source: 'Essential Questions EQ-6 + Kids App UX best practice',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-020',
    category: 'ui_ux',
    question: 'Thiết kế Góc Ba Mẹ (Parent Dashboard) theo cấu trúc nào từ Mobbin MCP?',
    options_considered: 'Bảng số liệu thuần kỹ thuật | Kết hợp Mindvalley (4 thẻ KPI + chuỗi 7 ngày) và Finch (nhật ký hoạt động gần đây) + Bản đồ nhiệt 29 chữ cái',
    chosen_option: 'Kết hợp 4 KPI tabular-nums + lịch 7 ngày mã hóa kép (số + dấu tích) + Bản đồ nhiệt Mức làm chủ + Nhật ký học gần đây + Bộ thêm từ gia đình',
    rationale: 'Phụ huynh nắm bắt tức thì bé mạnh/yếu âm nào trong 5 giây và có thể thêm ngay tên người thân hoặc đồ vật bé thích.',
    evidence_source: 'Mobbin MCP (Mindvalley + Finch) + /so-chon-skill Ô 9',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-021',
    category: 'so_chon_skill',
    question: 'Đánh giá /so-chon-skill cho việc dựng toàn bộ 8 màn hình chính (Landing, Onboarding, Map, Lesson, Blending, Tone, Garden, Parent)?',
    options_considered: 'Gọi chuỗi nhiều skill thiết kế chồng chéo | Tuân thủ /so-chon-skill Ô 5 (Không dùng skill mặc định) + yêu cầu tường minh của Leo (shadcn/ui + Mobbin + mengto-skills chọn lọc)',
    chosen_option: 'Ô 5 (Dựng hoặc thiết kế lại một màn) → Dựng trực tiếp theo token shadcn/ui + Mobbin architecture + build-awwwards-quality-sites',
    rationale: 'Theo bảng đo Skill Atlas, Ô 5 làm trực tiếp đạt 15,33/18 (gần ngang đỉnh 16,00) đồng thời tôn trọng quy tắc #4 của sổ: làm đúng các bộ công cụ Leo đã chỉ định.',
    evidence_source: '/Users/leo/.claude/skills/so-chon-skill/SKILL.md (Ô 5)',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-022',
    category: 'so_chon_skill',
    question: 'Đánh giá /so-chon-skill cho hệ thống chuyển động (GSAP hero, nhảy khối ghép vần, đường cong thanh điệu)?',
    options_considered: 'Dùng nhiều thư viện motion hỗn hợp | Tuân thủ Ô 6 (Không dùng skill) + GSAP cho hero/timeline và CSS transitions cho micro-states (theo animation-systems & emil-design-eng)',
    chosen_option: 'Ô 6 (Chuyển động) → 1 owner mỗi subtree (GSAP cho hero/celebration, CSS transitions cho tap/hover), tuyệt đối không transition: all, có prefers-reduced-motion',
    rationale: 'Tránh xung đột nhiều hệ thống animation, đảm bảo 60fps trên điện thoại tầm trung và tôn trọng người nhạy cảm chuyển động.',
    evidence_source: '/so-chon-skill Ô 6 + animation-systems + emil-design-eng',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-023',
    category: 'so_chon_skill',
    question: 'Đánh giá /so-chon-skill cho vòng kiểm tra giao diện & đo kiểm điện thoại 375px, trợ năng, hiệu năng?',
    options_considered: 'Chỉ đọc code đoán giao diện | Tuân thủ Ô 1, Ô 2, Ô 3, Ô 7 → Đo trực tiếp bằng Playwright Chromium trên 375/390/768/1440px + nhìn ảnh chụp thực + sửa lặp',
    chosen_option: 'Ô 1, Ô 2, Ô 3, Ô 7 → Kết hợp scripts/qa-visual-audit.mjs + render-check.mjs + visual read_file inspection + audit-ai-design-slop tối thiểu 2–3 vòng',
    rationale: 'Ô 7 trong Sổ chọn skill khẳng định chỉ kết luận bằng số đo thực từ Chromium và đối chiếu ngưỡng công bố (overflow=0, touch ≥ 56px/44px, contrast ≥ 4.5:1, font loaded).',
    evidence_source: '/so-chon-skill Ô 1/2/3/7 + ak-frontend-design self-critique-loop',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-024',
    category: 'ui_ux',
    question: 'Hệ thống đổ bóng và bo góc áp dụng thống nhất thế nào?',
    options_considered: 'Trộn Tailwind shadow mặc định + viền đậm + glassmorphism | Khối trẻ em dùng cạnh đế gỗ xúc giác (tile-lip + scale 0.96); thẻ biên tập/phụ huynh dùng beautiful-shadows trung tính',
    chosen_option: 'Hai vai trò rõ ràng không chồng lấn: Tactile 3D lip cho khối chữ bé chạm, Beautiful sm/md neutral shadows cho thẻ biên tập & Góc Ba Mẹ; bo góc đồng tâm',
    rationale: 'Tránh lỗi "decorative stacking" bị cảnh báo trong audit-ai-design-slop, vừa tạo cảm giác đồ chơi gỗ thật cho trẻ vừa giữ bề mặt phụ huynh thanh lịch.',
    evidence_source: 'mengto-skills/beautiful-shadows + better-ui + audit-ai-design-slop',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-025',
    category: 'pedagogy',
    question: 'Mặc định thời lượng màn hình (Screen-Time Cap) cho trẻ 3–6 tuổi là bao nhiêu?',
    options_considered: 'Không giới hạn | Khóa cứng không mở được | Nhắc nghỉ mắt dịu nhẹ mặc định 15 phút/ngày (tùy chỉnh 10/15/20/30 phút trong Góc Ba Mẹ)',
    chosen_option: 'Mặc định 15 phút/ngày với thông báo nghỉ mắt ấm áp từ Bé Gà Nắng (phụ huynh có thể gia hạn qua Cổng Phụ Huynh)',
    rationale: 'Giải quyết phản biện sức khỏe thị giác cho trẻ mầm non (EQ-6) và tạo niềm tin rất cao với phụ huynh Việt Nam.',
    evidence_source: 'Essential Questions EQ-6 Red-Team + AAP preschool guidance',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-026',
    category: 'testing',
    question: 'Chiến lược kiểm thử (TDD & E2E) theo Matt Pocock áp dụng tại những seam nào?',
    options_considered: 'Test từng hàm private / mock tầng nội bộ | Test tại 3 seam công khai: (1) @vanvui/phonics-engine API, (2) apps/api HTTP routes qua MemoryRepository, (3) apps/web trên Chromium thật',
    chosen_option: '3 seam công khai rõ ràng: Vitest cho phonics-engine + Vitest HTTP seam cho Hono API + Playwright Chromium E2E & Visual Audit cho web',
    rationale: 'Kiểm chứng hành vi thực sự người dùng nhìn thấy, bền vững khi refactor nội bộ và bắt trọn lỗi tích hợp FE/BE lẫn lỗi giao diện 375px.',
    evidence_source: 'Matt Pocock tdd + codebase-design',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-027',
    category: 'architecture',
    question: 'Đóng gói lộ trình 5 Chặng học ở Frontend hay tải qua API từ D1 mỗi lần mở app?',
    options_considered: 'Truy vấn D1 mọi danh sách bài học mỗi lần mở trang | Đóng gói chương trình tĩnh trong @vanvui/phonics-engine (0ms, 0 D1 reads) và chỉ dùng D1 cho hồ sơ, tiến độ, từ gia đình & cài đặt',
    chosen_option: 'Chương trình chuẩn SGK đóng gói trong @vanvui/phonics-engine; D1 lưu dữ liệu động cá nhân hóa & custom family words',
    rationale: 'Tiết kiệm hàng triệu lượt đọc D1 trên gói Free, đạt tốc độ phản hồi tức thì và đảm bảo bé vẫn học được 100% bài học khi đi xe hoặc mất mạng.',
    evidence_source: 'ADR-0002 + Cloudflare D1 Free row-read scan limit',
    confidence: 'high',
    reversible: 'yes',
  },
  {
    id: 'DEC-028',
    category: 'ui_ux',
    question: 'Nên hỗ trợ Dark Mode hay khóa một chủ đề giấy nắng ấm (Warm Daylight Paper) xuyên suốt?',
    options_considered: 'Dark Mode mặc định | Hỗ trợ cả Light/Dark trên màn hình trẻ em | Khóa Light Warm Paper dịu mắt cho trẻ 3–6 tuổi (kèm giảm chói ấm #FDFBF6)',
    chosen_option: 'Khóa chủ đề Warm Sunlit Paper (#FDFBF6) nhất quán toàn ứng dụng',
    rationale: 'Theo nghiên cứu typography mầm non và aesthetic-recipes (Theme lock), trẻ 3–6 tuổi học chữ tốt nhất với chữ mực tối trên nền giấy sáng dịu ấm (tương tự sách tranh giấy thật), không bị hiệu ứng quầng sáng halation của nền đen.',
    evidence_source: 'ak-frontend-design aesthetic-recipes (Theme lock) + Early Literacy ergonomics',
    confidence: 'high',
    reversible: 'yes',
  },
];

function openDb() {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS decisions (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      category TEXT NOT NULL,
      question TEXT NOT NULL,
      options_considered TEXT NOT NULL,
      chosen_option TEXT NOT NULL,
      rationale TEXT NOT NULL,
      evidence_source TEXT NOT NULL,
      confidence TEXT NOT NULL CHECK(confidence IN ('high', 'medium', 'low')),
      reversible TEXT NOT NULL CHECK(reversible IN ('yes', 'no')),
      review_status TEXT NOT NULL DEFAULT 'pending_review',
      user_notes TEXT NOT NULL DEFAULT ''
    );
  `);
  return db;
}

function escapeCsvCell(value) {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function exportCsv(db) {
  const rows = db.prepare(`SELECT ${COLUMNS.join(', ')} FROM decisions ORDER BY id ASC`).all();
  const lines = [COLUMNS.join(',')];
  for (const row of rows) {
    lines.push(COLUMNS.map((c) => escapeCsvCell(row[c])).join(','));
  }
  // UTF-8 BOM for clean Vietnamese rendering in Excel/Numbers
  writeFileSync(CSV_PATH, `\uFEFF${lines.join('\n')}\n`, 'utf8');
  return rows.length;
}

function upsertDecision(db, d) {
  const stmt = db.prepare(`
    INSERT INTO decisions (
      id, created_at, category, question, options_considered, chosen_option,
      rationale, evidence_source, confidence, reversible, review_status, user_notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      category = excluded.category,
      question = excluded.question,
      options_considered = excluded.options_considered,
      chosen_option = excluded.chosen_option,
      rationale = excluded.rationale,
      evidence_source = excluded.evidence_source,
      confidence = excluded.confidence,
      reversible = excluded.reversible
  `);
  stmt.run(
    d.id,
    d.created_at ?? new Date().toISOString(),
    d.category,
    d.question,
    d.options_considered,
    d.chosen_option,
    d.rationale,
    d.evidence_source,
    d.confidence ?? 'high',
    d.reversible ?? 'yes',
    d.review_status ?? 'pending_review',
    d.user_notes ?? ''
  );
}

function parseFlags(args) {
  const map = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      map[args[i].slice(2)] = args[i + 1] ?? '';
      i++;
    }
  }
  return map;
}

function countCsvRows(content) {
  const clean = content.replace(/^\uFEFF/, '').trim();
  if (!clean) return 0;
  let rows = 0;
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (inQuotes && clean[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === '\n' && !inQuotes) {
      rows++;
    }
  }
  return rows; // header excluded because last line has no trailing newline after trim
}

const cmd = process.argv[2] ?? 'verify';
const db = openDb();

if (cmd === 'seed') {
  const now = '2026-12-20T02:00:00+07:00';
  for (const item of SEED_DECISIONS) {
    upsertDecision(db, { ...item, created_at: now });
  }
  const exported = exportCsv(db);
  console.log(`Seeded and exported ${exported} decisions to SQLite & CSV.`);
} else if (cmd === 'add') {
  const f = parseFlags(process.argv.slice(3));
  if (!f.id || !f.category || !f.question || !f.chosen) {
    console.error('Missing required flags: --id --category --question --chosen');
    process.exit(1);
  }
  upsertDecision(db, {
    id: f.id,
    category: f.category,
    question: f.question,
    options_considered: f.options ?? '',
    chosen_option: f.chosen,
    rationale: f.rationale ?? '',
    evidence_source: f.evidence ?? '',
    confidence: f.confidence ?? 'high',
    reversible: f.reversible ?? 'yes',
  });
  const exported = exportCsv(db);
  console.log(`Added ${f.id}. Total decisions synced: ${exported}.`);
} else if (cmd === 'export') {
  const exported = exportCsv(db);
  console.log(`Exported ${exported} decisions to ${CSV_PATH}.`);
} else if (cmd === 'verify') {
  const dbCount = db.prepare('SELECT COUNT(*) as c FROM decisions').get().c;
  const csvContent = readFileSync(CSV_PATH, 'utf8');
  const csvCount = countCsvRows(csvContent);
  const byCategory = db
    .prepare('SELECT category, COUNT(*) as count FROM decisions GROUP BY category ORDER BY category')
    .all();
  console.log(JSON.stringify({ dbCount, csvCount, parity: dbCount === csvCount, byCategory }, null, 2));
  if (dbCount !== csvCount || dbCount === 0) {
    process.exit(1);
  }
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
