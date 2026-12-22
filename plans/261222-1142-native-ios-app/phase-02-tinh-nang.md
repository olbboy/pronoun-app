# Pha 2: Tính năng

## Context Links
- `phase-01-nen-tang.md`; `plans/reports/mobbin-ux-architecture-261220.md`; `apps/web/src/pages/*.tsx` (hành vi tham chiếu)

## Overview
Dựng từng tính năng thành một lát dọc chạy được: từ dữ liệu của lõi tới màn hình, âm thanh, rung và lưu tiến độ.

## RAT Analysis

| Sự kiện đã kiểm | Nguồn |
|---|---|
| Có 8 loại bài tập: `sgk_anchor`, `matrix_review`, `poem_reading`, `listen_pick`, `blend_build`, `tone_match`, `trace_letter`, `word_story` | `packages/phonics-engine/src/types.ts` |
| Duolingo ABC cho bài học chiếm trọn màn hình, chỉ có nút đóng và thanh tiến độ | Mobbin, luồng "Completing an alphabet lesson" |

| Giả định | Rủi ro | Cách kiểm |
|---|---|---|
| Một trình chơi bài học chung phục vụ được cả 148 bài của hai lộ trình | Trung bình | Kiểm thử giải mã mọi bài tập của mọi bài |
| Trẻ 3–4 tuổi dùng được thao tác kéo thả khối chữ | Cao, chưa kiểm được nếu không thử với trẻ | Luôn có thao tác chạm thay thế |

## Requirements
Chào mừng và tạo hồ sơ; Làng học (bản đồ hai lộ trình); Bài học (8 loại bài tập, màn hoàn thành); Ghép vần; Dấu thanh; Vườn chữ; Tập đọc; Khám phá; Góc Ba Mẹ sau cổng phụ huynh.

## Architecture
Mỗi tính năng một thư mục `Features/<Tên>` với một `View` gốc và một `@Observable` model nếu cần. Tính năng không gọi nhau trực tiếp; điều hướng đi qua `AppRouter`.

## Related Code Files
- Tạo: `apps/native-ios/VanVui/Features/**`.

## Implementation Steps
1. Khung điều hướng, dock, màn chào.
2. Làng học và trình chơi bài học với bốn loại bài tập đầu.
3. Bốn loại bài tập còn lại, Tập đọc.
4. Ghép vần, Dấu thanh, Vườn chữ.
5. Góc Ba Mẹ.

## Todo List
- [ ] Khung và màn chào
- [ ] Làng học
- [ ] Trình chơi bài học đủ 8 loại
- [ ] Ghép vần, Dấu thanh, Vườn chữ
- [ ] Tập đọc
- [ ] Góc Ba Mẹ

## Success Criteria
Hoàn thành được một bài học từ đầu tới cuối trên iPhone và iPad giả lập; tiến độ còn sau khi tắt mở lại.

## Risk Assessment
Khối lượng lớn: chia việc cho tác tử con theo thư mục sở hữu riêng, người điều phối tự rà và ghép.

## Security Considerations
Góc Ba Mẹ và mọi đường ra khỏi ứng dụng nằm sau cổng phụ huynh.

## Next Steps
Pha 3.
