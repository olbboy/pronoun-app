import Foundation
import JavaScriptCore

/// The SGK phonics engine, shared with the web app.
///
/// It runs the bundled `packages/phonics-engine` (one JavaScript file built by
/// `scripts/native-engine-bundle.mjs`) in JavaScriptCore, so the spelling rules and the
/// curriculum exist once. Callers only see Swift value types.
public final class PhonicsEngine: Sendable {
    public enum EngineError: Error, Equatable {
        case bundleMissing
        case javaScript(String)
        case decoding(String)
    }

    /// Everything the engine knows that does not depend on input, read once at start.
    public struct Catalog: Decodable, Sendable {
        public let stages: [LearningStage]
        public let sgkLessons: [SgkFullLesson]
        public let sgkMicroLessons: [MicroLesson]
        public let sgkSections: [SgkSection]
        public let letters: [LetterEntry]
        public let digraphs: [DigraphEntry]
        public let tones: [ToneEntry]
        public let rimes: [RimeEntry]
        public let words: [WordItem]
        public let readingPassages: [ReadingPassage]
        public let storyTales: [StoryTale]
        public let moralLessons: [MoralLesson]
        public let synthesisMatrices: [SynthesisMatrix]
        public let spellingDrills: [SpellingDrillSet]
        public let poems: [Poem]
        public let poemBeds: [PoemBed]
        public let oldPoemBooks: [OldPoemBook]
        public let tonePlaygroundBases: [String]
        public let tonePlaygroundExtra: [TonePlaygroundSyllable]
    }

    public let catalog: Catalog
    private let runtime: Runtime
    private let lessonsById: [String: MicroLesson]

    public init() throws {
        guard let url = Bundle.module.url(forResource: "phonics-engine", withExtension: "js"),
              let source = try? String(contentsOf: url, encoding: .utf8)
        else { throw EngineError.bundleMissing }
        runtime = try Runtime(source: source)
        catalog = try runtime.decode(Catalog.self, from: """
        (function () {
          var E = VanVuiEngine;
          return JSON.stringify({
            stages: E.getCurriculumStages(),
            sgkLessons: E.getSgkFullLessons(),
            sgkMicroLessons: E.getSgkFullLessons().map(function (lesson) { return E.toMicroLesson(lesson); }),
            sgkSections: E.getSgkSections(),
            letters: E.getLetterCatalog(),
            digraphs: E.getDigraphCatalog(),
            tones: E.getToneCatalog(),
            rimes: E.getRimeCatalog(),
            words: E.WORD_BANK,
            readingPassages: E.getReadingPassages(),
            storyTales: E.getStoryTales(),
            moralLessons: E.getMoralLessons(),
            synthesisMatrices: E.getSynthesisMatrices(),
            spellingDrills: E.getSpellingDrills(),
            poems: E.POEMS,
            poemBeds: E.POEM_BEDS,
            oldPoemBooks: E.OLD_POEM_BOOKS,
            tonePlaygroundBases: E.TONE_PLAYGROUND_BASES,
            tonePlaygroundExtra: E.getTonePlaygroundExtraSyllables()
          });
        })()
        """)
        let all = catalog.stages.flatMap(\.lessons) + catalog.sgkMicroLessons
        lessonsById = Dictionary(all.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
    }

    // MARK: Curriculum

    public func lessons(for track: CurriculumTrack) -> [MicroLesson] {
        switch track {
        case .preschool: catalog.stages.flatMap(\.lessons)
        case .sgkFull: catalog.sgkMicroLessons
        }
    }

    public func lesson(id: String) -> MicroLesson? { lessonsById[id] }

    public func exercises(forLessonId lessonId: String, ageBand: AgeBand) throws -> [Exercise] {
        try runtime.call("generateLessonExercises", [lessonId, ageBand.rawValue])
    }

    public func reviewMatrix(forSgkLessonId id: String) throws -> SynthesisMatrix? {
        guard let lesson = catalog.sgkLessons.first(where: { $0.id == id }) else { return nil }
        return try runtime.call("buildDynamicReviewMatrix", [lesson])
    }

    // MARK: Spelling

    public func spell(_ word: String) throws -> SyllableSpelling {
        try runtime.call("spellSyllable", [word])
    }

    public func blend(onset: String?, rime: String, tone: ToneId) throws -> BlendResult {
        try runtime.call("blendSyllable", [onset, rime, tone.rawValue])
    }

    public func applyTone(_ tone: ToneId, to tonelessSyllable: String) throws -> String {
        try runtime.call("applyToneToSyllable", [tonelessSyllable, tone.rawValue])
    }

    public func stripTone(_ word: String) throws -> StrippedTone {
        try runtime.call("stripTone", [word])
    }

    public func tokenize(line: String, targetRimes: [String] = []) throws -> [LineToken] {
        try runtime.call("tokenizeVietnameseLine", [line, targetRimes])
    }

    // MARK: Audio keys

    public func spellAudioKey(forWord word: String) throws -> String? {
        try runtime.call("getSpellAudioKeyForWord", [word])
    }

    public func rimeAudioKey(for rime: String) throws -> String {
        try runtime.call("getRimeAudioKey", [rime])
    }

    // MARK: Spaced repetition

    public func nextMastery(
        current: MasteryState?,
        itemKey: String,
        itemType: MasteryItemType,
        correct: Bool,
        nowISO: String
    ) throws -> MasteryState {
        try runtime.call("computeNextMastery", [current, itemKey, itemType.rawValue, correct, nowISO])
    }

    /// Runs a script that must evaluate to a string. Tests use it to prove failures surface.
    func evaluate(_ script: String) throws -> String {
        try runtime.evaluate(script)
    }
}

/// Owns the JavaScript context. `JSContext` is not `Sendable`, so every use goes through one lock.
private final class Runtime: @unchecked Sendable {
    private let context: JSContext
    private let lock = NSLock()
    private var pendingException: String?

