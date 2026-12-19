# Inquiry Charter — Ứng dụng Tương tác Học Đánh Vần Tiếng Việt cho Trẻ 3–6 Tuổi (Vần Vui)

- **Skill áp dụng:** `/essential-questions` (6-Step Engine)
- **MODE chủ đạo:** `ANALYZE` + `DECIDE` + `SOLVE`
- **Ngày lập:** 20/12/2026 (UTC+7)
- **Master Question (Step 1 — Clarity Gate):**
  > *Làm thế nào thiết kế, kiến trúc và xây dựng một ứng dụng web tương tác hỗ trợ trẻ em 3–6 tuổi học đánh vần Tiếng Việt đúng chuẩn sư phạm SGK hiện hành, đạt tiêu chuẩn trải nghiệm thị giác–tương tác ở tầm Awwwards/Webby/FWA trên cả điện thoại 375px và máy tính bảng, tách biệt rõ ràng Frontend/Backend để dễ mở rộng, và vận hành 100% miễn phí trên Cloudflare?*
- **Thế nào là một câu trả lời trọn vẹn:** Một hệ thống chạy thực tế (code + dữ liệu + âm thanh + minh họa + DB quyết định + kiểm thử tự động đa thiết bị) trong đó trẻ 3–6 tuổi có thể tự thao tác đánh vần bằng âm thanh & hình ảnh mà không cần biết đọc trước, phụ huynh theo dõi và tùy biến được tiến độ an toàn, kiến trúc backend/frontend chạy độc lập và nằm gọn trong hạn mức miễn phí Cloudflare.
- **Triage loại câu hỏi chủ (Step 2):** `JUDGMENT` (nhiều hệ giá trị giao nhau: sư phạm mầm non, kỹ thuật biên Cloudflare, thẩm mỹ thiết kế, an toàn trẻ nhỏ) chứa nhiều câu con `[FACT]` (quy tắc SGK, hạn mức Cloudflare) và `[RESEARCH]` (sản phẩm thị trường, GitHub open-source, Mobbin UX).

---

## Cây Câu Hỏi Tiên Quyết & Quét 8 Thành Tố Lý Luận (Steps 3–4 — No-Blind-Spot Gate)

| Element of Reasoning | Câu hỏi kiểm phủ |
|---|---|
| **Purpose** | Mục tiêu thật sự là dạy trẻ **hiểu cơ chế ghép âm–vần–thanh** để tự đọc từ mới, hay chỉ nhớ vẹt vài chục thẻ từ? |
| **Question** | Sự khác biệt năng lực vận động và nhận thức giữa trẻ 3 tuổi vs 5–6 tuổi ảnh hưởng thế nào đến luồng học? |
| **Information** | Ứng dụng nào đang dẫn đầu thị trường VN & quốc tế, và chuẩn đánh vần SGK GDPT 2018 có những ngoại lệ chính tả nào? |
| **Inferences** | Nếu trẻ học qua ghép khối + đường cong thanh điệu + tô nét ngắn 60 giây, cơ chế nào đảm bảo ghi nhớ bền (SRS)? |
| **Concepts** | Ranh giới giữa "tên chữ cái" (`bê`) và "âm vị đánh vần" (`bờ`); ranh giới giữa "vần mở" và "vần khép" (`-c, -ch, -p, -t`). |
| **Assumptions** | Giả định nguy hiểm: (1) Trẻ 3–6 tuổi sẽ luôn có mạng Wi-Fi mạnh; (2) Web Speech API trên mọi điện thoại đều đọc đúng âm rời Tiếng Việt; (3) "Awwwards quality" đồng nghĩa với nhiều hiệu ứng WebGL/scroll nặng. |
| **Implications** | Nếu chọn R2 (yêu cầu thẻ tín dụng) hoặc ghi D1 mỗi lần bé chạm màn hình → có thể phá vỡ mục tiêu 100% miễn phí. Nếu giao diện quá nhiều kích thích → gây mệt mỏi thị giác và phụ huynh từ chối cho con dùng. |
| **Point of View** | Đã xét đủ 4 góc nhìn: **Bé 3–6 tuổi** (chưa biết đọc, ngón tay nhỏ/dễ chạm nhầm), **Phụ huynh** (lo sợ thời gian màn hình, muốn đúng chuẩn lớp 1, không quảng cáo), **Giáo viên mầm non/tiểu học** (chuẩn phát âm & nét chữ đơn `a/g`), và **Kỹ sư vận hành** (tách biệt FE/BE, 0 đồng trên Cloudflare). |

