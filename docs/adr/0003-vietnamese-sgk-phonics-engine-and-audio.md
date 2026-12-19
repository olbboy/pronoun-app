# ADR 0003: Động cơ Đánh vần chuẩn SGK GDPT 2018 & Kiến trúc Âm thanh 3 Tầng

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-20

## Bối cảnh

Thất bại phổ biến nhất của các ứng dụng học chữ Tiếng Việt trên web là:
1. Gửi thẳng chữ cái đơn (`"b"`, `"c"`, `"k"`) vào bộ đọc TTS khiến máy đọc thành tên chữ cái (`"bê"`, `"xê"`, `"ka"`) thay vì âm vị đánh vần (`"bờ"`, `"cờ"`, `"ca"`).
2. Sai các quy tắc chính tả Tiếng Việt đặc thù: lược `i` sau `gi` (`giếng` = `gi + iêng + sắc`, `gì` = `gi + i + huyền`), `qu` (`quạt` = `qu + at + nặng`, `quyển` = `qu + uyên + hỏi`), bộ ba `c/k/q`, `g/gh`, `ng/ngh` trước `e, ê, i`, và quy tắc vần khép (`-c, -ch, -p, -t`) luôn đọc thanh sắc khi đánh vần vần (`ăp → á pờ ắp`).
3. Phụ thuộc hoàn toàn vào `window.speechSynthesis` (Web Speech API) gây chất lượng giọng không đồng đều giữa iOS Safari, Android Chrome và Desktop.

## Quyết định

1. Xây dựng `@vanvui/phonics-engine` bám sát **SGK Tiếng Việt 1 — Kết nối tri thức với cuộc sống (Bộ GD&ĐT GDPT 2018)**, chuẩn hóa đầu ra TTS bằng các cụm ngắn tách dấu chấm `.` (không dùng dấu phẩy giữa từng âm để tránh TTS neural nuốt âm cuối), bọc chữ đơn bằng `"chữ <âm>"` và phụ âm ghép bằng `"âm <âm>"`.
2. Áp dụng **Kiến trúc Âm thanh 3 Tầng (`AudioEngine`)**:
   - **Tầng 1 (Ưu tiên cao nhất):** File `.mp3` nén nhẹ (~8–15 KB/file) sinh sẵn bằng giọng neural Tiếng Việt (`vi-VN-HoaiMyNeural` qua `edge-tts`, fallback `Linh` macOS + `ffmpeg`) cho toàn bộ 29 chữ cái, 11 phụ âm ghép, 6 thanh điệu, từ vựng cốt lõi, chuỗi đánh vần cốt lõi và lời khen khích lệ; phân phối miễn phí từ Edge Static Assets.
   - **Tầng 2 (Fallback động cho từ tự ghép & từ gia đình):** Web Speech API chọn giọng `vi-VN` với tốc độ chậm thân thiện (`0.82–0.90`) đọc chuỗi TTS đã chuẩn hóa từ `@vanvui/phonics-engine`.
   - **Tầng 3 (Phản hồi xúc giác tức thì):** Bộ tổng hợp Web Audio API thuần tạo tiếng gỗ Montessori khi chạm khối, hợp âm hòa quyện khi ghép thành công và **đường cong cao độ đàn marimba** mô phỏng chính xác 6 thanh điệu Tiếng Việt.

## Các phương án đã cân nhắc

- **Chỉ dùng Web Speech API**: Không nhất quán giữa trình duyệt, một số thiết bị Android/Linux không cài sẵn gói giọng Tiếng Việt.
- **Gọi API ElevenLabs/OpenAI TTS theo thời gian thực**: Tốn chi phí API theo ký tự, vi phạm mục tiêu vận hành 100% miễn phí.

## Hệ quả

- Trẻ luôn nghe giọng Tiếng Việt chuẩn sư phạm trên mọi thiết bị ngay cả khi trình duyệt thiếu giọng hệ thống.
- Dung lượng toàn bộ kho audio nén nằm gọn dưới 4 MB, tải theo yêu cầu và cache ngoại tuyến bởi trình duyệt.
