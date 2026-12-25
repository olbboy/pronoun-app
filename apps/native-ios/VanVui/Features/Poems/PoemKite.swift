import SwiftUI
import VanVuiCore

extension PoemWay {
    var title: String {
        switch self {
        case .nghe: "Nghe"
        case .nhip: "Gõ nhịp"
        case .nho: "Nhớ thơ"
        }
    }

    @ViewBuilder var icon: some View {
        switch self {
        case .nghe: Image(systemName: "ear.fill").font(.system(size: 25, weight: .bold))
        case .nhip: DrumGlyph().stroke(style: StrokeStyle(lineWidth: 2.8, lineCap: .round, lineJoin: .round)).frame(width: 34, height: 30)
        case .nho: Image(systemName: "magnifyingglass").font(.system(size: 25, weight: .bold))
        }
    }

    var accent: Accent {
        switch self {
        case .nghe: .ocean
        case .nhip: .coral
        case .nho: .bamboo
        }
    }
}

/// A six-sided paper kite that carries the painting of a poem, with a tail of three bows.
/// It is drawn in units of 200 × 280.
struct PoemKite: View {
    let poem: Poem
    let done: Set<PoemWay>
    /// Offsets the sway so that a sky of kites never moves in step.
    var index = 0
    var width: CGFloat

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var swaying = false

    private static let bows: [(way: PoemWay, at: CGPoint, turn: Double)] = [
        (.nghe, CGPoint(x: 91, y: 213), -16), (.nhip, CGPoint(x: 109, y: 236), 14), (.nho, CGPoint(x: 93, y: 259), -14),
    ]

    var body: some View {
        let unit = width / 200
        let flying = done.count == PoemWay.allCases.count
        ZStack(alignment: .topLeading) {
            // One paper ribbon runs from the sail through all three bows.
            KiteTail()
                .stroke(Color(red: 0.24, green: 0.17, blue: 0.1).opacity(0.42), style: StrokeStyle(lineWidth: 8 * unit, lineCap: .round))
                .overlay(KiteTail().stroke(flying ? Palette.honey : PaperBow.paper, style: StrokeStyle(lineWidth: 5 * unit, lineCap: .round)))
                .frame(width: width, height: width * 1.4)
            PoemPicture(poem: poem, maxPixel: 480)
                .frame(width: width, height: width)
                .clipShape(KiteSail())
                .overlay(KiteSail().stroke(Color(red: 0.24, green: 0.17, blue: 0.1).opacity(0.26), style: StrokeStyle(lineWidth: 11 * unit, lineJoin: .round)))
                .overlay(KiteSail().stroke(flying ? Palette.honey : PaperBow.paper, style: StrokeStyle(lineWidth: 8 * unit, lineJoin: .round)))
            ForEach(Self.bows, id: \.way) { bow in
                Group {
                    let tied = done.contains(bow.way)
                    PaperBow(way: bow.way, tied: tied).frame(width: (tied ? 52 : 44) * unit, height: (tied ? 33 : 28) * unit)
                }
                .rotationEffect(.degrees(bow.turn))
                .position(x: bow.at.x * unit, y: bow.at.y * unit)
            }
        }
        .frame(width: width, height: width * 1.4)
        .rotationEffect(.degrees(swaying ? 2.6 : -2.6), anchor: UnitPoint(x: 0.5, y: 0.1))
        .offset(y: swaying ? -width * 0.025 : width * 0.02)
        .onAppear {
            guard !reduceMotion, !swaying else { return }
            withAnimation(.easeInOut(duration: 2.6 + Double(index % 3) * 0.45).delay(Double(index % 5) * 0.4).repeatForever(autoreverses: true)) { swaying = true }
        }
        .accessibilityHidden(true)
    }
}

/// The painting of a poem, filling its frame.
struct PoemPicture: View {
    let poem: Poem
    var maxPixel = 900

    var body: some View {
        if let image = ImageStore.image("illustrations/\(poem.illustrationKey).webp", maxPixel: maxPixel) {
            Color.clear.overlay { Image(uiImage: image).resizable().scaledToFill() }.clipped()
        } else {
            Palette.oceanSoft
        }
    }
}

