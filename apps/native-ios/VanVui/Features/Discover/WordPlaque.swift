import SwiftUI
import VanVuiCore

/// The name of the thing on stage: big coloured syllables, and the SGK spelling of the chosen one.
struct WordPlaque: View {
    let syllables: [String]
    var compact = false
    var showsSteps = true

    @Environment(AppModel.self) private var model
    @State private var focus = 0

    var body: some View {
        let current = syllables.indices.contains(focus) ? syllables[focus] : syllables.first ?? ""
        VStack(spacing: compact ? 6 : 10) {
            HStack(spacing: compact ? 6 : 12) {
                ForEach(Array(syllables.enumerated()), id: \.offset) { index, syllable in
                    if let spelling = try? model.engine.spell(syllable) {
                        Button {
                            model.haptics.tap()
                            focus = index
                            Task { await model.saySpelled(syllable) }
                        } label: {
                            ColouredWord(spelling: spelling, size: compact ? 34 : 48)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)
                                .padding(.horizontal, 10)
                                .frame(minWidth: Metrics.touch, minHeight: Metrics.touch)
                                .background(
                                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                                        .fill(syllables.count > 1 && focus == index ? Palette.honeySoft : .clear)
                                )
                        }
                        .buttonStyle(PressScaleStyle())
                        .accessibilityLabel("Đánh vần tiếng \(syllable)")
                    }
                }
                SpeakerButton(size: Metrics.touch, accent: .jade, label: "Nghe từ \(syllables.joined(separator: " "))") {
                    Task { await model.sayPhrase(syllables.joined(separator: " ")) }
                }
            }
            if showsSteps, let spelling = try? model.engine.spell(current) {
                SpellingSteps(spelling: spelling, fontSize: compact ? 17 : 22)
            }
        }
        .frame(maxWidth: .infinity)
        .onChange(of: syllables) { focus = 0 }
    }
}

/// A small word tag pinned on a painting.
struct WordTag: View {
    let word: String
    var found = false
    /// Which way its thing lies when it is outside the window.
    var towards: HorizontalEdge?
    var large = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 6) {
                if towards == .leading { arrow("chevron.left") }
                Image(systemName: found ? "star.fill" : "speaker.wave.2.fill")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(found ? Palette.honey : Palette.jadeInk)
                Text(word)
                    .font(.display(large ? 28 : 19, .heavy, relativeTo: .headline))
                    .foregroundStyle(Palette.foreground)
                    .fixedSize()
                if towards == .trailing { arrow("chevron.right") }
            }
            .padding(.horizontal, large ? 18 : 12)
            .frame(minWidth: Metrics.touch, minHeight: large ? 68 : Metrics.touch)
            .background(Capsule().fill(Palette.card.opacity(0.95)))
            .overlay(Capsule().strokeBorder(found ? Palette.honey : .white, lineWidth: 2))
            .shadow(color: .black.opacity(0.3), radius: 8, y: 4)
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("Nghe từ \(word)")
    }

    private func arrow(_ name: String) -> some View {
        Image(systemName: name).font(.system(size: 14, weight: .black)).foregroundStyle(Palette.jadeInk)
    }
}

/// The card shadow drawn by a shape behind, so live 3D and Metal views are never flattened.
struct CardShadow: View {
    var body: some View {
        RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous)
            .fill(Palette.card)
            .craftShadow(.large)
            .accessibilityHidden(true)
    }
}
