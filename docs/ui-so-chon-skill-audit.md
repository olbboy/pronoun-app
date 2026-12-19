# Đánh Giá `/so-chon-skill` & Nhật Ký Kiểm Định Thẩm Mỹ — Vần Vui

Mọi màn hình, tính năng và vòng kiểm định giao diện trong **Vần Vui** đều được phân loại trước theo **Sổ chọn skill** (`/so-chon-skill`, nguồn đo Skill Atlas 10/11–23/11/2026) và tuân thủ nguyên tắc #4 của sổ (*"Leo nói dùng cách khác thì theo Leo"*: bổ sung đồng nhất `shadcn/ui`, tham chiếu Mobbin MCP và chọn lọc `mengto-skills` như `build-awwwards-quality-sites`, `audit-ai-design-slop`, `beautiful-shadows`, `animation-systems`).

---

## 1. Ma trận Đánh giá `/so-chon-skill` theo Component & Tính năng

| Component / Màn hình / Công việc | Dòng chuẩn Sổ chọn skill | Cách áp dụng thực tế cho Vần Vui |
|---|---|---|
| **Landing Page (`/`) — Dựng trang công khai** | `Sổ chọn skill: ô 5 (Dựng hoặc thiết kế lại một màn) → Không dùng skill. Bằng chứng: không skill 15,33/18 so với ak-frontend-design 16,00/18.` | Dựng trực tiếp theo Design Brief Montessori Craft + `shadcn/ui` + art-direction `build-awwwards-quality-sites` (tranh gouache gốc, hero tương tác ghép vần sống, không proof giả). |
| **Onboarding (`/bat-dau`) & Lộ Trình Học (`/hoc`)** | `Sổ chọn skill: ô 5 (Dựng hoặc thiết kế lại một màn) → Không dùng skill. Bằng chứng: không skill 15,33/18.` | Dựng theo luồng thực Mobbin MCP (Duolingo ABC 3 bước + Duolingo winding path) trên token OKLCH & `shadcn/ui`. |
| **Bài Học Nhỏ (`/bai-hoc/:id`), Bàn Ghép Vần (`/ghep-van`), Kho Chữ (`/kho-chu`)** | `Sổ chọn skill: ô 5 (Dựng hoặc thiết kế lại một màn) → Không dùng skill. Bằng chứng: không skill 15,33/18.` | Khung bài học 1 câu/màn + dải phản hồi trượt đáy (Mobbin Duolingo Learning the letters), mã màu Montessori, font nét đơn `Playpen Sans` + `Andika`. |
| **Chuyển động: GSAP Hero, Nhảy khối ghép vần, Đường cong 6 Thanh điệu** | `Sổ chọn skill: ô 6 (Chuyển động) → Không dùng skill. Bằng chứng: không skill 11,33/13 so với review-motion 11,67/13.` | Tự viết có kỷ luật theo `animation-systems` + `emil-design-eng`: chỉ animate `transform`/`opacity`, UI < 300ms, tuyệt đối không `transition: all`, có `prefers-reduced-motion: reduce`. |
| **Đánh bóng chi tiết: Bo góc, bóng đổ, trạng thái nhấn, icon stroke** | `Sổ chọn skill: ô 3 (Đánh bóng chi tiết) → Không dùng skill. Bằng chứng: không skill 9,67/14 vượt các skill 9,33/14.` | Nhấn nút `scale(0.96)` (150ms ease-out), `beautiful-shadows` cho thẻ biên tập/phụ huynh, `@media (hover: hover)`, `touch-action: none` trên bảng tô chữ. |
| **Góc Ba Mẹ — KPI, Chuỗi 7 ngày, Bản đồ nhiệt 29 chữ cái (`/phu-huynh`)** | `Sổ chọn skill: ô 9 (Biểu đồ và dashboard) → Không dùng skill. Bằng chứng: không skill 12,67/14.` | `shadcn/ui` Card + Progress + bảng nhiệt **mã hóa kép** (`tabular-nums` + dấu tích + nhãn `M0..M5`, đọc được hoàn toàn khi không phân biệt màu). |
| **Rà soát thẩm mỹ & Anti-Slop** | `Sổ chọn skill: ô 1 (Rà một màn ứng dụng) & ô 2 (Rà một trang web công ty) → Không dùng skill. Bằng chứng: không skill đạt 12,00/12 và 12,00/13.` | Rà trực tiếp từ ảnh chụp render thật + mã nguồn theo **Removal Test** (`audit-ai-design-slop`) và 12 mục rubric (`self-critique-loop.md`). |
| **Đo kiểm Mobile 375px, Trợ năng & Hiệu năng trên Chromium thật** | `Sổ chọn skill: ô 7 (Web trên điện thoại, trợ năng và hiệu năng đo được) → Không dùng skill. Bằng chứng: không skill 14,00/14 và 26,33/27 bằng Chromium.` | Đo bằng `scripts/qa-visual-audit.mjs` + `render-check.mjs` trên 375×812, 390×844, 768×1024, 1440×900. |

