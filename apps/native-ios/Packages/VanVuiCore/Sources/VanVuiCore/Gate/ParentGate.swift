import Foundation

/// The grown-up check before leaving the child area: three digits written as Vietnamese words,
/// which a child who cannot read yet cannot follow. Same pattern as the web app.
public struct ParentGateChallenge: Equatable, Sendable {
    public static let words = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]

    public let digits: [Int]

    public init(digits: [Int]) {
        self.digits = digits
    }

    public var prompt: String { digits.map { Self.words[$0] }.joined(separator: " · ") }

    public func accepts(_ entered: [Int]) -> Bool { entered == digits }

    public static func make(using generator: inout some RandomNumberGenerator, differentFrom previous: ParentGateChallenge? = nil) -> ParentGateChallenge {
        while true {
            let challenge = ParentGateChallenge(digits: Array((0...9).shuffled(using: &generator).prefix(3)))
            if challenge != previous { return challenge }
        }
    }
}
