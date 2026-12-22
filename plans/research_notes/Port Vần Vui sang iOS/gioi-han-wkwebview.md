# Giới hạn kỹ thuật và thực hành tốt cho SPA nặng WebGL và âm thanh trong WKWebView (Capacitor) và Safari, iOS/iPadOS 18 và 26 (tính đến 22/12/2026)

Cách đọc: "Cited Findings" là điều đã mở nguồn để kiểm. "Inferences" là suy luận hoặc đề xuất, gồm cả đoạn mã tự viết (chưa biên dịch, chưa chạy trên máy thật). "chưa kiểm" là chỉ thấy qua tóm tắt kết quả tìm kiếm hoặc không có nguồn. iOS 27 đã phát hành (Safari 27.3 có release notes ngày 14/12/2026), nên bản dựng cũng cần thử trên 27.

## WebGL, WebGPU, khung hình và tạm dừng dựng hình

### Takeaway
WebKit cho tối đa 16 context WebGL sống cùng lúc trên luồng chính (4 trong worker) và khi vượt thì ép mất context cũ nhất theo kiểu không khôi phục được bằng `preventDefault()`. Với khoảng 10 cảnh, nên dùng một renderer chung (hoặc 2 đến 3), còn 120 Hz thì coi như không có trong WKWebView.

