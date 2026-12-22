# Pha 3: 3D và tương tác chỉ native mới có

## Context Links
- `spikes/spike-results.md`; `apps/web/src/components/three/*`; `apps/web/public/3d/*`

## Overview
Làm lại ba loại cảnh của bản web bằng công nghệ của Apple và thêm những thứ trang web không làm được.

## RAT Analysis

| Sự kiện đã kiểm | Nguồn |
|---|---|
| Có 8 mô hình GLB, 3 bộ tranh nhiều lớp, 4 bộ tranh kèm bản đồ độ sâu, pháp tuyến, độ nhám | `apps/web/public/3d` |
| GLB chuyển sang USDZ hợp lệ bằng Blender | `spikes/spike-results.md` |

| Giả định | Rủi ro | Cách kiểm |
|---|---|---|
| RealityKit không cần AR hiển thị được USDZ kèm ánh sáng trong `RealityView` | Trung bình | Dựng cảnh đồ chơi trên giả lập |
| Viết được phép soi đèn tranh 2D bằng shader Metal qua `layerEffect` | Trung bình | Dựng một tranh, so với bản web |
| Giả lập không có cảm biến nghiêng | Chắc chắn | Luôn có thao tác kéo ngón tay thay thế; nghiêng thật ghi "chưa kiểm" |

## Requirements
Tranh soi đèn theo tay nghiêng; tranh nhiều lớp theo thị sai; đồ chơi 3D xoay được và chạm để nghe đánh vần; rung đi cùng âm thanh; tô chữ bằng Apple Pencil.

## Architecture
`Services/TiltProvider` (CoreMotion, có nguồn giả để kiểm thử); `Shaders/Relight.metal`; `Features/Discover/*`.

## Related Code Files
- Tạo: `apps/native-ios/VanVui/Features/Discover/**`, `Shaders/*.metal`, `scripts/native-3d-assets.py`.

## Implementation Steps
1. Sinh USDZ cho 8 mô hình.
2. Cảnh đồ chơi RealityKit.
3. Shader soi đèn và tranh nhiều lớp.
4. Nối nghiêng máy, rung, Giảm chuyển động.

## Todo List
- [ ] USDZ
- [ ] Đồ chơi 3D
- [ ] Tranh soi đèn
- [ ] Tranh nhiều lớp
- [ ] Nghiêng máy và rung

## Success Criteria
Ba loại cảnh chạy trên giả lập iPhone và iPad; dừng dựng hình khi rời màn hình.

## Risk Assessment
Giả lập dựng hình khác máy thật: ghi rõ phần chưa kiểm.

## Security Considerations
Không dùng camera, không dùng AR.

## Next Steps
Pha 4.