---

## ★★★ Essential Questions (Trả lời trước — Priority Gate Step 5)

1. **EQ-1 `[RESEARCH]`**: Các ứng dụng đánh vần Tiếng Việt hàng đầu (VMonkey, KidsUP, ICANKid, Vkids, Monkey Junior), các ứng dụng phonics quốc tế (Duolingo ABC, Khan Academy Kids, Pok Pok, Feed the Monster, GCompris) và các kho mã nguồn mở trên GitHub đang giải bài toán này bằng những cơ chế nào, và khoảng trống nào chúng chưa giải tốt?
   - *Settled by:* Deep Research Pass 1–6 (Serper, Brave, GitHub API, đối chiếu độc lập nhiều nguồn).
2. **EQ-2 `[FACT]`**: Hệ thống 29 chữ cái, 11 phụ âm ghép, 6 thanh điệu, 115+ vần và các quy tắc chính tả bắt buộc (`c/k/q`, `g/gh`, `ng/ngh`, `gi+i/iê`, `qu`, vần khép) theo chuẩn SGK *Tiếng Việt 1 (Kết nối tri thức — GDPT 2018)* được phân rã và đánh vần chính xác ra sao?
   - *Settled by:* Tài liệu chuẩn GDPT 2018 + kiểm chứng chéo với bộ test ngữ âm chuẩn SGK (`trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk`, MIT).
3. **EQ-3 `[RESEARCH]`**: Giải pháp âm thanh nào giúp đọc **âm vị rời** (`bờ, cờ, chờ`) và **chuỗi đánh vần** (`bờ o bo, huyền bò`) chuẩn xác, không bị đọc nhầm sang tên chữ cái (`bê, xê`), độ trễ ~0ms trên iOS/Android/Desktop và hoàn toàn miễn phí trên Cloudflare?
   - *Settled by:* Kiểm nghiệm kỹ thuật TTS neural sinh sẵn (MP3 trên Static Assets) + chuẩn hóa câu tách dấu `.` + Web Speech API fallback + Web Audio marimba pitch synth.
4. **EQ-4 `[FACT/JUDGMENT]`**: Hạn mức gói Free 2026 của Cloudflare (Workers, Static Assets, D1, KV, R2, Workers AI) cho phép kiến trúc tách biệt Frontend/Backend nào chạy 100% miễn phí (không cần thẻ tín dụng) và chịu tải hàng nghìn bé mỗi ngày mà không chạm trần?
   - *Settled by:* Tài liệu sơ cấp `developers.cloudflare.com` (Workers Pricing & D1 Pricing 2026) + thiết kế batch sync + chỉ mục D1.
5. **EQ-5 `[RESEARCH/JUDGMENT]`**: Những mẫu UI/UX và kiến trúc component thực tế từ **Mobbin MCP** (Duolingo ABC, Duolingo Learning the letters, Brilliant, Finch, Mindvalley) kết hợp cùng `shadcn/ui` và tiêu chuẩn **Awwwards / Webby / FWA** giải quyết ra sao bài toán: trẻ chưa biết đọc tự điều hướng được, font chữ nét đơn `a/g`, mục tiêu chạm ≥ 56px trên màn 375px và thẩm mỹ không "rác AI"?
   - *Settled by:* Kết quả trực tiếp từ Mobbin MCP + `/so-chon-skill` + kiểm thử trực quan đa viewport bằng Playwright/Chromium.
