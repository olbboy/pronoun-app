import SwiftUI
import VanVuiCore

/// An instruction a child can hear: the words with a speaker beside them, all one large button.
/// Children who cannot read yet are the ones who need the instruction most.
struct SpokenText<Words: View>: View {
    let line: GuideLine
    var accent: Accent = .ocean
    @ViewBuilder let words: Words

    @Environment(AppModel.self) private var model

    var body: some View {
        Button {
            model.haptics.tap()
            Task { await model.audio.speak(line.clipKey) }
        } label: {
            HStack(spacing: 10) {
                words
                SpeakerBadge(accent: accent)
            }
            .frame(minHeight: Metrics.touch)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityHint("Chạm để nghe hướng dẫn")
    }
}

/// The small speaker that marks words the app can say.
struct SpeakerBadge: View {
    let accent: Accent
    var size: CGFloat = 38

    var body: some View {
        Image(systemName: "speaker.wave.2.fill")
            .font(.system(size: size * 0.42, weight: .bold))
            .foregroundStyle(accent.ink)
            .frame(width: size, height: size)
            .background(Circle().fill(accent.soft))
            .overlay(Circle().strokeBorder(accent.fill.opacity(0.45), lineWidth: 2))
            .accessibilityHidden(true)
    }
}

extension View {
    /// Speaks `line` when the page opens (the first time only), then lets the page make its own sound.
    func guided(by line: GuideLine, after delay: Duration = .milliseconds(450), then follow: @escaping () -> Void = {}) -> some View {
        modifier(Guided(line: line, delay: delay, follow: follow))
    }
}

private struct Guided: ViewModifier {
    let line: GuideLine
    let delay: Duration
    let follow: () -> Void
    @Environment(AppModel.self) private var model

    func body(content: Content) -> some View {
        content.task {
            try? await Task.sleep(for: delay)
            guard !Task.isCancelled, await model.guide(line), !Task.isCancelled else { return }
            follow()
        }
    }
}
