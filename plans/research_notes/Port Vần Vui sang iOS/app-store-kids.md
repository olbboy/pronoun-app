# Yêu cầu App Store cho app giáo dục trẻ 3–6 tuổi (Kids Category, bọc bằng Capacitor)

Ngày truy cập mọi nguồn: **2026-12-22** (giờ Asia/Saigon). Bản App Review Guidelines đang đọc ghi "Last Updated: October 16, 2026".

Quy ước:
- Guideline được **diễn đạt lại sát nghĩa**, không chép nguyên văn (giới hạn bản quyền: chỉ trích một câu ngắn). Muốn có chữ chính xác, mở URL và tìm theo số mục.
- "chưa kiểm" = chỉ thấy qua tóm tắt tìm kiếm, hoặc không mở được nguồn gốc.

**Ba điểm cần xử lý trước (phát hiện khi đối chiếu mã nguồn):**
1. `apps/web/index.html` (dòng 18–21) đang nạp Andika và Playpen Sans từ `fonts.googleapis.com` / `fonts.gstatic.com`.
2. Đồng bộ **không hẳn ẩn danh**: `packages/shared-contracts/src/index.ts` và `apps/api/migrations/0001_initial.sql` cho thấy máy chủ lưu `display_name` (câu báo lỗi là "Bé tên là gì nhỉ?"), `age_years` (3–6), `sync_code`, tiến độ học.
3. `apps/api/wrangler.jsonc` bật `observability` (log phía Cloudflare). Chưa kiểm log chứa những gì.

## 1. Guideline 1.3, 5.1.4, 4.2, 2.5.6, 4.7, 5.1.1/5.1.2 nói gì

### Takeaway
Kids Category cấm link ra ngoài, mua hàng và thứ gây xao nhãng (trừ khi nằm sau cổng phụ huynh), cấm gửi dữ liệu định danh hoặc thông tin thiết bị cho bên thứ ba, và bắt buộc có chính sách quyền riêng tư. Rủi ro lớn thứ hai là 4.2: một web app bọc lại phải cho cảm giác là app thật.

