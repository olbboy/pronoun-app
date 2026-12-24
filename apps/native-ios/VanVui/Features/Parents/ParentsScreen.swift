import SwiftUI
import VanVuiCore

/// The calendar every date on this screen is grouped and written in.
enum VietnamCalendar {
    static let locale = Locale(identifier: "vi_VN")
    /// The device's own zone, the same one the village uses for "today", so the two never disagree.
    static let timeZone = TimeZone.current

    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = locale
        calendar.timeZone = timeZone
        return calendar
    }()

    static func dateTime(_ date: Date) -> String {
        var style = Date.FormatStyle(locale: locale, calendar: calendar, timeZone: timeZone)
        style = style.weekday(.abbreviated).day(.twoDigits).month(.twoDigits).hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)
        return date.formatted(style)
    }
}

/// Góc Ba Mẹ: what the child has done, the settings, and what the app does with data.
struct ParentsScreen: View {
    @Environment(AppModel.self) private var model
    @State private var width: CGFloat = 0

    var body: some View {
        KidScreen(title: "Góc Ba Mẹ", subtitle: subtitle, accent: .ocean) {
            VStack(spacing: 18) {
                if let problem = model.storageProblem {
                    Label(problem, systemImage: "exclamationmark.triangle.fill")
                        .font(.reading(16, relativeTo: .callout))
                        .foregroundStyle(Palette.coralInk)
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .craftCard(padding: 14, radius: 20, fill: Palette.coralSoft)
                }
                // The same two columns either side by side or stacked: turning the device moves
                // them without rebuilding them, so a name being typed or an open dialog stays.
                let layout = width >= 700
                    ? AnyLayout(HStackLayout(alignment: .top, spacing: 18))
                    : AnyLayout(VStackLayout(spacing: 18))
                layout {
                    VStack(spacing: 18) { progressColumn }
                    VStack(spacing: 18) { settingsColumn }
                }
            }
            .onGeometryChange(for: CGFloat.self, of: \.size.width) { width = $0 }
        }
    }

    private var subtitle: String {
        guard let profile = model.progress.profile else { return "Dành cho người lớn" }
        return "Bé \(profile.name) · \(profile.age) tuổi"
    }

    @ViewBuilder
    private var progressColumn: some View {
        OverviewSection()
        WeekChartSection()
        MasterySection()
        JournalSection()
    }

    @ViewBuilder
    private var settingsColumn: some View {
        SettingsSection()
        GuideSection()
        OldPoemsSection()
        PrivacySection()
    }
}

/// A titled card, the unit every part of this screen is built from.
struct ParentCard<Content: View>: View {
    let title: String
    var detail: String?
    @ViewBuilder var content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(text: title, detail: detail)
            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .craftCard(padding: 16, radius: 24)
    }
}

struct ParentNote: View {
    let text: String

    var body: some View {
        Text(text)
            .font(.reading(15, relativeTo: .callout))
            .foregroundStyle(Palette.mutedForeground)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
    }
}
