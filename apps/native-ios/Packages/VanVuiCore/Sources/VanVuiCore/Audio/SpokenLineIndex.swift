import Foundation

/// Recordings of the sentences the app says besides the lesson clips: questions, answers, reasons,
/// word meanings and the tiếng that lessons spell. A recording is looked up by the text about to be
/// said, so a view never names one. Written by `scripts/generate-spoken-lines.mjs`.
public struct SpokenLineIndex: Sendable {
    private let clips: [String: String]

    public init(indexData: Data) throws {
        clips = try JSONDecoder().decode([String: String].self, from: indexData)
    }

    public var texts: [String] { Array(clips.keys) }

    /// Path below the `Lines` folder, for example `north/1464cc2a8b.mp3`.
    public func relativePath(for text: String, region: VoiceRegion) -> String? {
        let clip = clips[text] ?? clips[Self.bare(text)]
        return clip.map { "\(region.rawValue)/\($0).mp3" }
    }

    /// One tiếng as the index lists it: a phrase read tiếng by tiếng leaves capitals and commas behind.
    private static func bare(_ text: String) -> String {
        text.lowercased().trimmingCharacters(in: .punctuationCharacters)
    }
}
