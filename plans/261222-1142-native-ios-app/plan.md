# Kế hoạch: Vần Vui bản native cho iPhone và iPad

**Kết quả mong đợi:** một ứng dụng SwiftUI riêng (`apps/native-ios`), không bọc trang web, chạy trên iPhone và iPad, dùng chung luật đánh vần, âm thanh và tranh với bản web, có phần 3D và tương tác chỉ native mới làm được, và qua được các cổng chất lượng của dự án.

**Phạm vi:** bản native là sản phẩm thứ ba bên cạnh bản web và vỏ Capacitor (`apps/web/ios`, ADR 0005). Không thay thế hai bản kia.

## Các pha

| Pha | Nội dung | Trạng thái |
|---|---|---|
| 1. Khám phá | Câu hỏi thiết yếu, nghiên cứu sâu, Mobbin, phân tích giả định | Xong phần giả định; nghiên cứu đang chạy |
| 2. Thử nghiệm | Lõi TypeScript trong JavaScriptCore; GLB sang USDZ; phông chữ; dự án XcodeGen | Hai trong bốn đã đạt (`spikes/spike-results.md`) |
| 3. Hợp đồng | Kiểm thử Swift Testing cho gói `VanVuiCore` viết trước | Chưa bắt đầu |
| 4. Thực thi | [Nền tảng](phase-01-nen-tang.md), [Tính năng](phase-02-tinh-nang.md), [3D và tương tác native](phase-03-3d-native.md) | Chưa bắt đầu |
| 5. Gia cố | [Rà giao diện lặp, rà mã độc lập, kiểm thử](phase-04-gia-co.md) | Chưa bắt đầu |
| 6. Bàn giao | ADR 0006, GLOSSARY, CLAUDE.md, nhật ký rà, báo cáo | Chưa bắt đầu |

## Phụ thuộc chính

- `packages/phonics-engine` là nguồn duy nhất của luật đánh vần và dữ liệu bài học.
- `apps/web/public/audio`, `illustrations`, `3d` là nguồn duy nhất của âm thanh, tranh và tài nguyên 3D.
- `apps/web/src/index.css` là nguồn duy nhất của bảng màu.
- Xcode 27.3, XcodeGen, Blender 5.2, Node và pnpm trên máy dựng.

## Quy ước

- Mọi quyết định tự chọn ghi vào `data/eval-decisions.sqlite` (DEC-117 trở đi).
- Kiểm thử tại seam công khai của `VanVuiCore`; không mock chi tiết nội bộ.
- Màn hình trẻ em: phông nét đơn, mục tiêu chạm từ 56 điểm, tôn trọng Giảm chuyển động.
