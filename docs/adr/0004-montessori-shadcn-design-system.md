# ADR 0004: Hệ thống Thiết kế Montessori Craft trên nền shadcn/ui & Font Nét Đơn

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-20

## Bối cảnh

Trẻ em 3–6 tuổi đang ở giai đoạn tiền thao tác (Piaget): vận động tinh chưa hoàn thiện, chưa biết đọc menu chữ, dễ bị quá tải kích thích thị giác bởi giao diện hoạt hình lòe loẹt hoặc bị nhầm lẫn khi chữ `a` / `g` có kiểu hai tầng (double-story) khác hẳn chữ tập viết ở trường mầm non. Đồng thời, ứng dụng cần nhất quán với `shadcn/ui`, đạt chuẩn thẩm mỹ Awwwards/Webby/FWA và vượt qua các bài đo thực tế trên màn hình điện thoại 375px.

## Quyết định

1. **Hướng thẩm mỹ "Tactile Montessori Atelier × Vietnamese Picture-Book Craft"**:
   - Nền giấy nắng ấm `oklch(0.985 0.012 85)` (`#FDFBF6`) dịu mắt cho trẻ nhỏ; chữ mực nâu ấm `oklch(0.24 0.025 55)` đạt tương phản >12:1.
   - **Mã màu ngữ nghĩa Montessori** có chức năng sư phạm rõ ràng (không dùng màu trang trí thừa): Nguyên âm/Vần (Đỏ san hô ấm), Phụ âm (Xanh đại dương dịu), Thanh điệu (Vàng mật ong kèm đường cong cao độ), Hoàn thành (Xanh lá tre).
   - **Một hệ độ sâu nhất quán**: Khối chữ tương tác của trẻ dùng cạnh đế gỗ nổi xúc giác (`translateY` + `scale(0.96)` khi nhấn); bề mặt biên tập và Góc Ba Mẹ dùng `beautiful-shadows` trung tính tinh tế.
2. **Typography nét đơn (Single-story) chuẩn tập đọc Tiếng Việt**:
   - Tối đa 2 họ chữ: **`Playpen Sans`** (chữ cái, khối ghép vần, tiêu đề thân thiện) + **`Andika`** (SIL International literacy font cho văn bản và Góc Ba Mẹ). Cả hai đều có chữ `a` và `g` một tầng và dấu thanh Tiếng Việt chồng tầng rõ ràng (`ế, ộ, ử, ặ`), tuyệt đối không dùng `line-height` bó sát gây cắt dấu.
3. **Nền tảng `shadcn/ui` thống nhất**:
   - Mọi nguyên thủy tương tác (Button, Card, Dialog, Sheet, Tabs, Progress, Switch, Slider, Input, Badge, Tooltip) đều dựng theo cấu trúc `shadcn/ui` + Radix UI dùng chung token CSS OKLCH trong `src/index.css`.
4. **Tài sản minh họa gốc**:
   - Toàn bộ linh vật (*Bé Gà Nắng*) và tranh từ vựng được sinh theo cùng một art-direction tranh màu bột (gouache) ấm áp, không dùng hình vẽ minh họa SVG ghép tay sơ sài.

## Hệ quả

- Giao diện vừa đủ ấm áp, dễ chạm (≥ 56–72px) cho bé 3 tuổi, vừa đạt độ tinh xảo biên tập khiến phụ huynh tin tưởng như một sản phẩm đạt chuẩn giải thưởng thiết kế quốc tế.
- Đảm bảo 100% tương thích `prefers-reduced-motion`, `@media (hover: hover)`, điều hướng bàn phím và màn hình 375px không tràn ngang.