### Cited Findings
- **1.3**: link ra ngoài, cơ hội mua và xao nhãng chỉ được đặt trong khu vực sau parental gate. Đã vào Kids thì các bản cập nhật sau vẫn phải theo, kể cả khi bỏ chọn category. App Kids "may not send personally identifiable information or device information to third parties". Không nên có analytics hay quảng cáo bên thứ ba; ngoại lệ hẹp cho analytics không thu IDFA, thông tin định danh, vị trí, thiết bị, và cho quảng cáo ngữ cảnh có người duyệt. — [Guidelines 1.3](https://developer.apple.com/app-store/review/guidelines/#kids-category)
- **5.1.4(a)**: phải tuân COPPA, GDPR và luật áp dụng. Chỉ được hỏi ngày sinh và liên hệ phụ huynh để tuân luật, và app vẫn phải dùng được ở mọi độ tuổi. **5.1.4(b)**: app Kids, hoặc app thu thập hay có khả năng chia sẻ thông tin cá nhân của trẻ, phải có chính sách quyền riêng tư và tuân luật trẻ em. Parental gate nói chung **không** thay cho sự đồng ý của phụ huynh theo luật. — [Guidelines 5.1.4](https://developer.apple.com/app-store/review/guidelines/#kids)
- **5.1.1(i)**: link chính sách quyền riêng tư cả trong App Store Connect lẫn trong app; nêu dữ liệu gì, thu thế nào, dùng làm gì, bên thứ ba bảo vệ tương đương, thời hạn lưu, cách xóa và rút đồng ý. **(ii)**: thu dữ liệu người dùng hoặc sử dụng thì phải được đồng ý, **kể cả dữ liệu coi là ẩn danh**, và phải có cách rút dễ dàng. **(iii)**: tối thiểu hóa dữ liệu. **(v)**: không có tính năng tài khoản đáng kể thì không bắt đăng nhập; có tạo tài khoản thì phải xóa được trong app; không bắt nhập thông tin cá nhân nếu không liên quan trực tiếp chức năng lõi. — [Guidelines 5.1.1](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage)
- **5.1.2**: không dùng hay chia sẻ dữ liệu cá nhân khi chưa được phép (kể cả với AI bên thứ ba); tracking phải qua ATT; không tái sử dụng sai mục đích; không cố định danh lại dữ liệu ẩn danh. — [Guidelines 5.1.2](https://developer.apple.com/app-store/review/guidelines/#data-use-and-sharing)
- **4.2**: app phải có tính năng, nội dung, giao diện vượt khỏi một website đóng gói lại, và có giá trị sử dụng hoặc giải trí lâu dài. **4.2.3(ii)**: nếu cần tải thêm tài nguyên ở lần mở đầu thì phải báo dung lượng và hỏi trước. — [Guidelines 4.2](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality)
- **2.5.6**: app duyệt web phải dùng WebKit (có entitlement riêng cho EU, Nhật). **2.5.2**: app tự chứa trong bundle, không tải hay chạy code làm đổi tính năng. — [Guidelines](https://developer.apple.com/app-store/review/guidelines/#software-requirements)
- **4.7**: áp cho mini app, mini game, chatbot, plug-in không nhúng trong binary. — [Guidelines 4.7](https://developer.apple.com/app-store/review/guidelines/#third-party-software)
- **2.3.8**: metadata phải phù hợp 4+; các cụm như "For Kids", "For Children" chỉ dành cho Kids Category. — [Guidelines 2.3.8](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata)
- Kids Category: chọn một trong ba dải tuổi "5 and under", "6-8", "9-11". — [Apple Kids](https://developer.apple.com/app-store/kids-apps/)
- "Made for Kids" chỉ chọn được khi rating tính ra là 4+ hoặc 9+; **đã được duyệt thì không đổi lại được**; app Kids không phát hành trên visionOS. — [Set an app age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating)

### Inferences
- 3–6 tuổi vắt qua hai dải; nên chọn **"5 and under"**.
- 4.7 không liên quan nếu toàn bộ nội dung nằm trong bundle. 2.5.6 tự thỏa vì Capacitor trên iOS dùng WKWebView.
- Cách vượt 4.2 (suy luận, Apple không công bố công thức): đóng gói toàn bộ HTML/JS/font/audio/hình vào binary; **không** trỏ `server.url` về website; chạy đủ ở chế độ máy bay; bỏ mọi dấu vết web (banner "cài PWA", thanh địa chỉ, chọn chữ, phóng to bằng hai ngón, hiệu ứng tap, trang lỗi mạng); thêm cảm giác native (haptics, launch screen, safe area, xử lý ngắt âm thanh); ghi trong Review Notes rằng app học offline, có lộ trình 5 chặng và ôn tập SRS. Thêm vài API native cho có thì không bảo đảm.
- Checklist:
  - [ ] Không `<a href>` ra ngoài, không `window.open`, không `mailto:` ngoài khu phụ huynh (grep sơ bộ `apps/web/src` không thấy).
  - [ ] Đồng bộ **tắt mặc định**; phụ huynh bật sau cổng, có màn đồng ý, nút tắt và nút "Xóa dữ liệu trên máy chủ".
  - [ ] Chính sách quyền riêng tư (tiếng Việt, có bản tiếng Anh) mở được trong khu phụ huynh và có URL trên App Store Connect.
  - [ ] Không chữ "Cho bé/Cho trẻ em/For Kids" trong metadata nếu không chọn Kids.

### Gaps
- Các thread diễn đàn cho thấy app bọc web bị từ chối 4.2 dù có thêm tính năng native ([thread 835422](https://developer.apple.com/forums/thread/835422), [thread 812889](https://developer.apple.com/forums/thread/812889), chưa kiểm). Không tìm được xác nhận đáng tin về một app Capacitor được duyệt nhờ đúng một công thức.
- Ngày từng sửa đổi guideline trong 2025–2026 (ví dụ câu về AI bên thứ ba ở 5.1.2(i)): chưa kiểm.

## 2. Thay đổi 2025–2026: age rating, Declared Age Range, luật các bang, COPPA

### Takeaway
Thang tuổi mới 4+/9+/13+/16+/18+ đã áp dụng; Việt Nam có thang riêng 00+/12+/16+/18+ từ 18/06/2026. Luật xác minh tuổi của Texas đang có hiệu lực; COPPA sửa đổi đã tới hạn tuân thủ ngày 22/04/2026.

### Cited Findings
- Từ 31/01/2026 phải trả lời bộ câu hỏi age rating mới, nếu không việc nộp bản cập nhật bị gián đoạn. Từ 28/04/2026 phải build bằng Xcode 26 và SDK 26 trở lên; từ 09/09/2026 phải target iOS 13 trở lên. — [Upcoming Requirements](https://developer.apple.com/news/upcoming-requirements/)
- Từ 18/06/2026, App Store Việt Nam hiện rating riêng theo Điều 38 Nghị định 147: 00+, 12+, 16+, 18+, tính từ bộ câu hỏi. — [Apple news 21/05/2026](https://developer.apple.com/news/?id=yrrb45pw)
- Texas SB2420: từ 04/06/2026, tài khoản Apple mới tại Texas chịu xác minh tuổi và cần phụ huynh đồng ý (dưới 18) cho tải app, mua hàng, thay đổi đáng kể. Công cụ: Declared Age Range API, Significant Change API (PermissionKit), thuộc tính age rating trong StoreKit, server notification khi phụ huynh rút đồng ý. Developer tự quyết thế nào là thay đổi đáng kể. — [Apple news 03/06/2026](https://developer.apple.com/news/?id=sg176nne)
- Đổi age rating được Texas coi là thay đổi đáng kể. — [Apple news 04/11/2025](https://developer.apple.com/news/?id=2ezb6jhj)
- Apple công bố chia sẻ age category cho tài khoản mới ở Utah từ 06/05/2026 và Louisiana từ 01/07/2026; Brazil, Úc, Singapore cũng có cơ chế riêng. — [Apple news 24/02/2026](https://developer.apple.com/news/?id=f5zj08ey)
- Utah HB 498 (18/03/2026) lùi hiệu lực luật sang **06/05/2027** và bỏ quyền thực thi của Tổng chưởng lý, chỉ còn quyền kiện của người bị hại hoặc phụ huynh. Alabama có luật tương tự từ 01/01/2027. — [Alston & Bird](https://www.alstonprivacy.com/challenge-to-utahs-app-store-accountability-act-voluntarily-dismissed-following-statutory-amendments/) (bài này viết Texas đang bị đình chỉ, **đã lỗi thời**: Fifth Circuit hoãn lệnh đình chỉ ngày 28/05/2026, [FPF](https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/))
- Declared Age Range: cần build với SDK 26.2+ để dùng đủ; từ iOS 26.4 có kiểm tra `requiredRegulatoryFeatures`; từ 26.5 API không còn báo phương thức xác minh cụ thể. — [Age assurance Q&A](https://developer.apple.com/support/age-assurance/)
- COPPA sửa đổi: hiệu lực 23/06/2025, hạn tuân thủ 22/04/2026. — [Federal Register](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm)
- "Support for internal operations" gồm duy trì hoạt động, truyền mạng, xác thực hoặc cá nhân hóa nội dung, bảo mật. — [16 CFR 312.2](https://www.law.cornell.edu/cfr/text/16/312.2)
- Chỉ thu **persistent identifier và không thu thông tin cá nhân nào khác**, dùng riêng cho internal operations, thì không cần verifiable parental consent nhưng phải có thông báo theo 312.4(d)(3). — [16 CFR 312.5](https://www.law.cornell.edu/cfr/text/16/312.5)
- Dữ liệu trẻ chỉ giữ trong thời gian cần thiết rồi phải xóa; phải có chương trình bảo mật bằng văn bản tương xứng quy mô. — [312.10](https://www.law.cornell.edu/cfr/text/16/312.10), [312.8](https://www.law.cornell.edu/cfr/text/16/312.8)

### Inferences
- App miễn phí, không mua hàng, không chặn theo tuổi, rating 4+: **khả năng cao không cần** tích hợp Declared Age Range. Nhưng luật bang đặt nghĩa vụ lên cả developer, nên nếu phân phối ở Mỹ cần hỏi luật sư; "thay đổi đáng kể" (ví dụ sau này thêm mua hàng hay đổi rating) sẽ kích hoạt nghĩa vụ.
- Mã gia đình đứng một mình khớp ngoại lệ internal operations. Khi đi kèm tên bé thì lập luận yếu đi; **bỏ `display_name` và `age_years` khỏi máy chủ** (giữ cục bộ, máy chủ chỉ giữ avatar và tiến độ) là cách gọn nhất.
- Checklist: [ ] trả lời bộ câu hỏi age rating (mục tiêu 4+ / VN 00+); [ ] chính sách quyền riêng tư nêu rõ định danh, mục đích nội bộ, không dùng để liên lạc; [ ] quy định tự xóa hồ sơ không hoạt động (ví dụ 12 tháng, con số do dự án chọn); [ ] một trang mô tả biện pháp bảo mật; [ ] rate limit cho mã gia đình để chống dò mã.

### Gaps
- Chưa đối chiếu Texas/Louisiana/Alabama ở cấp văn bản luật; vụ Texas chưa thấy phán quyết nội dung (chưa kiểm).
- Chưa xác định COPPA có áp dụng cho nhà phát triển cá nhân phát hành app miễn phí hay không (định nghĩa "operator" gắn với mục đích thương mại, [312.2](https://www.law.cornell.edu/cfr/text/16/312.2)). Apple vẫn yêu cầu tuân luật theo 5.1.4.

## 3. Parental gate

### Takeaway
Cổng phụ huynh là một tác vụ cấp người lớn, chặn trẻ tự mua, tự ra ngoài app. Nó không phải là sự đồng ý pháp lý của phụ huynh.

### Cited Findings
- Apple mô tả là tác vụ cấp người lớn phải hoàn thành để tiếp tục, nhằm ngăn việc như mua In-App Purchase hay mở link ra ngoài (website, mạng xã hội, app khác) khi phụ huynh không biết. Với trẻ chưa biết đọc, cân nhắc lời thoại nhắc bé gọi bố mẹ. — [Apple Kids](https://developer.apple.com/app-store/kids-apps/)
- Cũng trang đó: app Kids không nên gửi thông tin định danh hay thiết bị cho bên thứ ba, **kể cả ở khu dành cho người lớn**, trừ khi phụ huynh đồng ý rõ ràng. — [Apple Kids](https://developer.apple.com/app-store/kids-apps/)
- Gate không đồng nghĩa với parental consent. — [Guidelines 5.1.4](https://developer.apple.com/app-store/review/guidelines/#kids)
- Lỗi 1.3 hay gặp: link website/mạng xã hội/App Store trẻ chạm được; màn mua không có cổng; analytics bên thứ ba. — [rejectiondecoder](https://rejectiondecoder.com/guideline/1-3/) (nguồn bên thứ ba, chưa có ca thật kèm theo)

### Inferences
- Thiết kế nên dùng: phép nhân ngẫu nhiên viết **bằng chữ** (ví dụ "bảy nhân tám"), nhập bàn phím số, đổi câu mỗi lần, sai thì đổi câu và khóa tạm; thêm lời thoại "Con gọi bố mẹ nhé".
- Thiết kế dễ rớt: nút "Tôi là người lớn"; câu hỏi cố định; phép cộng một chữ số; chỉ nhấn giữ hay vuốt mà hướng dẫn bằng hình; nhớ trạng thái "đã qua cổng" lâu dài. Đây là suy luận, **Apple không công bố danh sách đạt/rớt** trên trang đã đọc.
- Đặt cổng trước: link ngoài (chính sách quyền riêng tư nếu mở Safari, hỗ trợ, đánh giá app, chia sẻ), mua hàng, xin quyền hệ thống, bật/xóa đồng bộ, hiện mã gia đình, cài đặt. Guideline chỉ nêu rõ link, mua và xao nhãng; phần cài đặt/đồng bộ là khuyến nghị.

### Gaps
- Yêu cầu gate trước hộp thoại xin quyền được cho là có trong [Apple news 21/01/2020](https://developer.apple.com/news/?id=01212020b) (chưa kiểm, chỉ thấy qua tóm tắt tìm kiếm).

## 4. Request bên thứ ba: Google Fonts, CDN, analytics

### Takeaway
Không có câu nào của Apple nêu đích danh Google Fonts, nhưng nạp font lúc chạy sẽ gửi IP và User-Agent cho Google. Nên đóng gói toàn bộ.

### Cited Findings
- Cấm gửi thông tin định danh hoặc thiết bị cho bên thứ ba; thông tin thiết bị gồm cả dữ liệu mạng có thể dùng (một mình hay kết hợp) để định danh người dùng hay thiết bị. — [Guidelines 1.3](https://developer.apple.com/app-store/review/guidelines/#kids-category)
- "Third-party partners" trong nhãn quyền riêng tư là công cụ analytics, mạng quảng cáo, SDK hoặc nhà cung cấp ngoài có code được thêm vào app. — [App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/)
- Hiện trạng: `apps/web/index.html` dòng 18–21 nạp font từ Google (kiểm trên mã nguồn).

### Inferences
- Request font, script, hình từ CDN bên thứ ba là rủi ro 1.3 và cũng phá chế độ offline (4.2). Tự host `woff2` (subset tiếng Việt) trong bundle.
- Cloudflare chạy backend của chính app là nhà cung cấp dịch vụ, khác với analytics/quảng cáo; vẫn phải nêu trong chính sách quyền riêng tư với mức bảo vệ tương đương (5.1.1(i)).
- Checklist: [ ] bỏ 3 thẻ Google Fonts; [ ] không Cloudflare Web Analytics, Firebase, Sentry, PostHog; [ ] không quảng cáo; [ ] mạng chỉ tới một domain API, và chỉ khi phụ huynh đã bật đồng bộ; [ ] rà log Worker: không ghi IP, mã, tên, body; [ ] bắt gói tin bản release (proxy) để chứng minh; [ ] kiểm `speechSynthesis` chỉ dùng giọng trên máy (chưa kiểm hành vi trong WKWebView).

### Gaps
- Không tìm được ca bị từ chối nào công khai được xác nhận là do Google Fonts.

## 5. Privacy manifest và Privacy Nutrition Label

### Takeaway
Manifest sẵn có của Capacitor core để trống, nên app phải tự khai required-reason API cho plugin mình dùng (thường gặp nhất là UserDefaults `CA92.1`). Nhãn quyền riêng tư **không thể** là "Data Not Collected" khi có đồng bộ lên máy chủ.

### Cited Findings
- Từ 01/05/2024, App Store Connect không nhận app dùng required-reason API mà không khai. App khai cho code của app, SDK bên thứ ba tự khai cho code của SDK; dữ liệu từ các API này không được dùng để tracking. — [Required reason API](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api)
- Năm nhóm: FileTimestamp, SystemBootTime, DiskSpace, ActiveKeyboards, UserDefaults. Mã liên quan: `CA92.1` (UserDefaults chỉ app/App Group đọc), `C617.1` (metadata file trong container), `35F9.1` (đo thời gian trong app), `E174.1` (kiểm dung lượng trước khi ghi hoặc dọn), `85F4.1` (hiển thị dung lượng cho người dùng). Đối chiếu lại từng mã tại nguồn trước khi khai. — [NSPrivacyAccessedAPIType](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacyaccessedapitypes/nsprivacyaccessedapitype)
- Capacitor 7+ (và 6.0.0+, 5.7.4+) hỗ trợ; docs nêu `@capacitor/preferences` và `@capacitor/filesystem` có thể cần khai, kèm mẫu `CA92.1` và script quét `required_reason_api_text_scanner.sh`. — [Capacitor privacy manifest](https://capacitorjs.com/docs/ios/privacy-manifest)
- `PrivacyInfo.xcprivacy` của Capacitor core: `NSPrivacyAccessedAPITypes`, `NSPrivacyCollectedDataTypes`, `NSPrivacyTrackingDomains` đều rỗng, `NSPrivacyTracking` = false. — [capacitor repo](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios/Sources/Capacitor/PrivacyInfo.xcprivacy)
- "Collect" = truyền dữ liệu ra khỏi máy và lưu lâu hơn mức cần để phục vụ request tức thời. Dữ liệu chỉ dùng cho chức năng app vẫn phải khai. Loại "Product Interaction" gồm cả vị trí đã lưu trong game; "User ID" gồm ID cấp cho người dùng để nhận ra một tài khoản. Dữ liệu thu liên tục sau lần cho phép đầu **không** thuộc diện được miễn khai. — [App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/)

### Inferences
- Manifest cấp app đề xuất: `NSPrivacyTracking=false`, `NSPrivacyTrackingDomains` rỗng, `NSPrivacyAccessedAPITypes` = UserDefaults/`CA92.1` (thêm nhóm khác chỉ khi script quét hoặc email ITMS báo), `NSPrivacyCollectedDataTypes` khớp nhãn.
- Nhãn khi giữ đồng bộ, tất cả mục đích **App Functionality**, không tracking, chọn **Linked** cho an toàn (gắn với mã):
  - Identifiers → User ID (mã gia đình, profile ID).
  - Usage Data → Product Interaction (tiến độ, sao, chuỗi ngày, phiên học).
  - Nếu còn gửi tên bé: Contact Info → Name; nếu còn gửi tuổi: Other Data. Cách xếp loại này là suy luận.
- IP chỉ xử lý tức thời thì không tính là "collect"; nếu log lưu IP thì phải xem lại (Diagnostics hoặc Identifiers).
- Bản không có đồng bộ mới khai được "Data Not Collected".

### Gaps
- Không thấy file `.xcprivacy` cho plugin Preferences/Filesystem khi dò cây repo `capacitor-plugins` và `capacitor-filesystem` (dò tự động, chưa kiểm kỹ; kết quả API có thể bị cắt). Cách chắc chắn: Xcode Organizer → Generate Privacy Report trên bản archive (chưa kiểm).

## 6. Info.plist, capability, launch screen, mã hóa, ATS, icon

### Takeaway
Hỗ trợ đủ bốn hướng trên iPad, **không** dùng `UIRequiresFullScreen`, bắt buộc có launch screen nếu build bằng SDK iOS 27, khai `ITSAppUsesNonExemptEncryption = NO`.

### Cited Findings
- `UIRequiresFullScreen` bị deprecated từ iPadOS 26. Build bằng SDK iOS 27+, khóa này không còn giúp app tránh resize (hệ thống resize theo từng bước rời). Apple yêu cầu hỗ trợ mọi hướng và bỏ khóa; cần giữ cho OS cũ thì thêm `UIRequiresFullScreenIgnoredStartingWithVersion` = 26. — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key)
- Build bằng SDK iOS 27+ mà thiếu `UILaunchStoryboardName` / `UILaunchStoryboards` / `UILaunchScreen` / `UILaunchScreens` thì upload bị từ chối (ITMS-90870). — [TN3208](https://developer.apple.com/documentation/technotes/tn3208-preparing-your-apps-launch-screen-to-meet-app-store-requirements)
- Template Capacitor đã có `UILaunchStoryboardName`, iPad đủ 4 hướng, iPhone 3 hướng (không upside down), không có `UIRequiresFullScreen`; có `UIRequiredDeviceCapabilities` = `armv7`. — [Info.plist template](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios-spm-template/App/App/Info.plist)
- `ITSAppUsesNonExemptEncryption = NO` khi không mã hóa hoặc chỉ dùng mã hóa được miễn; thiếu khóa thì mỗi lần upload phải trả lời bảng hỏi. HTTPS của hệ điều hành thường được miễn; có thể vẫn phải nộp self-classification report cuối năm cho chính phủ Mỹ. — [Info key](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption), [Export regulations](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations)
- ATS mặc định bật, đòi TLS 1.2+, chứng chỉ tin cậy. — [ATS](https://developer.apple.com/documentation/security/preventing-insecure-network-connections)
- Icon: một ảnh 1024×1024 trong asset catalog vẫn tự sinh được mọi cỡ. — [Asset catalog icon](https://developer.apple.com/documentation/xcode/configuring-your-app-icon)
- Icon Composer tạo một file nhiều lớp cho Liquid Glass; thêm file này sẽ thay asset catalog cũ, Xcode tự sinh ảnh cho OS cũ. — [Icon Composer](https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer)
- HIG vẫn cho phép icon không phân lớp. — [HIG App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons)

### Inferences
- Layout web phải co giãn mọi kích thước cửa sổ, kể cả nhỏ và dọc; không thiết kế "chỉ ngang". Đây là việc UI lớn nhất khi port sang iPad.
- ATS: không thêm `NSAllowsArbitraryLoads`; API `https` là đủ.
- Checklist: [ ] giữ launch storyboard; [ ] không `UIRequiresFullScreen`; [ ] không usage description, capability hay background mode thừa (không camera, mic, push, ATT); [ ] `ITSAppUsesNonExemptEncryption=NO`; [ ] `CFBundleDevelopmentRegion` = `vi`; [ ] đổi `armv7` nếu Xcode cảnh báo; [ ] icon phân lớp bằng Icon Composer (nên làm, không bắt buộc), không chữ "For Kids".

### Gaps
- Chưa thấy tài liệu nào nói Liquid Glass icon là bắt buộc để nộp.
- Xcode 27 có thành yêu cầu tối thiểu chưa: trang Upcoming Requirements chỉ ghi mức Xcode 26 tại ngày truy cập.

## 7. Quy định riêng Việt Nam và khu vực

### Takeaway
Không tìm thấy quy định App Store nào dành riêng cho app giáo dục trẻ em ở Việt Nam. Cái áp dụng được là thang rating theo Nghị định 147 và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15.

### Cited Findings
- Rating Việt Nam 00+/12+/16+/18+ theo Điều 38 Nghị định 147. — [Apple news](https://developer.apple.com/news/?id=yrrb45pw)
- Luật 91/2025/QH15 hiệu lực 01/01/2026. — [LuatVietnam](https://english.luatvietnam.vn/legal-updates/the-latest-law-on-personal-data-protection-and-the-guiding-documents-892-106778-article.html)
- Xử lý dữ liệu trẻ em nói chung cần cha mẹ đồng ý; dữ liệu về đời tư, bí mật cá nhân của trẻ từ 7 tuổi cần cả trẻ và cha mẹ đồng ý. — [Tilleke](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/)
- EU: phải khai tư cách trader theo DSA thì app mới được giữ trên store EU. — [Upcoming Requirements](https://developer.apple.com/news/upcoming-requirements/)
- Hàn Quốc: có thể phải bổ sung rating GRAC nếu được App Review yêu cầu. — [Set an app age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating)

### Inferences
- Với trẻ 3–6, màn đồng ý của phụ huynh trước khi bật đồng bộ (kèm lưu thời điểm và phiên bản chính sách) phục vụ cả 5.1.1(ii) lẫn luật Việt Nam.
- Chọn category Education (không Games) để tránh đường cấp phép game.

### Gaps
- Chưa đọc được nguyên văn điều về trẻ em trong Luật 91/2025 và Nghị định 356/2025 (trang đòi đăng nhập).
- Dữ liệu lưu ở Cloudflare ngoài Việt Nam có thể kéo theo nghĩa vụ đánh giá tác động chuyển dữ liệu xuyên biên giới: **chưa kiểm**, nên hỏi luật sư.
- Giấy phép game tại App Store Việt Nam (yêu cầu số giấy phép trong mô tả): chưa kiểm.

## 8. An toàn trẻ em: thời lượng màn hình và giới hạn phiên

### Takeaway
WHO: trẻ 3–4 tuổi không quá 1 giờ màn hình tĩnh mỗi ngày (trẻ 2 tuổi cũng vậy). AAP 2026 chuyển từ đếm phút sang chất lượng, ngữ cảnh và trò chuyện.

### Cited Findings
- WHO: 1 tuổi không khuyến nghị màn hình; 2 tuổi không quá 1 giờ, ít hơn càng tốt; khuyến khích đọc và kể chuyện cùng người chăm sóc. — [WHO 24/04/2019](https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more) (mức cho 3–4 tuổi nằm trong guideline đầy đủ; tóm tắt tìm kiếm xác nhận cùng mức 1 giờ, chưa kiểm trên trang đã mở)
- AAP: vượt ra ngoài giới hạn phút; cảnh báo autoplay, cuộn vô tận, thưởng vì đăng nhập; nên có khoảng không màn hình, nhất là 1 giờ trước khi ngủ. — [HealthyChildren 2026](https://www.healthychildren.org/English/family-life/Media/Pages/helping-kids-thrive-in-a-digital-world-AAP-Policy-Explained.aspx)
- Lingokids: phụ huynh đặt số phút mỗi ngày (xác minh người lớn bằng năm sinh), hết giờ app báo kết thúc và hiện màn chặn, phụ huynh có thể cho chơi thêm. — [Lingokids](https://lingokids.com/blog/posts/this-parental-control-makes-screen-time-even-safer)
- Apple có Screen Time và Time Allowances cho phụ huynh quản lý theo nhóm app. — [Apple](https://developer.apple.com/kids/)

### Inferences
- Gợi ý sản phẩm (không phải yêu cầu của Apple): phiên mặc định 10–15 phút, kết thúc ở ranh giới bài học bằng màn "nghỉ mắt" kèm lời thoại; phụ huynh chỉnh sau cổng; không autoplay bài kế, không phạt đứt chuỗi ngày. Con số 10–15 phút là đề xuất, không có nguồn.
- Trường `streakDays` hiện có nên rà lại để không tạo áp lực quay lại.

### Gaps
- Chưa kiểm cách Khan Academy Kids và Sago Mini làm: Khan được cho là dựa vào Guided Access của iOS (chưa kiểm).
