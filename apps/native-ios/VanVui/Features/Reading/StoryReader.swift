import SwiftUI
import VanVuiCore

/// A told story, a few sentences to a page, turning with the voice; then the hard words and questions.
struct StoryReader: View {
    let story: StoryTale

    @Environment(AppModel.self) private var model
    @Environment(\.wordsPerPage) private var wordsPerPage
    @State private var narrator = Narrator()
    @State private var voice = QuestionVoice()
    @State private var page = LaunchOptions.bookPage
    @State private var text = ReadingPages(sections: [])
    @State private var units: [[WordUnit]] = []
    @State private var touched: WordUnit?
    @State private var word: StoryGlossaryItem?

    /// The hard words take the first page after the story, when there are any.
    private var glossaryPages: Int { story.glossary.isEmpty ? 0 : 1 }

    var body: some View {
        BookFrame(
            title: story.title, accent: .jade, audioKey: story.audioKey, text: text,
            extras: glossaryPages + story.questions.count, narrator: narrator, page: $page, sayExtra: ask
        ) {
            Illustration(key: story.illustrationKey)
        } textPage: { range, reading, roomy in
            let isMoral = text.sentences[range.lowerBound].section == story.chapters.count
            VStack(spacing: 12) {
                if isMoral {
                    Image(systemName: "heart.fill")
                        .font(.system(size: 38, weight: .bold))
                        .foregroundStyle(Palette.plum)
                        .accessibilityLabel("Bài học cho bé")
                }
                BookLines(sentences: range, units: units, reading: reading, accent: isMoral ? .plum : .jade, roomy: roomy, selected: touched?.id, onTap: tap)
            }
        } extraPage: { index, roomy in
            if index < glossaryPages {
                glossary(roomy: roomy)
            } else {
                ChoiceQuestionCard(question: story.questions[index - glossaryPages], accent: .jade, voice: voice, roomy: roomy)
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
        let marks = model.audio.timings(of: story.audioKey)
        let chapters = story.chapters.map { chapter in
            ReadingPages.Section(lines: chapter.paragraphs, marks: marks.filter { $0.kind == "chapter" && $0.number == chapter.number })
        }
        text = ReadingPages(sections: chapters + [.init(lines: [story.moral], marks: marks.filter { $0.kind == "moral" })], maxWords: wordsPerPage)
        units = model.wordUnits(of: text, targetRimes: story.targetRimes)
    }

    private func ask(_ index: Int) {
        if index < glossaryPages {
            voice.ask("Bé chạm vào một từ khó để nghe nghĩa nhé!", model: model)
        } else {
            let question = story.questions[index - glossaryPages]
            voice.ask(question.prompt, answers: question.options?.map(\.label) ?? [], model: model)
        }
    }

    private func tap(_ unit: WordUnit) {
        narrator.interrupt()
        voice.hush()
        model.haptics.tick()
        touched = unit
        Task { await model.saySpelled(unit.cleanWord) }
    }

    private func glossary(roomy: Bool) -> some View {
        VStack(spacing: 18) {
            FlowLayout(spacing: 12) {
                ForEach(story.glossary, id: \.word) { item in
                    Button {
                        model.haptics.tick()
                        word = item
                        voice.ask("\(item.word). \(item.meaning)", model: model)
                    } label: {
                        Text(item.word).font(.display(roomy ? 32 : 23, .heavy))
                    }
                    .buttonStyle(TileButtonStyle(accent: .jade, selected: word == item, minSize: 64))
                    .accessibilityLabel("Giải nghĩa \(item.word)")
                }
            }
            if let word { SilentText(text: "\(word.word): \(word.meaning)", accent: .jade) }
        }
    }
}
