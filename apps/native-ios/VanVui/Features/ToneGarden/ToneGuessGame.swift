import SwiftUI
import VanVuiCore

/// Hear a syllable, pick its tone. A wrong pick only shakes; nothing is taken away.
struct ToneGuessGame: View {
    let base: String
    let wide: Bool

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.verticalSizeClass) private var verticalSize
    @State private var target = ToneId.allCases.randomElement() ?? .sac
    @State private var solved = false
    @State private var shakes: [ToneId: Int] = [:]
    @State private var round = 0
    /// Correct answers this visit, shown as stars.
    @State private var score = 0
    /// The last wrong pick, faded so the miss is visible even without the shake.
    @State private var missed: ToneId?
    @State private var reveal: Task<Void, Never>?

    private var short: Bool { verticalSize == .compact }

    private func word(_ tone: ToneId) -> String {
        (try? model.engine.applyTone(tone, to: base)) ?? base
    }

    var body: some View {
        let layout = wide ? AnyLayout(HStackLayout(spacing: 18)) : AnyLayout(VStackLayout(spacing: 16))
        layout {
            question
            choices
        }
        .readableColumn(wide ? 960 : 720)
        .overlay { if solved { ConfettiView() } }
        .task(id: round) {
            try? await Task.sleep(for: .milliseconds(600))
            guard !Task.isCancelled, await model.guide(.toneGuess), !Task.isCancelled else { return }
            listen()
        }
        .onDisappear {
            reveal?.cancel()
            model.audio.stop()
        }
    }

    /// Only the syllable is said: spelling it out would name the tone and give the answer away.
    private func listen() {
        Task { await model.say(word(target)) }
    }

    private var question: some View {
        VStack(spacing: short ? 8 : 18) {
            if !short, !wide {
                // The chick asks the riddle: it fills the tall screen and gives the question a face.
                Mascot(pose: solved ? .cheer : .listen, size: 132)
                    .accessibilityHidden(true)
            }
            if !short {
                Text(solved ? "Đúng rồi!" : "Con nghe thấy thanh nào?")
                    .font(.display(26, .heavy, relativeTo: .title2))
                    .foregroundStyle(solved ? Palette.bambooInk : Palette.foreground)
                    .multilineTextAlignment(.center)
            }
            HStack(spacing: 24) {
                SpeakerButton(size: short ? 80 : 120, accent: .honey, label: "Nghe lại", action: listen)
                Text(solved ? word(target) : "?")
                    .font(.display(short ? 56 : 88, .heavy, relativeTo: .largeTitle))
                    .foregroundStyle(solved ? Palette.bambooInk : Palette.mutedForeground)
                    .contentTransition(.numericText())
                    .frame(minWidth: short ? 90 : 150)
                    .accessibilityLabel(solved ? "Tiếng \(word(target))" : "Tiếng bí mật")
            }
            if solved {
                Button {
                    model.haptics.tap()
                    var next = ToneId.allCases.randomElement() ?? .sac
                    while next == target { next = ToneId.allCases.randomElement() ?? .sac }
                    target = next
                    reveal?.cancel()
                    model.audio.stop()
                    missed = nil
                    solved = false
                    round += 1
                } label: {
                    Label("Tiếng khác", systemImage: "arrow.right")
                }
                .buttonStyle(CraftButtonStyle(accent: .bamboo, fontSize: 19))
            }
            if score > 0 {
                HStack(spacing: 3) {
                    ForEach(0..<min(score, 8), id: \.self) { _ in
                        Image(systemName: "star.fill").foregroundStyle(Palette.honey)
                    }
                }
                .font(.system(size: 18, weight: .bold))
                .accessibilityElement()
                .accessibilityLabel("Con đã đoán đúng \(score) lần")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: wide ? .infinity : nil)
    }

    private var choices: some View {
        let tones = model.engine.catalog.tones
        let columns = wide ? 2 : 3
        let rows = stride(from: 0, to: tones.count, by: columns).map { Array(tones[$0..<min($0 + columns, tones.count)]) }
        return Grid(horizontalSpacing: 10, verticalSpacing: 10) {
            ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
                GridRow {
                    ForEach(row, id: \.id) { entry in
                        let isAnswer = solved && entry.id == target
                        Button {
                            pick(entry)
                        } label: {
                            ToneTile(tone: entry, word: word(entry.id), compact: short)
                                .frame(minHeight: short ? nil : 110)
                        }
                        .buttonStyle(TileButtonStyle(accent: isAnswer ? .bamboo : .honey, selected: isAnswer, minSize: Metrics.touch))
                        .modifier(Shake(animatableData: CGFloat(shakes[entry.id] ?? 0)))
                        .disabled(solved)
                        .opacity((solved && !isAnswer) || (!solved && missed == entry.id) ? 0.45 : 1)
                        .accessibilityLabel("\(entry.name), tiếng \(word(entry.id))")
                    }
                }
            }
        }
        .frame(maxWidth: .infinity)
    }

    private func pick(_ entry: ToneEntry) {
        model.audio.stop()
        model.audio.toneContour(entry.pitchHz)
        if entry.id == target {
            withAnimation(.bouncy) { solved = true }
            score += 1
            model.haptics.success()
            reveal = Task {
                try? await Task.sleep(for: .milliseconds(750))
                guard !Task.isCancelled else { return }
                model.audio.chime()
                try? await Task.sleep(for: .milliseconds(700))
                guard !Task.isCancelled else { return }
                await model.saySpelled(word(entry.id))
            }
        } else {
            model.haptics.retry()
            missed = entry.id
            if !reduceMotion {
                withAnimation(.linear(duration: 0.4)) { shakes[entry.id, default: 0] += 1 }
            } else {
                model.audio.boing()
            }
        }
    }
}
