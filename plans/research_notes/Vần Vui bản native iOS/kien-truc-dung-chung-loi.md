# Kiến trúc ứng dụng SwiftUI native (iPhone và iPad) dùng chung lõi nghiệp vụ với bản web TypeScript (tính tới 22/12/2026)

## 1. Dùng chung lõi TypeScript với Swift bằng cách nào?

### Takeaway
Nên xuất dữ liệu ra JSON lúc dựng và viết lại phần thuật toán nhỏ bằng Swift, được khoá bằng bộ kiểm thử "vàng" sinh từ bản TypeScript. Chạy gói JS trong JavaScriptCore là phương án dự phòng hoàn toàn khả thi về tốc độ (chỉ khoảng 20 ms khởi động khi đo trên máy Mac M5 Pro không JIT); KMP và Rust buộc phải viết lại cả lõi mà web đang dùng.

### Cited Findings

**Số đo tự thực hiện tại máy (không có URL; phương pháp ghi kèm).**
- Gói lõi có khoảng 11.500 dòng `.ts`. Sau khi bỏ kiểu bằng `module.stripTypeScriptTypes` của Node 24 và ghép thủ công (chưa nén mã), tệp JS nặng 520 KB, nén gzip còn 126 KB. Cách ghép này chỉ để đo, không phải quy trình dựng đề xuất.
- Đo bằng một chương trình Swift dùng `JavaScriptCore` trên Apple M5 Pro, macOS, không có quyền JIT, ba lần chạy: tạo `JSContext` 1,9–5 ms; nạp gói 8,7–12,3 ms; `JSON.stringify` năm bộ dữ liệu lớn (291.992 ký tự) khoảng 1 ms; 1.000 lần gọi `spellSyllable` từ Swift hết 6–8 ms.
- Một vòng lặp số học 30 triệu bước mất khoảng 580–620 ms khi không có JIT và khoảng 101 ms khi ký chương trình với quyền `com.apple.security.cs.allow-jit`, tức chậm khoảng 6 lần ở mã tính toán thuần. Các lời gọi ngắn của lõi gần như không bị ảnh hưởng.
- Lõi hiện chỉ dùng `String.normalize`, regex `\p{L}`, `Date.parse`/`toISOString`; không tìm thấy `Intl`, `setTimeout`, `crypto` hay gói ngoài trong `src`. JavaScriptCore trên hệ thống chạy được toàn bộ.
- Khi gọi `spellSyllable(undefined)`, `exceptionHandler` nhận được `TypeError` kèm số dòng.
- Biên dịch với `-swift-version 6` (SDK iOS 27.3): `JSContext` và `JSValue` không phải `Sendable`; trả `JSValue` ra khỏi một `actor` bị báo lỗi `[#RegionIsolation]`. Lỗi này chỉ hiện ở bước phát SIL, không hiện khi chỉ `-typecheck`.