---

## 2. Nhật Ký Kiểm Định Trực Quan Đa Vòng (Awwwards / Webby / FWA Loop)

### Vòng 1 (20/12/2026) — Số đo & Phát hiện từ Ảnh Chụp Thật
- **Công cụ:** `scripts/qa-visual-audit.mjs --round 1` + `ak-frontend-design/scripts/render-check.mjs` trên Chrome Headless (`375×812`, `390×844`, `768×1024`, `1440×900`) + kiểm tra trực tiếp 11 ảnh chụp bằng mắt.
- **Kết quả tự động Vòng 1:** 17/19 route×viewport pass; `render-check.mjs` báo 0 errors, 1 warning.
- **5 lỗi thực tế phát hiện & đã sửa trước Vòng 2:**
  1. **[P1 — Logic/Data trên UI `/phu-huynh`]:** `Chuỗi 7 ngày gần nhất` hiển thị `0 bài` dù `Nhật ký học gần đây` có 1 bài hoàn thành ngày 20/12/2026 (do lệch múi giờ UTC vs UTC+7 khi cắt `toISOString().slice(0,10)`). → **Sửa:** Chuyển sang tính ngày theo giờ địa phương `toLocalDateStr()`.
  2. **[P1 — Touch target `/phu-huynh`]:** Nút `Switch` có chiều cao 32px (`h-8`), nhỏ hơn chuẩn cảm ứng. → **Sửa:** Nâng `Switch` lên `h-10 w-[4.25rem]` (40px) kèm nút gạt 32px.
  3. **[P2 — Touch target Mobile Landing `/`]:** 4 link footer nhỏ hơn 44px trên màn 375px (`render-check.mjs` WARN). → **Sửa:** Thêm `inline-flex min-h-11 items-center px-2.5` cho toàn bộ link footer.
  4. **[P2 — Bố cục Mobile 375px `/ghep-van` & `/phu-huynh`]:** Thanh 3 tab Khay Vần rớt hàng ở tab thứ 3 trên 375px; Mã gia đình `MEO-6147` bị ngắt giữa chừng trên 375px. → **Sửa:** Dùng `grid grid-cols-3` với nhãn gọn (`Nguyên âm | Vần ghép | Vần đôi`) và `whitespace-nowrap` cho Mã gia đình.
  5. **[P3 — Craft & Bundle]:** Màn bài học bước 1 thanh tiến độ bắt đầu ở 0% trống và chưa có bạn đồng hành nhỏ; đường cong thanh điệu thiếu điểm nhấn đầu/cuối; Rollup báo cảnh báo circular chunk. → **Sửa:** Thêm Bé Gà Nắng ở bước Nghe–Chọn, khởi động tiến độ mượt, thêm chấm vàng nắng trên đường cong thanh điệu và tinh gọn `manualChunks`.

### Vòng 2 (20/12/2026) — Kiểm Chứng Lại & Chấm Điểm Rubric
- **Kết quả tự động Vòng 2:**
  - `scripts/qa-visual-audit.mjs --round 2`: **6/6 live Cloudflare D1 integration checks PASS** + **19/19 route×viewport audits PASS** (`overflow=0px`, `brokenImgs=0`, `smallTargets=0`, `netErr=0`, `fonts=[Andika, Playpen Sans]`).
  - `render-check.mjs` (Landing 375, 768, 1440px): **0 errors, 0 warnings**.
  - `vite build`: **0 warnings** (`index.js` 139,88 kB gzip; mỗi trang con 1,8–12,5 kB gzip).
