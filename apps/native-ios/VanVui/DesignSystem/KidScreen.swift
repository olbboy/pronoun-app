import SwiftUI
import VanVuiCore

/// The frame every destination shares: paper background, a large back button, a title, and the
/// content in a readable column. Destinations never show the system navigation bar.
struct KidScreen<Content: View, Trailing: View>: View {
    let title: String
    var subtitle: String?
    var accent: Accent = .coral
    var scrolls = true
    /// Spoken when the screen opens, and again when the child taps the title.
    var guide: GuideLine?
    /// False for a place that paints its own scene behind the page.
    var onPaper = true
    @ViewBuilder var trailing: () -> Trailing
    @ViewBuilder var content: () -> Content

    @Environment(\.dismiss) private var dismiss
    @Environment(AppModel.self) private var model

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 14) {
                RoundIconButton(systemName: "chevron.left", label: "Về làng") {
                    model.audio.stop()
                    model.haptics.tap()
                    dismiss()
                }
                if let guide {
                    Button {
                        model.haptics.tap()
                        Task { await model.audio.speak(guide.clipKey) }
                    } label: {
                        heading.frame(minHeight: Metrics.touch).contentShape(Rectangle())
                    }
                    .buttonStyle(PressScaleStyle())
                    .accessibilityHint("Chạm để nghe hướng dẫn")
                    .accessibilityAddTraits(.isHeader)
                        .guided(by: guide, after: .milliseconds(700))
                } else {
                    heading
                        .accessibilityElement(children: .combine)
                        .accessibilityAddTraits(.isHeader)
                }
                Spacer(minLength: 8)
                trailing()
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 10)
            .arrival()

            if scrolls {
                ScrollView {
                    content()
                        .padding(.horizontal, 20)
                        .padding(.bottom, 32)
                        .readableColumn(960)
                }
                .scrollIndicators(.hidden)
                .arrival(after: 0.07)
            } else {
                content()
                    .padding(.horizontal, 20)
                    .padding(.bottom, 12)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .arrival(after: 0.07)
            }
        }
        .background { if onPaper { PaperBackground(accent: accent) } }
    }

    private var heading: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.display(24, .heavy, relativeTo: .title))
                    .foregroundStyle(accent.ink)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                if let subtitle {
                    Text(subtitle)
                        .font(.reading(15, relativeTo: .subheadline))
                        .foregroundStyle(Palette.mutedForeground)
                        .multilineTextAlignment(.leading)
                        .lineLimit(2)
                }
            }
            if guide != nil { SpeakerBadge(accent: accent, size: Metrics.touch) }
        }
    }
}

extension View {
    /// For a page of a `KidScreen` that scrolls by itself: it runs on under the home indicator
    /// instead of being cut off above it.
    func reachesBottomEdge() -> some View { padding(.bottom, -12).ignoresSafeArea(.container, edges: .bottom) }
}

/// How a destination settles in after the push: the title first, then the page rising a little
/// under it. With Reduce Motion it only fades.
private struct Arrival: ViewModifier {
    let delay: Double
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var arrived = false

    func body(content: Content) -> some View {
        content
            .opacity(arrived ? 1 : 0)
            .offset(y: arrived || reduceMotion ? 0 : 22)
            .onAppear {
                guard !arrived else { return }
                withAnimation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.5, bounce: 0.2).delay(delay)) {
                    arrived = true
                }
            }
    }
}

extension View {
    func arrival(after delay: Double = 0) -> some View { modifier(Arrival(delay: delay)) }
}

extension KidScreen where Trailing == EmptyView {
    init(title: String, subtitle: String? = nil, accent: Accent = .coral, scrolls: Bool = true, guide: GuideLine? = nil, onPaper: Bool = true, @ViewBuilder content: @escaping () -> Content) {
        self.init(title: title, subtitle: subtitle, accent: accent, scrolls: scrolls, guide: guide, onPaper: onPaper, trailing: { EmptyView() }, content: content)
    }
}

/// Section heading inside a screen.
struct SectionTitle: View {
    let text: String
    var detail: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(text)
                .font(.display(20, .heavy, relativeTo: .title3))
                .foregroundStyle(Palette.foreground)
            if let detail {
                Text(detail)
                    .font(.reading(15, relativeTo: .subheadline))
                    .foregroundStyle(Palette.mutedForeground)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }
}
