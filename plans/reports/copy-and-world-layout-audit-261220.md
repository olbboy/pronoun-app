# Báo Cáo Rà Soát Từ Ngữ & Tái Thiết Kế Bố Cục "Thế Giới Học Tập Cho Bé" (Vần Vui)

- **Ngày thực hiện:** 2026-12-20
- **Phạm vi:** Toàn bộ 11 màn hình & 12 component tương tác của `apps/web`, kèm chuẩn hóa nhãn tại `packages/phonics-engine` và bộ kiểm định đa màn hình `scripts/qa-visual-audit.mjs`.
- **Tham chiếu thiết kế Mobbin (đã đối chiếu trực tiếp):**
  - **Duolingo ABC** — đường bước chân có linh vật đứng cạnh bài đang chơi, nền sách tranh liền mạch, không sidebar SaaS ([screen 1](https://mobbin.com/screens/9123d1c3-06ee-4c00-b861-00d8a8d9947c?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp), [screen 2](https://mobbin.com/screens/b0784509-3fea-47ff-b52f-9ba257ef5001?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp), [screen 3](https://mobbin.com/screens/293a8f1a-10e6-4263-a4df-d1c84bd7ebb5?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp), [screen 4](https://mobbin.com/screens/6af5b17c-4741-4baf-882f-f72a4cf4f351?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp), [screen 5](https://mobbin.com/screens/6a7afff6-1193-4511-91de-129f1cc52007?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp))
  - **Duolingo** — thanh trạng thái gọn (chuỗi ngày + sao) và thanh điều hướng biểu tượng nổi ([screen](https://mobbin.com/screens/8780abad-ff46-47f2-949b-56cc24c7eff5?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp))
  - **Spotify Kids** — thẻ minh họa lớn, tiêu đề ngắn cho bé chưa biết chữ ([screen](https://mobbin.com/screens/46db3950-bfe9-4314-a22b-c26284992018?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp))

---

## 1. Rà Soát Toàn Bộ Từ Ngữ Hiển Thị (Thừa · Chưa Phù Hợp · Thiếu)

### A. Những chỗ THỪA & BIỆT NGỮ KỸ THUẬT đã lược bỏ
| Vị trí | Trước (Biệt ngữ / Thừa) | Sau (Ấm áp · Dễ hiểu cho bé & ba mẹ) |
|---|---|---|
| `LandingPage.tsx` | `"Thế Giới Đánh Vần 3D · 125 Bài · 153 Vần · 36 Bài Đọc"`, `"Thế giới 3 lớp 2.5D Parallax, Biển Hoàng Hôn 8 lớp sóng & 6 đồ chơi Blender 3D"`, `"Playpen Sans và Andika"`, `"18 vần mở rộng có âm đệm o/u"`, 2 khối demo trùng lặp (`ParallaxStoryStage` + `SgkAnchorBoard`) | `"Miễn phí · Không quảng cáo · Dành cho bé 3–6 tuổi"`, ngôn ngữ sách tranh ngắn gọn, bỏ 2 khối trùng lặp, thay bằng 4 thẻ tranh minh họa các góc trong làng |
| `Workshop3DPage.tsx` | `"Studio 2.5D & 3D · Nano Banana Parallax + Blender GLB"`, `"ánh sáng vật lý WebGL2"`, `"bản đồ Độ sâu, Pháp tuyến và Độ nhám"`, `"3 Lớp 2.5D Parallax"`, `"Tự Tạo 2.5D"` | `"Thế Giới 3D Tương Tác"`, 5 tab gọn: `Làng Quê · Biển Hoàng Hôn · Đình Làng · Đồ Chơi · Tạo Tranh`, chế độ phụ `Cảnh nhiều lớp` / `Soi đèn nắng` |
| `OceanVoyage3D.tsx`, `PavilionDiorama3D.tsx`, `BlenderToysGallery3D.tsx` | `"Blender 5.2 GLB"`, `"Nano Banana PBR"`, `"8 Sóng Gerstner"`, `"Thiết bị chưa bật WebGL2..."` | `"Kéo xoay quanh thuyền · Chạm từ bên dưới để nghe đánh vần"`, `"Kéo xoay xem mọi góc"`, thông báo thân thiện khi tắt đồ họa 3D |
| `RelightGallery3D.tsx` | 3 nút debug shader `Độ sâu`, `Pháp tuyến`, `Độ nhám` lộ ra màn hình trẻ em | Lược bỏ nút debug kỹ thuật, giữ đúng trải nghiệm chiếu ánh nắng ấm tự nhiên |
| `BookPageStudio25D.tsx` | `"Sách Sống 2.5D"`, `"gắn chữ kẹp Z2"`, `"điểm chạm đánh vần Vbee"`, `"Tiêu đề kẹp chiều sâu (tầng Z2)"` | `"Tạo Tranh Nổi Từ Ảnh Của Bé"`, `"Tiêu đề trên tranh"`, `"Gắn từ nghe đánh vần lên tranh"` |
| `ParallaxStoryStage.tsx` & `LivingBookPageStage.tsx` | `"3 Lớp 2.5D Parallax"`, `"Trang Sách Sống 2.5D · Tách Tự Động từ 1 Ảnh"`, `"Góc nhìn 2.5D"` | `"Tranh nhiều lớp"`, `"Tranh sống động"`, `"Nghiêng tranh"` |
| `TopographyMap3D.tsx` | `"Bản Đồ Địa Hình Sóng Âm"`, `"phát sóng âm địa chấn"`, `"1.400 hạt sóng âm"`, `"Đường đồng mức"` | `"Bản Đồ 6 Chặng Hành Trình"`, `"Núi nổi 3D"`, `"Bản đồ phẳng"`, `"Gợn sóng"` |
| `TonePlaygroundPage.tsx` & `curriculum.ts` | `"giai điệu marimba mô phỏng cao độ"`, `"Ôn Tập Ma Trận"` | `"âm điệu lên xuống thật vui"`, `"Bảng Ghép Vần"` / `"Ôn Tập Bảng Chữ"` |
| `BlendingLabPage.tsx` | `"Đang khuyết âm đầu"`, `"Vần khép (-c/-t/-p/-ch)"` | `"Không dùng âm đầu"`, `"Vần đóng (-c, -t, -p, -ch)"` |
| `ParentCornerPage.tsx` | `"Cloudflare D1"`, `"Đã đồng bộ Cloudflare"`, `"Ngọc Huyền 2.0"`, `"Thanh Mai Pro"`, `"M0..M5"` | `"đồng bộ trực tuyến an toàn"`, `"Đã đồng bộ"`, `"Miền Bắc · Cô Huyền"`, `"Miền Nam · Cô Mai"`, nhãn rõ `Mới · Quen · Thuộc` |
| `packages/phonics-engine/src/sgk-lessons.ts` | ``SGK Tập ${volume} · Bài ${n} (${pageRange})`` | ``Phần ${volume} · Bài ${n}`` |

### B. Những chỗ SAI LỆCH / THIẾU NHẤT QUÁN đã sửa
1. **Độ tuổi thống nhất 3–6 tuổi xuyên suốt:** Loại bỏ xung đột `"3–5 tuổi"` / `"5–7 tuổi"` / `"3–6 tuổi"` → hai nhịp rõ ràng trên `/hoc`: **Bé 3–5 tuổi · Làm quen (23 bài)** và **Bé 5–6 tuổi · Chuẩn bị Lớp 1 (125 bài)**.
2. **Sửa lỗi số chặng cũ:** `OnboardingPage.tsx` sửa `"5 chặng đánh vần"` → `"6 chặng học vui"`.
3. **Sửa số đếm bài đọc mâu thuẫn:** `ReadingCornerPage.tsx` sửa `"Tất cả (38)"` cứng dưới tiêu đề `"36 Bài Tập Đọc"` → bộ đếm động `Tất cả (${readingList.length})`.

### C. Những phần THIẾU đã bổ sung
1. **Bản đồ 5 khu vui chơi bằng tranh minh họa ngay đầu `/hoc`:** Giúp trẻ 3–4 tuổi chưa đọc được chữ vẫn chạm thẳng vào hình minh họa để đi tới Bàn Ghép Vần, Đồi Dấu Thanh, Góc Tập Đọc, Vườn Chữ Cái và Khám Phá 3D.
2. **Nút loa chào bé ngay trên Banner Ngôi Làng (`/hoc`):** Trẻ chạm nghe giọng chào ấm áp của bạn thú đồng hành ngay khi vào app.
3. **Thẻ tóm tắt & chuyển đổi hồ sơ bé trong `ParentCornerPage.tsx`:** Hiển thị rõ tên bé, độ tuổi, bạn đồng hành, nhịp học hiện tại cùng nút `"Đổi / tạo hồ sơ bé khác"`.
4. **Lối tắt nhanh tới Đồi 6 Dấu Thanh** từ `BlendingLabPage` và `LetterGardenPage`, và dòng cam kết bảo mật rõ ràng (`Miễn phí · Không quảng cáo · Không cần tài khoản`) ngay Bước 1 `OnboardingPage`.

---

## 2. Kiến Trúc Bố Cục "Thế Giới Học Tập Cho Bé" (Tái Sử Dụng Cho Mobile · iPad · Desktop)

1. **Deep Module `worldDestinations.ts`:** Một nguồn sự thật duy nhất định nghĩa 6 khu trong Ngôi Làng (`Ngôi Làng`, `Bàn Ghép Vần`, `Đồi Dấu Thanh`, `Góc Tập Đọc`, `Vườn Chữ Cái`, `Khám Phá 3D`), dùng chung cho `AppShell`, `LearningMapPage` và `LandingPage`.
2. **Loại bỏ SaaS Left Sidebar (`w-64`) & nút `"3D"` lẻ trên header mobile:**
   - **Floating Translucent Top HUD:** Thanh kính mờ nhỏ gọn bo tròn ở đỉnh màn hình (`env(safe-area-inset-top)`), bên trái là bạn đồng hành + tên bé, bên phải là Chuỗi ngày, Sao, Loa và Cổng Ba Mẹ tách gọn.
   - **Floating World Dock (Đáy màn hình, `env(safe-area-inset-bottom)`):**
     - **Mobile (`< 640px`):** Dock nổi 5 khu chính (`min-h-14`), nút to dễ chạm cho ngón tay bé 3–6 tuổi.
     - **iPad Portrait (`768px–820px`), iPad Landscape (`1024px`) & Desktop (`1440px`):** Dock kính mờ kiểu iPadOS căn giữa chứa đủ **6 khu vui chơi**, giải phóng 100% bề ngang màn hình cho thế giới học tập!
3. **Nền tảng tái sử dụng trực tiếp lên iPad / Mobile (PWA & Capacitor-ready):**
   - `viewport-fit=cover, interactive-widget=resizes-content`, Apple Web App meta tags, `orientation: "any"` trong `manifest.webmanifest`.
   - `overscroll-behavior: none`, `touch-action: manipulation`, mọi `<input>` / `<select>` tối thiểu `16px` (`text-base`) tránh iOS Safari auto-zoom, hỗ trợ `prefers-reduced-motion` và `prefers-reduced-transparency`.
