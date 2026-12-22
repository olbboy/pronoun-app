# Đồ hoạ và 3D native cho iPhone, iPad (kiểm ngày 22/12/2026)

## Chọn công nghệ nào cho từng loại cảnh: SceneKit, RealityKit hay Metal thuần?

### Takeaway
Không nên viết mới bằng SceneKit vì Apple đã đánh dấu ngừng dùng từ iOS 26. Đề xuất: mô hình 3D dùng RealityKit (`RealityView`, iOS 18+), tranh nhiều lớp và tranh soi đèn dùng SwiftUI kèm shader Metal (iOS 17+), Metal thuần chỉ dùng khi một hiệu ứng cần hơn một ảnh đầu vào mà không gộp được.

### Cited Findings
- SceneKit có mốc giới thiệu iOS 8.0 và mốc ngừng dùng iOS 26.0. Tài liệu ghi "SceneKit is deprecated" và dẫn sang phiên WWDC25 số 288. — [Tài liệu SceneKit](https://developer.apple.com/documentation/scenekit)
- Apple gọi đây là ngừng dùng "mềm": ứng dụng cũ vẫn chạy, nhưng SceneKit khó có tính năng mới; lỗi bảo mật hoặc ổn định nghiêm trọng có thể được sửa, còn lỗi thường và tối ưu hiệu năng thì khó. Apple khuyên dự án dài hạn chuyển sang RealityKit. — [Bringing your SceneKit projects to RealityKit](https://developer.apple.com/documentation/realitykit/bringing-your-scenekit-projects-to-realitykit), [WWDC25 phiên 288](https://developer.apple.com/videos/play/wwdc2025/288/)
- `RealityView` có từ iOS 18.0. Trên iOS nội dung hiện qua camera ảo (`RealityViewCameraContent`, iOS 18.0; thuộc tính `camera`, iOS 18.0), nên không bắt buộc phải dùng AR. — [RealityView](https://developer.apple.com/documentation/realitykit/realityview), [RealityViewCameraContent](https://developer.apple.com/documentation/realitykit/realityviewcameracontent), [camera](https://developer.apple.com/documentation/realitykit/realityviewcameracontent/camera)

Bảng năng lực RealityKit trên iOS (mốc iOS lấy từ tài liệu Apple):

| Nhu cầu | API | iOS tối thiểu |
|---|---|---|
| Vật liệu PBR | [`PhysicallyBasedMaterial`](https://developer.apple.com/documentation/realitykit/physicallybasedmaterial) | 15.0 |
| Vật liệu dùng shader Metal | [`CustomMaterial`](https://developer.apple.com/documentation/realitykit/custommaterial) | 15.0 |
| Shader graph / MaterialX | [`ShaderGraphMaterial`](https://developer.apple.com/documentation/realitykit/shadergraphmaterial) | 18.0 |
| Ánh sáng dựa trên ảnh | [`ImageBasedLightComponent`](https://developer.apple.com/documentation/realitykit/imagebasedlightcomponent), [`VirtualEnvironmentProbeComponent`](https://developer.apple.com/documentation/realitykit/virtualenvironmentprobecomponent) | 18.0 |
| Đèn rọi và bóng | [`SpotLightComponent`](https://developer.apple.com/documentation/realitykit/spotlightcomponent) | 13.0 |
| Bóng tiếp đất, bóng đèn động | [`GroundingShadowComponent`](https://developer.apple.com/documentation/realitykit/groundingshadowcomponent), [`DynamicLightShadowComponent`](https://developer.apple.com/documentation/realitykit/dynamiclightshadowcomponent) | 18.0 |
| Hạt | [`ParticleEmitterComponent`](https://developer.apple.com/documentation/realitykit/particleemittercomponent) | 18.0 |
| Nhận chạm, cử chỉ lên thực thể | [`InputTargetComponent`](https://developer.apple.com/documentation/realitykit/inputtargetcomponent), [`targetedToAnyEntity()`](https://developer.apple.com/documentation/swiftui/gesture/targetedtoanyentity()) | 18.0 |
| Cử chỉ gắn thẳng vào thực thể | [`GestureComponent`](https://developer.apple.com/documentation/realitykit/gesturecomponent) | 26.0 |
| Xoay camera có sẵn | [`realityViewCameraControls(_:)`](https://developer.apple.com/documentation/swiftui/view/realityviewcameracontrols(_:)) | 18.0 |
| Hậu kỳ tự viết | [`PostProcessEffect`](https://developer.apple.com/documentation/realitykit/postprocesseffect) | 26.0 |
| Lưới và kết cấu cập nhật trực tiếp | [`LowLevelMesh`](https://developer.apple.com/documentation/realitykit/lowlevelmesh), [`LowLevelTexture`](https://developer.apple.com/documentation/realitykit/lowleveltexture) | 18.0 |
| Vẽ cảnh RealityKit vào luồng Metal riêng | [`RealityRenderer`](https://developer.apple.com/documentation/realitykit/realityrenderer) | 18.0 |
| Quầng sáng | [`BloomComponent`](https://developer.apple.com/documentation/realitykit/bloomcomponent) | 27.0 |
| Ánh xạ tông màu | [`ToneMappingComponent`](https://developer.apple.com/documentation/realitykit/tonemappingcomponent) | 27.0 |
| Lightmap | [`LightmapComponent`](https://developer.apple.com/documentation/realitykit/lightmapcomponent) | 27.0 |
| Hình dán chiếu lên bề mặt | [`PhysicallyBasedDecalComponent`](https://developer.apple.com/documentation/realitykit/physicallybaseddecalcomponent) | 27.0 |
| Cắt cảnh theo hộp, mép mờ | [`ClippingComponent`](https://developer.apple.com/documentation/realitykit/clippingcomponent) | 27.0 |

- `ManipulationComponent` và `ImagePresentationComponent` chỉ có trên visionOS 26.0, không dùng được cho iPhone và iPad. — [ManipulationComponent](https://developer.apple.com/documentation/realitykit/manipulationcomponent), [ImagePresentationComponent](https://developer.apple.com/documentation/realitykit/imagepresentationcomponent)
- WWDC26 giới thiệu lightmap, bóng mềm cho đèn động (đặt `lightSize` theo mét, mặc định 0 cho bóng cứng; chất lượng phải là `medium` hoặc `high` thì bóng mới mềm, chất lượng cao tốn hiệu năng hơn), texture chiếu từ đèn, và Reality Composer Pro 3 có công cụ nướng ánh sáng. — [WWDC26 phiên 279](https://developer.apple.com/videos/play/wwdc2026/279/)
- Gaussian splat: trang tài liệu ghi `GaussianSplatComponent` từ iOS 27.0, nhưng ghi chú phát hành iOS 27 có dòng "will be available in an upcoming release" và đồng thời một dòng sửa lỗi cho chính thành phần này. Hai nguồn mâu thuẫn; SDK iOS 27.3 trên máy dựng đã có khai báo (đọc tệp `.swiftinterface` của RealityFoundation). — [GaussianSplatComponent](https://developer.apple.com/documentation/realitykit/gaussiansplatcomponent), [Ghi chú phát hành iOS 27](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)

### Inferences
- Đề xuất theo từng cảnh của bản web:

| Cảnh | Công nghệ đề xuất | Lý do |
|---|---|---|
| Thuyền buồm, đình làng, sáu đồ chơi | RealityKit + USDZ | Có sẵn PBR, ánh sáng ảnh, bóng, hạt, cử chỉ; không cần thư viện ngoài. |
| Tranh nhiều lớp thị sai | Lớp SwiftUI dịch theo độ nghiêng, thêm `distortionEffect` nếu cần | Rẻ nhất, không cần cảnh 3D. |
| Tranh soi đèn bằng depth, normal, roughness | SwiftUI `layerEffect` với ảnh bản đồ gộp; dự phòng là `MTKView` | Xem câu hỏi về soi đèn bên dưới. |
| Nước, sóng, gió, lấp lánh | `colorEffect`, `distortionEffect`, `MeshGradient` | Không cần kết cấu lớn. |

- Đặt mục tiêu triển khai iOS 26 là mức cân bằng nếu cần Liquid Glass, `PostProcessEffect` và `GestureComponent`; bloom, lightmap, bóng mềm nên đặt sau `if #available(iOS 27, *)`. Nếu cần máy cũ hơn thì sàn thực tế của phương án này là iOS 18 (`RealityView`).
- Với trẻ 3–6 tuổi, nên tự viết cử chỉ kéo để xoay mô hình quanh một trục có giới hạn, thay vì bật camera quỹ đạo tự do, vì trẻ dễ làm mất vật khỏi khung.

### Gaps
- Chưa kiểm: trang cập nhật RealityKit của Apple chỉ có mục tới tháng 6/2025, nên danh sách tính năng 2026 ở trên được dựng từ trang từng API, phiên WWDC26 và SDK.
- Chưa kiểm: các thành phần iOS 27 chạy ra sao trên thiết bị thật; chưa đo chi phí bloom, bóng mềm trên iPhone.
- Chưa kiểm: hoạt ảnh bằng `Entity.playAnimation` không được tra trang riêng (mô hình hiện tại không có hoạt ảnh nhúng).

## Đưa mô hình GLB vào ứng dụng bằng cách nào?

### Takeaway
Chuyển sẵn GLB sang USDZ bằng Blender dòng lệnh khi dựng, không thêm thư viện. Thử trực tiếp cho thấy cả tám mô hình chuyển được, qua `usdchecker --arkit` và nạp được bằng RealityKit, chỉ có một điểm cần kiểm mắt là độ phát sáng.

### Cited Findings
- Đo trực tiếp trên máy dựng (Blender 5.2.0 LTS: `import_scene.gltf` rồi `wm.usd_export` ra `.usdz`, tham số mặc định; kết quả để trong thư mục nháp, không thêm vào kho mã):
  - Cả 8 tệp xuất thành công và `usdchecker --arkit` báo "Success".
  - RealityKit trên macOS nạp được cả 8; mọi vật liệu thành `PhysicallyBasedMaterial`; kích thước hợp lý theo đơn vị mét (đình làng khoảng 9,9 × 6,9 × 8,8 m, thuyền khoảng 2,5 × 5,8 × 8,1 m).
  - `clearcoat` (0,18 đến 0,9) và phép biến đổi toạ độ kết cấu (tỉ lệ UV 1,2 đến 2,4) được giữ ở ba tệp đã kiểm.
  - USD vẫn ghi màu phát sáng vượt 1 (ví dụ 3,6; 2,448; 0,792), nhưng sau khi nạp `emissiveIntensity` bằng 1,0.
  - Dung lượng USDZ 0,75–3,3 MB mỗi tệp, lớn hơn GLB khoảng 1,1–1,7 lần.
  - Không tệp nào có hoạt ảnh hay khung xương.
- Số tam giác, số lưới, số vật liệu đọc từ GLB: thuyền 48.860 / 40 / 10; đình 88.444 / 150 / 11; đồ chơi 10.652–27.000 tam giác, 8–44 lưới. Kết cấu trong đình làng là 12 ảnh 512 × 512. — đo trực tiếp trên máy dựng
- Nạp bằng `ModelEntity(contentsOf:)` không tự gộp các phần lưới ở phép đo này: đình làng vẫn còn 150 phần. — đo trực tiếp trên máy dựng
- Apple cho biết RealityKit gọi một lệnh vẽ cho mỗi lưới, nên khuyên gộp các lưới dùng chung vật liệu. — [Reducing CPU utilization in your RealityKit app](https://developer.apple.com/documentation/realitykit/reducing-cpu-utilization-in-your-realitykit-app)
- iOS 27 có framework USDKit để tạo, ghép và sửa nội dung USD bằng Swift. — [USDKit](https://developer.apple.com/documentation/usdkit)
- GLTFKit2 của warrenm: giấy phép MIT, không bị lưu trữ, bản 0.5.17 phát hành 20/12/2026, có bộ chuyển sang RealityKit (tệp `GLTFRealityKit.swift`) và `Package.swift`. Bản 0.5.16 và 0.5.17 bổ sung morph target, Gaussian splat, nhiều kênh UV và biến đổi kết cấu cho RealityKit. — [Kho GLTFKit2](https://github.com/warrenm/GLTFKit2), [Các bản phát hành](https://github.com/warrenm/GLTFKit2/releases)
- Một chủ đề trên diễn đàn AOUSD nói Apple đã bỏ bộ công cụ Python `usdzconvert`. Đây là nguồn cộng đồng, không phải thông báo của Apple. Máy dựng cũng không có `usdzconvert`, nhưng có `usdzip`, `usdcat`, `usdchecker` trong `/usr/bin`. — [Diễn đàn AOUSD](https://forum.aousd.org/t/obj-gltf-to-usdz-usdzconvert-discontinued/1648)

### Inferences
- Thứ tự ưu tiên: (1) Blender dòng lệnh trong một script dựng tài sản; (2) GLTFKit2 chỉ khi sau này cần nạp glTF lúc chạy, điều mà ứng dụng ngoại tuyến không cần; (3) Reality Converter và `usdzconvert` không nên đưa vào quy trình.
- Trước khi xuất nên gộp lưới theo vật liệu trong Blender (đình làng từ 150 xuống khoảng 11 lệnh vẽ, thuyền từ 40 xuống khoảng 10), trừ những bộ phận cần chuyển động riêng.
- Phát sáng của đèn lồng nên kiểm bằng mắt; nếu mất, đặt lại `emissiveIntensity` trong mã và thêm `BloomComponent` trên iOS 27.
- Vì mô hình không có hoạt ảnh, các chuyển động (thuyền lắc, chong chóng quay) làm bằng mã; cần đặt tên nút rõ ràng trong Blender để tìm đúng thực thể.

### Gaps
- Chưa kiểm: so ảnh hiển thị RealityKit với bản Three.js; phép thử chỉ đọc cấu trúc, không kết xuất hình.
- Chưa kiểm: nạp trên thiết bị iOS thật (phép thử chạy trên macOS).
- Chưa kiểm: tình trạng tải về hiện tại của Reality Converter.
- Chưa kiểm: thử tám tệp này qua GLTFKit2; hỗ trợ hoạt ảnh khung xương khi xuất USD từ Blender (trang hướng dẫn Blender trả lỗi 403).

## Hiệu ứng Metal trong SwiftUI và các API chuyển động: dùng gì?

### Takeaway
Ba modifier `colorEffect`, `distortionEffect`, `layerEffect` (iOS 17+) cùng `MeshGradient`, `KeyframeAnimator`, `PhaseAnimator` và chuyển cảnh zoom đủ cho phần lớn ý tưởng sáng tạo. Giới hạn quan trọng nhất là mỗi shader chỉ nhận một tham số ảnh.

### Cited Findings

| API | iOS tối thiểu | Ghi chú |
|---|---|---|
| [`colorEffect`](https://developer.apple.com/documentation/swiftui/view/coloreffect(_:isenabled:)) | 17.0 | Lọc màu từng điểm ảnh. |
| [`distortionEffect`](https://developer.apple.com/documentation/swiftui/view/distortioneffect(_:maxsampleoffset:isenabled:)) | 17.0 | Dời vị trí điểm ảnh. |
| [`layerEffect`](https://developer.apple.com/documentation/swiftui/view/layereffect(_:maxsampleoffset:isenabled:)) | 17.0 | Đọc được cả lớp đã vẽ. |
| [`Shader.compile(as:)`](https://developer.apple.com/documentation/swiftui/shader/compile(as:)) | 18.0 | Biên dịch trước để tránh khựng lần đầu. |
| [`TextRenderer`](https://developer.apple.com/documentation/swiftui/textrenderer) | 17.0 | Vẽ chữ tuỳ biến, hợp cho tô chữ khi đánh vần. |
| [`KeyframeAnimator`](https://developer.apple.com/documentation/swiftui/keyframeanimator), [`PhaseAnimator`](https://developer.apple.com/documentation/swiftui/phaseanimator) | 17.0 | Hoạt ảnh nhiều bước. |
| [`MeshGradient`](https://developer.apple.com/documentation/swiftui/meshgradient) | 18.0 | Nền trời, nước đổi màu. |
| [`matchedTransitionSource`](https://developer.apple.com/documentation/swiftui/view/matchedtransitionsource(id:in:)), [`navigationTransition`](https://developer.apple.com/documentation/swiftui/view/navigationtransition(_:)) | 18.0 | Chuyển cảnh zoom. |
| [`glassEffect`](https://developer.apple.com/documentation/swiftui/view/glasseffect(_:in:)), [`GlassEffectContainer`](https://developer.apple.com/documentation/swiftui/glasseffectcontainer) | 26.0 | Liquid Glass; container gộp và biến hình nhiều khối kính. |

- Chữ ký hàm của layer effect là `[[ stitchable ]] half4 name(float2 position, SwiftUI::Layer layer, args...)`; `layer.sample` trả màu đã nhân alpha. Nếu shader lấy mẫu lệch khỏi điểm đích thì `maxSampleOffset` phải ghi đúng khoảng lệch lớn nhất. View dựng trên UIKit hoặc AppKit có thể không vẽ được vào lớp lọc và hiện ảnh thế chỗ. — [layerEffect](https://developer.apple.com/documentation/swiftui/view/layereffect(_:maxsampleoffset:isenabled:))
- Kiểu tham số gồm `float`, `float2`, `float3`, `float4`, `color`, các mảng, `data`, `boundingRect` và `image`. — [Shader.Argument](https://developer.apple.com/documentation/swiftui/shader/argument)
- "Currently only one image parameter is supported per Shader instance." Ảnh sang Metal thành `texture2d<half>`. — [Shader.Argument.image](https://developer.apple.com/documentation/swiftui/shader/argument/image(_:))
- Shader còn dùng được làm kiểu tô cho hình và chữ. — [Shader](https://developer.apple.com/documentation/swiftui/shader)
- Shader không giữ trạng thái giữa các khung, nên thời gian phải truyền vào, ví dụ qua `TimelineView(.animation)`. Phiên này trình diễn `layerEffect` nhận một ảnh nhiễu để bẻ cong nền. — [WWDC26 phiên 322](https://developer.apple.com/videos/play/wwdc2026/322/)
- `TimelineView` có lịch `animation(minimumInterval:paused:)` để hạ tần suất hoặc tạm dừng (iOS 15+). — [Tài liệu](https://developer.apple.com/documentation/swiftui/timelineschedule/animation(minimuminterval:paused:))
- Trang cập nhật SwiftUI mục tháng 6/2026 nêu `crossFade` cho sheet, kéo thả sắp xếp, swipe action, nguồn đầu vào cho cử chỉ (`GestureInputKinds`), thanh công cụ; mục này không nêu shader hay hiệu ứng đồ hoạ mới. Mục tháng 9/2026 nói về `ArrangementView`, bản lề iPhone Duo và vùng phần cứng chiếm chỗ. — [SwiftUI updates](https://developer.apple.com/documentation/updates/swiftui)
- Kho ví dụ: [Inferno](https://github.com/twostraws/Inferno) (shader Metal cho SwiftUI, 2.949 sao, đẩy mã 17/5/2026; GitHub phân loại giấy phép là "Other", cần đọc tệp LICENSE trước khi chép), [SwiftShaders](https://github.com/muhittincamdali/SwiftShaders) (MIT, 1/11/2026, 13 sao).

### Inferences
- Gợi ý hiệu ứng sáng tạo: nước gợn quanh thuyền (`distortionEffect`); vệt sáng lướt trên đồ sơn mài và thẻ thưởng ánh kim đổi theo độ nghiêng (`colorEffect`); chạm vào tranh tạo sóng (`layerEffect`); chữ cái nảy theo từng âm khi đánh vần (`TextRenderer` + `KeyframeAnimator`); thẻ bài học phóng to thành cảnh (chuyển cảnh zoom).
- Liquid Glass chỉ nên dùng cho thanh điều khiển nổi, không phủ lên chữ đánh vần.

### Gaps
- Chưa kiểm: giới hạn về số hoặc kích thước tham số ngoài giới hạn một ảnh. Một kho ghi nhận lỗi ([robb/ShaderBugs](https://github.com/robb/ShaderBugs)) được công cụ tìm kiếm tóm tắt là có lỗi im lặng khi quá nhiều tham số, tôi chưa mở đọc.
- Chưa kiểm: không tìm thấy trong tài liệu hay SDK đã quét một API shader SwiftUI mới ở iOS 27, nhưng việc quét theo từ khoá không chứng minh là không có.

## Viết lại "soi đèn tranh 2D" bằng layerEffect được không? Có ví dụ mã nguồn mở nào?

### Takeaway
Làm được về mặt API nếu gộp normal, depth và roughness vào một ảnh duy nhất, vì tranh gốc đã là `layer`. Tôi chưa biên dịch thử, và chưa tìm thấy dự án Swift nào làm đúng kỹ thuật này.

### Cited Findings
- Kỹ thuật gốc dùng bốn ảnh: tranh (sRGB), depth (xám tuyến tính, trắng là gần), normal (tiếp tuyến, +Y hướng lên) và roughness (trắng là mờ). — [relight-painted-surfaces](https://github.com/MengTo/Skills/blob/main/agent-skills/3d/relight-painted-surfaces/SKILL.md)
- `layerEffect` cho một lớp đọc được cộng tối đa một tham số ảnh. — [layerEffect](https://developer.apple.com/documentation/swiftui/view/layereffect(_:maxsampleoffset:isenabled:)), [Shader.Argument.image](https://developer.apple.com/documentation/swiftui/shader/argument/image(_:))
- Dự án liên quan, chỉ mới xem thông tin kho và mô tả tìm kiếm, chưa đọc mã:
  - [HologramKit](https://github.com/jonymoney/HologramKit): thẻ hologram SwiftUI + Metal theo độ nghiêng, Apache-2.0, 12 sao, đẩy mã 23/2/2026.
  - [SwiftMotion](https://github.com/ajagatobby/SwiftMotion): bộ sưu tập hoạt ảnh và shader, mô tả có thị sai nhiều lớp theo chuyển động máy, MIT, 34 sao, 9/4/2026.
  - [ParallaxSwiftUI](https://github.com/Priva28/ParallaxSwiftUI): thị sai theo cảm biến bằng `UIInterpolatingMotionEffect`, không khai giấy phép, 171 sao, 10/5/2024.
  - [metallurgy](https://github.com/raphaelsalaja/metallurgy): thư viện shader SwiftUI, MIT, 266 sao, nhưng đẩy mã lần cuối 7/2023.
- `UIInterpolatingMotionEffect` (iOS 7+) ánh xạ độ nghiêng ngang, dọc thành giá trị để UIKit áp lên view. — [Tài liệu](https://developer.apple.com/documentation/uikit/uiinterpolatingmotioneffect)

### Inferences
- Cách gộp đề xuất: nướng sẵn một ảnh đục gồm R = normal.x, G = normal.y, B = depth, và ghép thêm nửa ảnh thứ hai cho roughness (dạng atlas), rồi tính `normal.z = sqrt(1 - x² - y²)` trong shader. Không nhét dữ liệu vào kênh alpha vì alpha nhân trước sẽ làm sai các kênh còn lại.
- Rủi ro chính: SwiftUI có thể đổi không gian màu của ảnh dữ liệu, làm lệch normal và depth. Cần một bài thử so giá trị đọc trong shader với giá trị gốc. Nếu lệch, dùng `MTKView` và nạp kết cấu tuyến tính (đây là trường hợp nên dùng Metal thuần).
- Khung shader để thử (chưa biên dịch):

```metal
[[ stitchable ]] half4 relight(float2 pos, SwiftUI::Layer layer,
                               float2 size, float2 tilt, texture2d<half> maps) {
    constexpr sampler s(filter::linear, address::clamp_to_edge);
    float2 uv = pos / size;
    half4 m = maps.sample(s, float2(uv.x * 0.5, uv.y));       // nx, ny, depth
    half rough = maps.sample(s, float2(uv.x * 0.5 + 0.5, uv.y)).r;
    half2 nxy = m.rg * 2 - 1;
    half3 n = half3(nxy, sqrt(max(0.0h, 1 - dot(nxy, nxy))));
    float2 p = pos + tilt * float(m.b - 0.5h) * 8.0;           // maxSampleOffset >= 4
    half4 paint = layer.sample(p);
    half3 l = normalize(half3(tilt.x, tilt.y, 0.9));
    half3 flatN = half3(0, 0, 1);
    half diff = dot(n, l) - dot(flatN, l);                     // chênh có dấu
    half spec = pow(max(0.0h, dot(n, normalize(l + flatN))), mix(64.0h, 4.0h, rough));
    half3 c = paint.rgb * (1 + diff * 0.6h) + spec * (1 - rough) * 0.35h * paint.a;
    return half4(c, paint.a);
}
```

- Nguyên tắc nên giữ từ bản web: cộng chênh lệch có dấu lên tranh gốc (không thay tranh, không chỉ cộng sáng), giữ viền trong suốt đứng yên, và thử thay lần lượt normal phẳng, depth hằng, roughness hằng để chắc mỗi bản đồ có tác dụng.

### Gaps
- Chưa tìm thấy ví dụ mã nguồn mở Swift làm depth parallax với bản đồ độ sâu trong `layerEffect`; các truy vấn GitHub và một lượt tìm web không cho kết quả đúng loại.

## CoreMotion cho thị sai: tần suất, lọc nhiễu, xoay màn hình iPad, giảm chuyển động

### Takeaway
Dùng một `CMMotionManager` duy nhất, đọc `deviceMotion`, lọc thấp, đổi trục theo hướng giao diện, và tắt khi bật Giảm chuyển động hoặc khi cảnh khuất.

### Cited Findings
- Chỉ tạo một `CMMotionManager` cho cả ứng dụng; nhiều bản có thể ảnh hưởng tần suất nhận dữ liệu. — [CMMotionManager](https://developer.apple.com/documentation/coremotion/cmmotionmanager) (iOS 4.0)
- `deviceMotion` đã gộp nhiều cảm biến, cho tư thế, vận tốc quay, vectơ trọng lực và gia tốc người dùng. Cần kiểm `isDeviceMotionAvailable` trước. Tần suất tối đa tuỳ phần cứng, thường ít nhất 100 Hz. Hệ quy chiếu mặc định là `xArbitraryZVertical`. — [Getting processed device-motion data](https://developer.apple.com/documentation/coremotion/getting-processed-device-motion-data)
- Tần suất đặt qua `deviceMotionUpdateInterval`. — [Tài liệu](https://developer.apple.com/documentation/coremotion/cmmotionmanager/devicemotionupdateinterval)
- Hướng giao diện hiện tại đọc từ `UIWindowScene.Geometry.interfaceOrientation` (iOS 16+), lấy qua `effectiveGeometry`. — [interfaceOrientation](https://developer.apple.com/documentation/uikit/uiwindowscene/geometry/interfaceorientation), [effectiveGeometry](https://developer.apple.com/documentation/uikit/uiwindowscene/effectivegeometry)
- `accessibilityReduceMotion` có từ iOS 13. — [Tài liệu](https://developer.apple.com/documentation/swiftui/environmentvalues/accessibilityreducemotion)

### Inferences
- Tần suất 30–60 Hz là đủ cho thị sai; cao hơn chỉ tốn pin.
- Dùng `gravity` thay vì góc roll/pitch để tránh góc nhảy. Lọc thấp `v += (đích - v) * α` với α khoảng 0,1–0,2 ở 60 Hz; trừ một mốc giữa trôi rất chậm để trẻ cầm máy nghiêng kiểu nào cảnh vẫn cân; kẹp biên độ về [-1, 1].
- Trục cảm biến gắn với thân máy, nên khi giao diện xoay ngang phải hoán trục x, y và đổi dấu theo `interfaceOrientation`. Dấu chính xác cần đo trên máy thật.
- Khi bật Giảm chuyển động: không khởi động cảm biến, giữ cảnh tĩnh, bỏ hạt và chuyển cảnh zoom mạnh. Với trẻ nhỏ, thị sai chỉ là trang trí, không được là cách duy nhất để thấy hay chạm một đối tượng.

### Gaps
- Chưa kiểm: công thức đổi trục cho từng hướng trên iPad; hành vi khi ứng dụng chạy trong cửa sổ thu nhỏ; `UIInterpolatingMotionEffect` tự xử lý hướng ra sao; việc trình mô phỏng không cấp dữ liệu chuyển động.
- Chưa kiểm: yêu cầu khai báo quyền trong `Info.plist` cho `deviceMotion`.

## Meng To dạy gì, và nguyên tắc nào chuyển sang native được?

### Takeaway
Phần công khai đọc được rõ nhất là kho `MengTo/Skills`, chủ yếu cho Three.js và web; các nguyên tắc về độ nét, ống kính, soi đèn và thế giới cuộn đều chuyển được. Nội dung các bài SwiftUI trên designcode.io không đọc được bằng công cụ, nên chỉ xác nhận được chủ đề qua tiêu đề.

### Cited Findings
- Design+Code có các trang tiêu đề [3D Card with Holo Effect (SwiftUI iOS 16)](https://designcode.io/swiftui-ios16-holo-effect), [Metal Shaders (SwiftUI Handbook)](https://designcode.io/swiftui-handbook-metal-shaders), [Advanced Shaders (iOS 17)](https://designcode.io/swiftui-ios17-advanced-shaders), [Gradients and Glassmorphism](https://designcode.io/swiftui-livestream-gradients-and-glassmorphism-in-swiftui). Chỉ kiểm được tiêu đề.
- [MengTo/Skills](https://github.com/MengTo/Skills): giấy phép MIT, khoảng 12.600 sao, đẩy mã 21/12/2026, khoảng 310 tệp `SKILL.md`, có nhóm `agent-skills/3d/`.
- Retina: "200%" nghĩa là hai điểm ảnh bộ đệm cho mỗi điểm CSS; phải đồng bộ kích thước giữa bộ vẽ, hậu kỳ và đích vẽ riêng; hiệu ứng phụ được phép ở độ phân giải thấp hơn một cách có chủ đích. — [3d-retina-resolution](https://github.com/MengTo/Skills/blob/main/agent-skills/3d/3d-retina-resolution/SKILL.md)
- Ống kính: tách riêng vị trí camera, tiêu cự, khoảng lấy nét và khẩu độ; đẩy máy đổi tương quan tiền cảnh và hậu cảnh, còn zoom tại chỗ chỉ cắt cùng một phối cảnh. — [control-camera-lenses](https://github.com/MengTo/Skills/blob/main/agent-skills/3d/control-camera-lenses/SKILL.md)
- Soi đèn: một đèn định hướng cho cả tranh; chỉ lệch điểm ảnh bên trong tối đa 4,2 điểm CSS và neo viền; bộ đệm giới hạn 1,25× DPR và 1280 × 960 mỗi lớp; chỉ vẽ lại khi có đầu vào hoặc đổi kích thước; chạm và chế độ giảm chuyển động giữ tranh tĩnh. — [relight-painted-surfaces](https://github.com/MengTo/Skills/blob/main/agent-skills/3d/relight-painted-surfaces/SKILL.md)
- Thế giới cuộn: một thế giới 3D tồn tại liên tục, cuộn trang dẫn camera, ánh sáng, sương và chữ qua các chương, đảo ngược được. — [build-threejs-scroll-worlds](https://github.com/MengTo/Skills/blob/main/agent-skills/web-design/build-threejs-scroll-worlds/SKILL.md)

### Inferences
- Độ nét: SwiftUI và RealityKit tự theo tỉ lệ màn hình; phần phải tự lo là `MTKView` tự viết, ảnh bản đồ đủ độ phân giải, và giảm tỉ lệ có chủ đích khi máy nóng.
- Ống kính: đặt `PerspectiveCamera` với góc nhìn hẹp (ống dài) cho đồ chơi để bớt méo, và giữ góc nhìn đó khi đổi tỉ lệ màn hình.
- Soi đèn: thay con trỏ bằng độ nghiêng và ngón tay; chỉ vẽ lại khi giá trị đổi quá một ngưỡng nhỏ.
- Thế giới cuộn: thành "ngôi làng liền mạch", một `RealityView` sống suốt, trẻ vuốt để đi từ bến thuyền tới đình; mỗi chương là một tư thế camera.

### Gaps
- Chưa kiểm: nội dung bài học SwiftUI, shader, Liquid Glass của Meng To (trang dựng phía trình duyệt hoặc trả phí).
- Chưa kiểm: chỉ đọc bốn trong số các skill, mỗi skill đọc một phần.

## Giới hạn hiệu năng và nhiệt

### Takeaway
Đặt mục tiêu 60 khung/giây cho cảnh 3D, hạ xuống 30 khi nhiệt ở mức `serious`, và dừng hẳn vòng vẽ, cảm biến khi cảnh không hiện.

### Cited Findings
- ProMotion đổi tần số từ 10 đến 120 Hz trên iPhone hỗ trợ và 24 đến 120 Hz trên iPad Pro; ứng dụng không ép được tần số. iPhone cần khoá `CADisableMinimumFrameDurationOnPhone` = true thì gợi ý trên 60 Hz của `CADisplayLink` và `CAAnimation` mới có hiệu lực; iPad Pro không cần. Chế độ nguồn điện thấp hoặc máy nóng sẽ tắt các tần số cao. — [Optimizing for ProMotion](https://developer.apple.com/documentation/quartzcore/optimizing-iphone-and-ipad-apps-to-support-promotion-displays), [Info.plist key](https://developer.apple.com/documentation/bundleresources/information-property-list/cadisableminimumframedurationonphone) (iOS 15)
- Ngân sách khung là khoảng 16,7 ms ở 60 Hz và 8 ms ở 120 Hz. — [cùng trang ProMotion](https://developer.apple.com/documentation/quartzcore/optimizing-iphone-and-ipad-apps-to-support-promotion-displays)
- RealityKit thường giới hạn 60 khung/giây (tài liệu viết cho bối cảnh AR). Apple khuyên giữ luồng chính và luồng vẽ trung bình dưới khoảng 12 ms. — [Improving performance](https://developer.apple.com/documentation/realitykit/improving-the-performance-of-a-realitykit-app), [Reducing CPU utilization](https://developer.apple.com/documentation/realitykit/reducing-cpu-utilization-in-your-realitykit-app)
- Kết cấu cho iPhone, iPad không cần quá khoảng 2048 px mỗi cạnh; một ảnh 4 kênh 2048 × 2048 kèm mipmap tốn hơn 22 MB bộ nhớ; nên gộp atlas, giữ số tam giác vừa phải, hạn chế lớp trong suốt chồng nhau và bóng đổ. — [Reducing GPU utilization](https://developer.apple.com/documentation/realitykit/reducing-gpu-utilization-in-your-realitykit-app)
- `ProcessInfo.thermalState` (iOS 11) có bốn mức `nominal`, `fair`, `serious`, `critical`. Ở `serious`, Apple khuyên giảm việc CPU và GPU, hạ từ 60 xuống 30 khung/giây, bớt hạt và hạ độ phân giải kết cấu; ở `critical`, giảm xuống mức tối thiểu cần để tương tác. — [serious](https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.enum/serious), [critical](https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.enum/critical)
- Khi vào nền, ứng dụng nên làm ít nhất có thể, giải phóng bộ nhớ, và bảo đảm mọi command buffer Metal đã được xếp lịch. — [Preparing your UI to run in the background](https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background)
- `MTKView.isPaused` dùng để dừng vòng vẽ. — [Tài liệu](https://developer.apple.com/documentation/metalkit/mtkview/ispaused)

### Inferences
- Ngân sách đề xuất (tự đặt, chưa đo): mỗi cảnh tối đa khoảng 100.000 tam giác, dưới 30 lệnh vẽ, kết cấu 512–1024 px, một đèn có bóng, dưới vài trăm hạt. Mô hình hiện tại đã trong ngân sách tam giác; số lệnh vẽ của đình làng (150) thì vượt. Mười hai kết cấu 512 px của đình làng ước khoảng 17 MB kèm mipmap theo công thức của Apple.
- Chỉ giữ một `RealityView` sống tại một thời điểm; gỡ cảnh khi rời màn; dừng `TimelineView` và cảm biến theo `scenePhase`, sự hiện diện của view và mức nhiệt.
- Kết cấu tranh soi đèn là phần dễ phình bộ nhớ nhất: mỗi lớp 2048 × 2048 gồm tranh và atlas bản đồ tốn vài chục MB, nên nạp theo màn.

### Gaps
- Chưa kiểm: số đo khung hình, nhiệt, bộ nhớ trên iPhone màn nhỏ; cần chạy Instruments trên máy thật (mẫu đại diện cả máy 60 Hz và ProMotion).
- Chưa kiểm: hướng dẫn riêng của Apple về tự dừng `RealityView` khi bị che nhưng ứng dụng vẫn ở tiền cảnh; hai trang Xcode về nhiệt và GPU mà tôi đoán đường dẫn không tồn tại.
