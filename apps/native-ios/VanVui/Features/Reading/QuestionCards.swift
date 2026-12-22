import SwiftUI
import VanVuiCore

extension AppModel {
    /// The shared answer feedback of the reading corner. It takes over the player for the praise
    /// voice, then says why the answer is right, or what to look at before trying again.
    func answerFeedback(correct: Bool, then explanation: String? = nil) {
        audio.stop()
        if correct {
            audio.chime()
            haptics.success()
        } else {
            audio.boing()
            haptics.retry()
        }
        Task {
            // Let the interface sound land before the voice starts.
            let epoch = audio.epoch
            try? await Task.sleep(for: .milliseconds(350))
            // A word tapped or the narration started in between has the floor.
            guard epoch == audio.epoch, !audio.isSpeaking else { return }
            await audio.praise(correct ? .success : .retry)
            guard let explanation, audio.epoch == epoch + 1 else { return }
            await audio.speak(nil, fallback: explanation)
        }
    }
}

/// Reads a question and then its answers one after another, so a child who cannot read can answer.
@Observable
final class QuestionVoice {
    /// The answer being read, to light its button.
    private(set) var answer: Int?
    @ObservationIgnored private var task: Task<Void, Never>?

    func ask(_ prompt: String, answers: [String] = [], model: AppModel) {
        task?.cancel()
        answer = nil
        task = Task {
            guard await model.audio.speak(nil, fallback: prompt), !Task.isCancelled else { return }
            for (index, text) in answers.enumerated() {
                answer = index
                guard await model.audio.speak(nil, fallback: text), !Task.isCancelled else { break }
            }
            if !Task.isCancelled { answer = nil }
        }
    }

    /// Reads one answer again.
    func repeatAnswer(_ index: Int, _ text: String, model: AppModel) {
        task?.cancel()
        answer = index
        task = Task {
            await model.audio.speak(nil, fallback: text)
            if !Task.isCancelled { answer = nil }
        }
    }

    func hush() {
        task?.cancel()
        answer = nil
    }
}

/// Words that are normally only spoken, written out when the sound is switched off.
struct SilentText: View {
    let text: String
    var accent: Accent = .honey
    @Environment(AppModel.self) private var model

