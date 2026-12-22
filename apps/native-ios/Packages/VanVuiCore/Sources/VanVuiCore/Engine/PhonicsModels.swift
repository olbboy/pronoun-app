import Foundation

// Swift mirrors of packages/phonics-engine/src/types.ts. The TypeScript file is the source;
// PhonicsEngineTests decodes every catalog and every exercise, so a drifted field fails there.

public enum ToneId: String, Codable, CaseIterable, Sendable, Hashable {
    case ngang, huyen, sac, hoi, nga, nang
}

public enum PhonemeRole: String, Codable, Sendable, Hashable {
    case vowel, consonant, digraph, tone, syllable, rime
}

public enum AgeBand: String, Codable, CaseIterable, Sendable, Hashable {
    case threeToFour = "3-4"
    case fourToFive = "4-5"
    case fiveToSix = "5-6"
}

public enum CurriculumTrack: String, Codable, CaseIterable, Sendable, Hashable {
    case preschool
    case sgkFull = "sgk_full"
}

public enum AccentToken: String, Codable, CaseIterable, Sendable, Hashable {
    case coral, ocean, honey, bamboo, plum, jade
}

public struct LetterEntry: Codable, Identifiable, Hashable, Sendable {
    public let id: String
    public let letter: String
    public let uppercase: String
    public let phoneme: String
    public let isolatedSpeech: String
    public let role: PhonemeRole
    public let stage: Int
    public let exampleWord: String
    public let exampleGloss: String
    public let illustrationKey: String?
    public let traceStrokes: [String]
    public let traceStart: [Double]
}

public struct DigraphEntry: Codable, Identifiable, Hashable, Sendable {
    public let id: String
    public let digraph: String
    public let uppercase: String
    public let phoneme: String
    public let isolatedSpeech: String
    public let stage: Int
    public let exampleWord: String
    public let exampleGloss: String
    public let illustrationKey: String?
    public let orthographyNote: String?
}

public struct ToneEntry: Codable, Identifiable, Hashable, Sendable {
    public let id: ToneId
    public let name: String
    public let shortName: String
    public let symbol: String
    public let spokenName: String
    public let metaphor: String
    public let kidAction: String
    public let exampleSyllable: String
    public let contourPath: String
    public let pitchHz: [Double]
}

public struct RimeEntry: Codable, Identifiable, Hashable, Sendable {
    public let id: String
    public let rime: String
    public let family: String
    public let codaGroup: String
    public let volume: Int
    public let stage: Int
    public let isChecked: Bool
    public let isRare: Bool?
    public let sampleSentence: String?
    public let spokenRime: String
    public let displayText: String
    public let ttsText: String
    public let exampleWord: String
}

public struct SpellingStep: Codable, Hashable, Sendable {
    public enum Kind: String, Codable, Sendable, Hashable {
        case rimePart = "rime_part"
        case rimeBlend = "rime_blend"
        case onset
        case baseBlend = "base_blend"
        case tone
        case finalWord = "final_word"
    }

    public let kind: Kind
    public let text: String
    public let spoken: String
    public let role: PhonemeRole
}

public struct SyllableSpelling: Codable, Hashable, Sendable {
    public let raw: String
    public let onset: String?
    public let onsetPhonetic: String?
    public let rime: String
    public let rimeParts: [String]
    public let spokenRime: String
    public let tonelessBase: String
    public let tone: ToneId
    public let isChecked: Bool
    public let steps: [SpellingStep]
    public let displayText: String
    public let ttsText: String
    public let orthographyRule: String?
}

public struct BlendAutoFix: Codable, Hashable, Sendable {
    public let originalOnset: String
    public let fixedOnset: String
    public let ruleCode: String
    public let kidExplanation: String
}

public enum BlendResult: Decodable, Hashable, Sendable {
    case valid(word: String, spelling: SyllableSpelling, autoFixed: BlendAutoFix?)
    case invalid(reason: String, kidHint: String, suggestedTone: ToneId?)

