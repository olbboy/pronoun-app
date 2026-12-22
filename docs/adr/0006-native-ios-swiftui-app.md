# ADR 0006: Bản native iOS bằng SwiftUI, dùng chung lõi đánh vần qua JavaScriptCore

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-22

## Bối cảnh

ADR 0005 đưa Vần Vui lên iPhone và iPad bằng vỏ Capacitor bọc bản web. Chủ dự án yêu cầu thêm một **phiên bản riêng viết native** (giao diện vẽ bằng công cụ gốc của Apple, không phải trang web nhúng), song song với vỏ Capacitor, và đạt mức hoàn thiện của các giải thiết kế.

Ba ràng buộc quyết định lựa chọn:

1. Quy tắc đánh vần SGK nằm trong `packages/phonics-engine` (TypeScript) và đã có kiểm thử. Hai bản quy tắc lệch nhau là rủi ro sư phạm lớn nhất.
2. Toàn bộ âm thanh (457 khoá mỗi giọng vùng) và tranh minh hoạ (155 tệp) nằm trong `apps/web/public`. Chép thành bản thứ hai sẽ lệch dần.
3. Ứng dụng nhắm nhóm Kids của App Store: không gọi máy chủ bên thứ ba, không theo dõi, có cổng phụ huynh.

Nghiên cứu nền nằm ở `plans/reports/Vần Vui bản native iOS.md`; kế hoạch ở `plans/261222-1142-native-ios-app/`.

## Quyết định

1. **Ứng dụng mới ở `apps/native-ios`**, SwiftUI, một bản chạy cả iPhone lẫn iPad, iOS tối thiểu 18.0, mã định danh tạm `vn.vanvui.native`. Dự án Xcode sinh từ `project.yml` bằng XcodeGen; tệp `.xcodeproj` không đưa vào kho mã.
2. **Một lõi đánh vần cho cả web và native.** `scripts/native-engine-bundle.mjs` đóng gói `packages/phonics-engine` thành một tệp JavaScript; gói Swift `VanVuiCore` chạy tệp đó trong JavaScriptCore (bộ chạy JavaScript có sẵn của iOS) và giải mã kết quả thành kiểu Swift. `pnpm native:engine:check` báo lỗi khi gói đã cũ so với mã nguồn.
   - *Ý kiến khác đã cân nhắc:* báo cáo nghiên cứu khuyên viết lại lõi bằng Swift và giữ đồng bộ bằng bộ kiểm thử vàng. Không chọn vì lõi còn đang thay đổi (ADR này kèm một sửa chính tả ở lõi, xem mục 9) và mỗi thay đổi sẽ phải làm hai lần.
3. **Tài nguyên dùng chung, không chép.** Âm thanh, tranh, ảnh nhiều lớp và ảnh đổi sáng được Xcode tham chiếu thẳng từ `apps/web/public`. Phông, bảng màu và mô hình 3D là tệp sinh ra: `scripts/native-fonts.mjs`, `scripts/native-design-tokens.mjs`, `scripts/native-3d-assets.py`.
4. **Hệ thiết kế native soi theo hệ shadcn của bản web.** `Palette` sinh từ biến màu trong `apps/web/src/index.css`; thành phần dùng lại nằm ở `VanVui/DesignSystem/` (`CraftButtonStyle`, `TileButtonStyle`, `craftCard`, `KidScreen`, `TraceCanvas`…). Quy ước ở `docs/native-ios-guide.md`.
5. **Tiến độ lưu tại máy** dưới dạng một tệp JSON có số phiên bản trong Application Support: ghi nguyên tử, giữ bản `.bak`, và không bao giờ ghi đè một tệp đọc không được. Chưa có đồng bộ Mã gia đình ở bản native.
6. **Âm thanh:** bản thu phát bằng AVAudioPlayer; tiếng chạm và đường cao độ của thanh điệu tổng hợp bằng AVAudioEngine; câu nói riêng của bản native có bản thu trong `apps/native-ios/Lines`; bàn ghép vần chỉ đưa ra tiếng có bản thu, để vần và tiếng ghép luôn cùng một giọng. Âm thanh trộn với nhạc đang phát của máy. Rung không bao giờ là tín hiệu duy nhất.
7. **3D và hiệu ứng native:** đồ chơi 3D vẽ bằng RealityKit từ tệp USDZ xuất từ Blender; tranh đổi sáng vẽ bằng shader Metal của SwiftUI; tranh nhiều lớp và ánh sáng theo độ nghiêng máy dùng CoreMotion, luôn có cách kéo tay thay thế và tắt khi máy bật Giảm chuyển động.
8. **Không nhận dạng giọng nói, không tài khoản, không mạng.** Tệp `PrivacyInfo.xcprivacy` khai không thu thập dữ liệu.
9. **Sửa lõi phát sinh từ bản native:** bàn Ghép vần tự do để lộ rằng `c + oa` cho ra "coa" và `qu + oa` cho ra "quoa". Lõi nay viết âm /k/ thành "qu" trước âm đệm tròn môi (`oa, oă, oe, uâ, uê, uy, uơ`) và bỏ chữ "o" thừa sau "qu". Có kiểm thử ở `packages/phonics-engine/tests/phonics-engine.test.ts`; bản web hưởng cùng sửa đổi.
10. **Tranh minh hoạ không có nền trong suốt** (155/155 tệp). Thay vì xử lý lại tệp, `ImageStore` bỏ nền giấy lúc nạp: chia màu cho màu giấy ở bốn góc rồi đổi trắng thành trong suốt. Tranh phủ kín khung (góc không phải giấy) được giữ nguyên.
11. **Tham số chạy thử:** `-seed fresh|learner|tired`, `-route <màn>`, `-step <n>` mở thẳng một trạng thái để kiểm; lượt chạy có `-seed` không đụng tiến độ thật.

## Hệ quả

- Có hai đường lên iOS cùng tồn tại: vỏ Capacitor (đủ tính năng của web, gồm đồng bộ) và bản native (mượt, dùng cảm biến và 3D gốc, chưa đồng bộ). Chủ dự án chọn bản nào phát hành sau khi dùng thử.
- Mọi thay đổi quy tắc đánh vần phải chạy `pnpm native:engine` để bản native nhận; `pnpm native:test` kiểm cả việc này.
- Ứng dụng nặng khoảng 176 MB vì đóng gói toàn bộ âm thanh hai giọng vùng; giảm dung lượng là việc để sau.
- JavaScriptCore chạy trên luồng chính; các lời gọi hiện đủ nhanh (bộ kiểm thử 45 ca chạy dưới 1 giây), nếu sau này chậm thì chuyển sang một actor riêng.
