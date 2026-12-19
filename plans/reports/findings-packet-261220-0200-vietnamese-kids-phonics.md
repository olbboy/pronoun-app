# Findings Packet — Hệ thống & Ứng dụng Hỗ trợ Trẻ 3–6 Tuổi Học Đánh Vần Tiếng Việt

- **Objective:** Nghiên cứu toàn diện các ứng dụng thương mại, dự án mã nguồn mở GitHub, quy chuẩn sư phạm đánh vần Tiếng Việt (3–6 tuổi), mẫu UX trẻ em và hạn mức gói miễn phí Cloudflare 2026 để thiết kế và xây dựng ứng dụng **Vần Vui**.
- **Thị trường & Ngôn ngữ:** Việt Nam (ưu tiên nguồn Tiếng Việt) + Quốc tế (phương pháp early literacy & Cloudflare primary docs).
- **Thời điểm:** 20/12/2026 (UTC+7).
- **Công cụ đã dùng:** `deep-research/scripts/collect.py` (`serper`, `brave`, `jina-read`), `gh search repos` + `gh api`, `search_web`, `claude.ai Mobbin MCP`. Tổng `cost_usd` từ `monid run`: `$0.00`.

---

## 1. Bảng KIQ (Key Intelligence Questions)

| KIQ | Câu hỏi | Priority | Question Type | Trạng thái |
|---|---|---|---|---|
| KIQ-1 | Các ứng dụng thương mại & mã nguồn mở GitHub nào giải quyết bài toán đánh vần Tiếng Việt / phonics trẻ 3–6 tuổi? | `essential` | `research` | Đã trả lời |
| KIQ-2 | Chuẩn đánh vần Tiếng Việt 1 (GDPT 2018) gồm những thành phần, trình tự dạy và quy tắc chính tả bắt buộc nào? | `essential` | `fact` | Đã trả lời |
| KIQ-3 | Kỹ thuật TTS / audio nào đọc đúng âm vị rời Tiếng Việt trên mọi thiết bị với chi phí 0 đồng? | `essential` | `research` | Đã trả lời |
| KIQ-4 | Hạn mức thực tế gói Free Cloudflare 2026 cho Workers, Static Assets, D1, R2, KV và Workers AI là bao nhiêu? | `essential` | `fact` | Đã trả lời |
| KIQ-5 | Các mẫu UX/UI trẻ em 3–6 tuổi (Mobbin + nghiên cứu literacy font/touch target) quy định chuẩn mực gì? | `essential` | `research` | Đã trả lời |
| KIQ-6 | Phản hồi trực tiếp từ trẻ 3–6 tuổi thật về tốc độ giọng đọc & độ khó đường tô chữ ra sao? | `supporting` | `primary` | `[BLIND SPOT]` (chờ kiểm thử người thật) |

---

## 2. Bảng Tổng Hợp So Sánh Hệ Thống Thương Mại & Mã Nguồn Mở

### A. Ứng dụng thương mại & quốc tế tiêu biểu

| Hệ thống | Phạm vi & Độ tuổi | Cơ chế cốt lõi đáng học hỏi | Hạn chế cần khắc phục ở Vần Vui |
|---|---|---|---|
| **VMonkey** (`monkey.edu.vn`) | Chuyên sâu Tiếng Việt 2–10 tuổi | Bám sát SGK GDPT mới; kết hợp học vần + truyện tranh tương tác chạm phát âm + sách nói + minigame ôn tập | Trả phí thuê bao; nặng tài nguyên app native; ít không gian tự do ghép vần thử nghiệm |
| **KidsUP Tiếng Việt** (`kidsup.net`) | 2–7 tuổi | Phương pháp Montessori kích hoạt trực quan; cá nhân hóa theo độ tuổi; lộ trình học chữ–vần–viết | Đóng nguồn; trả phí |
| **ICANKid** (`icankid.vn`) | 2–6 tuổi | 30+ hoạt động đồ chữ; lồng ghép 59+ đồng dao, ca dao, thơ đánh vần | Tập trung gói nội dung rộng, không chuyên sâu công cụ phân tách âm–vần–thanh tương tác |
| **Vkids Alphabet** (`apps.apple.com`) | 3–6 tuổi | Nhân vật sống động gắn chữ cái và từ vựng | Chủ yếu dừng ở nhận diện chữ cái đơn, thiếu đánh vần vần ghép & quy tắc chính tả |
| **Duolingo ABC** (Mobbin MCP) | Trẻ tập đọc (EN) | Onboarding 3 bước (Vai trò → Tên/Tuổi → Chọn nhân vật động vật); bài học 1 câu/màn; font nét đơn; dải phản hồi đáy không popup | Không hỗ trợ Tiếng Việt |
| **Pok Pok** | 2–7 tuổi | Triết lý Montessori tĩnh lặng, không điểm phạt, không quảng cáo, màu ấm dịu mắt, khám phá mở | Không phải app dạy đánh vần Tiếng Việt |
| **Feed the Monster** (Open-source, Curious Learning) | Early literacy toàn cầu | Vòng lặp nuôi dưỡng nhân vật tạo động lực nội tại; phân tách lớp ngôn ngữ hóa (50+ ngôn ngữ); hoàn toàn miễn phí không quảng cáo; có cấp độ "chỉ nghe âm" | Kiến trúc Unity/game engine nặng; không có bộ quy tắc đánh vần thanh điệu Tiếng Việt |
| **GCompris** (Open-source, KDE) | 2–10 tuổi | Thanh điều khiển đáy đồng nhất tạo trí nhớ cơ bắp cho trẻ; gắn sao độ khó; offline-first bảo mật tuyệt đối | Giao diện kiểu desktop cũ, chưa đạt chuẩn thẩm mỹ web hiện đại |

