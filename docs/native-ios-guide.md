# Vần Vui bản native iOS — hướng dẫn cho người viết mã

Bản native là một ứng dụng SwiftUI riêng trong `apps/native-ios`, chạy trên iPhone và iPad từ iOS 18. Nó không bọc bản web: giao diện viết bằng SwiftUI, 3D bằng RealityKit. Phần duy nhất dùng chung với web là **lõi đánh vần** (`packages/phonics-engine`), được đóng thành một tệp JavaScript và chạy trong JavaScriptCore, nên quy tắc đánh vần chỉ có một nguồn.

## Bố cục thư mục

| Đường dẫn | Nội dung |
|---|---|
| `apps/native-ios/project.yml` | Khai báo dự án cho XcodeGen. Tệp `.xcodeproj` được sinh ra, không sửa tay. |
| `apps/native-ios/Packages/VanVuiCore` | Gói Swift thuần lô-gíc, kiểm thử bằng `swift test` trên máy Mac: lõi đánh vần, tiến độ, chấm nét tô, danh mục âm thanh, cổng phụ huynh. |
| `apps/native-ios/VanVui/App` | `VanVuiApp`, `AppModel` (mô hình dùng chung), `Route`, `RootView`. |
| `apps/native-ios/VanVui/DesignSystem` | Màu, chữ, nút, thẻ, khung màn, tranh, khung tô chữ. |
| `apps/native-ios/VanVui/Services` | Âm thanh, rung, cảm biến nghiêng. |
| `apps/native-ios/VanVui/Features/<Tên>` | Mỗi điểm đến một thư mục. |
| `apps/native-ios/VanVui/Resources` | Phông, mô hình USDZ, biểu tượng — đều là tệp sinh ra từ `scripts/native-*.{mjs,py}`. |
| `apps/web/public/{audio,illustrations,3d/parallax,3d/relight}` | Dùng chung với web; vào gói ứng dụng dưới tên thư mục `audio/`, `illustrations/`, `parallax/`, `relight/`. |

## Mô hình dùng chung (`AppModel`)

Lấy bằng `@Environment(AppModel.self) private var model`.

- `model.engine` — `PhonicsEngine`. `engine.catalog` chứa toàn bộ dữ liệu: `stages`, `sgkLessons`, `sgkMicroLessons`, `sgkSections`, `letters`, `digraphs`, `tones`, `rimes`, `words`, `readingPassages`, `storyTales`, `moralLessons`, `synthesisMatrices`, `spellingDrills`, `tonePlaygroundBases`, `tonePlaygroundExtra`. Hàm: `spell(_:)`, `blend(onset:rime:tone:)`, `applyTone(_:to:)`, `stripTone(_:)`, `tokenize(line:targetRimes:)`, `spellAudioKey(forWord:)`, `rimeAudioKey(for:)`, `exercises(forLessonId:ageBand:)`. Kiểu dữ liệu ở `Packages/VanVuiCore/Sources/VanVuiCore/Engine/PhonicsModels.swift`.
- `model.progress` — `ProgressState` (chỉ đọc). Sửa qua `model.update { $0.settings.audioSpeed = 0.8 }`; việc ghi tệp là tự động.
- `model.audio` — `AudioService`: `await speak(key, fallback:)` (trả về khi đọc xong, `false` nếu bị ngắt), `praise(_:)`, `stop()`, `isSpeaking`, `currentTime`, `duration(of:)`, `timings(of:)`, tiếng giao diện `tap()`, `pop()`, `boing()`, `chime()`, `toneContour(pitchHz)`.
- `await model.say("a")` đọc một chữ, âm, vần hay từ; `await model.saySpelled("bà")` đánh vần theo SGK; `await model.sayPhrase("cái ca")`.
- `model.haptics` — `tap()`, `tick()`, `thud()`, `success()`, `retry()`. Rung chỉ nhân đôi một tín hiệu đã thấy và nghe được, vì iPad không có rung.
- `model.tilt` — `TiltProvider` (`start()`, `stop()`, `x`, `y` trong khoảng −1…1, `isAvailable`). Trên giả lập không có cảm biến: mọi màn dùng nghiêng phải có cách kéo tay thay thế, và tôn trọng `model.progress.settings.tiltEnabled`.
- `model.path` — ngăn xếp điều hướng (`[Route]`). `model.ageBand`, `model.lessons`, `model.tone(_:)`, `model.accent(for:)`.

