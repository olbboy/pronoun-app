import SwiftUI
import VanVuiCore

// MARK: - Buttons

/// The raised "wooden toy" button of the brand: a face that sinks onto its lip when pressed.
struct CraftButtonStyle: ButtonStyle {
    enum Kind { case filled, soft }

    var accent: Accent = .coral
    var kind: Kind = .filled
    var fullWidth = false
    var fontSize: CGFloat = 20

    func makeBody(configuration: Configuration) -> some View {
        Face(configuration: configuration, style: self)
    }

    private struct Face: View {
        let configuration: Configuration
        let style: CraftButtonStyle
        @Environment(\.isEnabled) private var isEnabled
        @Environment(\.accessibilityReduceMotion) private var reduceMotion

        var body: some View {
            let shape = RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous)
            let pressed = configuration.isPressed
            // White letters on a paled colour cannot be read, so a waiting button turns to dark ink on a tint.
            let filled = style.kind == .filled && isEnabled
            configuration.label
                .font(.display(style.fontSize, .bold, relativeTo: .headline))
                .foregroundStyle(filled ? style.accent.onFill : style.accent.ink)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 22)
                .padding(.vertical, 10)
                .frame(maxWidth: style.fullWidth ? .infinity : nil, minHeight: Metrics.touch)
                .background(shape.fill(filled ? style.accent.fill : style.accent.soft))
                .overlay(shape.strokeBorder(filled ? Color.white.opacity(0.18) : style.accent.fill.opacity(0.35), lineWidth: 1.5))
                .offset(y: pressed ? Metrics.lip : 0)
                .background(shape.fill(filled ? style.accent.lip : style.accent.fill.opacity(0.55)).offset(y: Metrics.lip))
                .padding(.bottom, Metrics.lip)
                .opacity(isEnabled ? 1 : 0.85)
                // The painted scene must not show through a waiting button.
                .background(shape.fill(Palette.card))
                .animation(reduceMotion ? nil : .snappy18, value: pressed)
                .contentShape(Rectangle())
        }
    }
}

/// A tile the child picks: a letter, a rime, a tone mark, a word.
struct TileButtonStyle: ButtonStyle {
    var accent: Accent = .ocean
    var selected = false
    var minSize: CGFloat = 72
    /// Lower this for tiles that share a row evenly, so four still fit a phone's width.
    var horizontalPadding: CGFloat = 14

    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous)
        let pressed = configuration.isPressed
        configuration.label
            .foregroundStyle(selected ? accent.onFill : accent.ink)
            .padding(.horizontal, horizontalPadding)
            .frame(minWidth: minSize, minHeight: minSize)
            .background(shape.fill(selected ? accent.fill : Palette.card))
            .overlay(shape.strokeBorder(accent.fill.opacity(selected ? 0 : 0.55), lineWidth: 2.5))
            .offset(y: pressed ? Metrics.lip : 0)
            .background(shape.fill(selected ? accent.lip : accent.fill.opacity(0.55)).offset(y: Metrics.lip))
            .padding(.bottom, Metrics.lip)
            .animation(.snappy18, value: pressed)
            .animation(.snappy18, value: selected)
    }
}

/// Round icon button for chrome: close, back, speaker.
struct RoundIconButton: View {
    let systemName: String
    let label: String
    var accent: Accent?
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: systemName)
                .font(.system(size: 22, weight: .bold, design: .rounded))
                .foregroundStyle(accent?.onFill ?? Palette.foreground)
                .frame(width: Metrics.touch, height: Metrics.touch)
                .background(Circle().fill(accent?.fill ?? Palette.card))
                .overlay(Circle().strokeBorder(accent == nil ? Palette.border : .clear, lineWidth: 1.5))
                .craftShadow(.small)
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel(label)
    }
}

struct PressScaleStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.94 : 1)
            .animation(.snappy18, value: configuration.isPressed)
    }
}

// MARK: - Surfaces

enum CraftShadow { case small, medium, large }

