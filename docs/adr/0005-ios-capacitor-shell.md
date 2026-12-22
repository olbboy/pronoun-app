# ADR 0005: Vỏ iOS bằng Capacitor, lưu tại máy, giao diện co giãn cho iPhone và iPad

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-22

## Bối cảnh

Vần Vui là ứng dụng web (React 19, Vite, Three.js, GSAP) chạy trên Cloudflare. Cần đưa lên iPhone và iPad mà không tách thành hai sản phẩm phải nuôi song song. Năm hướng đã được so sánh trong `plans/reports/Port Vần Vui sang iOS.md`: PWA thuần, Capacitor, Tauri mobile, viết lại bằng React Native/Expo, viết lại bằng SwiftUI.

Ba ràng buộc quyết định lựa chọn:

1. Sáu cảnh WebGL và bộ máy âm thanh tiếng Việt đã chạy tốt trên web; viết lại là rủi ro lớn nhất.
2. Ứng dụng cho trẻ 3–6 tuổi nhắm nhóm Kids của App Store: không gọi máy chủ bên thứ ba, có cổng phụ huynh, có khai báo quyền riêng tư.
3. Trình duyệt nhúng của iOS (WKWebView) khác Safari ở vài điểm: không có service worker, đường dẫn tương đối `/api` không tồn tại, số ngữ cảnh WebGL sống cùng lúc bị giới hạn, bộ nhớ trang có thể bị hệ thống dọn.

## Quyết định

1. **Capacitor 9 bọc nguyên bản web.** Dự án Xcode nằm ở `apps/web/ios/`, cấu hình ở `apps/web/capacitor.config.ts`, mã định danh tạm `vn.vanvui.app`, iOS tối thiểu 16. Lệnh `pnpm build:ios` dựng web ở chế độ `ios` rồi chép sang dự án Xcode.
2. **Một lớp nền tảng duy nhất** ở `apps/web/src/lib/platform/` che mọi khác biệt giữa trình duyệt, PWA đã cài và vỏ iOS: nhận biết vỏ, màn vào đầu tiên, cấu hình API, rung, vòng đời ứng dụng, soi gương trạng thái, cảm biến nghiêng, bảo vệ WebGL. Trang và thành phần chỉ nhập từ lớp này, không gọi thẳng Capacitor. Lớp này được kiểm thử ở `apps/web/tests/platform.test.ts`.
3. **Lưu tại máy là mặc định trong vỏ iOS.** Đồng bộ Mã gia đình chỉ bật khi bản dựng được cấp `VITE_API_BASE_URL` là địa chỉ HTTPS. Khi đồng bộ tắt, giao diện ẩn mọi nút đồng bộ và nói rõ "Chỉ lưu trên máy này". Trạng thái được soi gương sang Capacitor Preferences để không mất khi iOS dọn bộ nhớ trang.
4. **Không gọi bên thứ ba.** Phông `Playpen Sans` và `Andika` đóng gói qua Fontsource (`apps/web/src/fonts.ts`), thay Google Fonts ở cả bản web.
5. **Cổng Phụ Huynh** đổi từ phép tính cố định sang ba chữ số viết bằng chữ và bàn phím số trên màn hình, đề mới sau mỗi lần sai (`apps/web/src/lib/parent-gate.ts`, `ParentGateChallenge.tsx`).
6. **Bố cục co giãn theo cỡ và tư thế**, không theo tên máy, bằng các biến thể Tailwind trong `apps/web/src/index.css`:
   - `short:` (nằm ngang và cao không quá 500 điểm, tức iPhone nằm ngang): dock đáy thành thanh bên trái, thanh trên cuộn theo trang, phần mở đầu trang rút gọn.
   - `roomy:` (rộng từ 800, cao từ 1000 điểm, tức iPad dọc): màn bài học phóng 1,15 lần.
   - `native:` và `standalone:` cho những chỗ chỉ đổi trong vỏ ứng dụng.
   - Biến `--sat`, `--sar`, `--sab`, `--sal` cho vùng an toàn và `--wc-left` do lớp Swift bơm vào để tránh ba nút cửa sổ của iPadOS.
7. **WebGL trong vỏ iOS:** rời cảnh thì giải phóng ngữ cảnh ngay (`releaseRenderer`); chỉ ép mất ngữ cảnh khi khung vẽ đã rời trang, vì một khung vẽ chỉ có một ngữ cảnh và bộ dựng hình kế tiếp sẽ nhận lại đúng ngữ cảnh đó. Khi iOS lấy rồi trả lại ngữ cảnh, năm cảnh WebGL được dựng lại từ đầu (`RemountOnContextRestore`), vì ngữ cảnh trả về là rỗng: ánh sáng môi trường đã nướng sẵn không còn.
8. **Nghiêng máy** là điểm sáng tạo riêng cho máy cầm tay: cảm biến nghiêng điều khiển ánh nắng (Soi đèn nắng) và độ lệch lớp (Cảnh nhiều lớp). Phải bấm nút mới bật vì iOS bắt xin quyền sau một lần chạm; tắt khi máy bật Giảm chuyển động.
9. **Bản sao lưu không bao giờ bị ghi đè bằng trạng thái trống.** Nếu lúc khởi động không đọc được bản sao lưu trong Capacitor Preferences (lỗi hoặc quá 2,5 giây), khoá đó không được ghi trong phiên ấy và lần mở sau sẽ lấy lại bản sao lưu.
10. **Việc rời ứng dụng hoặc mở camera nằm sau Cổng Phụ Huynh.** Nút tải ảnh ở thẻ Tạo Tranh hỏi cổng trước khi mở bảng chọn ảnh của hệ thống; `Info.plist` khai `NSCameraUsageDescription`.

## Hệ quả

- Một kho mã, một bộ kiểm thử, một giao diện cho web, PWA và iOS. Sửa một trang là sửa cho cả ba.
- Bản iOS chạy được khi không có mạng và không gửi dữ liệu của bé đi đâu, đổi lại không có đồng bộ giữa các máy cho đến khi Leo quyết định bật.
- Hiệu năng 3D phụ thuộc WKWebView (trần 60 khung hình mỗi giây). Nếu sau này cần hơn, phải viết cảnh đó bằng Metal hoặc RealityKit; lớp nền tảng là chỗ nối.
- Thêm bước dựng: mỗi lần đổi web phải `pnpm build:ios` trước khi dựng trong Xcode.
- Nếu bật đồng bộ cho bản iOS, tên gọi ở nhà và tuổi của bé sẽ được gửi lên máy chủ; khi đó phải khai lại `PrivacyInfo.xcprivacy` (hiện khai "không thu thập") và nhãn quyền riêng tư trên App Store.

## Chưa kiểm

- Chạy trên iPhone và iPad thật (mới kiểm trên giả lập iPhone 17 và iPad Pro 11 inch).
- Cảm biến nghiêng và rung (giả lập không có).
- Chế độ cửa sổ của iPadOS với `--wc-left`.
- Khôi phục sau khi iOS thật sự lấy ngữ cảnh đồ hoạ (mới kiểm bằng cách ép mất ngữ cảnh trên Chromium).
- Bài tô chữ trên iPad chạy iOS 16 hoặc 17 khi vùng bài học được phóng bằng CSS `zoom` (mới kiểm trên giả lập đời mới nhất).
- Mở camera từ nút tải ảnh trên máy thật.
- Nộp bản dựng lên App Store Connect và xét duyệt nhóm Kids.
