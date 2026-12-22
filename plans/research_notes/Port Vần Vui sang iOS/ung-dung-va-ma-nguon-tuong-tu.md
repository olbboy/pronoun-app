# Ứng dụng và mã nguồn tương tự cho app học đánh vần trẻ 3–6 tuổi trên iPhone/iPad

Thời điểm ghi: 2026-12-22. "chưa kiểm" nghĩa là chỉ thấy qua trích đoạn kết quả tìm kiếm, hoặc chưa mở được nguồn. Định nghĩa: **parental gate** là bài thử mức người lớn chặn trước mua hàng hoặc link ra ngoài; **Capacitor** là lớp vỏ native chạy web app trong WKWebView (trình duyệt nhúng của iOS); **AudioContext** là bộ phát âm thanh của Web Audio; **safe area** là vùng không bị tai thỏ hay thanh home che.

## 1. Ứng dụng thương mại: iPhone/iPad, điều hướng cho bé chưa biết chữ, parental gate, giới hạn thời gian, offline, âm thanh

### Takeaway
Mẫu chung đọc được từ nguồn công khai: offline thật, điều hướng không cần chữ, có "Read to me" hoặc tô sáng từng từ, khu người lớn có khoá, không quảng cáo. Khác biệt bố cục iPhone so với iPad hầu như không hãng nào công bố, nên phần đó vẫn là khoảng trống phải tự teardown trên máy.

### Cited Findings