## Bộ nhận diện

- Màu: `Palette.*` (sinh từ `apps/web/src/index.css`). Sáu họ màu qua `Accent` (`coral` nguyên âm và vần, `ocean` phụ âm, `honey` thanh, `bamboo` đúng/hoàn thành, `plum`, `jade`), mỗi họ có `fill`, `soft`, `ink`, `lip`, `onFill`. `Accent(role:)` đổi vai âm vị thành màu.
- Chữ: `.display(cỡ, độ đậm)` là Playpen Sans, `.reading(cỡ, bold:)` là Andika. Không dùng phông hệ thống cho chữ trẻ đọc.
- Thành phần: `KidScreen(title:subtitle:accent:scrolls:)` (khung của mọi điểm đến, có nút quay về), `SectionTitle`, `CraftButtonStyle(accent:kind:fullWidth:fontSize:)`, `TileButtonStyle(accent:selected:minSize:)`, `RoundIconButton`, `PressScaleStyle`, `.craftCard(padding:radius:fill:)`, `.craftShadow(_:)`, `.readableColumn(_:)`, `PaperBackground`, `ProgressTrack`, `StarRow`, `Badge`, `Mascot`, `FlowLayout`, `Shake`, `ConfettiView`, `Illustration(key:)`, `ImageStore.image(path)`, `SpeakerButton`, `SpellingSteps`, `ColouredWord`, `ToneLabel`, `ToneContour`, `RimeLine`, `TraceCanvas(strokes:accent:onFinished:)`.
- Tranh trong `illustrations/` không có nền trong suốt; `Illustration` đã tự hoà phần giấy trắng vào nền. Tranh toàn cảnh cần cắt khung thì truyền `meltsIntoPaper: false` rồi tự `clipShape`.

## Quy tắc bắt buộc

1. Vùng chạm trên màn trẻ em tối thiểu 56 điểm (`Metrics.touch`).
2. Mọi chuyển động phải tắt hoặc rút gọn khi `@Environment(\.accessibilityReduceMotion)` bật.
3. Mọi nút và tranh có nghĩa đều có `accessibilityLabel` tiếng Việt; phần tử trang trí thì `accessibilityHidden(true)`.
4. Không gọi mạng, không thư viện bên thứ ba, không thu thập dữ liệu. Mọi liên kết ra ngoài nằm sau `ParentGateView`.
5. Chữ giao diện bằng tiếng Việt, dùng thuật ngữ trong `GLOSSARY.md`. Chuỗi phải ở dạng dựng sẵn (NFC).
6. Dự án bật Swift 6 với mặc định `MainActor`. Kiểu tuân theo `Shape` cần `nonisolated`.
7. Bố cục theo bề rộng thật (`GeometryReader`, `ViewThatFits`, lưới thích ứng), không theo tên máy. Phải đẹp ở iPhone dọc (393 điểm), iPhone ngang (cao 393 điểm), iPad dọc và ngang.
8. Tệp trên 800 dòng thì tách.

