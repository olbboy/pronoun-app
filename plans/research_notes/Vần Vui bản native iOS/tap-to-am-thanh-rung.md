# Khả năng native của iPhone và iPad cho bài tập tô chữ, nghe và đánh vần (tính tới 22/12/2026)

**Quyết định đề xuất, đọc nhanh.** (1) Tô chữ: tự vẽ bằng Canvas hoặc Core Animation và tự chấm theo điểm mốc cùng hành lang, không dựa vào PencilKit để chấm. (2) Nét tô: tự soạn dữ liệu đường tâm và thứ tự nét, vì chưa tìm thấy bộ dữ liệu mở nào dùng được cho chữ Việt. (3) Âm thanh: AVAudioEngine với bộ đệm PCM nạp trước theo từng bài và cắt khoảng lặng ở hai đầu. (4) Giọng tổng hợp: chỉ làm dự phòng cuối cùng. (5) Không dùng nhận dạng giọng nói để chấm trẻ. (6) Rung: coi là phần thưởng thêm chỉ có trên iPhone (và Pencil Pro), không được mang thông tin duy nhất.

**Ghi chú về nguồn.** "Đo trên máy dựng" là kết quả tôi tự chạy ngày 22/12/2026 (macOS 27.2.1, Xcode 27.3, simulator iOS 26.5 của iPhone 17 và iPad Pro 11 inch M5). "Header SDK" là khai báo trong iOS SDK 27.3 cài trên máy. Đây là nguồn gốc nhưng không có đường dẫn web. Simulator không thay được thiết bị thật.

## 1. Tập tô chữ: PencilKit hay tự vẽ, cách chấm nét, Apple Pencil

### Takeaway
PencilKit đủ để lấy và vẽ nét, nhưng không có API nào chấm "tô đúng nét theo mẫu"; phần chấm phải tự viết dù chọn lớp vẽ nào. Với trẻ 3–6 tuổi tô bằng ngón tay, một lớp vẽ tự làm với điểm mốc theo thứ tự, hành lang dung sai và độ phủ là cách đơn giản và kiểm soát được nhất.