6. **EQ-6 `[JUDGMENT]` (Góc nhìn đối lập — Fairness Gate Step 6)**: Những rủi ro nào xảy ra khi trẻ 3–6 tuổi học trên màn hình (thụ động, quá kích thích kiểu "slot machine", lệch giọng vùng miền Bắc/Nam, mỏi mắt, trẻ tự ấn vào cài đặt), và thiết kế phải chủ động phòng chống chúng ra sao?
   - *Settled by:* Nguyên lý Montessori / AAP screen-time guidelines: không quảng cáo, không hiệu ứng chớp nháy gắt, nền giấy nắng ấm dịu mắt, giới hạn thời lượng mềm (10–20 phút/ngày) và Cổng Phụ Huynh bảo vệ cài đặt.

## ★ Supporting Questions

- **SQ-1 `[FACT]`**: Họ chữ Google Fonts nào hỗ trợ đầy đủ dấu thanh Tiếng Việt chồng tầng **và** có cả chữ `a` lẫn chữ `g` một tầng (single-story)? → Đã xác nhận: **`Playpen Sans`** và **`Andika`**.
- **SQ-2 `[JUDGMENT]`**: Làm sao đồng bộ tiến độ giữa nhiều thiết bị gia đình mà không thu thập email, số điện thoại hay dữ liệu cá nhân trẻ em (an toàn quyền riêng tư)? → Mã gia đình ẩn danh (`GA-4829`).
- **SQ-3 `[JUDGMENT]`**: Mỗi màn hình và tính năng UI rơi vào **ô nào** trong `/so-chon-skill` và cần kiểm định gì bằng trình duyệt thật?

## ○ Peripheral (Bỏ khỏi MVP để giữ độ tập trung 200 điểm)

- Nhận diện giọng nói trẻ em theo thời gian thực (ASR chấm điểm phát âm cho trẻ 3–5 tuổi có tỷ lệ sai cao với giọng ngọng mầm non và tốn GPU/API trả phí).
- Bảng xếp hạng cạnh tranh giữa các trẻ (phản giáo dục mầm non Montessori, gây áp lực không cần thiết).

## ⬜ OPEN — Cần Primary Research trong tương lai (Ghi nhận vào Blind Spots & Eval DB)

- **OQ-1 `[PRIMARY]`**: Thử nghiệm thực tế (usability testing) với 5–10 trẻ 3–6 tuổi thật ở cả hai miền Bắc và Nam để đo độ nhạy đường tô chữ và độ rõ của giọng `HoaiMyNeural` cho từng âm vị khó (`tr/ch`, `s/x`, `r/d/gi`).
- **OQ-2 `[PRIMARY]`**: Phụ huynh Việt Nam ưu tiên chế độ giọng đọc Bắc chuẩn SGK hay tùy chọn chuyển đổi Bắc/Nam? (MVP chọn giọng chuẩn SGK làm mặc định và mở rộng kiến trúc `voicePack` để thêm gói giọng Nam ở bản kế tiếp).

---

## Bias Red-Team Audit (Step 6 — Fairness Gate)

- **Egocentrism check:** Đã loại bỏ cám dỗ nhồi WebGL 3D phô trương vào màn hình của trẻ 3 tuổi chỉ để "trông giống Awwwards" — thay vào đó đạt chuẩn Awwwards/Webby/FWA bằng **nghệ thuật chế tác (craft)**: typography nét đơn chuẩn mực, tranh gouache gốc đồng nhất, vật lý xúc giác Montessori, đường cong cao độ 6 thanh điệu tương tác, và khoảng trắng tinh tế.
- **Sociocentrism check:** Không bê nguyên mẫu phonics Tiếng Anh (vốn dựa vào bảng từ bất quy tắc sight-words) sang Tiếng Việt; tận dụng ưu thế **tính minh bạch ngữ âm tuyệt đối** của Tiếng Việt qua Bàn Ghép Vần trực quan và quy tắc chính tả sống động.
- **Sequence:** `EQ-2` + `EQ-1` → `EQ-3` + `EQ-4` → `EQ-5` + `EQ-6` → Kiến trúc & Triển khai → Kiểm thử tự động & Sửa lặp.