    var body: some View {
        if !model.progress.settings.soundEnabled {
            Text(text)
                .font(.reading(17))
                .foregroundStyle(accent.ink)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

/// A riddle or comprehension question with large answers. A wrong pick shakes and can be retried.
struct ChoiceQuestionCard: View {
    let question: ReadingQuestion
    let accent: Accent
    let voice: QuestionVoice
    let roomy: Bool
    var onSolved: () -> Void = {}

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var picked: Int?
    @State private var wrongCount = 0

    private var options: [ReadingQuestion.Option] { question.options ?? [] }
    private var solved: Bool { picked.map { options[$0].correct } ?? false }

    var body: some View {
        VStack(spacing: roomy ? 22 : 10) {
            Text(question.prompt)
                .font(.display(roomy ? 32 : 21, .bold, relativeTo: .title3))
                .foregroundStyle(Palette.foreground)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)
            ForEach(options.indices, id: \.self) { index in
                HStack(spacing: 10) {
                    RoundIconButton(systemName: "speaker.wave.2.fill", label: "Nghe: \(options[index].label)", accent: accent) {
                        model.haptics.tick()
                        voice.repeatAnswer(index, options[index].label, model: model)
                    }
                    answer(index)
                }
            }
            if let picked {
                SilentText(text: options[picked].correct ? options[picked].explanation : question.hint)
            }
        }
        .padding(.vertical, 8)
    }

    private func answer(_ index: Int) -> some View {
        let option = options[index]
        let isPicked = picked == index
        return Button {
            voice.hush()
            picked = index
            model.answerFeedback(correct: option.correct, then: option.correct ? option.explanation : question.hint)
            if option.correct {
                onSolved()
            } else if !reduceMotion {
                withAnimation(.linear(duration: 0.4)) { wrongCount += 1 }
            }
        } label: {
            HStack(spacing: 10) {
                Text(option.label)
                    .font(.reading(roomy ? 28 : 18, bold: true))
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                // Pictures appear only after a pick; shown up front, the one without a picture gives the answer away.
                if isPicked, let key = option.illustrationKey {
                    Illustration(key: key, maxPixel: 300).frame(width: 52, height: 52)
                }
                if isPicked {
                    Image(systemName: option.correct ? "checkmark.circle.fill" : "arrow.counterclockwise.circle.fill")
                        .font(.system(size: 24, weight: .bold))
                }
            }
            .padding(.vertical, roomy ? 12 : 8)
        }
        .buttonStyle(TileButtonStyle(accent: isPicked ? (option.correct ? .bamboo : .coral) : accent, selected: isPicked, minSize: roomy ? 84 : 64))
        .scaleEffect(voice.answer == index ? 1.04 : 1)
        .animation(.snappy18, value: voice.answer)
        .modifier(Shake(animatableData: isPicked && !option.correct ? CGFloat(wrongCount) : 0))
        .disabled(solved)
        .accessibilityLabel(option.label)
        .accessibilityValue(isPicked ? (option.correct ? "Đúng" : "Chưa đúng") : "")
    }
}

/// What to look for in the text and how many are found. Touching it says the whole task.
struct HuntBanner: View {
    let question: ReadingQuestion
    let foundCount: Int
    let ask: () -> Void

    private var needed: Int { question.requiredCount ?? 3 }
    private var solved: Bool { foundCount >= needed }

    var body: some View {
        Button(action: ask) {
            HStack(spacing: 8) {
                Image(systemName: solved ? "checkmark.circle.fill" : "magnifyingglass")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundStyle(solved ? Palette.bamboo : Palette.honeyInk)
                ForEach(question.targetRimes ?? [], id: \.self) { rime in
                    Text(rime)
                        .font(.display(19, .heavy))
                        .foregroundStyle(Palette.honeyInk)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 3)
                        .background(Capsule().fill(Palette.card))
                }
                Spacer(minLength: 4)
                ForEach(0..<needed, id: \.self) { index in
                    Image(systemName: index < foundCount ? "star.fill" : "star")
                        .font(.system(size: 20, weight: .bold))
                        .foregroundStyle(index < foundCount ? Palette.honey : Palette.mutedForeground)
                }
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .padding(.horizontal, 14)
            .frame(maxWidth: .infinity, minHeight: Metrics.touch)
            .background(Capsule().fill(solved ? Palette.bambooSoft : Palette.honeySoft))
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("\(question.prompt) Đã tìm \(min(foundCount, needed)) trên \(needed) tiếng")
        .accessibilityHint("Chạm để nghe")
    }
}

/// "Should you or should you not?" for one situation of an ethics lesson.
struct ScenarioCard: View {
    let scenario: MoralScenario
    let voice: QuestionVoice
    let roomy: Bool

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var picked: Bool?
    @State private var wrongCount = 0

    private var solved: Bool { picked == scenario.shouldDo }

    var body: some View {
        VStack(spacing: roomy ? 30 : 20) {
            Text(scenario.situation)
                .font(.reading(roomy ? 34 : 23))
                .foregroundStyle(Palette.foreground)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 14) {
                choice(true, "Nên", "hand.thumbsup.fill", .bamboo)
                choice(false, "Không nên", "hand.thumbsdown.fill", .coral)
            }
            .modifier(MistakeShake(count: wrongCount))
            if picked != nil { SilentText(text: solved ? scenario.feedback : "Bé nghĩ lại rồi chọn lại nhé!") }
        }
    }

    private func choice(_ value: Bool, _ title: String, _ symbol: String, _ accent: Accent) -> some View {
        Button {
            voice.hush()
            picked = value
            let correct = value == scenario.shouldDo
            model.answerFeedback(correct: correct, then: correct ? scenario.feedback : nil)
            if !correct, !reduceMotion {
                withAnimation(.linear(duration: 0.4)) { wrongCount += 1 }
            }
        } label: {
            VStack(spacing: 6) {
                Image(systemName: symbol).font(.system(size: roomy ? 54 : 38, weight: .bold))
                Text(title).font(.display(roomy ? 26 : 19, .heavy, relativeTo: .headline)).lineLimit(1)
            }
            .frame(maxWidth: .infinity)
            .frame(height: roomy ? 150 : 104)
        }
        .buttonStyle(TileButtonStyle(accent: accent, selected: picked == value, minSize: 64))
        .disabled(solved)
        .accessibilityLabel(title)
        .accessibilityValue(picked == value ? (solved ? "Đúng" : "Chưa đúng") : "")
    }
}
