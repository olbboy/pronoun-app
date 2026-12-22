# Pha 4: Gia cố

## Context Links
- `docs/ui-so-chon-skill-audit.md`; `~/.claude/workflows/development-rules.md`

## Overview
Lặp rà giao diện theo tiêu chí giải thưởng cho tới khi đạt, rà mã độc lập, chạy lại mọi cổng.

## RAT Analysis

| Sự kiện đã kiểm | Nguồn |
|---|---|
| Awwwards, Webby và FWA là giải cho web; tiêu chí cho ứng dụng native cần lấy thêm từ Apple Design Awards | Đang chờ nghiên cứu xác nhận |

## Requirements
- Ma trận rà: iPhone 17 Pro dọc và ngang, iPad Pro 11 inch dọc và ngang, iPad mini dọc.
- Mỗi màn: không tràn, không cắt chữ, mục tiêu chạm từ 56 điểm, hai phông chữ đúng, Giảm chuyển động.

## Architecture
Liên kết sâu `vanvui://` và cờ khởi động `-seed` để mở thẳng từng màn trên giả lập khi rà.

## Related Code Files
- Tạo: `apps/native-ios/VanVuiUITests/*`, `scripts/native-qa.sh`.

## Implementation Steps
1. Chụp mọi màn trên ma trận, ghi lỗi, sửa, chụp lại; lặp.
2. Tác tử rà mã độc lập; sửa; chạy lại kiểm thử.
3. Cập nhật tài liệu và cơ sở quyết định.

## Todo List
- [ ] Vòng rà 1, 2, 3...
- [ ] Rà mã độc lập
- [ ] Cổng cuối

## Success Criteria
Không còn lỗi mức nghiêm trọng hay quan trọng; mọi kiểm thử xanh; dựng không cảnh báo.

## Risk Assessment
Không có thiết bị thật và không có trẻ thử: ghi "chưa kiểm".

## Security Considerations
Rà riêng: cổng phụ huynh, không có mạng, tệp khai báo quyền riêng tư.

## Next Steps
Bàn giao.
