# ADR 0003: Động cơ Đánh vần chuẩn SGK GDPT 2018 & Kiến trúc Âm thanh 3 Tầng

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-20

## Bối cảnh

Thất bại phổ biến nhất của các ứng dụng học chữ Tiếng Việt trên web là:
1. Gửi thẳng chữ cái đơn (`"b"`, `"c"`, `"k"`) vào bộ đọc TTS khiến máy đọc thành tên chữ cái (`"bê"`, `"xê"`, `"ka"`) thay vì âm vị đánh vần (`"bờ"`, `"cờ"`, `"ca"`).
2. Sai các quy tắc chính tả Tiếng Việt đặc thù: lược `i` sau `gi` (`giếng` = `gi + iêng + sắc`, `gì` = `gi + i + huyền`), `qu` (`quạt` = `qu + at + nặng`, `quyển` = `qu + uyên + hỏi`), bộ ba `c/k/q`, `g/gh`, `ng/ngh` trước `e, ê, i`, và quy tắc vần khép (`-c, -ch, -p, -t`) luôn đọc thanh sắc khi đánh vần vần (`ăp → á pờ ắp`).
3. Phụ thuộc hoàn toàn vào `window.speechSynthesis` (Web Speech API) gây chất lượng giọng không đồng đều giữa iOS Safari, Android Chrome và Desktop.

## Quyết định

1. Xây dựng `@vanvui/phonics-engine` bám sát **SGK Tiếng Việt 1 — Kết nối tri thức với cuộc sống (Bộ GD&ĐT GDPT 2018)** và Thông tư 17/2009 / 28/2016 (`c → cờ`, `k → ca`, `q/qu → quờ`, `ă → á`, `â → ớ`, thẻ `y → chữ i dài` / âm vị `i`), tách chuỗi đánh vần thành từng nhịp rời không phẩy nội cụm.
2. Áp dụng **Kiến trúc Âm thanh 3 Tầng (`AudioEngine`)** đã hiệu chỉnh theo kết quả `/deep-research` về tốc độ nghe hiểu trẻ 3–6 tuổi (Pellegrino 2011; Haake 2014; ASHA pause threshold ≥250 ms):
   - **Tầng 1 (Ưu tiên cao nhất):** 135 file `.mp3` nén nhẹ (mono 24kHz 64kbps, tổng 1,47 MB, giới hạn đỉnh `< -0.5 dBTP`) sinh bằng [`scripts/generate-audio.mjs`](../../scripts/generate-audio.mjs) v3 theo cấu hình `.env`: mặc định **VieNeu-TTS `Trúc Ly`** (48kHz local, đạt 9,3/10 trong thử nghiệm mù 9 giọng, `temperature=0.30, top_k=15, repetition_penalty=1.35`, tốc độ mầm non `atempo=0.82–0.90` đưa nhịp về `1,6–2,6 âm tiết/giây`, ghép khoảng nghỉ `ffmpeg` chuẩn `320 ms` cho thanh điệu đối chiếu và `380–420 ms` giữa các nhịp đánh vần), kết hợp cơ chế override từng clip bằng **Vbee `hn_female_maiphuong_vdts_48k-fhg`** (ví dụ `letters/aa`) khi cổng kiểm định tự động [`scripts/audit-audio-multix.mjs`](../../scripts/audit-audio-multix.mjs) (`@mrgoonie/multix`: `multix media verify --profile audio` + `multix gemini analyze`) gắn cờ. Manifest lưu sẵn `durations` từng file để đồng bộ karaoke theo thời gian thực trong `SyllableStage` (không phát chồng marimba lên âm đầu).
   - **Tầng 2 (Fallback động cho từ tự ghép & từ gia đình):** Web Speech API chọn giọng `vi-VN` với tốc độ chậm thân thiện (`0.82–0.90`) đọc chuỗi TTS đã chuẩn hóa từ `@vanvui/phonics-engine`.
   - **Tầng 3 (Phản hồi xúc giác tức thì):** Bộ tổng hợp Web Audio API thuần tạo tiếng gỗ Montessori khi chạm khối, hợp âm hòa quyện khi ghép thành công và **đường cong cao độ đàn marimba** mô phỏng chính xác 6 thanh điệu Tiếng Việt.

## Các phương án đã cân nhắc

- **Chỉ dùng Web Speech API**: Không nhất quán giữa trình duyệt, một số thiết bị Android/Linux không cài sẵn gói giọng Tiếng Việt.
- **Gọi API ElevenLabs/OpenAI TTS theo thời gian thực**: Tốn chi phí API theo ký tự, vi phạm mục tiêu vận hành 100% miễn phí.

## Hệ quả

- Trẻ luôn nghe giọng Tiếng Việt chuẩn sư phạm trên mọi thiết bị ngay cả khi trình duyệt thiếu giọng hệ thống.
- Dung lượng toàn bộ kho audio nén nằm gọn dưới 4 MB, tải theo yêu cầu và cache ngoại tuyến bởi trình duyệt.
