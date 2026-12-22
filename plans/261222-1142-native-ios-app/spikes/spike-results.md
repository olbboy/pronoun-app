# Kết quả thử nghiệm (22/12/2026)

Mỗi dòng là một giả định đã được chạy thật trên máy dựng (Xcode 27.3, Swift 6.4.4, Blender 5.2.0 LTS).

| Giả định | Cách thử | Kết quả đo được |
|---|---|---|
| Lõi đánh vần TypeScript chạy được trong Swift mà không viết lại | `bundle.mjs` đóng gói `packages/phonics-engine` thành một tệp, `spike.swift` nạp bằng JavaScriptCore trên macOS | Tệp 638.043 byte; nạp mất 62 ms; 56 hàm công khai; đọc ra 6 chặng, 125 bài SGK, 29 chữ cái, 153 vần, 34 truyện; `spellSyllable('nghiêng')` và `blendSyllable('c','e','ngang')` (tự sửa thành "ke") trả đúng; xuất toàn bộ danh mục thành JSON 315.150 ký tự trong 1 ms |
| Mô hình GLB chuyển được sang USDZ mà giữ vật liệu | `glb2usdz.py` chạy Blender không giao diện, rồi `usdchecker --arkit` | Thuyền buồm 1,77 MB thành 2,85 MB; trống 1,08 MB thành 1,37 MB; cả hai "Success!"; tệp trống giữ 6 ảnh kết cấu và 5 vật liệu `UsdPreviewSurface` |
| Blender 5.2 còn tham số `export_textures` | Chạy lần đầu | Không còn; phải dùng `export_textures_mode="NEW"` |
| Có sẵn công cụ đóng gói JavaScript | `pnpm exec esbuild` | Không gọi thẳng được; lấy esbuild 0.25.12 qua phụ thuộc của Vite |
| Có sẵn tệp phông chữ đầy đủ trên máy | `mdfind` | Không có; chỉ có các tệp woff2 đã chia nhỏ trong `@fontsource`; máy có fonttools 4.65.0 và brotli để ghép |

Chưa thử: chạy JavaScriptCore trên thiết bị thật (không có biên dịch tức thời nên có thể chậm hơn 62 ms); hoạt ảnh trong USDZ (các mô hình hiện không có hoạt ảnh).
