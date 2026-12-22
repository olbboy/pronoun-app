import Foundation
import Testing
@testable import VanVuiCore

@Suite("Progress: what the child did is kept and counted")
struct ProgressTests {
    static let utc: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Asia/Saigon")!
        return calendar
    }()

    static func date(_ iso: String) -> Date {
        ISO8601DateFormatter().date(from: iso)!
    }

    @Test func starsFollowTheWebRule() {
        #expect(LessonScore.stars(mistakes: 0) == 3)
        #expect(LessonScore.stars(mistakes: 1) == 2)
        #expect(LessonScore.stars(mistakes: 2) == 2)
        #expect(LessonScore.stars(mistakes: 3) == 1)
        #expect(LessonScore.stars(mistakes: 9) == 1)
    }

    @Test func accuracyNeverDropsBelowSixty() {
        #expect(LessonScore.accuracyPercent(exerciseCount: 6, mistakes: 0) == 100)
        #expect(LessonScore.accuracyPercent(exerciseCount: 6, mistakes: 1) == 83)
        #expect(LessonScore.accuracyPercent(exerciseCount: 6, mistakes: 8) == 60)
        #expect(LessonScore.accuracyPercent(exerciseCount: 0, mistakes: 0) == 100)
    }

    @Test func aFinishedLessonKeepsItsBestStars() {
        var state = ProgressState()
        state.recordLesson(id: "stage-1-1", stars: 2, accuracyPercent: 83, durationSeconds: 90, words: ["ba"], at: Self.date("2026-12-22T02:00:00Z"))
        state.recordLesson(id: "stage-1-1", stars: 1, accuracyPercent: 60, durationSeconds: 90, words: ["ba"], at: Self.date("2026-12-22T03:00:00Z"))
        #expect(state.completedLessons["stage-1-1"] == 2)
        state.recordLesson(id: "stage-1-1", stars: 3, accuracyPercent: 100, durationSeconds: 90, words: ["ba"], at: Self.date("2026-12-22T04:00:00Z"))
        #expect(state.completedLessons["stage-1-1"] == 3)
        #expect(state.sessions.count == 3)
        #expect(state.totalStars == 3)
    }

    @Test func sessionsAreCappedSoTheFileStaysSmall() {
        var state = ProgressState()
        for index in 0..<230 {
            state.recordLesson(id: "l\(index)", stars: 3, accuracyPercent: 100, durationSeconds: 30, words: [], at: Self.date("2026-12-22T02:00:00Z"))
        }
        #expect(state.sessions.count == ProgressState.sessionLimit)
        #expect(state.sessions.last?.lessonId == "l229")
        #expect(state.completedLessons.count == 230)
    }

    @Test func streakCountsConsecutiveDaysEndingTodayOrYesterday() {
        var state = ProgressState()
        #expect(state.streakDays(asOf: Self.date("2026-12-22T05:00:00Z"), calendar: Self.utc) == 0)
        for day in ["2026-12-19T03:00:00Z", "2026-12-20T03:00:00Z", "2026-12-21T03:00:00Z"] {
            state.recordLesson(id: "a", stars: 3, accuracyPercent: 100, durationSeconds: 60, words: [], at: Self.date(day))
        }
        #expect(state.streakDays(asOf: Self.date("2026-12-21T12:00:00Z"), calendar: Self.utc) == 3)
        #expect(state.streakDays(asOf: Self.date("2026-12-22T05:00:00Z"), calendar: Self.utc) == 3, "yesterday still holds the streak")
        #expect(state.streakDays(asOf: Self.date("2026-12-23T05:00:00Z"), calendar: Self.utc) == 0, "a skipped day ends it")
    }

    @Test func minutesPlayedTodayOnlyCountToday() {
        var state = ProgressState()
        state.recordLesson(id: "a", stars: 3, accuracyPercent: 100, durationSeconds: 300, words: [], at: Self.date("2026-12-21T03:00:00Z"))
        state.recordLesson(id: "b", stars: 3, accuracyPercent: 100, durationSeconds: 420, words: [], at: Self.date("2026-12-22T03:00:00Z"))
        #expect(state.minutesPlayed(on: Self.date("2026-12-22T09:00:00Z"), calendar: Self.utc) == 7)
    }

    @Test func theNextLessonIsTheFirstUnfinishedOne() {
        var state = ProgressState()
        let ids = ["stage-1-1", "stage-1-2", "stage-1-3"]
        #expect(state.nextLessonId(in: ids) == "stage-1-1")
        state.recordLesson(id: "stage-1-1", stars: 3, accuracyPercent: 100, durationSeconds: 60, words: [], at: .now)
        #expect(state.nextLessonId(in: ids) == "stage-1-2")
        state.recordLesson(id: "stage-1-2", stars: 1, accuracyPercent: 60, durationSeconds: 60, words: [], at: .now)
        state.recordLesson(id: "stage-1-3", stars: 1, accuracyPercent: 60, durationSeconds: 60, words: [], at: .now)
        #expect(state.nextLessonId(in: ids) == nil)
    }

    @Test func aChildProfileKeepsTheAgeInRange() {
        #expect(ChildProfile(name: "  Na ", age: 2, avatar: "ga-nang").age == 3)
        #expect(ChildProfile(name: "  Na ", age: 9, avatar: "ga-nang").age == 6)
        #expect(ChildProfile(name: "  Na ", age: 4, avatar: "ga-nang").name == "Na")
        #expect(ChildProfile(name: "", age: 4, avatar: "ga-nang").name == "Bé")
        #expect(ChildProfile(name: "Na", age: 3, avatar: "x").ageBand == .threeToFour)
        #expect(ChildProfile(name: "Na", age: 4, avatar: "x").ageBand == .fourToFive)
        #expect(ChildProfile(name: "Na", age: 6, avatar: "x").ageBand == .fiveToSix)
    }
}

