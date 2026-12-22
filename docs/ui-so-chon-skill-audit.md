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

---

## 3. Vòng rà iPhone và iPad (22/12/2026)

Phạm vi: bản port iOS (xem `docs/adr/0005-ios-capacitor-shell.md`). Công cụ: `pnpm qa:ios` (Chromium có giả lập chạm, năm cỡ màn 393×852, 852×393, 820×1180, 1180×820, 590×820, 25 trang) và chạy thật trong trình giả lập iPhone 17 và iPad Pro 11 inch. Ảnh nằm trong `qa-artifacts/ios-round-*`.

### Dòng sổ chọn skill cho từng phần

| Phần | Dòng sổ |
|---|---|
| Vỏ ứng dụng co giãn (dock đáy, thanh bên khi iPhone nằm ngang, vùng an toàn) | `Sổ chọn skill: ô 5 (Dựng hoặc thiết kế lại một màn) → Không dùng skill. Bằng chứng: skill cao nhất 16,00, không skill 15,33 trên 18 yêu cầu đạt.` |
| Cổng Phụ Huynh mới (ba chữ số viết bằng chữ, bàn phím số) | `Sổ chọn skill: ô 5 (Dựng hoặc thiết kế lại một màn) → Không dùng skill. Bằng chứng: như trên.` Mẫu tham khảo: Duolingo ABC tra qua Mobbin. |
| Rà 25 trang ở năm cỡ màn | `Sổ chọn skill: ô 1 (Rà một màn ứng dụng) → Không dùng skill. Bằng chứng: skill cao nhất 12,00, không skill 12,00 trên 12 lỗi tìm đúng.` |
| Chi tiết: ô đáp án đúng giữ sáng, giữ chỗ dòng "bỏ qua", mờ mép hàng thẻ | `Sổ chọn skill: ô 3 (Đánh bóng chi tiết) → Không dùng skill. Bằng chứng: skill cao nhất 9,33, không skill 9,67 trên 14 lỗi đã sửa.` |
| Số đo trên điện thoại và máy tính bảng | `Sổ chọn skill: ô 7 (Web trên điện thoại, trợ năng và hiệu năng đo được) → Không dùng skill. Bằng chứng: không skill 14,00/14 và 26,33/27.` |
| Sáu cảnh WebGL trong vỏ iOS, nghiêng máy | `Sổ chọn skill: ô 11 (Web 3D) → Không dùng skill. Bằng chứng: không skill đạt trần 10, 10, 10 trên 10 lỗi đã sửa.` Skill 3D của mengto được đọc làm tài liệu kỹ thuật theo yêu cầu của Leo. |

### Các lượt và kết quả

| Lượt | Kết quả tự động | Việc tìm ra bằng mắt và đã sửa |
|---|---|---|
| iOS 0 (trước khi sửa giao diện) | 125 đạt, 0 trượt | iPhone nằm ngang: thanh trên và dock ăn hơn nửa màn. `/hoc` trên điện thoại có ba hàng nút của người lớn, bài đầu nằm dưới mép. `/xuong-3d`: năm thẻ xuống ba hàng. |
| iOS 1 | 110 đạt, 15 trượt | 15 mục trượt là một lỗi do chính bản port gây ra: ép mất ngữ cảnh WebGL trên khung vẽ còn nằm trên trang làm hỏng sân khấu 3D ở `/ghep-van`, `/thanh-dieu`, `/kho-chu` trong chế độ phát triển. Đã sửa có kiểm thử. iPhone nằm ngang: phần mở đầu trang đẩy nội dung xuống dưới mép; nhãn "Biển Hoàng Hôn" xuống hai dòng. |
| iOS 1b (ba trang 3D) | 15 đạt, 0 trượt | — |
| iOS 2 | 125 đạt, 0 trượt | iPad dọc 820: bài học phóng 1,2 lần làm "cái ca" xuống dòng trong ô; hạ còn 1,15. |
| iOS 2b (ba bài học) | 15 đạt, 0 trượt | Bước ghép tiếng: nút Kiểm tra bị gỡ khi bé làm đúng khiến cụm khối chữ nhảy khoảng 55 điểm; đổi sang ẩn giữ chỗ. |

### Lỗi chỉ lộ ra khi chạy trong trình giả lập

