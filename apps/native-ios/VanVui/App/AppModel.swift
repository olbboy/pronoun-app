import Foundation
import Observation
import SwiftUI
import VanVuiCore

/// Where the child can go from the village.
enum Route: Hashable {
    case lesson(String)
    case letterGarden
    case blendLab
    case toneGarden
    case reading
    case discover
    case poemField
    case poem(String)
    case parents
}

/// What the app was asked to show at launch. Used by QA runs to open a screen directly:
/// `-seed learner -route toneGarden`. Seeded runs never touch the real progress file.
struct LaunchOptions {
    enum Seed: String { case fresh, start, learner, tired, almost, milestone }

    var seed: Seed?
    var route: Route?
    /// Shows the village just before the last lesson, so a QA run sees the walk that follows it.
    var replaysLastWalk = false

    /// The page a book opens on: `-page 3` in a QA run, the first one otherwise.
    static var bookPage: Int {
        #if DEBUG
        let arguments = ProcessInfo.processInfo.arguments
        if let index = arguments.firstIndex(of: "-page"), index + 1 < arguments.count { return Int(arguments[index + 1]) ?? 0 }
        #endif
        return 0
    }

    /// The way a poem opens on: `-way nho` in a QA run.
    static var poemWay: String? {
        #if DEBUG
        let arguments = ProcessInfo.processInfo.arguments
        if let index = arguments.firstIndex(of: "-way"), index + 1 < arguments.count { return arguments[index + 1] }
        #endif
        return nil
    }

    init(arguments: [String] = ProcessInfo.processInfo.arguments) {
        func value(after flag: String) -> String? {
            guard let index = arguments.firstIndex(of: flag), index + 1 < arguments.count else { return nil }
            return arguments[index + 1]
        }
        seed = value(after: "-seed").flatMap(Seed.init(rawValue:))
        replaysLastWalk = arguments.contains("-walk")
        if let name = value(after: "-route") {
            if name.hasPrefix("lesson:") {
                route = .lesson(String(name.dropFirst("lesson:".count)))
            } else if name.hasPrefix("poem:") {
                route = .poem(String(name.dropFirst("poem:".count)))
            } else {
                route = ["letterGarden": .letterGarden, "blendLab": .blendLab, "toneGarden": .toneGarden,
                         "reading": .reading, "discover": .discover, "poemField": .poemField, "parents": .parents][name]
            }
        }
    }
}

/// The one shared model: the phonics engine, the child's progress, sound, touch feedback and navigation.
@Observable
final class AppModel {
    let engine: PhonicsEngine
    let audio: AudioService
    let haptics = Haptics()
    let tilt = TiltProvider()

    /// The tiếng the blending table offers; nil only when the file is missing from the app.
    @ObservationIgnored let blends: BlendTable?

    private(set) var progress: ProgressState
    var path: [Route] = []
    /// The child has been told once, this session, that today's play time is used up.
    var restReminderDismissed = false
    /// Set when the saved progress could not be read; the file is then left untouched.
    private(set) var storageProblem: String?

    /// Instructions already spoken since the app opened: each is said once, then only on request.
    @ObservationIgnored private var heardGuides: Set<GuideLine> = []
    @ObservationIgnored private var storage: ProgressStorage?
    /// A QA run on made-up progress: the real file is neither read nor touched.
    @ObservationIgnored private let isSeeded: Bool
    @ObservationIgnored let replaysLastWalk: Bool
    @ObservationIgnored private var saveTask: Task<Void, Never>?