/// One paper bow. Untied it is plain paper, as on the kites; it takes its colour when it is earned.
struct PaperBow: View {
    let way: PoemWay
    let tied: Bool
    static let paper = Color(red: 0.99, green: 0.95, blue: 0.86)

    var body: some View {
        GeometryReader { proxy in
            let shape = BowShape()
            let line = proxy.size.width / 44 * 2.2
            shape
                .fill(tied ? way.accent.fill : Self.paper)
                .overlay {
                    if !tied { shape.stroke(Palette.foreground.opacity(0.45), style: StrokeStyle(lineWidth: line * 0.7, lineJoin: .round)) }
                }
                // A paper edge behind the bow, so it also stands out on a tile of its own colour.
                .background(shape.stroke(Palette.card.opacity(tied ? 1 : 0), style: StrokeStyle(lineWidth: line * 2, lineJoin: .round)))
                .scaleEffect(tied ? 1 : 0.92)
                .animation(.bouncy, value: tied)
        }
        .accessibilityHidden(true)
    }
}

/// A village drum with its two sticks; the system symbols have none.
private nonisolated struct DrumGlyph: Shape {
    func path(in rect: CGRect) -> Path {
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.minX + x * rect.width, y: rect.minY + y * rect.height) }
        var path = Path()
        path.addEllipse(in: CGRect(origin: at(0.1, 0.3), size: CGSize(width: rect.width * 0.8, height: rect.height * 0.28)))
        path.move(to: at(0.1, 0.44))
        path.addQuadCurve(to: at(0.16, 0.86), control: at(0.04, 0.66))
        path.addQuadCurve(to: at(0.84, 0.86), control: at(0.5, 1.08))
        path.addQuadCurve(to: at(0.9, 0.44), control: at(0.96, 0.66))
        path.move(to: at(0.42, 0.42))
        path.addLine(to: at(0.16, 0.02))
        path.move(to: at(0.58, 0.42))
        path.addLine(to: at(0.84, 0.02))
        return path
    }
}

private nonisolated struct KiteSail: Shape {
    func path(in rect: CGRect) -> Path {
        let corners = [(100, 6), (190, 52), (190, 142), (100, 194), (10, 142), (10, 52)]
        var path = Path()
        path.addLines(corners.map { CGPoint(x: rect.minX + CGFloat($0.0) / 200 * rect.width, y: rect.minY + CGFloat($0.1) / 200 * rect.width) })
        path.closeSubpath()
        return path
    }
}

private nonisolated struct KiteTail: Shape {
    func path(in rect: CGRect) -> Path {
        let unit = rect.width / 200
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.minX + x * unit, y: rect.minY + y * unit) }
        var path = Path()
        path.move(to: at(100, 190))
        path.addCurve(to: at(91, 213), control1: at(98, 202), control2: at(89, 206))
        path.addCurve(to: at(109, 236), control1: at(94, 223), control2: at(111, 226))
        path.addCurve(to: at(93, 259), control1: at(107, 246), control2: at(91, 249))
        path.addCurve(to: at(108, 274), control1: at(95, 266), control2: at(104, 268))
        return path
    }
}

private nonisolated struct BowShape: Shape {
    func path(in rect: CGRect) -> Path {
        // Drawn in a box of 40 × 26 around the knot.
        let unit = min(rect.width / 40, rect.height / 26)
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.midX + x * unit, y: rect.midY + y * unit) }
        var path = Path()
        for side: CGFloat in [-1, 1] {
            path.move(to: at(0, 0))
            path.addCurve(to: at(17 * side, -2), control1: at(7 * side, -9), control2: at(16 * side, -9))
            path.addCurve(to: at(0, 0), control1: at(18 * side, 7), control2: at(8 * side, 7))
            path.closeSubpath()
        }
        path.addEllipse(in: CGRect(origin: at(-3.1, -3.1), size: CGSize(width: 6.2 * unit, height: 6.2 * unit)))
        return path
    }
}