Số liệu phiên bản lấy qua iTunes lookup ([nhóm US](https://itunes.apple.com/lookup?id=1440502568,1378467217,1550204730,1002043426,591626572,722910739,874425722,1208138685,1138436619,1483068197&country=us), [nhóm VN](https://itunes.apple.com/lookup?id=930331514,1388216940,1661758509,6744057068,1561938101,1236664909&country=vn)):

| App | Bản / ngày | iOS tối thiểu | MB |
|---|---|---|---|
| Duolingo ABC | 1.97.0 / 2026-12-16 | 15.0 | 220 |
| Khan Academy Kids | 9.0.4 / 2026-12-01 | 15.0 | 212 |
| Pok Pok | 50.4.0 / 2026-12-16 | 15.6 | 1112 |
| Lingokids | 26.52.0 / 2026-12-21 | 15.1 | 251 |
| Endless Alphabet | 4.2 / 2022-08-05 (cũ) | 9.0 | 52 |
| Endless Reader | 3.8 / 2022-08-11 (cũ) | 12.0 | 57 |
| Sago Mini World | 9.3.0 / 2026-11-25 | 15.0 | 1017 |
| Toca Boca World | 1.144.1 / 2026-12-11 | 15.0 | 1083 |
| Montessori Preschool (Edoki) | 6.9 / 2026-12-14 | 13 | 782 |
| Monkey Junior | 42.3.13 / 2026-12-19 | 15.1 | 377 |
| VMonkey | 1.9.4 / 2026-02-23 | 12.0 | 135 |
| KidsUP Tiếng Việt | 1.0.45 / 2025-08-01 | 11.0 | 165 |
| KidsUP Pro | 1.0.46 / 2026-12-07 | 15.0 | 697 |
| ICANKid | 2.2.3 / 2026-11-24 | 15.0 | 113 |

- **Duolingo ABC:** hơn 700 bài; có tô nét chữ, kéo thả; truyện đọc to và tô sáng từng từ; dùng được offline; không quảng cáo, không mua trong app — [App Store](https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568). Ảnh quảng bá trên App Store iPad cho thấy màn tô chữ "h" dọc, có mũi tên chỉ hướng nét — [App Store iPad](https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568?platform=ipad).
- Duolingo ABC tô nét hai mức: "guardrail" (có ray dẫn) rồi "freehand"; trượt freehand hai lần thì quay về guardrail. **chưa kiểm** (trang trả 403, chỉ thấy trích đoạn) — [SmartBrief, bài tài trợ](https://www.smartbrief.com/?p=55674).
- **Khan Academy Kids:** hơn 5.000 hoạt động, 2–8 tuổi, miễn phí; tải sách và trò chơi để dùng offline; "Read To Me" đọc truyện — [App Store](https://apps.apple.com/us/app/khan-academy-kids/id1378467217). Ảnh quảng bá cho thấy giao diện ngang, nút home ở góc trên trái, thư viện chia tab bằng biểu tượng — [App Store iPad](https://apps.apple.com/us/app/khan-academy-kids/id1378467217?platform=ipad). Ảnh iPhone và iPad dùng cùng một bộ hình quảng cáo — [App Store iPhone](https://apps.apple.com/us/app/khan-academy-kids/id1378467217?platform=iphone).
- Khan Kids: offline chỉ ở một góc thư viện ("Kodi's Suitcase"), phụ huynh có thể ẩn mục như video trong khu phụ huynh. **chưa kiểm** (help center trả 403) — [Khan Kids help](https://khankids.zendesk.com/hc/en-us/articles/360006764812). Mô tả App Store hiện nói tải được sách và trò chơi để dùng khi không có wifi — [App Store](https://apps.apple.com/us/app/khan-academy-kids/id1378467217).
- **Pok Pok:** không chữ, "no reading needed", chạy không cần internet, khu "Grown-Ups Area" có khoá, âm thanh thu tay, hoạt hình chậm, không level, không thắng thua — [App Store](https://apps.apple.com/us/app/pok-pok-montessori-preschool/id1550204730).
- Pok Pok (Apple, 2021-07-01): đội thiết kế muốn trải nghiệm yên tĩnh để phụ huynh không phải tắt tiếng; mọi âm thanh do sound designer tự thu — [Behind the Design](https://developer.apple.com/news/?id=5bcex7xf).
- **Edoki Montessori Preschool:** giới hạn thời gian mỗi ngày "from 10 minutes to unlimited", hết giờ app tự khoá; có dashboard phụ huynh — [App Store](https://apps.apple.com/us/app/montessori-preschool-kids-3-7/id1138436619).
- **Endless Alphabet / Reader (Originator):** ghép chữ có chữ cái "biết nói", không điểm số, không thất bại, không giới hạn; lần đầu phải online để tải từ; bản cập nhật cuối 2022 — [Alphabet](https://apps.apple.com/us/app/endless-alphabet/id591626572), [Reader](https://apps.apple.com/us/app/endless-reader/id722910739).
- **Sago Mini World:** 2–6 tuổi, trò đã tải chơi offline, thuê bao Piknik chung với Toca Boca và Originator — [App Store](https://apps.apple.com/us/app/sago-mini-world-kids-games/id874425722). Studio đặt thiết kế tương tác trước đồ hoạ và playtest sớm, thường xuyên (phỏng vấn 2014, cũ; **chưa kiểm**, chỉ thấy trích đoạn) — [Cooney Center](https://joanganzcooneycenter.org/2014/11/14/qa-with-sago-sagos-jason-krogh/).
- **Toca Boca World:** điều khiển "touch-first" dùng được ở mọi mức đọc, không giới hạn thời gian, không điểm cao — [App Store](https://apps.apple.com/us/app/toca-boca-world-game-play/id1208138685).
- **Lingokids:** hơn 4.000 trò/bài hát/video, không quảng cáo, chứng nhận kidSAFE — [App Store](https://apps.apple.com/us/app/lingokids-games-shows/id1002043426).
- **VMonkey:** bám chương trình Tiếng Việt tiểu học; 112 bài vần; hơn 750 truyện, 350 sách nói; giọng Bắc và Nam; chữ đổi màu theo giọng đọc; chạm vật để nghe tên; thu giọng bé đọc; nghe sách khi tắt màn hình — [App Store VN](https://apps.apple.com/vn/app/vmonkey-kids-learn-vietnamese/id1388216940).
- **Monkey Junior** (bản hiện tại là app học tiếng Anh, 0–11 tuổi, hơn 4.000 bài) — [App Store VN](https://apps.apple.com/vn/app/monkey-junior-english-for-kids/id930331514).
- **KidsUP Tiếng Việt:** 200 bài đọc, 165 bài tập viết trên ô ly theo từng nét, hơn 30 dạng trò; thưởng xu mở tranh tô màu — [App Store VN](https://apps.apple.com/vn/app/kidsup-ti%E1%BA%BFng-vi%E1%BB%87t/id1661758509). **KidsUP Pro:** 500 bài đánh vần, phụ huynh cài thời gian dùng và ẩn/hiện môn theo từng bé, tải một lần học không cần mạng — [App Store VN](https://apps.apple.com/vn/app/kidsup-pro-b%C3%A9-h%E1%BB%8Dc-to%C3%A0n-di%E1%BB%87n/id6744057068).
- **ICANKid** hiện tự mô tả là app luyện nói tiếng Anh tiểu học theo Global Success, không phải app đánh vần tiếng Việt — [App Store VN](https://apps.apple.com/vn/app/icankid-ch%C6%A1i-m%C3%A0-h%E1%BB%8Dc/id1561938101).
- Apple Kids Category: link ra ngoài, mua hàng và thứ gây xao nhãng phải nằm sau parental gate; không nên có analytics hay quảng cáo bên thứ ba — [Guideline 1.3, 5.1.4](https://developer.apple.com/app-store/review/guidelines/). App cho bé chưa biết chữ nên có lời nhắc bằng giọng nói để bé gọi người lớn khi gặp gate — [Apple Parental gates](https://developer.apple.com/app-store/parental-gates/).

### Inferences
- Với app đánh vần Việt, đối thủ gần nhất về nội dung là VMonkey và KidsUP. Giọng Bắc/Nam, chữ tô theo giọng, tập viết theo nét là tính năng nên so trước.
- Dung lượng 0,8–1,1 GB của Pok Pok, Sago, Toca cho thấy họ đóng gói nhiều asset để chơi offline. Với app web đóng Capacitor, đóng sẵn audio trong bundle là cách giống nhất.
- Giới hạn thời gian là tính năng phụ huynh (Edoki, KidsUP Pro), trong khi các app play-based chủ động không giới hạn.

### Gaps
- Không tìm được teardown hay bài thiết kế so sánh bố cục iPhone với iPad cho bất kỳ app nào trong danh sách. Ảnh App Store là ảnh quảng cáo, không chứng minh bố cục thật.
- Chưa kiểm cơ chế parental gate cụ thể (giữ nút, phép tính, gõ số) của từng app.
- Chưa tìm được giới hạn độ dài phiên của Duolingo ABC, Khan, Lingokids, Monkey.
- Chưa tìm kiếm riêng bài báo/teardown cho Toca Boca, Lingokids, Monkey, KidsUP.

## 2. Dự án mã nguồn mở gần nhất

### Takeaway
Gần nhất cho web là Curious Learning (Feed The Monster JS, Curious Reader Web Player): TypeScript, Workbox offline, Web Audio, tô sáng từ theo timestamp. GCompris và Antura là kho ý tưởng trò chơi nhưng khác stack (QML, Unity), và GCompris vướng giấy phép với App Store.

### Cited Findings

| Repo | Giấy phép | Stack | Hoạt động cuối | Ghi chú |
|---|---|---|---|---|
| [FeedTheMonsterJS](https://api.github.com/repos/curiouslearning/FeedTheMonsterJS) | MIT | TypeScript, canvas | 2026-12-17 | gần nhất để port |
| [FeedTheMonster](https://api.github.com/repos/curiouslearning/FeedTheMonster) | NOASSERTION | C# (Unity) | 2025-11-04 | bản cũ |
| [CRWebPlayer](https://api.github.com/repos/curiouslearning/CRWebPlayer) | không khai | TypeScript | 2026-12-21 | trình đọc truyện H5P |
| [CRcontainer](https://api.github.com/repos/curiouslearning/CRcontainer) | MIT | Java (Android) | 2026-12-10 | không có iOS |
| [Antura](https://api.github.com/repos/vgwb/Antura) | BSD-2 (README) | Unity 6 (C#) | 2026-12-07 | có iOS |
| [GCompris-qt](https://api.github.com/repos/gcompris/GCompris-qt) | GPL/AGPL | QML/Qt | 2026-12-22 | không còn trên iOS |
| [Kolibri](https://api.github.com/repos/learningequality/kolibri) | MIT | Python | 2026-12-21 | nền phân phối nội dung offline |
| [GDL frontend](https://api.github.com/repos/GlobalDigitalLibraryio/gdl-frontend) | Apache-2.0 | JavaScript | 2022-12-22 | gần như ngừng |
| [global-asp](https://api.github.com/repos/global-asp/global-asp) | NOASSERTION | nội dung truyện | 2026-12-13 | bản dịch African Storybook |
| [hanzi-writer](https://api.github.com/repos/chanind/hanzi-writer) | MIT | TypeScript | 2025-12-31 | thư viện tô nét chữ Hán |

- **FTM JS:** trò phonics "cho quái vật ăn chữ", có level chỉ nghe âm; nhiều ngôn ngữ, mỗi ngôn ngữ một thư mục `lang/<tên>/audios` — [README](https://github.com/curiouslearning/FeedTheMonsterJS).
- FTM bắt chạm bằng khoảng cách tới tâm hòn đá, ngưỡng `distance <= 40` (đơn vị toạ độ canvas) — [stone-handler.ts](https://github.com/curiouslearning/FeedTheMonsterJS/blob/HEAD/src/components/stone-handler/stone-handler.ts).
- FTM tách hai `AudioContext` (âm trong game tạm dừng được; âm UI thì không), giải mã sẵn thành `AudioBuffer` và cache — [audio-player.ts](https://github.com/curiouslearning/FeedTheMonsterJS/blob/HEAD/src/components/audio-player.ts).
- FTM offline bằng Workbox: precache phần lõi, loại `lang/` khỏi precache rồi nạp thêm khi cài service worker — [sw-src.js](https://github.com/curiouslearning/FeedTheMonsterJS/blob/HEAD/src/sw-src.js). Có thư mục tutorial riêng cho từng loại câu đố — [src/tutorials](https://github.com/curiouslearning/FeedTheMonsterJS/tree/HEAD/src/tutorials).
- **CRWebPlayer:** phát sách tương tác H5P và sách thường từ Global Digital Library; dùng Workbox — [repo](https://github.com/curiouslearning/CRWebPlayer). Tô sáng kiểu karaoke: `setInterval` 60 ms so `currentTime` với `[startTimestamp, endTimestamp]` từng từ; từng có lỗi từ bị kẹt sáng khi cửa sổ thời gian chồng nhau, sửa bằng cách chỉ xác định một chỉ số "từ hiện tại" — [docs/word-highlight-stuck-state-fix.md](https://github.com/curiouslearning/CRWebPlayer/blob/HEAD/docs/word-highlight-stuck-state-fix.md), [PlayBackEngine.ts](https://github.com/curiouslearning/CRWebPlayer/blob/HEAD/src/PlayBackEngine/PlayBackEngine.ts).
- **Antura:** game học đọc và ngôn ngữ, Unity 6, iOS/Android/desktop; media theo CC BY 4.0; v3.0 dự kiến 2026 — [README](https://github.com/vgwb/Antura). Có plugin native đặt `AVAudioSession` sang `Playback` + `MixWithOthers` để phát được khi máy gạt im lặng — [iOSAudioConfig.m](https://github.com/vgwb/Antura/blob/HEAD/Assets/Plugins/iOSAudioConfig/iOSAudioConfig.m).
- **GCompris:** không còn trên iOS vì điều khoản App Store không tương thích GPLv3/AGPLv3 (task tạo 2022-04-19, đóng 2024-10-07) — [KDE T15456](https://phabricator.kde.org/T15456). Mã vẫn còn thư mục `platforms/ios` với hướng dẫn Qt 5.5 cũ — [README](https://github.com/gcompris/GCompris-qt/blob/HEAD/platforms/ios/README).
- GCompris có các activity đáng xem: `drawletters`, `click_on_letter`, `gletters`, `missing-letter`, `letter-in-word`, `readingh`, `readingv`, `wordsgame`, `hangman` — [src/activities](https://github.com/gcompris/GCompris-qt/tree/HEAD/src/activities).
- **Kolibri:** repo `kolibri-app` và `kolibri-installer-android` đã archived; trong danh sách repo của tổ chức không thấy installer iOS — [org repos](https://api.github.com/orgs/learningequality/repos).
- **Repo tiếng Việt** (đều nhỏ, 0 sao):
  - [ngochoang3006/be-mon-tieng-viet](https://github.com/ngochoang3006/be-mon-tieng-viet): MIT, JavaScript thuần + PWA, cập nhật 2026-11-29, MP3 offline sinh bằng Microsoft Edge Neural TTS (`vi-VN-HoaiMyNeural`, `vi-VN-NamMinhNeural`) — [CREDITS.md](https://github.com/ngochoang3006/be-mon-tieng-viet/blob/HEAD/CREDITS.md). Quyền phân phối lại giọng Edge TTS: chưa kiểm.
  - [trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk](https://github.com/trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk): MIT, Python, 2026-12-04; bảng 29 chữ, hơn 115 vần, CLI tách âm–vần–thanh, có unit test.
  - [ptlam2001/viet-doc](https://github.com/ptlam2001/viet-doc): PWA khối chữ ghép vần, có `gestures.js`, không TTS, 2026-07-18; giấy phép NOASSERTION (đọc LICENSE trước khi dùng).
  - [kieuvannguyen689-ui/be-hoc-danh-van-tieng-Viet](https://github.com/kieuvannguyen689-ui/be-hoc-danh-van-tieng-Viet): app sinh từ AI Studio, không có giấy phép, không nên chép mã.

### Inferences
- Tính năng đáng port, theo thứ tự rẻ đến đắt: (1) tô sáng từ theo timestamp với một chỉ số hiện tại duy nhất; (2) tách kênh âm UI và âm game, giải mã trước; (3) level "chỉ nghe âm" kiểu FTM; (4) tô nét hai mức có ray rồi tự do. hanzi-writer là chữ Hán nên chỉ tham khảo cách chấm nét, chữ Việt phải tự làm dữ liệu nét.
- Repo `trungdo9` dùng được làm bộ đối chiếu độc lập cho bộ quy tắc đánh vần, cần giáo viên xác nhận.
- Repo không khai giấy phép (CRWebPlayer) mặc định không được sao chép mã; chỉ học cách làm.

### Gaps
- Chưa xem repo nội dung Pratham/StoryWeaver chính thức; chỉ thấy script nhập đã archived ([sushi-chef](https://api.github.com/repos/learningequality/sushi-chef-pratham-books-storyweaver)). Giấy phép truyện: chưa kiểm.
- Chưa đọc cách GCompris/Antura xử lý chạm; không thấy triển khai spaced repetition đáng port trong các repo đã xem.
- Tìm GitHub mới qua vài từ khoá, không phải quét hết repo tiếng Việt.

## 3. Repo kết hợp Capacitor với Three.js/WebGL trên iOS

### Takeaway
Có vài mẫu nhỏ và một engine lớn hơn (Modoki). Bài học lặp lại: resume audio ngay trong cú chạm và giữ listener suốt đời app, WebView tràn viền còn safe area xử lý bằng CSS `env()`, tắt scroll/bounce, asset đóng trong `dist/`.

### Cited Findings
- [chongdashu/threejs-capacitor-ios-game](https://github.com/chongdashu/threejs-capacitor-ios-game) (63 sao, 2026-02-14, không khai giấy phép): chỉ là repo mẫu gồm skill cho AI và prompt, **không có mã app chạy được**. Skill khuyên: Vite + `webDir: "dist"`, ưu tiên Swift Package Manager, asset trong `public/` và nạp bằng đường dẫn `/assets/...`, khai báo rõ ánh xạ chạm của OrbitControls — [SKILL.md](https://github.com/chongdashu/threejs-capacitor-ios-game/blob/HEAD/.codex/skills/threejs-capacitor-ios/SKILL.md).
- [BellaBao1111/boboji](https://github.com/BellaBao1111/boboji) (Three.js + Rapier, lên iOS qua Capacitor, 2026-08-04, không khai giấy phép): cấu hình `contentInset: 'never'`, `scrollEnabled: false`, `allowsLinkPreview: false`, `backgroundColor` trùng màu game để tránh chớp trắng — [capacitor.config.ts](https://github.com/BellaBao1111/boboji/blob/HEAD/capacitor.config.ts). Viewport `viewport-fit=cover, user-scalable=no` — [index.html](https://github.com/BellaBao1111/boboji/blob/HEAD/index.html). Safe area qua biến CSS `env(safe-area-inset-*)` — [style.css](https://github.com/BellaBao1111/boboji/blob/HEAD/src/style.css). Plugin native được gọi qua một lớp cầu nối, web thì no-op — [native.ts](https://github.com/BellaBao1111/boboji/blob/HEAD/src/native.ts).
- [lsgmasa33/modoki-engine](https://github.com/lsgmasa33/modoki-engine) (Apache-2.0, 2026-12-21): Three.js (WebGPU/WebGL) + PixiJS + lớp DOM UI, build web và iOS/Android qua Capacitor — README.
  - Một `AudioContext` dùng chung, tạo lười; dùng Web Audio trực tiếp thay vì `THREE.Audio` — [audioContext.ts](https://github.com/lsgmasa33/modoki-engine/blob/HEAD/engine/packages/modoki/src/runtime/audio/audioContext.ts).
  - Listener `pointerdown`/`touchstart`/`keydown` không one-shot, và re-arm khi app quay lại foreground, vì iOS có thể suspend context rất lâu sau lần chạm đầu — [useAudioResumeRearm.ts](https://github.com/lsgmasa33/modoki-engine/blob/HEAD/engine/app/useAudioResumeRearm.ts).
  - Tuỳ chọn tự reload khi âm thanh "chết", tối đa một lần mỗi 10 phút — [useDeadAudioReload.ts](https://github.com/lsgmasa33/modoki-engine/blob/HEAD/engine/app/useDeadAudioReload.ts).
- PR sửa lỗi im tiếng trên iOS (2026-12-05): `await` một lời gọi qua Capacitor bridge trước `resume()` làm context kẹt `suspended`; phải gọi `resume()` và đặt `navigator.audioSession.type='playback'` (iOS 17+) ngay trong cú chạm, nghe thêm `touchend`; đặt type này có thể làm mất `mixWithOthers` nên họ áp lại sau 350 ms. Đây là kinh nghiệm một dự án, không phải tài liệu Apple — [MatBoard PR #690](https://github.com/GBEllijay/MatBoard/pull/690). Cùng PR: Capacitor 8.6.2 đã bật `allowsInlineMediaPlayback` và bỏ yêu cầu cử chỉ cho HTML media.
- Plugin âm thanh native: [capacitor-community/native-audio](https://api.github.com/repos/capacitor-community/native-audio), MIT, cập nhật 2026-12-14. Thư viện web: [howler.js](https://api.github.com/repos/goldfire/howler.js), MIT, 2025-11-23.

### Inferences
- Nguyên tắc audio cho app cần: tách "mở khoá trong cử chỉ" (đồng bộ, không `await` trước) khỏi việc nạp clip; re-arm khi `visibilitychange`/`appStateChange`; kiểm trên máy thật có gạt im lặng.
- Modoki là nguồn tham khảo tốt nhất cho vòng đời audio và giấy phép cho phép dùng lại.

### Gaps
- Không tìm được repo trẻ em nào vừa dùng Capacitor vừa dùng Three.js.
- Chưa tìm được số liệu đo hiệu năng (giới hạn DPR, FPS, bộ nhớ, xử lý `webglcontextlost`) trong các repo đã xem; hướng dẫn hiệu năng WKWebView năm 2026 chưa tìm thấy.
- Chưa mở repo Cordova nào.

## 4. Cơ chế tương tác tốt nhất cho 3–6 tuổi

### Takeaway
Chạm là cử chỉ chắc nhất; kéo phải cho phép nhấc tay giữa chừng; đích to, cách xa nhau, tránh mép dưới; ghi nhận khi chạm xuống; sai thì gợi ý tăng dần ba bậc; nhắc lại khi bé ngồi im.

### Cited Findings

Sesame Workshop, *Best Practices: Designing Touch Tablet Experiences for Preschoolers* (2012, cũ; đã đọc toàn văn 17 trang) — [PDF](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf):
- Time-out nhắc việc tiếp theo: sau 3–5 giây im lặng với truyện, 6–8 giây với game (tr.4).
- Sai lần 1: động viên thử lại; lần 2: nhắc lại mục tiêu + gợi ý; lần 3: thêm tô sáng đáp án, lặp đến khi chọn đúng, có thể cho qua nếu bé kẹt lâu (tr.4).
- Đúng: phần thưởng nên gắn với nội dung học ("Nice job choosing the letter A!"), có âm thanh và chuyển động (tr.5). Không dùng mục "Help" bằng chữ (tr.5).
- Tap là trực giác nhất; tô và kéo cần "support partial completion" vì bé khó giữ ngón tay liên tục; swipe cần chỉ dẫn nhìn thấy được và không đặt hotspot trong vùng swipe (tr.6).
- Khó: pinch, tilt/shake, flick, double tap. Multi-touch xảy ra ngoài ý muốn, chỉ dùng cho việc không chấm đúng sai; flick nên nhận cả tap/kéo; double tap chỉ nên dùng để chặn thoát nhầm hoặc vào khu phụ huynh (tr.7).
- Cuộn dọc khó với trẻ, cuộn ngang dễ hơn; mọi thứ quan trọng nên có sẵn trên màn đầu (tr.8).
- Hotspot lớn, cách nhau đủ xa; "glow" khi time-out; trong truyện, khoá tương tác đến khi đọc xong trang (tr.9).
- Coi như bé không đọc được; chỉ dẫn bằng cả lời và hình; tô sáng từng từ khi đọc, cho phụ huynh tắt (tr.10).
- Trẻ mầm non thường cầm tablet ngang; hay tỳ cổ tay ở mép dưới nên tránh đặt biểu tượng ở đó (tr.11).
- Lời nói kèm hình (vạch đường đi cho thao tác kéo); vật chỉ trông bấm được khi bấm được (tr.12).
- Âm thanh ngắn, đặt hành động cuối câu; lời nhắc phụ phải ngắt được; mỗi cú chạm có tiếng phản hồi (tr.13).
- Ghi nhận input "upon touch rather than on lift"; xác nhận bằng biểu tượng màu trước hành động hệ trọng (tr.14).
- Khu phụ huynh không dễ vào, biểu tượng không hấp dẫn trẻ; cho bé nhận ra hồ sơ bằng tên và biểu tượng; ebook có "Read to Me" và "Read on My Own" (tr.15–16).

Nguồn khác:
- NN/g (2018-07-08): trẻ nhỏ cần đích ít nhất 2 cm × 2 cm (gấp bốn diện tích người lớn 1 cm × 1 cm); dưới 9 tuổi hợp với swipe, tap, drag đơn giản; kéo chính xác vẫn khó; nhận cả tap lẫn drag cho cùng việc thì tốt hơn; dưới 5 tuổi tránh thao tác hai tay hoặc cần phản xạ nhanh — [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/).
- Apple HIG: điều khiển tối thiểu 44 × 44 pt (cho người lớn). **chưa kiểm** (trang cần JavaScript, không lấy được nguyên văn) — [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).
- Nghiên cứu MTAGIC (nhóm Anthony): trẻ trượt đích nhiều hơn người lớn; đích cách mép có đệm thì tỉ lệ trượt cao hơn; nên tránh đích nhỏ ở mép màn hình. **chưa kiểm** (hai PDF trả HTTP 500) — [retrospective 2019](https://init.cise.ufl.edu/wp-content/uploads/sites/378/2019/03/anthony-et-al-IJHCS2019-MTAGIC-final-preprint.pdf).

### Inferences
- "Bán kính tha thứ" không có con số chuẩn trong các nguồn đã mở. Cách làm hợp lý: vùng nhận thả lớn hơn hình vẽ, chọn đích gần nhất trong vùng, nhấc tay giữa chừng thì giữ nguyên tiến độ. Ngưỡng cụ thể phải playtest.
- 2 cm trên iPhone xấp xỉ 120 pt (ước tính từ khoảng 153–163 pt mỗi inch, chưa kiểm), lớn hơn nhiều so với 56 px. Nên coi 56 px là sàn và đích chính của trò chơi phải to hơn hẳn.
- Chống thoát nhầm: nút thoát đặt góc trên, yêu cầu giữ hoặc chạm đôi (Sesame tr.7), không đặt gì ở mép dưới.
- Nhận input ở `pointerdown` cho phản hồi hình, nhưng việc mở khoá audio iOS nên kèm `touchend`/`click` (xem mục 3).

### Gaps
- Không tìm được nghiên cứu hay hướng dẫn được kiểm chứng về haptics cho trẻ 3–6. Theo hiểu biết chung, iPad không rung haptic như iPhone (chưa kiểm), nên haptics không được là kênh phản hồi duy nhất.
- Chưa tìm nguồn về Guided Access và hoãn cử chỉ mép hệ thống iOS trong app Capacitor (chưa kiểm).
- Chưa mở báo cáo NN/g trả phí về UX trẻ em.