**JavaScriptCore.**
- `JSContext` có từ iOS 7. — [JSContext](https://developer.apple.com/documentation/javascriptcore/jscontext)
- `exceptionHandler` là khối được gọi khi việc chạy script ném ngoại lệ JavaScript (iOS 7+). — [exceptionHandler](https://developer.apple.com/documentation/javascriptcore/jscontext/exceptionhandler)
- API JavaScriptCore an toàn luồng, nhưng mọi luồng khác dùng chung một `JSVirtualMachine` phải chờ; muốn chạy JS song song thì mỗi luồng cần một máy ảo riêng, và không chuyển được giá trị giữa hai máy ảo. — [JSVirtualMachine](https://developer.apple.com/documentation/javascriptcore/jsvirtualmachine)
- Lucid (bài đăng 01/2019) từng chạy mã JS dùng chung bằng JavaScriptCore trên iOS; việc trộn tài liệu lớn mất 10–30 giây vì JavaScriptCore chạy trong tiến trình ứng dụng và không có JIT. Họ chuyển sang `WKWebView` và nhanh hơn 10–15 lần, đổi lại API bất đồng bộ. — [Lucid, JavaScriptCore 10 months later](https://lucid.co/techblog/2019/01/03/javascriptcore-10-months-later/)
- Social Tables mô tả một ứng dụng iOS thật gom các module dùng chung với web thành một tệp JS, chuyển `console.log` và lỗi ra console Xcode, và chia việc cho nhiều `JSContext` kèm hàng đợi riêng; họ ghi nhận thiết bị cũ có thể chậm hơn cả bậc độ lớn. Đây là bài cũ. — [Using JavaScriptCore in a Production iOS App](https://medium.com/social-tables-tech/using-javascriptcore-in-a-production-ios-app-f09cfcd91fd6)
- Lucid (02/2018) dùng JavaScriptCore để chạy logic đồng bộ viết bằng TypeScript chung cho web, iOS, Android. Bài 2019 ở trên cho thấy họ về sau đã thôi dùng JavaScriptCore trực tiếp. — [Lucid 2018](https://lucid.co/techblog/2018/02/14/javascriptcore-the-holy-grail-of-cross-platform)
- JavaScriptCore không có sẵn `setTimeout`/`setInterval`; phải tự cấp. — [INNOQ](https://www.innoq.com/en/blog/ios-javascriptcore-polyfills/)

**Quy định App Store.**
- Nguyên văn 2.5.2 (bản cập nhật 16/10/2026): ứng dụng phải tự đủ trong gói cài, và không được "download, install, or execute code which introduces or changes features or functionality of the app". Ngoại lệ hẹp dành cho ứng dụng dạy lập trình. — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

**Kotlin Multiplatform và Rust.**
- Kotlin 2.4.0 mới đưa Swift export lên mức Alpha. — [What's new in Kotlin 2.4.0](https://kotlinlang.org/docs/whatsnew24.html)
- UniFFI (Rust) sinh ràng buộc chính thức cho Kotlin, Swift, Python, Ruby; dự án tự đánh giá là dùng được cho sản xuất nhưng còn xa 1.0; phía web cần công cụ bên thứ ba sinh WASM. — [uniffi-rs](https://github.com/mozilla/uniffi-rs)

**Sinh mã Swift từ TypeScript.**
- quicktype có đầu vào TypeScript ở mức thử nghiệm và hướng tới mô hình dữ liệu (kiểu và mã tuần tự hoá), không phải thân hàm. — [quicktype](https://github.com/glideapps/quicktype)

**Cạm bẫy khi viết lại bằng Swift.**
- Swift coi hai `String`/`Character` bằng nhau nếu chúng tương đương chính tắc theo Unicode, còn JavaScript so sánh theo đơn vị mã. — [Swift book: Strings and Characters](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/stringsandcharacters)

### Inferences

| Phương án | Chống lệch luật | Chi phí | Rủi ro chính |
|---|---|---|---|
| (1) JSCore chạy gói JS | Tuyệt đối, cùng một mã | Thấp lúc đầu; cần lớp cầu nối và ánh xạ kiểu sang `Codable` | Kiểu chỉ kiểm lúc chạy; `JSValue` không `Sendable`; thêm bước dựng JS trước Xcode |
| (2) JSON + viết lại Swift + golden test | Mạnh nếu golden phủ đủ đầu vào | Vừa: speller, tones, mastery, một phần rimes/curriculum | Quên sinh lại golden; khác biệt Unicode và ngày giờ |
| (3) KMP hoặc Rust | Tuyệt đối | Rất cao: viết lại lõi TS, đổi cả web và Worker | Thêm chuỗi công cụ lạ; Swift export còn Alpha |
| (4) Sinh mã Swift | Chỉ kiểu dữ liệu | Thấp cho kiểu | Không sinh được thuật toán đáng tin |

- **Khuyến nghị: phương án (2).** Phần lớn lõi là dữ liệu, nên JSON giải quyết phần lớn nguy cơ lệch. Một script Node xuất (a) `content.json` và (b) `golden/*.json` gồm cặp đầu vào–đầu ra của mọi hàm thuật toán trên toàn bộ ngân hàng từ cộng các ca biên; Swift Testing chạy tham số hoá trên golden; CI thất bại nếu xuất lại mà có khác biệt chưa commit.
- Golden test nên so `unicodeScalars` sau khi chuẩn hoá NFC ở cả hai phía, vì `==` của Swift sẽ cho qua khác biệt NFC/NFD mà khoá JSON hoặc tên tệp âm thanh có thể phân biệt. Ngày giờ phải giữ đúng định dạng `toISOString()` (có mili giây, hậu tố Z) nếu dữ liệu được đồng bộ với web.
- Phương án (1) hợp lệ với 2.5.2 khi gói JS nằm trong bundle và không tải mã từ xa; đây là suy luận từ nguyên văn điều khoản. Nếu chọn (1): một `actor` sở hữu `JSContext`, chỉ trả ra kiểu `Sendable` (giải mã từ chuỗi JSON), luôn đặt `exceptionHandler` và biến nó thành `throws`.
- Có thể giữ (1) làm "trọng tài" trong kiểm thử: target test nạp gói JS và so trực tiếp với bản Swift trên đầu vào ngẫu nhiên, không đưa vào bản phát hành.
- Trường hợp của Lucid là tải nặng; lõi này chỉ xử lý chuỗi ngắn nên không gặp giới hạn đó ở mức tương tự.

### Gaps
- Chưa đo trên iPhone/iPad thật (nhất là chip cũ). Con số trên chip A-series đời cũ sẽ cao hơn, mức độ chưa kiểm.
- Không tìm được bài kỹ thuật 2024–2026 của một công ty lớn về việc dùng JavaScriptCore chia sẻ lõi; các bài tìm được đều cũ.
- Không tìm được phát biểu chính thức của Apple nói riêng rằng mã JS đóng gói sẵn chạy bằng JavaScriptCore được chấp nhận.
- Tài liệu Apple chính thức nói rõ "không JIT cho JSContext trong ứng dụng" chưa tìm được; kết luận dựa trên bài của Lucid (dẫn lời kỹ sư WebKit) và phép đo trên macOS.

## 2. Lưu tiến độ học của trẻ ở đâu?

### Takeaway
Với dữ liệu nhỏ và cần giống hệt định dạng web, một tệp JSON `Codable` có số phiên bản trong Application Support, ghi nguyên tử, do một `actor` quản lý là lựa chọn đơn giản và ít rủi ro nhất; `UserDefaults` chỉ dành cho tuỳ chọn. Nhóm Kids Category không cấm CloudKit bằng văn bản, nhưng đồng bộ đám mây chưa nên làm ở bản đầu.

### Cited Findings
- SwiftData (`ModelContainer`) yêu cầu iOS 17. — [ModelContainer](https://developer.apple.com/documentation/swiftdata/modelcontainer)
- Năm 2025 SwiftData thêm kế thừa mô hình; năm 2026 thêm truy vấn chia mục (`sectionBy`), thuộc tính `.codable`, `ResultsObserver`, `HistoryObserver`. — [SwiftData updates](https://developer.apple.com/documentation/updates/swiftdata)
- Ghi chú iOS 27 chỉ liệt kê một lỗi SwiftData đã sửa: khoá chết ở `@Query` khi lưu `ModelContext` trên actor nền trong lúc lên lịch task mới cho `ModelActor`. — [iOS & iPadOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- Diễn đàn nhà phát triển có các báo cáo sập khi di trú tuỳ chỉnh, chủ yếu thời iOS 17–18: sập giữa `willMigrate` và `didMigrate` khi có quan hệ ([779790](https://developer.apple.com/forums/thread/779790)), sập với `MigrationPlan` ([758275](https://developer.apple.com/forums/thread/758275)), sập sau khi đổi `ModelContainer` ([794029](https://developer.apple.com/forums/thread/794029)). Đây là báo cáo của người dùng, không phải xác nhận của Apple.
- Đồng bộ tự động của SwiftData qua CloudKit cần thêm capability iCloud và Background Modes (thông báo từ xa), không hỗ trợ ràng buộc duy nhất, mọi quan hệ phải tuỳ chọn, và lược đồ CloudKit chỉ được thêm, không được bớt. — [Syncing model data across a person's devices](https://developer.apple.com/documentation/swiftdata/syncing-model-data-across-a-persons-devices)
- iCloud Backup mặc định bỏ qua `tmp` và `Library/Caches` vì hệ thống có thể xoá; không nên đặt dữ liệu không tái tạo được ở đó. — [Optimizing your app's data for iCloud Backup](https://developer.apple.com/documentation/foundation/optimizing-your-app-s-data-for-icloud-backup)
- Guideline 1.3 (Kids Category): không liên kết ra ngoài hay mua hàng nếu không sau cổng phụ huynh; không gửi thông tin định danh hay thông tin thiết bị cho bên thứ ba; không nên có phân tích hay quảng cáo bên thứ ba. Đoạn này không nhắc CloudKit. — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Guideline 5.1.4: ứng dụng Kids Category phải có chính sách quyền riêng tư và tuân thủ luật về dữ liệu trẻ em; cổng phụ huynh không đồng nghĩa với sự đồng ý của cha mẹ theo luật. Điều cấm lưu thông tin trong iCloud ở 5.1.3 chỉ áp dụng cho dữ liệu sức khoẻ. — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- `UserDefaults` thuộc nhóm "required reason API"; lý do `CA92.1` dành cho dữ liệu do chính ứng dụng ghi và đọc, phải khai trong `PrivacyInfo.xcprivacy`. — [Describing use of required reason API](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api), [NSPrivacyAccessedAPITypeReasons](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacyaccessedapitypes/nsprivacyaccessedapitypereasons)
- GRDB là thư viện SQLite bên thứ ba. — [GRDB.swift](https://github.com/groue/GRDB.swift)

### Inferences

| Lựa chọn | Hợp khi | Nhận xét cho ứng dụng này |
|---|---|---|
| `UserDefaults` | Vài tuỳ chọn nhỏ | Dùng cho âm lượng, giọng vùng miền; không để tiến độ học |
| Tệp JSON `Codable` | Vài trăm đến vài nghìn bản ghi, đọc hết vào bộ nhớ | Đề xuất: đúng hình dạng DTO của web, di trú bằng mã thuần có kiểm thử, không phụ thuộc ngoài |
| SwiftData | Cần truy vấn, quan hệ, `@Query`, CloudKit | Chi phí di trú và ràng buộc lược đồ cao hơn lợi ích ở cỡ này |
| GRDB | Cần SQL, hiệu năng, kiểm soát | Trái ưu tiên không thêm thư viện |

- Thiết kế đề xuất: protocol `ProgressStore`; hiện thực `actor` ghi `Data.write(options: .atomic)` vào Application Support (được sao lưu), trường `schemaVersion`, giữ một bản `.bak`, và không xoá tệp hỏng khi giải mã thất bại. Nhờ protocol, có thể thay bằng SwiftData về sau.
- Vì sao lưu iCloud của thiết bị đã bao gồm tệp này, chuyển sang máy mới vẫn giữ tiến độ mà không cần CloudKit.
- Nếu sau này đồng bộ giữa các thiết bị, CloudKit cơ sở dữ liệu riêng tư không gửi dữ liệu tới bên thứ ba ngoài Apple; việc nó có phù hợp 1.3/5.1.4 và luật địa phương hay không là câu hỏi pháp lý, chưa kiểm.

### Gaps
- Không có danh sách chính thức, đầy đủ các lỗi di trú SwiftData còn mở tới iOS 27.3; tìm kiếm không ra báo cáo nào riêng cho iOS 27.
- Chưa rà ghi chú phát hành các bản iOS 26.1–26.x và 27.3 về SwiftData. Ghi chú iOS 26.0 không có mục riêng cho SwiftData.

## 3. Kiến trúc SwiftUI, Observation và Swift 6 concurrency

### Takeaway
Với ứng dụng cỡ vừa: `@Observable` cộng view mỏng ("MV", thêm view model chỉ khi màn hình có logic phiên học), lõi nghiệp vụ nằm trong Swift Package cục bộ không phụ thuộc SwiftUI, và chưa cần TCA. Target ứng dụng nên mặc định `MainActor`; package lõi để `nonisolated` với kiểu `Sendable`.

### Cited Findings
- `@Observable` yêu cầu iOS 17. — [Observable()](https://developer.apple.com/documentation/observation/observable())
- Swift 6.2 cho phép cô lập mặc định vào main actor (cờ `-default-isolation MainActor`), thêm `@concurrent` để đánh dấu mã được chạy song song, và cho hàm `async` chạy trong ngữ cảnh của bên gọi. Đây là tuỳ chọn, không phải mặc định của ngôn ngữ. — [Swift 6.2 Released](https://www.swift.org/blog/swift-6-2-released/)
- Xcode 27 kèm Swift 6.4, yêu cầu macOS Tahoe 26.6 trở lên; bản 27.3 cũng dùng Swift 6.4. — [Xcode 27](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes), [Xcode 27.3](https://developer.apple.com/documentation/xcode-release-notes/xcode-27_3-release-notes)
- Xcode 27 đổi `@State` thành macro, không còn tính lại biểu thức khởi tạo mỗi lần view được tạo lại; hành vi này back-deploy tới iOS 17. Một số mã không còn biên dịch: vừa gán giá trị mặc định vừa gán lại trong `init`, dựa vào `init` tự sinh từ extension, hoặc ghép `@State` với property wrapper khác. — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- TCA đang ở dòng 1.x (bản 1.27.1 phát hành 21/12/2026) và là thư viện bên thứ ba. — [swift-composable-architecture releases](https://github.com/pointfreeco/swift-composable-architecture/releases)
- Cuộc tranh luận MVVM/TCA/MV chủ yếu là ý kiến người thực hành; một bài so sánh cùng một ứng dụng viết theo sáu kiến trúc. — [One SwiftUI App, Six Architectures](https://yaacoub.github.io/articles/swift-tip/one-swiftui-app-six-architectures)
- Ý kiến cộng đồng về bật mặc định `MainActor` còn khác nhau. — [Donny Wals](https://www.donnywals.com/should-you-opt-in-to-swift-6-2s-main-actor-isolation/)

### Inferences
- Module đề xuất trong một package cục bộ: `PhonicsCore` (kiểu, speller, tones, mastery; chỉ Foundation), `ContentKit` (giải mã `content.json`), `ProgressKit` (lưu trữ), `DesignSystem` (token, phông, component), và target ứng dụng chứa các feature cùng điều hướng. Tách mỗi feature thành module riêng là dư thừa ở cỡ này.
- `PhonicsCore` có thể `swift test` trên macOS mà không cần giả lập, nên vòng golden test rất nhanh.
- Cấu hình: target ứng dụng và `DesignSystem` đặt `defaultIsolation(MainActor)` kèm approachable concurrency; package lõi giữ `nonisolated`, struct `Sendable`; `actor` cho lưu trữ và âm thanh (nếu cần); `@concurrent` cho việc giải mã tệp lớn.
- Trạng thái phiên bài học nên là reducer thuần (enum trạng thái và sự kiện) bên trong một lớp `@Observable`; đạt được tính kiểm thử của TCA mà không cần thư viện.
- Mục tiêu triển khai tối thiểu đề xuất là iOS 18 (có `Tab` và `sidebarAdaptable`); API iOS 26/27 bọc bằng `if #available`.

### Gaps
- Không có khuyến nghị kiến trúc chính thức của Apple chọn giữa MVVM, TCA hay MV.
- Tên chính xác của thiết lập `defaultIsolation` trong `Package.swift` chưa mở tài liệu PackageDescription để kiểm.

## 4. Điều hướng một mã cho iPhone và iPad; iOS 27 thay đổi gì

### Takeaway
Dùng `TabView` kiểu `.sidebarAdaptable` cho các đích chính, `NavigationStack` trong mỗi tab, và chỉ dùng `NavigationSplitView` cho màn hình thật sự dạng danh sách–chi tiết (như góc phụ huynh). Từ iOS 27, mọi ứng dụng phải chịu được đổi kích thước liên tục trên iPad, iPhone Mirroring và iPhone Duo; bố cục theo kích thước thực tế chứ không theo tên máy.

### Cited Findings
- `.sidebarAdaptable` và `Tab`: iOS 18. `NavigationStack`, `NavigationSplitView`, `ViewThatFits`, `onGeometryChange`: iOS 16. `containerRelativeFrame`: iOS 17. `onInteractiveResizeChange`: iOS 26. `ArrangementView`: iOS 27.1. — [sidebarAdaptable](https://developer.apple.com/documentation/swiftui/tabviewstyle/sidebaradaptable), [Tab](https://developer.apple.com/documentation/swiftui/tab), [NavigationStack](https://developer.apple.com/documentation/swiftui/navigationstack), [NavigationSplitView](https://developer.apple.com/documentation/swiftui/navigationsplitview), [ViewThatFits](https://developer.apple.com/documentation/swiftui/viewthatfits), [onGeometryChange](https://developer.apple.com/documentation/swiftui/view/ongeometrychange(for:of:action:)), [containerRelativeFrame](https://developer.apple.com/documentation/swiftui/view/containerrelativeframe(_:alignment:)), [onInteractiveResizeChange](https://developer.apple.com/documentation/swiftui/view/oninteractiveresizechange(_:)), [ArrangementView](https://developer.apple.com/documentation/swiftui/arrangementview)
- Với `sidebarAdaptable`, iPadOS hiện thanh tab trên cùng có thể chuyển thành sidebar, còn ở độ rộng compact là thanh tab dưới đáy; `TabSection` tạo phân cấp phụ. — [Enhancing your app's content with tab navigation](https://developer.apple.com/documentation/swiftui/enhancing-your-app-content-with-tab-navigation)
- `UIRequiresFullScreen` bị ngừng hỗ trợ từ iPadOS 26. Từ iOS/iPadOS 27 (dựng bằng SDK 27), khoá này không còn giúp thoát việc đổi kích thước; hệ thống đổi kích thước theo kiểu rời rạc. Apple khuyên hỗ trợ mọi hướng xoay, bỏ khoá này và bắt buộc có launch screen. — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key)
- Ứng dụng dựng bằng SDK 27 bắt buộc có launch screen, nếu không sẽ bị App Store từ chối; bắt buộc dùng vòng đời theo scene, nếu không sẽ không khởi chạy. — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- iOS 27 đã sửa lỗi để hướng xoay được hỗ trợ không còn là điều kiện cho việc đổi kích thước liên tục trên iPad. — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- WWDC26: trên iOS 27, ứng dụng iPhone trở nên đổi kích thước được; Live Preview của Xcode 27 có tay nắm đổi kích thước. — [What's new in SwiftUI, WWDC26](https://developer.apple.com/videos/play/wwdc2026/269/), [Modernize your UIKit app](https://developer.apple.com/videos/play/wwdc2026/278/)
- Thay đổi SwiftUI đáng chú ý ở SDK 27: `TabView` bắt buộc selection trỏ tới tab đang hiện (chọn tab ẩn có thể gây sập); `controlSize`, `buttonSizing`, `ButtonBorderShape`… được đặt lại mặc định trong sheet và popover; `toolbarMinimizationBehavior` thay `toolbarMinimizeBehavior`; đã sửa lỗi `containerRelativeFrame` tính sai safe area trên trục không cuộn; có `concentricCornerRadii` trên `GeometryProxy`. — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- API mới tháng 6/2026: kéo-thả sắp xếp `reorderable()`, `swipeActions` ngoài `List`, `visibilityPriority`, `ToolbarOverflowMenu`, `TabRole.prominent`. Tháng 9/2026 (iPhone Duo): `ArrangementView`, `ReservedRegion`, `onHingeChange`, `toolbarVerticalEdge`. — [SwiftUI updates](https://developer.apple.com/documentation/updates/swiftui)
- iPhone Duo vẫn tôn trọng `UIRequiresFullScreen` nhưng ứng dụng vẫn đổi kích thước khi gập/mở. — [Prepare your app for iPhone Duo](https://developer.apple.com/videos/play/tech-talks/111461/)
- Từ iOS 27.1, lề mặc định của `UIView` bằng 0. — [iOS 27.2 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27_2-release-notes)

### Inferences
- Gốc điều hướng: `TabView(selection:)` với 3–4 đích (bản đồ học, vườn chữ, góc đọc, phụ huynh). Trẻ 3–6 tuổi khó dùng sidebar, nên có thể giữ sidebar làm tuỳ chọn và đặt bài học toàn màn hình bằng `fullScreenCover`.
- Đường dẫn điều hướng và trạng thái bài học phải nằm ngoài view bị thay theo size class để không mất khi đổi kích thước hoặc gập máy.
- Dùng `ViewThatFits`, `Grid`/`LazyVGrid(.adaptive)` và `onGeometryChange`; không dùng `UIScreen.main.bounds` hay `userInterfaceIdiom` để quyết định bố cục.
- Ma trận thử tối thiểu: iPhone nhỏ dọc và ngang, iPad dọc và ngang, cửa sổ hẹp khoảng 1/3 iPad, và iPhone Duo gập/mở.

### Gaps
- Chưa xem trực tiếp video WWDC26 và Tech Talk; các ý dẫn từ đó lấy qua bản tóm tắt tìm kiếm, riêng phần `UIRequiresFullScreen` đã đối chiếu với TN3192.
- Chưa rà riêng ghi chú iOS 27.3; trang ghi chú iOS 27.1 trả về 404 ở đường dẫn đã thử.
- Yêu cầu chính xác về thời điểm App Store bắt buộc SDK 27 chưa kiểm.

## 5. Tổ chức dự án, tài nguyên lớn và kiểm thử

### Takeaway
Giữ XcodeGen, khai báo âm thanh bằng folder reference (`type: folder`), đóng gói 143 MB ngay trong ứng dụng, không dùng On-Demand Resources (đã bị ngừng) và chưa cần Background Assets. Kiểm thử bằng Swift Testing cho lõi, XCUITest kèm `performAccessibilityAudit` cho giao diện; kiểm ảnh chụp là tuỳ chọn, chỉ ở target test.

### Cited Findings
- XcodeGen có các kiểu nguồn `group`, `folder` (folder reference) và `syncedFolder` (thư mục đồng bộ Xcode 16, cần `projectFormat` `xcode16_0` trở lên). — [ProjectSpec](https://github.com/yonaskolb/XcodeGen/blob/master/Docs/ProjectSpec.md)
- Bản XcodeGen mới nhất là 2.49.1 (10/12/2026); máy đang có 2.45.4 (kiểm bằng `xcodegen --version`). — [XcodeGen releases](https://github.com/yonaskolb/XcodeGen/releases)
- Trong Xcode, "folder" là thư mục hệ thống được tham chiếu và nội dung tự được đưa vào dự án; "group" là tập hợp trong Project navigator. — [Managing files and folders](https://developer.apple.com/documentation/xcode/managing-files-and-folders-in-your-xcode-project)
- Tuist là công cụ bên thứ ba sinh dự án bằng manifest Swift; kho dùng giấy phép MIT, trừ thư mục `server/`, `kura/`, `atlas/` theo MPL 2.0. — [tuist/tuist](https://github.com/tuist/tuist)
- On-Demand Resources và `NSBundleResourceRequest` bị ngừng dùng từ iOS 27; thay bằng Background Assets. — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- Background Assets quản lý tải gói tài nguyên (tự lưu trữ hoặc Apple lưu trữ), cần extension tải nền khi dùng bản quản lý; `AssetPackManager` yêu cầu iOS 26. — [Background Assets](https://developer.apple.com/documentation/backgroundassets), [AssetPackManager](https://developer.apple.com/documentation/backgroundassets/assetpackmanager)
- Giới hạn kích thước chưa nén cho ứng dụng iOS 9+ là 4 GB; tệp thực thi tối đa 500 MB. — [Maximum build file sizes](https://developer.apple.com/help/app-store-connect/reference/app-uploads/maximum-build-file-sizes)
- Mặc định người dùng được hỏi trước khi tải ứng dụng trên 200 MB qua mạng di động (nguồn báo chí về iOS 13). — [9to5Mac](https://9to5mac.com/2019/06/03/ios-13-removes-200-mb-file-size-limit-for-app-downloads-over-cellular/)
- Từ Xcode 27.3 có thể viết kiểm thử giao diện bằng Swift Testing và `XCUIAutomation`; `XCUIAutomation` đặt được góc bản lề iPhone Duo bằng `XCUIHinge`. — [Xcode 27.3 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27_3-release-notes)
- Xcode 27 thêm `XCUIVoiceOverService` để kiểm hành vi VoiceOver, thiết lập tương tác giữa Swift Testing và XCTest trong test plan, và cải thiện hiệu năng kiểm thử tham số hoá lớn. — [Xcode 27 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)
- `performAccessibilityAudit(for:_:)` yêu cầu iOS 17. — [performAccessibilityAudit](https://developer.apple.com/documentation/xcuiautomation/xcuiapplication/performaccessibilityaudit(for:_:))
- Swift Testing cung cấp `@Test` và `#expect`. — [Testing](https://developer.apple.com/documentation/testing)
- swift-snapshot-testing giấy phép MIT, hỗ trợ Swift Testing; ảnh phải so trên đúng loại giả lập đã tạo ảnh chuẩn. — [swift-snapshot-testing](https://github.com/pointfreeco/swift-snapshot-testing)
- Bản mới nhất là 1.19.7 (21/10/2026), hỗ trợ iOS 13+; gói kéo theo phụ thuộc `swift-custom-dump` và `swift-syntax` cho một số sản phẩm. — [releases](https://github.com/pointfreeco/swift-snapshot-testing/releases), [Package.swift](https://github.com/pointfreeco/swift-snapshot-testing/blob/main/Package.swift)
- `xcresulttool` trên máy (phiên bản 25504) có `get test-results` với các lệnh con `summary`, `tests`, `test-details`, `activities`, `insights`, `metrics` (kiểm bằng `--help` tại máy, không có URL).

### Inferences
- Đề xuất XcodeGen với `.xcodeproj` không commit, mã ứng dụng dùng `syncedFolder` hoặc `group`, âm thanh và ảnh lớn dùng `type: folder` để giữ cấu trúc đường dẫn giống web. Trỏ folder reference thẳng vào thư mục âm thanh của web để không nhân đôi 143 MB trong git.
- 143 MB thấp xa giới hạn 4 GB, và ứng dụng phải chạy ngoại tuyến ngay từ lần đầu, nên đóng gói trong bundle là đúng. Theo dõi kích thước tải sau khi nén; nếu vượt khoảng 200 MB thì cân nhắc nén lại âm thanh trước khi nghĩ tới Background Assets.
- Lệnh mẫu: `xcodebuild test -scheme <Scheme> -destination 'platform=iOS Simulator,name=<tên máy>' -resultBundlePath out.xcresult`, rồi `xcrun xcresulttool get test-results summary --path out.xcresult`. Cú pháp `--path` chưa chạy thử trên một gói kết quả thật.
- Kiểm ảnh chụp: nếu giữ nguyên tắc không thư viện ngoài, dùng `XCTAttachment`/`Attachment` ảnh chụp để người xem duyệt; nếu cần so tự động, swift-snapshot-testing chỉ liên kết vào target test nên không vào bản phát hành, và phải ghim một mẫu giả lập cùng phiên bản iOS.
- `performAccessibilityAudit` nên chạy trên mọi màn hình ở cả iPhone và iPad; nó không thay được việc thử VoiceOver và Dynamic Type thủ công.

### Gaps
- Chưa kiểm cách XcodeGen 2.45.4 xử lý `syncedFolder` trên Xcode 27.3, và chưa rà thay đổi 2.45.4→2.49.1.
- Chưa rà phiên bản CLI Tuist mới nhất và khả năng tương thích Xcode 27.
- Không tìm thấy trang Apple nêu ngưỡng 200 MB hiện hành.

## 6. Chia sẻ bộ nhận diện giữa web và native

### Takeaway
Dùng một tệp token JSON theo định dạng DTCG làm nguồn duy nhất và một script Node ngắn sinh ra cả biến CSS lẫn Swift; chưa cần Style Dictionary. Playpen Sans và Andika đều theo OFL và có bộ ký tự tiếng Việt, nhúng được vào ứng dụng kèm văn bản giấy phép.

### Cited Findings
- Design Tokens Community Group công bố bản ổn định đầu tiên 2025.10 ngày 28/10/2025; đây là báo cáo của Community Group, không phải khuyến nghị W3C. — [Thông báo](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/), [Format Module 2025.10](https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/)
- Thông báo của DTCG nêu Style Dictionary, Tokens Studio và Terrazzo là các công cụ đã có hiện thực tham chiếu. — [Thông báo](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)
- Playpen Sans: giấy phép OFL, có subset `vietnamese`, là phông biến thiên theo trọng lượng (`PlaypenSans[wght].ttf`). — [METADATA.pb](https://github.com/google/fonts/blob/main/ofl/playpensans/METADATA.pb), [OFL.txt](https://github.com/google/fonts/blob/main/ofl/playpensans/OFL.txt)
- Andika: giấy phép OFL 1.1, có subset `vietnamese`, có Regular/Italic/Bold/BoldItalic; "Andika" và "SIL" là Reserved Font Names. — [METADATA.pb](https://github.com/google/fonts/blob/main/ofl/andika/METADATA.pb), [OFL.txt](https://github.com/google/fonts/blob/main/ofl/andika/OFL.txt)

### Inferences
- `tokens.json` (màu sáng/tối, bán kính, khoảng cách, cỡ chữ) → script sinh `tokens.css` cho `@theme` của Tailwind v4 và `Tokens.swift` hoặc asset catalog cho SwiftUI; CI kiểm tệp sinh không bị lệch. Màu viết bằng `oklch` trong CSS phải được chuyển sang sRGB hoặc Display P3 khi sinh Swift.
- Bán kính và bóng đổ nên chuyển theo ý đồ, không theo số tuyệt đối, vì điều khiển native (Liquid Glass từ iOS 26) có hình dạng riêng.
- Phông: thêm tệp TTF, khai báo `UIAppFonts`, gọi `Font.custom(_:size:relativeTo:)` để Dynamic Type hoạt động. Dùng tệp gốc không sửa và không subset lại sẽ tránh được ràng buộc đổi tên; kèm `OFL.txt` trong màn hình giấy phép đặt sau cổng phụ huynh.
- Phông biến thiên trong SwiftUI có thể khó chọn đúng trọng lượng; nên thử sớm với dấu tiếng Việt chồng (ví dụ "ễ", "ặ") để không bị cắt đỉnh, hoặc dùng các bản tĩnh.

### Gaps
- Chưa thử nhúng và hiển thị hai phông trên giả lập.
- Một số nguồn ở các mục trên chỉ được đọc qua bản tóm tắt kết quả tìm kiếm, chưa mở toàn văn: các luồng diễn đàn 758275, 779790, 794029; bài Social Tables, Lucid 2018, INNOQ; quicktype; bài sáu kiến trúc; Donny Wals; 9to5Mac; thông báo DTCG. Nên mở lại trước khi trích trong báo cáo cuối.
- Chưa kiểm chi tiết đầu ra Swift của Style Dictionary bản hiện hành và mức độ hỗ trợ DTCG 2025.10 của nó.