    private enum CodingKeys: String, CodingKey {
        case valid, word, spelling, autoFixed, reason, kidHint, suggestedTone
    }

    public init(from decoder: Decoder) throws {
        let box = try decoder.container(keyedBy: CodingKeys.self)
        if try box.decode(Bool.self, forKey: .valid) {
            self = .valid(
                word: try box.decode(String.self, forKey: .word),
                spelling: try box.decode(SyllableSpelling.self, forKey: .spelling),
                autoFixed: try box.decodeIfPresent(BlendAutoFix.self, forKey: .autoFixed)
            )
        } else {
            self = .invalid(
                reason: try box.decode(String.self, forKey: .reason),
                kidHint: try box.decode(String.self, forKey: .kidHint),
                suggestedTone: try box.decodeIfPresent(ToneId.self, forKey: .suggestedTone)
            )
        }
    }
}

public struct WordItem: Codable, Hashable, Sendable, Identifiable {
    public var id: String { slug }
    public let slug: String
    public let word: String
    public let category: String
    public let meaning: String
    public let sentence: String
    public let stage: Int
    public let ageBand: AgeBand
    public let illustrationKey: String?
}

public struct AnchorLadder: Codable, Hashable, Sendable {
    public let targetToken: String
    public let phrase: String
    public let syllable: String
    public let focusUnit: String
    public let role: PhonemeRole
    public let illustrationKey: String?
    public let applicationWords: [String]
}

public struct ReadingQuestion: Codable, Hashable, Sendable, Identifiable {
    public struct Option: Codable, Hashable, Sendable {
        public let label: String
        public let correct: Bool
        public let explanation: String
        public let illustrationKey: String?
    }

    public enum Kind: String, Codable, Sendable, Hashable {
        case riddleChoice = "riddle_choice"
        case comprehension
        case phonemeHunt = "phoneme_hunt"
    }

    public let id: String
    public let kind: Kind
    public let prompt: String
    public let targetRimes: [String]?
    public let requiredCount: Int?
    public let options: [Option]?
    public let hint: String
}

public struct ReadingPassage: Codable, Hashable, Sendable, Identifiable {
    public enum Kind: String, Codable, Sendable, Hashable {
        case poem
        case dongDao = "dong_dao"
        case riddle, story
    }

    public let id: String
    public let title: String
    public let author: String?
    public let kind: Kind
    public let volume: Int
    public let week: Int?
    public let readingNumber: Int?
    public let memorize: Bool?
    public let readMore: Bool?
    public let sgkSource: String
    public let audioKey: String
    public let targetRimes: [String]
    public let lines: [String]
    public let illustrationKey: String?
    public let questions: [ReadingQuestion]
}

public struct MoralStoryPanel: Codable, Hashable, Sendable {
    public let step: Int
    public let heading: String?
    public let lines: [String]
    public let kind: String?
}

public struct MoralScenario: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let situation: String
    public let shouldDo: Bool
    public let feedback: String
}

public struct MoralLesson: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let lessonNumber: Int
    public let title: String
    public let subtitle: String
    public let theme: String
    public let themeLabel: String
    public let audioKey: String
    public let illustrationKey: String
    public let accent: AccentToken
    public let targetRimes: [String]
    public let panels: [MoralStoryPanel]
    public let takeaway: String
    public let scenarios: [MoralScenario]
}

public struct StoryChapter: Codable, Hashable, Sendable {
    public let number: Int
    public let paragraphs: [String]
}

public struct StoryGlossaryItem: Codable, Hashable, Sendable {
    public let word: String
    public let meaning: String
}

public struct StoryTale: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let storyNumber: Int
    public let title: String
    public let subtitle: String
    public let theme: String
    public let themeLabel: String
    public let audioKey: String
    public let illustrationKey: String
    public let targetRimes: [String]
    public let chapters: [StoryChapter]
    public let glossary: [StoryGlossaryItem]
    public let moral: String
    public let questions: [ReadingQuestion]
}

