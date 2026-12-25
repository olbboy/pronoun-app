import SwiftUI
import VanVuiCore

/// The reward of a poem: the whole screen becomes the sky over the rice field. The kite climbs from the
/// chick's hand on its string, and the next kite waits on the grass as one big picture to touch.
struct LaunchedSky: View {
    let poem: Poem
    let next: Poem?
    let close: () -> Void
    let open: (Poem) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var climbing = false
    @State private var arrived = false

    /// Where string and kite stand while they grow out of the chick's hand.
    private struct Climb { var scale = 0.08; var turn = 38.0 }

    var body: some View {
        GeometryReader { proxy in
            let size = proxy.size, wide = size.width > size.height
            let hand = UnitPoint(x: wide ? 0.24 : 0.36, y: wide ? 0.66 : 0.74)
            let high = UnitPoint(x: wide ? 0.53 : 0.52, y: wide ? 0.42 : 0.37)
            let kite = min(size.width * 0.54, size.height * (wide ? 0.4 : 0.36)), chick = min(size.width * 0.42, size.height * 0.36)
            ZStack {
                sky(wide: wide)
                // String and kite grow together, so the string never lets go of either end.
                ZStack {
                    Path { path in
                        path.move(to: hand.in(size))
                        // Tied behind the sail's left edge, clear of the tail.
                        let knot = CGPoint(x: high.x * size.width - kite * 0.36, y: high.y * size.height)
                        path.addQuadCurve(to: knot, control: UnitPoint(x: wide ? 0.43 : 0.5, y: wide ? 0.68 : 0.6).in(size))
                    }
                    .stroke(Palette.foreground.opacity(0.6), style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
                    PoemKite(poem: poem, done: Set(PoemWay.allCases), width: kite).position(high.in(size))
                }
                .keyframeAnimator(initialValue: reduceMotion ? Climb(scale: 1, turn: 0) : Climb(), trigger: climbing) { view, climb in
                    view.scaleEffect(climb.scale, anchor: hand).rotationEffect(.degrees(climb.turn), anchor: hand)
                } keyframes: { _ in
                    KeyframeTrack(\.scale) {
                        CubicKeyframe(0.6, duration: reduceMotion ? 0.01 : 1.2)
                        CubicKeyframe(1.04, duration: reduceMotion ? 0.01 : 0.9)
                        CubicKeyframe(1, duration: reduceMotion ? 0.01 : 0.7)
                    }
                    KeyframeTrack(\.turn) {
                        CubicKeyframe(reduceMotion ? 0 : -13, duration: reduceMotion ? 0.01 : 1.2)
                        CubicKeyframe(reduceMotion ? 0 : 5, duration: reduceMotion ? 0.01 : 0.9)
                        CubicKeyframe(0, duration: reduceMotion ? 0.01 : 0.7)
                    }
                }
                .accessibilityHidden(true)
                Illustration(key: "mascot-ga-vui-cut", maxPixel: 900, meltsIntoPaper: false)
                    .frame(width: chick, height: chick)
                    .position(x: hand.x * size.width - chick * 0.36, y: hand.y * size.height + chick * 0.14)
                ConfettiView()
            }
        }
        .ignoresSafeArea()
        .overlay(alignment: .topLeading) {
            HStack(spacing: 14) {
                RoundIconButton(systemName: "xmark", label: "Về bài \(poem.title)", action: close)
                Text("Diều của con bay rồi!")
                    .font(.display(22, .heavy, relativeTo: .title2))
                    .foregroundStyle(Palette.foreground)
                    .minimumScaleFactor(0.7)
                    .lineLimit(1)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 10)
                    .background(Capsule().fill(Palette.card.opacity(0.92)))
                    .accessibilityAddTraits(.isHeader)
            }
            .padding(16)
        }
        .overlay(alignment: .bottomTrailing) {
            if let next, arrived { nextKite(next) }
        }
        .onAppear {
            climbing = true
            withAnimation(reduceMotion ? nil : .bouncy(duration: 0.6).delay(2.2)) { arrived = true }
        }
        .accessibilityAddTraits(.isModal)
        .accessibilityAction(.escape, close)
    }

    private func sky(wide: Bool) -> some View {
        Color.clear.overlay(alignment: .bottom) {
            if let image = ImageStore.image("illustrations/poem-field-\(wide ? "wide" : "tall").webp", maxPixel: 1800) {
                Image(uiImage: image).resizable().scaledToFill()
            }
        }
        .background(Palette.oceanSoft)
        .clipped()
        .accessibilityHidden(true)
    }

    private func nextKite(_ next: Poem) -> some View {
        NextKiteButton(poem: next, done: model.progress.ways(of: next.id)) { open(next) }
            .padding(16)
            .padding(.bottom, 14)
            .transition(reduceMotion ? .opacity : .scale(scale: 0.6, anchor: .bottom).combined(with: .opacity))
    }
}

/// The next poem as its own kite lying ready on the grass, with an arrow that says "go".
private struct NextKiteButton: View {
    let poem: Poem
    let done: Set<PoemWay>
    let action: () -> Void
    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    var body: some View {
        let big = horizontalSize == .regular && verticalSize == .regular
        Button(action: action) {
            VStack(spacing: -6) {
                PoemKite(poem: poem, done: done, index: 1, width: verticalSize == .compact ? 96 : big ? 240 : 140)
                HStack(spacing: 8) {
                    Text(poem.title)
                        .font(.display(big ? 24 : 17, .heavy, relativeTo: .headline))
                        .foregroundStyle(Palette.foreground)
                        .multilineTextAlignment(.leading)
                        .lineLimit(2)
                        .minimumScaleFactor(0.8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    Image(systemName: "arrow.right")
                        .font(.system(size: big ? 28 : 23, weight: .heavy))
                        .foregroundStyle(Accent.coral.onFill)
                        .frame(width: big ? 60 : 48, height: big ? 60 : 48)
                        .background(Circle().fill(Palette.coral))
                }
                .padding(.leading, 16)
                .padding(.trailing, 8)
                .padding(.vertical, 8)
                .frame(width: big ? 340 : 196)
                .frame(minHeight: Metrics.touch)
                .background(RoundedRectangle(cornerRadius: 22, style: .continuous).fill(Palette.card))
                .craftShadow(.small)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Cánh diều tiếp theo: \(poem.title)")
        .accessibilityAddTraits(.isButton)
    }
}

private extension UnitPoint {
    func `in`(_ size: CGSize) -> CGPoint { CGPoint(x: x * size.width, y: y * size.height) }
}
