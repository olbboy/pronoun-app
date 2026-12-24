import SwiftUI
import VanVuiCore

nonisolated extension RelightPlate {
    /// Derives the relief of a watercolour from the painting itself, so the poems need no extra files:
    /// paint stands above bare paper, broad shapes come from a wide blur and brush edges from a narrow one.
    @concurrent
    static func watercolour(_ key: String) async -> RelightPlate? {
        let url = Bundle.main.bundleURL.appending(path: "illustrations/\(key).webp")
        guard let paint = decode(url, maxPixel: 1200), let small = decode(url, maxPixel: 320) else { return nil }
        let width = small.width, height = small.height
        let light = (0..<(width * height)).map { index -> Float in
            let r = Float(small.bytes[index * 4]), g = Float(small.bytes[index * 4 + 1]), b = Float(small.bytes[index * 4 + 2])
            return 0.45 * (max(r, g, b) - min(r, g, b)) / 255 + 0.55 * (0.3 * r + 0.59 * g + 0.11 * b) / 255
        }
        let broad = blur(light, width: width, height: height, radius: 9)
        let fine = blur(light, width: width, height: height, radius: 1)
        let relief = zip(broad, fine).map { $0 * 0.72 + $1 * 0.28 }
        func at(_ x: Int, _ y: Int) -> Float { relief[min(height - 1, max(0, y)) * width + min(width - 1, max(0, x))] }

        var normal = [UInt8](), depth = [UInt8]()
        normal.reserveCapacity(relief.count * 4)
        depth.reserveCapacity(relief.count * 4)
        for y in 0..<height {
            for x in 0..<width {
                let nx = (at(x - 1, y) - at(x + 1, y)) * 7, ny = (at(x, y + 1) - at(x, y - 1)) * 7
                let length = (nx * nx + ny * ny + 1).squareRoot()
                normal += [UInt8(128 + nx / length * 127), UInt8(128 + ny / length * 127), UInt8(128 + 127 / length), 255]
                let level = UInt8(90 + at(x, y) * 90)
                depth += [level, level, level, 255]
            }
        }
        // Paper is matt all over.
        return RelightPlate(layers: [paint, Pixels(width: width, height: height, bytes: normal), Pixels(width: width, height: height, bytes: depth),
                                     Pixels(width: 1, height: 1, bytes: [214, 214, 214, 255])])
    }

    /// A box blur, twice along each axis.
    private static func blur(_ source: [Float], width: Int, height: Int, radius: Int) -> [Float] {
        var from = source
        for _ in 0..<2 {
            for (step, count, stride, rows) in [(1, width, width, height), (width, height, 1, width)] {
                var to = from
                for row in 0..<rows {
                    func at(_ index: Int) -> Float { from[row * stride + min(count - 1, max(0, index)) * step] }
                    var sum = (-radius...radius).reduce(Float(0)) { $0 + at($1) }
                    for index in 0..<count {
                        to[row * stride + index * step] = sum / Float(radius * 2 + 1)
                        sum += at(index + radius + 1) - at(index - radius)
                    }
                }
                from = to
            }
        }
        return from
    }
}

/// The painting of a poem under a low sun. While the teacher reads, the sun crosses the picture with
/// the voice; otherwise it follows a finger, or the way the device is tilted.
struct PoemPainting: View {
    let poem: Poem
    /// 0 to 1 while the poem is read, nil when it is quiet.
    let journey: Double?

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var renderer: RelightRenderer?
    @State private var sun = Self.rest

    private static let rest = CGPoint(x: 0.3, y: 0.28)

    var body: some View {
        GeometryReader { proxy in
            // The painting is square; a lower frame keeps the part where the heroes stand.
            let side = max(proxy.size.width, proxy.size.height)
            let above = (side - proxy.size.height) * poem.artFocus
            ZStack {
                PoemPicture(poem: poem, maxPixel: 1200).frame(width: side, height: side)
                if let renderer {
                    LitPainting(renderer: renderer, sun: lampPosition, side: side)
                        .frame(width: side, height: side)
                        // Lets some of the plain paint through, so white petals do not burn out.
                        .opacity(0.72)
                        .transition(.opacity)
                }
            }
            .offset(y: (side - proxy.size.height) / 2 - above)
            .frame(width: proxy.size.width, height: proxy.size.height)
            .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).strokeBorder(Palette.foreground.opacity(0.12), lineWidth: 1))
            .contentShape(Rectangle())
            // Beside the scroll of the page, not instead of it.
            .simultaneousGesture(DragGesture(minimumDistance: 4).onChanged { value in
                guard journey == nil else { return }
                shine(at: CGPoint(x: value.location.x / side, y: (value.location.y + above) / side), over: 0.25)
            })
        }
        .craftShadow(.medium)
        .task {
            guard !reduceMotion, let maker = await RelightRenderer.make(), let plate = await RelightPlate.watercolour(poem.illustrationKey),
                  !Task.isCancelled, maker.load(plate) else { return }
            withAnimation(.easeOut(duration: 0.5)) { renderer = maker }
        }
        .onChange(of: journey) { _, journey in
            guard let journey else { return shine(at: Self.rest, over: 1.2) }
            // From dawn on the left to evening on the right, highest halfway.
            shine(at: CGPoint(x: 0.04 + 0.92 * journey, y: 0.45 - 0.33 * sin(.pi * journey)), over: 1.4)
        }
        .accessibilityElement()
        .accessibilityLabel("Tranh bài thơ \(poem.title)")
        .accessibilityAddTraits(.isImage)
    }

    private var lampPosition: CGPoint {
        guard journey == nil else { return sun }
        return CGPoint(x: min(1, max(0, sun.x + model.tilt.x * 0.4)), y: min(1, max(0, sun.y + model.tilt.y * 0.4)))
    }

    private func shine(at point: CGPoint, over seconds: Double) {
        guard renderer != nil else { return }
        withAnimation(.easeOut(duration: seconds)) { sun = CGPoint(x: min(1, max(0, point.x)), y: min(1, max(0, point.y))) }
    }
}

/// Redraws only while the sun moves: SwiftUI steps `animatableData`, and a resting sun costs nothing.
private struct LitPainting: View, Animatable {
    let renderer: RelightRenderer
    var sun: CGPoint
    let side: CGFloat

    var animatableData: AnimatablePair<CGFloat, CGFloat> {
        get { AnimatablePair(sun.x, sun.y) }
        set { sun = CGPoint(x: newValue.first, y: newValue.second) }
    }

    var body: some View {
        RelightSurface(renderer: renderer, plateID: 0, uniforms: RelightUniforms(
            // A soft sun: the colours stay as painted, and paper far from it keeps its cream.
            lampColor: SIMD4(0.34, 0.28, 0.18, 1),
            ambient: SIMD4(0.95, 0.94, 0.92, 1),
            lamp: SIMD2(Float(sun.x), Float(sun.y)),
            lean: SIMD2(Float(sun.x - 0.5) * 1.4, Float(sun.y - 0.5) * 1.4),
            size: SIMD2(Float(side), Float(side)),
            reach: 0.6,
            height: 0.26,
            debugMap: 0
        ))
    }
}