- **Ít chữ, nghe là chính.** Mỗi màn học có một nút loa to ở giữa (`SpeakerButton`, cỡ lấy từ `ExerciseRoom.speaker`). Lời hướng dẫn, gợi ý và giải thích được đọc lên; dùng `SilentText` để chỉ viết ra khi tắt tiếng.
- **Mọi câu nói bằng giọng cô giáo.** Câu hỏi, đáp án, lời giải thích, nghĩa từ, quy tắc ghép vần và tiếng đánh vần trong bài học lẫn tiếng bé chạm trong sách được liệt kê ở `scripts/spoken-lines.mjs`, bản thu nằm trong `apps/native-ios/Lines` (chỉ bản native dùng). `AudioService.speak(nil, fallback: câu)` tự tìm bản thu theo đúng câu, không có mới dùng giọng máy, nên câu mới trên màn phải được thêm vào danh sách rồi thu bằng `node --env-file=<tệp khóa Vbee> scripts/generate-spoken-lines.mjs`. `pnpm native:test` báo lỗi khi thiếu bản thu. Bàn ghép vần chỉ đưa ra những tiếng đã có giọng cô giáo, theo bảng `Lines/blends.json` do cùng lệnh sinh ra: thu thêm tiếng nào thì tiếng đó tự có mặt trên bàn.
- **Bài đọc là sách lật trang.** Mọi loại sách dùng chung `BookFrame`; `ReadingPages` chia trang và lật theo giọng đọc. Mốc thời gian từng dòng do `node scripts/time-reading-lines.mjs` đo từ khoảng lặng trong bản thu rồi ghi vào `manifest.json`; `scripts/generate-audio.mjs` tự gọi lại. Mở thẳng một trang để kiểm: `-route reading -open td-13 -page 2`.
- **Đồng Thơ dùng `PoemSession` làm một nguồn trạng thái.** Ba trò (Nghe, Gõ nhịp, Nhớ thơ) nằm trong `Features/Poems/`; `PoemPanels` chỉ vẽ, nên xoay máy không làm mất lượt chơi. Bài thơ là dữ liệu ở `packages/phonics-engine/src/poems-data.ts`: thêm một bài thì thêm một mục ở đó, chạy `pnpm native:engine`, vẽ tranh `poem-<mã>` và thu giọng `poems/<mã>`. Mỗi câu có một hình nhỏ, kể tên theo thứ tự ở trường `pictures`; hình mới thì thêm lời tả vào `scripts/poem-picture-briefs.mjs` rồi vẽ bằng `scripts/generate-illustrations-mlx.py --group=poem-minis`. Kiểm thử Swift báo lỗi khi thiếu tranh. Mở thẳng để kiểm: `-route poemField`, `-route poem:<mã> -way nghe|nhip|nho`.

## Dựng và chạy

- `swift test` trong `apps/native-ios/Packages/VanVuiCore` — kiểm thử lõi.
- `xcodegen generate` trong `apps/native-ios`, rồi mở `VanVui.xcodeproj`, hoặc dùng `xcodebuild`.
- Chạy trên máy thật: ghi `DEVELOPMENT_TEAM = <mã nhóm>` vào `apps/native-ios/Signing.local.xcconfig` (không đưa vào kho). Dự án sinh lại vẫn giữ nhóm này.
- Tham số mở máy cho kiểm thử: `-seed fresh` (lần đầu), `-seed learner` (bé Na, 4 tuổi, đã học 5 bài), `-route <tên>` với tên là `letterGarden`, `blendLab`, `toneGarden`, `reading`, `discover`, `parents` hoặc `lesson:<mã bài>`; `-seed tired` (đã chơi quá giới hạn phút, hiện thẻ nhắc nghỉ mắt); `-seed almost` (còn một bài là xong Chặng 1; bài thơ `trong-dam` còn thiếu nơ Nhớ thơ là diều bay), `-seed milestone` (vừa xong Chặng 1), `-walk` (diễn lại bước đi của Gà Nắng sau bài gần nhất); `-step <n>` mở thẳng bài tập thứ n của bài học được mở (chỉ áp dụng một lần). Riêng bản gỡ lỗi: `-open <chữ hoặc mã sách>` (Vườn chữ, Tập đọc), `-shelf stories|morals|drills` (Tập đọc), `-zone`, `-item`, `-hour` (Khám phá). Chạy có `-seed` không đụng tới tệp tiến độ thật.
- Sinh lại tài nguyên: `node scripts/native-engine-bundle.mjs`, `node scripts/native-fonts.mjs`, `node scripts/native-design-tokens.mjs`, `blender -b --python scripts/native-3d-assets.py`.

