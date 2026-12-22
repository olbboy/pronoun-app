# Inquiry Charter — Đưa Vần Vui lên iPhone và iPad

- **Skill áp dụng:** `/essential-questions` (đủ 6 bước)
- **MODE chủ đạo:** `DECIDE` (chọn hướng port), mượn `SOLVE` (giới hạn kỹ thuật) và `EVALUATE` (chuẩn giải thưởng)
- **Ngày lập:** 22/12/2026 (UTC+7)
- **Bản trước:** `plans/reports/essential-questions-charter.md` (20/12/2026, cho bản web). Bản này chỉ hỏi phần mới: iOS.

## Từ dùng trong tài liệu (định nghĩa một lần)

- **Vỏ gốc (native shell):** một ứng dụng iOS mỏng, bên trong mở giao diện web của Vần Vui. Bé thấy một ứng dụng bình thường trên màn hình chính.
- **WKWebView:** khung hiển thị web mà Apple cấp cho mọi ứng dụng iOS; vỏ gốc dùng nó để chạy mã web.
- **Capacitor:** bộ công cụ mã nguồn mở tạo vỏ gốc quanh một ứng dụng web và cho mã web gọi tính năng của máy (rung phản hồi, thanh trạng thái).
- **PWA:** trang web cài được lên màn hình chính bằng nút "Thêm vào MH chính" của Safari, không qua App Store.
- **Vùng an toàn (safe area):** phần màn hình không bị tai thỏ, Dynamic Island hay vạch Home che.
- **Rung phản hồi (haptics):** cú rung rất ngắn của máy khi bé chạm đúng, chạm sai.

## Bước 1 — Câu hỏi chủ (Clarity Gate)

> Làm thế nào để Vần Vui thành một ứng dụng cài được trên iPhone và iPad, mở lên là học được khi không có mạng, chạy mượt các cảnh 3D và âm thanh, an toàn cho trẻ 3–6 tuổi — tái dùng tối đa mã web đang có và **không làm hỏng** bản web đang chạy miễn phí trên Cloudflare?

**Thế nào là một câu trả lời:** một dự án Xcode dựng được, chạy được trên trình giả lập iPhone và iPad (dọc và ngang), có ảnh chụp làm chứng; bản web vẫn qua `pnpm typecheck`, `pnpm test`, `pnpm build`; mọi quyết định tự chọn nằm trong `data/eval-decisions.*`.

Ba câu hỏi con từng bị gộp lẫn, nay tách riêng: (a) *đóng gói* thế nào, (b) *giao diện thích ứng* thế nào, (c) *3D sáng tạo* thêm gì.

## Bước 2 — Phân loại

Câu chủ là `JUDGMENT` (nhiều phương án có lý), chứa các câu con `FACT` (luật App Store, phiên bản Capacitor) và `RESEARCH` (giới hạn WKWebView năm 2026).

## Bước 3–4 — Cây câu hỏi tiên quyết và quét 8 thành tố

| Thành tố | Câu hỏi kiểm phủ |
|---|---|
| Mục đích | Port để làm gì: lên App Store cho phụ huynh tìm thấy, hay chỉ để chạy ngoại tuyến ổn định trên iPad của bé? |
| Câu hỏi | "Chạy tốt" đo bằng gì: không trắng màn, âm thanh ra khi gạt nút im lặng, 3D không giật, chạm không trượt? |
| Thông tin | Capacitor bản nào đang ổn định, đòi iOS tối thiểu bao nhiêu, dùng CocoaPods hay Swift Package Manager? |
| Suy luận | Nếu web đã chạy tốt trên Safari iPad thì có chắc chạy tốt trong WKWebView không? Khác nhau ở đâu? |
| Khái niệm | Ranh giới giữa "ứng dụng bọc web" (Apple có thể từ chối theo mục 4.2) và "ứng dụng có giá trị riêng". |
| Giả định | (1) 186 MB tài nguyên gói vào ứng dụng là chấp nhận được; (2) `localStorage` trong vỏ gốc không bị hệ điều hành xoá; (3) con quay hồi chuyển dùng được trong WKWebView; (4) "sáng tạo tối đa" nghĩa là thêm cảnh 3D mới. |
| Hệ quả | Gói phông và âm thanh vào máy thì bản web có nặng thêm không? Phí Apple Developer 99 USD/năm có phá mục tiêu "0 đồng" không? |
| Góc nhìn | Bé (ngón tay nhỏ, cầm iPad ngang, hay chạm nhầm mép), phụ huynh (sợ con thoát ra ngoài, sợ tốn dung lượng), người duyệt App Store, kỹ sư bảo trì một bộ mã cho hai nơi. |

## Bước 5 — Câu hỏi thiết yếu ★★★ (trả lời trước)

1. **EQ-1 `[JUDGMENT]`** Chọn hướng port nào: Capacitor, PWA thuần, React Native/Expo, Tauri, hay viết lại bằng SwiftUI?
   - *Giải quyết bằng:* bảng so sánh có nguồn (nhánh nghiên cứu 1) + một lần dựng thử chạy thật trên trình giả lập.