    init(launch: LaunchOptions = LaunchOptions()) throws {
        engine = try PhonicsEngine()
        let manifest = try? Data(contentsOf: Bundle.main.bundleURL.appending(path: "audio/manifest.json"))
        let lines = try? Data(contentsOf: Bundle.main.bundleURL.appending(path: "Lines/lines.json"))
        audio = AudioService(
            clips: manifest.flatMap { try? ClipCatalog(manifestData: $0) },
            lines: lines.flatMap { try? SpokenLineIndex(indexData: $0) }
        )

        blends = (try? Data(contentsOf: Bundle.main.bundleURL.appending(path: "Lines/blends.json"))).flatMap { try? BlendTable(tableData: $0) }

        isSeeded = launch.seed != nil
        replaysLastWalk = launch.replaysLastWalk
        if let seed = launch.seed {
            storage = nil
            progress = AppModel.seededProgress(seed, engine: engine)
        } else {
            let storage = try? ProgressStorage(fileURL: ProgressStorage.defaultFileURL())
            do {
                progress = try storage?.load() ?? ProgressState()
                self.storage = storage
            } catch ProgressStorage.StorageError.unreadable {
                // A damaged file (and damaged backup) would otherwise block saving for good.
                // It is moved aside untouched, never overwritten, and a fresh file takes its place.
                progress = ProgressState()
                if let url = try? ProgressStorage.defaultFileURL(),
                   (try? FileManager.default.moveItem(at: url, to: url.appendingPathExtension("corrupt-\(Int(Date().timeIntervalSince1970))"))) != nil {
                    self.storage = storage
                    storageProblem = "Tiến độ cũ bị hỏng nên đã được cất riêng. Ứng dụng bắt đầu ghi lại từ đầu."
                } else {
                    self.storage = nil
                    storageProblem = "Không đọc được tiến độ đã lưu. Tiến độ của lần mở này sẽ không được ghi."
                }
            } catch {
                // Written by a newer version: never write over it, that version can still open it.
                progress = ProgressState()
                self.storage = nil
                storageProblem = "Tiến độ được lưu bởi bản mới hơn. Tiến độ của lần mở này sẽ không được ghi."
            }
        }
        applySettings()
        if let route = launch.route, progress.profile != nil { path = [route] }
    }

    // MARK: Progress

    /// The parents asked for everything to go: the progress file, its backup and any copy set
    /// aside as damaged leave the device now, not at the next save.
    func eraseEverything() {
        saveTask?.cancel()
        progress = ProgressState()
        applySettings()
        guard !isSeeded, let url = try? ProgressStorage.defaultFileURL() else { return }
        let files = FileManager.default
        let folder = url.deletingLastPathComponent()
        for name in (try? files.contentsOfDirectory(atPath: folder.path)) ?? [] where name.hasPrefix(url.lastPathComponent) {
            try? files.removeItem(at: folder.appending(path: name))
        }
        storage = ProgressStorage(fileURL: url)
        storageProblem = nil
    }

    func update(_ change: (inout ProgressState) -> Void) {
        change(&progress)
        applySettings()
        saveTask?.cancel()
        guard let storage else { return }
        let snapshot = progress
        saveTask = Task {
            try? await Task.sleep(for: .milliseconds(250))
            guard !Task.isCancelled else { return }
            try? storage.save(snapshot)
        }
    }

    /// Writes at once; called when the app goes to the background.
    func saveNow() {
        saveTask?.cancel()
        try? storage?.save(progress)
    }

    private func applySettings() {
        audio.settings = progress.settings
        haptics.enabled = progress.settings.hapticsEnabled
    }

    /// Today's play time has reached the limit the parents set. The app suggests a rest; it never locks.
    var suggestsRest: Bool {
        !restReminderDismissed && progress.minutesPlayed(on: .now) >= progress.settings.dailyLimitMinutes
    }

    var ageBand: AgeBand { progress.profile?.ageBand ?? .fourToFive }
    var lessons: [MicroLesson] { engine.lessons(for: progress.track) }
    var nextLesson: MicroLesson? {
        let lessons = lessons
        let id = progress.nextLessonId(in: lessons.map(\.id))
        return lessons.first { $0.id == id } ?? lessons.last
    }

    struct Practiced {
        let key: String
        let type: MasteryItemType
        let correct: Bool
    }

    /// Records a finished lesson and moves each practised item through its Leitner box.
    @discardableResult
    func completeLesson(_ lesson: MicroLesson, exerciseCount: Int, mistakes: Int, seconds: Int, practiced: [Practiced]) -> Int {
        let stars = LessonScore.stars(mistakes: mistakes)
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let now = formatter.string(from: .now)
        update { state in
            state.recordLesson(
                id: lesson.id, stars: stars,
                accuracyPercent: LessonScore.accuracyPercent(exerciseCount: exerciseCount, mistakes: mistakes),
                durationSeconds: seconds, words: lesson.targetWords, at: .now
            )
            for item in practiced {
                if let next = try? engine.nextMastery(current: state.mastery[item.key], itemKey: item.key, itemType: item.type, correct: item.correct, nowISO: now) {
                    state.mastery[item.key] = next
                }
            }
        }
        return stars
    }