### Cited Findings
- Phiên bản tối thiểu: `PKCanvasView` iOS 13; `drawingPolicy` (cho phép ngón tay bằng `.anyInput`, mặc định `.default` chỉ nhận Pencil khi không hiện bảng công cụ) iOS 14; `isDrawingEnabled` iOS 18 — header SDK `PKCanvasView.h`.
- `PKStrokePath` là tập điểm truy cập ngẫu nhiên được, có `interpolatedPoint(at:)`, `interpolatedPoints(in:by:)` để lấy mẫu dọc nét; `PKStroke` có `renderBounds`, `maskedPathRanges` — khai báo Swift trong header SDK.
- iOS 27 thêm `PKStrokeRecognizer`, một actor nhận dạng chữ viết tay và tìm chữ trong `PKDrawing`, chạy trên thiết bị; tài liệu nói nhận dạng tốt nhất khi chữ có cỡ như viết trên giấy Letter/A4 tính theo point, và phải kiểm `supportedLanguages` — [PKStrokeRecognizer](https://developer.apple.com/documentation/pencilkit/pkstrokerecognizer).
- Trên macOS 27.2, `PKStrokeRecognizer.supportedLanguages` có 33 ngôn ngữ, trong đó có `vi-Latn-VN` — đo trên máy dựng. Trên thiết bị iOS 27 thật: chưa kiểm.
- iOS 27 cũng thêm `erasePath` cho `PKDrawing` — header SDK.
- `UICanvasFeedbackGenerator` (iOS 17.5) phát phản hồi cho sự kiện vẽ (`alignmentOccurred`, `pathCompleted`), tạo cảm giác xúc giác khi dùng Apple Pencil Pro với iPad tương thích — [UICanvasFeedbackGenerator](https://developer.apple.com/documentation/uikit/uicanvasfeedbackgenerator) và header SDK.
- Hover: `UIHoverGestureRecognizer.zOffset` iOS 16.1, góc phương vị iOS 16.4 — header SDK. HIG khuyên dùng hover để xem trước nét, không dùng hover để kích hoạt hành động — [HIG Apple Pencil](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble).
- Squeeze (Pencil Pro) qua `UIPencilInteraction`, iOS 17.5; HIG nói người dùng có thể đã gán squeeze cho phím tắt hệ thống và nên tránh dùng cho hành động phá huỷ — [UIPencilInteraction](https://developer.apple.com/documentation/uikit/uipencilinteraction), [HIG](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble).
- Barrel roll: `UITouch.rollAngle` iOS 17.5, bằng 0 trên bút không hỗ trợ — [rollAngle](https://developer.apple.com/documentation/uikit/uitouch/rollangle). HIG chỉ nên dùng nó để đổi kiểu nét — [HIG](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble).
- Phân biệt ngón tay và bút: `UITouch.TouchType` (iOS 9) — [TouchType](https://developer.apple.com/documentation/uikit/uitouch/touchtype). SwiftUI có `UIGestureRecognizerRepresentable` và `SpatialEventGesture` từ iOS 18 để lấy sự kiện chạm chi tiết hơn — header SDK.
- Kho [QuarkZebra/trace](https://github.com/QuarkZebra/trace) (trò tô hình và chữ cho trẻ 4 tuổi, có bản iPad native): tự vẽ, không dùng PencilKit; hành lang vẽ một lần thành ảnh, nét đang vẽ là `CAShapeLayer`, dùng `coalescedTouches`, `predictedTouches`, `preciseLocation(in:)`; kiểm chạm bằng lưới byte và đánh dấu điểm mốc — README.
- Cùng kho, cách chấm: đạt khi mỗi nét được phủ khoảng 90% và tổng phần vẽ ra ngoài hành lang dưới 7% chiều dài đường (có ngưỡng sàn); mực đổi đỏ khi ra ngoài; chấm khi phủ đủ hoặc 2,6 giây sau khi dừng; trượt thì nói đúng một lời nhắc rồi cho làm lại với hành lang rộng hơn — [README](https://github.com/QuarkZebra/trace).
- Cùng kho, dung sai tự điều chỉnh để trẻ thành công khoảng 85% (dựa trên Wilson và cộng sự 2019, [Nature Communications](https://www.nature.com/articles/s41467-019-12552-4)); mô phỏng cho 83–88%. Đây là mô phỏng của tác giả, không phải thử nghiệm trên trẻ.
- Kho này không có giấy phép (`license: null` trên GitHub), nên chỉ tham khảo ý tưởng, không chép mã — [repo](https://github.com/QuarkZebra/trace).
- [jamiely/tracer](https://github.com/jamiely/tracer): UIView theo dõi ngón tay tô hình, cập nhật lần cuối 2019, không thấy giấy phép.
- Ứng dụng thương mại nói trẻ học tốt nhất khi lặp mỗi bài ít nhất 3 lần (tuyên bố của nhà phát triển, không phải nghiên cứu) — [iTrace](https://apps.apple.com/us/app/itrace-handwriting-practice/id645416621).
- Có bài nghiên cứu thiết kế ứng dụng tập viết cho trẻ nhỏ, lấy ý kiến trẻ và giáo viên về thứ tự nét và phần thưởng (nghiên cứu thiết kế, không đo hiệu quả học) — [Frontiers in Psychology 2018](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.02277/pdf) (tôi mới đọc đoạn tóm tắt qua tìm kiếm).

### Inferences
- Nên dựng lớp tô riêng: đường mẫu là danh sách nét có thứ tự; mỗi nét được lấy mẫu thành điểm mốc cách đều; trẻ phải đi qua điểm mốc theo thứ tự (chặn "tô ngược" và "quét bừa"), trong hành lang rộng theo tuổi. Kết quả gồm độ phủ, tỷ lệ ra ngoài và hướng đi.
- Gợi ý dung sai khởi điểm (tôi tự đề xuất, phải thử với trẻ): 3 tuổi chỉ cần độ phủ khoảng 70–80% và bỏ qua hướng; 4 tuổi bắt đầu chú ý điểm xuất phát; 5–6 tuổi chấm thứ tự và hướng nét. Hành lang rộng cỡ ngón tay trẻ (vài chục point) rồi thu hẹp dần.
- Không nên bắt trẻ làm lại từ đầu khi lệch; chỉ tạm dừng tiến độ tại điểm mốc hiện tại và hiện mũi tên.
- Với trẻ tì cả bàn tay lên iPad: khi đang dùng Pencil thì bỏ qua chạm loại ngón tay; khi dùng ngón tay thì chỉ theo một ngón bắt đầu gần điểm mốc hiện tại và bỏ qua các chạm khác. Đây là cách chống chạm nhầm ở tầng ứng dụng, bổ sung cho cơ chế của hệ thống.
- PencilKit hợp cho màn "viết tự do" hơn là màn chấm nét. `PKStrokeRecognizer` chỉ nói chữ gì được nhận ra, không nói thứ tự hay hướng nét đúng.
- Squeeze, barrel roll và hover không cần cho trẻ 3–6 tuổi; hover chỉ nên làm sáng điểm bắt đầu.

### Gaps
- Không tìm được tài liệu Apple hiện hành mô tả cơ chế chống tì tay trong ứng dụng tự vẽ: chưa kiểm.
- `PKStrokeRecognizer` có nhận đúng một chữ cái đơn hoặc chữ có dấu do trẻ viết hay không: chưa kiểm.
- Không tìm thấy nghiên cứu nào định lượng dung sai theo tuổi cho tô chữ tiếng Việt.

## 2. Đường nét chữ: CoreText, phông chữ và dữ liệu thứ tự nét cho chữ Việt

### Takeaway
CoreText chỉ cho đường viền của hình chữ (từ iOS 3.2), không cho đường tâm hay thứ tự nét. Chưa tìm thấy bộ dữ liệu mở nào về thứ tự nét chữ Việt, nên phải tự soạn; Playwrite Việt Nam (OFL) là mẫu hình chữ viết tay đáng tham chiếu nhất.

### Cited Findings
- `CTFontCreatePathForGlyph` trả về `CGPath` của glyph — header SDK `CTFont.h`.
- Mẫu chữ viết trong trường tiểu học được ban hành theo Quyết định 31/2002/QĐ-BGD&ĐT ngày 14/6/2002 — [bài trên VJOL](https://vjol.info.vn/tctbgd/article/download/87729/74575) (nguồn thứ cấp; tôi chưa mở văn bản gốc và phụ lục).
- Độ cao chữ theo một trang tổng hợp: nhóm a, c, e... cao 1 đơn vị; t 1,5; d, đ, p, q 2; b, g, h, k, l, y 2,5 — [luatminhkhue.vn](https://luatminhkhue.vn/mau-chu-viet-chuan-cua-bo-giao-duc-va-dao-tao.aspx). Các nguồn quy đổi "đơn vị" và "ô li" không nhất quán, cần đối chiếu văn bản gốc.
- Playwrite Việt Nam là phông chữ viết trường học của TypeTogether, mô phỏng chữ viết tiểu học Việt Nam, giấy phép OFL 1.1; có bản "Guides" kèm dòng kẻ — [Fontsource](https://fontsource.org/fonts/playwrite-vn/about), [bản Guides](https://fontsource.org/fonts/playwrite-vn-guides/about).
- Trên kho Google Fonts, `ofl/playwritevn` có một tệp biến thiên theo độ đậm `PlaywriteVN[wght].ttf` và `OFL.txt` — [google/fonts](https://github.com/google/fonts/tree/main/ofl/playwritevn).
- README dự án Playwrite nói về các biến thể nối nét và trục tốc độ; không cung cấp dữ liệu thứ tự nét — [TypeTogether/Playwrite](https://github.com/TypeTogether/Playwrite).
- Andika là phông không chân dành cho người mới đọc, giấy phép OFL, có hỗ trợ kiểu dấu tiếng Việt; tôi không thấy bản đường tâm hay dữ liệu thứ tự nét — [silnrsi/font-andika](https://github.com/silnrsi/font-andika).
- Bộ chars74k bản JSON chứa quỹ đạo nét của a–z, A–Z, 0–9 do người viết mẫu, không phải thứ tự nét chuẩn sư phạm và không có chữ Việt — [chars74k-json-dump](https://github.com/aparrish/chars74k-json-dump).
- Chương trình mầm non chỉ cho trẻ làm quen chữ cái, gồm cách cầm bút và tô đồ; TP.HCM yêu cầu không dạy trước chương trình lớp 1 — [plo.vn](https://plo.vn/tphcm-cam-day-truoc-chuong-trinh-lop-1-cho-tre-mam-non-post786862.html), [VJOL](https://vjol.info.vn/tctbgd/article/download/97255/82194) (chưa đối chiếu thông tư chương trình mầm non).

### Inferences
- Nên soạn một tệp dữ liệu nét riêng (JSON): 29 chữ cái, mỗi chữ là danh sách nét theo thứ tự, mỗi nét là đường Bézier trong khung chuẩn hoá; dấu (mũ, trăng, móc, gạch ngang) và 5 dấu thanh là thành phần riêng có điểm neo. Chữ có dấu được ghép từ chữ gốc, dấu phụ, rồi dấu thanh, không soạn từng glyph tổ hợp. Một giáo viên lớp 1 cần duyệt thứ tự nét.
- Định dạng kiểu kho trace (mini-path `M L Q C E` trong khung 0–100, thứ tự danh sách là thứ tự dạy) đủ dùng và dễ soạn tay.
- Cần quyết định chữ in hay chữ viết thường: trẻ 3–4 tuổi nhận mặt chữ in (Andika hợp), trẻ 5–6 tuổi tô nét cơ bản và chữ viết thường (Playwrite VN hợp). Nên để phụ huynh chọn.
- Có thể dựng đường viền mờ bằng CoreText từ phông, rồi đặt đường tâm tự soạn lên trên; cách này buộc phải canh khớp hai nguồn. Đơn giản hơn là vẽ luôn hình chữ bằng cách tô dày đường tâm, khi đó mẫu và chấm luôn khớp.

### Gaps
- Phụ lục mẫu chữ (thứ tự nét chính thức) của Quyết định 31/2002: chưa mở.
- Giấy phép của các phông "HP001" và phông tập viết thương mại khác: chưa kiểm.
- Hershey và KanjiVG có phủ chữ Latin có dấu tiếng Việt không: chưa kiểm.

## 3. Phát âm thanh độ trễ thấp, AVAudioSession, đồng bộ tô sáng từ

### Takeaway
Khoảng hở khi nối clip hiện đến từ khoảng lặng trong tệp (khoảng 280 ms mỗi mối nối) hơn là từ API, nên phải cắt khoảng lặng; dùng AVAudioEngine + AVAudioPlayerNode với bộ đệm PCM nạp trước để nối liền mạch. Chưa có dữ liệu thời gian theo từng từ, nên tô sáng từ cần một bước căn thời gian lúc dựng.

### Cited Findings
- Phiên bản tối thiểu: `AVAudioPlayer` iOS 2.2; `AVQueuePlayer` iOS 4.1; `AVAudioEngine`/`AVAudioPlayerNode` iOS 8; callback `.dataPlayedBack` iOS 11 — header SDK.
- `AVAudioPlayerNode` lên lịch bộ đệm hoặc đoạn tệp để phát tại thời điểm xác định hoặc nối ngay sau đoạn trước; bộ đệm được giả định cùng tần số lấy mẫu với đầu ra của node; `stop()` huỷ mọi lịch — [AVAudioPlayerNode](https://developer.apple.com/documentation/avfaudio/avaudioplayernode).
- Không có tài liệu chính thức so sánh độ trễ các API này. Trên diễn đàn có báo cáo `play()` của player node tốn thời gian và phụ thuộc kích thước bộ đệm ([thread 123485](https://developer.apple.com/forums/thread/123485)), và `AVAudioPlayer` khởi tạo chậm lần đầu, nhất là qua Bluetooth ([thread 763750](https://developer.apple.com/forums/thread/763750)).
- `setPreferredIOBufferDuration` chỉ là yêu cầu, phải đọc lại `ioBufferDuration`; tối thiểu khoảng 5 ms — [tài liệu](https://developer.apple.com/documentation/avfaudio/avaudiosession/setpreferrediobufferduration(_:)). Có `outputLatency` (iOS 6) — header SDK.
- `.playback`: vẫn phát khi gạt im lặng và khi khoá màn hình; mặc định ngắt tiếng ứng dụng khác — [playback](https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback). `.ambient`: bị nút im lặng và khoá màn hình tắt tiếng, trộn với âm thanh khác, dành cho ứng dụng vẫn dùng được khi tắt tiếng — [ambient](https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/ambient).
- Gián đoạn: từ iOS 27 có bộ thông báo vòng đời mới (`didBecomeActive`, `didBecomeInactive`, `resumptionRecommendation`) và Apple khuyên mã mới dùng chúng; iOS 26 trở xuống dùng thông báo gián đoạn cũ — [Handling audio interruptions](https://developer.apple.com/documentation/avfaudio/handling-audio-interruptions).
- Tai nghe: khi rút tai nghe, ứng dụng nên tạm dừng; `AVPlayer` tự làm, còn cách khác phải theo dõi `routeChangeNotification` với lý do `oldDeviceUnavailable` — [Responding to audio route changes](https://developer.apple.com/documentation/avfaudio/responding-to-audio-route-changes).
- `addBoundaryTimeObserver` của `AVPlayer` không bảo đảm gọi đủ mọi mốc; Apple khuyên khối xử lý luôn tính lại theo `currentTime()` — [tài liệu](https://developer.apple.com/documentation/avfoundation/avplayer/addboundarytimeobserver(fortimes:queue:using:)).
- `SpeechAnalyzer` (iOS 26) phân tích được tệp âm thanh và kết quả có thuộc tính `audioTimeRange` — [SpeechAnalyzer](https://developer.apple.com/documentation/speech/speechanalyzer) và header SDK.
- Đo trên máy dựng, bộ tệp hiện có: 878 MP3, khoảng 143 MB; 4 tệp mẫu đều là mono 24 kHz, 96 kbps. Manifest ghi tổng thời lượng khoảng 12 263 giây cho hai giọng (439 clip mỗi giọng).
- Đo trên 147 tệp (mỗi tệp thứ sáu), ngưỡng -45 dB: khoảng lặng đầu trung vị 114 ms (tối đa 134), cuối trung vị 169 ms (tối đa 198); thời lượng trung vị 1,74 giây, dài nhất 179 giây.
- Đo trên Mac: giải mã 346 clip chữ cái và vần bằng `AVAudioFile` sang PCM float tốn khoảng 1 ms mỗi clip, tổng 419 giây thành khoảng 40 MB. Trên iPhone cũ: chưa kiểm.
- Manifest chỉ có mốc thời gian theo đoạn (tiêu đề, khung tranh, bài học) cho 49 mục `stories` và `ethics` mỗi giọng; không thấy mốc theo từng từ (đo trên máy dựng).

### Inferences
- Kiến trúc đề xuất: một actor âm thanh giữ một engine chạy sẵn, một player node cho lời (thêm một node cho hiệu ứng); khi vào bài thì giải mã trước mọi clip của bài thành bộ đệm, cắt khoảng lặng theo ngưỡng (chừa vài ms và fade ngắn), rồi chèn khoảng nghỉ sư phạm chủ đích (ví dụ 150–300 ms giữa "bờ", "a", "ba").
- Không nạp hết vào bộ nhớ: 12 263 giây ở 24 kHz mono float32 là khoảng 1,2 GB. Truyện dài phát trực tiếp từ tệp bằng `scheduleFile` hoặc `AVAudioPlayer`.
- Giữ nguyên MP3 là được vì đã giải mã sang PCM; chuyển MP3 sang AAC chỉ thêm một lần nén mất dữ liệu. Nếu xuất lại được từ nguồn thu, AAC trong m4a hoặc PCM/CAF đều được. `AVQueuePlayer` không cần cho clip ngắn.
- Phiên âm thanh: dùng `.playback` làm mặc định, vì bài "nghe và chọn" hỏng hoàn toàn nếu nút im lặng đang bật; thêm công tắc "theo nút im lặng" (`.ambient`) trong góc phụ huynh. Đây là lựa chọn sản phẩm, Apple cho phép cả hai.
- Clip đánh vần đã thu sẵn (nhóm "Đánh vần bài học") nên được ưu tiên; chỉ ghép nối khi trẻ tự ghép âm tuỳ ý.
- Tô sáng từ: tạo mốc từng từ một lần lúc dựng (căn chỉnh cưỡng bức, hoặc chạy `DictationTranscriber` vi_VN trên Mac để lấy `audioTimeRange` rồi khớp với văn bản đã biết và sửa tay), lưu thành JSON. Lúc chạy, `TimelineView` hoặc `CADisplayLink` đọc vị trí phát hiện tại và trừ `outputLatency` (đáng kể với AirPods).

### Gaps
- Độ trễ thực đo trên thiết bị cho ba API: chưa kiểm.
- Độ chính xác mốc thời gian của `DictationTranscriber` tiếng Việt: chưa kiểm.
- Chưa đo độ lệch âm lượng giữa các clip và giữa hai giọng.

## 4. Giọng nói tổng hợp AVSpeechSynthesizer tiếng Việt

### Takeaway
Có giọng tiếng Việt "Linh", mặc định là bản nén nhỏ; đủ làm dự phòng câu thường, không đủ tin cậy để dạy âm và đánh vần.

### Cited Findings
- `AVSpeechSynthesizer` và callback `willSpeakRangeOfSpeechString` có từ iOS 7; chất lượng giọng gồm default, enhanced và premium (premium từ iOS 16) — header SDK `AVSpeechSynthesis.h`.
- Simulator iOS 26.5 (iPhone và iPad) chỉ có một giọng vi-VN: `com.apple.voice.super-compact.vi-VN.Linh`, chất lượng default; macOS 27.2 có `com.apple.voice.compact.vi-VN.Linh` — đo trên máy dựng.
- Danh sách ngôn ngữ giọng nói chính thức gắn với VoiceOver — [AVSpeechSynthesisVoice](https://developer.apple.com/documentation/avfaudio/avspeechsynthesisvoice).

### Inferences
- Giọng có sẵn trong máy phát được khi không có mạng. Không nên trông vào bản enhanced vì người dùng phải tự tải (chưa kiểm trên iOS 27 Linh có bản enhanced hay không).
- Âm vị đơn như "bờ", "ngờ", vần khó có nguy cơ bị đọc thành tên chữ hoặc đọc sai, nên CI phải bắt lỗi thiếu clip để dự phòng gần như không bao giờ chạy. Khi thiếu clip âm hoặc vần, tốt hơn là bỏ qua bài đó.
- `willSpeakRangeOfSpeechString` cho tô sáng từ miễn phí với giọng tổng hợp, nhưng chất lượng giọng kém hơn bản thu.

### Gaps
- Danh sách giọng trên thiết bị iOS 27 thật và chất lượng nghe của Linh khi đọc âm, vần: chưa kiểm.

## 5. Nhận dạng giọng nói tiếng Việt, giọng trẻ em và quy định Kids

### Takeaway
`SpeechTranscriber` không hỗ trợ tiếng Việt; `DictationTranscriber` có vi_VN; `SFSpeechRecognizer` có vi-VN nhưng báo không nhận dạng trên thiết bị ở môi trường đã đo. Không có bằng chứng nào về độ chính xác với trẻ Việt 3–6 tuổi, nên không nên dùng để chấm đúng sai.

### Cited Findings
- `SpeechAnalyzer`, `SpeechTranscriber`, `DictationTranscriber` có từ iOS 26 — [SpeechTranscriber](https://developer.apple.com/documentation/speech/speechtranscriber), [DictationTranscriber](https://developer.apple.com/documentation/speech/dictationtranscriber).
- `SpeechTranscriber.supportedLocales` trên macOS 27.2 có 45 locale, không có vi_VN; trên simulator iOS 26.5 trả về rỗng — đo trên máy dựng. Apple bảo phải kiểm `isAvailable`/`supportedLocales` và chuyển sang `DictationTranscriber` khi không có — [tài liệu](https://developer.apple.com/documentation/speech/speechtranscriber).
- `DictationTranscriber.supportedLocales` có 54 locale, gồm vi_VN, trên cả macOS 27.2 và simulator iOS 26.5; trạng thái tài nguyên vi_VN trên Mac là "supported" (chưa cài, phải tải) — đo trên máy dựng.
- `DictationTranscriber` dùng cùng mô hình với đọc chính tả hệ thống và `SFSpeechRecognizer` chạy trên thiết bị, và không hỗ trợ ngôn ngữ mà `SFSpeechRecognizer` chỉ nhận dạng qua mạng — [tài liệu](https://developer.apple.com/documentation/speech/dictationtranscriber).
- `SFSpeechRecognizer.supportedLocales()` có vi-VN, nhưng `supportsOnDeviceRecognition` bằng `false` trên macOS 27.2 và simulator iOS 26.5, kèm log "No Assistant asset for language vi-VN" — đo trên máy dựng. Khi giá trị này là `false`, cần mạng; `requiresOnDeviceRecognition` chỉ có tác dụng khi nó là `true` — header SDK (iOS 13).
- Hai quan sát trên chưa khớp nhau hoàn toàn: `DictationTranscriber` liệt kê vi_VN trong khi `SFSpeechRecognizer` báo không có chế độ trên thiết bị. Có thể do chưa cài tài nguyên; phải thử trên iPhone thật ở chế độ máy bay.
- Trên bộ OGI Kids, lỗi nhận dạng cao nhất ở trẻ mẫu giáo lớn (kindergarten, khoảng 5–6 tuổi) và giảm dần theo tuổi; hệ huấn luyện trên người lớn có tỷ lệ lỗi từ (WER) trên trẻ em tệ hơn người lớn 8 đến gần 20 lần (tiếng Anh) — [Shivakumar & Narayanan, arXiv 2102.09918](https://arxiv.org/pdf/2102.09918).
- Với Whisper large trên lớp mầm non (tiếng Anh), WER là 0,238 với trẻ so với 0,119 với giáo viên (12 trẻ) — [arXiv 2505.09972](https://arxiv.org/abs/2505.09972).
- Nhóm Kids (1.3): không được gửi thông tin định danh cá nhân hay thông tin thiết bị cho bên thứ ba, không nên có phân tích và quảng cáo bên thứ ba; liên kết ra ngoài và mua hàng phải nằm sau cổng phụ huynh — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).
- 5.1.4: ứng dụng nhóm Kids hoặc ứng dụng thu thập, truyền dữ liệu của trẻ phải có chính sách quyền riêng tư và tuân luật bảo vệ trẻ em (COPPA, GDPR...); cổng phụ huynh không thay cho sự đồng ý của cha mẹ — [cùng trang](https://developer.apple.com/app-store/review/guidelines/).
- 2.5.14: ghi âm phải có đồng ý rõ ràng và chỉ báo nhìn thấy hoặc nghe được — [cùng trang](https://developer.apple.com/app-store/review/guidelines/).
- COPPA sửa đổi công bố 22/4/2025, hiệu lực 23/6/2025, hạn tuân thủ chung 22/4/2026 — [Federal Register](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule). FTC coi tệp giọng nói là đã "thu thập" ngay khi nhận; có ngoại lệ hẹp khi chỉ dùng để đáp yêu cầu rồi xoá ngay — [FTC 2017](https://www.ftc.gov/news-events/news/press-releases/2017/10/ftc-provides-additional-guidance-coppa-voice-recordings) (đọc qua tóm tắt tìm kiếm, không tải được toàn văn quy tắc).
- `.playAndRecord` cần quyền ghi âm, phát qua cả khi bật im lặng — [tài liệu](https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playandrecord). Mặc định rung bị tắt khi đang thu; bật lại bằng `allowHapticsAndSystemSoundsDuringRecording` (iOS 13) — header SDK.

### Inferences
- Không dùng nhận dạng giọng nói trong bản đầu. Âm tiết rời, thanh điệu và giọng trẻ là trường hợp khó nhất; chấm sai sẽ làm trẻ nản. `SFSpeechRecognizer` đường mạng vi phạm yêu cầu "không gửi dữ liệu ra ngoài".
- Thay thế: "bé đọc, bé nghe lại" (thu tạm trong bộ nhớ, phát lại cạnh giọng cô, không chấm, không lưu, xoá ngay), bật bởi phụ huynh. Bản đầu có thể không xin micro luôn để hồ sơ quyền riêng tư đơn giản nhất.
- Nếu sau này thử nghiệm: chỉ dùng `DictationTranscriber` sau khi xác nhận chạy trên thiết bị, chỉ để khích lệ, không bao giờ nói "sai".

### Gaps
- Không tìm thấy nghiên cứu nào đo ASR trên giọng trẻ Việt 3–6 tuổi.
- Bảng "Feature Availability" chính thức của Apple cho đọc chính tả tiếng Việt trên thiết bị: chưa mở được.
- Nghị định và luật bảo vệ dữ liệu cá nhân của Việt Nam áp dụng cho giọng trẻ em: chưa kiểm.
- Voiceprint trong COPPA sửa đổi và cách tính xử lý hoàn toàn trên thiết bị: chưa kiểm ở văn bản gốc.

## 6. Rung (haptics)

### Takeaway
iPad không có rung trong máy; chỉ có phản hồi qua Apple Pencil Pro hoặc một số trackpad. Trên iPhone, dùng `sensoryFeedback` cho sự kiện đơn giản và CoreHaptics khi cần mẫu khớp với âm thanh.

### Cited Findings
- Apple ghi rõ một số thiết bị không hỗ trợ rung, gồm iPad, iPod touch và Vision Pro; kiểm `CHHapticEngine.capabilitiesForHardware().supportsHaptics` và thay bằng âm thanh hoặc hình ảnh — [Preparing your app to play haptics](https://developer.apple.com/documentation/corehaptics/preparing-your-app-to-play-haptics).
- Apple Pencil và Scribble cùng một số trackpad có thể rung khi nối với một số iPad — [HIG Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics).
- Phiên bản: `UIFeedbackGenerator` iOS 10 ([tài liệu](https://developer.apple.com/documentation/uikit/uifeedbackgenerator)); `CHHapticEngine` iOS 13 (header SDK); `sensoryFeedback` iOS 17 ([tài liệu](https://developer.apple.com/documentation/swiftui/view/sensoryfeedback(_:trigger:))); `UICanvasFeedbackGenerator` iOS 17.5.
- HIG: rung phải có quan hệ nhân quả rõ và nhất quán, hoà hợp với hình và tiếng, không lạm dụng, ưu tiên rung ngắn cho sự kiện rời, và cho phép tắt; trên Pencil Pro, rung liên tục không giúp việc viết — [HIG](https://developer.apple.com/design/human-interface-guidelines/playing-haptics).
- CoreHaptics có sự kiện thoáng qua (transient) và liên tục, chỉnh được cường độ và độ sắc, kèm được âm thanh trong mẫu — [HIG](https://developer.apple.com/design/human-interface-guidelines/playing-haptics); mẫu dự án Apple: [Delivering rich app experiences with haptics](https://developer.apple.com/documentation/corehaptics/delivering-rich-app-experiences-with-haptics).
- Cần đặt trình xử lý reset và stopped; engine có thể dừng do nguyên nhân bên ngoài — [Preparing your app](https://developer.apple.com/documentation/corehaptics/preparing-your-app-to-play-haptics). Có `playsHapticsOnly` và `isAutoShutdownEnabled` — header SDK.

### Inferences
- Bảng rung tối giản: chạm chọn thẻ (selection, rất nhẹ); đi qua điểm mốc khi tô (transient cường độ thấp, không dày hơn vài lần mỗi giây); hoàn thành chữ (mẫu 2–3 nhịp kèm tiếng khen). Sai thì không rung "lỗi" mạnh, chỉ có lời nhắc nhẹ.
- Không dùng rung làm tín hiệu "ra ngoài đường" duy nhất vì iPad không cảm được; luôn kèm đổi màu và âm.
- Đồng bộ: lấy âm thanh làm chuẩn, lên lịch rung cùng thời điểm với bộ đệm âm; đặt `playsHapticsOnly = true` nếu tiếng phát qua AVAudioEngine riêng. Độ lệch thực phải thử trên máy.
- Một lớp `FeedbackPort` che khác biệt iPhone, iPad, Pencil Pro giúp kiểm thử được; AHAP chỉ đáng dùng cho vài mẫu ăn mừng.

### Gaps
- Nghiên cứu về cường độ rung phù hợp cho trẻ 3–6 tuổi: không tìm kiếm riêng, chưa kiểm.
- Cách căn đồng hồ giữa CoreHaptics và AVAudioEngine với sai số cụ thể: chưa kiểm.

## 7. Trợ năng cho trẻ và kiểm tự động

### Takeaway
Gắn ngôn ngữ vi-VN cho nhãn, cho vùng tô là vùng chạm trực tiếp, tôn trọng Giảm chuyển động, giới hạn Dynamic Type có chủ đích trong màn trẻ, hướng dẫn phụ huynh dùng Guided Access, và chạy `performAccessibilityAudit` trong CI.

### Cited Findings
- `accessibilityLanguage` (UIKit) và thuộc tính chuỗi `UIAccessibilitySpeechAttributeLanguage` (iOS 7); `accessibilityLanguageBlock` iOS 17 — header SDK.
- `accessibilityDirectTouch(_:options:)` (SwiftUI, iOS 17) và trait `allowsDirectInteraction` (UIKit, iOS 5) cho vùng nhận chạm trực tiếp khi VoiceOver bật — header SDK.
- `performAccessibilityAudit(for:_:)` của `XCUIApplication`, iOS 17 — [tài liệu](https://developer.apple.com/documentation/xcuiautomation/xcuiapplication/performaccessibilityaudit(for:_:)). Các loại kiểm gồm contrast, elementDetection, hitRegion, sufficientElementDescription, dynamicType, textClipped, trait — header SDK `XCUIAccessibilityAuditTypes.h` và [XCUIAccessibilityAuditType](https://developer.apple.com/documentation/xcuiautomation/xcuiaccessibilityaudittype).
- Guided Access: phụ huynh bật trong Cài đặt, nhấn ba lần nút nguồn để khoá trong một ứng dụng; khoá được nút, vùng màn hình, cảm ứng, đặt giờ; từ iOS 26.1 khoá nút âm lượng cũng chặn đổi âm lượng từ tai nghe Bluetooth — [Apple Support](https://support.apple.com/en-us/111795).
- Ứng dụng tự khoá chế độ một ứng dụng (`requestGuidedAccessSession`) chỉ được trên thiết bị do MDM giám sát và cho phép — [tài liệu](https://developer.apple.com/documentation/uikit/uiaccessibility/requestguidedaccesssession(enabled:completionhandler:)). Có `UIAccessibilityIsGuidedAccessEnabled` (iOS 6) để đọc trạng thái — header SDK.
- `accessibilityIgnoresInvertColors` (iOS 14) để tranh không bị Smart Invert đảo màu — [tài liệu](https://developer.apple.com/documentation/swiftui/view/accessibilityignoresinvertcolors(_:)).
- Trang giới thiệu trợ năng của Apple (2026) được tìm kiếm cho biết Spoken Content thêm hỗ trợ tiếng Việt — [Apple Newsroom VN](https://www.apple.com/vn/newsroom/2026/05/apple-unveils-new-accessibility-features-and-updates-with-apple-intelligence/) (chưa tự mở trang để kiểm).

### Inferences
- Với VoiceOver: mỗi thẻ chữ có nhãn tiếng Việt và hành động phát clip thu sẵn; tránh để VoiceOver đọc chồng lên clip. Màn tô cần hành động thay thế "tô mẫu cho con xem" cho người không tô được.
- Switch Control dùng cây trợ năng, nên mọi thứ kéo thả phải có cách chọn bằng chạm (chọn âm đầu rồi chọn vần), và nút phải là phần tử trợ năng thật.
- Giảm chuyển động (`accessibilityReduceMotion`): thay chuyển cảnh 3D, confetti, chữ bay bằng mờ dần; giữ lại chấm dẫn đường khi tô vì đó là nội dung dạy, nhưng cho đi chậm và không nảy.
- Dynamic Type: chữ dạy học đã rất lớn nên đặt cỡ theo khung màn hình; chữ hướng dẫn và khu phụ huynh thì theo Dynamic Type đầy đủ. Giới hạn bằng `dynamicTypeSize(...)` phải đi kèm kiểm tra bố cục ở cỡ lớn nhất được phép.
- Chạy audit trên từng màn ở iPhone và iPad, dọc và ngang; lọc ngoại lệ có chủ đích trong closure thay vì tắt cả loại kiểm. Audit không thay được việc nghe VoiceOver đọc tiếng Việt trên máy thật.

### Gaps
- Không mở phiên WWDC 2023–2026 nào; các kết luận ở trên dựa vào tài liệu, header SDK và đo cục bộ.
- Hành vi VoiceOver khi đọc âm và vần rời tiếng Việt: chưa kiểm.
- Assistive Access trên iOS 26/27 cho ứng dụng trẻ em: chưa kiểm.