extension View {
    /// Warm, layered shadow so cards sit on the paper instead of floating over it.
    @ViewBuilder
    func craftShadow(_ level: CraftShadow = .medium) -> some View {
        let tint = Color(red: 0.36, green: 0.22, blue: 0.10)
        switch level {
        case .small: shadow(color: tint.opacity(0.10), radius: 3, y: 2).shadow(color: tint.opacity(0.06), radius: 1, y: 1)
        case .medium: shadow(color: tint.opacity(0.12), radius: 10, y: 6).shadow(color: tint.opacity(0.07), radius: 2, y: 1)
        case .large: shadow(color: tint.opacity(0.16), radius: 24, y: 14).shadow(color: tint.opacity(0.08), radius: 4, y: 2)
        }
    }

    func craftCard(padding: CGFloat = 20, radius: CGFloat = Metrics.radiusLarge, fill: Color = Palette.card) -> some View {
        self.padding(padding)
            .background(RoundedRectangle(cornerRadius: radius, style: .continuous).fill(fill))
            .overlay(RoundedRectangle(cornerRadius: radius, style: .continuous).strokeBorder(Palette.border.opacity(0.7), lineWidth: 1))
            .craftShadow(.medium)
    }

    /// Keeps content in a readable column on iPad and in landscape.
    func readableColumn(_ width: CGFloat = Metrics.contentWidth) -> some View {
        frame(maxWidth: width).frame(maxWidth: .infinity)
    }
}

/// The paper background of every screen, with two soft washes of colour.
struct PaperBackground: View {
    var accent: Accent = .honey

    var body: some View {
        ZStack {
            Palette.background
            RadialGradient(colors: [accent.soft.opacity(0.9), .clear], center: .topLeading, startRadius: 0, endRadius: 520)
            RadialGradient(colors: [Palette.oceanSoft.opacity(0.55), .clear], center: .bottomTrailing, startRadius: 0, endRadius: 460)
        }
        .ignoresSafeArea()
    }
}

// MARK: - Small parts

struct ProgressTrack: View {
    let value: Double
    var accent: Accent = .bamboo

    var body: some View {
        GeometryReader { proxy in
            ZStack(alignment: .leading) {
                Capsule().fill(Palette.muted)
                Capsule().fill(accent.fill)
                    .frame(width: max(18, proxy.size.width * min(1, max(0, value))))
                    .overlay(alignment: .top) {
                        Capsule().fill(.white.opacity(0.35)).frame(height: 4).padding(.horizontal, 6).padding(.top, 3)
                    }
            }
        }
        .frame(height: 16)
        .animation(.bouncy, value: value)
        .accessibilityElement()
        .accessibilityLabel("Tiến độ")
        .accessibilityValue("\(Int(value * 100)) phần trăm")
    }
}

struct StarRow: View {
    let earned: Int
    var size: CGFloat = 18

    var body: some View {
        HStack(spacing: 2) {
            ForEach(0..<3, id: \.self) { index in
                Image(systemName: index < earned ? "star.fill" : "star")
                    .font(.system(size: size, weight: .bold))
                    .foregroundStyle(index < earned ? Palette.honey : Palette.border)
            }
        }
        .accessibilityElement()
        .accessibilityLabel("\(earned) trên 3 sao")
    }
}

/// Gà Nắng, the mascot. Bobs gently unless Reduce Motion is on.
struct Mascot: View {
    enum Pose: String {
        case wave = "mascot-ga-nang"
        case point = "mascot-ga-chi"
        case listen = "mascot-ga-nghe"
        case cheer = "mascot-ga-vui"
        case encourage = "mascot-ga-dong-vien"
        case sleep = "mascot-ga-ngu"
    }

    var pose: Pose = .wave
    var size: CGFloat = 120
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var lifted = false

    var body: some View {
        Illustration(key: pose.rawValue, maxPixel: 600)
            .id(pose)
            .transition(reduceMotion ? .opacity : .scale(scale: 0.8).combined(with: .opacity))
            .frame(width: size, height: size)
            .animation(.snappy18, value: pose)
            .offset(y: lifted ? -6 : 4)
            .rotationEffect(.degrees(lifted ? 2 : -2))
            .onAppear {
                guard !reduceMotion else { return }
                withAnimation(.easeInOut(duration: 1.8).repeatForever(autoreverses: true)) { lifted = true }
            }
    }
}

/// A pill label such as "Chặng 1 · Bài 2".
struct Badge: View {
    let text: String
    var accent: Accent = .honey

    var body: some View {
        Text(text)
            .font(.display(13, .bold, relativeTo: .caption))
            .foregroundStyle(accent.ink)
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .background(Capsule().fill(accent.soft))
            .overlay(Capsule().strokeBorder(accent.fill.opacity(0.3), lineWidth: 1))
    }
}

