import SwiftUI
import VanVuiCore

/// The big round "listen" button. Its rings ripple while a clip is playing.
struct SpeakerButton: View {
    var size: CGFloat = 96
    var accent: Accent = .ocean
    var label = "Nghe"
    /// Shows a stop sign instead, while a long reading runs.
    var stops = false
    let action: () -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        Button {
            model.haptics.tap()
            action()
        } label: {
            ZStack {
                if model.audio.isSpeaking && !reduceMotion {
                    Circle().stroke(accent.fill.opacity(0.35), lineWidth: 3)
                        .frame(width: size, height: size)
                        .phaseAnimator([1.0, 1.35]) { view, phase in
                            view.scaleEffect(phase).opacity(2.35 - phase * 1.7)
                        } animation: { _ in .easeOut(duration: 0.9) }
                }
                Circle().fill(accent.lip).offset(y: Metrics.lip)
                Circle().fill(accent.fill)
                Image(systemName: stops ? "stop.fill" : "speaker.wave.3.fill")
                    .font(.system(size: size * 0.38, weight: .bold))
                    .foregroundStyle(accent.onFill)
                    // Only the waves move: swapping symbols left the button empty for a moment at every sound.
                    .symbolEffect(.variableColor.iterative, options: .repeating, isActive: model.audio.isSpeaking && !reduceMotion)
            }
            .frame(width: size, height: size)
            .padding(.bottom, Metrics.lip)
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel(label)
    }
}

/// The SGK spelling of a syllable as coloured steps: "bờ – a – ba – huyền – bà".
struct SpellingSteps: View {
    let spelling: SyllableSpelling
    /// How many steps are lit; the rest stay faint. Pass `nil` to light them all.
    var litCount: Int?
    var fontSize: CGFloat = 24

    var body: some View {
        FlowLayout(spacing: 8) {
            ForEach(Array(spelling.steps.enumerated()), id: \.offset) { index, step in
                let accent = Accent(role: step.role)
                let lit = litCount.map { index < $0 } ?? true
                Text(step.text)
                    .font(.display(fontSize, .bold))
                    .foregroundStyle(lit ? accent.ink : Palette.mutedForeground.opacity(0.6))
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(lit ? accent.soft : Palette.muted.opacity(0.6)))
                    .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(lit ? accent.fill.opacity(0.45) : .clear, lineWidth: 1.5))
                    .scaleEffect(lit && litCount == index + 1 ? 1.08 : 1)
                    .animation(.bouncy, value: litCount)
            }
        }
        .accessibilityElement()
        .accessibilityLabel(spelling.displayText)
    }
}

/// A word shown with its parts in their colours: onset ocean, rime coral.
struct ColouredWord: View {
    let spelling: SyllableSpelling
    var size: CGFloat = 64

    var body: some View {
        let raw = spelling.raw
        // "gì" is gi + i written with one i: the onset colour takes the g only, so the rime shows.
        var onsetCount = spelling.onset?.count ?? 0
        if onsetCount >= raw.count { onsetCount = max(0, raw.count - 1) }
        let split = raw.index(raw.startIndex, offsetBy: min(onsetCount, raw.count))
        return (Text(raw[..<split]).foregroundStyle(Palette.oceanInk) + Text(raw[split...]).foregroundStyle(Palette.coralInk))
            .font(.display(size, .heavy, relativeTo: .largeTitle))
            .accessibilityLabel(raw)
    }
}

extension AppModel {
    /// Says a phrase word by word, each with its recording when there is one.
    /// Reads a phrase word by word. False when something stopped it before the end.
    @discardableResult
    func sayPhrase(_ phrase: String) async -> Bool {
        for word in phrase.split(separator: " ") {
            let text = String(word)
            let key = audioKey(for: text).flatMap { audio.hasClip($0) ? $0 : nil }
            guard await audio.speak(key, fallback: text) else { return false }
        }
        return true
    }

    func tone(_ id: ToneId) -> ToneEntry? { engine.catalog.tones.first { $0.id == id } }

    func masteryType(for unit: String) -> MasteryItemType {
        let catalog = engine.catalog
        let lowered = unit.lowercased()
        if ToneId(rawValue: lowered) != nil { return .tone }
        if catalog.letters.contains(where: { $0.letter == lowered }) { return .letter }
        if catalog.digraphs.contains(where: { $0.digraph == lowered }) { return .digraph }
        if catalog.rimes.contains(where: { $0.rime == lowered }) { return .rime }
        return .word
    }
}
