/// The state of one "build the syllable" game: which piece lies on which leaf, and whether it is right.
public struct SyllableBuild: Hashable, Sendable {
    public enum Leaf: Hashable, Sendable { case onset, rime, tone }

    public enum Piece: Hashable, Sendable {
        case onset(String), rime(String), tone(ToneId)

        public var leaf: Leaf {
            switch self {
            case .onset: .onset
            case .rime: .rime
            case .tone: .tone
            }
        }
    }

    public enum Outcome: Hashable, Sendable { case waiting, mistake, solved }

    private let answer: [Leaf: Piece]
    private var placed: [Leaf: Piece] = [:]
    public private(set) var isSolved = false

    /// `tone` is nil where the child is not asked for one, `onset` where the syllable has none.
    public init(onset: String?, rime: String, tone: ToneId? = nil) {
        var answer: [Leaf: Piece] = [.rime: .rime(rime)]
        if let onset { answer[.onset] = .onset(onset) }
        if let tone { answer[.tone] = .tone(tone) }
        self.answer = answer
    }

    public var leaves: [Leaf] { [.onset, .rime, .tone].filter { answer[$0] != nil } }
    public var onset: String? { if case let .onset(value)? = placed[.onset] { value } else { nil } }
    public var rime: String? { if case let .rime(value)? = placed[.rime] { value } else { nil } }
    public var tone: ToneId? { if case let .tone(value)? = placed[.tone] { value } else { nil } }

    public func piece(on leaf: Leaf) -> Piece? { placed[leaf] }
    public func holds(_ piece: Piece) -> Bool { placed[piece.leaf] == piece }

    /// Puts a piece on its own leaf. Once every leaf holds one the syllable is judged. Wrong pieces
    /// stay in sight until `giveBackWrongPieces`, or until the next piece is placed.
    public mutating func place(_ piece: Piece) -> Outcome {
        guard !isSolved, answer[piece.leaf] != nil else { return .waiting }
        if placed.count == answer.count { giveBackWrongPieces() }
        placed[piece.leaf] = piece
        guard placed.count == answer.count else { return .waiting }
        isSolved = placed == answer
        return isSolved ? .solved : .mistake
    }

    public mutating func giveBackWrongPieces() {
        placed = placed.filter { answer[$0.key] == $0.value }
    }
}
