import VanVuiCore

/// The three drawers of the blending table.
enum BlendSlot: CaseIterable, Hashable {
    case onset, rime, tone

    var title: String {
        switch self {
        case .onset: "Âm đầu"
        case .rime: "Vần"
        case .tone: "Thanh"
        }
    }

    var accent: Accent {
        switch self {
        case .onset: .ocean
        case .rime: .coral
        case .tone: .honey
        }
    }

    /// The slot a step of the spelling comes from; none when the whole syllable is said.
    init?(_ step: SpellingStep.Kind) {
        switch step {
        case .onset: self = .onset
        case .rimePart, .rimeBlend: self = .rime
        case .tone: self = .tone
        case .baseBlend, .finalWord: return nil
        }
    }
}