    // MARK: Speaking

    /// The recorded clip for a letter, digraph, rime or word of the word bank, if there is one.
    func audioKey(for text: String) -> String? {
        let catalog = engine.catalog
        let lowered = text.lowercased()
        if let letter = catalog.letters.first(where: { $0.letter == lowered }) { return "letters/\(letter.id)" }
        if let digraph = catalog.digraphs.first(where: { $0.digraph == lowered }) { return "digraphs/\(digraph.id)" }
        if let word = catalog.words.first(where: { $0.word == lowered }) { return "words/\(word.slug)" }
        if catalog.rimes.contains(where: { $0.rime == lowered }), let key = try? engine.rimeAudioKey(for: lowered) { return key }
        return nil
    }

    /// Speaks a page's instruction the first time that kind of page opens.
    /// Returns false when something else took the voice, so the caller must not talk over it.
    @discardableResult
    func guide(_ line: GuideLine) async -> Bool {
        guard !heardGuides.contains(line) else { return true }
        // Let the praise of the page before finish.
        while audio.isSpeaking {
            try? await Task.sleep(for: .milliseconds(150))
            guard !Task.isCancelled else { return false }
        }
        heardGuides.insert(line)
        return await audio.speak(line.clipKey)
    }

    /// Says a letter, sound or word: the recording when there is one, the system voice otherwise.
    func say(_ text: String) async {
        let key = audioKey(for: text).flatMap { audio.hasClip($0) ? $0 : nil }
        await audio.speak(key, fallback: text)
    }

    /// Spells a word aloud the SGK way ("bờ a ba huyền bà").
    func saySpelled(_ word: String) async {
        let key = (try? engine.spellAudioKey(forWord: word)).flatMap { $0 }.flatMap { audio.hasClip($0) ? $0 : nil }
        await audio.speak(key, fallback: (try? engine.spell(word))?.ttsText ?? word)
    }

    /// How long `saySpelled` takes when it has a recording, to light the steps in time with it.
    func spellingDuration(_ spelling: SyllableSpelling) -> Double? {
        let key = (try? engine.spellAudioKey(forWord: spelling.raw)).flatMap { $0 }
        return key.flatMap { audio.duration(of: $0) } ?? audio.duration(ofLine: spelling.ttsText)
    }

    // MARK: Seeds for QA

    private static func seededProgress(_ seed: LaunchOptions.Seed, engine: PhonicsEngine) -> ProgressState {
        var state = ProgressState()
        guard seed != .fresh else { return state }
        state.profile = ChildProfile(name: "Na", age: 4, avatar: "mascot-ga-nang")
        // `milestone` has just finished the first stage; `almost` has one lesson of it left.
        let finished = switch seed { case .start: 0; case .almost: 3; case .milestone: 4; default: 5 }
        let calendar = Calendar.current
        for (index, lesson) in engine.lessons(for: .preschool).prefix(finished).enumerated() {
            let day = calendar.date(byAdding: .day, value: -(4 - index), to: .now) ?? .now
            state.recordLesson(id: lesson.id, stars: index % 3 == 1 ? 2 : 3, accuracyPercent: 92, durationSeconds: 190, words: lesson.targetWords, at: day)
        }
        // A spread of mastery levels, so the garden shows flowers at every stage of opening.
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let now = formatter.string(from: .now)
        for (index, letter) in ["a", "b", "c", "o", "ô", "ơ", "e", "ê", "d", "đ"].enumerated() {
            for _ in 0..<(1 + index % 5) {
                if let next = try? engine.nextMastery(current: state.mastery[letter], itemKey: letter, itemType: .letter, correct: true, nowISO: now) {
                    state.mastery[letter] = next
                }
            }
        }
        if seed == .tired, let lesson = engine.lessons(for: .preschool).dropFirst(5).first {
            state.recordLesson(id: lesson.id, stars: 3, accuracyPercent: 100, durationSeconds: 16 * 60, words: lesson.targetWords, at: .now)
        }
        // One bow short of flying, to see the kite's reward after a single game of "Nhớ thơ".
        if seed == .almost { [PoemWay.nghe, .nhip].forEach { state.finish($0, of: "trong-dam") } }
        return state
    }
}