public struct SgkSection: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let volume: Int
    public let title: String
    public let subtitle: String
    public let lessonRange: [Int]
    public let accentToken: AccentToken
    public let description: String
}

public struct SgkFullLesson: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let lessonNumber: Int
    public let volume: Int
    public let sectionId: String
    public let pageRange: String
    public let kind: String
    public let title: String
    public let subtitle: String
    public let focusItems: [String]
    public let anchorLadders: [AnchorLadder]
    public let applicationWords: [String]
    public let readingLines: [String]?
    public let traceLetter: String
    public let reviewMatrixId: String?
    public let linkedReadingId: String?
}

public struct SpellingDrillItem: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let prompt: String
    public let blankWord: String
    public let choices: [String]
    public let answer: String
    public let fullWord: String
    public let explanation: String
}

public struct SpellingDrillSet: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let week: Int
    public let title: String
    public let sgkSource: String
    public let ruleHint: String
    public let items: [SpellingDrillItem]
}

public struct SynthesisMatrixCell: Codable, Hashable, Sendable {
    public let colKey: String
    public let label: String
    public let word: String?
    public let rime: String?
    public let audioKey: String?
}

public struct SynthesisMatrix: Codable, Hashable, Sendable, Identifiable {
    public struct Column: Codable, Hashable, Sendable {
        public let key: String
        public let label: String
    }

    public struct Row: Codable, Hashable, Sendable {
        public let key: String
        public let label: String
        public let note: String?
        public let cells: [SynthesisMatrixCell?]
    }

    public let id: String
    public let title: String
    public let subtitle: String
    public let sgkSource: String
    public let mode: String
    public let columns: [Column]
    public let rows: [Row]
}

public struct LineToken: Codable, Hashable, Sendable {
    public enum Kind: String, Codable, Sendable, Hashable { case word, punct }

    public let text: String
    public let kind: Kind
    public let cleanWord: String?
    public let matchedRime: String?
}

public struct MicroLesson: Codable, Hashable, Sendable, Identifiable {
    public let id: String
    public let stageId: Int
    public let order: Int
    public let kind: String?
    public let sgkBadge: String?
    public let title: String
    public let subtitle: String
    public let focusPhonemes: [String]
    public let targetWords: [String]
    public let traceLetter: String
    public let recommendedAges: [AgeBand]
    public let anchorLadders: [AnchorLadder]?
    public let applicationWords: [String]?
    public let readingPassageId: String?
    public let reviewMatrixId: String?
}

public struct LearningStage: Codable, Hashable, Sendable, Identifiable {
    public let id: Int
    public let slug: String
    public let volume: Int
    public let sgkReference: String
    public let title: String
    public let subtitle: String
    public let ageHint: String
    public let accentToken: AccentToken
    public let guidebookSummary: String
    public let guidebookTips: [String]
    public let lessons: [MicroLesson]
}

public enum MasteryItemType: String, Codable, Sendable, Hashable {
    case letter, digraph, tone, rime, word
}

public struct MasteryState: Codable, Hashable, Sendable {
    public let itemKey: String
    public let itemType: MasteryItemType
    public let box: Int
    public let correctCount: Int
    public let attemptCount: Int
    public let nextReviewAt: String
    public let updatedAt: String
}

public struct TonePlaygroundSyllable: Codable, Hashable, Sendable {
    public let key: String
    public let base: String
    public let toneId: ToneId
    public let word: String
    public let ttsText: String
}

public struct StrippedTone: Codable, Hashable, Sendable {
    public let base: String
    public let tone: ToneId
}

// MARK: - Exercises

public struct SgkAnchorExercise: Decodable, Hashable, Sendable {
    public struct PoemExcerpt: Decodable, Hashable, Sendable {
        public let title: String
        public let lines: [String]
        public let targetRimes: [String]
        public let audioKey: String?
    }

    public let id: String
    public let title: String
    public let sgkBadge: String
    public let ladders: [AnchorLadder]
    public let applicationWords: [String]
    public let poemExcerpt: PoemExcerpt?
}