### B. Kho Mã Nguồn Mở GitHub Tiếng Việt đã kiểm tra trực tiếp

| Repo GitHub | License | Điểm tinh hoa rút ra |
|---|---|---|
| `trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk` | MIT | Quy chuẩn đầy đủ SGK *Tiếng Việt 1 — Kết nối tri thức*: 29 chữ cái đọc theo âm vị (`bờ, cờ, ca, á, ớ`), 11 phụ âm ghép, 8 âm cuối, 115+ vần, 4 nhóm ngoại lệ chính tả (`giếng/gì/gìn`, `quạt/quyển`, `c/k/q`, `g/gh`, `ng/ngh`), quy tắc thanh sắc cho vần khép (`-c, -ch, -p, -t`) và định dạng chuỗi TTS tách dấu `.` không nuốt âm cuối. |
| `ptlam2001/viet-doc` | Home Education (Non-Commercial) | Ý tưởng bảng khối chữ ghép vần 4 bước (*Phụ âm ghép → Vần → Ráp âm → Đọc trơn*), nhận thức sớm về việc chọn font chữ thân thiện trẻ nhỏ; thiếu âm thanh tích hợp (phụ huynh phải tự đọc). |
| `kieuvannguyen689-ui/be-hoc-danh-van-tieng-Viet` | Public repo | Mã hóa màu Montessori (nguyên âm tông đỏ/hồng, phụ âm tông xanh dương) và nhóm từ vựng gần gũi gia đình/động vật; cấu trúc dữ liệu phẳng, chưa có bộ phân tích âm tiết tổng quát hay backend đồng bộ. |

---

## 3. Bảng Claims Đã Kiểm Chứng