2. **EQ-2 `[RESEARCH]`** Giới hạn nào của WKWebView đe doạ mười cảnh WebGL và hơn một nghìn clip âm thanh (số ngữ cảnh WebGL, bộ nhớ, nút im lặng, vùng an toàn)?
   - *Giải quyết bằng:* tài liệu WebKit và Apple (nhánh 3) + đo trên trình giả lập iPhone và iPad.
3. **EQ-3 `[FACT]`** Mục Kids của App Store đòi gì ở tệp nhị phân, ở yêu cầu mạng và ở cổng phụ huynh?
   - *Giải quyết bằng:* nguyên văn App Review Guidelines 1.3, 5.1.4, 4.2 (nhánh 4).
4. **EQ-4 `[JUDGMENT]`** Một bố cục nào đứng vững trên iPhone dọc, iPhone ngang, iPad dọc, iPad ngang và iPad chia cửa sổ?
   - *Giải quyết bằng:* HIG của Apple + Mobbin + ảnh chụp thật ở từng cỡ (nhánh 5).
5. **EQ-5 `[JUDGMENT]`** Phần 3D nào đáng thêm cho iOS — thứ chỉ thiết bị cầm tay mới làm được — mà vẫn giữ sự điềm tĩnh Montessori?
   - *Giải quyết bằng:* đọc kỹ các skill 3D của mengto + kiểm tra khung hình trên máy.
6. **EQ-6 `[JUDGMENT]` (góc nhìn đối lập — Fairness Gate)** Có nên port không? Lập luận ngược: PWA đã đủ, vỏ gốc thêm chi phí bảo trì, 99 USD/năm, rủi ro bị từ chối vì "chỉ là trang web bọc lại".
   - *Giải quyết bằng:* liệt kê thứ PWA trên iOS **không** làm được năm 2026 và thứ vỏ gốc thêm vào có thật sự là giá trị cho bé.

## Câu hỏi hỗ trợ ★

- **SQ-1 `[FACT]`** Trong vỏ gốc, địa chỉ gốc là `capacitor://localhost`; lời gọi `/api/...` đi đâu? → cần địa chỉ API tuyệt đối.
- **SQ-2 `[FACT]`** Phông `Playpen Sans` và `Andika` đang tải từ Google Fonts lúc chạy; ứng dụng Kids có được gọi bên thứ ba không, và không mạng thì chữ có vỡ không?
- **SQ-3 `[JUDGMENT]`** Thử nghiệm ở đâu: thêm bài kiểm thử tại đường nối (seam) nào cho phần nền tảng mới?
- **SQ-4 `[RESEARCH]`** iPadOS 26 có cụm nút cửa sổ ở góc trên trái; thanh nổi trên cùng có bị che không?

## Câu hỏi bên lề ○ (để sau)

- Bản Android (Capacitor cho phép, nhưng ngoài yêu cầu lần này).
- Tiện ích màn hình chính (widget), thông báo đẩy nhắc học.
- Nhận diện giọng nói của bé (đã loại ở bản charter trước, lý do còn nguyên).

## ⬜ Câu mở — cần người thật hoặc máy thật

- **OQ-1 `[PRIMARY]`** Bé 3–6 tuổi thật cầm iPad thật có chạm trúng thanh dưới và các khối gỗ không? Trình giả lập không trả lời được.
- **OQ-2 `[PRIMARY]`** Leo có tài khoản Apple Developer chưa, và có muốn đưa lên App Store hay chỉ cài cho máy nhà?
- **OQ-3 `[RESEARCH]`** Con quay hồi chuyển và rung phản hồi chỉ kiểm được trên máy thật; trình giả lập không có.

## Thứ tự phụ thuộc

EQ-6 → EQ-1 → EQ-2 → EQ-3 → SQ-1, SQ-2 → EQ-4 → EQ-5 → SQ-3

## Bước 6 — Kiểm thiên kiến

- **Vị kỷ:** tôi có nghiêng về Capacitor vì nó ít việc nhất không? → vẫn phải nêu rõ thứ nó thua (mượt cử chỉ, bộ nhớ) và đo trên trình giả lập.
- **Vị nhóm:** giới làm web hay coi "thêm 3D là thêm chất lượng". Với trẻ 3–6 tuổi, quá nhiều kích thích là hại. EQ-5 buộc mỗi thứ thêm vào phải phục vụ việc học.
- **Chuẩn mực:** có góc nhìn đối lập (EQ-6); không gắn nhãn `FACT` cho câu phán đoán; câu cần người thật nằm ở mục ⬜ chứ không kết luận từ bàn giấy.

## Socratic follow-through

Mỗi câu trả lời phải mở hoặc đóng câu kế. Câu mới phát sinh ghi vào `plans/reports/` cùng báo cáo nghiên cứu và vào eval DB.