### Cited Findings
- `maxActiveContexts = 16`, `maxActiveWorkerContexts = 4`; khi vượt, console in "There are too many active WebGL contexts on this page, the oldest context will be lost." — [WebKit source, nhánh main](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/canvas/WebGLRenderingContextBase.cpp)
- Chú thích trong mã ngay chỗ đó: dùng `SyntheticLostContext` nên trang "won't be able to force the restoration of the context by calling preventDefault()" trong handler `webglcontextlost`. — [WebKit source](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/canvas/WebGLRenderingContextBase.cpp)
- Three.js r187 đã tự gắn `webglcontextlost` (gọi `event.preventDefault()`, đặt cờ lost) và khi restored thì chạy lại `initGLContext()`; `canvas.width = Math.floor(width * pixelRatio)`. — [three@0.187.0 WebGLRenderer.js](https://unpkg.com/three@0.187.0/src/renderers/WebGLRenderer.js)
- `WebGLRenderer` có `dispose()`, `forceContextLoss()`, `forceContextRestore()`, `setAnimationLoop()`, `compileAsync()`. — [three.js docs](https://threejs.org/docs/pages/WebGLRenderer.html)
- r187 phát hành 30/10/2026; r188 phát hành 21/12/2026 (một ngày trước ngày ghi chú này). — [npm registry](https://registry.npmjs.org/three)
- MDN khuyên chủ động giải phóng context bằng `WEBGL_lose_context` khi chắc chắn không dùng nữa; hầu như mọi hệ thống hỗ trợ tối thiểu `MAX_TEXTURE_SIZE` 4096; ưu tiên `texStorage` trong WebGL2; tự ước lượng ngân sách VRAM vì WebGL không cho truy vấn. — [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
- Diện tích tối đa một canvas trên iOS là 8192 × 8192 (67.108.864 pixel thiết bị), các nền khác 16384 × 16384; vượt thì bị từ chối và có cảnh báo console. — [WebKit CanvasBase.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/CanvasBase.cpp)
- Số cũ (01/2022, iOS 15): tổng bộ nhớ canvas 384 MB, mỗi canvas tối đa 4096 × 4096; thu canvas về 1×1 khi xong để giải phóng. Giới hạn từng canvas đã lỗi thời (xem dòng trên); mức 384 MB hiện nay chưa kiểm. — [PQINA](https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/)
- WebGL2 có từ Safari 15, chạy trên Metal. — [WebKit, Safari 15](https://webkit.org/blog/11989/new-webkit-features-in-safari-15/)
- Safari 26.0 thêm WebGPU trên iOS/iPadOS và WebKit nói nó "preferred for new sites and web apps". — [WebKit, Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- WebGPU trong WKWebView: một kỹ sư WebKit (thời iOS 18) nói cờ thử nghiệm chỉ tác động Safari, WKWebView có khi tính năng bật mặc định — chưa kiểm trực tiếp. — [Apple forum 770862](https://developer.apple.com/forums/thread/770862)
- 120 Hz: bug 294338 vẫn NEW, chưa ai nhận (sửa lần cuối 24/11/2026). WKWebView bị khoá 60 fps kể cả khi đặt `CADisableMinimumFrameDurationOnPhone`. Safari có thể đạt 120 khi tắt cờ "Prefer Page Rendering Updates Near 60fps"; một số plugin Capacitor/Tauri mở khoá bằng API riêng tư (`PreferPageRenderingUpdatesNear60FPSEnabled`), rủi ro bị từ chối khi duyệt. — [WebKit bug 294338](https://bugs.webkit.org/show_bug.cgi?id=294338)
- Low Power Mode: WebKit hạ `requestAnimationFrame` còn 30 fps có chủ đích (thay đổi từ 2017). — [WebKit bug 168837](https://bugs.webkit.org/show_bug.cgi?id=168837)
- `gsap.ticker.fps(30)` giới hạn ticker; `gsap.ticker.deltaRatio()` cho tỉ lệ thời gian; có `lagSmoothing()`. — [GSAP ticker](https://gsap.com/docs/v3/GSAP/gsap.ticker/)
- `content-visibility: auto` phát sự kiện `contentvisibilityautostatechange`, dùng được để bật/tắt vẽ canvas. — [MDN content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility)
- Capacitor `appStateChange` trên iOS bắn theo `willResignActive`/`didBecomeActive`. — [Capacitor App](https://capacitorjs.com/docs/apis/app)

### Inferences
- Kiến trúc đề xuất: một `WebGLRenderer` duy nhất sống suốt app, đổi `scene/camera` theo màn hình; nếu bắt buộc nhiều canvas thì dispose ngay khi unmount. React 19 StrictMode mount hai lần ở dev nên dễ rò context.

```ts
// Giải phóng khi rời màn hình (chỉ khi renderer thuộc riêng cảnh đó)
return () => {
  renderer.setAnimationLoop(null);
  scene.traverse((o: any) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat().filter(Boolean)) {
      for (const v of Object.values(m)) (v as any)?.isTexture && (v as any).dispose();
      m.dispose();
    }
  });
  renderer.dispose();
  renderer.forceContextLoss();
};
```

```ts
// Sau mất context: Three tự khởi tạo lại nếu được restore. Vì context bị WebKit "recycle"
// không restore qua preventDefault, cần đường lui: remount canvas bằng key mới.
canvas.addEventListener('webglcontextlost', () => {
  const t = setTimeout(() => setCanvasKey(k => k + 1), 1500);
  canvas.addEventListener('webglcontextrestored', () => clearTimeout(t), { once: true });
});
```

```ts
// DPR cap + tạm dừng khi ngoài màn hình hoặc app ẩn
renderer.setPixelRatio(Math.min(devicePixelRatio, isPhone ? 2 : 1.5));
let visible = true;
const sync = () => renderer.setAnimationLoop(visible && !document.hidden ? frame : null);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
document.addEventListener('visibilitychange', sync);
// Capacitor: App.addListener('appStateChange', ({ isActive }) => ...)
```

- Mức cap DPR 2/1.5 là đề xuất kỹ thuật, không có nguồn Apple. Số học color buffer: iPhone 393×852 ở DPR 3 là 1179×2556, khoảng 12 MB mỗi buffer; DPR 2 khoảng 5,4 MB; MSAA và depth nhân thêm.
- Mọi animation phải tính theo delta time, vì tốc độ có thể là 30, 60 hoặc 120 Hz.
- Giữ `WebGLRenderer`, chưa chuyển WebGPU: app còn phải chạy iOS 18.

### Gaps
- Giới hạn context thực tế trên từng máy (một báo cáo nói còn 8 khi dùng video texture, chưa kiểm).
- Không có số Apple công bố cho bộ nhớ canvas/VRAM iPhone so với iPad.
- Low Power Mode trên WKWebView iOS 26/27: chưa có nguồn riêng; cần thử máy thật.
- `OffscreenCanvas` đạt full refresh (bình luận 23/11/2026 trong bug 294338) chưa kiểm.

## Bộ nhớ, tiến trình nội dung bị giết, texture và giải mã

### Takeaway
Apple không công bố hạn mức bộ nhớ của tiến trình WebContent; vượt hạn thì bị jetsam và trang trắng, có thể không hề có sự kiện JS báo trước. Capacitor đã tự `reload()`, nên việc của app là lưu trạng thái để khôi phục và giữ đỉnh bộ nhớ thấp.

### Cited Findings
- Capacitor (main): `webViewWebContentProcessDidTerminate` in "WebView process terminated", gọi `bridge?.reset()` rồi `webView.reload()`; hàm là `open func`. — [WebViewDelegationHandler.swift](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios/Sources/Capacitor/WebViewDelegationHandler.swift)
- Kỹ sư WebKit tái hiện được jetsam thật trên iPhone 17 Pro với một trang nặng (19/04/2026) và lưu ý số pixel màn hình cao làm tốn bộ nhớ hơn. — [WebKit bug 312727](https://bugs.webkit.org/show_bug.cgi?id=312727)
- Người dùng báo WebContent bị giết khi vượt "ActiveHard 2048 MB" trên iPhone 17 Pro (iOS 26.3) dù máy 12 GB — một báo cáo đơn lẻ, chưa kiểm (trang trả 429). — [Apple forum 823061](https://developer.apple.com/forums/thread/823061)
- Người khác báo ngưỡng trên 1,25 GB và không chỉnh được — chưa kiểm. — [Apple forum 771787](https://developer.apple.com/forums/thread/771787)
- `decodeAudioData()` nhiều file song song làm sập tab iOS; người báo thấy cách nhau khoảng 100 ms thì ổn. Bug mở từ 07/2021, vẫn NEW. — [WebKit bug 227636](https://bugs.webkit.org/show_bug.cgi?id=227636)
- `KTX2Loader` phải gọi `detectSupport(renderer)` trước khi load; có `setWorkerLimit()`; hỗ trợ ASTC 4x4/6x6. — [KTX2Loader docs](https://threejs.org/docs/pages/KTX2Loader.html), [r187 source](https://unpkg.com/three@0.187.0/examples/jsm/loaders/KTX2Loader.js)

### Inferences
- Đặt ngân sách tự chọn (ví dụ dưới 300 đến 400 MB tổng cho WebContent trên iPhone cũ) và đo bằng Instruments; đây không phải ngưỡng của Apple.
- Số học texture: 2048² RGBA8 = 16,8 MB (khoảng 22,4 MB có mipmap); ASTC 4×4 (1 byte/pixel) = 4,2 MB (khoảng 5,6 MB). PNG/JPG nhỏ trên đĩa vẫn bung đủ RGBA trong GPU. Nên dùng KTX2 cho texture 3D, giữ cạnh tối đa 2048.

```ts
const ktx2 = new KTX2Loader().setTranscoderPath('/basis/').setWorkerLimit(2).detectSupport(renderer);
gltfLoader.setKTX2Loader(ktx2); // một instance dùng chung; ktx2.dispose() khi thôi dùng
```

- `ImageBitmap` cần `.close()`; không preload toàn bộ tranh cùng lúc.
- Khôi phục sau reload: ghi route và tiến độ vào storage mỗi lần chuyển màn; lúc khởi động đọc lại. Lưu trước, vì không có cơ hội lưu lúc bị giết. `bridge.reset()` nghĩa là listener plugin phải đăng ký lại.

```swift
// WKWebView thuần (không Capacitor)
func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
```

### Gaps
- Tài liệu Apple của delegate này không tải được nội dung (trang render bằng JS).
- Giới hạn giải mã ảnh (tổng pixel ảnh decode) trên iOS 18/26: không tìm được nguồn.
- Có thay được delegation handler của Capacitor từ app để ghi log hay không: chưa kiểm.

## Âm thanh và giọng đọc

### Takeaway
Mặc định Web Audio là `ambient` nên công tắc im lặng làm câm; đặt `navigator.audioSession.type = 'playback'` (từ iOS 17) là cách chuẩn. Với khoảng 1.000 clip: tải theo nhu cầu, giải mã tuần tự, cache LRU; không giữ hết buffer.

### Cited Findings
- Bug 237322 (Web Audio câm khi gạt im lặng, `<audio>` thì vẫn kêu) đóng "CONFIGURATION CHANGED"; kỹ sư WebKit viết (25/09/2024): từ iOS 17 đặt `audioSession.type = "playback"`, mặc định là `ambient`. — [WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322)
- `AudioSession.type` còn thử nghiệm, không Baseline; `playback` là loại độc chiếm, làm dừng âm phát của app khác; có `ambient`, `transient`, `play-and-record`, `auto`. — [MDN AudioSession.type](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type)
- Phía native, `.playback` tiếp tục phát khi gạt im lặng, mặc định không trộn với app khác; `.ambient` bị công tắc im lặng tắt. — [Apple playback](https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback), [Apple ambient](https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/ambient)
- WKWebView có vẻ bỏ qua category `AVAudioSession` của app: bug mở từ 2017, vẫn NEW. — [WebKit bug 167788](https://bugs.webkit.org/show_bug.cgi?id=167788)
- AudioContext bị treo khi ra nền dù đặt `playback`: đã sửa (commit 03/2024, người dùng xác nhận iOS 17.5). — [WebKit bug 261554](https://bugs.webkit.org/show_bug.cgi?id=261554)
- `AudioContext.state` có thêm `interrupted` (gián đoạn ngoài tầm trang), khác `suspended`. — [MDN state](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)
- Tạo hoặc `resume()` context trong user gesture; tạo ngoài gesture thì `suspended`. — [MDN best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- Capacitor đặt `allowsInlineMediaPlayback = true` và `mediaTypesRequiringUserActionForPlayback = []`. — [CAPBridgeViewController.swift](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios/Sources/Capacitor/CAPBridgeViewController.swift) (Safari thường vẫn đòi gesture: [WebKit 2016](https://webkit.org/blog/6784/new-video-policies-for-ios/), chính sách cũ)
- iOS 27: `AVAudioSession` phát bộ thông báo vòng đời mới (deactivation/resumption) thay cho began/ended; Apple khuyên mã mới dùng chúng. — [Apple interruptions](https://developer.apple.com/documentation/avfaudio/handling-audio-interruptions)
- Số cũ, không rõ năm, không nên dựa vào: độ trễ `HTMLAudioElement` tới 0,8 giây và giới hạn số phần tử đồng thời — chưa kiểm. — [W3C CoreMob wiki](https://www.w3.org/community/coremob/wiki/Quality_of_Implementation/Audio.html)
- `getVoices()` trên Safari chỉ liệt kê giọng cài sẵn, không thấy giọng chất lượng cao người dùng tải thêm; vẫn NEW, có người xác nhận 02/11/2026. — [WebKit bug 290497](https://bugs.webkit.org/show_bug.cgi?id=290497)
- Safari 27.0 sửa lỗi `speechSynthesis.cancel()` xoá luôn utterance xếp sau đó, tức iOS 18/26 còn lỗi này. — [Safari 27 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes)

### Inferences
```ts
let ctx: AudioContext | undefined;
export function unlockAudio() {
  const nav = navigator as any;
  if (nav.audioSession) nav.audioSession.type = 'playback';
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') void ctx.resume(); // gồm 'suspended' và 'interrupted'
}
addEventListener('pointerup', unlockAudio);        // không dùng {once:true}: cần mở lại sau gián đoạn
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ctx && ctx.state !== 'running') void ctx.resume();
});
```

```ts
// Giải mã tuần tự + LRU
const cache = new Map<string, AudioBuffer>();
let chain: Promise<unknown> = Promise.resolve();
export function load(url: string): Promise<AudioBuffer> {
  const hit = cache.get(url);
  if (hit) { cache.delete(url); cache.set(url, hit); return Promise.resolve(hit); }
  const job = chain.then(async () => {
    const buf = await ctx!.decodeAudioData(await (await fetch(url)).arrayBuffer());
    cache.set(url, buf);
    if (cache.size > 80) cache.delete(cache.keys().next().value!);
    return buf;
  });
  chain = job.catch(() => {});
  return job;
}
```

- PCM float 44,1 kHz mono khoảng 176 KB mỗi giây; 1.000 clip × 1 giây khoảng 176 MB (stereo gấp đôi). Thời lượng thật của clip trong app chưa đo.
- Swift dự phòng (tác dụng lên âm trong WKWebView không chắc, theo bug 167788; ưu tiên cách JS):

```swift
// AppDelegate, import AVFoundation
try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification,
  object: nil, queue: .main) { n in
    let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
    if raw == AVAudioSession.InterruptionType.ended.rawValue {
        try? AVAudioSession.sharedInstance().setActive(true)
    }
}
```

- `playback` sẽ ngắt nhạc nền của phụ huynh và phát tiếng dù máy đang im lặng; đây là quyết định sản phẩm, nên có nút tắt tiếng trong app.
- Giọng Việt qua Web Speech chỉ làm phương án cuối; clip thu sẵn là chính.

```ts
const pickVi = () => speechSynthesis.getVoices().find(v => v.lang.replace('_', '-') === 'vi-VN');
speechSynthesis.addEventListener('voiceschanged', pickVi);
```

### Gaps
- `speechSynthesis` với `vi-VN` trong WKWebView iOS 18/26 (tên giọng, có cần gesture không, offline không): không tìm được nguồn.
- Cuộc gọi/Siri trong WKWebView iOS 26 có tự đưa context về `running` không: cần thử máy thật.

## Bố cục và nhập liệu

### Takeaway
Dùng `viewport-fit=cover` cùng `env(safe-area-inset-*)`, chặn hành vi kiểu trang web bằng vài dòng CSS, và thử kỹ trên iOS 26 vì còn lỗi viewport chưa sửa.

### Cited Findings
- `viewport-fit=cover` phủ toàn màn hình; phải tự đệm bằng `env(safe-area-inset-top|right|bottom|left)`. — [WebKit, iPhone X](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)
- Hồi quy iOS 26: `viewport-fit=cover`/`height=device-height` không hoạt động đúng; bug 301108 vẫn NEW, còn đính kèm mới đến 11/2026. — [WebKit bug 301108](https://bugs.webkit.org/show_bug.cgi?id=301108)
- Safari 26.0 sửa `lvh`/`vh` bị tính theo small viewport. — [WebKit, Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- `sv*` cố định theo viewport nhỏ nhất (an toàn), `lv*` theo lớn nhất (có thể bị che), `dv*` thay đổi theo thanh công cụ. — [MDN length](https://developer.mozilla.org/en-US/docs/Web/CSS/length)
- `overscroll-behavior: none` chặn cuộn lan và hiệu ứng nảy; `contain` vẫn có thể nảy. — [MDN overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior)
- Capacitor đặt `scrollView.bounces = false`; `allowsLinkPreview`, `scrollEnabled` theo cấu hình; `contentInset` mặc định `never`, `zoomEnabled` mặc định `false`. — [bridge source](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios/Sources/Capacitor/CAPBridgeViewController.swift), [Capacitor config](https://capacitorjs.com/docs/config)
- Khi zoom tắt, Capacitor vô hiệu `pinchGestureRecognizer`. — [delegation handler](https://raw.githubusercontent.com/ionic-team/capacitor/main/ios/Sources/Capacitor/WebViewDelegationHandler.swift)
- Safari từ iOS 10 bỏ qua `user-scalable=no` (người dùng vẫn pinch được). — [WebKit iOS 10](https://webkit.org/blog/7367/new-interaction-behaviors-in-ios-10/)
- Độ trễ chạm 350 ms (không phải 300) là để chờ double-tap; trang có `width=device-width` thì WebKit bỏ độ trễ. — [WebKit 2015](https://webkit.org/blog/5610/more-responsive-tapping-on-ios/)
- `touch-action: manipulation` cho kéo và pinch nhưng bỏ double-tap zoom. — [MDN touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action)
- `-webkit-touch-callout` (không chuẩn) tắt callout khi nhấn giữ. — [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/-webkit-touch-callout); Safari vẫn cần `-webkit-user-select` — [MDN user-select](https://developer.mozilla.org/en-US/docs/Web/CSS/user-select)
- Input có `font-size` từ 16px trở lên thì iOS không tự zoom khi focus. — [CSS-Tricks](https://css-tricks.com/16px-or-larger-text-prevents-ios-form-zoom/)
- `@media (hover: none)` là thiết bị không hover thuận tiện. — [MDN hover](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover)
- Pointer Events có `pointerType`, `pressure`, tilt, kích thước tiếp xúc. — [MDN Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)

### Inferences
```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```
```css
html, body { overscroll-behavior: none; -webkit-text-size-adjust: 100%; }
body { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none;
       -webkit-tap-highlight-color: transparent; }
input, textarea { -webkit-user-select: text; user-select: text; font-size: max(16px, 1em); }
button, a, [role=button] { touch-action: manipulation; }
canvas.interactive { touch-action: none; }
.app { min-height: 100svh; min-height: 100dvh;
  padding: env(safe-area-inset-top) env(safe-area-inset-right)
           env(safe-area-inset-bottom) env(safe-area-inset-left); }
@media (hover: hover) { .card:hover { transform: translateY(-2px); } }
```
```ts
addEventListener('contextmenu', e => e.preventDefault());
```
- Trong Capacitor (không có thanh công cụ Safari) ưu tiên layout `position: fixed; inset: 0` cho khung app, tránh phụ thuộc đơn vị viewport.
- Apple Pencil: `pointerType === 'pen'`; bé thường tì tay, nên bỏ qua con trỏ thứ hai (`isPrimary`).

### Gaps
- `100dvh` hụt đáy và safe-area sai trong WKWebView iOS 26: chỉ thấy qua kết quả tìm kiếm ([forum 803987](https://developer.apple.com/forums/thread/803987)) — chưa kiểm.
- Cách ẩn home indicator (`prefersHomeIndicatorAutoHidden`) và giá trị inset theo từng máy có Dynamic Island: chưa kiểm.
- Hành vi hover/double-tap riêng của Apple Pencil trên iPad: không nghiên cứu sâu được.

## Ngoại tuyến và lưu trữ

### Takeaway
Trên `capacitor://` thực tế không có service worker; hãy đóng gói toàn bộ asset vào app và coi localStorage/IndexedDB là có thể mất, dữ liệu quan trọng đưa sang lưu trữ native.

### Cited Findings
- WKWebView chỉ mở service worker khi dùng App-Bound Domains; worker chỉ nạp được qua HTTP/HTTPS, scheme `capacitor://` là rào cản (bình luận 2023; yêu cầu hỗ trợ scheme tuỳ biến vẫn còn 02/2025). — [WebKit bug 206741](https://bugs.webkit.org/show_bug.cgi?id=206741)
- `WKAppBoundDomains` tối đa 10 domain; nội dung cục bộ luôn được coi là app-bound. — [WebKit App-Bound Domains](https://webkit.org/blog/10882/app-bound-domains/)
- Capacitor: nếu có `WKAppBoundDomains` nên bật `limitsNavigationsToAppBoundDomains`, kéo theo chặn điều hướng ra ngoài danh sách. — [Capacitor config](https://capacitorjs.com/docs/config)
- Quota (Safari 17+): app trình duyệt tối đa 60% đĩa mỗi origin, 80% tổng; app khác 15% và 20%; web app trên Home Screen như trình duyệt. Có eviction, `persist()` cấp theo heuristic. — [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) (2023; chưa thấy bản thay thế)
- Capacitor cảnh báo hệ điều hành có thể thu hồi localStorage và IndexedDB khi thiếu dung lượng; khuyên Preferences cho dữ liệu nhỏ, SQLite cho dữ liệu lớn. — [Capacitor storage](https://capacitorjs.com/docs/guides/storage)

### Inferences
- App WKWebView thuộc nhóm "app khác" (15%/20%); bài WebKit không nêu tên WKWebView.
- Tắt đăng ký service worker trong bản native: `if (!Capacitor.isNativePlatform()) registerSW();`
- Đóng gói asset: không phụ thuộc eviction, chạy ngoại tuyến từ lần mở đầu. 1.000 MP3 nên nằm trong bundle; `fetch` cục bộ rồi giải mã theo nhu cầu.
- Tiến độ học: `@capacitor/preferences`.

### Gaps
- Luật xoá sau 7 ngày không tương tác (ITP) áp vào WKWebView thế nào: chưa kiểm.
- Trình phục vụ asset của Capacitor có đáp Range request và cache ra sao cho 1.000 file: chưa kiểm.

## Hiệu năng giao diện: backdrop-filter, bóng, filter, GSAP

### Takeaway
`backdrop-filter` tốn thêm lượt dựng hình, nhất là khi đặt đè lên canvas đang chạy; chỉ giữ ở vài bề mặt tĩnh, và đừng rải `will-change`.

### Cited Findings
- WebKit (bài giới thiệu, cũ): backdrop filter buộc engine thêm lượt dựng, chỉ dùng nơi thật cần — trích qua tìm kiếm, chưa kiểm trực tiếp. — [WebKit backdrop filters](https://webkit.org/blog/3632/introducing-backdrop-filters/)
- `will-change` là phương án cuối; lạm dụng gây tốn bộ nhớ và có thể chậm đi. — [MDN will-change](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change)
- `content-visibility` có từ Safari 18.0. — [WebKit, Safari 18.0](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/)
- `ScrollTrigger.config({ ignoreMobileResize: true })` bỏ refresh khi chiều cao đổi dưới ngưỡng 25% trên thiết bị chỉ cảm ứng; refresh mặc định cũng chạy ở `visibilitychange`. — [GSAP config](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.config())
- `normalizeScroll` cho kết quả lẫn lộn trên iPhone theo báo cáo diễn đàn — chưa kiểm. — [GSAP forum](https://gsap.com/community/forums/topic/36502-scrolltriggernormalizescroll-doesnt-work-on-some-ios-devices/)

### Inferences
```ts
ScrollTrigger.config({ ignoreMobileResize: true });
useGSAP(() => { /* tween + ScrollTrigger */ }, { scope: ref }); // tự dọn khi unmount
```
```css
.glass { -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
.over-webgl { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgb(255 255 255 / .88); }
.long-list > * { content-visibility: auto; contain-intrinsic-size: auto 120px; }
```
- Safari 18 nên dùng cả tiền tố `-webkit-`; kiểm lại output của Tailwind v4.
- Chỉ animate `transform`/`opacity`; bóng lớn hoặc `filter: blur()` động nên thay bằng ảnh/gradient dựng sẵn.
- Một ScrollTrigger cho mỗi nhóm (`ScrollTrigger.batch`) thay vì mỗi phần tử một cái.

### Gaps
- Không có số đo công khai 2024 đến 2026 về chi phí `backdrop-filter`, `box-shadow`, hay số ScrollTrigger tối đa trên iPhone. Phải tự đo bằng Safari Web Inspector (Timelines, Layers).

## Haptics

### Takeaway
Trong Capacitor dùng `@capacitor/haptics`; mẹo `<input type="checkbox" switch>` không còn đáng tin từ iOS 26.5.

### Cited Findings
- Vibration API không Baseline (iOS không hỗ trợ). — [MDN Vibration](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API)
- Switch có haptic từ Safari 18.0; WebKit đã sửa để đòi user activation (RESOLVED FIXED, 01/2025). — [WebKit bug 285120](https://bugs.webkit.org/show_bug.cgi?id=285120)
- Thư viện `ios-haptics` ghi chỉ chạy iOS 17.4 đến 26.4 vì Apple vá ở 26.5 — nguồn bên thứ ba; release notes Safari 26.5 mà tôi lọc từ khoá không nhắc. — [README 3.1.1](https://unpkg.com/ios-haptics@3.1.1/README.md), [Safari 26.5](https://developer.apple.com/documentation/safari-release-notes/safari-26_5-release-notes)
- `@capacitor/haptics` có `impact`, `notification`, `vibrate`, `selectionStart/Changed/End`; thiết bị không có Taptic Engine thì lời gọi resolve mà không làm gì. — [Capacitor Haptics](https://capacitorjs.com/docs/apis/haptics)

### Inferences
```ts
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
export const tap = () => Capacitor.isNativePlatform()
  ? Haptics.impact({ style: ImpactStyle.Light }) : Promise.resolve();
export const success = () => Capacitor.isNativePlatform()
  ? Haptics.notification({ type: NotificationType.Success }) : Promise.resolve();
```
- Bản web/PWA trên iOS: coi như không có haptic, phản hồi bằng hình và tiếng.
- iPad phần lớn không có Taptic Engine, nên haptic không được mang thông tin duy nhất.

### Gaps
- Không tìm được xác nhận chính thức của Apple về thay đổi ở iOS 26.5.
