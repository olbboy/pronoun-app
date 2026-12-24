import Foundation

public struct ClipTiming: Codable, Hashable, Sendable {
    public let kind: String
    public let number: Int
    public let start: Double
    public let end: Double

    public init(kind: String, number: Int, start: Double, end: Double) {
        self.kind = kind
        self.number = number
        self.start = start
        self.end = end
    }
}

public enum VoiceRole: Sendable { case teacher, buddy }

public enum PraiseKind: CaseIterable, Sendable {
    case success, retry, finish, welcome, onboardDone

    public var clipKeys: [String] {
        switch self {
        case .success: ["praise/great", "praise/correct", "praise/cheer-star", "praise/cheer-clap", "praise/cheer-yay", "praise/cheer-super"]
        case .retry: ["praise/retry", "praise/retry-2", "praise/retry-3"]
        case .finish: ["praise/awesome", "praise/finish-2", "praise/finish-3"]
        case .welcome: ["praise/welcome"]
        case .onboardDone: ["praise/onboard-done"]
        }
    }
}

/// What the teacher says when a page opens, for children who cannot read the instruction yet.
/// The words live in `scripts/generate-audio.mjs`.
public enum GuideLine: String, CaseIterable, Sendable {
    case home, rest
    case anchor, listen, blend, tone, trace, word, matrix, poem
    case letterGarden = "letter-garden", blendLab = "blend-lab", toneGarden = "tone-garden", toneGuess = "tone-guess"
    case reading, toys, relight, stage
    case poemField = "poem-field", poemBeat = "poem-beat", poemRecall = "poem-recall"

    public var clipKey: String { "guide/\(rawValue)" }
}

/// Index of the recorded clips, read from the manifest the web app ships (`audio/manifest.json`).
public struct ClipCatalog: Sendable {
    private struct Manifest: Decodable {
        struct Region: Decodable {
            let clips: [String: String]
            let durations: [String: Double]?
            let timings: [String: [ClipTiming]]?
        }
        let regions: [String: Region]
    }

    private let regions: [VoiceRegion: Manifest.Region]
    public let keys: [String]

    public init(manifestData: Data) throws {
        let manifest = try JSONDecoder().decode(Manifest.self, from: manifestData)
        var regions: [VoiceRegion: Manifest.Region] = [:]
        for region in VoiceRegion.allCases { regions[region] = manifest.regions[region.rawValue] }
        self.regions = regions
        keys = (regions[.north]?.clips.keys).map { $0.sorted() } ?? []
    }

    public var clipCount: Int { keys.count }

    /// Path below the `audio` folder, for example `north/letters/a.mp3`.
    public func relativePath(for key: String, region: VoiceRegion) -> String? {
        guard let url = regions[region]?.clips[key] else { return nil }
        let path = url.split(separator: "?", maxSplits: 1).first.map(String.init) ?? url
        return path.hasPrefix("/audio/") ? String(path.dropFirst("/audio/".count)) : path
    }

    public func duration(of key: String, region: VoiceRegion) -> Double? {
        regions[region]?.durations?[key]
    }

    public func timings(of key: String, region: VoiceRegion) -> [ClipTiming] {
        regions[region]?.timings?[key] ?? []
    }

    /// Praise is spoken by the buddy voice, everything else by the teacher.
    public static func role(of key: String) -> VoiceRole {
        key.hasPrefix("praise/") ? .buddy : .teacher
    }
}