    init(source: String) throws {
        guard let context = JSContext() else { throw PhonicsEngine.EngineError.javaScript("no context") }
        self.context = context
        context.exceptionHandler = { [weak self] _, exception in
            self?.pendingException = exception?.toString() ?? "unknown JavaScript error"
        }
        context.evaluateScript(source)
        if let message = pendingException { throw PhonicsEngine.EngineError.javaScript(message) }
    }

    func evaluate(_ script: String) throws -> String {
        lock.lock()
        defer { lock.unlock() }
        pendingException = nil
        let value = context.evaluateScript(script)
        if let message = pendingException {
            pendingException = nil
            throw PhonicsEngine.EngineError.javaScript(message)
        }
        guard let value, value.isString, let text = value.toString() else {
            throw PhonicsEngine.EngineError.javaScript("script did not return a string")
        }
        return text
    }

    func decode<T: Decodable>(_ type: T.Type, from script: String) throws -> T {
        let json = try evaluate(script)
        do {
            return try JSONDecoder().decode(T.self, from: Data(json.utf8))
        } catch {
            throw PhonicsEngine.EngineError.decoding(String(describing: error))
        }
    }

    /// Calls an exported engine function. Arguments travel as JSON text, never as script source.
    func call<T: Decodable>(_ function: String, _ arguments: [(any Encodable)?]) throws -> T {
        let encoder = JSONEncoder()
        let parts = try arguments.map { argument -> String in
            guard let argument else { return "null" }
            return String(decoding: try encoder.encode(argument), as: UTF8.self)
        }
        let argumentsJSON = "[" + parts.joined(separator: ",") + "]"
        let literal = String(decoding: try encoder.encode(argumentsJSON), as: UTF8.self)
        return try decode(T.self, from: """
        (function () {
          var result = VanVuiEngine.\(function).apply(null, JSON.parse(\(literal)));
          return JSON.stringify(result === undefined ? null : result);
        })()
        """)
    }
}
