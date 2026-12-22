import SwiftUI
import VanVuiCore

/// An ethics lesson: short verses a page at a time, what to remember, then "should or should not".
struct MoralReader: View {
    let lesson: MoralLesson

    @Environment(AppModel.self) private var model
    @Environment(\.wordsPerPage) private var wordsPerPage
    @State private var narrator = Narrator()
    @State private var voice = QuestionVoice()
    @State private var page = LaunchOptions.bookPage
    @State private var text = ReadingPages(sections: [])
    @State private var units: [[WordUnit]] = []
    @State private var touched: WordUnit?

    private var accent: Accent { Accent(lesson.accent) }

    var body: some View {
        BookFrame(
            title: lesson.title, accent: accent, audioKey: lesson.audioKey, text: text,
            extras: lesson.scenarios.count, narrator: narrator, page: $page,
            sayExtra: { voice.ask(lesson.scenarios[$0].situation, answers: ["Nên.", "Hay không nên?"], model: model) }
        ) {
            Illustration(key: lesson.illustrationKey)
        } textPage: { range, reading, roomy in
            let toRemember = text.sentences[range.lowerBound].section == lesson.panels.count
            VStack(spacing: 12) {
                if toRemember {
                    Image(systemName: "star.fill")
                        .font(.system(size: 38, weight: .bold))
                        .foregroundStyle(Palette.honey)
                        .accessibilityLabel("Bé ghi nhớ")
                }
                BookLines(sentences: range, units: units, reading: reading, accent: toRemember ? .honey : accent, roomy: roomy, selected: touched?.id, onTap: tap)
            }
        } extraPage: { index, roomy in
            ScenarioCard(scenario: lesson.scenarios[index], voice: voice, roomy: roomy)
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
        let marks = model.audio.timings(of: lesson.audioKey)
        let panels = lesson.panels.map { panel in
            ReadingPages.Section(lines: panel.lines, marks: marks.filter { $0.kind == "panel" && $0.number == panel.step })
        }
        text = ReadingPages(sections: panels + [.init(lines: [lesson.takeaway], marks: marks.filter { $0.kind == "takeaway" })], maxWords: wordsPerPage)
        units = model.wordUnits(of: text, targetRimes: lesson.targetRimes)
    }

    private func tap(_ unit: WordUnit) {
        narrator.interrupt()
        voice.hush()
        model.haptics.tick()
        touched = unit
        Task { await model.saySpelled(unit.cleanWord) }
    }
}
