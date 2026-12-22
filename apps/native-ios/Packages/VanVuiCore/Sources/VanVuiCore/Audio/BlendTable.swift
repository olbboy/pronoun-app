import Foundation

/// What the blending table can offer: the tiếng the teacher has recorded. A rime is said by the
/// teacher when it is picked, so the tiếng made with it must be hers as well; a voice of the system
/// would pronounce the same rime in another way. Written by `scripts/generate-spoken-lines.mjs`.
public struct BlendTable: Sendable {
    public struct Pick: Equatable, Sendable {
        public var onset: String?
        public var rime: String
        public var tone: ToneId

        public init(onset: String?, rime: String, tone: ToneId) {
            self.onset = onset
            self.rime = rime
            self.tone = tone
        }
    }

    /// Tones by onset ("" for none) and rime.
    private let tones: [String: [String: [ToneId]]]

    public init(tableData: Data) throws {
        tones = try JSONDecoder().decode([String: [String: [String]]].self, from: tableData)
            .mapValues { $0.mapValues { $0.compactMap(ToneId.init(rawValue:)) } }
    }

    public func offers(onset: String?) -> Bool { tones[onset ?? ""]?.isEmpty == false }

    public func offers(rime: String, with onset: String?) -> Bool { tones[onset ?? ""]?[rime] != nil }

    public func offers(_ pick: Pick) -> Bool { tones[pick.onset ?? ""]?[pick.rime]?.contains(pick.tone) == true }

    /// The nearest tiếng the teacher says: the onset stays, then the rime, then the tone.
    /// `rimes` lists the rimes in the order in which another one is looked for.
    public func settled(_ pick: Pick, rimes: [String]) -> Pick {
        guard !offers(pick), let row = tones[pick.onset ?? ""] else { return pick }
        guard let rime = row[pick.rime] != nil ? pick.rime : rimes.first(where: { row[$0] != nil }), let known = row[rime] else { return pick }
        return Pick(onset: pick.onset, rime: rime, tone: known.contains(pick.tone) ? pick.tone : known[0])
    }
}
