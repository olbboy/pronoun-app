# Product Specification — Vần Vui MVP (Ứng dụng Học Đánh Vần Tiếng Việt 3–6 Tuổi)

**Status:** ready-for-agent  
**Domain Vocabulary:** See `GLOSSARY.md`. **ADRs:** `docs/adr/0001..0004`.

## Problem Statement

Phụ huynh có con 3–6 tuổi muốn giúp con làm quen chữ cái và đánh vần Tiếng Việt đúng chuẩn Chương trình GDPT 2018 (SGK *Tiếng Việt 1 — Kết nối tri thức*), nhưng các ứng dụng hiện có hoặc thu phí cao/đóng nguồn, hoặc chỉ dạy đọc vẹt tên chữ cái (`bê, xê`) thay vì âm vị (`bờ, cờ`), hoặc có giao diện hoạt hình lòe loẹt gây quá tải kích thích và không hoạt động mượt trên điện thoại nhỏ.

## Solution

**Vần Vui** mang đến một không gian học đánh vần tương tác phong cách Montessori thủ công ấm áp:
- Giọng đọc âm vị chuẩn SGK phát tức thì ngay khi chạm.
- **Bàn Ghép Vần** xúc giác cho phép bé tự ráp âm đầu + vần + thanh điệu và tự động giải thích sinh động các quy tắc chính tả khó (`c/k/q`, `g/gh`, `ng/ngh`, `gi+i/iê`, `qu`, vần khép).
- **Lộ trình 5 Chặng học** cá nhân hóa theo độ tuổi (3, 4, 5, 6 tuổi) với các **Bài học nhỏ** 45–90 giây đa giác quan (Nghe–Chọn, Ghép vần, Thanh điệu, Tập tô nét đơn, Truyện tranh từ vựng).
- **Góc Ba Mẹ** sau Cổng Phụ Huynh theo dõi Mức làm chủ, thêm từ gia đình, giới hạn thời lượng màn hình và đồng bộ đa thiết bị bằng **Mã gia đình** ẩn danh trên Cloudflare 100% miễn phí.

## User Stories

1. As a parent of a 3–6 year old, I want to understand Vần Vui's pedagogy and try blending a real Vietnamese syllable right on the landing page, so that I immediately trust the product before setting up a profile.
2. As a parent or teacher, I want a 3-step onboarding (role, child nickname + age 3–6, friendly animal buddy) without entering email or phone, so that my child starts learning safely within 20 seconds.
3. As a 3-year-old pre-reader, I want to navigate using oversized icon-driven buttons (≥ 56–72px) and clear spoken voice prompts, so that I can explore independently without knowing how to read menus.
4. As a child, I want to follow a winding 5-stage Learning Path with a friendly mascot (Bé Gà Nắng) and stars, so that I always know which Micro-Lesson to tap next.
5. As a child, I want every letter tile to display a true single-story `a` and `g` with crisp Vietnamese diacritics and Montessori color coding (Blue consonant, Coral vowel, Honey tone), so that what I see matches what I write in preschool.
6. As a child, I want to hear the accurate SGK phoneme (`bờ, cờ, chờ, á, ớ`) rather than letter names (`bê, xê`) immediately when tapping any tile, so that I learn to blend syllables naturally.
7. As a child, I want to complete 5-step Micro-Lessons combining Listen & Pick, Build the Syllable, Tone Match, Letter Tracing, and Word Story Reveal with gentle non-punitive hints, so that mistakes feel safe and fun.
8. As a child, I want to play freely in the Blending Stage (**Bàn Ghép Vần**) by tapping any onset, rime, and tone and hearing synchronized karaoke-style spelling (`"ư — ơ — pờ — ướp · mờ — ướp — mướp · sắc — mướp"`), so that I discover how Vietnamese syllables work.
9. As a 5–6 year old, I want a magical friendly hint when I accidentally combine `c + e` or `g + ê` (transforming into `k + e` / `gh + ê`), so that I absorb Vietnamese orthography rules playfully.
10. As a child, I want to explore the 6 tones on an interactive pitch-contour hill (`ma · mà · má · mả · mã · mạ`) with matching marimba pitch glide and voice, so that I can visually feel how each tone moves up or down.
11. As a child, I want to trace letters on a forgiving canvas with directional guide arrows and crayon strokes without scrolling the phone screen, so that I build fine motor readiness.
12. As a child, I want to browse all 29 letters, 11 digraphs, and SGK rimes in Kho Chữ with mastery bars and instant audio playback, so that I can review any sound I like.
13. As a parent, I want Góc Ba Mẹ protected behind a quick Parent Gate, so that my toddler cannot accidentally alter settings or reset progress.
14. As a parent, I want to view KPI cards, 7-day streak, a 29-letter + 11-digraph mastery heatmap, and a chronological recent learning feed, so that I know which sounds my child needs help with.
15. As a parent, I want to add custom family words (e.g., tên bé, ông bà, món yêu thích) and immediately see their verified SGK phonetic spelling breakdown, so that learning feels personal.
16. As a parent, I want to configure daily gentle screen-time limits (10/15/20/30 minutes), narration speed, and reduced-motion mode, so that screen time stays healthy.
17. As a parent with multiple devices, I want to copy or enter a short anonymous Family Sync Code (`GA-4829`) to sync progress through Cloudflare D1, so that my child can learn on both my phone and tablet seamlessly.
18. As a user with unstable Wi-Fi, I want lessons and audio to keep working offline and sync automatically in batches when online, so that a child's lesson is never interrupted.

## Implementation Decisions

- **Monorepo Seams:**
  - Seam 1 (`@vanvui/phonics-engine`): Pure functional interface (`spellSyllable`, `spellRime`, `blendSyllable`, `getLetterCatalog`, `getDigraphCatalog`, `getToneCatalog`, `getRimeCatalog`, `getCurriculumStages`, `computeNextMastery`, `generateLessonExercises`).
  - Seam 2 (`StorageRepositoryPort` in `apps/api`): Swappable `D1Repository` (Cloudflare D1) and `MemoryRepository` (Vitest tests).
  - Seam 3 (`HTTP /api/v1/*` in `apps/api`): Hono app validated by `@vanvui/shared-contracts` Zod schemas.
  - Seam 4 (`AudioEngine` in `apps/web`): 3-tier playback (`PreRenderedMP3 -> WebSpeech vi-VN -> WebAudio Marimba`).
- **Cloudflare 100% Free Tier Architecture:** Frontend deployed to Workers Static Assets (unlimited free requests, no credit card); Backend deployed to Cloudflare Workers + D1 SQLite with fully indexed tables and idempotent batch sync (`POST /api/v1/profiles/:id/sync`).

## Testing Decisions

- **Good test rule:** Test public behavior at the agreed seams (`@vanvui/phonics-engine` public exports, `apps/api` HTTP endpoints via Hono `app.request()`, and `apps/web` real browser rendering/interactions via Playwright Chromium). Never assert on private helpers or internal DB details directly.
- **Coverage focus:** All Vietnamese SGK spelling edge cases (`giếng, gì, gìn, quạt, quyển, cặp, mướp, bước, kiến, ghế, nghệ, áo, yên`), orthographic auto-fixes, checked-rime tone constraints, idempotent batch sync, mobile 375px layout/overflow/touch-target/contrast/font verification.

## Out of Scope

- Real-time child speech recognition (ASR) scoring.
- Competitive multi-child leaderboards or social sharing.
- Paid subscription paywalls or third-party advertising SDKs.
