# Ứng dụng native và mã nguồn mở tương tự cho một ứng dụng SwiftUI dạy đánh vần tiếng Việt (trẻ 3–6 tuổi)

Ngày tra cứu: 22/12/2026. Số sao, giấy phép và ngày đẩy mã lấy từ GitHub API trong ngày này. Các trang web được đọc qua công cụ tóm tắt tự động, nên các đoạn bên dưới là diễn đạt lại, không phải trích nguyên văn. Những chỗ chỉ dựa trên đoạn trích của kết quả tìm kiếm (chưa mở trang gốc) được ghi là "qua kết quả tìm kiếm".

## 1. Ứng dụng native cho trẻ nhỏ được giải hoặc được đánh giá cao làm gì khác biệt?

### Takeaway
Điểm chung được Apple khen là trẻ không cần đọc, điều khiển rất đơn giản, không đồng hồ đếm giờ, không danh sách nhiệm vụ, âm thanh thật, êm và nghe lặp lại không mệt. Trong các bài đã đọc, hầu như không nguồn nào khen phản hồi rung hay Apple Pencil ở một ứng dụng cho trẻ mẫu giáo.

### Cited Findings
**Sago Mini Jinja's Garden (2026)**
- Ứng dụng đoạt Apple Design Award 2026 hạng mục Interaction và vào chung kết hạng mục Inclusivity. Đối tượng là trẻ 3–6 tuổi, chạy trên iOS, iPadOS, macOS, tvOS qua Apple Arcade. Apple khen việc không cần đọc và điều khiển bằng cách vuốt để di chuyển, trẻ gieo hạt, thu hoạch, nấu ăn mà hầu như không cần hướng dẫn. — [Apple Developer, Design Awards, 2026](https://developer.apple.com/design/awards/)
- Ở hạng mục Inclusivity, Apple nhấn mạnh những thứ ứng dụng cố ý không có (không đồng hồ, không danh sách việc) và cho rằng tính hoà nhập được lồng vào tự nhiên đến mức người chơi có thể không nhận ra. — [Apple Developer, Design Awards, 2026](https://developer.apple.com/design/awards/)

**Katha Room (2026, chung kết Social Impact)**
- Ứng dụng kể chuyện trước giờ ngủ của Ấn Độ được khen vì đại diện văn hoá: truyện dân gian Ấn Độ, giao diện vẽ theo nghệ thuật Gond, và thiết kế âm thanh để trẻ tự hình dung nhân vật. — [Apple Developer, Design Awards, 2026](https://developer.apple.com/design/awards/)

**Pok Pok Playroom**
- Đoạt Apple Design Award 2021 hạng mục Delight and Fun (qua kết quả tìm kiếm). — [Apple Newsroom, 2021](https://www.apple.com/newsroom/2021/06/apple-announces-winners-of-the-2021-apple-design-awards/)
- Nhà thiết kế âm thanh tự thu mọi âm thanh từ vật thật (khối gỗ, nồi niêu, đồ mua ở cửa hàng đồ cũ), giọng nhân vật không thành lời. Mục tiêu là âm êm, nghe nhiều lần không mệt, có thể để mở ở nhà hàng, không nhạc quảng cáo leng keng. — [Apple Developer, Behind the Design, 01/07/2021](https://developer.apple.com/news/?id=5bcex7xf)
- Âm thanh có quy tắc nhất quán: ví dụ trong phần khối nhạc, màu xanh dương luôn là nốt Đô và hình tròn là một sóng sin. — [Apple Developer, 2021](https://developer.apple.com/news/?id=5bcex7xf)
- Tương tác giống đồ chơi thật (gạt công tắc, quay bánh răng, thả khối, rung chuông). Toàn bộ hình vẽ và hoạt hình làm tay, bảng màu bị giới hạn ở đỏ, vàng, xanh, hoạt hình được phép hơi "run". Ứng dụng được tinh chỉnh bằng việc cho chính con của nhà sáng lập chơi thử. — [Apple Developer, 2021](https://developer.apple.com/news/?id=5bcex7xf)
- Trang App Store mô tả: không điểm, không cấp độ, không thắng thua, không cần đọc chữ, chạy không cần Wi-Fi, không quảng cáo, từng được App Store Award 2023; mô hình thuê bao, tuổi 2–8. Trang không nhắc phản hồi rung và nhà phát triển chưa khai tính năng trợ năng. — [App Store, Pok Pok, xem 2026](https://apps.apple.com/app/id1550204730)
- Một nghiên cứu tình huống của Sketch cho biết cảm hứng đến từ sự khó chịu với ứng dụng trẻ em quá kích thích và trò chơi hoá, và đội làm bản mẫu sớm để trẻ chơi thử (qua kết quả tìm kiếm, không rõ năm). — [Sketch blog](https://www.sketch.com/blog/pok-pok/)

**CapWords (2025, đoạt Delight and Fun)**
- Mỗi lần chuyển thẻ có kèm âm thanh đời thực giúp từ dễ nhớ. — [Apple Developer, Design Awards 2025](https://developer.apple.com/design/awards/2025/)
- Người làm ứng dụng dùng hoạt ảnh nhỏ che thời gian xử lý, muốn giọng đọc ấm như người thật thay vì giọng máy lạnh, và gắn trải nghiệm với âm thanh, chạm, hình ảnh. Bài này không nhắc phản hồi rung. — [Apple Developer, Behind the appealing design of CapWords, 04/12/2025](https://developer.apple.com/articles/capwords)

**Rebel Girls (2022, đoạt Social Impact)**
- Thiết kế lấy âm thanh làm trung tâm, giao diện cố ý không loè loẹt, nút và biểu tượng vẽ tay, có chi tiết ẩn để khám phá, thử với 80 gia đình khi làm bản mẫu. Đối tượng chính là trẻ 6–12 tuổi, không phải mẫu giáo. — [Apple Developer, 19/09/2022](https://developer.apple.com/news/?id=56pb0goq)

**Crayola Adventures (2024, đoạt Inclusivity)**
- Được khen vì tuỳ chỉnh nhân vật đa dạng và đọc lời đầy đủ cho trẻ chưa biết đọc. — [Apple Developer, Design Awards 2024](https://developer.apple.com/design/awards/2024/)

**Năm 2022 và 2023**
- Danh sách 2022 có Rebel Girls là ứng dụng duy nhất hướng tới trẻ em. — [Apple Developer, 2022](https://developer.apple.com/news/?id=b4kk777r)
- Bài tổng hợp 2023 không có ứng dụng nào cho trẻ nhỏ (Duolingo đoạt Delight and Fun nhưng là ứng dụng chung). — [Apple Developer, 2023](https://developer.apple.com/news/?id=cicpaiqw)

**Ứng dụng được đánh giá cao khác (thông tin từ trang cửa hàng hoặc báo, không phải ADA)**
- Duolingo ABC (tên trên cửa hàng: Learn to Read - Duolingo ABC): có tập tô chữ và hoạt động đa giác quan, dùng được ngoại tuyến, không quảng cáo, không mua trong ứng dụng. — [App Store, xem 2026](https://apps.apple.com/us/app/id1440502568)
- Đội Duolingo cho biết ABC dựa nhiều vào giọng kể và hoạt hình, và việc phát âm thanh tuần tự là một vấn đề kỹ thuật phải xử lý (bài về bản Android, năm chưa kiểm; qua kết quả tìm kiếm). — [Duolingo blog](https://blog.duolingo.com/a-good-read-building-duolingo-abc-for-android/)
- Khan Academy Kids: không quảng cáo, không thuê bao, tải sách và trò chơi để dùng không cần Wi-Fi, bản 7.1 thêm hoạt động vẽ và tô chữ thân thiện với bút cảm ứng, tuổi 2–8. Nhãn riêng tư khai có thu dữ liệu không gắn danh tính (liên hệ, mã định danh, dữ liệu sử dụng, chẩn đoán). — [App Store, Khan Academy Kids, xem 2026](https://apps.apple.com/us/app/khan-academy-kids/id1378467217)
- Endless Alphabet: giám đốc Originator cho rằng phản hồi tức thì khi trẻ chạm chữ là mấu chốt (bài năm 2014, cũ). — [Kidscreen, 22/05/2014](https://kidscreen.com/2014/05/22/endless-alphabet-creator-spells-out-success-tactics/) (qua kết quả tìm kiếm)
- LEGO DUPLO World: Kidscreen Award 2021 cho ứng dụng học mẫu giáo có thương hiệu và một số giải 2020–2021 (qua kết quả tìm kiếm). — [App Store](https://apps.apple.com/app/lego-duplo-world/id1458749093), [Brick Fanatics](https://www.brickfanatics.com/the-lego-duplo-world-app-wins-big-at-kidscreen-awards?market=us)
- Toca Boca: thiết kế mở, không điểm, không cấp độ, không thắng thua (nguồn là trang bên thứ ba, độ tin thấp). — [Kids Sapiens, 2026](https://www.kidssapiens.com/en/blog/toca-boca-world-alternatives-for-kids.html) (qua kết quả tìm kiếm)

**Ràng buộc của Apple cho ứng dụng trẻ em**
- Quy tắc 1.3: hạng mục Kids không được có liên kết ra ngoài, mua hàng hay thứ gây xao nhãng trừ khi nằm sau cổng phụ huynh; không nên có phân tích hay quảng cáo bên thứ ba (chỉ có ngoại lệ hẹp); không gửi thông tin cá nhân hoặc thông tin thiết bị cho bên thứ ba. — [App Review Guidelines, xem 2026](https://developer.apple.com/app-store/review/guidelines/)
- Quy tắc 5.1.4 và 2.3.8: ứng dụng Kids phải có chính sách riêng tư; các cụm "For Kids", "For Children" chỉ dành cho ứng dụng trong hạng mục Kids. — [App Review Guidelines, xem 2026](https://developer.apple.com/app-store/review/guidelines/)

### Inferences
- Với một ứng dụng đánh vần, mỗi âm, vần và thanh nên có âm thanh do người thật thu và phản hồi ngay khi chạm; đây là phép ngoại suy từ cách Pok Pok, CapWords và Endless được khen.
- "Không thắng thua" hợp với phần khám phá, còn phần đánh vần có đúng sai thì nên dùng phản hồi nhẹ, không phạt và không tính giờ.
- Nên gán mỗi thanh điệu một quy tắc cảm giác cố định (một màu, một hình, một cao độ), tương tự quy tắc màu–nốt của Pok Pok.
- Đại diện văn hoá Việt (mỹ thuật dân gian, truyện dân gian) là hướng tạo khác biệt có tiền lệ được Apple ghi nhận (Katha Room).

### Gaps
- Không tìm được bài chính thức nào khen phản hồi rung hoặc Apple Pencil trong ứng dụng dạy chữ cho trẻ 3–6 tuổi.
- Không thu được dữ liệu giải thưởng của Lingokids; không xác nhận được Toca Boca hay Endless từng đoạt Apple Design Award.
- Chưa đọc blog kỹ thuật riêng của Pok Pok hay Khan Academy; không tìm thấy bài của Duolingo về tập tô hay rung trong ABC.

## 2. Tiêu chí chấm của Apple Design Awards, Webby, Awwwards, FWA

### Takeaway
Với ứng dụng native, hai hệ tiêu chí áp dụng rõ ràng là Apple Design Awards và Webby (hạng mục Apps, Software & Immersive). Awwwards công bố thang điểm cho website; chưa thấy bằng chứng Awwwards hay FWA có quy trình chấm ứng dụng native.

### Cited Findings
- Sáu hạng mục ADA (mỗi hạng mục một ứng dụng và một trò chơi thắng giải, năm 2026): Delight and Fun là trải nghiệm đáng nhớ, hấp dẫn, được công nghệ Apple nâng lên; Inclusivity là trải nghiệm tốt cho mọi người, phản ánh đa dạng xuất thân, khả năng, ngôn ngữ; Innovation là dùng công nghệ Apple theo cách mới, nổi bật trong thể loại; Interaction là giao diện trực quan, điều khiển nhẹ nhàng, may đo cho nền tảng; Social Impact là cải thiện cuộc sống có ý nghĩa; Visuals and Graphics là hình ảnh ấn tượng, hoạt hình chất lượng cao, chủ đề nhất quán. — [Apple Developer, Design Awards, 2026](https://developer.apple.com/design/awards/)
- Các yếu tố trợ năng được nêu khi trao Inclusivity 2026: Dynamic Type, tăng tương phản, phân biệt không dựa vào màu, điều khiển tuỳ chỉnh, chỉnh được chuyển động và phản hồi giác quan. — [Apple Newsroom, 06/2026](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)
- Webby mùa 2026/2027, nhóm Apps, Software & Immersive chấm: Content, Structure and Navigation, Visual Design, Functionality, Interactivity, Immersion, Execution, Innovation, Brand Integration (chỉ hạng mục có thương hiệu) và Overall Experience. — [Webby Awards, Judging Criteria](https://www.webbyawards.com/judging-criteria/)
- Ứng dụng được Webby chấm trên đúng hệ điều hành của thiết bị mà nó chạy; vòng đầu do Associate Members, vòng sau do thành viên chuyên môn (qua kết quả tìm kiếm). — [Webby Judging Process](https://www.webbyawards.com/judging-process/)
- Ví dụ ứng dụng trẻ em thắng Webby: PBS KIDS Games (Apps & Software, Kids & Family, giải 2024) và PBS KIDS Video App (nhiều lần, có giải 2020 và một mục được PBS liệt kê trong đợt 2026) (qua kết quả tìm kiếm). — [PBS, 2024](https://www.pbs.org/articles/pbs-and-pbs-kids-nominated-and-honored-for-28th-annual-webby-awards), [PBS](https://www.pbs.org/about/about-pbs/blogs/news/pbs-recognized-with-35-webby-award-nominations/)
- Awwwards chấm website theo Design 40%, Usability 30%, Creativity 20%, Content 10%; trang này không nói ứng dụng native có được nộp hay không, dù có danh mục website "Mobile & Apps". — [Awwwards, About evaluation, xem 2026](https://www.awwwards.com/about-evaluation/)
- "Mobile Excellence" của Awwwards (hợp tác với Google, ra mắt 2017) là giải cho web di động, dùng tiêu chí và công cụ web như Lighthouse (qua kết quả tìm kiếm). — [Google Developers Blog, 2017](https://developers.googleblog.com/en/introducing-the-mobile-excellence-award-to-celebrate-great-work-on-mobile-web/), [Awwwards Mobile Guidelines](https://www.awwwards.com/mobile-excellence-guidelines.pdf)

### Inferences
- Có thể dùng danh sách tự chấm cho bản native gồm: sáu định nghĩa ADA, mười tiêu chí Webby, và quy tắc 1.3 làm điều kiện loại trừ. Thang điểm Awwwards chỉ nên dùng làm tham chiếu nội bộ.

### Gaps
- FWA: trang thefwa.com/faq trả lỗi 404 và không tìm thấy tiêu chí chính thức. Việc FWA có chấm ứng dụng native hay không là chưa kiểm.
- Điều kiện dự thi Webby và ADA (nộp đơn hay được chọn, lệ phí, thời hạn) chưa kiểm.

## 3. Kho mã nguồn mở Swift đáng học

### Takeaway
Không tìm thấy kho Swift trưởng thành, nhiều sao nào dạy đánh vần cho trẻ nhỏ; các kho liên quan đều nhỏ (0–18 sao) và nhiều kho không có giấy phép, nên chỉ học ý tưởng, không chép mã. Đáng đọc nhất là read-rocket-phonics (kiến trúc toàn ứng dụng và tập tô) và AlphaBetaKids (kiểm thử và đường nối âm thanh).

### Cited Findings
**Bảng tổng quan (GitHub API, 22/12/2026)**

| Kho | Sao | Giấy phép | Đẩy mã lần cuối | Nội dung |
|---|---|---|---|---|
| [jperla/read-rocket-phonics](https://github.com/jperla/read-rocket-phonics) | 0 | Không có (README nói chỉ để xem) | 26/09/2026 | Phonics iPad ngoại tuyến, 8 gói ngôn ngữ, SwiftUI |
| [jhoedeman/AlphaBetaKids](https://github.com/jhoedeman/AlphaBetaKids) | 0 | MIT | 24/11/2026 | Thẻ chữ cái SwiftUI cho trẻ 3–4 tuổi |
| [snieveen-cmd/CursiveTrace](https://github.com/snieveen-cmd/CursiveTrace) | 1 | Không có | 06/03/2026 | Tập viết chữ thảo, SwiftUI + PencilKit |
| [alfredang/ai4kidsapp](https://github.com/alfredang/ai4kidsapp) | 4 | Không có | 03/11/2026 | Ứng dụng học đa năng, có phonics |
| [yagomp/geni](https://github.com/yagomp/geni) | 0 | MIT | 01/11/2026 | Tập đọc và toán, nhiều hồ sơ trẻ |
| [calda/Brainy-Phonics](https://github.com/calda/Brainy-Phonics) | 18 | Không có | 04/08/2018 | Phonics và ghép hình, cũ |
| [jamiely/tracer](https://github.com/jamiely/tracer) | 5 | Không có | 02/04/2019 | UIView theo dõi nét vẽ, cũ |
| [mihirkelkar/TraceForKids](https://github.com/mihirkelkar/TraceForKids) | 2 | Không có | 27/07/2014 | Tập tô chữ, rất cũ |
| [vipulawl/PhonicsRaceway](https://github.com/vipulawl/PhonicsRaceway) | 1 | Không có | 15/07/2026 | Phonics song ngữ Anh–Hà Lan |
| [edmiidz/ABCPal](https://github.com/edmiidz/ABCPal) | 0 | MIT | 28/03/2026 | Chữ cái song ngữ, có OCR |
| [Navyagowda2714/CH-5-Gin-Tonic](https://github.com/Navyagowda2714/CH-5-Gin-Tonic) | 0 | MIT | 24/10/2026 | Chữ cái, tập tô, SwiftUI + RealityKit (chưa đọc mã) |

**read-rocket-phonics: kiến trúc và bài học**
- Ứng dụng ngoại tuyến hoàn toàn, không tài khoản, quảng cáo hay mua hàng; lưu tiến độ bằng UserDefaults; có hồ sơ trẻ, hàng đợi ôn tập; dùng XcodeGen; có kiểm thử đơn vị cho giáo trình, phonics, xếp lớp, hồ sơ và kiểm thử giao diện. — [README, 2026](https://github.com/jperla/read-rocket-phonics/blob/HEAD/README.md)
- Mọi thứ riêng theo ngôn ngữ nằm trong một cấu trúc `LanguagePack` (chữ cái theo thứ tự dạy, IPA, mẹo nhớ, chuỗi giao diện); trình bài học, phần thưởng, tập tô và kho tiến độ không phụ thuộc ngôn ngữ. Chữ dễ lẫn (b/d/p/q) được tô 2 lần, chú thích trong mã nói tô nhiều hơn khiến trẻ 4 tuổi thấy mình đang thất bại. — [LanguagePack.swift](https://github.com/jperla/read-rocket-phonics/blob/HEAD/Sources/Model/LanguagePack.swift)
- Âm thanh: đoạn âm sinh sẵn bằng Gemini TTS được rà soát rồi đóng gói; khoá theo IPA để các ngôn ngữ dùng chung; thiếu đoạn nào thì lùi về AVSpeechSynthesizer. — [AudioBank.swift](https://github.com/jperla/read-rocket-phonics/blob/HEAD/Sources/Audio/AudioBank.swift)
- Đường nét chữ là các đường tâm (polyline nhiều nét) sinh bằng mã trong hệ toạ độ 0…1, không phải viền của phông chữ. — [LetterStrokes.swift](https://github.com/jperla/read-rocket-phonics/blob/HEAD/Sources/Model/LetterStrokes.swift)
- Tập tô: hiện "con đường" mờ có nét đứt ở giữa, chấm xanh và mũi tên chỉ điểm bắt đầu, các mốc sáng lên khi đi qua; bán kính bắt 34 pt, đạt khi phủ 72% mốc, không bắt thứ tự nét. — [TracingView.swift](https://github.com/jperla/read-rocket-phonics/blob/HEAD/Sources/Views/TracingView.swift)
- Điều nên tránh: cũng trong tệp đó, nếu tổng quãng ngón tay kéo đủ dài thì nét được tính xong dù không phủ mốc, nghĩa là vẽ nguệch ngoạc cũng qua. — [TracingView.swift](https://github.com/jperla/read-rocket-phonics/blob/HEAD/Sources/Views/TracingView.swift)
- Ghép âm có bậc thang: ghép hai âm trước, rồi từ ba âm bắt đầu bằng phụ âm kéo dài được, sau đó mới tới đơn vị đầy đủ. — [Blending.swift](https://github.com/jperla/read-rocket-phonics/blob/HEAD/Sources/Model/Blending.swift)

**AlphaBetaKids**
- Đặc tả cố ý cắt hết thứ thừa (một bảng chữ, một màu, một tương tác), SwiftUI, không phụ thuộc ngoài, lưu bằng `@AppStorage`, nội dung trong `Alphabet.json`, có nhiều tệp kiểm thử logic (bộ thẻ, nội dung, câu đố, chủ đề). — [SPEC.md, 2026](https://github.com/jhoedeman/AlphaBetaKids/blob/HEAD/SPEC.md)
- Âm thanh đi qua giao thức `LetterAudioPlaying` đưa vào Environment, có bản câm mặc định. Chú thích mã khuyên dùng bản thu thật vì AVSpeechSynthesizer đọc tên chữ chứ không đọc âm vị. — [LetterAudioPlaying.swift](https://github.com/jhoedeman/AlphaBetaKids/blob/HEAD/Audio/LetterAudioPlaying.swift)
- Đặc tả ghi nhận: ứng dụng iPad chỉ dọc phải đặt `UIRequiresFullScreen`, nếu không việc tải lên App Store Connect bị từ chối (ITMS-90474), tác giả kiểm ngày 15/08/2026. — [SPEC.md](https://github.com/jhoedeman/AlphaBetaKids/blob/HEAD/SPEC.md)

**CursiveTrace**
- Đường chữ lưu trong JSON (đoạn moveTo, lineTo, curveTo kèm viewBox), lớp `PKCanvasView` bọc qua `UIViewRepresentable` với `drawingPolicy = .anyInput` (nhận cả ngón tay và bút). — [LetterPath.swift](https://github.com/snieveen-cmd/CursiveTrace/blob/HEAD/CursiveTrace/Models/LetterPath.swift), [TracingCanvasView.swift](https://github.com/snieveen-cmd/CursiveTrace/blob/HEAD/CursiveTrace/Views/Tracing/TracingCanvasView.swift)
- Chấm hai bước: độ phủ đường mẫu (trên 65%, ngưỡng 22 pt) rồi độ lệch trung bình (dưới 15 pt ba sao, dưới 28 pt hai sao). Thuật toán không xét thứ tự hay hướng nét. — [ScoringEngine.swift](https://github.com/snieveen-cmd/CursiveTrace/blob/HEAD/CursiveTrace/Services/ScoringEngine.swift)

**Các kho khác**
- ai4kidsapp khoá âm thanh theo âm vị chứ không theo chữ, phát âm vị bằng đoạn thu ở tốc độ 0,67, từ nguyên dùng tổng hợp giọng nói, và dừng từ đang đọc trước khi phát âm vị để không chồng tiếng. — [PhonicsAudio.swift, 2026](https://github.com/alfredang/ai4kidsapp/blob/HEAD/Services/PhonicsAudio.swift)
- geni tổ chức Models, Services, ViewModels, Views; có đọc hướng dẫn tô sáng từng từ, nhận dạng giọng nói, bảng phụ huynh có PIN, nhiều hồ sơ trẻ, có đồng bộ iCloud. — [README, 2026](https://github.com/yagomp/geni)
- Brainy-Phonics (do Augusta University đặt làm) mô tả mỗi câu đố ghép hình bằng một tệp JSON riêng, tách dữ liệu khỏi mã. — [GitHub, 2018](https://github.com/calda/Brainy-Phonics)

**Tài nguyên tiếng Việt (không phải Swift)**
- luyenchudep: ứng dụng web một tệp HTML tập viết chữ Việt, chỉ từng nét (điểm đặt bút, hướng, thứ tự), có bộ chữ tiểu học, chữ mang hai dấu, chạy không mạng, không gửi dữ liệu; bản 0.18.0 đang thử nghiệm. Tệp LICENSE mở đầu bằng văn bản MIT, nhưng GitHub xếp loại "khác" và có tệp giấy phép phông riêng. — [GitHub, 2026](https://github.com/luyenchudep/luyenchudep.github.io)
- bang-chuan-danh-van-tieng-viet-1-sgk: bảng đánh vần lớp 1 theo sách Kết nối tri thức kèm công cụ Python và kiểm thử, giấy phép MIT, đẩy mã 04/12/2026. Độ đúng sư phạm chưa kiểm. — [GitHub, 2026](https://github.com/trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk)

### Inferences
- Nên tách một "gói nội dung tiếng Việt" (âm, vần, thanh, đường nét, khoá âm thanh) khỏi các bộ máy bài học, tập tô và tiến độ, theo kiểu `LanguagePack`, với khoá âm thanh có thêm chiều giọng Bắc/Nam.
- Tập tô nên lưu đường tâm theo từng nét có thứ tự trong dữ liệu; dấu thanh và dấu mũ là các nét riêng viết sau thân chữ. Chấm nên xét độ phủ, độ lệch và hướng nét, độ khoan dung theo cỡ chữ chứ không cố định theo điểm ảnh, và không có đường tắt "kéo đủ dài là qua".
- PencilKit cho nét mực đẹp trên iPad, nhưng nếu cần phản hồi từng điểm trong lúc kéo (mốc sáng, âm thanh, rung) thì tự vẽ bằng cử chỉ kéo và Canvas của SwiftUI dễ kiểm soát hơn.

### Gaps
- Các lần tìm "trace letters swiftui", "stroke order swift tracing", "SVG path tracing swift letters" không ra kết quả nào; không tìm thấy dữ liệu nét chữ Việt dạng Swift.
- Chưa tìm thấy kho đáng kể nào dùng SpriteKit, SceneKit hay RealityKit để dạy chữ. Chưa kiểm chạy thử bất kỳ kho nào trên Xcode 27.
- Kết quả tìm kiếm GitHub chỉ phủ các từ khoá đã thử, không phải rà soát toàn bộ.

## 4. Ứng dụng mẫu của Apple và ứng dụng SwiftUI lớn tổ chức mã cho iPhone + iPad thế nào?

### Takeaway
Mẫu hiện hành là một mục tiêu đa nền tảng dùng chung, thích ứng bằng `NavigationSplitView` hoặc `TabView` kiểu `sidebarAdaptable`, tách dữ liệu và giao diện thành gói Swift riêng, trạng thái dùng `@Observable` và Environment.

### Cited Findings
- Landmarks (bản Liquid Glass, khai iOS/iPadOS 27, Xcode 27) dùng `NavigationSplitView`, có hiệu ứng kéo nền dưới thanh bên, xử lý thay đổi cỡ cửa sổ, `GlassEffectContainer` cho huy hiệu, biểu tượng làm bằng Icon Composer. — [Apple, Landmarks, 2026](https://developer.apple.com/documentation/SwiftUI/Landmarks-Building-an-app-with-Liquid-Glass)
- Destination Video (iOS 18 trở lên) dùng `TabView` kiểu `sidebarAdaptable` với `TabSection`, cho phép tuỳ biến thanh bên trên iPadOS, giữ trạng thái trong model `@Observable` đưa qua Environment, lưu bằng SwiftData, rẽ nhánh nền tảng bằng `#if os(...)`. — [Apple, Destination Video](https://developer.apple.com/documentation/visionos/destination-video)
- Backyard Birds tách gói `BackyardBirdsData` và `BackyardBirdsUI` khỏi các đích Multiplatform, Watch, Widgets; dùng SwiftData, `Observable`, App Intents; có bộ sinh dữ liệu mẫu và bộ sinh số ngẫu nhiên có hạt giống. 613 sao, đẩy mã lần cuối 11/12/2023. — [GitHub](https://github.com/apple/sample-backyard-birds)
- Food Truck dùng `NavigationSplitView` với `NavigationStack` ở cột chi tiết, tự thu về ngăn xếp trên iPhone, và xoá đường dẫn khi đổi mục thanh bên. Mẫu từ 2022, còn dùng `ObservableObject`, đẩy mã lần cuối 2023 nên đã cũ. — [ContentView.swift](https://github.com/apple/sample-food-truck/blob/HEAD/App/Navigation/ContentView.swift)
- IceCubesApp (7.130 sao, AGPL-3.0, đẩy mã 13/10/2026) chia 13 gói trong `Packages/`: Account, AppAccount, Conversations, DesignSystem, Env, Explore, Lists, MediaUI, Models, NetworkClient, Notifications, StatusKit, Timeline; mỗi gói có thể có thư mục kiểm thử riêng. — [GitHub](https://github.com/Dimillian/IceCubesApp/tree/HEAD/Packages)
- Điều hướng của IceCubes là enum `RouterDestination` trong gói `Env`, có `RouterTests` kiểm riêng. — [Router.swift](https://github.com/Dimillian/IceCubesApp/blob/HEAD/Packages/Env/Sources/Env/Router.swift)
- Màn gốc của IceCubes dùng `TabView` với `.sidebarAdaptable`; từ iOS 27 đặt `defaultTabBarPlacement(.sidebar)` khi chiều ngang là regular; quyết định bố cục theo `horizontalSizeClass` kết hợp kiểm thiết bị cho cột phụ. — [AppView.swift](https://github.com/Dimillian/IceCubesApp/blob/HEAD/IceCubesApp/App/Main/AppView.swift)

### Inferences
- Với ứng dụng này, cấu trúc hợp lý là các gói: logic đánh vần thuần Swift (không phụ thuộc UI, kiểm thử bằng Swift Testing), âm thanh, hệ thiết kế, và từng tính năng.
- Ứng dụng cho trẻ 3–6 tuổi nên tránh thanh bên nhiều chữ; điều hướng dạng "bản đồ" toàn màn hình với `NavigationStack` và enum điểm đến là đủ, còn góc phụ huynh mới cần `NavigationSplitView` trên iPad.
- IceCubes dùng giấy phép AGPL-3.0 nên chỉ tham khảo cấu trúc, không chép mã.

### Gaps
- Chưa đọc chi tiết chiến lược kiểm thử của các mẫu Apple (không thấy trong những tệp đã xem).

## 5. Ứng dụng native dạy tiếng Việt cho trẻ nhỏ xử lý thanh điệu, giọng Bắc/Nam, tập tô ra sao?

### Takeaway
Thị trường đã có chọn giọng Bắc/Nam, tập viết ô ly và đánh vần tới từng dấu thanh, nhưng rải rác ở các ứng dụng khác nhau; chưa thấy mô tả công khai nào gộp đủ cả ba cùng cách làm không quảng cáo, không thu dữ liệu. Không xác định được công nghệ (native hay đa nền tảng) của các ứng dụng này.

### Cited Findings
- Bé Học Chữ Cái Tiếng Việt (Vkids): 29 chữ cái, hướng dẫn thứ tự nét để tập tô, thơ cho mỗi chữ, nhãn dán, tuổi khoảng 3–6; có mua "bỏ quảng cáo" 119.000đ và gói chữ cái; nhãn riêng tư khai không thu dữ liệu; điểm 4,3/5 từ khoảng 4.500 đánh giá; mô tả không nhắc giọng vùng miền hay dấu thanh. — [App Store VN, xem 2026](https://apps.apple.com/vn/app/b%C3%A9-h%E1%BB%8Dc-b%E1%BA%A3ng-ch%E1%BB%AF-c%C3%A1i-ti%E1%BA%BFng-vi%E1%BB%87t/id1270001148?l=vi)
- ABC Việt – Đánh vần viết ô ly: đánh vần tới từng dấu thanh, tô màu riêng cho chữ và thanh để trẻ biết đang đánh vần phần nào, chỉnh tốc độ đọc, giọng nam và nữ, đánh vần từ bất kỳ do người dùng gõ, AI chấm đọc, tập viết ô ly theo video mẫu và xuất PDF; mở khoá trọn đời 259.000đ; khai không thu dữ liệu; bản 2.3.4, điểm 4,7/5 (110 đánh giá). Không nói rõ Bắc/Nam hay ngoại tuyến. — [App Store VN, xem 2026](https://apps.apple.com/vn/app/abc-vi%E1%BB%87t-%C4%91%C3%A1nh-v%E1%BA%A7n-%C4%91%E1%BB%8Dc-vi%E1%BA%BFt/id6743963096?l=vi)
- Vua Tiếng Việt Cấp 1: đổi giọng Bắc/Nam cho toàn ứng dụng bằng một chạm, thu lại âm đánh vần giọng Nam ở bản 3.0.4, khoá 78 bài gồm chữ, dấu thanh, âm, vần, đánh vần kiểu "bờ - a - ba - huyền - bà"; tải bài để học không mạng; có quảng cáo ở bản miễn phí và thuê bao 25.000đ–1.299.000đ; không nhắc tập tô; bản 3.0.9 ngày 13/12, điểm 4,9/5 (27 đánh giá). — [App Store VN, xem 2026](https://apps.apple.com/vn/app/vua-ti%E1%BA%BFng-vi%E1%BB%87t-c%E1%BA%A5p-1/id6765720343?l=vi)
- KidsUP Tiếng Việt: dạy ghép vần và dấu thanh (có hướng dẫn viết dấu hỏi, ngã), 165 bài tập viết hướng dẫn từng nét trên ô ly, dùng không cần mạng, không quảng cáo, có mua mở khoá; bản 1.0.45 ngày 08/01/2025. Không nhắc giọng vùng miền. — [App Store, KidsUP Tiếng Việt](https://apps.apple.com/us/app/id1661758509)
- VMonkey: có giọng chuẩn cả Bắc và Nam, bài đánh vần và 112 bài vần, truyện và sách nói, không quảng cáo, thuê bao 3,99–29,99 USD; mô tả không nhắc tập tô hay ngoại tuyến đầy đủ. — [App Store, VMonkey](https://apps.apple.com/us/app/id1388216940)
- Học Nói Tiếng Việt: Bé Học Chữ cho chọn giọng mẫu Bắc hoặc Nam bằng một chạm, nhắm trẻ 1–6 tuổi (qua kết quả tìm kiếm). — [App Store VN](https://apps.apple.com/vn/app/h%E1%BB%8Dc-n%C3%B3i-ti%E1%BA%BFng-vi%E1%BB%87t-b%C3%A9-h%E1%BB%8Dc-ch%E1%BB%AF/id1512672126)
- Tiếng Việt 1 Chân Trời tập 1+2 có giọng đọc ba miền và chỉnh tốc độ (qua kết quả tìm kiếm). — [App Store VN](https://apps.apple.com/vn/app/ti%E1%BA%BFng-vi%E1%BB%87t-1-ch%C3%A2n-tr%E1%BB%9Di-t%E1%BA%ADp-1-2/id6474135547)

### Inferences
- Khoảng trống khả dĩ cho sản phẩm: trọn gói ngoại tuyến, không quảng cáo, không thu dữ liệu, chọn giọng Bắc/Nam, tô màu tách âm–vần–thanh, tập tô tương tác theo nét ngay trên màn hình, và trải nghiệm chơi có chất lượng hình và âm cao.
- Tách màu chữ và thanh (ABC Việt) cùng chuyển giọng toàn cục một chạm (Vua Tiếng Việt, Học Nói Tiếng Việt) là hai mẫu nên có từ đầu trong mô hình dữ liệu.

### Gaps
- Monkey Junior: nguồn tìm được chủ yếu mô tả phần tiếng Anh; cách dạy thanh điệu, giọng và tập tô tiếng Việt là chưa kiểm.
- Không tìm thấy ứng dụng nào đúng tên "Vkids Học Vần".
- Chưa cài và dùng thử ứng dụng nào; chất lượng âm thanh, cách chấm tập tô và hành vi ngoại tuyến thực tế đều chưa kiểm.
- Chưa có nguồn nào về việc các ứng dụng này viết bằng Swift hay công cụ đa nền tảng.
