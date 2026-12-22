# Đưa Vần Vui lên iPad: bọc, gia cố

**Nên đóng Vần Vui thành ứng dụng iOS bằng Capacitor 9: giữ gần như toàn bộ mã React và Three.js, gói sẵn khoảng 186 MB âm thanh, hình và mô hình 3D vào máy, rồi lên App Store.** Bọc thôi thì chưa đủ. Đọc trong mã hiện tại thấy bốn chỗ sẽ gãy hoặc bị từ chối: phông chữ đang tải từ Google, lời gọi máy chủ dùng địa chỉ tương đối, sáu tệp tự tạo khung vẽ 3D mà không xử lý khi máy thu hồi khung, và không có lớp chạy ngoại tuyến nào. Rủi ro lớn nhất nằm ở hai nơi: Apple có thể coi đây là "website đóng gói lại", và khung 3D có thể hoá đen trên máy yếu. Cả hai chỉ kiểm được bằng cách dựng thử và đo trên máy thật. Trên iPad, giao diện bắt buộc phải co giãn theo mọi cỡ cửa sổ. Nút cho bé nên to hơn hẳn mức 56px hiện nay.

*Ngày viết 22/12/2026. Báo cáo tổng hợp từ năm bản ghi chú nghiên cứu cùng ngày. Liên kết nguồn lấy từ ghi chú và chưa được mở lại khi viết báo cáo. Riêng vài điểm về mã nguồn đã đối chiếu trực tiếp trong thư mục làm việc. "Chưa kiểm" nghĩa là chưa mở được nguồn gốc hoặc chưa thử trên máy.*

## Từ dùng trong báo cáo

| Từ | Nghĩa đơn giản |
|---|---|
| Vỏ ứng dụng (native shell) | Ứng dụng iOS mỏng, bên trong chạy giao diện web của Vần Vui |
| WKWebView | Khung trình duyệt Safari mà Apple cho phép nhúng vào ứng dụng |
| Capacitor | Bộ công cụ tạo vỏ ứng dụng quanh một web app |
| Plugin | Mảnh ghép cho mã web gọi tính năng của máy, ví dụ rung |
| PWA | Trang web được "Thêm vào màn hình chính" từ Safari, không qua App Store |
| Tauri, React Native/Expo, SwiftUI | Ba cách khác để làm ứng dụng: Tauri cũng là vỏ quanh web; React Native/Expo dựng giao diện kiểu iOS bằng JavaScript; SwiftUI là viết mới hoàn toàn bằng công cụ của Apple |
| Xcode, SDK | Phần mềm và bộ thư viện của Apple để đóng gói ứng dụng |
| WebGL, WebGPU | Hai cách để trang web vẽ 3D bằng chip đồ hoạ; WebGPU mới hơn |
| Khung 3D (WebGL context, renderer) | Một "tờ giấy vẽ 3D" đang mở; mở càng nhiều càng tốn bộ nhớ |
| Texture | Ảnh dán lên bề mặt vật thể 3D |
| Web Audio, `AudioContext` | Bộ phát âm thanh của trình duyệt |
| Bộ nhớ cục bộ (`localStorage`) | Ngăn nhỏ trong máy để web lưu tiến độ |
| Service worker | Đoạn mã giúp web mở được khi không có mạng |
| API, CORS | API là cửa máy chủ nhận yêu cầu; CORS là danh sách nơi được phép gõ cửa đó |
| Kids Category | Khu ứng dụng cho trẻ em trên App Store, có luật riêng |
| Cổng phụ huynh (parental gate) | Bài thử mức người lớn đặt trước link ra ngoài hoặc chỗ mua hàng |
| pt | Đơn vị đo giao diện của iOS; trong ứng dụng này 1 pt bằng 1px trong mã web |
| DPR | Số điểm ảnh thật trên mỗi pt (2 hoặc 3) |
| Vùng an toàn (safe area) | Phần màn hình không bị tai thỏ, Dynamic Island hay vạch Home che |
| Rung phản hồi (haptics) | Cú rung rất ngắn khi chạm |
| HIG | Bộ hướng dẫn thiết kế giao diện của Apple |
| Liquid Glass | Kiểu kính mờ của iOS 26 trở lên |

## Capacitor thắng vì giữ được mã đang chạy

Câu hỏi thật ở đây là: muốn bé mở iPad, bấm biểu tượng Vần Vui và học được khi không có mạng thì phải viết lại bao nhiêu? Bảng dưới là đánh giá của người nghiên cứu, không có phép đo so sánh nào đứng sau.