@Suite("ProgressStorage: the file on disk survives crashes and bad data")
struct ProgressStorageTests {
    func temporaryFile() -> URL {
        FileManager.default.temporaryDirectory.appending(path: "vanvui-tests-\(UUID().uuidString)").appending(path: "progress.json")
    }

    @Test func aFirstRunStartsEmpty() throws {
        let storage = ProgressStorage(fileURL: temporaryFile())
        #expect(try storage.load() == ProgressState())
    }

    @Test func whatIsSavedComesBack() throws {
        let storage = ProgressStorage(fileURL: temporaryFile())
        var state = ProgressState()
        state.profile = ChildProfile(name: "Na", age: 4, avatar: "ga-nang")
        state.track = .sgkFull
        state.settings.teacherRegion = .south
        state.recordLesson(id: "stage-1-1", stars: 3, accuracyPercent: 100, durationSeconds: 80, words: ["ba", "bà"], at: Date(timeIntervalSince1970: 1_800_000_000))
        try storage.save(state)
        #expect(try storage.load() == state)
    }

    @Test func aBrokenFileFallsBackToTheLastGoodCopy() throws {
        let url = temporaryFile()
        let storage = ProgressStorage(fileURL: url)
        var state = ProgressState()
        state.profile = ChildProfile(name: "Na", age: 4, avatar: "ga-nang")
        try storage.save(state)
        state.recordLesson(id: "stage-1-1", stars: 3, accuracyPercent: 100, durationSeconds: 80, words: [], at: .now)
        try storage.save(state)
        try Data("{ not json".utf8).write(to: url)
        let recovered = try storage.load()
        #expect(recovered.profile?.name == "Na")
    }

    @Test func aBrokenFileWithNoCopyIsReportedNotSilentlyErased() throws {
        let url = temporaryFile()
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try Data("{ not json".utf8).write(to: url)
        let storage = ProgressStorage(fileURL: url)
        #expect(throws: ProgressStorage.StorageError.self) { try storage.load() }
        #expect(FileManager.default.fileExists(atPath: url.path), "the unreadable file is kept for recovery")
    }

    @Test func aFileFromANewerVersionIsNotOverwritten() throws {
        let url = temporaryFile()
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try Data(#"{"schemaVersion": 99}"#.utf8).write(to: url)
        #expect(throws: ProgressStorage.StorageError.self) { try ProgressStorage(fileURL: url).load() }
    }
}
