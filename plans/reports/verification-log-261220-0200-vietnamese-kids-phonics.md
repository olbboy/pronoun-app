# Verification Log — Deep Research: Ứng dụng Học Đánh Vần Tiếng Việt 3–6 Tuổi

- **Liên kết Findings Packet:** `plans/reports/findings-packet-261220-0200-vietnamese-kids-phonics.md`
- **Ngày kiểm chứng:** 20/12/2026 (UTC+7)
- **Phương pháp:** 5 vòng kiểm (`Coverage` → `Usability` → `Independence` → `Truth` → `Gap`) theo quy trình `deep-research`.

---

## Nhật ký Kiểm chứng từng Claim

### Claim C1 — Cấu trúc 29 chữ cái, 11 phụ âm ghép, 6 thanh điệu chuẩn GDPT 2018
- **Verdict:** Đúng · Mức tin cậy: Cao → **`[CONFIRMED]`**
- **Independence:** 3 origin sơ cấp độc lập (`github.com/trungdo9/...`, `thedeweyschools.edu.vn`, `onthi.app` / `contuhoc.com`), tất cả đều `non-AI`.
- **Diễn giải thay thế:** Một số tài liệu cũ thời trước 2018 không tách `qu` vào nhóm 11 phụ âm ghép hoặc đọc tên chữ `bê/xê`; đã thống nhất bám sát chuẩn SGK *Kết nối tri thức với cuộc sống* (GDPT 2018).

### Claim C2 — Trình tự dạy theo nhóm ghép tiếng ngay & đọc theo âm vị
- **Verdict:** Đúng · Mức tin cậy: Cao → **`[CONFIRMED]`**
- **Independence:** 2+ nguồn giáo dục độc lập (`thedeweyschools.edu.vn`, `irukaedu.vn`, `monkey.edu.vn`).

### Claim C3 — 4 quy tắc chính tả bắt buộc (`c/k/q`, `g/gh`, `ng/ngh`, `gi+i/iê`, `qu`) & vần khép
- **Verdict:** Đúng · Mức tin cậy: Cao → **`[CONFIRMED]`**
- **Independence:** Đối chiếu quy tắc ngôn ngữ học Tiếng Việt chuẩn từ `onthi.app` và bộ kiểm thử tự động `test_spell_vi.py` trong repo MIT `trungdo9/bang-chuan-danh-van-tieng-viet-1-sgk`.

### Claim C4 — Touch target 60–88px và font single-story cho trẻ 3–6 tuổi
- **Verdict:** Đúng · Mức tin cậy: Vừa–Cao → **`[HIGH CONFIDENCE]`**
- **Independence:** 2 nguồn UX chuyên ngành (`frutoconsultancy.com`, `uxmatters.com`, `smart-interface-design-patterns.com`).
- **Ghi chú:** Các nguồn nêu khoảng 60–88px trên tablet và tối thiểu 48–56px trên điện thoại nhỏ 375px để không làm vỡ lưới; Vần Vui áp dụng **≥ 56px** tối thiểu trên mobile 375px và **≥ 68–80px** cho nút chính & ô ghép vần.

### Claim C5 — `Andika` và `Playpen Sans` có single-story `a` & `g` + dấu Tiếng Việt tốt
- **Verdict:** Đúng · Mức tin cậy: Vừa–Cao → **`[HIGH CONFIDENCE]`**
- **Independence:** Tài liệu TypeTogether Primarium (Playpen Sans / Playwrite VN) và SIL International (Andika). Cần kiểm chứng trực quan lần cuối khi render dấu chồng tầng (`ế, ộ, ử, ặ`) trên Chromium trong Phase 7 QA!

### Claim C6, C7, C8 — Hạn mức Cloudflare Workers Static Assets, Workers Free, D1 Free (2026)
- **Verdict:** Đúng · Mức tin cậy: Cao → **`[CONFIRMED]`**
- **Independence:** Đọc trực tiếp trang gốc `developers.cloudflare.com/d1/platform/pricing/` và `developers.cloudflare.com/workers/platform/pricing/` bằng `jina-read` + đối chiếu `serper` index `site:developers.cloudflare.com` (cập nhật tháng 11–12/2026).
- **Lưu ý quan trọng:** Tài liệu sơ cấp Cloudflare xác nhận (1) Static Assets miễn phí không giới hạn, (2) Workers Free 100k req/ngày & 10ms CPU, (3) D1 Free 5M rows read/ngày & 100k rows written/ngày (tính theo số dòng *quét*, không phải số dòng trả về) và chặn cứng từ 01/09/2026.

### Claim C9 — R2 yêu cầu thẻ tín dụng xác minh
- **Verdict:** Phức tạp hơn claim (chính sách bật R2 dashboard có thể đổi theo tài khoản, nhưng đa số tài khoản Free mới cần payment method on file) → **`[ASSESSED]`**
- **Quyết định an toàn:** Không bắt buộc R2 ở MVP; dùng Workers Static Assets cho MP3 + PNG (<5 MB tổng) để đảm bảo **100% miễn phí không cần thẻ tín dụng**.

---

## Các Claim Bị Loại (`Sai`)
- Không có claim `Sai` đưa vào packet. (Đã chủ động loại bỏ nhầm lẫn phổ biến trên mạng cho rằng *Babilala* dạy đánh vần Tiếng Việt — xác minh từ `babilala.vn` đây là app Tiếng Anh).

## Danh sách Điểm Mù & Câu Mở (Tổng hợp lại)
1. `[BLIND SPOT — PRIMARY]` Đo trải nghiệm âm thanh & nét tô trên trẻ 3–6 tuổi thật ngoài đời.
2. `[BLIND SPOT — PRIMARY]` Sở thích giọng Bắc vs giọng Nam của phụ huynh theo vùng miền.
3. `[BLIND SPOT — MOBBIN]` Chưa có bộ màn hình trực tiếp của Pok Pok / Khan Academy Kids trên Mobbin MCP; đã thay bằng phân tích trực tiếp Duolingo ABC + Duolingo Learning the letters + Finch + Mindvalley.