| Cách | Viết lại bao nhiêu | Hình dung cụ thể | Lên App Store | Điểm trừ chính |
|---|---|---|---|---|
| **Capacitor 9** | Gần như không | Đúng màn ghép vần hiện nay, nằm trong một ứng dụng | Được | Vẫn chịu giới hạn của WKWebView; rủi ro bị coi là web bọc lại |
| PWA | Phải viết thêm lớp ngoại tuyến | Phụ huynh mở Safari, bấm Chia sẻ, "Thêm vào MH chính" | Không | Phụ huynh tìm trên App Store sẽ không thấy |
| Tauri 2 | Gần như không | Giống Capacitor | Được | Vẫn là WKWebView, thêm ngôn ngữ Rust phải bảo trì |
| React Native/Expo | Vừa đến nhiều | Khung màn hình viết mới, cảnh 3D chạy trong WebView hoặc chuyển thư viện | Được | Hai lớp giao diện phải nuôi |
| SwiftUI | Gần như toàn bộ | Dựng lại mười cảnh 3D bằng công nghệ của Apple | Được, ít rủi ro nhất | Hai sản phẩm song song |

**Capacitor bản ổn định là 9.2.0, phát hành 11/12/2026** ([npm](https://registry.npmjs.org/@capacitor/core)). Bản 9 đòi iOS 16 trở lên, Xcode 27 và Node 24 ([hướng dẫn nâng cấp 9.0](https://capacitorjs.com/docs/updating/9-0)). Máy dựng hiện có Xcode 27.3 và Node 24 nên đạt. Bản 9 mới khoảng ba tuần và chưa thấy bài nào của đội đã phát hành ứng dụng 3D trên nó, vì vậy bản 8.7.1 là đường lùi. Tauri CLI đang ở 2.13.1 ([npm](https://registry.npmjs.org/@tauri-apps/cli)) và vẫn cần CocoaPods ([Tauri](https://v2.tauri.app/start/prerequisites/)), một trình quản lý thư viện iOS đã ngừng nhận bản mới từ 02/12/2026 ([CocoaPods](https://blog.cocoapods.org/CocoaPods-Specs-Repo/)). Expo có thể chạy thành phần web trong WebView, nhưng khung điều hướng phải viết lại và hai phía trao đổi qua cầu nối chậm một nhịp ([Expo DOM components](https://docs.expo.dev/guides/dom-components/)). Với SwiftUI, Apple đã khai tử thư viện 3D cũ SceneKit và chỉ sang RealityKit ([Apple](https://developer.apple.com/tutorials/data/documentation/scenekit.json)).

**Lập luận ngược đáng nghe: PWA đã đủ, khỏi port.** Nỗi lo "iOS xoá dữ liệu sau 7 ngày" áp cho tab Safari. Web đã thêm vào màn hình chính có bộ đếm riêng ([WebKit, 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). Từ iOS 26, trang thêm vào màn hình chính mặc định mở như ứng dụng ([WebKit](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)). Nếu chỉ cần iPad ở nhà, PWA là phương án rẻ. Nhưng bản hiện tại chưa phải PWA ngoại tuyến thật: trong mã không có service worker. Phụ huynh cũng phải tự cài bằng tay ([web.dev](https://web.dev/learn/pwa/installation)) và không tìm thấy nó trên App Store. Kết luận: **muốn có người ngoài gia đình dùng thì chọn Capacitor**.

### Bốn việc phải sửa trước khi bọc

Đây là phần dễ bị bỏ sót vì bản web vẫn chạy tốt.

| Chỗ trong mã | Chuyện sẽ xảy ra trên iPad | Cách sửa |
|---|---|---|
| `lib/api-client.ts` để địa chỉ máy chủ trống khi không khai `VITE_API_BASE_URL` | Lời gọi `/api/v1/health` nhận về trang `index.html` thay vì dữ liệu, rồi báo lỗi đọc | Bản iOS phải khai địa chỉ đầy đủ |
| `ALLOWED_ORIGINS` chỉ liệt kê `localhost` | Máy chủ chặn vì ứng dụng gõ cửa từ `capacitor://localhost` | Thêm nguồn này vào danh sách |
| `index.html` nạp phông Andika và Playpen Sans từ Google | Không mạng thì mất phông; ứng dụng trẻ em gửi địa chỉ máy cho bên thứ ba | Đóng phông vào ứng dụng |
| `components/three` tạo khung 3D ở sáu tệp, không xử lý mất khung | Màn 3D hoá đen và đứng đó | Thêm cơ chế phát hiện và dựng lại |

Địa chỉ gốc `capacitor://localhost` là mặc định của Capacitor ([cấu hình](https://capacitorjs.com/docs/config)). Bộ điều hướng `BrowserRouter` đang dùng vẫn chạy, vì vỏ trả `index.html` cho mọi đường dẫn không có đuôi tệp ([mã `@capacitor/ios` 9.2.0](https://registry.npmjs.org/@capacitor/ios)). Một bộ mã vẫn nuôi được cả hai nơi: cùng bản dựng web, khác tệp biến môi trường, và gom mọi lời gọi tính năng máy vào một mô-đun kiểm tra `Capacitor.isNativePlatform()` ([Capacitor](https://capacitorjs.com/docs/basics/utilities)).

Thư mục làm việc hiện **đã thêm sẵn các gói Capacitor và hai gói phông `@fontsource` vào `apps/web/package.json`** (chưa commit). Chưa có `capacitor.config.ts`, chưa có thư mục `ios/`, và `index.html` vẫn trỏ Google Fonts.

## Ba giới hạn quyết định ứng dụng có mượt không

Chạy tốt trên Safari chưa chứng minh chạy tốt trong ứng dụng. Ba chỗ cần để ý là 3D, âm thanh và lưu trữ.

### Khung 3D: dùng chung một, đừng mở sáu

**WebKit cho tối đa 16 khung 3D sống cùng lúc; vượt thì khung cũ nhất bị ép mất** và không khôi phục theo cách thông thường ([mã nguồn WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/canvas/WebGLRenderingContextBase.cpp)). Hình dung bé đi qua đảo, thuyền, rạp xiếc rồi quay lại, mỗi lần một khung mới mà khung cũ chưa được trả hẳn. Mã hiện có lệnh dọn `renderer.dispose()` nhưng không có lệnh trả khung `forceContextLoss()`, mà MDN khuyên trả chủ động khi không dùng nữa ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)). Hướng nên làm là một renderer sống suốt ứng dụng và chỉ đổi cảnh.

Ngay cả khi không vượt 16, iOS vẫn có thể làm mất khung. Một đội phát hành trò chơi Three.js qua Capacitor kể rằng màn hình hoá đen mà không có sự kiện báo trước, nên họ phải hỏi `isContextLost()` khoảng 2 giây một lần ([DEV Community](https://dev.to/raxxostudios/shipping-a-threejs-game-to-the-ios-app-store-31e1)). Đây là kinh nghiệm của một đội.

**Apple không công bố hạn mức bộ nhớ cho khung web.** Vượt hạn thì trang bị tắt ngang; Capacitor tự nạp lại ([mã Capacitor](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios/Sources/Capacitor/WebViewDelegationHandler.swift)). Vì vậy phải ghi màn đang đứng và tiến độ **trước** mỗi lần chuyển màn. Một ảnh 2048×2048 chiếm khoảng 16,8 MB bộ nhớ đồ hoạ dù tệp trên đĩa rất nhỏ; nén kiểu ASTC còn khoảng 4,2 MB (số tính toán, công cụ nạp là [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html)). Giới hạn độ nét ở DPR 2 trên iPhone và 1,5 trên iPad là đề xuất kỹ thuật, không phải quy định của Apple.

**Đừng kỳ vọng 120 khung hình mỗi giây.** WKWebView hiện bị giữ ở 60, lỗi vẫn chưa ai nhận sửa ([WebKit 294338](https://bugs.webkit.org/show_bug.cgi?id=294338)). Chế độ Nguồn điện thấp còn hạ xuống 30 ([WebKit 168837](https://bugs.webkit.org/show_bug.cgi?id=168837)), nên chuyển động phải tính theo thời gian thực chứ không theo số khung. WebGPU đã có từ Safari 26 ([WebKit](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)), nhưng ứng dụng còn phải chạy máy iOS cũ hơn nên giữ WebGL. Three.js trong dự án là r187, tự xử lý một phần sự kiện mất khung ([mã r187](https://unpkg.com/three@0.187.0/src/renderers/WebGLRenderer.js)); r188 vừa ra ngày 21/12 ([npm](https://registry.npmjs.org/three)) và chưa cần đổi. Kính mờ đè lên cảnh đang chuyển động phải tính lại mỗi khung, nên giữ tối đa hai bề mặt kính; chưa có số đo công khai cho chi phí này.

### Âm thanh: nút gạt im lặng và cú chạm đầu tiên

Bé bấm chữ "ba" mà không nghe gì vì bố đã gạt máy im lặng. Đó là mặc định của Web Audio trên iOS. **Từ iOS 17, đặt `navigator.audioSession.type = 'playback'` thì tiếng vẫn phát** ([WebKit 237322](https://bugs.webkit.org/show_bug.cgi?id=237322)). Cái giá là ứng dụng sẽ ngắt nhạc đang phát trên máy ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type)), nên cần nút tắt tiếng trong ứng dụng. Cách làm bằng mã Swift ít chắc hơn, vì có lỗi cũ cho thấy WKWebView bỏ qua thiết lập âm thanh của ứng dụng ([WebKit 167788](https://bugs.webkit.org/show_bug.cgi?id=167788)).

Sau cuộc gọi hoặc Siri, bộ phát có thể ở trạng thái `interrupted` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)). Mã chỉ đánh thức khi thấy `suspended` sẽ câm, nên hãy đánh thức khi trạng thái khác `running`, ngay trong cú chạm ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)). Một dự án ghi nhận rằng chờ một lời gọi sang phần iOS rồi mới đánh thức thì tiếng kẹt luôn ([MatBoard PR 690](https://github.com/GBEllijay/MatBoard/pull/690)).

Với hơn một nghìn clip, đừng nạp hết. Giải mã nhiều tệp cùng lúc từng làm sập tab trên iOS ([WebKit 227636](https://bugs.webkit.org/show_bug.cgi?id=227636)). Hãy giải mã lần lượt theo bài và chỉ giữ vài chục clip gần nhất. Giọng máy tiếng Việt trong WKWebView chưa kiểm được, nên giữ clip thu sẵn làm chính.

### Lưu trữ, vùng an toàn, rung

Gói mọi tài nguyên vào ứng dụng, vì service worker gần như không chạy được với địa chỉ `capacitor://` ([WebKit 206741](https://bugs.webkit.org/show_bug.cgi?id=206741)). 186 MB cách xa trần 4 GB của App Store ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-uploads/maximum-build-file-sizes/)). Capacitor cảnh báo hệ điều hành có thể xoá `localStorage` khi thiếu chỗ ([Capacitor](https://capacitorjs.com/docs/guides/storage)), nên tiến độ học chuyển sang plugin [Preferences](https://capacitorjs.com/docs/apis/preferences).

Dự án đã khai `viewport-fit=cover`; phần còn lại là chừa lề bằng `env(safe-area-inset-*)` ([WebKit](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)). iOS 26 còn một lỗi về cách tính màn hình chưa sửa ([WebKit 301108](https://bugs.webkit.org/show_bug.cgi?id=301108)), phải thử trên máy. Thêm vài dòng CSS để tắt cuộn nảy, chọn chữ và khung bật ra khi nhấn giữ.

Rung dùng plugin [Haptics](https://capacitorjs.com/docs/apis/haptics); máy không có bộ rung thì lệnh bỏ qua êm. Phần lớn iPad không rung (chưa kiểm), nên rung không bao giờ là tín hiệu duy nhất.

## Apps cùng loại: học cách dạy và cách tha lỗi

Mẫu chung của nhóm dẫn đầu là chạy ngoại tuyến, không cần biết đọc để dùng, đọc to cho bé, và có khu riêng cho người lớn. Cách bố cục iPhone khác iPad thì gần như không hãng nào công bố; ảnh trên App Store là ảnh quảng cáo.

| Ứng dụng | Điểm đáng học | Nguồn |
|---|---|---|
| Duolingo ABC (220 MB) | Tô nét chữ, truyện tô sáng từng từ, dùng ngoại tuyến | [App Store](https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568) |
| Khan Academy Kids (212 MB) | "Read To Me", tải sách về đọc ngoại tuyến | [App Store](https://apps.apple.com/us/app/khan-academy-kids/id1378467217) |
| Pok Pok (khoảng 1,1 GB) | Không chữ, không thắng thua, âm thanh thu tay, khu người lớn có khoá | [App Store](https://apps.apple.com/us/app/pok-pok-montessori-preschool/id1550204730) |
| Montessori Preschool (Edoki) | Phụ huynh đặt giới hạn từ 10 phút đến không giới hạn | [App Store](https://apps.apple.com/us/app/montessori-preschool-kids-3-7/id1138436619) |
| VMonkey | Giọng Bắc và Nam, chữ đổi màu theo giọng đọc, thu giọng bé | [App Store VN](https://apps.apple.com/vn/app/vmonkey-kids-learn-vietnamese/id1388216940) |
| KidsUP Tiếng Việt và Pro | Tập viết theo nét trên ô ly; phụ huynh cài thời gian và ẩn hiện môn | [Tiếng Việt](https://apps.apple.com/vn/app/kidsup-ti%E1%BA%BFng-vi%E1%BB%87t/id1661758509), [Pro](https://apps.apple.com/vn/app/kidsup-pro-b%C3%A9-h%E1%BB%8Dc-to%C3%A0n-di%E1%BB%87n/id6744057068) |

Dung lượng lấy từ [tra cứu iTunes](https://itunes.apple.com/lookup?id=1440502568,1378467217,1550204730,1002043426,591626572,722910739,874425722,1208138685,1138436619,1483068197&country=us). Với khoảng 186 MB tài nguyên, Vần Vui nằm cùng cỡ Duolingo ABC và Khan Kids. **Đối thủ gần nhất về nội dung là VMonkey và KidsUP.**

Trong mã nguồn mở, gần nhất là nhóm Curious Learning. [Feed The Monster](https://github.com/curiouslearning/FeedTheMonsterJS) (giấy phép MIT) tách âm trong trò chơi khỏi âm của nút bấm và [giải mã sẵn clip](https://github.com/curiouslearning/FeedTheMonsterJS/blob/HEAD/src/components/audio-player.ts). Trình đọc [CRWebPlayer](https://github.com/curiouslearning/CRWebPlayer) từng bị kẹt sáng chữ và [sửa bằng cách chỉ giữ một "từ hiện tại"](https://github.com/curiouslearning/CRWebPlayer/blob/HEAD/docs/word-highlight-stuck-state-fix.md); kho này không khai giấy phép, chỉ học cách làm, không chép mã. [Modoki](https://github.com/lsgmasa33/modoki-engine) (Apache-2.0, có Three.js và Capacitor) đăng ký lại việc [đánh thức âm thanh](https://github.com/lsgmasa33/modoki-engine/blob/HEAD/engine/app/useAudioResumeRearm.ts) mỗi khi ứng dụng quay lại. [Antura](https://github.com/vgwb/Antura) là game Unity, chỉ để lấy ý tưởng. [GCompris](https://github.com/gcompris/GCompris-qt) dùng giấy phép không hợp với App Store và đã bị gỡ khỏi iOS ([KDE](https://phabricator.kde.org/T15456)). [Bảng đánh vần của trungdo9](https://github.com/trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk) (MIT) có thể dùng làm bộ đối chiếu độc lập cho `phonics-engine`, cần giáo viên xác nhận.

**Thứ tự nên port, từ rẻ đến đắt:** tô sáng từng từ khi đọc, tách kênh âm, màn "chỉ nghe âm rồi chọn chữ", rồi tô nét hai mức (có đường dẫn rồi tự do). Chữ Việt phải tự làm dữ liệu nét; [hanzi-writer](https://github.com/chanind/hanzi-writer) viết cho chữ Hán nên chỉ tham khảo cách chấm.

Về cách tha lỗi, tài liệu của Sesame Workshop cho trẻ mẫu giáo rất cụ thể, dù đã cũ (2012) ([PDF](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)). Bé chọn sai lần một thì động viên; lần hai thì nhắc lại yêu cầu kèm gợi ý; lần ba thì làm sáng đáp án. Bé ngồi im thì nhắc sau **3 đến 5 giây khi nghe truyện, 6 đến 8 giây khi chơi**. Chạm là thao tác chắc nhất. Kéo phải cho nhấc tay giữa chừng mà không mất tiến độ. Chụm, lắc, vẩy và chạm đôi đều khó.

## App Store cho trẻ em: kín, offline, không gửi gì ra ngoài

Câu hỏi thật: người duyệt mở ứng dụng ở chế độ máy bay, bấm khắp nơi, thì thấy gì? Nếu thấy chữ vỡ phông, nút "cài ứng dụng web" hay một link mở Safari, ứng dụng dễ bị trả về. Số mục dưới đây theo [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), bản cập nhật 16/10/2026.

| Mục | Đòi gì | Việc của Vần Vui |
|---|---|---|
| 4.2 | Phải hơn một website đóng gói lại, có giá trị lâu dài | Đóng gói tất cả, chạy ở chế độ máy bay, bỏ dấu vết trình duyệt, ghi rõ lộ trình 5 chặng và ôn tập trong phần ghi chú cho người duyệt |
| 1.3 | Link ra ngoài, mua hàng phải sau cổng phụ huynh; không gửi thông tin định danh hay thiết bị cho bên thứ ba | Bỏ Google Fonts; không quảng cáo, không công cụ đo người dùng |
| 5.1.4 | Bắt buộc có chính sách quyền riêng tư và tuân luật trẻ em | Viết tiếng Việt và tiếng Anh, mở được trong khu phụ huynh |
| 5.1.1 | Thu dữ liệu phải xin đồng ý, rút được; có tài khoản thì xoá được | Đồng bộ tắt mặc định, có nút xoá dữ liệu trên máy chủ |

Thêm vài tính năng iOS cho có không bảo đảm qua mục 4.2. Trên diễn đàn có ứng dụng bọc web vẫn bị từ chối dù đã thêm tính năng máy ([chuỗi 835422](https://developer.apple.com/forums/thread/835422), chưa kiểm). Ba dải tuổi của Kids Category là "5 trở xuống", "6 đến 8" và "9 đến 11" ([Apple](https://developer.apple.com/app-store/kids-apps/)); nên chọn "5 trở xuống". **Đã được duyệt "Made for Kids" thì không đổi lại được** ([Apple](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating)). Ngoài ra, các bản cập nhật sau vẫn phải theo luật trẻ em.

**Cổng phụ huynh** là một việc người lớn làm được còn bé thì không ([Apple](https://developer.apple.com/app-store/parental-gates/)). Ví dụ nên dùng: hiện câu "bảy nhân tám" bằng chữ, đổi câu mỗi lần, kèm giọng nói "Con gọi bố mẹ nhé". Nút "Tôi là người lớn" hay câu hỏi cố định dễ bị vượt qua; Apple không công bố danh sách đạt hay rớt. Cổng này cũng không thay cho sự đồng ý pháp lý của phụ huynh.

**Đồng bộ hiện tại không ẩn danh.** Máy chủ lưu tên bé (`display_name`), tuổi (`age_years`), mã gia đình và tiến độ (xem `packages/shared-contracts` và `apps/api/migrations/0001_initial.sql`). Vì vậy nhãn quyền riêng tư trên App Store không thể ghi "không thu dữ liệu" khi còn đồng bộ ([Apple](https://developer.apple.com/app-store/app-privacy-details/)). Gọn nhất là giữ tên và tuổi trên máy, máy chủ chỉ giữ hình đại diện và tiến độ. `apps/api/wrangler.jsonc` đang bật ghi nhật ký phía Cloudflare; chưa kiểm nhật ký chứa gì.

Phần giấy tờ kỹ thuật gồm: tệp khai báo quyền riêng tư (`PrivacyInfo.xcprivacy`) khai mã `CA92.1` cho plugin Preferences ([Capacitor](https://capacitorjs.com/docs/ios/privacy-manifest)); màn hình khởi động, thiếu thì bị từ chối khi tải lên ([Apple TN3208](https://developer.apple.com/documentation/technotes/tn3208-preparing-your-apps-launch-screen-to-meet-app-store-requirements)); khai về mã hoá ([Apple](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption)); trả lời bộ câu hỏi xếp hạng tuổi mới ([Apple](https://developer.apple.com/news/upcoming-requirements/)).

Về luật, App Store Việt Nam hiện thang 00+, 12+, 16+, 18+ từ 18/06/2026 ([Apple](https://developer.apple.com/news/?id=yrrb45pw)). Luật Bảo vệ dữ liệu cá nhân 91/2025 có hiệu lực từ 01/01/2026 ([LuatVietnam](https://english.luatvietnam.vn/legal-updates/the-latest-law-on-personal-data-protection-and-the-guiding-documents-892-106778-article.html)), và xử lý dữ liệu trẻ nói chung cần cha mẹ đồng ý ([Tilleke](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/)). Nếu bán ở Mỹ còn có luật trẻ em COPPA sửa đổi, hạn tuân thủ 22/04/2026 ([Federal Register](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm)), và luật xác minh tuổi ở Texas từ 04/06/2026 ([Apple](https://developer.apple.com/news/?id=sg176nne)). Việc lưu dữ liệu trên Cloudflare ngoài Việt Nam có kéo theo thủ tục gì không thì chưa kiểm, nên hỏi luật sư.

Thời lượng màn hình không phải yêu cầu của Apple. WHO khuyên trẻ 2 tuổi không quá 1 giờ mỗi ngày ([WHO](https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more)); mức tương tự cho 3 đến 4 tuổi chưa kiểm trên trang đã mở. Gợi ý của người nghiên cứu, không có nguồn: phiên 10 đến 15 phút, kết thúc ở cuối bài bằng màn "nghỉ mắt", không tự chạy bài kế, không phạt đứt chuỗi ngày.

## iPhone và iPad: một bố cục co giãn, nút thật to

**Dùng Capacitor 9 nghĩa là dựng bằng SDK iOS 27, và khi đó không còn cách khoá cỡ cửa sổ trên iPad** ([Apple TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key)). Phụ huynh kéo Vần Vui thành nửa màn hình để vừa xem tin nhắn, giao diện phải chịu được. Tài liệu plugin khoá hướng của Capacitor còn bảo thêm khoá `UIRequiresFullScreen` ([Capacitor](https://capacitorjs.com/docs/apis/screen-orientation)); tài liệu Apple mới hơn cho thấy lời đó đã lỗi thời.

Cỡ cần thử, theo số đo của một trang bên thứ ba ([screens.guide](https://screens.guide/guide)):

| Máy | Cỡ dọc (pt) | Ghi chú |
|---|---|---|
| iPhone SE | 375×667 | Hẹp và thấp nhất |
| iPhone 17, 18 Pro | 402×874 | Chừa trên 62, dưới 34 |
| iPhone 17/18 Pro Max | 440×956 | Ngang chỉ cao 440 |
| iPhone Duo (máy gập), màn ngoài | 466×678 | Lề lệch một bên 84 pt |
| iPad mini | 744×1133 (A17 Pro), 756×1158 (A20 Pro) | |
| iPad A16 | 820×1180 | Máy nên dùng để đo độ mượt |
| iPad Pro 13" | 1032×1376 | |

Lề an toàn của iPad được đo là trên 32, dưới 20, trong khi vài trang khác ghi trên 24 (chưa kiểm). Cỡ màn trong của iPhone Duo các nguồn còn mâu thuẫn (chưa kiểm). Vì vậy đừng ghi cứng số lề nào, và chừa trái phải riêng từng bên. Ba nút cửa sổ ở góc trên trái của iPadOS có thể đè lên nội dung web, và Capacitor không có cách báo cho web biết ([Capacitor 8172](https://github.com/ionic-team/capacitor/issues/8172)). Cách rẻ nhất: thanh trên nằm giữa, không đặt gì ở góc trái.

**Điều hướng:** giữ một thanh chọn 3 đến 5 mục, không làm cột bên kiểu máy tính ([HIG](https://developer.apple.com/design/human-interface-guidelines/tab-bars)). Khi iPhone nằm ngang, chiều cao chỉ còn khoảng 375 đến 440 pt. Có thể dựng thanh chọn thành dải dọc bên phải để tranh cao hơn. Cách này lệch hướng dẫn của Apple, vốn giữ thanh ở đáy. Kính mờ chỉ dùng cho thanh điều khiển, không dùng cho nội dung học ([HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).

**Nút:** Apple lấy 44×44 pt làm mặc định, là mức cho người lớn ([HIG](https://developer.apple.com/design/human-interface-guidelines/accessibility)). Nhóm nghiên cứu khả dụng NN/g khuyên trẻ nhỏ cần **ít nhất 2 cm × 2 cm** ([NN/g, 2018](https://www.nngroup.com/articles/children-ux-physical-development/)). Quy đổi ước tính, 2 cm bằng khoảng 104 pt trên iPad, 121 pt trên iPhone, 128 pt trên iPad mini. Còn 56px trên iPhone chỉ khoảng 9 mm. Đề xuất: nút chơi chính 96 đến 128 pt, mục trên thanh 72 đến 80 pt, 56 pt là sàn. Bé hay tì cổ tay ở mép dưới máy tính bảng ([Sesame](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)), nên thanh chọn phải cách mép và không chứa nút xoá tiến độ.

**Chữ có dấu chồng** như "Ể", "Ặ", "Ộ" cần dòng cao rộng rãi và không được cắt tràn. Chuỗi thử nên có "Ể Ỗ Ặ Ữ ỵ ợ" trên cả hai phông. Không tìm được chuẩn chính thức về cỡ chữ cho trẻ chưa biết đọc.

**Chuyển động và khởi động:** Apple dùng chuyển động kiểu lò xo; lưỡng lự thì không nảy, muốn vui thì nảy nhẹ ([WWDC23](https://developer.apple.com/videos/play/wwdc2023/10158/)). Web làm được bằng `linear()` từ Safari 17.2 ([WebKit](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/)) và chuyển màn bằng View Transitions từ Safari 18 ([WebKit](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/)), nên máy cũ cần đường dự phòng. Tôn trọng "Giảm chuyển động". Màn chờ nên gần giống màn đầu, không chữ không logo ([HIG](https://developer.apple.com/design/human-interface-guidelines/launching)), và chỉ tắt sau khi khung đầu đã vẽ ([Capacitor](https://capacitorjs.com/docs/apis/splash-screen)).

### Giải thưởng chấm sự rõ ràng trước, 3D sau

**Awwwards chấm Thiết kế 40%, Dễ dùng 30%, Sáng tạo 20%, Nội dung 10%** ([Awwwards](https://www.awwwards.com/about-evaluation/)). 3D đẹp mà giật hoặc khó bấm thì khó bù. Webby có tiêu chí riêng cho ứng dụng, gồm điều hướng, thiết kế, chức năng, tương tác và đổi mới ([Webby](https://www.webbyawards.com/judging-criteria/)). Tiêu chí chính thức của FWA không lấy được; danh sách từ trang bên thứ ba là chưa kiểm ([webdesignawards.io](https://www.webdesignawards.io/awards/fwa)). Awwwards và FWA chủ yếu chấm trang web, nên muốn dự phải giữ bản web công khai; ứng dụng hợp với Webby và Apple Design Awards hơn.

Ví dụ gần nhất là Sago Mini Jinja's Garden cho trẻ 3 đến 6 tuổi, thắng Apple Design Award 2026 hạng Tương tác: vuốt đơn giản, không cần đọc, không đồng hồ ([Apple](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)). Sách truyện 3D [My Little Storybook](https://www.awwwards.com/inspiration/my-little-storybook-experimental-and-immersive-children-storybook) của Lusion là tham khảo tốt cho Three.js có giọng kể (không rõ có giải). Không tìm thấy trang 3D giáo dục trẻ em nào đoạt giải ngày của Awwwards trong 2025 đến 2026.

## Kết luận

Việc port là phần dễ; việc khó là biến một trang web thành thứ chịu được bàn tay ba tuổi và một người duyệt khó tính. Phần lớn việc sửa cho iOS cũng làm bản web tốt lên: phông đóng sẵn, một khung 3D dùng chung, nút to, bố cục co giãn. Vì vậy nên làm chúng trước, rồi mới đụng Xcode. Sau đó dựng một bản thử tối thiểu và đo trên iPhone và iPad thật bốn điều: đi qua hết các cảnh 3D nhiều vòng không đen màn, gạt im lặng vẫn có tiếng, gọi điện xong tiếng quay lại, kéo cửa sổ iPad không vỡ giao diện. Trình giả lập không thay được phép đo này.

Nếu bản thử cho thấy 3D không đạt trên máy yếu dù đã dùng chung khung và giảm độ nét, khi đó mới đáng xét Expo hay SwiftUI. Về "3D sáng tạo thêm cho iOS", nghiên cứu lần này không tìm được bằng chứng rằng thêm cảnh giúp bé học; mẫu của các sản phẩm được giải là phản hồi vui khi chạm và sự điềm tĩnh. Các câu còn bỏ ngỏ: hạn mức bộ nhớ thật trên từng máy, chi phí kính mờ đè lên 3D, giọng máy tiếng Việt, và bé 3 đến 6 tuổi thật có chạm trúng không.

## Chỗ trống cần điền

**1. Vần Vui lên iOS để ai dùng?**
A. Chỉ máy nhà: giữ web, thêm lớp ngoại tuyến (PWA).
B. Phụ huynh tìm trên App Store: Capacitor 9.
Khuyến nghị: **B** nếu có ý phát hành; cần tài khoản Apple Developer.

**2. Có vào Kids Category không?** (quyết định này không đảo ngược)
A. Vào Kids, "5 trở xuống".
B. Chỉ để mục Giáo dục; khi đó không được ghi "cho bé", "cho trẻ em" trong phần giới thiệu ([mục 2.3.8](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata)).
Khuyến nghị: **B cho bản thử nội bộ, A khi chính sách và cổng phụ huynh đã xong**, chốt trước lần nộp đầu.

**3. Đồng bộ giữa các máy xử lý thế nào?**
A. Bỏ đồng bộ ở bản iOS đầu tiên; được khai "không thu dữ liệu" nếu không còn gì rời máy.
B. Giữ đồng bộ, tên và tuổi chỉ ở trên máy, tắt mặc định.
C. Giữ nguyên như web.
Khuyến nghị: **A** cho bản đầu, rồi B.

**4. Máy iOS cũ nhất cần hỗ trợ?**
A. iOS 16 (mặc định của Capacitor 9); trên iOS 16, cách chống câm khi gạt im lặng ở trên không có tác dụng.
B. iOS 17; có cách chống câm chuẩn, nhưng phải kiểm một lỗi dựng từng gặp khi nâng mức tối thiểu ([Capacitor 8730](https://github.com/ionic-team/capacitor/issues/8730), đã đóng, chưa rõ bản sửa).
Khuyến nghị: **B**, lùi về A nếu dựng lỗi.

**5. iPhone nằm ngang đặt thanh chọn ở đâu?**
A. Dải dọc bên phải, tranh cao hơn.
B. Ở đáy, đúng hướng dẫn Apple.
Khuyến nghị: **thử cả hai với bé thật**; bắt đầu bằng B vì ít mã hơn.
