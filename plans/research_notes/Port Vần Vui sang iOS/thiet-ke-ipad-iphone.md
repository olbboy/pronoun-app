# Thiết kế và bố cục cho app web (WKWebView + Capacitor) trên iPhone và iPad, dành cho trẻ 3–6 tuổi

Trạng thái: ngày 22/12/2026.

**Từ dùng trong ghi chú** (định nghĩa một lần):
- **pt**: đơn vị bố cục của iOS. Trong WKWebView có `width=device-width`, 1 pt = 1 CSS px.
- **DPR / scale**: số điểm ảnh vật lý trên một pt.
- **safe area / inset**: phần màn hình không bị tai thỏ, Dynamic Island, thanh Home hay thanh trạng thái che. "Inset" là khoảng phải chừa ở mỗi cạnh.
- **window controls**: ba nút đóng, thu nhỏ, sắp xếp cửa sổ ở góc trên trái trên iPadOS 26 trở lên.
- **size class**: hệ thống phân loại bề ngang/bề cao là *compact* (hẹp) hay *regular* (rộng).
- **HIG**: Human Interface Guidelines của Apple.

**Ghi chú về độ tin cậy**: "chưa kiểm" nghĩa là chưa tự mở nguồn hoặc chưa thử trên máy. Các đoạn mã CSS/JS/Swift là đề xuất của người nghiên cứu, **chưa chạy thử trên thiết bị**.

**Ba điều làm thay đổi đề bài (đọc trước)**:
1. Danh sách máy trong đề bài đã cũ. Đã có iPhone 18 Pro / 18 Pro Max, iPhone Duo (máy gập) và iPad mini A20 Pro.
2. Ngưỡng chạm 56px của dự án (và cả mức 60–75pt) thấp hơn nhiều so với khuyến nghị 2 cm của NN/g cho trẻ nhỏ (khoảng 104–128pt).
3. Build bằng SDK iOS 27 thì không còn cách nào tắt việc đổi kích thước cửa sổ trên iPad. Bố cục bắt buộc phải co giãn.

## 1. Ma trận thiết bị: viewport, DPR, safe area

### Takeaway
iPhone hiện hành rộng 375–440 pt khi dọc (@3x, riêng SE @2x), inset trên 47–68 pt, inset dưới 34 pt. Khi ngang, inset hai bên 47–68 pt và dưới 20 pt. iPad rộng 744–1032 pt (@2x), số đo mới nhất cho inset 32 trên / 20 dưới ở cả hai chiều.

### Cited Findings