| # | Claim | Tag | Số liệu / Sự kiện gốc | URL | Primary Origin | Source Type |
|---|---|---|---|---|---|---|
| C1 | Hệ thống chữ cái Tiếng Việt chuẩn GDPT 2018 gồm 29 chữ cái (12 nguyên âm đơn, 17 phụ âm đơn), 11 phụ âm ghép và 6 thanh điệu. | `[CONFIRMED]` | 29 chữ cái · 11 phụ âm ghép · 6 thanh điệu | https://github.com/trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk | `github.com` + `thedeweyschools.edu.vn` + `onthi.app` | `non-AI` |
| C2 | Thứ tự dạy SGK mới (*Kết nối tri thức / Chân trời sáng tạo*) dạy theo nhóm nét đơn giản giúp ghép tiếng ngay (`a, b, c` + dấu thanh) và dạy **âm vị** (`bờ, cờ`) thay vì tên chữ (`bê, xê`). | `[CONFIRMED]` | Nhóm mở đầu `a, b, c` → `ba, bà, cá`; âm vị `bờ, mờ, nờ` | https://thedeweyschools.edu.vn | `thedeweyschools.edu.vn` + `irukaedu.vn` | `non-AI` |
| C3 | Quy tắc chính tả `k, gh, ngh` bắt buộc đi trước `e, ê, i`; `q` luôn đi cùng `u`; `gi + i/iê` lược một `i` (`giếng, gì, gìn`). | `[CONFIRMED]` | 4 nhóm quy tắc chính tả bắt buộc | https://github.com/trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk/blob/main/references/bang-am-van-chuan.md | `github.com` + `onthi.app` | `non-AI` |
| C4 | Trẻ 3–6 tuổi cần mục tiêu chạm tối thiểu **60–88px** (cao hơn chuẩn 44px người lớn) và font chữ **single-story `a` và `g`** khớp nét chữ tập viết. | `[HIGH CONFIDENCE]` | 60–88px touch target; single-story `a` & `g` | https://frutoconsultancy.com | `frutoconsultancy.com` + `uxmatters.com` | `non-AI` |
| C5 | Google Fonts **`Andika`** và **`Playpen Sans`** đều có cả `a` và `g` một tầng và hỗ trợ đầy đủ dấu Tiếng Việt chồng tầng; ngược lại `Nunito` dùng `a`/`g` hai tầng, `Quicksand` dùng `g` hai tầng. | `[HIGH CONFIDENCE]` | `Andika`: single-story `a` & `g`; `Playpen Sans`: single-story `a` & `g` | https://fonts.google.com | `fonts.google.com` + TypeTogether Primarium | `non-AI` |
| C6 | Cloudflare **Workers Static Assets** phục vụ tệp tĩnh **miễn phí và không giới hạn lượt request** trên cả gói Free và Paid (tối đa 20.000 tệp/phiên bản, 25 MiB/tệp trên Free). | `[CONFIRMED]` | Free & unlimited static asset requests; 20,000 files; 25 MiB/file | https://developers.cloudflare.com/workers/platform/pricing/ | `cloudflare.com` | `non-AI` |
| C7 | Cloudflare **Workers Free** giới hạn **100.000 request động/ngày** và **10 ms CPU time/invocation** (reset 00:00 UTC). | `[CONFIRMED]` | 100,000 req/day · 10 ms CPU | https://developers.cloudflare.com/workers/platform/pricing/ | `cloudflare.com` | `non-AI` |
| C8 | Cloudflare **D1 Free** gồm **5.000.000 rows read (scanned)/ngày**, **100.000 rows written/ngày**, **5 GB tổng dung lượng** (500 MB/DB, tối đa 10 DB) và áp dụng chặn cứng giới hạn ngày từ 01/09/2026. | `[CONFIRMED]` | 5M rows read/day · 100k rows written/day · 5 GB total · enforced Sep 1, 2026 | https://developers.cloudflare.com/d1/platform/pricing/ | `cloudflare.com` | `non-AI` |
| C9 | Cloudflare **R2** miễn phí 10 GB/tháng, 0 phí egress nhưng thường yêu cầu thẻ tín dụng xác minh để kích hoạt. | `[ASSESSED]` | 10 GB/mo free, $0 egress, card on file required | https://developers.cloudflare.com/r2/pricing/ | `cloudflare.com` + secondary reviews | `non-AI` |

---

## 4. Điểm Mù & Câu Mở (`[BLIND SPOT]`)

1. **`[BLIND SPOT — PRIMARY]` Độ chính xác cảm nhận giọng đọc của trẻ 3–6 tuổi thật:** Chưa có dữ liệu đo trực tiếp trên nhóm trẻ mầm non thực tế về độ dễ nghe giữa `edge-tts vi-VN-HoaiMyNeural` so với giọng giáo viên mầm non thu âm phòng thu; cần vòng kiểm thử thực địa với 5–10 bé sau khi phát hành bản beta.
2. **`[BLIND SPOT — PRIMARY]` Nhu cầu chuyển đổi giọng Bắc / Trung / Nam của phụ huynh:** Các nguồn bàn giấy cho thấy chuẩn SGK dùng âm vị chuẩn phổ thông (tiệm cận phương ngữ Bắc), nhưng phụ huynh miền Nam thường mong muốn tùy chọn giọng Nam cho từ vựng đời thường; kiến trúc đã tách sẵn `AudioVoicePack` để bổ sung mà không sửa logic.
3. **`[BLIND SPOT — MOBBIN COVERAGE]`** Truy vấn Mobbin MCP không trả về Khan Academy Kids, Lingokids hay Pok Pok; cấu trúc màn hình được tổng hợp từ dữ liệu thực của **Duolingo ABC**, **Duolingo (Learning the letters & Home)**, **Brilliant**, **Finch** và **Mindvalley** kết hợp tài liệu UX học thuật về Pok Pok & Montessori.
