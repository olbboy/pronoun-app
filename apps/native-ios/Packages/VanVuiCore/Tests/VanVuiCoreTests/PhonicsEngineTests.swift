import Foundation
import Testing
@testable import VanVuiCore

/// Expected values come from running the TypeScript engine itself on 22/12/2026
/// (plans/261222-1142-native-ios-app/spikes/spike-results.md).
@Suite("PhonicsEngine: the SGK rules reach Swift unchanged")
struct PhonicsEngineTests {
    let engine: PhonicsEngine

    init() throws {
        engine = try PhonicsEngine()
    }

    @Test func catalogsCarryTheWholeCurriculum() {
        let catalog = engine.catalog
        #expect(catalog.stages.count == 6)
        #expect(catalog.stages.map(\.lessons.count) == [4, 4, 4, 4, 4, 3])
        #expect(catalog.sgkLessons.count == 125)
        #expect(catalog.sgkMicroLessons.count == 125)
        #expect(catalog.letters.count == 29)
        #expect(catalog.rimes.count == 153)
        #expect(catalog.tones.map(\.id) == [.ngang, .huyen, .sac, .hoi, .nga, .nang])
        #expect(catalog.storyTales.count == 34)
        #expect(catalog.tonePlaygroundBases == ["ba", "ma", "ca", "bo", "co", "la", "me"])
    }

    @Test func lessonsOfEachTrack() {
        #expect(engine.lessons(for: .preschool).count == 23)
        #expect(engine.lessons(for: .preschool).first?.id == "stage-1-1")
        #expect(engine.lessons(for: .sgkFull).count == 125)
        #expect(engine.lesson(id: "stage-1-1")?.title == "Âm a · bờ · cờ")
        #expect(engine.lesson(id: "khong-co") == nil)
    }

    @Test func spellsASyllableTheSgkWay() throws {
        let spelling = try engine.spell("nghiêng")
        #expect(spelling.onset == "ngh")
        #expect(spelling.onsetPhonetic == "ngờ")
        #expect(spelling.rime == "iêng")
        #expect(spelling.tone == .ngang)
        #expect(spelling.steps.last?.kind == .finalWord)
    }

    @Test func blendingAppliesTheCKRule() throws {
        guard case let .valid(word, spelling, autoFixed) = try engine.blend(onset: "c", rime: "e", tone: .ngang) else {
            Issue.record("c + e must blend into a valid syllable")
            return
        }
        #expect(word == "ke")
        #expect(spelling.onset == "k")
        #expect(autoFixed?.ruleCode == "c_to_k")
    }

    @Test func blendingRejectsACheckedRimeWithAFlatTone() throws {
        guard case let .invalid(reason, kidHint, suggestedTone) = try engine.blend(onset: "b", rime: "at", tone: .huyen) else {
            Issue.record("b + at + huyền is not a Vietnamese syllable")
            return
        }
        #expect(reason == "checked_rime_invalid_tone")
        #expect(suggestedTone == .sac)
        #expect(!kidHint.isEmpty)
    }

    @Test func tonesAreAppliedAndStripped() throws {
        #expect(try engine.applyTone(.huyen, to: "ba") == "bà")
        let stripped = try engine.stripTone("bà")
        #expect(stripped.base == "ba")
        #expect(stripped.tone == .huyen)
    }

    @Test func everyLessonOfBothTracksYieldsExercisesSwiftCanRead() throws {
        var kinds: [String: Int] = [:]
        for lesson in engine.lessons(for: .preschool) + engine.lessons(for: .sgkFull) {
            for age in AgeBand.allCases {
                let exercises = try engine.exercises(forLessonId: lesson.id, ageBand: age)
                #expect(!exercises.isEmpty, "\(lesson.id) \(age.rawValue)")
                for exercise in exercises { kinds[exercise.kindName, default: 0] += 1 }
            }
        }
        #expect(kinds == [
            "sgk_anchor": 348, "listen_pick": 435, "blend_build": 444, "tone_match": 444,
            "trace_letter": 339, "word_story": 444, "matrix_review": 96, "poem_reading": 9,
        ])
    }

    @Test func firstLessonRunsInTheSgkOrder() throws {
        let exercises = try engine.exercises(forLessonId: "stage-1-1", ageBand: .threeToFour)
        #expect(exercises.map(\.kindName) == ["sgk_anchor", "listen_pick", "blend_build", "tone_match", "trace_letter", "word_story"])
        guard case let .listenPick(pick) = exercises[1] else {
            Issue.record("second step is the listening game")
            return
        }
        #expect(pick.targetAudioKey == "letters/a")
        #expect(pick.targetValue == "a")
        #expect(pick.options.map(\.value) == ["a", "ă", "â"])
    }

    @Test func anUnknownLessonHasNoExercises() throws {
        #expect(try engine.exercises(forLessonId: "khong-co", ageBand: .fourToFive).isEmpty)
    }

    @Test func leitnerBoxesMoveLikeTheWebApp() throws {
        let now = "2026-12-22T04:00:00.000Z"
        let first = try engine.nextMastery(current: nil, itemKey: "letter:a", itemType: .letter, correct: true, nowISO: now)
        #expect(first.box == 2)
        #expect(first.correctCount == 1)
        #expect(first.attemptCount == 1)
        #expect(first.nextReviewAt == "2026-12-23T04:00:00.000Z")
        let second = try engine.nextMastery(current: first, itemKey: "letter:a", itemType: .letter, correct: false, nowISO: now)
        #expect(second.box == 1)
        #expect(second.attemptCount == 2)
        #expect(second.nextReviewAt == "2026-12-22T08:00:00.000Z")
    }

    @Test func aLineIsSplitIntoWordsWithTheirRimes() throws {
        let tokens = try engine.tokenize(line: "Bé và mẹ đi chợ.", targetRimes: ["e"])
        #expect(tokens.filter { $0.kind == .word }.map(\.text) == ["Bé", "và", "mẹ", "đi", "chợ"])
        #expect(tokens.first?.matchedRime == "e")
        #expect(tokens.last?.kind == .punct)
    }

    @Test func audioKeysMatchTheRecordedClips() throws {
        #expect(try engine.spellAudioKey(forWord: "ba") == "spell/ba")
        #expect(try engine.spellAudioKey(forWord: "xyz") == nil)
        #expect(try engine.rimeAudioKey(for: "iêng") == "rimes/ieeng")
    }

    @Test func aJavaScriptFailureBecomesASwiftError() {
        #expect(throws: PhonicsEngine.EngineError.self) {
            _ = try engine.evaluate("VanVuiEngine.khongCoHamNay()")
        }
    }

    @Test func theEngineAnswersFromManyThreadsAtOnce() async throws {
        let engine = self.engine
        try await withThrowingTaskGroup(of: String.self) { group in
            for word in ["ba", "bà", "cá", "nghiêng", "quả", "giếng", "khuya", "thuyền"] {
                group.addTask { try engine.spell(word).raw }
            }
            var seen: Set<String> = []
            for try await raw in group { seen.insert(raw) }
            #expect(seen.count == 8)
        }
    }
}