1. Bước làm quen đè lên thanh trạng thái và đảo Dynamic Island → thêm khoảng vùng an toàn.
2. Nhãn thanh bên bị cắt ("Ghép v...") → thanh bên rộng 5rem.
3. Góc Ba Mẹ hiện nút "Đồng bộ ngay" và thẻ Mã gia đình dù ứng dụng iOS không có máy chủ → ẩn, thay bằng thẻ "Chỉ lưu trên máy này".
4. Hộp thoại Cổng Phụ Huynh tô viền phím "1" khi mở, trông như gợi ý → không tự lấy tiêu điểm.
5. iPad: bàn phím tự bật ở bước đặt tên, che bốn lựa chọn tuổi → chỉ tự lấy tiêu điểm trên máy có bàn phím thật.
6. Bài Nghe và Chọn: chọn đúng thì cả ba ô đều mờ → ô đúng giữ sáng.
7. Bài tô chữ: tô đủ nét thì dòng "bỏ qua" biến mất, khung vẽ trượt khoảng 45 điểm dưới ngón tay → giữ chỗ cho dòng đó.

### Rà mã độc lập sau vòng giao diện

Một tác tử rà mã (`ak-engineer:code-reviewer`) đọc toàn bộ thay đổi mà không được cho biết kết luận của người làm. Nó nêu 2 lỗi nghiêm trọng, 5 lỗi quan trọng và 9 mục nhỏ; từng mục đã được đối chiếu lại với mã trước khi sửa.

| Mục | Tình trạng |
|---|---|
| Nghiêng máy ở Cảnh nhiều lớp không làm gì | Đã sửa, kiểm trên trình duyệt (6/6 lớp chuyển động khi di chuột). Nghiêng thật chưa kiểm. |
| Bé mở được camera không qua cổng, thiếu khoá quyền camera | Đã sửa: cổng trước nút tải ảnh, thêm `NSCameraUsageDescription`. Kiểm trên giả lập iPad: bấm nút thì hiện cổng, bấm đúng ba số thì bảng chọn ảnh của hệ thống mở ngay (`qa-artifacts/simulator/ipad-doc-cong-phu-huynh-truoc-tai-anh.png`). Giả lập không có camera nên mục chụp ảnh chưa kiểm. |
| Nút chết "Nghe thử & kiểm tra giọng đọc" trong iOS | Đã ẩn trong vỏ iOS. |
| Đọc sao lưu lỗi một lần thì tiến độ bị ghi đè | Đã sửa, có 2 kiểm thử viết trước. |
| Cảnh 3D tối đi sau khi ngữ cảnh đồ hoạ được trả lại | Đã sửa bằng cách dựng lại cảnh; kiểm bằng ép mất ngữ cảnh trên Chromium. |
| Ánh sáng nhảy khi iPad nằm ngang qua phương đứng | Đã sửa, có kiểm thử. |
| Cổng Phụ Huynh yếu với trẻ đã biết đọc | Chưa đổi; để Leo quyết (DEC-114). |
| Mục nhỏ: hai nút dưới 56 điểm, kiểu rung, hàng chờ đồng bộ, QA lọc rỗng, iOS 16.0–16.3 | Đã sửa cả năm. |
| Mục nhỏ còn để lại: phụ huynh chưa có công tắc tắt rung trong ứng dụng; CORS chấp nhận mọi `*.pages.dev` và `*.workers.dev` (có từ trước) | Chưa sửa. |

Cổng chất lượng cuối chạy lại sau các sửa này (22/12/2026): ma trận iPhone và iPad vòng 3 đạt 125 trên 125 mục (25 trang × 5 cỡ màn, `qa-artifacts/ios-round-3/report.json`); ma trận web vòng 4 đạt 72 trên 72 mục (18 trang × 4 cỡ màn, `qa-artifacts/round-4/report.json`) cùng 6 phép kiểm D1; riêng trang Khám phá 3D chạy lại sau khi rút nhãn thẻ "Biển" (vòng 3b: 25 trên 25, vòng 4b: 12 trên 12); 58 kiểm thử tự động đạt (17 + 5 + 36); bản dựng Xcode cho giả lập không cảnh báo.

Đính chính: các vòng iOS trước đây ghi "126 mục" là đếm nhầm một dòng tổng kết; số đúng trong tệp báo cáo là 125.

