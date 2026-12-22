import SwiftUI
import VanVuiCore

/// The six accent families of the brand. Vowels are coral, consonants ocean, tones honey,
/// as in the web app and the Montessori colour convention it follows.
enum Accent: String, CaseIterable, Hashable {
    case coral, ocean, honey, bamboo, plum, jade

    init(_ token: AccentToken) {
        self = Accent(rawValue: token.rawValue) ?? .coral
    }

    init(role: PhonemeRole) {
        switch role {
        case .vowel, .rime: self = .coral
        case .consonant, .digraph: self = .ocean
        case .tone: self = .honey
        case .syllable: self = .bamboo
        }
    }

    var fill: Color {
        switch self {
        case .coral: Palette.coral
        case .ocean: Palette.ocean
        case .honey: Palette.honey
        case .bamboo: Palette.bamboo
        case .plum: Palette.plum
        case .jade: Palette.jade
        }
    }

    var soft: Color {
        switch self {
        case .coral: Palette.coralSoft
        case .ocean: Palette.oceanSoft
        case .honey: Palette.honeySoft
        case .bamboo: Palette.bambooSoft
        case .plum: Palette.plumSoft
        case .jade: Palette.jadeSoft
        }
    }

    var ink: Color {
        switch self {
        case .coral: Palette.coralInk
        case .ocean: Palette.oceanInk
        case .honey: Palette.honeyInk
        case .bamboo: Palette.bambooInk
        case .plum: Palette.plumInk
        case .jade: Palette.jadeInk
        }
    }

    /// The darker edge under a raised surface.
    var lip: Color {
        switch self {
        case .coral: Palette.coralLip
        case .ocean: Palette.oceanLip
        case .honey: Palette.honeyLip
        case .bamboo: Palette.bambooLip
        case .plum: Palette.plumLip
        case .jade: Palette.jadeLip
        }
    }

    /// Text colour that stays readable on `fill`.
    var onFill: Color { self == .honey ? Palette.foreground : .white }
}

/// Single-story typefaces only: Playpen Sans for display, Andika for reading.
extension Font {
    enum DisplayWeight: Int { case medium = 500, semibold = 600, bold = 700, heavy = 800 }

    static func display(_ size: CGFloat, _ weight: DisplayWeight = .bold, relativeTo style: TextStyle = .title2) -> Font {
        .custom("PlaypenSans-\(weight.rawValue)", size: size, relativeTo: style)
    }

    static func reading(_ size: CGFloat, bold: Bool = false, relativeTo style: TextStyle = .body) -> Font {
        .custom(bold ? "Andika-700" : "Andika-400", size: size, relativeTo: style)
    }
}

enum Metrics {
    /// Smallest touch area on a child screen.
    static let touch: CGFloat = 56
    static let radius: CGFloat = 20
    static let radiusLarge: CGFloat = 28
    static let lip: CGFloat = 5
    /// Reading column on wide screens.
    static let contentWidth: CGFloat = 720
}

extension Animation {
    /// Quick settle for presses and small state changes.
    static let snappy18 = Animation.spring(duration: 0.22, bounce: 0.2)
    /// Entrances and celebratory moves.
    static let bouncy = Animation.spring(duration: 0.5, bounce: 0.35)
}

enum FontRegistry {
    static func registerBundledFonts() {
        for url in Bundle.main.urls(forResourcesWithExtension: "ttf", subdirectory: nil) ?? [] {
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
        }
    }
}
