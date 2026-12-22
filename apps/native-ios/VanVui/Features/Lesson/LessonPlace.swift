import SwiftUI
import VanVuiCore

/// Where in the village an exercise takes place. The same kind of work always happens at the
/// same spot, the one the map sends the child to for it: letters in the garden, blending by the pond.
enum LessonPlace: String {
    case garden, pond, hill, pavilion, workshop, bridge

    init(_ exercise: Exercise) {
        self = switch exercise {
        case .traceLetter: .garden
        case .blendBuild: .pond
        case .toneMatch: .hill
        case .sgkAnchor, .poemReading: .pavilion
        case .wordStory: .workshop
        case .listenPick, .matrixReview: .bridge
        }
    }

    /// The side of the picture kept in view on a screen narrower than it, where its subject stands.
    var anchor: Alignment {
        switch self {
        case .pavilion: .leading
        case .hill, .workshop: .trailing
        case .garden, .pond, .bridge: .center
        }
    }

    /// The least share of the screen height the picture takes. The house stands low in its picture,
    /// behind the card with the sentence, so it is drawn larger to rise above it.
    var leastHeight: CGFloat {
        switch self {
        case .workshop: 0.68
        case .pond: 0.72
        // Clear of the praise bar, since the chick crosses the bridge while that is up.
        case .bridge: 0.66
        default: 0.5
        }
    }

    /// The pond is where the child plays, so it is there in full colour from the start.
    var isPlayground: Bool { self == .pond }

    /// How high the picture stands: as wide as the screen, but never so low that only grass shows on
    /// a tall phone, nor so high that flowers reach the words on a phone held sideways.
    func height(in screen: CGSize) -> CGFloat {
        min(screen.height * (screen.height < 500 && !isPlayground ? 0.62 : 0.8), max(screen.height * leastHeight, screen.width / 1.5))
    }

    /// The whole painting as it lies on the screen, the parts cut off at the sides included.
    func painting(in screen: CGSize) -> CGRect {
        let height = height(in: screen)
        let scale = max(screen.width / 1344, height / 896)
        let full = CGSize(width: 1344 * scale, height: 896 * scale)
        let left: CGFloat = anchor == .leading ? 0 : (anchor == .trailing ? screen.width - full.width : (screen.width - full.width) / 2)
        return CGRect(origin: CGPoint(x: left, y: screen.height - height / 2 - full.height / 2), size: full)
    }
}

/// The painted place behind an exercise, standing on the bottom of the screen and fading into
/// paper above. It waits in pale colours, then fills with colour and answers once the exercise is done.
struct LessonScene: View {
    let place: LessonPlace?
    let accent: Accent
    let coloured: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ZStack(alignment: .bottom) {
            PaperBackground(accent: accent)
            if let place {
                GeometryReader { proxy in
                    let size = proxy.size
                    let height = place.height(in: size)
                    if let image = ImageStore.image("illustrations/lesson-\(place.rawValue).webp", maxPixel: 1344) {
                        Image(uiImage: image)
                            .resizable()
                            .aspectRatio(contentMode: .fill)
                            .frame(width: size.width, height: height, alignment: place.anchor)
                            .clipped()
                            .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.4)], startPoint: .top, endPoint: .bottom))
                            .saturation(coloured || place.isPlayground ? 1 : 0.85)
                            .opacity(coloured || place.isPlayground ? 1 : 0.62)
                            .frame(maxHeight: .infinity, alignment: .bottom)
                    }
                    if place != .bridge { SceneReaction(place: place, solved: coloured, picture: place.painting(in: size)) }
                }
                .id(place)
                .transition(.opacity)
            }
        }
        .ignoresSafeArea()
        .animation(reduceMotion ? nil : .easeOut(duration: 0.9), value: coloured)
        .animation(.easeInOut(duration: 0.4), value: place)
        .accessibilityHidden(true)
    }
}

/// The part of the scene that crosses in front of the exercise, tiles included.
struct LessonForeground: View {
    let place: LessonPlace?
    let solved: Bool

    var body: some View {
        GeometryReader { proxy in
            if place == .bridge {
                SceneReaction(place: .bridge, solved: solved, picture: LessonPlace.bridge.painting(in: proxy.size), screen: proxy.size)
            }
        }
        .ignoresSafeArea()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

extension View {
    /// A slip of paper behind a small label, so it stays readable on the painted scene.
    func paperSlip() -> some View {
        padding(.horizontal, 10)
            .padding(.vertical, 3)
            .background(Capsule().fill(Palette.card.opacity(0.88)))
    }
}