/// Shakes its content once each time its value steps by one; used for a wrong answer.
struct Shake: GeometryEffect {
    var travel: CGFloat = 9
    var animatableData: CGFloat

    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(translationX: travel * sin(animatableData * .pi * 4), y: 0))
    }
}

/// The "not that one" wobble. It stays still when the device asks for reduced motion;
/// the sound and the dimmed tile already say the same thing.
struct MistakeShake: ViewModifier {
    let count: Int
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content.modifier(Shake(travel: reduceMotion ? 0 : 9, animatableData: CGFloat(count)))
    }
}

/// Lays children out in rows that wrap, centred. Used for answer tiles and word chips.
struct FlowLayout: Layout {
    var spacing: CGFloat = 12

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = arrange(width: proposal.width ?? .infinity, subviews: subviews)
        let height = rows.reduce(0) { $0 + $1.height } + spacing * CGFloat(max(0, rows.count - 1))
        return CGSize(width: proposal.width ?? (rows.map(\.width).max() ?? 0), height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in arrange(width: bounds.width, subviews: subviews) {
            var x = bounds.minX + (bounds.width - row.width) / 2
            for index in row.indices {
                let size = subviews[index].sizeThatFits(.unspecified)
                subviews[index].place(at: CGPoint(x: x, y: y + (row.height - size.height) / 2), proposal: ProposedViewSize(size))
                x += size.width + spacing
            }
            y += row.height + spacing
        }
    }

    private struct Row {
        var indices: [Int] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    /// Wraps as late as it can, then narrows the rows until they are about equal, so six chips
    /// fall three and three instead of five and one left alone.
    private func arrange(width: CGFloat, subviews: Subviews) -> [Row] {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let rows = wrap(sizes, width: width)
        guard rows.count > 1, width.isFinite else { return rows }
        var low = sizes.map(\.width).max() ?? 0
        var high = width
        for _ in 0..<10 where high - low > 1 {
            let middle = (low + high) / 2
            if wrap(sizes, width: middle).count <= rows.count { high = middle } else { low = middle }
        }
        return wrap(sizes, width: high)
    }

    private func wrap(_ sizes: [CGSize], width: CGFloat) -> [Row] {
        var rows: [Row] = [Row()]
        for (index, size) in sizes.enumerated() {
            let last = rows.count - 1
            let needed = rows[last].indices.isEmpty ? size.width : rows[last].width + spacing + size.width
            if needed > width, !rows[last].indices.isEmpty {
                rows.append(Row(indices: [index], width: size.width, height: size.height))
            } else {
                rows[last].width = needed
                rows[last].height = max(rows[last].height, size.height)
                rows[last].indices.append(index)
            }
        }
        return rows
    }
}

/// Paper confetti for a finished lesson. Draws nothing under Reduce Motion.
struct ConfettiView: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var pieces: [Piece] = (0..<70).map { _ in Piece() }
    @State private var start = Date()

    private struct Piece {
        let x = Double.random(in: 0...1)
        let delay = Double.random(in: 0...0.9)
        let speed = Double.random(in: 0.25...0.5)
        let sway = Double.random(in: 10...36)
        let size = Double.random(in: 7...13)
        let spin = Double.random(in: 1...4)
        let accent = Accent.allCases.randomElement() ?? .coral
    }

    var body: some View {
        if !reduceMotion {
            TimelineView(.animation) { timeline in
                Canvas { context, size in
                    let elapsed = timeline.date.timeIntervalSince(start)
                    for piece in pieces {
                        let t = elapsed - piece.delay
                        guard t > 0 else { continue }
                        let y = -20 + t * piece.speed * size.height
                        guard y < size.height + 20 else { continue }
                        let x = piece.x * size.width + sin(t * 2.4 + piece.x * 9) * piece.sway
                        var local = context
                        local.translateBy(x: x, y: y)
                        local.rotate(by: .radians(t * piece.spin))
                        local.opacity = min(1, max(0, 1.4 - t * 0.28))
                        local.fill(
                            Path(roundedRect: CGRect(x: -piece.size / 2, y: -piece.size / 3, width: piece.size, height: piece.size * 0.66), cornerRadius: 2),
                            with: .color(piece.accent.fill)
                        )
                    }
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }
}
