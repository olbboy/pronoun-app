import Charts
import SwiftUI
import VanVuiCore

struct OverviewSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let progress = model.progress
        let minutes = progress.minutesPlayed(on: .now, calendar: VietnamCalendar.calendar)
        let limit = progress.settings.dailyLimitMinutes
        let lessons = model.lessons
        let done = lessons.count { progress.completedLessons[$0.id] != nil }

        ParentCard(title: "Tổng quan") {
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .firstTextBaseline) {
                    Text("Hôm nay: \(minutes) / \(limit) phút")
                        .font(.display(17, .heavy, relativeTo: .headline))
                        .foregroundStyle(Palette.foreground)
                    Spacer()
                    if minutes >= limit {
                        Label("Đủ giờ", systemImage: "moon.zzz.fill")
                            .font(.display(13, .bold, relativeTo: .caption))
                            .foregroundStyle(Palette.coralInk)
                    }
                }
                ProgressTrack(value: Double(minutes) / Double(max(1, limit)), accent: minutes >= limit ? .coral : .ocean)
                    .accessibilityHidden(true)
                ParentNote(text: "Tính theo thời gian của các bài học đã hoàn thành.")
            }
            .accessibilityElement(children: .combine)

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 10)], spacing: 10) {
                stat("\(progress.streakDays(asOf: .now, calendar: VietnamCalendar.calendar))", "ngày liên tiếp", "flame.fill", .coral)
                stat("\(progress.totalStars)", "tổng sao", "star.fill", .honey)
                stat("\(done)/\(lessons.count)", "bài đã xong", "checkmark.seal.fill", .bamboo)
            }
        }
    }

    private func stat(_ value: String, _ label: String, _ symbol: String, _ accent: Accent) -> some View {
        VStack(spacing: 2) {
            Image(systemName: symbol).font(.system(size: 16, weight: .bold)).foregroundStyle(accent.fill)
            Text(value)
                .font(.display(22, .heavy, relativeTo: .title2))
                .foregroundStyle(accent.ink)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            Text(label)
                .font(.reading(13, relativeTo: .footnote))
                .foregroundStyle(Palette.mutedForeground)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(accent.soft))
        .accessibilityElement(children: .combine)
    }
}

/// Minutes of finished lessons on each of the last seven days.
struct WeekChartSection: View {
    @Environment(AppModel.self) private var model

    private struct Day: Identifiable {
        let id: Date
        let label: String
        let spoken: String
        let minutes: Int
    }

    private var days: [Day] {
        let calendar = VietnamCalendar.calendar
        let today = calendar.startOfDay(for: .now)
        return (0..<7).reversed().compactMap { back in
            guard let date = calendar.date(byAdding: .day, value: -back, to: today) else { return nil }
            let weekday = calendar.component(.weekday, from: date)
            let short = weekday == 1 ? "CN" : "T\(weekday)"
            return Day(
                id: date,
                label: back == 0 ? "Nay" : short,
                spoken: back == 0 ? "Hôm nay" : weekday == 1 ? "Chủ nhật" : "Thứ \(weekday)",
                minutes: model.progress.minutesPlayed(on: date, calendar: calendar)
            )
        }
    }

    var body: some View {
        let days = days
        let limit = model.progress.settings.dailyLimitMinutes
        ParentCard(title: "7 ngày gần đây", detail: "Số phút mỗi ngày · vạch đứt là giới hạn \(limit) phút") {
            Chart {
                ForEach(days) { day in
                    BarMark(x: .value("Ngày", day.label), y: .value("Phút", day.minutes), width: .ratio(0.6))
                        .foregroundStyle(Palette.ocean)
                        .cornerRadius(6)
                        .annotation(position: .top, spacing: 3) {
                            Text("\(day.minutes)")
                                .font(.display(13, .bold, relativeTo: .caption))
                                .foregroundStyle(Palette.oceanInk)
                        }
                        .accessibilityLabel(day.spoken)
                        .accessibilityValue("\(day.minutes) phút")
                }
                RuleMark(y: .value("Giới hạn", limit))
                    .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [6, 4]))
                    .foregroundStyle(Palette.coralInk)
                    .accessibilityLabel("Giới hạn mỗi ngày")
                    .accessibilityValue("\(limit) phút")
            }
            .chartYScale(domain: 0...(max(limit, days.map(\.minutes).max() ?? 0) + 4))
            .chartYAxis(.hidden)
            .chartXAxis {
                AxisMarks { _ in
                    AxisValueLabel()
                        .font(.reading(13, relativeTo: .footnote))
                        .foregroundStyle(Palette.foreground)
                }
            }
            .frame(height: 160)
        }
    }
}

/// How well each practised item is known, by Leitner box.
struct MasterySection: View {
    @Environment(AppModel.self) private var model

    private static let boxNames = ["Mới gặp", "Đang tập", "Khá quen", "Vững", "Thuộc lòng"]