public struct MatrixReviewExercise: Decodable, Hashable, Sendable {
    public let id: String
    public let matrix: SynthesisMatrix
    public let minExplorations: Int
}

public struct PoemReadingExercise: Decodable, Hashable, Sendable {
    public let id: String
    public let passage: ReadingPassage
}

public struct ListenPickExercise: Decodable, Hashable, Sendable {
    public struct Option: Decodable, Hashable, Sendable {
        public let value: String
        public let label: String
        public let role: PhonemeRole
        public let hint: String?
    }

    public let id: String
    public let promptText: String
    public let spokenPrompt: String
    public let targetAudioKey: String
    public let targetValue: String
    public let options: [Option]
}

public struct BlendBuildExercise: Decodable, Hashable, Sendable {
    public let id: String
    public let targetWord: String
    public let spelling: SyllableSpelling
    public let onsetOptions: [String]
    public let rimeOptions: [String]
    public let toneOptions: [ToneId]
    public let requireTone: Bool
}

public struct ToneMatchExercise: Decodable, Hashable, Sendable {
    public let id: String
    public let baseWord: String
    public let targetWord: String
    public let targetTone: ToneId
    public let toneChoices: [ToneId]
}

public struct TraceLetterExercise: Decodable, Hashable, Sendable {
    public let id: String
    public let letter: LetterEntry
}

public struct WordStoryExercise: Decodable, Hashable, Sendable {
    public let id: String
    public let wordItem: WordItem
    public let spelling: SyllableSpelling
}

/// One step of a lesson, as `generateLessonExercises` produces it.
public enum Exercise: Decodable, Hashable, Sendable, Identifiable {
    case sgkAnchor(SgkAnchorExercise)
    case matrixReview(MatrixReviewExercise)
    case poemReading(PoemReadingExercise)
    case listenPick(ListenPickExercise)
    case blendBuild(BlendBuildExercise)
    case toneMatch(ToneMatchExercise)
    case traceLetter(TraceLetterExercise)
    case wordStory(WordStoryExercise)

    private enum CodingKeys: String, CodingKey { case kind }

    public init(from decoder: Decoder) throws {
        let kind = try decoder.container(keyedBy: CodingKeys.self).decode(String.self, forKey: .kind)
        switch kind {
        case "sgk_anchor": self = .sgkAnchor(try SgkAnchorExercise(from: decoder))
        case "matrix_review": self = .matrixReview(try MatrixReviewExercise(from: decoder))
        case "poem_reading": self = .poemReading(try PoemReadingExercise(from: decoder))
        case "listen_pick": self = .listenPick(try ListenPickExercise(from: decoder))
        case "blend_build": self = .blendBuild(try BlendBuildExercise(from: decoder))
        case "tone_match": self = .toneMatch(try ToneMatchExercise(from: decoder))
        case "trace_letter": self = .traceLetter(try TraceLetterExercise(from: decoder))
        case "word_story": self = .wordStory(try WordStoryExercise(from: decoder))
        default:
            throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "Unknown exercise kind \(kind)"))
        }
    }

    public var id: String {
        switch self {
        case let .sgkAnchor(value): value.id
        case let .matrixReview(value): value.id
        case let .poemReading(value): value.id
        case let .listenPick(value): value.id
        case let .blendBuild(value): value.id
        case let .toneMatch(value): value.id
        case let .traceLetter(value): value.id
        case let .wordStory(value): value.id
        }
    }

    /// The `kind` string of the TypeScript union.
    public var kindName: String {
        switch self {
        case .sgkAnchor: "sgk_anchor"
        case .matrixReview: "matrix_review"
        case .poemReading: "poem_reading"
        case .listenPick: "listen_pick"
        case .blendBuild: "blend_build"
        case .toneMatch: "tone_match"
        case .traceLetter: "trace_letter"
        case .wordStory: "word_story"
        }
    }
}