## Những điều dễ sai (rút từ lượt rà mã 22/12/2026)

- **Tác vụ trễ phải tự dừng.** `try? await Task.sleep` nuốt lỗi huỷ, nên sau mỗi lần ngủ phải `guard !Task.isCancelled`. Lời nói phát trễ thì so `model.audio.epoch` trước và sau khi ngủ: nếu đã đổi, tức có tiếng khác chen vào hoặc bé đã đi tiếp, thì im.
- **Sự kiện của bài tập mang mã bài tập.** `LessonScreen.handle(_:from:)` bỏ qua sự kiện đến từ bài tập không còn hiển thị; đừng gọi `onEvent` thẳng vào trạng thái của màn.
- **Mỗi loại bài tập ở một nơi trong làng.** `Features/Lesson/LessonPlace.swift` nối loại bài với tranh nền `illustrations/lesson-*.webp` (tô chữ ở vườn, ghép vần ở ao, dấu thanh trên đồi). Chữ nhỏ nằm trên phần tranh vẽ phải gắn `.paperSlip()` để đọc được.
- **Màn hình lớn có bố cục riêng.** Nơi cả hai size class đều `regular`, làng là một tranh phủ kín màn (`Features/Village/VillageArt.swift`: `tallScene`, `wideScene`) và bài tập nhận `ExerciseRoom(tablet:sideways:)` để chọn cỡ ô và chia hai bên. Tranh sinh bằng `scripts/compose-village-map.py`; đổi tranh thì đo lại khung chạm và con đường trong `VillageArt`.
- **Cảnh trong bài học là chỗ chơi.** Bài ghép tiếng diễn ra trên ao sen: bé kéo hoặc chạm chữ, chữ bay xuống lá sen của nó, ghép đúng thì cá nhảy qua. Luật chơi nằm ở `SyllableBuild` (gói `VanVuiCore`, có kiểm thử), giao diện ở `BlendPondExercise.swift`. Các cảnh khác đáp lại khi bé làm xong (`SceneReactions.swift`): diều bay theo đường lên xuống của thanh, hoa nở trong vườn, gà con qua cầu. Mảnh rời `play-*` cắt bằng `scripts/cut-out-journey.py --pieces`. Kéo thả luôn có cách chạm thay thế, và chế độ giảm chuyển động bỏ mọi đường bay.
- **Nét tô theo dáng chữ in.** Nét của mỗi chữ nằm ở `packages/phonics-engine/src/alphabet.ts` và phải giống dáng Playpen Sans; `tests/trace-shapes.test.ts` giữ các chữ a, ă, â, k, l, y. Sửa nét xong chạy `pnpm native:engine`.
- **Màn có trạng thái theo tham số thì gắn `.id`.** `LessonScreen(lessonId: id).id(id)` để "Bài tiếp theo" là một màn mới.
- **Thời lượng học chỉ đếm lúc ứng dụng ở phía trước** (`scenePhase == .active`).
- **Rung lắc khi sai dùng `MistakeShake(count:)`**, nó tự đứng yên khi bật Giảm chuyển động.
- **Chữ ghép hiển thị cho trẻ lấy từ `engine.blend`**, không tự nối chuỗi: `gi` + `iêng` là "giêng", `c` + `oa` là "qua".
- **Shader đổi sáng biên dịch lúc chạy và vẽ bằng `MTKView`**, vì máy dựng chưa có Metal Toolchain; lỗi cú pháp shader chỉ lộ khi mở khu Tranh đổi sáng, nên sửa shader xong phải mở khu đó trên giả lập.
- **Cảm biến nghiêng đã đổi trục theo hướng màn hình** trong `TiltProvider`; chiều dấu khi nằm ngang suy từ tài liệu, chưa kiểm trên máy thật.