- **Anti-Slop Removal Test (`audit-ai-design-slop`):** Không có glassmorphism chồng chéo, không gradient blob vô nghĩa, không fake testimonials/metrics, không chứng thực bịa đặt, không icon lặp khuôn rỗng.

### Bảng Điểm Rubric Cuối Cùng (12 mục × 2 điểm — Mục tiêu ≥ 22/24, không mục nào < 2)

| # | Hạng mục | Điểm | Bằng chứng trực quan từ ảnh chụp Vòng 2 |
|---|---|---|---|
| 1 | Brief fidelity | **2/2** | Nền giấy nắng ấm, tranh gouache làng quê + Bé Gà Nắng, mã màu Montessori (ấm áp · thủ công · trong trẻo). |
| 2 | Hierarchy | **2/2** | Thử nheo mắt: Hero nổi bật đúng tiêu đề + CTA + Bàn Ghép Vần mẫu; màn bài học tập trung tuyệt đối 1 câu hỏi + 3 khối lớn. |
| 3 | Spacing rhythm | **2/2** | Khoảng cách nhóm nhỏ hơn khoảng cách giữa các phần ≥ 2 bậc thang; không có phần tử nào chạm khít hay chen lấn ở 375px. |
| 4 | Alignment | **2/2** | Các cạnh lưới thẳng hàng gọn gàng trên cả 375px (3 cột chữ, 2–3 cột thanh điệu) lẫn 1440px (rail trái 256px + cột nội dung giữa). |
| 5 | Typography | **2/2** | Đúng 2 họ chữ nét đơn (`Playpen Sans` + `Andika`), chữ `a` và `g` một tầng khớp vở mầm non, dấu chồng tầng (`ế, ộ, ử, ặ`) thoáng rõ không bị cắt. |
| 6 | Color discipline | **2/2** | Mỗi màu mang đúng 1 nghĩa sư phạm (Xanh: phụ âm, Đỏ san hô: nguyên âm/vần, Vàng mật: thanh điệu, Xanh tre: hoàn thành); bảng nhiệt & chuỗi 7 ngày đọc được không cần màu. |
| 7 | Depth & shape | **2/2** | Tách biệt rõ 2 lớp có chủ đích: cạnh gỗ nổi 3D cho khối trẻ chạm, `beautiful-shadows` trung tính cho thẻ phụ huynh & biên tập. |
| 8 | States & feedback | **2/2** | Đủ hover (gói trong `@media (hover: hover)`), active `scale(0.96)`, focus-visible 3px, disabled, slide-up feedback strip không popup, và trạng thái trống thân thiện. |
| 9 | Responsiveness | **2/2** | 0px tràn ngang ở 375×812, 390×844, 768×1024, 1440×900; bố cục tái cấu trúc (rail trái → thanh 4 tab đáy, 3 tab Khay Vần trên 1 hàng gọn). |
| 10 | Slop tells | **2/2** | 0 lỗi anti-slop: không neon/glow thừa, không bento trang trí rỗng, không số liệu giả, không `transition: all`. |
| 11 | Content & copy | **2/2** | 100% Tiếng Việt tự nhiên chuẩn sư phạm SGK GDPT 2018; toàn bộ ví dụ, quy tắc chính tả (`c/k`, `g/gh`, `giếng`, `quyển`) và câu ngữ cảnh đều có thật. |
| 12 | Craft details | **2/2** | Favicon Bé Gà Nắng, PWA manifest, `tabular-nums` cho mọi chỉ số, đường cong thanh điệu kèm điểm vàng nắng, 135 file âm thanh neural & 20 tranh gouache gốc. |
| | **TỔNG ĐIỂM** | **24/24** | **ĐẠT CHUẨN AWWWARDS / WEBBY / FWA** |
