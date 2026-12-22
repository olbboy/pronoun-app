# Hướng port web app React + WebGL + audio sang iOS (iPhone, iPad)

Ngày tra cứu: 2026-12-22. Ký hiệu: **[repo]** = đọc trực tiếp trong mã nguồn; **[src]** = đọc mã trong gói npm `@capacitor/ios@9.2.0`; **chưa kiểm** = không xác nhận được từ nguồn đã mở.

Thuật ngữ: **WKWebView** = khung trình duyệt Safari nhúng trong app iOS. **PWA** = web app được "Add to Home Screen". **SPM** (Swift Package Manager) và **CocoaPods** = hai trình quản lý thư viện cho iOS. **ITP** = cơ chế chống theo dõi của Safari, có xoá dữ liệu lưu trên máy.

## 1. Capacitor: phiên bản hiện hành, yêu cầu iOS/Xcode, SPM, pnpm monorepo

### Takeaway
Bản ổn định hiện tại là **Capacitor 9** (9.2.0 ngày 2026-12-11; 9.0.0 ngày 30/11): iOS tối thiểu 16, Xcode 27+, Node 24+, `cap add ios` dùng SPM. Máy build (Xcode 27.3, Node 24) đạt yêu cầu; CocoaPods không cần.

### Cited Findings
- `latest` trên npm của `@capacitor/core`, `cli`, `ios` là 9.2.0 (2026-12-11); nhánh `latest-8` là 8.7.1. — [npm registry](https://registry.npmjs.org/@capacitor/core)
- 9.0.0 phát hành 30/11: nâng iOS tối thiểu lên 16, CLI cần Node 24+, chuyển entry point sang `@main`, nền iOS thành Swift package build từ source. 9.2.0 có bản vá bảo mật giới hạn lời gọi native bridge vào main frame của origin được phép. — [GitHub releases](https://github.com/ionic-team/capacitor/releases)
- Yêu cầu của 9: Node ≥ 24, Xcode ≥ 27, iOS deployment target ≥ 16.0. Nâng cấp bằng `npx cap migrate`. — [Updating to 9.0](https://capacitorjs.com/docs/updating/9-0)
- SPM ở 9 build từ source trong `node_modules/@capacitor/ios`; phải chạy `npm install` rồi `npx cap sync ios` trước khi Xcode resolve package (CI cũng vậy); lần build đầu chậm hơn. — [Updating to 9.0](https://capacitorjs.com/docs/updating/9-0)
- SPM là mặc định từ Capacitor 8; muốn CocoaPods thì `npx cap add ios --packagemanager CocoaPods`. Capacitor 8 cần Node 22, Xcode 26, iOS 15. — [Updating to 8.0](https://capacitorjs.com/docs/updating/8-0)
- CocoaPods trunk thành read-only từ 2026-12-02; build hiện có vẫn chạy nhưng không còn pod/phiên bản mới. — [CocoaPods blog](https://blog.cocoapods.org/CocoaPods-Specs-Repo/)
- Capacitor 8.5 đưa vào UIScene lifecycle (vòng đời cửa sổ mới mà app build bằng Xcode 27 phải dùng). — [Ionic blog, 31/7/2026](https://ionic.io/blog/?p=6836)
- pnpm: issue #8621 (đang mở) — khi bật **global virtual store**, đường dẫn SPM/Gradle sinh ra trỏ vào `node_modules/.pnpm` không tồn tại; cách né là dùng virtual store trong project rồi chạy lại `cap update`. Người báo dùng pnpm 11.20.0; một người khác không tái hiện được. — [#8621](https://github.com/ionic-team/capacitor/issues/8621)
- Issue #8704 (đang mở, có PR sửa #8719): symlink trong `ios/App/CapApp-SPM/symlinks/` là đường dẫn tuyệt đối, chỉ xảy ra khi dùng `packageOptions` thử nghiệm với `symlink: true`; né bằng gitignore thư mục đó. — [#8704](https://github.com/ionic-team/capacitor/issues/8704)
- Issue #8730 (đã đóng, báo trên 9.0.0-rc.0): `cap sync ios` nâng `platforms:` của plugin lên target của app, target iOS 18 làm SPM không resolve được. Trang issue không nói bản nào sửa. — [#8730](https://github.com/ionic-team/capacitor/issues/8730)

### Inferences
- Chọn Capacitor 9, giữ deployment target **iOS 16** (mặc định) để tránh đụng lỗi kiểu #8730.
- **[repo]** pnpm 9.15.4, `pnpm-workspace.yaml` khai `apps/*`, `packages/*`; `~/.npmrc` không có dòng `node-linker`/`virtual`/`hoist`. Vì vậy điều kiện gây #8621 (global virtual store) nhiều khả năng không xảy ra.
- Cài `@capacitor/*` và plugin ngay trong `apps/web/package.json`, đặt `capacitor.config.ts` và `ios/` trong `apps/web`; đổi phiên bản plugin làm đường dẫn `.pnpm` đổi, nên luôn `cap sync` sau `pnpm install`.
- Bắt đầu hôm nay (chưa chạy thử):
  ```bash
  pnpm --filter @vanvui/web add @capacitor/core @capacitor/ios @capacitor/app @capacitor/preferences @capacitor/status-bar @capacitor/splash-screen @capacitor/haptics
  pnpm --filter @vanvui/web add -D @capacitor/cli
  cd apps/web && npx cap init   # webDir: dist
  pnpm build && npx cap add ios && npx cap sync ios && npx cap open ios
  ```
  Lệnh build/sync/run/open theo [Capacitor workflow](https://capacitorjs.com/docs/basics/workflow).

### Gaps
- Capacitor 9 mới ~3 tuần: chưa tìm thấy bài viết nào của đội đã ship app WebGL trên 9. Phương án lùi là 8.7.1 (`latest-8`).
- Chưa kiểm trực tiếp `cap add ios` 9 với pnpm 9 trên máy này.

## 2. So sánh: Capacitor, PWA, Tauri 2, React Native/Expo, SwiftUI

### Takeaway
**Capacitor** là đường ngắn nhất: giữ gần như toàn bộ React + Three.js, đóng gói asset offline, lên App Store được. Hai rủi ro thật là Guideline 4.2/Kids và độ ổn định WebGL trong WKWebView; không phương án WebView nào khác giải hai rủi ro này tốt hơn.

### Cited Findings
App Store:
- 4.2: app phải có tính năng, nội dung, UI "elevate it beyond a repackaged website". — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 1.3 Kids: không link ra ngoài, không mua hàng hay gây xao nhãng trừ khi nằm sau cổng phụ huynh (parental gate); đã vào Kids thì các bản sau vẫn phải tuân. — [cùng trang](https://developer.apple.com/app-store/review/guidelines/)
- 5.1.4: app chủ yếu cho trẻ "should not include third-party analytics or third-party advertising"; app Kids hoặc thu dữ liệu cá nhân của trẻ phải có privacy policy. — [cùng trang](https://developer.apple.com/app-store/review/guidelines/)
- 2.5.2: app phải tự chứa trong bundle, không tải/chạy code làm đổi tính năng. 4.2.3(ii): nếu cần tải thêm tài nguyên mới chạy được ở lần mở đầu thì phải báo dung lượng và hỏi trước. — [cùng trang](https://developer.apple.com/app-store/review/guidelines/)
- Từ 2026-04-28 bản upload phải build bằng Xcode 26+ / SDK iOS 26+. Phân loại độ tuổi đã đổi sang hệ mới, phải trả lời bảng câu hỏi mới. — [Apple upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- App iOS tối đa 4 GB chưa nén; phần code thực thi (`__TEXT`) tối đa 500 MB. — [Maximum build file sizes](https://developer.apple.com/help/app-store-connect/reference/app-uploads/maximum-build-file-sizes/)

WebGL/audio trong WKWebView:
- Một đội ship game Three.js qua Capacitor: iOS giết GPU process mà **không** bắn `webglcontextlost`, màn đen; họ poll `isContextLost()` ~2 giây/lần, thêm ngưỡng số draw call và chốt chống lặp phục hồi. Bài ghi 17 ngày từ commit đầu tới khi được duyệt (bài đề ngày 31/8, không ghi năm). — [DEV Community](https://dev.to/raxxostudios/shipping-a-threejs-game-to-the-ios-app-store-31e1)
- Low Power Mode giới hạn `requestAnimationFrame` ở 30 fps, WebKit coi là cố ý (bug cũ, trước 2026). — [WebKit bug 215745](https://bugs.webkit.org/show_bug.cgi?id=215745)
- WebGPU có từ Safari 26.0 trên iOS/iPadOS; WebKit nêu Three.js chạy được. — [WebKit Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- Capacitor tự đặt `allowsInlineMediaPlayback = true` và `mediaTypesRequiringUserActionForPlayback = []` (phát media không cần chạm trước). — [src] `CAPBridgeViewController.swift` dòng 129–132, trong gói [`@capacitor/ios` 9.2.0](https://registry.npmjs.org/@capacitor/ios)

Tauri 2:
- `@tauri-apps/cli` 2.13.1 (2026-12-12); bản 3 mới ở alpha. — [npm registry](https://registry.npmjs.org/@tauri-apps/cli)
- Build iOS cần macOS, Xcode, Rust targets `aarch64-apple-ios`, `x86_64-apple-ios`, `aarch64-apple-ios-sim`, và CocoaPods (trang cập nhật 2026-08-20). — [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)
- Asset frontend được nhúng vào binary; bộ asset cỡ ~1 GB làm build lỗi, maintainer gọi là giới hạn của cách nhúng. — [tauri#12403](https://github.com/tauri-apps/tauri/issues/12403) (chỉ thấy qua đoạn trích tìm kiếm)
- Trang Resources không nói gì về hỗ trợ iOS. — [Tauri resources](https://v2.tauri.app/develop/resources/)

React Native / Expo:
- `expo` 58.1.4 (2026-12-16), `react-native` 0.89.1, `react-native-webview` 14.0.1 (tag `latest`). — [npm expo](https://registry.npmjs.org/expo), [npm react-native](https://registry.npmjs.org/react-native), [npm webview](https://registry.npmjs.org/react-native-webview)
- DOM components (`'use dom'`) chạy component web trong WebView; giao tiếp qua JSON bridge bất đồng bộ; không chia sẻ global state; layout route phải viết native; hợp cho WebGL; Low Power Mode có thể bóp fps WebGL; file trong `public/` được copy vào app. — [Expo DOM components](https://docs.expo.dev/guides/dom-components/)
- `expo-gl` cho API kiểu WebGL2 nhưng thiếu một số hàm (`getUniform`, `fenceSync`…), không kiểm tham số (sai có thể crash native); thư viện cần `document` phải workaround (qua `expo-three`). — [Expo GLView](https://docs.expo.dev/versions/latest/sdk/gl-view/)

SwiftUI native:
- "SceneKit is deprecated, use RealityKit instead" (từ bản 26.0 trên mọi nền tảng). — [Apple SceneKit](https://developer.apple.com/tutorials/data/documentation/scenekit.json)

iPad:
- Build bằng SDK iOS 27+, `UIRequiresFullScreen` không còn chặn resize; hệ thống resize scene theo kiểu rời rạc (đổi một lần khi người dùng thả tay). `prefersInterfaceOrientationLocked` chỉ là đề nghị, không bảo đảm. — [Apple TN3192](https://developer.apple.com/tutorials/data/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key.json)

### Inferences
Bảng đánh giá (suy luận của người nghiên cứu, không có benchmark):

| Tiêu chí | Capacitor 9 | PWA | Tauri 2 | Expo + WebView/DOM | Expo viết lại | SwiftUI viết lại |
|---|---|---|---|---|---|---|
| Tái dùng React + Three.js | gần 100% | 100% | gần 100% | cao, phải ghép lại router/state | UI viết lại; scene port sang expo-gl/WebGPU | gần 0 (chỉ asset) |
| WebGL | WKWebView | Safari engine | WKWebView | WKWebView | GL/WebGPU native, tương thích một phần | RealityKit, viết lại 10 scene |
| Độ trễ audio | Web Audio; có plugin native | Web Audio | Web Audio; plugin cộng đồng | Web Audio hoặc native qua bridge | native | tốt nhất |
| ~190 MB offline | trong bundle | phải tự cache, dễ bị evict | nhúng vào binary (tính vào trần 500 MB là suy đoán, chưa kiểm) | trong bundle | trong bundle | trong bundle |
| App Store / Kids | được, rủi ro 4.2 | không có | được, rủi ro 4.2 | được, rủi ro 4.2 | được | được, ít rủi ro nhất |
| Chi phí bảo trì | thấp | thấp nhất | trung bình (thêm Rust) | trung bình | cao (2 UI) | cao nhất |
| iPad | có, cần layout co giãn | có | có | có | có | có |

- **Khuyến nghị:** Capacitor 9. PWA chỉ đủ nếu không cần App Store. Tauri không cho lợi gì thêm ở đây (vẫn WKWebView) mà thêm Rust. Expo/SwiftUI chỉ đáng nếu WebGL trong WKWebView đo ra không đạt trên máy yếu.
- Để qua 4.2: bundle asset trong app (không dùng `server.url` trỏ web), chạy offline, thêm haptics, không có chrome kiểu trình duyệt, cổng phụ huynh cho mọi link ngoài. Không có nguồn Apple nào bảo đảm thế là đủ.
- iPad: thiết kế cho đủ 4 hướng và kích thước thay đổi; đừng dựa vào khoá xoay. Các canvas Three.js phải nghe resize.
- **[repo]** Asset `apps/web/public` = 186 MB (audio 143 MB: `north` 65 MB + `south` 78 MB; `3d` 37 MB; `illustrations` 5,9 MB). Nằm xa trần 4 GB; không cần tải thêm lúc chạy.
- **[repo]** Có 6 file tạo `WebGLRenderer` trong `components/three`, không thấy xử lý `webglcontextlost`; 5 file có `renderer.dispose()`, không thấy `forceContextLoss`. Cần thêm watchdog phục hồi context và kiểm rò context khi chuyển route.

### Gaps
- Không có nguồn đo độ trễ audio hay fps WebGL so sánh giữa các phương án trên iOS 26/27. Phải tự đo trên máy thật.
- Cap 60 fps trên màn ProMotion trong WKWebView: chỉ có blog và README plugin ([npm](https://www.npmjs.com/package/@ajuarezso/capacitor-high-refresh-rate), thấy qua đoạn trích), chưa kiểm.
- Hỗ trợ resource files của Tauri trên iOS hiện nay: chưa kiểm.
- Ngưỡng cảnh báo tải qua mạng di động của App Store năm 2026: chưa kiểm.
- Bản đầy đủ mục 2.3.8 và phần cuối Guidelines (ngày cập nhật) chưa đọc.

## 3. Plugin chính thức và cộng đồng: phiên bản, lưu ý iOS

### Takeaway
Mọi plugin chính thức đã lên dòng 9.x. App này cần tối thiểu `app`, `preferences`, `status-bar`, `splash-screen`, `haptics`; audio nên giữ Web Audio/HTMLAudio trước, chỉ thêm plugin native nếu đo thấy vấn đề.

### Cited Findings
Phiên bản `latest` (npm, tra ngày 2026-12-22):

| Gói | Bản | Ngày |
|---|---|---|
| [`@capacitor/haptics`](https://registry.npmjs.org/@capacitor/haptics) | 9.0.0 | 11-30 |
| [`@capacitor/status-bar`](https://registry.npmjs.org/@capacitor/status-bar) | 9.0.3 | 12-21 |
| [`@capacitor/splash-screen`](https://registry.npmjs.org/@capacitor/splash-screen) | 9.0.3 | 12-21 |
| [`@capacitor/keyboard`](https://registry.npmjs.org/@capacitor/keyboard) | 9.0.0 | 11-30 |
| [`@capacitor/app`](https://registry.npmjs.org/@capacitor/app) | 9.0.3 | 12-21 |
| [`@capacitor/screen-orientation`](https://registry.npmjs.org/@capacitor/screen-orientation) | 9.0.3 | 12-21 |
| [`@capacitor/preferences`](https://registry.npmjs.org/@capacitor/preferences) | 9.0.3 | 12-21 |
| [`@capacitor/filesystem`](https://registry.npmjs.org/@capacitor/filesystem) | 9.0.0 | 11-30 |
| [`@capacitor/assets`](https://registry.npmjs.org/@capacitor/assets) | 4.0.0 | 10-30 |
| [`@capgo/capacitor-native-audio`](https://registry.npmjs.org/@capgo/capacitor-native-audio) | 9.0.1 | 12-13 |
| [`@capacitor-community/native-audio`](https://registry.npmjs.org/@capacitor-community/native-audio) | 9.0.0 | 12-14 |
| [`@capacitor-community/keep-awake`](https://registry.npmjs.org/@capacitor-community/keep-awake) | 9.0.0 | 12-14 |

- **Haptics:** máy không có Taptic Engine thì lời gọi resolve mà không làm gì. — [docs](https://capacitorjs.com/docs/apis/haptics)
- **StatusBar:** cần `UIViewControllerBasedStatusBarAppearance = YES`; `Animation.Slide` không chạy từ iOS 15. — [docs](https://capacitorjs.com/docs/apis/status-bar)
- **SplashScreen:** `launchShowDuration` mặc định 500 ms, `launchAutoHide` mặc định `true`; đặt `false` rồi gọi `hide()` khi app sẵn sàng. — [docs](https://capacitorjs.com/docs/apis/splash-screen)
- **Keyboard:** `resize` mặc định `native` (iOS only); `setAccessoryBarVisible` chỉ trên iPhone. — [docs](https://capacitorjs.com/docs/apis/keyboard)
- **App:** `appStateChange` (resign/become active), `pause` (vào nền), `resume`. — [docs](https://capacitorjs.com/docs/apis/app)
- **ScreenOrientation:** iPad mặc định không khoá được; docs bảo thêm `UIRequiresFullScreen`. — [docs](https://capacitorjs.com/docs/apis/screen-orientation). **Mâu thuẫn** với [TN3192](https://developer.apple.com/tutorials/data/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key.json): build bằng SDK 27 thì key này không còn tác dụng chặn resize.
- Ở Capacitor 9, `AppDelegate` cần forward orientation nếu không `ScreenOrientation.lock()` mất hiệu lực sau khi xoay. — [Updating to 9.0](https://capacitorjs.com/docs/updating/9-0)
- **Preferences:** lưu trong `UserDefaults`; cần `PrivacyInfo.xcprivacy` khai `NSPrivacyAccessedAPICategoryUserDefaults` lý do `CA92.1`; docs cảnh báo hệ điều hành có thể xoá `localStorage`; trên web fallback về `localStorage`. — [docs](https://capacitorjs.com/docs/apis/preferences)
- **Filesystem:** privacy manifest cần `NSPrivacyAccessedAPICategoryFileTimestamp` lý do `C617.1`. — [docs](https://capacitorjs.com/docs/apis/filesystem)
- **Capgo native-audio:** `showNotification: true` đặt session `.playback` và cắt nhạc app khác; `false` thì trộn. `ignoreSilent` (iOS) phát bất chấp nút im lặng, README cảnh báo sẽ dập audio app khác. Hỗ trợ MP3/WAV; README không nêu giới hạn preload. — [GitHub](https://github.com/Cap-go/capacitor-native-audio)
- **Community native-audio:** có `preload` vào bộ nhớ, `configure({focus})`; README không nói phiên bản Capacitor hay hành vi nút im lặng. — [GitHub](https://github.com/capacitor-community/native-audio)
- Web Audio trên iOS có trạng thái `interrupted` (sau cuộc gọi, Siri, vào nền); code chỉ resume khi `suspended` sẽ câm (báo cáo của lập trình viên, không phải tài liệu Apple). — [alphaTab PR #3152](https://github.com/CoderLine/alphaTab/pull/3152) (thấy qua đoạn trích)

### Inferences
- Nên resume `AudioContext` khi state khác `running`, ngay trong handler chạm, và lắng nghe `appStateChange`.
- ~1.000 clip ngắn: không preload hết; phát qua `HTMLAudioElement`/cache `AudioBuffer` theo bài.
- App dạy phát âm cho trẻ thường cần kêu khi gạt im lặng: đặt `AVAudioSession` `.playback` (vài dòng Swift hoặc plugin), và phải thử trên iPhone thật.
- Chuyển state quan trọng từ `localStorage` sang `Preferences` (có fallback web nên một code path).
- Keyboard và Filesystem có thể bỏ (YAGNI) nếu không có form nhập và không tải asset động.

### Gaps
- Danh mục category `AVAudioSession` và nút im lặng: trang HIG không trả nội dung khi fetch — chưa kiểm.
- Haptics trên iPad (đa số không có Taptic Engine): chưa kiểm.
- Độ trễ thực tế của hai plugin audio native so với Web Audio: không có số liệu.

## 4. Cấu hình iOS và BrowserRouter dưới `capacitor://localhost`

### Takeaway
Mặc định phần lớn đã ổn. BrowserRouter chạy được vì Capacitor trả `index.html` cho mọi path không có đuôi file; chính điều đó làm **lời gọi API tương đối `/api/...` nhận nhầm HTML**, và CORS của API hiện chưa cho origin `capacitor://localhost`.

### Cited Findings
Theo [Capacitor config](https://capacitorjs.com/docs/config):

| Key | Mặc định | Ghi chú |
|---|---|---|
| `server.iosScheme` | `capacitor` | không được là `http`/`https` |
| `server.hostname` | `localhost` | giữ `localhost` để có secure context |
| `ios.contentInset` | `never` | `automatic`/`scrollableAxes`/`never`/`always` |
| `ios.backgroundColor` | không đặt | màu nền web view |
| `ios.scrollEnabled` | không đặt | bật/tắt cuộn của web view |
| `ios.allowsLinkPreview` | không đặt | xem trước link khi nhấn giữ |
| `ios.limitsNavigationsToAppBoundDomains` | `false` | bật thì phải có `localhost` trong `WKAppBoundDomains` |
| `ios.preferredContentMode` | `recommended` | `desktop`/`mobile` |
| `zoomEnabled` | `false` | |

- Router iOS: path không có extension → trả `/index.html`; có extension → trả đúng file. — [src] `Router.swift` trong [`@capacitor/ios` 9.2.0](https://registry.npmjs.org/@capacitor/ios)
- Asset handler hỗ trợ header `Range` (206); với đuôi media (mp3, m4a, wav, mp4…) không có `Range` thì trả `URLResponse` không kèm status HTTP; `.mp3` được map MIME theo UTType. — [src] `WebViewAssetHandler.swift`, [cùng gói](https://registry.npmjs.org/@capacitor/ios)
- `CapacitorHttp` mặc định tắt; bật `plugins.CapacitorHttp.enabled` thì `fetch`/XHR đi qua thư viện native. Trang docs không nói gì về CORS. — [CapacitorHttp](https://capacitorjs.com/docs/apis/http)
- Service worker trong WKWebView cần App-Bound Domains (tối đa 10 domain, từ iOS 14); việc scheme `capacitor://` có được tính hay không chưa xác nhận. — [capacitor#4122](https://github.com/ionic-team/capacitor/issues/4122), [WebKit bug 213510](https://bugs.webkit.org/show_bug.cgi?id=213510) (đoạn trích, nguồn cũ 2020–2022)

### Inferences
- **[repo]** `apps/web/src/App.tsx:67` dùng `BrowserRouter`: giữ nguyên được. App luôn mở ở `/` nên không cần HashRouter.
- **[repo]** `lib/api-client.ts:13`: `VITE_API_BASE_URL ?? ''`. Build iOS **bắt buộc** đặt URL tuyệt đối; nếu không, `/api/v1/health` (không đuôi) nhận `index.html` với nội dung HTML và parse JSON lỗi.
- **[repo]** `apps/api/src/app.ts:29-37` và `wrangler` `ALLOWED_ORIGINS` chỉ liệt kê `localhost` http; `capacitor://localhost` sẽ nhận `allowed[0]` → bị CORS chặn. Thêm `capacitor://localhost` vào `ALLOWED_ORIGINS` (cấu hình production trên dashboard: chưa kiểm).
- **[repo]** `index.html:18-21` nạp font `Andika`, `Playpen Sans` từ Google Fonts: offline sẽ mất font, và là request bên thứ ba trong app trẻ em. Nên self-host (`woff2`).
- **[repo]** `audio-engine.ts:326` `fetch('/audio/manifest.json')` chạy được vì có đuôi file. Không thấy `fetch` mp3 trong audio engine; nếu sau này `fetch` + `decodeAudioData` thì kiểm `res.ok`/`status` vì nhánh media không trả status HTTP.
- Cấu hình khởi điểm (đề xuất): `ios: { contentInset: 'never', backgroundColor: '<màu nền app>', allowsLinkPreview: false, preferredContentMode: 'mobile' }`; xử lý notch bằng `env(safe-area-inset-*)` (**[repo]** đã có `viewport-fit=cover`). `scrollEnabled: false` chỉ khi mọi màn tự cuộn bên trong container. Không bật `limitsNavigationsToAppBoundDomains`, không đổi `iosScheme` (đổi scheme = đổi origin, mất `localStorage` — suy luận).
- `preferredContentMode: 'mobile'` làm iPad không nhận UA/layout kiểu desktop; thử cả hai.

### Gaps
- Chưa chạy thử trên simulator.
- Quota và độ bền `localStorage` trong WKWebView của app: WebKit chỉ nói app không phải trình duyệt được tối đa 15% đĩa mỗi origin ([storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)), không nói riêng WKWebView hay custom scheme.

## 5. Một codebase cho web/PWA và Capacitor

### Takeaway
Cùng một bản Vite build, khác biệt qua biến môi trường lúc build (URL API, media) và một lớp adapter mỏng dựa trên `Capacitor.isNativePlatform()`.

### Cited Findings
- `Capacitor.isNativePlatform()` là `true` chỉ khi chạy trong app native; `false` ở trình duyệt và PWA. `getPlatform()` trả `web`/`ios`/`android`; `isPluginAvailable()` để fallback; `convertFileSrc()` đổi đường dẫn file thiết bị thành URL web view đọc được. — [Capacitor utilities](https://capacitorjs.com/docs/basics/utilities)
- Quy trình: build web → `npx cap sync` (copy bundle vào dự án native) → `npx cap run ios` / `open ios`. — [workflow](https://capacitorjs.com/docs/basics/workflow)
- `Preferences` tự fallback `localStorage` trên web. — [docs](https://capacitorjs.com/docs/apis/preferences)

### Inferences
- **[repo]** `lib/media-url.ts` và `api-client.ts` đã có `VITE_MEDIA_BASE_URL`, `VITE_API_BASE_URL`. Build iOS: thêm `.env.ios` + `vite build --mode ios` với API tuyệt đối, **media để trống** (asset lấy từ bundle).
- Asset path dạng `/audio/...`, `/3d/...` giữ nguyên, giữ `base: '/'` của Vite.
- Gom native vào một module (ví dụ `lib/platform.ts`: haptics, storage, lifecycle); component không import plugin trực tiếp. Ẩn trong bản native: lời mời cài PWA, link ngoài không có cổng phụ huynh.
- Trang nội bộ (**[repo]** `AudioAuditStudioPage`) nên loại khỏi bản iOS.

### Gaps
- Không tìm thấy bài viết 2025–2026 đáng tin mô tả cấu trúc dual web/Capacitor trong pnpm monorepo.

## 6. Đi PWA thuần trên iOS 2026 thì mất gì

### Takeaway
Mất App Store (kể cả Kids Category) và cài đặt bị thủ công. Chuyện "xoá sau 7 ngày" áp cho **tab Safari**; web app đã thêm vào Home Screen có bộ đếm riêng.

### Cited Findings
- ITP xoá toàn bộ storage script ghi được (IndexedDB, LocalStorage, SessionStorage, Service Worker…) sau 7 ngày **dùng Safari** không tương tác với site. Web app trên Home Screen "are not part of Safari and thus have their own counter of days of use"; WebKit coi việc bị xoá ở đó là bug nghiêm trọng. (Bài 2020.) — [WebKit 10218](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)
- Eviction theo origin, ít dùng nhất bị xoá trước; `navigator.storage.persist()` được WebKit cấp theo heuristic, ví dụ mở dạng Home Screen Web App; web app standalone có quota như trong trình duyệt. (Bài 2023.) — [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)
- Từ iOS/iPadOS 26, mọi site thêm vào Home Screen mặc định mở dạng web app, không cần manifest; người dùng có thể tắt. — [WebKit Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- iOS không có prompt cài đặt; người dùng tự làm qua Share → Add to Home Screen. Mỗi lần cài có storage riêng. (Trang không ghi ngày.) — [web.dev](https://web.dev/learn/pwa/installation)

### Inferences
- **[repo]** Không thấy service worker (không có `serviceWorker`/workbox trong `src`, `index.html`, `vite.config.ts`, `public/`; không có `vite-plugin-pwa`). Vậy bản "PWA" hiện tại **không chạy offline thật**; muốn đi PWA phải viết service worker và cache 186 MB, có nút `persist()`.
- Dữ liệu tiến độ trong Safari tab và trong web app Home Screen tách nhau: phụ huynh học thử trên Safari rồi "cài" sẽ mất tiến độ nếu không đồng bộ server.
- Phụ huynh tìm app trẻ em trên App Store; PWA không xuất hiện ở đó.
- Audio trên PWA vẫn chịu các hành vi `interrupted`/nút im lặng như mục 3.

### Gaps
- Không tìm thấy thay đổi chính sách eviction nào của WebKit công bố năm 2026. Một số blog 2026 nói PWA cũng bị xoá sau 7 ngày ([MagicBell](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide), đoạn trích) — mâu thuẫn với WebKit, coi là chưa kiểm.
- Hành vi nút im lặng riêng của PWA standalone trên iOS 26/27: chưa kiểm.