Inset ghi theo thứ tự trên / dưới / trái / phải. Số liệu lấy từ [screens.guide/guide](https://screens.guide/guide) (nguồn bên thứ ba, đo trên simulator), trừ khi ghi khác. Cỡ ngang trong bảng là đảo chiều của cỡ dọc.

| Thiết bị | Dọc (pt) | Ngang (pt) | DPR | Inset dọc | Inset ngang |
|---|---|---|---|---|---|
| iPhone SE (gen 3) | 375×667 | 667×375 | 2 | 20/0/0/0 | 0/0/0/0 |
| iPhone 16e | 390×844 | 844×390 | 3 | 47/34/0/0 | 0/20/47/47 |
| iPhone 17e | 390×844 | 844×390 | 3 | 47/34/0/0 | chưa kiểm (nguồn không có) |
| iPhone 17 | 402×874 | 874×402 | 3 | 62/34/0/0 | 0/20/62/62 |
| iPhone 17 Pro | 402×874 | 874×402 | 3 | 62/34/0/0 | chưa kiểm |
| iPhone 17 Pro Max | 440×956 | 956×440 | 3 | 62/34/0/0 | 0/20/62/62 |
| iPhone Air | 420×912 | 912×420 | 3 | 68/34/0/0 | 0/20/68/68 |
| iPhone 18 Pro | 402×874 | 874×402 | 3 | 62/34/0/0 | chưa kiểm |
| iPhone 18 Pro Max | 440×956 | 956×440 | 3 | 62/34/0/0 | chưa kiểm |
| iPhone Duo (màn ngoài) | 466×678 | 678×466 | 3 | 0/34/0/**84** | 0/34/**84**/0 |
| iPhone Duo (màn trong) | xem Gaps | xem Gaps | — | 82/34/0/0 | 0/34/0/**84** |
| iPad mini (A17 Pro) | 744×1133 | 1133×744 | 2 | 32/20/0/0 | 32/20/0/0 |
| iPad mini (A20 Pro, mới nhất) | 756×1158 | 1158×756 | 2 | 32/20/0/0 | chưa kiểm |
| iPad (A16) | 820×1180 | 1180×820 | 2 | 32/20/0/0 | 32/20/0/0 |
| iPad Air 11" (M4) | 820×1180 ¹ | 1180×820 | 2 | chưa kiểm | chưa kiểm |
| iPad Air 13" (M4) | 1024×1366 ¹ | 1366×1024 | 2 | chưa kiểm | chưa kiểm |
| iPad Pro 11" (M5) | 834×1210 | 1210×834 | 2 | 32/20/0/0 | 32/20/0/0 |
| iPad Pro 13" (M5) | 1032×1376 | 1376×1032 | 2 | 32/20/0/0 | 32/20/0/0 |

¹ Suy ra từ độ phân giải Apple công bố chia 2: 2360×1640 và 2732×2048, 264 ppi, chip M4 — [Apple iPad Air specs](https://www.apple.com/ipad-air/specs/).

- iPad mini hiện hành là A20 Pro, 2316×1512, 326 ppi — [Apple iPad mini specs](https://www.apple.com/ipad-mini/specs/).
- Một nguồn khác xác nhận cỡ và inset dọc của họ iPhone 17, Air (68), 17e (47/34), SE 2022 — [DeviceViewportReference](https://raw.githubusercontent.com/MeViksry/DeviceViewportReference/main/README.md).
- iPhone 18 Pro: 402×874, 62/34, bo góc 62 pt, đo ngày 09/11/2026 — [screens.guide iPhone 18 Pro](https://screens.guide/devices/iphone-18-pro).
- Size class: iPhone dọc là compact × regular. Ngang thì iPhone thường là compact × compact, còn 17 Pro Max và Air là **regular × compact**. iPad toàn màn hình là regular × regular — [screens.guide/guide](https://screens.guide/guide).
- Lề nội dung hệ thống: 16 pt (đa số iPhone), 20 pt (Air, Pro Max, Duo, iPad). Thanh tab iOS 26/27 trên iPhone 16 là viên nang cao 62 pt, cách mép dưới 21 pt — [screens.guide/guide](https://screens.guide/guide).

### Inferences
- **Đừng ghi cứng con số inset nào.** Dùng `env(safe-area-inset-*)` và `viewport-fit=cover`. Bảng chỉ để chọn kích thước kiểm thử.
- Duo có inset **lệch một bên** (84 pt). CSS phải dùng riêng `left` và `right`, không giả định hai bên bằng nhau. Không viết `padding-inline: env(safe-area-inset-left)`.
- Bộ viewport nên chạy trong `qa:visual`: 375×667, 390×844, 440×956, 844×390, 956×440, 466×678, 744×1133, 820×1180, 1180×820, 1376×1032, cộng vài cỡ cửa sổ hẹp/lùn (ví dụ 500×700, 1000×500).

```css
/* <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"> */
:root{
  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
  --sal: env(safe-area-inset-left, 0px);
  --sar: env(safe-area-inset-right, 0px);
  --gutter: 16px;
}
.app{ height:100dvh; }
.scene{ position:fixed; inset:0; }            /* WebGL/tranh: tràn viền */
.hud{ position:fixed; inset:0; pointer-events:none;
  padding: max(var(--sat),12px) max(var(--sar),var(--gutter))
           max(var(--sab),12px) max(var(--sal),var(--gutter)); }
.hud > *{ pointer-events:auto; }
```

### Gaps
- Inset ngang của 17e, 17 Pro, 18 Pro/Pro Max, mini A20; toàn bộ inset iPad Air M4.
- Inset trên của iPad: screens.guide đo 32 pt; các trang khác ghi 24 pt (chỉ thấy trong kết quả tìm kiếm — chưa kiểm). Khác biệt này có thể do phiên bản iPadOS.
- Cỡ màn trong của iPhone Duo: các nguồn mâu thuẫn (951×669 so với 890×626), chỉ thấy trong kết quả tìm kiếm — chưa kiểm. Xem [individuation.dev](https://individuation.dev/guides/iphone-duo-screen-sizes/).
- Trang Layout HIG (cập nhật 09/09/2026) bản tải được không còn bảng kích thước máy — [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout).

## 2. Cửa sổ iPadOS, window controls, và thứ thay thế `UIRequiresFullScreen`

### Takeaway
`UIRequiresFullScreen` đã bị khai tử và từ iOS/iPadOS 27 không còn chặn đổi cỡ. Không có "key thay thế": app phải co giãn, hỗ trợ mọi hướng, và có thể *đề nghị* cỡ tối thiểu. Window controls **không** lộ ra qua `env()`, nên app Capacitor phải tự lo.

### Cited Findings
- Từ iPadOS 26, key này và chế độ tương thích của nó bị deprecated và sẽ bị bỏ qua trong bản tương lai — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key) (sửa 09/10/2026).
- Build bằng SDK iOS 27 trở lên: key không còn giữ app khỏi bị đổi cỡ. Hệ thống đổi cỡ kiểu "rời rạc": trong lúc kéo cửa sổ cỡ không đổi, thả tay mới đổi — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key).
- Apple yêu cầu: có launch screen (**bắt buộc khi nộp App Store từ iOS 27**), hỗ trợ mọi hướng màn hình, bỏ key — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key).
- Cỡ tối thiểu đặt qua `UISceneSizeRestrictions.minimumSize` (ví dụ 500 pt). Đây chỉ là mong muốn, không chặn được xoay máy. `prefersInterfaceOrientationLocked` cho phép *xin* khoá hướng, không được bảo đảm — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key).
- Với game và cảnh nặng: chỉ tải lại tài nguyên khi `isInteractivelyResizing` đã về false — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key).
- iPadOS có hai chế độ: Full screen và Windowed (kéo cỡ tự do), do người dùng chọn trong cài đặt — [HIG Windows](https://developer.apple.com/design/human-interface-guidelines/windows).
- HIG: khi ở dạng cửa sổ, window controls nằm ở cạnh đầu thanh công cụ và có thể che nút. Hãy dời nút vào trong khi controls xuất hiện — [HIG Windows](https://developer.apple.com/design/human-interface-guidelines/windows).
- UIKit cho layout guide tránh controls: `layoutGuide(for: .margins(cornerAdaptation: .horizontal))`. Có thể chọn kiểu controls qua `preferredWindowingControlStyle(for:)` (ví dụ `.unified`) — [WWDC25 phiên 282](https://developer.apple.com/videos/play/wwdc2025/282/).
- Capacitor issue #8172: nút cửa sổ đè lên nội dung web, không có API hay sự kiện để phát hiện. Đóng ngày 24/02/2026 khi dọn backlog, không thấy bản sửa. Cách né được nêu là `UIDesignRequiresCompatibility=YES`, đổi lại mất giao diện iPadOS 26 — [capacitor#8172](https://github.com/ionic-team/capacitor/issues/8172).
- HIG: bố cục theo **size class / không gian thực có**, không theo loại máy hay hướng. Cửa sổ có thể rất rộng-lùn hoặc cao-hẹp. Giữ nguyên chức năng khi đổi cỡ. Tranh nền phải phóng cho lấp đầy, không đổi tỉ lệ, và cần vẽ dư ra ngoài vùng thường thấy — [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout).
- `ios.contentInset` của Capacitor mặc định là `never` — [Capacitor config](https://capacitorjs.com/docs/config).

### Inferences
- **Đừng dựa vào cách né `UIDesignRequiresCompatibility`**: đó là khoá tạm; việc nó còn tác dụng với SDK iOS 27 hay không là chưa kiểm.
- Ba cách tránh window controls, từ rẻ đến chắc:
  1. **Thiết kế né**: thanh kính trên cùng là viên nang *căn giữa*, không đặt gì ở góc trên trái. Nút "Về nhà" nằm ở dock dưới.
  2. **Chừa cố định** `padding-left` khoảng 80px ở thanh trên khi đang ở dạng cửa sổ (con số 80 là ước đoán — chưa kiểm).
  3. **Plugin native nhỏ** đọc layout guide và bơm biến CSS (bền nhất).
- CSS phản ứng theo **hình dạng cửa sổ**, không theo user agent. Stage Manager, Split View, Slide Over với WebView chỉ là "viewport đổi cỡ".

```swift
// Đề xuất, chưa chạy thử: bơm khoảng window controls vào CSS
override func viewDidLayoutSubviews() {
  super.viewDidLayoutSubviews()
  if #available(iOS 26.0, *) {
    let g = view.layoutGuide(for: .margins(cornerAdaptation: .horizontal))
    let left = max(0, g.layoutFrame.minX - view.layoutMargins.left)
    webView?.evaluateJavaScript(
      "document.documentElement.style.setProperty('--wc-left','\(left)px')")
  }
}
```

```css
.topbar{ position:fixed; top:max(var(--sat),10px); left:50%; translate:-50% 0;
  width:min(640px, 100% - 2*max(var(--wc-left,0px) + 8px, var(--gutter))); }

