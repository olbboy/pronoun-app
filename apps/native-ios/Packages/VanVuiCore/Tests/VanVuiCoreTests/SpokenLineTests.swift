import Foundation
import Testing
@testable import VanVuiCore

/// Builds each text the way the views do and asks for its recording, so a changed sentence breaks
/// this test and does not bring the system voice back into a lesson.
@Suite("SpokenLineIndex: the teacher says every question, answer and reason")
struct SpokenLineTests {
    static let linesRoot = ClipCatalogTests.repositoryRoot.appending(path: "apps/native-ios/Lines")

    let engine: PhonicsEngine
    let index: SpokenLineIndex

    init() throws {
        engine = try PhonicsEngine()
        index = try SpokenLineIndex(indexData: Data(contentsOf: Self.linesRoot.appending(path: "lines.json")))
    }

    private func expectRecorded(_ texts: [String], sourceLocation: SourceLocation = #_sourceLocation) {
        #expect(!texts.isEmpty, sourceLocation: sourceLocation)
        for text in texts {
            for region in VoiceRegion.allCases {
                #expect(index.relativePath(for: text, region: region) != nil, "\(text)", sourceLocation: sourceLocation)
            }
        }
    }

    private func texts(of question: ReadingQuestion) -> [String] {
        let options = question.options ?? []
        return [question.prompt, question.hint] + options.map(\.label) + options.filter(\.correct).map(\.explanation)
    }

    @Test func passagesAndStories() {
        expectRecorded(engine.catalog.readingPassages.flatMap(\.questions).flatMap(texts))
        expectRecorded(engine.catalog.storyTales.flatMap(\.questions).flatMap(texts))
        expectRecorded(engine.catalog.storyTales.flatMap(\.glossary).map { "\($0.word). \($0.meaning)" })
        expectRecorded(["Bé chạm vào một từ khó để nghe nghĩa nhé!"])
    }

    @Test func moralLessonsAndDrills() {
        expectRecorded(engine.catalog.moralLessons.flatMap(\.scenarios).flatMap { [$0.situation, $0.feedback] })
        expectRecorded(["Nên.", "Hay không nên?"])
        expectRecorded(engine.catalog.spellingDrills.flatMap { [$0.ruleHint] + $0.items.flatMap { [$0.fullWord, $0.explanation] } })
    }

    @Test func tonesAndNewWords() {
        expectRecorded(engine.catalog.tones.map { "\($0.metaphor). \($0.kidAction)." })
        expectRecorded(engine.catalog.words.map { "\($0.sentence). \($0.meaning)" })
    }

    @Test func everyRuleOfTheBlendingTable() throws {
        let onsets = engine.catalog.letters.map(\.letter) + engine.catalog.digraphs.map(\.digraph)
        var rules: Set<String> = []
        for rime in engine.catalog.rimes.map(\.rime) {
            for onset in onsets {
                switch try engine.blend(onset: onset, rime: rime, tone: .ngang) {
                case let .valid(_, _, fix): if let fix { rules.insert(fix.kidExplanation) }
                case let .invalid(_, hint, _): rules.insert(hint)
                }
            }
        }
        #expect(rules.count > 20)
        expectRecorded(Array(rules))
    }

    @Test func everyWordAChildCanTapInABook() throws {
        let catalog = engine.catalog
        let lines = catalog.readingPassages.flatMap(\.lines)
            + catalog.storyTales.flatMap { $0.chapters.flatMap(\.paragraphs) + [$0.moral] }
            + catalog.moralLessons.flatMap { $0.panels.flatMap(\.lines) + [$0.takeaway] }
        let words = Set(try lines.flatMap { try engine.tokenize(line: $0) }.compactMap(\.cleanWord))
        #expect(words.count > 1500)
        expectRecorded(try words.filter { try engine.spellAudioKey(forWord: $0) == nil }.map { try engine.spell($0).ttsText })
    }

    @Test func aPhraseReadWordByWordFindsItsRecording() {
        // "Cái," in a phrase is the tiếng "cái" of the index.
        #expect(index.relativePath(for: "Cái,", region: .north) == index.relativePath(for: "cái", region: .north))
        #expect(index.relativePath(for: "không có câu này", region: .north) == nil)
    }

    @Test func everyListedRecordingIsInTheAppFolder() {
        for text in index.texts {
            for region in VoiceRegion.allCases {
                let path = index.relativePath(for: text, region: region) ?? ""
                #expect(FileManager.default.fileExists(atPath: Self.linesRoot.appending(path: path).path), "\(text)")
            }
        }
    }
}
