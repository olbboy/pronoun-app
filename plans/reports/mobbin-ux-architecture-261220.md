# Mobbin MCP UI/UX Architecture Reference — Vần Vui

- **Nguồn dữ liệu:** Truy vấn trực tiếp `claude.ai Mobbin` MCP (`search_flows`, `search_screens`) ngày 20/12/2026.
- **Mục tiêu:** Chuyển hóa các cấu trúc luồng, kiến trúc component và bố cục di động đã kiểm chứng từ các ứng dụng giáo dục/ngôn ngữ hàng đầu sang thiết kế gốc mang bản sắc **Montessori Craft Tiếng Việt** trên nền `shadcn/ui`.

---

## 1. Các Flow & Màn hình Thực tế đã quan sát từ Mobbin MCP

| Ứng dụng (Mobbin iOS) | Flow / Screen tham chiếu | Cấu trúc & Mẫu UX rút ra | Ứng dụng vào Vần Vui |
|---|---|---|---|
| **Duolingo ABC** | [Onboarding (16 screens)](https://mobbin.com/flows/63b774b7-a199-4a57-8bee-54ec27c551a4?tab=screens) & [Character Picker](https://mobbin.com/screens/4a88934d-29e7-4bcb-aabd-44fa53ec9c00) | 1. Chọn vai trò trước (`My kids` / `My students`) → 2. Nhập tên & tuổi để cá nhân hóa lộ trình → 3. Lưới 3 cột chọn nhân vật động vật trong vòng tròn nền màu → 4. Màn hình chính dạng bản đồ minh họa gọn gàng. | **Onboarding `/bat-dau`**: Vai trò (`Ba Mẹ / Giáo viên`) → Tên bé & nút chọn tuổi lớn (`3, 4, 5, 6 tuổi`) → Lưới 3 cột chọn bạn đồng hành (`Gà Nắng, Thỏ Bông, Mèo Mướp, Cún Con, Cáo Nhỏ, Gấu Trúc`) → Vào thẳng Ngôi Làng Đánh Vần. |
| **Duolingo** | [Learning the letters (15 screens)](https://mobbin.com/flows/ecf771ac-5086-47d5-a3b8-55d2378e1e72?tab=screens) | - Lưới chữ cái phân nhóm kèm thanh tiến độ nhỏ dưới mỗi thẻ + 1 CTA chính.<br>- Bài học 1 câu/màn: nút `X` thoát, thanh tiến độ trên cùng, thẻ âm thanh lớn có loa, 3 lựa chọn rõ ràng.<br>- Màn tô chữ (`Trace the letter`) có lưới chữ thập căn nét.<br>- Màn ghép thành phần (`Build the character`) có các ô slot.<br>- **Dải phản hồi trượt lên ở đáy màn** (không bật modal popup làm đứt mạch!). | **Kho Chữ `/kho-chu`** (lưới chữ & vần kèm thanh mức làm chủ) + **Bài Học Nhỏ `/bai-hoc/:id`** (khung 1 câu/màn, 5 dạng bài đa giác quan, dải phản hồi trượt đáy màu xanh lá tre / vàng dịu kèm nút `"TIẾP TỤC"`). |
| **Duolingo** | [Home / Path (9 screens)](https://mobbin.com/flows/08dc9b37-c078-458f-98ae-9c71fe8fd85f?tab=screens) | Thanh trạng thái gọn; biểu ngữ đơn vị cố định đổi màu theo chặng + nút sổ tay; đường học uốn lượn với nút tròn nổi 3D (`START` + vòng tiến độ ở bài hiện tại, nhân vật đứng cạnh đường); thanh tab đáy bằng biểu tượng. | **Lộ Trình `/hoc`**: 5 Chặng học chuẩn SGK *Kết nối tri thức* với biểu ngữ cố định đổi sắc thái Montessori theo chặng, nút Sổ Tay Phụ Huynh, đường bước tròn xúc giác ≥ 72px, linh vật Bé Gà Nắng đồng hành, và thanh điều hướng 4 tab lớn biểu tượng rõ nghĩa ở đáy trên mobile. |
| **Brilliant** | [Onboarding Voice Step](https://mobbin.com/flows/7ffbd4f0-78d1-49be-bf0d-9c90cac00e8c?tab=screens) | Thanh tiến độ nhiều đoạn; điều khiển bật/tắt giọng đọc & chọn sắc thái giọng ngay trong trải nghiệm. | Nút âm thanh toàn cục luôn dễ thấy + thanh chỉnh tốc độ giọng đọc (`Chậm cho bé 3–4 tuổi` ↔ `Tự nhiên`) trong Góc Ba Mẹ. |
| **Mindvalley + Finch** | [Mindvalley Progress](https://mobbin.com/screens/15b37d80-6b50-4618-82c6-06db8da02423) & [Finch Latest Progress](https://mobbin.com/screens/b717349d-ebbb-4ea4-92b1-67eee8675560) | Mindvalley: thẻ chuỗi ngày 7 ngày trực quan + lưới 4 thẻ chỉ số KPI. Finch: danh sách `"Latest Progress"` giàu ngữ cảnh kể câu chuyện bé vừa khám phá gì. | **Góc Ba Mẹ `/phu-huynh`** (sau Cổng Phụ Huynh): Lưới 4 KPI (`Tổng sao`, `Từ đã đánh vần`, `Âm/vần làm chủ`, `Chuỗi ngày`), lịch 7 ngày có cả số lẫn dấu tích (không chỉ dựa vào màu), bản đồ nhiệt mức làm chủ 29 chữ cái + 11 phụ âm ghép, và nhật ký học gần đây ấm áp. |

---

## 2. Kiến trúc Component (Component Architecture) rút từ Mobbin & shadcn/ui

```text
AppShell (Desktop Left Rail + Mobile 4-Tab Bottom Bar + Top Status Strip)
├── Child Surfaces (Audio-First, ≥ 56–72px touch targets, Montessori colors)
│   ├── MascotGuide (Bé Gà Nắng + spoken speech bubble + audio replay)
│   ├── WindingStagePath (Sticky StageBanner + GuidebookSheet + TactileNodeButton)
│   ├── LessonShell (Top X + SegmentedProgress + AudioTrigger + ExerciseViewport + SlideUpFeedbackBar)
│   │   ├── ListenPickExercise
│   │   ├── BlendBuildExercise (Wooden BlendingRail + PhonemeTile bank)
│   │   ├── ToneMatchExercise (Interactive ToneContourChip)
│   │   ├── LetterTracingCanvas (Pointer-capture guide grid + single-story path)
│   │   └── WordStoryReveal (Bespoke gouache illustration + karaoke syllable highlight)
│   ├── BlendingWorkbench (Free-play Onset/Rime/Tone Montessori tray + Orthography Magic Helper)
│   ├── TonePitchHill (Interactive 6-tone SVG pitch curve + marimba harmonic audio)
│   └── LetterRimeGarden (Grouped tabs + micro mastery bar + Detail/Trace Sheet)
└── Parent Surfaces (Protected by ParentGateDialog, shadcn/ui + beautiful-shadows)
    ├── ParentKpiGrid (4 tabular-nums cards + 7-day accessible streak)
    ├── MasteryHeatmap (29 letters + 11 digraphs + 6 tones)
    ├── RecentActivityFeed (Chronological session story cards)
    ├── CustomFamilyWordForm (Live SGK phonetic preview -> Cloudflare D1)
    └── FamilySyncAndLimitsCard (Sync Code copy/restore + 10/15/20/30m screen-time cap)
```

---

## Bổ sung 22/12/2026 — Tham khảo Mobbin cho bản iPhone và iPad

Ba lượt tra luồng (nền tảng iOS, mỗi lượt lấy 3 luồng) phục vụ bản port iOS. Mobbin là thư viện ảnh chụp màn hình và luồng thao tác của các ứng dụng đã phát hành.

| Câu tra | Luồng Mobbin trả về | Điều đã áp dụng vào Vần Vui |
|---|---|---|
| "kids learning app parental gate" | Duolingo ABC: "Unlocking a level", "Accounts", "Locking a level" | Cổng Phụ Huynh hỏi bằng chữ số viết thành chữ và bàn phím số trên màn hình, thay phép tính cố định 7 + 5. Thành phần dùng chung `ParentGateChallenge.tsx`, luật ở `apps/web/src/lib/parent-gate.ts`. |
| "kids education app home screen choosing an activity" | Duolingo ABC: "Selecting a learning path"; Brilliant: "Home" | Màn Bản đồ học trên điện thoại chỉ giữ một lời mời chính ("Chơi bài tiếp theo") và con đường các bài; ba hàng nút lọc của người lớn gom sau một nút. |
| "language learning app lesson complete celebration" | Duolingo: "Completing a lesson"; Ultrahuman: "Marking as completed" | Giữ dải phản hồi trượt lên ở đáy màn với một nút "Tiếp tục"; thêm rung theo từng phản hồi và để ô đáp án đúng giữ sáng. |

Kiến trúc thành phần rút ra cho việc mở rộng:

- **Vỏ ứng dụng một chỗ** (`AppShell.tsx`): một danh sách điểm đến, ba cách trình bày theo cỡ màn (dock đáy, thanh bên khi iPhone nằm ngang, thanh bên rộng trên máy bàn). Thêm điểm đến mới là thêm một dòng vào danh sách.
- **Lớp nền tảng** (`apps/web/src/lib/platform/`): mọi khác biệt giữa trình duyệt, PWA và vỏ iOS nằm ở đây; trang không biết mình đang chạy ở đâu.
- **Bài học là chuỗi bước độc lập** (`LessonPage.tsx`): mỗi kiểu bước tự lo phần thân, dùng chung thanh tiến độ và dải phản hồi; phóng to cho máy tính bảng làm một lần ở khung ngoài.

Giới hạn: chỉ tra ba câu, mỗi câu ba luồng; chưa tra riêng mẫu iPad (Mobbin chủ yếu có ảnh iPhone). Phần bố cục iPad dựa vào Hướng dẫn giao diện của Apple, ghi ở `plans/research_notes/Port Vần Vui sang iOS/thiet-ke-ipad-iphone.md`.
