# Pha 1: Nền tảng

## Context Links
- `spikes/spike-results.md`; `docs/adr/0005-ios-capacitor-shell.md`; `packages/phonics-engine/src/index.ts`; `apps/web/src/index.css`

## Overview
Ưu tiên cao nhất. Dựng dự án, gói lõi `VanVuiCore`, bộ nhận diện và khung điều hướng, để mọi tính năng sau chỉ việc cắm vào.

## RAT Analysis

| Sự kiện đã kiểm | Nguồn |
|---|---|
| Lõi TypeScript nạp trong JavaScriptCore mất 62 ms, 56 hàm | `spikes/spike-results.md` |
| `generateLessonExercises(lessonId, ageBand)` không dùng số ngẫu nhiên | `packages/phonics-engine/src/mastery.ts` |
| Bảng kê âm thanh có 439 khoá, hai vùng giọng, có thời lượng và mốc thời gian | `apps/web/public/audio/manifest.json` |
| Chữ cái có sẵn dữ liệu nét tô dạng đường SVG trong ô 100×100 | `packages/phonics-engine/src/alphabet.ts` |
| Bảng màu web viết bằng oklch | `apps/web/src/index.css` |

| Giả định | Rủi ro | Cách kiểm |
|---|---|---|
| Ghép các tệp woff2 đã chia nhỏ thành một tệp phông đầy đủ dấu tiếng Việt | Cao | Thử ghép bằng fonttools, vẽ thử chuỗi có đủ dấu |
| XcodeGen nhúng được thư mục âm thanh nằm ngoài dự án | Trung bình | Dựng dự án rỗng, đọc `manifest.json` từ gói ứng dụng |
| Chế độ Swift 6 với cô lập mặc định MainActor dựng sạch trên Xcode 27 | Trung bình | Dựng dự án rỗng |

## Requirements
- Chức năng: `PhonicsEngine` (mặt tiền Swift của lõi), `ProgressStore` (lưu tiến độ ra tệp JSON), `ClipCatalog` (tra khoá âm thanh theo vùng giọng), `TraceScorer` (chấm nét tô), `ParentGate` (cổng phụ huynh).
- Phi chức năng: khởi động dưới 1 giây trên giả lập; không gọi mạng; dựng không cảnh báo.

## Architecture
- `apps/native-ios/Packages/VanVuiCore`: gói Swift thuần logic, kiểm thử bằng `swift test` trên macOS.
- `apps/native-ios/VanVui`: ứng dụng SwiftUI; `DesignSystem`, `Services` (âm thanh, rung, nghiêng máy), `Features/*`.
- Tài nguyên: thư mục tham chiếu tới `apps/web/public`; mã sinh tự động: lõi JavaScript, bảng màu, USDZ, phông chữ.

## Related Code Files
- Tạo: `apps/native-ios/**`, `scripts/native-engine-bundle.mjs`, `scripts/native-design-tokens.mjs`, `scripts/native-3d-assets.py`, `scripts/native-fonts.py`.
- Sửa: `package.json` (lệnh `native:*`), `CLAUDE.md`, `GLOSSARY.md`.

## Implementation Steps
1. Viết kiểm thử `VanVuiCoreTests` (đỏ).
2. Viết bốn kịch bản sinh mã và chạy.
3. Viết `VanVuiCore` cho tới khi kiểm thử xanh.
4. Viết `project.yml`, ứng dụng rỗng, dựng trên giả lập.
5. Viết bộ nhận diện: màu, chữ, chuyển động, thành phần dùng chung.

## Todo List
- [ ] Kiểm thử lõi viết trước
- [ ] Kịch bản sinh mã (lõi, màu, 3D, phông)
- [ ] `VanVuiCore` xanh
- [ ] Dự án dựng được trên iPhone và iPad giả lập
- [ ] Bộ nhận diện và thành phần dùng chung

## Success Criteria
`swift test` xanh; `xcodebuild` cho giả lập không cảnh báo; ứng dụng mở lên màn chào.

## Risk Assessment
Phông chữ ghép lỗi dấu: phương án dự phòng là tải bản TTF chính thức (giấy phép OFL) và ghi quyết định.

## Security Considerations
Không có mạng, không có tài khoản. Tiến độ của bé chỉ nằm trong thư mục riêng của ứng dụng.

## Next Steps
Pha 2 dựng tính năng trên nền này.
