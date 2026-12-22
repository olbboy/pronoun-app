import SwiftUI
import VanVuiCore

/// What the three picks make: a picture, the syllable and one large speaker. Everything there is to
/// explain is said aloud; the words appear only when the sound is switched off.
struct BlendResultBoard: View {
    let result: BlendResult
    /// Height there is for the board, which sets how large its parts can be.
    let height: CGFloat
    /// The part being spelled right now, so its slot can light up.
    @Binding var speaking: BlendSlot?
    let useTone: (ToneId) -> Void

    @Environment(AppModel.self) private var model
    @State private var playing: Task<Void, Never>?

    private var speakerSize: CGFloat { height > 330 ? 112 : 84 }
    private var pictureSize: CGFloat { min(210, height - speakerSize - (height > 330 ? 150 : 104)) }
    private var silent: Bool { !model.progress.settings.soundEnabled }

    var body: some View {
        VStack(spacing: height > 330 ? 14 : 6) {
            switch result {
            case let .valid(word, spelling, fix):
                made(word: word, spelling: spelling, fix: fix)
            case let .invalid(_, hint, suggested):
                notYet(hint: hint, suggested: suggested)
            }
        }
        .frame(maxWidth: .infinity)
        .onDisappear { hush() }
    }

    @ViewBuilder private func made(word: String, spelling: SyllableSpelling, fix: BlendAutoFix?) -> some View {
        let entry = model.engine.catalog.words.first { $0.word == word }
        if pictureSize >= 70 {
            Group {
                if let picture = entry?.illustrationKey {
                    Illustration(key: picture, maxPixel: 700)
                } else {
                    Mascot(pose: .listen, size: pictureSize * 0.8)
                }
            }
            .frame(width: pictureSize, height: pictureSize)
            .accessibilityHidden(true)
        }
        HStack(spacing: 10) {
            ColouredWord(spelling: spelling, size: height > 330 ? 96 : 68)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
            if fix != nil {
                // The spelling changed a letter; the speaker tells why.
                Image(systemName: "wand.and.stars")
                    .font(.system(size: 26, weight: .bold))
                    .foregroundStyle(Palette.honeyInk)
                    .accessibilityHidden(true)
            }
        }
        SpeakerButton(size: speakerSize, accent: .ocean, label: "Nghe đánh vần \(word)") {
            spellAloud(spelling, then: fix?.kidExplanation)
        }
        if silent, let fix { written(fix.kidExplanation) }
    }

    @ViewBuilder private func notYet(hint: String, suggested: ToneId?) -> some View {
        if pictureSize >= 70 { Mascot(pose: .encourage, size: pictureSize * 0.8).accessibilityHidden(true) }
        SpeakerButton(size: speakerSize, accent: .honey, label: "Nghe gợi ý: \(hint)") { explain(hint) }
            // The hint follows the sound of the letter that was just picked.
            .task { try? await Task.sleep(for: .milliseconds(1100)); if !Task.isCancelled { explain(hint) } }
        if silent { written(hint) }
        if let suggested, let tone = model.tone(suggested) {
            Button {
                useTone(suggested)
            } label: {
                Label(tone.name, systemImage: "hand.tap.fill")
            }
            .buttonStyle(CraftButtonStyle(accent: .honey, fontSize: 20))
            .accessibilityLabel("Thử \(tone.name.lowercased())")
        }
    }

    private func written(_ text: String) -> some View {
        Text(text)
            .font(.reading(16, bold: true, relativeTo: .callout))
            .foregroundStyle(Palette.honeyInk)
            .multilineTextAlignment(.center)
            .fixedSize(horizontal: false, vertical: true)
    }

    private func hush() {
        playing?.cancel()
        speaking = nil
    }

    private func explain(_ text: String) {
        hush()
        playing = Task { await model.audio.speak(nil, fallback: text) }
    }

    /// Lights the three slots one after another while the recording says them.
    private func spellAloud(_ spelling: SyllableSpelling, then explanation: String?) {
        hush()
        let steps = spelling.steps
        let total = model.spellingDuration(spelling) ?? Double(steps.count) * 0.55
        playing = Task {
            let lights = Task {
                for step in steps {
                    guard !Task.isCancelled else { return }
                    withAnimation(.snappy18) { speaking = BlendSlot(step.kind) }
                    try? await Task.sleep(for: .seconds(total / Double(max(1, steps.count))))
                }
            }
            await withTaskCancellationHandler {
                let before = model.audio.epoch
                await model.saySpelled(spelling.raw)
                await lights.value
                guard !Task.isCancelled else { return }
                withAnimation(.snappy18) { speaking = nil }
                // Only when nothing else has started to speak meanwhile.
                if let explanation, model.audio.epoch == before + 1 { await model.audio.speak(nil, fallback: explanation) }
            } onCancel: {
                lights.cancel()
            }
        }
    }
}
