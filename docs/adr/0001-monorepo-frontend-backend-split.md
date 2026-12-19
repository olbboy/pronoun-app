# ADR 0001: Tách biệt Frontend và Backend trong pnpm Monorepo với Shared Deep Modules

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-20

## Bối cảnh

Ứng dụng Vần Vui cần phân tách rõ ràng giữa Frontend (giao diện tương tác tốc độ cao, ngoại tuyến, âm thanh tức thì cho trẻ 3–6 tuổi) và Backend (API lưu trữ, đồng bộ đa thiết bị, thống kê phụ huynh, danh sách từ gia đình), đồng thời phải dùng chung logic đánh vần tiếng Việt và schema dữ liệu mà không bị lệch quy tắc giữa client và server.

## Quyết định

Sử dụng **pnpm workspace monorepo** gồm 4 package tách biệt rõ biên:
1. `packages/phonics-engine` — Deep module thuần TypeScript không phụ thuộc runtime, đóng gói toàn bộ quy tắc đánh vần SGK GDPT 2018, kiểm tra chính tả, lộ trình 5 chặng và thuật toán SRS.
2. `packages/shared-contracts` — Schema Zod và DTO chuẩn hóa hợp đồng REST API `/api/v1/*`.
3. `apps/api` — Backend độc lập chạy trên Cloudflare Workers (Hono + D1 SQLite) với seam `StorageRepositoryPort` (`D1Repository` cho production và `MemoryRepository` cho test).
4. `apps/web` — Frontend độc lập React 19 + Vite + Tailwind v4 + `shadcn/ui` + GSAP, build thành static bundle + PWA.

## Các phương án đã cân nhắc

- **Next.js full-stack đơn khối trên Cloudflare OpenNext**: Ràng buộc chặt FE/BE, tăng độ phức tạp adapter Cloudflare Workers Free (giới hạn 10ms CPU & kích thước bundle), kém linh hoạt khi tách deploy hoặc mở rộng sang ứng dụng mobile (React Native/Expo) trong tương lai.
- **Hai repository tách rời hoàn toàn**: Dễ lệch quy tắc đánh vần tiếng Việt và schema API giữa FE và BE, tốn công đồng bộ phiên bản package nội bộ.

## Hệ quả

- Frontend và Backend có `wrangler.jsonc`, vòng đời build và deploy hoàn toàn độc lập; có thể mở rộng thêm app mobile (Expo) hoặc admin portal tái sử dụng trực tiếp `@vanvui/phonics-engine` và `@vanvui/shared-contracts`.
- Logic đánh vần chạy được ở cả client (0ms độ trễ khi trẻ chạm, hoạt động offline) lẫn server (xác thực từ gia đình mới do phụ huynh thêm vào).