    var body: some View {
        let items = Array(model.progress.mastery.values)
        ParentCard(title: "Mức thuộc", detail: "Trả lời đúng thì mục lên một hộp và được ôn thưa dần.") {
            if items.isEmpty {
                ParentNote(text: "Chưa có mục nào. Khi bé làm bài học, các chữ, vần và tiếng đã luyện sẽ hiện ở đây.")
            } else {
                VStack(spacing: 8) {
                    ForEach(1...5, id: \.self) { box in
                        boxRow(box, count: items.count { $0.box == box }, total: items.count)
                    }
                }
                FlowLayout(spacing: 8) {
                    ForEach([MasteryItemType.letter, .digraph, .tone, .rime, .word], id: \.self) { type in
                        let count = items.count { $0.itemType == type }
                        if count > 0 {
                            Badge(text: "\(name(of: type)): \(count)", accent: .ocean)
                        }
                    }
                }
                Divider()
                Text("Cần ôn sớm nhất")
                    .font(.display(15, .heavy, relativeTo: .subheadline))
                    .foregroundStyle(Palette.foreground)
                ForEach(soonest(items), id: \.state.itemKey) { entry in
                    HStack {
                        Text(label(for: entry.state))
                            .font(.reading(18, bold: true))
                            .foregroundStyle(Palette.foreground)
                        Text(name(of: entry.state.itemType))
                            .font(.reading(13, relativeTo: .footnote))
                            .foregroundStyle(Palette.mutedForeground)
                        Spacer()
                        Text(due(entry.date))
                            .font(.reading(14, relativeTo: .footnote))
                            .foregroundStyle(entry.date <= .now ? Palette.coralInk : Palette.mutedForeground)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
    }

    private func boxRow(_ box: Int, count: Int, total: Int) -> some View {
        HStack(spacing: 10) {
            Text("Hộp \(box) · \(Self.boxNames[box - 1])")
                .font(.reading(14, relativeTo: .footnote))
                .foregroundStyle(Palette.foreground)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
                .frame(width: 130, alignment: .leading)
            GeometryReader { proxy in
                Capsule().fill(Palette.muted)
                    .overlay(alignment: .leading) {
                        Capsule().fill(Palette.bamboo)
                            .frame(width: proxy.size.width * CGFloat(count) / CGFloat(max(1, total)))
                    }
            }
            .frame(height: 10)
            Text("\(count)")
                .font(.display(14, .heavy, relativeTo: .footnote))
                .foregroundStyle(Palette.bambooInk)
                .frame(minWidth: 26, alignment: .trailing)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Hộp \(box), \(Self.boxNames[box - 1])")
        .accessibilityValue("\(count) mục")
    }

    private func soonest(_ items: [MasteryState]) -> [(state: MasteryState, date: Date)] {
        let precise = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
        return items
            .compactMap { item -> (MasteryState, Date)? in
                guard let date = (try? precise.parse(item.nextReviewAt)) ?? (try? Date.ISO8601FormatStyle().parse(item.nextReviewAt)) else { return nil }
                return (item, date)
            }
            .sorted { ($0.1, $0.0.itemKey) < ($1.1, $1.0.itemKey) }
            .prefix(6)
            .map { (state: $0.0, date: $0.1) }
    }

    private func due(_ date: Date) -> String {
        if date <= .now { return "Đến hạn ôn" }
        let calendar = VietnamCalendar.calendar
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: .now), to: calendar.startOfDay(for: date)).day ?? 0
        return switch days {
        case 0: "Trong hôm nay"
        case 1: "Ngày mai"
        default: "Sau \(days) ngày"
        }
    }

    private func label(for item: MasteryState) -> String {
        guard item.itemType == .tone, let id = ToneId(rawValue: item.itemKey), let tone = model.tone(id) else { return item.itemKey }
        return tone.name
    }

    private func name(of type: MasteryItemType) -> String {
        switch type {
        case .letter: "Chữ cái"
        case .digraph: "Phụ âm ghép"
        case .tone: "Thanh"
        case .rime: "Vần"
        case .word: "Tiếng"
        }
    }
}

struct JournalSection: View {
    @Environment(AppModel.self) private var model
    @State private var showAll = false

    var body: some View {
        let sessions = model.progress.sessions.sorted { $0.completedAt > $1.completedAt }
        ParentCard(title: "Nhật ký buổi học") {
            if sessions.isEmpty {
                ParentNote(text: "Chưa có buổi học nào.")
            } else {
                LazyVStack(spacing: 0) {
                    ForEach(showAll ? sessions : Array(sessions.prefix(5))) { session in
                        row(session)
                        Divider()
                    }
                }
                if sessions.count > 5 {
                    Button(showAll ? "Thu gọn" : "Xem cả \(sessions.count) buổi") { showAll.toggle() }
                        .buttonStyle(CraftButtonStyle(accent: .ocean, kind: .soft, fullWidth: true, fontSize: 16))
                }
            }
        }
    }

    private func row(_ session: SessionRecord) -> some View {
        let seconds = session.durationSeconds
        let duration = seconds < 60 ? "\(seconds) giây" : "\(seconds / 60) phút \(seconds % 60) giây"
        return VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline) {
                Text(model.engine.lesson(id: session.lessonId)?.title ?? session.lessonId)
                    .font(.reading(16, bold: true))
                    .foregroundStyle(Palette.foreground)
                    .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 8)
                StarRow(earned: session.stars, size: 13)
            }
            Text("\(VietnamCalendar.dateTime(session.completedAt)) · đúng \(session.accuracyPercent)% · \(duration)")
                .font(.reading(13, relativeTo: .footnote))
                .foregroundStyle(Palette.mutedForeground)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.vertical, 8)
        .accessibilityElement(children: .combine)
    }
}