### Đối chiếu với chuẩn giải thưởng

Awwwards chấm Thiết kế 40%, Dễ dùng 30%, Sáng tạo 20%, Nội dung 10% (nguồn: `plans/research_notes/Port Vần Vui sang iOS/thiet-ke-ipad-iphone.md`). Bảng dưới là tự đánh giá của người làm, chưa có giám khảo độc lập hay trẻ em dùng thử.

| Tiêu chí | Tình trạng trên iPhone và iPad | Còn thiếu |
|---|---|---|
| Thiết kế | Một ngôn ngữ hình ảnh ở cả năm cỡ màn; không tràn ngang, không ảnh hỏng, đúng hai họ chữ trên 126 mục kiểm. | Biểu tượng ứng dụng sinh từ ảnh 560 điểm ảnh, cần tranh gốc. |
| Dễ dùng | Mọi nút chạm đạt ngưỡng của công cụ QA; iPhone nằm ngang và iPad dọc có bố cục riêng; cổng phụ huynh không dùng bàn phím hệ thống. | Chưa đo trên máy thật; chưa có trẻ 3–6 tuổi dùng thử; chưa rà VoiceOver trong vỏ iOS. |
| Sáng tạo | Nghiêng máy điều khiển ánh nắng và lớp tranh; rung theo từng phản hồi. | Cả hai chưa kiểm trên máy thật. |
| Nội dung | Không đổi so với bản web đã rà ở mục 2. | — |



## Bản native iOS (SwiftUI) — 22/12/2026

Sổ chọn skill không có ô đo cho giao diện SwiftUI gốc, nên mọi thành phần của bản native được làm "như thường" và soi bằng mắt trên giả lập. Các dòng dưới chỉ ghi điều tôi đã tự nhìn thấy; chỗ chưa nhìn thì ghi rõ.

| Thành phần | Đã nhìn trên | Kết quả | Còn thiếu |
|---|---|---|---|
| Làng (bản đồ, thẻ nhắc nghỉ mắt) | iPhone 17 Pro dọc; iPad Pro 11 dọc và ngang | Hai cột khi rộng, một cột khi hẹp; tranh đã tách nền giấy. | Tranh ô thế giới còn nhỏ trên iPad. |
| Bài học (6 dạng bài, màn chúc mừng) | iPhone 17 Pro dọc và ngang; iPad Pro 11 ngang (bài tô) | Đi hết bài `stage-1-1`; ghép vần và tô chữ chia hai cột khi nằm ngang; "Bài tiếp theo" mở bài mới với trạng thái mới. | Bài thơ sau khi sửa cắt dòng chưa chụp lại. |
| Vườn chữ, Dấu thanh, Ghép vần | iPhone 17 Pro dọc; Vườn chữ thêm iPad dọc | Kéo cầu trượt không treo; "Đố con" mở được; `c` + `oa` ra "quà" kèm lời giải thích. | Chưa nghe âm thanh; trang chi tiết chữ chưa tự tô thử. |
| Tập đọc | iPhone 17 Pro dọc | Bốn kệ; chạm tiếng "Hoạch" hiện đánh vần và sao; thanh "Nghe cô đọc" có nền riêng, không đè chữ; bìa chính tả không còn cắt chữ (chưa chụp lại sau sửa). | Truyện kể, đạo đức, chính tả chưa mở từng cuốn; iPad chưa nhìn. |
| Góc Ba Mẹ và Cổng Phụ Huynh | iPhone 17 Pro dọc và ngang | Cổng nằm ngang vừa khít, nay cuộn được; hai cột khi rộng. | Chưa thử xoá dữ liệu. |
| Khám phá (3 khu) | iPhone 17 Pro dọc; iPad Pro 11 dọc (xưởng đồ chơi) | Mô hình RealityKit hiện; soi đèn tìm được "cầu"; tranh nổi có thẻ từ. | Chưa đo khung hình trên máy thật; nghiêng máy chưa kiểm; iPhone nằm ngang chưa nhìn. |

Chung cho cả bản native: chưa có máy thật, chưa có trẻ dùng thử, chưa rà VoiceOver và Giảm chuyển động bằng cách bật thật, chưa nghe âm thanh. Kiểm thử tự động: 45 kiểm thử Swift và 19 kiểm thử lõi đánh vần đạt.