.page{ container-type:size; container-name:page; }
@container page (width < 600px)  { .cards{ grid-template-columns:1fr 1fr; } }
@container page (width >= 900px) { .cards{ grid-template-columns:repeat(4,1fr); } }
@container page (aspect-ratio > 3/2) { .story{ grid-template-columns:3fr 2fr; } }
/* lùn: iPhone ngang HOẶC cửa sổ iPad bị ép thấp */
@media (height <= 500px) { .dock{ /* xem mục 4 */ } }
```

```js
// Chỉ cấp phát lại canvas WebGL sau khi ngừng đổi cỡ
let t; new ResizeObserver(([e]) => { clearTimeout(t); t = setTimeout(() => {
  const {width, height} = e.contentRect, dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr); renderer.setSize(width, height, false);
  camera.aspect = width/height; camera.updateProjectionMatrix();
}, 120); }).observe(document.querySelector('.scene'));
```

### Gaps
- Kích thước thật của cụm window controls theo pt: không tìm được.
- Bề ngang cụ thể của Split View / Slide Over trên iPadOS 26–27: không tìm được nguồn chính thức. Cần đo trên simulator.
- Trạng thái Slide Over trên các bản iPadOS 26.x/27 chưa kiểm (HIG Layout vẫn nhắc đến Slide Over khi nói về size class).
- Không có tài liệu nào mô tả riêng WKWebView nhận gì khi ở dạng cửa sổ.

## 3. HIG áp dụng: điều hướng, Liquid Glass, vùng chạm, chữ, con trỏ, bàn phím, Pencil

### Takeaway
Với app trẻ em 3–5 mục, giữ **một thanh tab/dock**, không làm sidebar. Kính mờ chỉ dành cho lớp điều khiển. 44×44 pt là mức mặc định cho người lớn; trẻ nhỏ cần to gấp bội.

### Cited Findings

**Tab bar và sidebar**
- iOS: tab bar nổi ở đáy, trên nền Liquid Glass. iPadOS: tab bar hệ thống nằm **gần đỉnh**, có thể chuyển thành sidebar. "Prefer a tab bar for navigation" — [HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars).
- Tab bar để điều hướng, không để làm hành động. Đừng ẩn hay vô hiệu tab. Tránh tab "More". Có nhãn chữ. Khi nội dung nhiều màu, ưu tiên tab đơn sắc hoặc màu nhấn đủ tương phản — [HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars).
- Sidebar cần nhiều chỗ cả hai chiều; thiếu chỗ thì tab bar tốt hơn — [HIG Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars).

**Liquid Glass**
- Chỉ cho lớp điều khiển/điều hướng; "Don't use Liquid Glass in the content layer"; dùng tiết chế — [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials).
- Bản *regular* làm mờ và chỉnh độ sáng nền, dùng khi có chữ. Bản *clear* cho nền tranh/ảnh giàu chi tiết; nền sáng thì thêm lớp tối 35% — [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials).
- Thay vì đặt nền đặc dưới thanh điều khiển, dùng "scroll edge effect"; tranh toàn màn phải chạy xuống dưới tab bar — [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout).
- `prefers-reduced-transparency` **không** được Safari / iOS Safari hỗ trợ ở bất kỳ bản nào, kể cả 27.4 TP — [caniuse](https://caniuse.com/wf-prefers-reduced-transparency).
- Safari 26 áp được `backdrop-filter` lên nội dung phía sau WebView trong suốt — [WebKit Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/).

**Vùng chạm**
- iOS/iPadOS: mặc định 44×44 pt, tối thiểu 28×28 pt. Chừa khoảng 12 pt quanh phần tử có viền, 24 pt quanh phần tử không viền — [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).
- NN/g khuyến nghị **ít nhất 2 cm × 2 cm** cho trẻ nhỏ (gấp 4 lần diện tích mức 1×1 cm người lớn). Trẻ 3–5 tuổi làm được chạm, vuốt, kéo — [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/) (bài năm **2018**).
- Trẻ mẫu giáo hay tì cổ tay lên mép dưới tablet, nên nút đặt sát mép dưới dễ bị chạm nhầm — [Joan Ganz Cooney Center / Sesame Workshop](https://joanganzcooneycenter.org/?p=19607) (tài liệu khoảng **2012**; bản PDF đầy đủ chưa đọc).
- Sago Mini Jinja's Garden (3–6 tuổi, giải ADA 2026): vuốt để di chuyển, không cần đọc, không đếm giờ — [Apple Design Awards](https://developer.apple.com/design/awards/).

**Chữ (Dynamic Type)**
- iOS: mặc định 17 pt, tối thiểu 11 pt. Nên cho phóng chữ ít nhất 200%. Tương phản: 4.5:1 cho chữ đến 17 pt, 3:1 cho 18 pt hoặc chữ đậm — [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).
- Cỡ "Large" mặc định (cỡ/leading): Large Title 34/41, Title1 28/34, Title2 22/28, Title3 20/25, Body 17/22, Subhead 15/20, Footnote 13/18, Caption2 11/13 — [HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography).

**Giảm chuyển động**
- Khi bật Reduce Motion: siết spring, bám theo ngón tay, tránh hiệu ứng chiều sâu z, thay trượt bằng mờ dần, không animate vào/ra blur — [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).

**Con trỏ / trackpad trên iPad**
- Ba hiệu ứng: *highlight* (nhóm nút trên thanh), *lift* (nút đứng riêng), *hover* (phần tử lớn, tự chỉnh scale/tint/shadow). Vùng nhận thêm ~12 pt (có viền), ~24 pt (không viền); các nút trên thanh nên liền vùng — [HIG Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices).

**Bàn phím**
- Hỗ trợ Full Keyboard Access; không chiếm phím tắt chuẩn; chỉ đặt phím tắt cho lệnh dùng nhiều; Esc = huỷ, ⌘. = huỷ thao tác, ⌘, = cài đặt — [HIG Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards).

**Apple Pencil**
- Mọi nút phải nhận cả Pencil; hover chỉ để xem trước, không kích hoạt hành động; khi tô/viết thì vẽ ngay lúc chạm, không bắt chọn chế độ — [HIG Apple Pencil](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble).

### Inferences
- **Quy đổi 2 cm ra pt** (tính từ ppi/scale): iPad 264 ppi ≈ 104 pt; iPhone 460 ppi @3x ≈ 121 pt; iPad mini 326 ppi ≈ 128 pt. Ngược lại, 56 px trên iPhone chỉ ≈ 9 mm; 75 pt trên iPad ≈ 14 mm.
- Đề xuất bậc kích thước (phán đoán của người nghiên cứu): nút chơi chính 96–128 pt; nút phụ / mục dock 72–80 pt; 56 pt là sàn tuyệt đối; khoảng cách ≥ 12–24 pt. Nút dành riêng cho phụ huynh theo 44 pt.
- Vì trẻ tì tay ở mép dưới: dock cách mép dưới rộng rãi (≥ inset + 12 pt), không đặt hành động phá tiến độ ở dock.
- Trên iPad, dock ở đáy trái với thói quen iPadOS (tab ở đỉnh), nhưng hợp tầm tay trẻ. Nên giữ dock đáy và thử với trẻ thật.
- Kính mờ trên WebGL đang chạy phải tính lại blur mỗi khung hình. Giữ **tối đa 2 bề mặt kính** (thanh trên, dock), diện tích nhỏ, không animate giá trị blur. Cảnh động mạnh thì dùng nền đục hơn.
- Vì không có `prefers-reduced-transparency`, nên có công tắc "Giảm trong suốt" trong khu phụ huynh, hoặc đọc `UIAccessibility.isReduceTransparencyEnabled` bằng plugin native rồi gắn class.
- Dynamic Type: `font: -apple-system-body` trên phần tử gốc của khu phụ huynh thường theo cỡ chữ hệ thống trong WebKit — chưa kiểm trong lần này.

```css
.glass{ background:rgb(255 252 244 / .72);
  -webkit-backdrop-filter:blur(16px) saturate(1.6); backdrop-filter:blur(16px) saturate(1.6);
  border:1px solid rgb(255 255 255 / .55); box-shadow:0 8px 28px rgb(40 30 20 / .16); }
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
  .glass{ background:rgb(255 252 244 / .96); } }
