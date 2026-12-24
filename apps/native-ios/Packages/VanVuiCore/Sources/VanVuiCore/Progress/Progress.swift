import Foundation

public enum VoiceRegion: String, Codable, CaseIterable, Sendable, Hashable {
    case north, south
}

public struct ChildProfile: Codable, Equatable, Sendable {
    public var name: String
    public var age: Int
    public var avatar: String

    public init(name: String, age: Int, avatar: String) {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        self.name = trimmed.isEmpty ? "Bé" : trimmed
        self.age = min(6, max(3, age))
        self.avatar = avatar
    }

    public var ageBand: AgeBand {
        switch age {
        case ...3: .threeToFour
        case 4: .fourToFive
        default: .fiveToSix
        }
    }
}

public struct ParentSettings: Codable, Equatable, Sendable {
    public var dailyLimitMinutes = 15
    public var audioSpeed = 1.0
    public var teacherRegion = VoiceRegion.north
    public var praiseRegion = VoiceRegion.south
    public var showPhoneticHints = true
    public var soundEnabled = true
    public var hapticsEnabled = true
    public var tiltEnabled = true

    public init() {}

    public init(from decoder: Decoder) throws {
        let box = try decoder.container(keyedBy: CodingKeys.self)
        let fallback = ParentSettings()
        dailyLimitMinutes = try box.decodeIfPresent(Int.self, forKey: .dailyLimitMinutes) ?? fallback.dailyLimitMinutes
        audioSpeed = try box.decodeIfPresent(Double.self, forKey: .audioSpeed) ?? fallback.audioSpeed
        teacherRegion = try box.decodeIfPresent(VoiceRegion.self, forKey: .teacherRegion) ?? fallback.teacherRegion
        praiseRegion = try box.decodeIfPresent(VoiceRegion.self, forKey: .praiseRegion) ?? fallback.praiseRegion
        showPhoneticHints = try box.decodeIfPresent(Bool.self, forKey: .showPhoneticHints) ?? fallback.showPhoneticHints
        soundEnabled = try box.decodeIfPresent(Bool.self, forKey: .soundEnabled) ?? fallback.soundEnabled
        hapticsEnabled = try box.decodeIfPresent(Bool.self, forKey: .hapticsEnabled) ?? fallback.hapticsEnabled
        tiltEnabled = try box.decodeIfPresent(Bool.self, forKey: .tiltEnabled) ?? fallback.tiltEnabled
    }
}

public struct SessionRecord: Codable, Equatable, Sendable, Identifiable {
    public var id: UUID
    public var lessonId: String
    public var stars: Int
    public var accuracyPercent: Int
    public var durationSeconds: Int
    public var words: [String]
    public var completedAt: Date
}

/// Same rule as the web lesson page: no mistake is three stars, one or two is two stars.
public enum LessonScore {
    public static func stars(mistakes: Int) -> Int {
        mistakes <= 0 ? 3 : mistakes <= 2 ? 2 : 1
    }

    public static func accuracyPercent(exerciseCount: Int, mistakes: Int) -> Int {
        guard exerciseCount > 0 else { return 100 }
        let kept = Double(exerciseCount - min(max(mistakes, 0), 3)) / Double(exerciseCount)
        return max(60, Int((kept * 100).rounded()))
    }
}

/// Everything the app remembers about one child. Lives only on the device.
public struct ProgressState: Codable, Equatable, Sendable {
    public static let currentSchemaVersion = 1
    public static let sessionLimit = 200

    public var schemaVersion = ProgressState.currentSchemaVersion
    public var profile: ChildProfile?
    public var track = CurriculumTrack.preschool
    public var settings = ParentSettings()
    public var mastery: [String: MasteryState] = [:]
    public var completedLessons: [String: Int] = [:]
    public var sessions: [SessionRecord] = []
    /// Ways of playing finished for each poem, in the order the bows were tied.
    public var poemWays: [String: [PoemWay]] = [:]

    public init() {}

