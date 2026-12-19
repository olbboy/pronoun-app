# ADR 0002: Kiến trúc 100% Miễn phí trên Cloudflare (Không yêu cầu thẻ tín dụng)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-20

## Bối cảnh

Hệ thống phải vận hành hoàn toàn miễn phí trên Cloudflare nhưng vẫn đủ vững chắc để mở rộng lâu dài. Kiểm chứng trực tiếp từ tài liệu `developers.cloudflare.com` (2026) cho thấy các ràng buộc thực tế của gói Free:
- **Workers Static Assets**: Yêu cầu tệp tĩnh **miễn phí không giới hạn**, tối đa 20.000 tệp/phiên bản, 25 MiB/tệp, không cần thẻ tín dụng.
- **Workers (Dynamic API)**: 100.000 request/ngày, tối đa 10ms CPU/lần gọi, 128 MB RAM.
- **D1 SQLite**: 5.000.000 rows read (tính theo số dòng quét)/ngày, 100.000 rows written/ngày, 5 GB tổng dung lượng (tối đa 500 MB/DB, 10 DB). Từ 01/09/2026, D1 chặn cứng khi vượt hạn mức ngày trên gói Free.
- **Cloudflare R2**: Miễn phí 10 GB nhưng yêu cầu nhập thẻ tín dụng để kích hoạt.

## Quyết định

1. Deploy `apps/web` lên **Cloudflare Workers Static Assets** (được Cloudflare khuyến nghị thay cho Pages cho dự án mới) để phân phối SPA, PWA, ảnh minh họa gouache và bộ file âm thanh phonics MP3 (~2–4 MB) miễn phí không giới hạn băng thông và số lượt tải.
2. Deploy `apps/api` lên **Cloudflare Workers** + **Cloudflare D1** với các biện pháp bảo vệ hạn mức miễn phí ngay từ thiết kế:
   - Mọi bảng D1 đều có **chỉ mục (index)** cho mọi khóa truy vấn (`sync_code`, `household_id`, `(profile_id, next_review_at)`, `(profile_id, completed_at DESC)`) để tránh full-table scan.
   - Tiến độ học và bài tập được lưu **offline-first** trên thiết bị và đồng bộ gộp theo lô (**idempotent batch sync**) qua `POST /api/v1/profiles/:id/sync` khi kết thúc bài học, giảm >95% số request tới Worker và D1.
   - Không phụ thuộc R2 ở giai đoạn MVP để đảm bảo **0 đồng và 0 thẻ tín dụng**, nhưng giữ rõ seam `AudioAssetResolver` để dễ dàng chuyển media sang R2 khi kho truyện nói vượt 20.000 tệp hoặc >25 MiB/tệp.

## Các phương án đã cân nhắc

- **Cloudflare Pages + Pages Functions + R2**: Bị giới hạn 500 bản build/tháng trên Pages và buộc nhập thẻ tín dụng cho R2.
- **Workers AI để tổng hợp giọng nói động cho mỗi lần bé bấm**: Tốn quota 10.000 Neurons/ngày và gây độ trễ mạng 400–1200ms làm hỏng phản xạ tức thì của trẻ 3–6 tuổi.

## Hệ quả

- Toàn bộ trải nghiệm học, nghe âm vị và ghép vần có độ trễ gần 0ms, hoạt động kể cả khi mất mạng Wi-Fi, và chịu tải hàng nghìn trẻ em hoạt động hàng ngày vẫn nằm gọn trong hạn mức miễn phí Cloudflare.
- Khi tăng trưởng vượt 100.000 API request/ngày, chỉ cần bật gói Workers Paid ($5/tháng) mà không cần thay đổi một dòng kiến trúc nào.