@media (prefers-contrast: more){ .glass{ background:#fffcf4; border:2px solid #2b2118;
  -webkit-backdrop-filter:none; backdrop-filter:none; } }
:root.reduce-transparency .glass{ background:#fffcf4; -webkit-backdrop-filter:none; backdrop-filter:none; }
@media (hover:hover) and (pointer:fine){
  .btn{ transition:scale .18s, box-shadow .18s; }
  .btn:hover{ scale:1.04; box-shadow:0 10px 24px rgb(0 0 0 / .18); } }
.btn:focus-visible{ outline:4px solid #1d6fd6; outline-offset:3px; }
```

### Gaps
- Không tìm được nghiên cứu bình duyệt nào xác nhận ngưỡng cụ thể "60–75pt+" cho trẻ 3–6. Bản preprint của Anthony và cộng sự (tỉ lệ chạm trượt theo tuổi và cỡ mục tiêu) trả lỗi HTTP 500 khi mở: [IJHCS 2019 preprint](https://init.cise.ufl.edu/wp-content/uploads/sites/378/2019/03/anthony-et-al-IJHCS2019-MTAGIC-final-preprint.pdf).
- `prefers-contrast` trên iOS Safari: chưa kiểm phiên bản hỗ trợ.
- Chi phí hiệu năng của `backdrop-filter` trên canvas WebGL trong WKWebView: không có số đo; phải tự đo trên máy yếu nhất (SE, iPad A16).

## 4. iPhone nằm ngang: inset trái/phải, dock đáy hay ray bên

### Takeaway
Khi ngang, chiều cao chỉ còn 375–466 pt, còn hai bên mất 47–68 pt mỗi cạnh. Nên chuyển dock thành **ray dọc** ở một cạnh và cho cảnh tràn viền.

### Cited Findings
- Inset ngang: trái = phải = 47–68 pt, dưới 20 pt, trên 0 (SE bằng 0 cả bốn) — [screens.guide/guide](https://screens.guide/guide).
- Đặt chữ, nút, vùng chạm trong safe area; nền chạy sát mép — [screens.guide/guide](https://screens.guide/guide).
- Apple: tab bar iPhone nằm ngang vẫn ở **đáy**, icon và nhãn xếp cạnh nhau cho thấp — [HIG Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars).
- iPhone Duo có inset một bên 84 pt — [screens.guide/guide](https://screens.guide/guide).

### Inferences
- Ray bên là lệch khỏi HIG (HIG giữ tab bar ở đáy). Đổi lại được thêm chiều cao cho tranh, hợp kiểu game. Phương án bám HIG: dock đáy thấp (~64 pt), ngang.
- Ray bên tốn khoảng 80 pt ngang: máy 844 pt còn 844 − 47×2 − 80 ≈ 670 pt cho nội dung; SE còn ≈ 587 pt.
- Không tự đoán tai thỏ ở bên nào: cả hai bên đều có inset bằng nhau trên iPhone thường.

```css
.dock{ position:fixed; display:flex; gap:12px; left:50%; translate:-50% 0;
  bottom:calc(var(--sab) + 10px); }
@media (orientation:landscape) and (height <= 500px){
  .dock{ flex-direction:column; left:auto; translate:0 -50%; bottom:auto;
    top:50%; right:max(var(--sar), 12px); }
  .page{ padding-right:calc(max(var(--sar),12px) + 88px); padding-left:max(var(--sal),12px); }
}
```

### Gaps
- Không tìm được hướng dẫn chính thức của Apple về "ray bên" trong bố cục compact-height cho app thường.

## 5. Chuyển động: spring của Apple, tái tạo trên web, View Transitions, scroll-driven

### Takeaway
Apple mô tả spring bằng `duration` + `bounce`; khi phân vân dùng bounce 0, vui nhộn thì 0.15–0.3. Trên web: `linear()` (Safari 17.2+), View Transitions cùng tài liệu (18.0+), khác tài liệu (18.2+), scroll-driven (26.0+).

### Cited Findings
- Mặc định SwiftUI: bounce 0. ~0.15 hơi nảy; ~0.3 nảy rõ; trên ~0.4 dễ quá đà. Bounce thêm vào hợp với chuyển động kết thúc một cử chỉ. Có preset `.smooth`, `.snappy`, `.bouncy` — [WWDC23 "Animate with springs"](https://developer.apple.com/videos/play/wwdc2023/10158/).
- Quy đổi: mass = 1, stiffness = (2π ÷ duration)² — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/).
- `linear()` được thêm ở Safari 17.2 — [WebKit 17.2](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/).
- `document.startViewTransition()` có từ Safari 18 — [WebKit 18.0](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/).
- Safari 18.2: `@view-transition` (khác tài liệu), `pageswap`/`pagereveal`, view transition class và type — [WebKit 18.2](https://webkit.org/blog/16301/webkit-features-in-safari-18-2/).
- Safari 26.0: scroll-driven animations (`animation-timeline: view()`), thêm WebGPU — [WebKit 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/).

### Inferences
- Hệ số cản suy từ điều kiện tắt dần tới hạn: tỉ số cản ζ = 1 − bounce, damping = 4π(1−bounce)/duration (với bounce ≥ 0). Công thức damping trên trang WWDC trích ra bị mất dấu ngoặc nên không chép nguyên.
- Giá trị `linear()` dưới đây do người nghiên cứu **tính bằng script** từ mô hình trên (không phải số Apple công bố). Cặp (duration, bounce) cũng là lựa chọn đề xuất.

```css
:root{
  /* duration .5, bounce 0  → chuyển trang, sheet */
  --spring-smooth: linear(0,0.049,0.157,0.285,0.411,0.526,0.624,0.706,0.772,0.825,0.867,0.899,0.924,0.943,0.957,0.968,0.976,0.983,0.987,0.99,0.993,0.995,0.996,0.997,1);
  --spring-smooth-t: 673ms;
  /* duration .4, bounce .15 → nhấn/thả nút */
  --spring-snappy: linear(0,0.047,0.154,0.287,0.422,0.548,0.658,0.749,0.822,0.878,0.92,0.951,0.972,0.987,0.996,1.002,1.005,1.006,1.006,1.006,1.005,1.004,1.003,1.003,1);
  --spring-snappy-t: 513ms;
  /* duration .5, bounce .3  → khen thưởng, nhân vật */
  --spring-bouncy: linear(0,0.061,0.201,0.372,0.542,0.693,0.815,0.908,0.972,1.013,1.036,1.045,1.045,1.041,1.033,1.025,1.018,1.011,1.006,1.003,1,0.999,0.998,0.998,1);
  --spring-bouncy-t: 728ms;
}
.btn{ transition:scale var(--spring-snappy-t) var(--spring-snappy); touch-action:manipulation; }
.btn:active{ scale:.94; transition-duration:80ms; }
@media (prefers-reduced-motion: reduce){
  .btn{ transition-duration:1ms; }
  ::view-transition-group(*){ animation:none; }
}
```

```js
// GSAP: dùng chính mô hình spring làm ease (duration d, bounce b)
const spring = (d, b, T) => (p) => {
  const t = p*T, w = 2*Math.PI/d, z = 1-b;
  if (p === 1) return 1;
  if (z >= 1) return 1 - Math.exp(-w*t)*(1 + w*t);
  const wd = w*Math.sqrt(1 - z*z);
  return 1 - Math.exp(-z*w*t)*(Math.cos(wd*t) + (z*w/wd)*Math.sin(wd*t));
};
gsap.to(el, { x: 0, duration: 0.73, ease: spring(0.5, 0.3, 0.73) });

// View Transition có dự phòng
const go = (update) => document.startViewTransition ? document.startViewTransition(update) : update();
```

- Capacitor app là SPA nên chỉ cần View Transitions **cùng tài liệu**. Bản khác tài liệu cần điều hướng cùng origin thật; hành vi với scheme `capacitor://` chưa kiểm.
- Ảnh chụp chuyển cảnh và canvas WebGL: Safari 26.0 có sửa lỗi canvas biến mất một khung hình khi view transition ([nguồn](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)), nên phải thử trên iOS cũ hơn.
- Scroll-driven chỉ coi là tăng cường: bọc `@supports (animation-timeline: view())`.

### Gaps
- Apple không công bố (hoặc không tìm thấy) thời lượng/thông số spring chính xác cho sheet, navigation push, nhấn nút. Cũng không tìm thấy trị số của các preset.
- Không tìm thấy tài liệu riêng về giới hạn View Transitions / scroll-driven trong WKWebView. Suy đoán là theo phiên bản WebKit của hệ điều hành — chưa kiểm.

## 6. Chữ và khoảng cách trên màn nhỏ, tiếng Việt có dấu chồng

### Takeaway
Dùng thang chữ co giãn bằng `clamp()` và khai theo `rem`; tiếng Việt cần line-height rộng hơn mặc định Latin. Không có chuẩn chính thức cho độ dài dòng tiếng Việt hay cỡ chữ cho trẻ chưa biết đọc.

### Cited Findings
- iOS: Body 17/22 pt, tối thiểu 11 pt; phông mảnh nên để lớn hơn mức khuyến nghị — [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).
- Sắp chữ cần đổi khi người dùng phóng chữ: phần tử ngang có thể phải xếp dọc, khung phải cao thêm, không cắt chữ — [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout).
- Line-height ≥ 1.5–1.6 cho thân bài tiếng Việt là gợi ý của một trang công cụ (yếu, chỉ thấy trong kết quả tìm kiếm — chưa kiểm): [wordcounttool](https://www.wordcounttool.com/lorem-ipsum-generator/vietnamese).
- Tài liệu chuyên về sắp chữ Việt nên đọc thêm: vietnamesetypography.com (trang `/body-text/` trả 404, chưa đọc được).

### Inferences
- Toàn bộ số dưới đây là đề xuất, cần thử trên máy:

```css
:root{
  --fs-parent: clamp(1.0625rem, 0.98rem + 0.35vw, 1.1875rem); /* 17–19px */
  --fs-title:  clamp(1.5rem, 1.1rem + 1.8vw, 2.25rem);
  --fs-kid:    clamp(2rem, 1.2rem + 3.5vw, 3.5rem);        /* chữ trẻ đọc */
  --fs-glyph:  clamp(4rem, 18cqmin, 12rem);                /* chữ cái/vần học */
}
body{ font-size:var(--fs-parent); line-height:1.55; }
h1,h2,.kid{ line-height:1.35; padding-block:.08em; }        /* chừa dấu "Ễ, Ộ, Ậ" */
.parent-text{ max-width:62ch; text-wrap:pretty; }
.glyph{ overflow:visible; line-height:1.4; }
```

- Đừng dùng `overflow:hidden` + line-height sát (≤ 1.2) cho chữ hoa có dấu chồng. Chuỗi thử nên có: "Ể Ỗ Ặ Ữ ỵ ợ" và "Tiếng Việt rất đẹp", với cả Playpen Sans lẫn Andika.
- Trẻ chưa biết đọc: nút phải hiểu được bằng hình và âm thanh; chữ là phụ.

### Gaps
- Không có nguồn cho độ dài dòng tối ưu riêng của tiếng Việt. Con số 45–75 ký tự là quy tắc Latin chung — chưa kiểm trong lần này.
- Không có nguồn đã mở về cỡ chữ tối thiểu cho trẻ 3–6.

## 7. Awwwards, Webby, FWA chấm gì; ví dụ đoạt giải 2024–2026

### Takeaway
Awwwards: Design 40 / Usability 30 / Creativity 20 / Content 10. Webby có tiêu chí riêng theo loại. FWA không tìm được bộ tiêu chí chính thức. Awwwards và FWA chủ yếu chấm trải nghiệm web; app trên App Store hợp với Webby Apps và Apple Design Awards hơn.

### Cited Findings

**Awwwards** — [About evaluation](https://www.awwwards.com/about-evaluation/)
- Design 40%, Usability 30%, Creativity 20%, Content 10%. Honorable Mention: điểm ≥ 6.5. Site of the Day: điểm ban giám khảo cao nhất. Developer Award: chỉ xét site đã đạt SOTD, cần > 7.

**Mobile Excellence** — [bảng tiêu chí PDF](https://www.awwwards.com/mobile-excellence-guidelines.pdf) (tài liệu cũ, hợp tác Google khoảng **2017–2018**, còn nhắc WebSQL, HTTP/2)
- 4 nhóm. *Performance*: first paint, interactive, Speed Index, input latency, nén, CDN, cache, ảnh đúng cỡ, không chặn render. *Best Practices*: HTTPS, service worker, trả 200 khi offline, cài được, splash screen riêng, passive listeners. *Usability*: CTA rõ, đa thiết bị, vuốt xem ảnh. *Friendliness*: viewport đúng, **vùng chạm đủ lớn**, chữ dễ đọc, tương phản đạt.
- Công cụ: WebPageTest, Lighthouse, TestMySite, PageSpeed Insights, kiểm tay.
- Ngưỡng đạt: nguồn mâu thuẫn (75/100 trong thông báo 2017; 70 theo trang bên thứ ba), chỉ thấy trong kết quả tìm kiếm — chưa kiểm.

**Webby** — [Judging criteria](https://www.webbyawards.com/judging-criteria/)
- *Apps, Software & Immersive*: Content, Structure and Navigation, Visual Design, Functionality, Interactivity, Immersion, Execution, Innovation, Brand Integration (chỉ hạng có thương hiệu), Overall Experience.
- *Games*: Visual Design, Functionality, Innovation, Quality of Craft, Overall Experience.
- *Websites and Mobile Sites*: Content, Structure and Navigation, Visual Design, Functionality, Interactivity, Innovation, Overall Experience.
- Kids & Family là **hạng mục**, không thấy tiêu chí riêng.

**FWA**
- Không lấy được trang tiêu chí chính thức. Một trang so sánh bên thứ ba nêu innovation, design, creativity, content, user experience (chỉ thấy trong kết quả tìm kiếm — chưa kiểm): [webdesignawards.io](https://www.webdesignawards.io/awards/fwa).

**Ví dụ**

| Tên | Giải / năm | Vì sao nổi bật | Nguồn |
|---|---|---|---|
| Sago Mini Jinja's Garden (3–6 tuổi) | ADA 2026, thắng Interaction (Game); vào chung kết Inclusivity | vuốt đơn giản, không cần đọc, không đồng hồ, không danh sách việc | [Apple Newsroom](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/), [Apple](https://developer.apple.com/design/awards/) |
| Is This Seat Taken? | ADA 2026, thắng (Delight and Fun) | phong cách hoạt hình sáng thứ Bảy, chạm vật nào cũng phản hồi vui, không giới hạn giờ | [Apple](https://developer.apple.com/design/awards/) |
| grug | ADA 2026, thắng (Delight and Fun) | một giọng điệu vẽ tay nhất quán đến cả thanh trạng thái | [Apple](https://developer.apple.com/design/awards/) |
| Katha Room | ADA 2026, vào chung kết | truyện ngủ, mỹ thuật lấy cảm hứng Gond, âm thanh dẫn trí tưởng tượng | [Apple](https://developer.apple.com/design/awards/) |
| PBS KIDS Video app | Webby 2025, People's Voice, Apps: Kids & Family | (trang giải không mô tả) | [Webby](https://winners.webbyawards.com/2025/apps-software-immersive/general-apps/kids-family/322450/pbs-kids-video-app) |
| Ponpon Mania | Awwwards SOTD 22/10/2025 và Site of the Month | chuyển khung truyện tranh, camera 3D trong khung, sân chơi vật lý | [tổng hợp bên thứ ba](https://github.com/coroboros/research/blob/main/articles/award-winning-websites-2025-2030/winners/site-of-the-year-contenders.md) |
| Hatom | Awwwards SOTD 11/2024 | cuộn điều khiển camera 3D, sinh vật lớn lên từ trứng | như trên |
| David Whyte Experience | Awwwards SOTD 31/12/2024 | màu nước động theo con trỏ, nhấn giữ tranh để hiện video | như trên |
| Omega Clearspace | Awwwards SOTD 24/08/2024 | mô hình biến từ khung dây sang vật liệu thật khi cuộn, âm thanh chồng lớp dần | như trên |

- Tham khảo gần đề tài nhất (không rõ có giải): *My Little Storybook* của Lusion, sách truyện thiếu nhi 3D bằng Three.js/WebGL, có giọng kể — [Awwwards inspiration](https://www.awwwards.com/inspiration/my-little-storybook-experimental-and-immersive-children-storybook).
- LEGO Party! thắng Webby 2026 Games, Kids & Family (chỉ thấy trong kết quả tìm kiếm — chưa kiểm): [Variety](https://variety.com/2026/digital/news/webby-awards-2026-winners-announced-variety-1236726296/).

### Inferences
- Mẫu chung của các sản phẩm trẻ em/vui nhộn: chạm đâu cũng có phản hồi (hình + âm), không cần đọc, không áp lực thời gian, một ngôn ngữ mỹ thuật nhất quán.
- Usability (30%) cộng Design (40%) chiếm 70% điểm Awwwards: WebGL đẹp mà giật hoặc khó bấm thì không bù được bằng Creativity.
- Muốn dự Awwwards/FWA cần có bản web công khai mở được trên điện thoại.

### Gaps
- Không tìm được người thắng Mobile Excellence 2025/2026 hay mục FWA of the Day 2024–2026 nào dành cho trẻ em.
- Không tìm được website WebGL giáo dục trẻ em đoạt SOTD trong 2025–2026 (*Capital of Children* là năm 2016).

## 8. Khởi động: từ splash đến khung hình tương tác đầu tiên

### Takeaway
Launch screen gần giống hệt màn đầu (một màu nền, không chữ, không logo), cùng màu đó đặt ở storyboard, WebView và HTML; chỉ ẩn splash sau khi khung đầu đã vẽ.

### Cited Findings
- Launch screen không phải splash quảng cáo; thiết kế gần giống màn đầu để khỏi nháy; không chữ, không logo (trừ phi là phần cố định của màn đầu); khớp hướng và chế độ sáng/tối — [HIG Launching](https://developer.apple.com/design/human-interface-guidelines/launching).
- Cần splash thương hiệu thì đặt ở đầu onboarding, hoặc ngay sau khi launch xong — [HIG Launching](https://developer.apple.com/design/human-interface-guidelines/launching).
- Launch screen bắt buộc khi nộp App Store từ iOS 27 — [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key).
- Capacitor SplashScreen: mặc định tự ẩn sau 500 ms; đặt `launchAutoHide:false` rồi gọi `hide()` càng sớm càng tốt; `fadeOutDuration` mặc định 200 ms — [Capacitor SplashScreen](https://capacitorjs.com/docs/apis/splash-screen).
- `ios.backgroundColor` đặt màu nền WebView — [Capacitor config](https://capacitorjs.com/docs/config).
- StatusBar: `Style.Dark` = chữ sáng cho nền tối, `Style.Light` = chữ tối cho nền sáng; `overlaysWebView` mặc định true; iOS cần `UIViewControllerBasedStatusBarAppearance=YES` — [Capacitor StatusBar](https://capacitorjs.com/docs/apis/status-bar).
- Chớp trắng do nền mặc định của WKWebView; cách né hay được nêu là `isOpaque=false` cộng đặt màu nền (chỉ thấy trong kết quả tìm kiếm — chưa kiểm): [Apple forums](https://developer.apple.com/forums/thread/121139). iOS cache launch storyboard, đổi xong phải xoá app cài lại (cũng chưa kiểm).

### Inferences

```ts
// capacitor.config.ts — #FBF4E4 là màu ví dụ; dùng đúng token nền của app
ios: { backgroundColor: '#FBF4E4', contentInset: 'never' },
plugins: { SplashScreen: { launchAutoHide: false, backgroundColor: '#FBF4E4' } }
```

```html
<meta name="color-scheme" content="light">
<style>html,body{background:#FBF4E4;margin:0}</style> <!-- inline, trước mọi bundle -->
```

```js
// Sau khi poster/khung WebGL đầu tiên đã vẽ (không chờ tải hết tài nguyên)
await document.fonts.ready;
requestAnimationFrame(() => requestAnimationFrame(async () => {
  await StatusBar.setStyle({ style: Style.Light });
  await SplashScreen.hide({ fadeOutDuration: 200 });
}));
```

- Màn đầu nên là ảnh tĩnh (poster) của cảnh; WebGL khởi tạo sau lớp ảnh rồi mờ chéo vào.
- Đặt hẹn giờ dự phòng gọi `hide()` (khoảng 3 giây) để lỗi JS không giữ trẻ ở splash mãi. HIG nói người dùng không muốn chờ quá vài giây ([HIG Launching](https://developer.apple.com/design/human-interface-guidelines/launching)).

### Gaps
- Không tìm được tài liệu chính thức của Apple/Capacitor về cách trị chớp trắng trong WKWebView; cần quay màn hình trên máy thật để kiểm.
- Không có con số mục tiêu "thời gian đến khung tương tác" cho app lai được nguồn chính thức công bố trong các trang đã đọc.