    public init(from decoder: Decoder) throws {
        let box = try decoder.container(keyedBy: CodingKeys.self)
        schemaVersion = try box.decodeIfPresent(Int.self, forKey: .schemaVersion) ?? 1
        profile = try box.decodeIfPresent(ChildProfile.self, forKey: .profile)
        track = try box.decodeIfPresent(CurriculumTrack.self, forKey: .track) ?? .preschool
        settings = try box.decodeIfPresent(ParentSettings.self, forKey: .settings) ?? ParentSettings()
        mastery = try box.decodeIfPresent([String: MasteryState].self, forKey: .mastery) ?? [:]
        completedLessons = try box.decodeIfPresent([String: Int].self, forKey: .completedLessons) ?? [:]
        sessions = try box.decodeIfPresent([SessionRecord].self, forKey: .sessions) ?? []
        // A way this version does not know is dropped; it must never make the whole file unreadable.
        let ways = try box.decodeIfPresent([String: [String]].self, forKey: .poemWays) ?? [:]
        poemWays = ways.mapValues { $0.compactMap(PoemWay.init(rawValue:)) }
    }

    public var totalStars: Int { completedLessons.values.reduce(0, +) }

    public mutating func recordLesson(
        id: String,
        stars: Int,
        accuracyPercent: Int,
        durationSeconds: Int,
        words: [String],
        at date: Date
    ) {
        completedLessons[id] = max(completedLessons[id] ?? 0, min(3, max(1, stars)))
        sessions.append(SessionRecord(
            id: UUID(), lessonId: id, stars: stars, accuracyPercent: accuracyPercent,
            durationSeconds: max(0, durationSeconds), words: words, completedAt: date
        ))
        if sessions.count > Self.sessionLimit {
            sessions.removeFirst(sessions.count - Self.sessionLimit)
        }
    }

    /// Consecutive days with a finished lesson, ending today or yesterday.
    public func streakDays(asOf now: Date, calendar: Calendar = .current) -> Int {
        let days = Set(sessions.map { calendar.startOfDay(for: $0.completedAt) })
        var cursor = calendar.startOfDay(for: now)
        if !days.contains(cursor) {
            guard let yesterday = calendar.date(byAdding: .day, value: -1, to: cursor), days.contains(yesterday) else { return 0 }
            cursor = yesterday
        }
        var count = 0
        while days.contains(cursor) {
            count += 1
            guard let previous = calendar.date(byAdding: .day, value: -1, to: cursor) else { break }
            cursor = previous
        }
        return count
    }

    public func minutesPlayed(on day: Date, calendar: Calendar = .current) -> Int {
        sessions
            .filter { calendar.isDate($0.completedAt, inSameDayAs: day) }
            .reduce(0) { $0 + $1.durationSeconds } / 60
    }

    public func nextLessonId(in orderedIds: [String]) -> String? {
        orderedIds.first { completedLessons[$0] == nil }
    }
}

/// Reads and writes the progress file. Keeps the previous good copy beside it.
public struct ProgressStorage: Sendable {
    public enum StorageError: Error, Equatable {
        case unreadable(String)
        case newerSchema(Int)
    }

    public let fileURL: URL
    private var backupURL: URL { fileURL.appendingPathExtension("bak") }

    public init(fileURL: URL) {
        self.fileURL = fileURL
    }

    public static func defaultFileURL() throws -> URL {
        try FileManager.default
            .url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appending(path: "VanVui/progress.json")
    }

    public func load() throws -> ProgressState {
        let files = FileManager.default
        guard files.fileExists(atPath: fileURL.path) else {
            return (try? decode(backupURL)) ?? ProgressState()
        }
        do {
            return try decode(fileURL)
        } catch let error as StorageError {
            if case .newerSchema = error { throw error }
            if let backup = try? decode(backupURL) { return backup }
            throw error
        }
    }

    public func save(_ state: ProgressState) throws {
        let files = FileManager.default
        try files.createDirectory(at: fileURL.deletingLastPathComponent(), withIntermediateDirectories: true)
        if (try? decode(fileURL)) != nil {
            try? files.removeItem(at: backupURL)
            try? files.copyItem(at: fileURL, to: backupURL)
        }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        encoder.dateEncodingStrategy = .secondsSince1970
        try encoder.encode(state).write(to: fileURL, options: .atomic)
    }

    private struct Header: Decodable { let schemaVersion: Int? }

    private func decode(_ url: URL) throws -> ProgressState {
        do {
            let data = try Data(contentsOf: url)
            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .secondsSince1970
            let version = try decoder.decode(Header.self, from: data).schemaVersion ?? 1
            if version > ProgressState.currentSchemaVersion { throw StorageError.newerSchema(version) }
            return try decoder.decode(ProgressState.self, from: data)
        } catch let error as StorageError {
            throw error
        } catch {
            throw StorageError.unreadable(String(describing: error))
        }
    }
}
