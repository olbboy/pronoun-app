import SwiftUI
import VanVuiCore

/// A poem, rhyme, riddle or short story, a few lines to a page: every tiếng can be touched, then the questions.
struct PassageReader: View {
    let passage: ReadingPassage

    @Environment(AppModel.self) private var model
    @Environment(\.wordsPerPage) private var wordsPerPage
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var narrator = Narrator()
    @State private var voice = QuestionVoice()
    @State private var page = LaunchOptions.bookPage
    @State private var text = ReadingPages(sections: [])
    @State private var units: [[WordUnit]] = []
    @State private var found: Set<String> = []
    @State private var wrong: (id: String, count: Int)?
    @State private var touched: WordUnit?
    @State private var riddleSolved = false

    private var hunt: ReadingQuestion? { passage.questions.first { $0.kind == .phonemeHunt } }
    private var choices: [ReadingQuestion] { passage.questions.filter { $0.kind != .phonemeHunt } }
    private var huntRimes: [String] { hunt?.targetRimes ?? passage.targetRimes }
    private var huntNeeded: Int { hunt?.requiredCount ?? 3 }
    private var accent: Accent { passage.kind == .riddle ? .honey : .plum }

    var body: some View {
        BookFrame(
            title: passage.title, credit: [passage.author, passage.sgkSource].compactMap(\.self).joined(separator: " · "), accent: accent, audioKey: passage.audioKey, text: text,
            extras: choices.count, narrator: narrator, page: $page, sayExtra: ask
        ) {
            if passage.kind == .riddle, !riddleSolved {
                MysteryPicture(passage: passage, accent: accent)
                    .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
                    .aspectRatio(1, contentMode: .fit)
            } else {
                Illustration(key: passage.illustrationKey)
            }
        } textPage: { range, reading, roomy in
            VStack(spacing: 14) {
                if let hunt {
                    HuntBanner(question: hunt, foundCount: found.count) {
                        narrator.interrupt()
                        model.haptics.tap()
                        voice.ask(hunt.prompt, model: model)
                    }
                }
                BookLines(
                    sentences: range, units: units, reading: reading, accent: accent, roomy: roomy,
                    found: found, selected: touched?.id, wrong: wrong, onTap: tap
                )
            }
        } extraPage: { index, roomy in
            ChoiceQuestionCard(question: choices[index], accent: accent, voice: voice, roomy: roomy) {
                if choices[index].kind == .riddleChoice { riddleSolved = true }
            }
        } footer: {
            if let touched, model.progress.settings.showPhoneticHints {
                SpelledWordBar(word: touched.cleanWord) { self.touched = nil }
            }
        }
        .onChange(of: page) {
            touched = nil
            voice.hush()
        }
        .onAppear(perform: open)
    }

    private func open() {
        guard units.isEmpty else { return }
        var marks = model.audio.timings(of: passage.audioKey)
        // Without a time for each line the pages share the whole recording by length.
        if marks.isEmpty, let end = model.audio.duration(of: passage.audioKey) {
            marks = [ClipTiming(kind: "line", number: 1, start: 0, end: end)]
        }
        text = ReadingPages(sections: [.init(lines: passage.lines, marks: marks)], maxWords: wordsPerPage)
        // Colour the passage rimes and the hunted ones alike, so every right answer is marked.
        units = model.wordUnits(of: text, targetRimes: Array(Set(passage.targetRimes + (hunt?.targetRimes ?? []))))
    }

    private func ask(_ index: Int) {
        voice.ask(choices[index].prompt, answers: choices[index].options?.map(\.label) ?? [], model: model)
    }

    private func tap(_ unit: WordUnit) {
        narrator.interrupt()
        voice.hush()
        model.haptics.tick()
        touched = unit
        var completed = false
        // Counted by place, not by spelling: a passage may repeat one tiếng more than it has different ones.
        if hunt != nil, found.count < huntNeeded {
            if let rime = unit.matchedRime, huntRimes.contains(rime) {
                if found.insert(unit.id).inserted {
                    completed = found.count >= huntNeeded
                    if completed { model.answerFeedback(correct: true) } else { model.audio.pop() }
                }
            } else {
                model.audio.boing()
                model.haptics.retry()
                withAnimation(reduceMotion ? nil : .linear(duration: 0.4)) {
                    wrong = (unit.id, (wrong?.count ?? 0) + 1)
                }
            }
        }
        if !completed {
            Task { await model.saySpelled(unit.cleanWord) }
        }
    }
}
