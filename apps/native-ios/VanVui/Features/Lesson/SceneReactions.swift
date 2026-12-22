import SwiftUI
import VanVuiCore

/// What the painted place does once the exercise is done: flowers shoot up in the garden, the chick
/// crosses the bridge. It stands in the units of the 1344 × 896 painting behind it.
/// The flowers grow behind the exercise; the chick crosses in front of its tiles.
struct SceneReaction: View {
    let place: LessonPlace
    let solved: Bool
    /// Where the painting lies on the screen.
    let picture: CGRect
    var screen: CGSize = .zero
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let scale = picture.width / 1344
        switch place {
        case .garden:
            // Along the screen's edges and just above the praise bar, clear of the buttons in the middle.
            GeometryReader { proxy in
                let side = min(150, max(96, proxy.size.width * 0.2))
                ForEach(0..<4, id: \.self) { index in
                    Illustration(key: "journey-bloom", maxPixel: 320, meltsIntoPaper: false)
                        .frame(width: side, height: side)
                        .scaleEffect(solved ? 1 : 0.01, anchor: .bottom)
                        .animation(reduceMotion ? nil : .spring(duration: 0.7, bounce: 0.5).delay(Double(index) * 0.13), value: solved)
                        .opacity(solved ? 1 : 0)
                        .position(x: proxy.size.width * [0.1, 0.9, 0.24, 0.76][index], y: proxy.size.height - 116 - side * [0.62, 0.62, 0.45, 0.45][index])
                }
            }
        case .bridge:
            // It runs on past the edge of the screen, so no tile stays covered.
            if solved, !reduceMotion {
                BridgeRun(picture: picture, scale: scale, screen: screen)
            }
        default:
            EmptyView()
        }
    }
}

/// The chick on its run; it starts when it appears.
private struct BridgeRun: View {
    let picture: CGRect
    let scale: CGFloat
    let screen: CGSize
    @State private var progress = 0.0

    var body: some View {
        let start = -80 * scale
        Illustration(key: "journey-chick-vui", maxPixel: 400, meltsIntoPaper: false)
            .frame(width: 136 * scale, height: 136 * scale)
            .modifier(BridgeWalk(progress: progress, picture: picture, scale: scale, from: start, to: screen.width + 80 * scale))
            .onAppear { withAnimation(.linear(duration: 3.4)) { progress = 1 } }
    }
}

/// Hops across the whole screen, over the deck of the painted bridge on the way.
private struct BridgeWalk: ViewModifier, Animatable {
    var progress: Double
    let picture: CGRect
    let scale: CGFloat
    let from: CGFloat
    let to: CGFloat
    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func body(content: Content) -> some View {
        let x = from + (to - from) * progress
        // The deck is an arch between x 385 and 785 of the painting; the hops ride on top of it.
        let onDeck = min(1, max(0, ((x - picture.minX) / scale - 385) / 400))
        let deck = 690 - 55 * sin(.pi * onDeck)
        let hop = 24 * abs(sin(x / scale / 80 * .pi))
        content.position(x: x, y: picture.minY + (deck - hop - 64) * scale)
    }
}

/// A kite in the sky above the tone exercise. It flies the way the voice of the chosen thanh moves,
/// and draws that line behind it.
struct ToneKite: View {
    let tone: ToneId?
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var progress = 0.0

    var body: some View {
        GeometryReader { proxy in
            let sky = CGRect(origin: .zero, size: proxy.size).insetBy(dx: 50, dy: 22)
            // The same line as in the tone garden.
            let curve = ToneCurve(path: model.tone(tone ?? .ngang)?.contourPath ?? "")
            let line = curve.path(in: sky)
            ZStack {
                if tone != nil {
                    curve.trim(from: 0, to: progress)
                        .stroke(Palette.honey, style: StrokeStyle(lineWidth: 6, lineCap: .round, dash: [1, 13]))
                        .padding(.horizontal, 50)
                        .padding(.vertical, 22)
                }
                Illustration(key: "play-kite", maxPixel: 320, meltsIntoPaper: false)
                    .frame(width: 104, height: 104)
                    .modifier(AlongPath(progress: progress, line: line))
            }
        }
        .onChange(of: tone) {
            progress = 0
            guard tone != nil else { return }
            withAnimation(reduceMotion ? nil : .easeInOut(duration: 1.1)) { progress = 1 }
        }
        .accessibilityHidden(true)
    }
}

private struct AlongPath: ViewModifier, Animatable {
    var progress: Double
    let line: Path
    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func body(content: Content) -> some View {
        content.position(line.trimmedPath(from: 0, to: min(1, max(0.001, progress))).currentPoint ?? .zero)
    }
}
