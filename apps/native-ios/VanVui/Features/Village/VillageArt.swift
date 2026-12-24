import SwiftUI

/// The four paintings of the village and where things stand in each, in the units of the picture.
enum VillageArt {
    /// Cut out of the paper, for a phone held upright or sideways.
    case portrait, landscape
    /// Painted to the edges, for a screen large in both directions.
    case tallScene, wideScene

    var key: String {
        switch self {
        case .portrait: "village-map-portrait"
        case .landscape: "village-map-landscape"
        case .tallScene: "village-map-ipad-portrait"
        case .wideScene: "village-map-ipad-landscape"
        }
    }

    var size: CGSize {
        switch self {
        case .portrait: CGSize(width: 728, height: 1064)
        case .landscape: CGSize(width: 1143, height: 658)
        case .tallScene: CGSize(width: 896, height: 1280)
        case .wideScene: CGSize(width: 1280, height: 896)
        }
    }

    var coversScreen: Bool { self == .tallScene || self == .wideScene }

    /// Smaller on the two paper maps, where the garden and the pond lie right beside the road.
    var chickSize: CGFloat { coversScreen ? 150 : 118 }

    /// Where the road runs along the lower edge of a place its name hangs above it, or the chick
    /// would stand in front of the name.
    func labelsAbove(_ place: Route) -> Bool {
        switch self {
        case .portrait, .tallScene: place == .toneGarden
        case .landscape: [.blendLab, .toneGarden].contains(place)
        case .wideScene: [.letterGarden, .blendLab, .toneGarden].contains(place)
        }
    }

    /// The part of the picture that opens a place when tapped; its name hangs at the lower edge.
    func frame(of place: Route) -> CGRect {
        switch (self, place) {
        case (.portrait, .letterGarden): CGRect(x: 130, y: 812, width: 350, height: 220)
        case (.portrait, .blendLab): CGRect(x: 6, y: 618, width: 270, height: 170)
        case (.portrait, .toneGarden): CGRect(x: 270, y: 28, width: 410, height: 190)
        case (.portrait, .reading): CGRect(x: 40, y: 392, width: 270, height: 200)
        case (.portrait, .discover): CGRect(x: 460, y: 400, width: 240, height: 190)
        case (.portrait, .poemField): CGRect(x: 40, y: 130, width: 355, height: 200)
        case (.landscape, .letterGarden): CGRect(x: 28, y: 205, width: 250, height: 215)
        case (.landscape, .blendLab): CGRect(x: 262, y: 208, width: 275, height: 140)
        case (.landscape, .toneGarden): CGRect(x: 480, y: 28, width: 330, height: 178)
        case (.landscape, .reading): CGRect(x: 785, y: 112, width: 320, height: 215)
        case (.landscape, .discover): CGRect(x: 760, y: 365, width: 330, height: 260)
        // No rice field in this one: the kite itself is the place, high over the flowers.
        case (.landscape, .poemField): CGRect(x: 24, y: 0, width: 250, height: 150)
        case (.tallScene, .letterGarden): CGRect(x: 70, y: 970, width: 300, height: 230)
        case (.tallScene, .blendLab): CGRect(x: 520, y: 912, width: 325, height: 190)
        case (.tallScene, .toneGarden): CGRect(x: 450, y: 325, width: 380, height: 190)
        case (.tallScene, .reading): CGRect(x: 75, y: 660, width: 300, height: 235)
        case (.tallScene, .discover): CGRect(x: 545, y: 640, width: 270, height: 215)
        case (.tallScene, .poemField): CGRect(x: 20, y: 425, width: 335, height: 190)
        case (.wideScene, .letterGarden): CGRect(x: 70, y: 522, width: 300, height: 215)
        case (.wideScene, .blendLab): CGRect(x: 425, y: 515, width: 325, height: 178)
        case (.wideScene, .toneGarden): CGRect(x: 435, y: 236, width: 420, height: 150)
        case (.wideScene, .reading): CGRect(x: 905, y: 235, width: 290, height: 230)
        case (.wideScene, .discover): CGRect(x: 880, y: 570, width: 290, height: 240)
        case (.wideScene, .poemField): CGRect(x: 40, y: 265, width: 325, height: 200)
        default: .zero
        }
    }

    /// Where today's kite flies over the rice field, and how wide it is.
    var kite: (at: CGPoint, width: CGFloat) {
        switch self {
        case .portrait: (CGPoint(x: 205, y: 116), 112)
        case .landscape: (CGPoint(x: 149, y: 66), 104)
        case .tallScene: (CGPoint(x: 262, y: 415), 112)
        case .wideScene: (CGPoint(x: 262, y: 262), 112)
        }
    }

    /// Where the kite's string is tied, in the field below it.
    var kitePeg: CGPoint {
        switch self {
        case .portrait: CGPoint(x: 120, y: 250)
        case .landscape: CGPoint(x: 60, y: 235)
        case .tallScene: CGPoint(x: 165, y: 520)
        case .wideScene: CGPoint(x: 165, y: 380)
        }
    }

    var road: JourneyRoad {
        switch self {
        case .portrait: Self.portraitRoad
        case .landscape: Self.landscapeRoad
        case .tallScene: Self.tallRoad
        case .wideScene: Self.wideRoad
        }
    }

    private static func points(_ pairs: [(CGFloat, CGFloat)]) -> [CGPoint] { pairs.map { CGPoint(x: $0.0, y: $0.1) } }

    private static let portraitRoad = JourneyRoad(
        through: points([(458, 975), (464, 928), (446, 878), (390, 845), (335, 812), (310, 775), (330, 730), (385, 680), (437, 632),
                         (460, 585), (450, 535), (420, 487), (370, 480), (330, 462), (298, 415), (302, 360), (345, 322), (425, 294), (520, 280), (606, 274)]),
        beds: points([(548, 905), (395, 772), (452, 728), (512, 660), (382, 575), (368, 400), (428, 350), (660, 322)])
    )
    private static let landscapeRoad = JourneyRoad(
        through: points([(262, 398), (330, 372), (420, 362), (510, 364), (570, 372), (625, 350), (690, 362), (742, 384), (775, 352), (835, 316)]),
        beds: points([(342, 446), (415, 436), (486, 432), (552, 436), (618, 452), (712, 490), (706, 312), (818, 384)])
    )
    private static let tallRoad = JourneyRoad(
        through: points([(464, 1225), (455, 1160), (442, 1080), (437, 980), (455, 880), (468, 790), (455, 720), (430, 650), (455, 590), (505, 550), (560, 528)]),
        beds: points([(558, 1205), (372, 965), (540, 890), (398, 800), (522, 730), (368, 660), (512, 632), (640, 595)])
    )
    private static let wideRoad = JourneyRoad(
        through: points([(205, 850), (300, 795), (400, 772), (520, 772), (640, 760), (740, 720), (800, 660), (822, 600), (800, 530), (740, 475), (665, 440), (655, 415), (720, 390)]),
        beds: points([(330, 855), (450, 840), (570, 840), (700, 815), (832, 775), (885, 560), (860, 480), (600, 480)])
    )
}
