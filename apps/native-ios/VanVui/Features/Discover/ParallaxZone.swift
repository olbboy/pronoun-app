import SwiftUI

/// Three pop-up paintings in three layers that slide against each other as the child drags or tilts.
struct ParallaxZone: View {
    let launch: DiscoverLaunch
    let active: Bool

    fileprivate enum Plane: CGFloat {
        /// How far each layer travels, as a share of the picture width. Near moves against the far.
        case far = 0.018
        case mid = -0.012
        case near = -0.05
    }

    fileprivate struct Spot: Identifiable {
        let word: String
        let plane: Plane
        let at: CGPoint
        var id: String { word }
    }

    fileprivate enum Motes { case petals, dust, fireflies }

    fileprivate struct Scene {
        let file: String
        let title: String
        let midShift: CGFloat
        let nearShift: CGFloat
        let motes: Motes
        let spots: [Spot]
    }

    private static let scenes: [Scene] = [
        Scene(file: "s1", title: "Làng xuân", midShift: 0, nearShift: 0, motes: .petals, spots: [
                Spot(word: "nhà", plane: .far, at: CGPoint(x: 0.42, y: 0.63)),
                Spot(word: "suối", plane: .far, at: CGPoint(x: 0.36, y: 0.86)),
                Spot(word: "chim", plane: .mid, at: CGPoint(x: 0.68, y: 0.44)),
                Spot(word: "cầu", plane: .mid, at: CGPoint(x: 0.73, y: 0.84)),
                Spot(word: "bướm", plane: .near, at: CGPoint(x: 0.31, y: 0.30)),
                Spot(word: "đèn", plane: .near, at: CGPoint(x: 0.19, y: 0.45)),
              ]),
        Scene(file: "s2", title: "Xưởng đồ chơi", midShift: -0.022, nearShift: 0.028, motes: .dust, spots: [
                Spot(word: "chuông", plane: .mid, at: CGPoint(x: 0.15, y: 0.80)),
                Spot(word: "đèn", plane: .mid, at: CGPoint(x: 0.31, y: 0.46)),
                Spot(word: "trống", plane: .mid, at: CGPoint(x: 0.62, y: 0.60)),
                Spot(word: "chong chóng", plane: .near, at: CGPoint(x: 0.76, y: 0.38)),
                Spot(word: "thuyền", plane: .near, at: CGPoint(x: 0.83, y: 0.78)),
              ]),
        Scene(file: "s3", title: "Vịnh trăng", midShift: 0, nearShift: 0, motes: .fireflies, spots: [
                Spot(word: "trăng", plane: .far, at: CGPoint(x: 0.84, y: 0.15)),
                Spot(word: "núi", plane: .far, at: CGPoint(x: 0.16, y: 0.34)),
                Spot(word: "buồm", plane: .mid, at: CGPoint(x: 0.36, y: 0.50)),
                Spot(word: "thuyền", plane: .mid, at: CGPoint(x: 0.36, y: 0.80)),
                Spot(word: "đèn", plane: .near, at: CGPoint(x: 0.80, y: 0.33)),
                Spot(word: "sen", plane: .near, at: CGPoint(x: 0.75, y: 0.86)),
              ]),
    ]

    /// Eased view angle. A plain object: it changes every frame and nothing else needs to observe it.
    private final class Look {
        var current = CGPoint.zero
        var goal = CGPoint.zero
        var base = CGPoint.zero
    }

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var index: Int
    @State private var look = Look()
    @State private var said: String?
    /// Bumped on drag so the picture redraws even when the animation clock is stopped.
    @State private var nudge = 0

    init(launch: DiscoverLaunch, active: Bool) {
        self.launch = launch
        self.active = active
        _index = State(initialValue: min(max(launch.item, 0), Self.scenes.count - 1))
    }

    private var scene: Scene { Self.scenes[index] }

    var body: some View {
        GeometryReader { proxy in
            // Wider than tall: the picture takes the full height and the words sit beside it.
            let beside = proxy.size.width > proxy.size.height * 1.1
            // An upright iPad: bigger chips, and a taller picture with no slack around it.
            let large = proxy.size.width >= 700 && proxy.size.height > proxy.size.width
            let aspect: CGFloat = large ? 1.15 : proxy.size.width < 600 ? 0.95 : 1.5
            let layout = beside ? AnyLayout(HStackLayout(spacing: 14)) : AnyLayout(VStackLayout(spacing: 12))
            layout {
                stage(aspect)
                    .frame(maxHeight: beside ? .infinity : proxy.size.width / aspect)
                strip(panel: beside)
                    .frame(maxWidth: beside ? min(260, proxy.size.width * 0.32) : .infinity)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .onChange(of: index) {
            look.current = .zero
            look.goal = .zero
            look.base = .zero
            said = nil
        }
    }

    private func stage(_ aspect: CGFloat) -> some View {
        GeometryReader { proxy in
            // Narrow screens get a taller window and pan across the picture.
            let height = max(1, min(proxy.size.height, proxy.size.width / aspect))
            let frame = CGSize(width: min(proxy.size.width, height * 16 / 9), height: height)
            picture(in: frame)
                .frame(width: frame.width, height: frame.height)
                .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).strokeBorder(.white, lineWidth: 5))
                .craftShadow(.large)
                .position(x: proxy.size.width / 2, y: proxy.size.height / 2)
        }
    }

    private func picture(in window: CGSize) -> some View {
        // The picture covers the window with spare margin so no edge ever shows.
        let width = max(window.width, window.height * 16 / 9) * 1.12
        let size = CGSize(width: width, height: width * 9 / 16)
        let spare = CGSize(width: (size.width - window.width) / 2, height: (size.height - window.height) / 2)

        return TimelineView(.animation(paused: !active || reduceMotion)) { timeline in
            let view = eased()
            let time = reduceMotion ? 0 : timeline.date.timeIntervalSinceReferenceDate
            let _ = nudge
            // Cropped screens pan the whole picture as well as parting the layers.
            let pan = CGSize(width: -view.x * max(0, spare.width - size.width * 0.05), height: -view.y * spare.height * 0.4)

            func offset(_ plane: Plane, shift: CGFloat = 0) -> CGSize {
                CGSize(width: pan.width + size.width * (shift - view.x * plane.rawValue),
                       height: pan.height - size.height * view.y * plane.rawValue * 0.6)
            }

            return ZStack {
                layer("scene", size: size).offset(offset(.far))
                MoteCanvas(kind: scene.motes, time: time, front: false)
                    .frame(width: window.width, height: window.height)
                layer("mid", size: size).offset(offset(.mid, shift: scene.midShift))
                layer("near", size: size).offset(offset(.near, shift: scene.nearShift))
                MoteCanvas(kind: scene.motes, time: time, front: true)
                    .frame(width: window.width, height: window.height)
                ForEach(scene.spots) { spot in
                    let move = offset(spot.plane, shift: spot.plane == .mid ? scene.midShift : spot.plane == .near ? scene.nearShift : 0)
                    let x = (spot.at.x - 0.5) * size.width + move.width
                    let y = (spot.at.y - 0.5) * size.height + move.height
                    // Every word stays on the picture. One whose thing is out of view waits at the edge
                    // with an arrow, and a tap turns the picture towards it.
                    let large = window.width >= 600
                    // Half of the longest a tag can be: its letters plus speaker, arrow and padding.
                    let half = CGFloat(spot.word.count) * (large ? 8.5 : 6) + (large ? 52 : 42)
                    let edge = window.width / 2 - half - 8
                    let away = abs(x) > window.width / 2 - 24
                    WordTag(word: spot.word, found: said == spot.word, towards: away ? (x < 0 ? .leading : .trailing) : nil, large: large) { speak(spot) }
                        .offset(x: min(edge, max(-edge, x)), y: min(window.height / 2 - 40, max(40 - window.height / 2, y)))
                }
            }
            .frame(width: window.width, height: window.height)
        }
        .contentShape(Rectangle())
        .gesture(
            DragGesture(minimumDistance: 4)
                .onChanged { value in
                    let x = look.base.x - value.translation.width / (window.width * 0.4)
                    let y = look.base.y - value.translation.height / (window.height * 0.45)
                    look.goal = CGPoint(x: min(1, max(-1, x)), y: min(1, max(-1, y)))
                    nudge &+= 1
                }
                .onEnded { _ in look.base = look.goal }
        )
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Tranh nổi \(scene.title) gồm ba lớp. Kéo để nhìn quanh.")
        .accessibilityAction(named: "Nhìn sang trái") { look.goal.x = -1; look.base = look.goal; nudge &+= 1 }
        .accessibilityAction(named: "Nhìn sang phải") { look.goal.x = 1; look.base = look.goal; nudge &+= 1 }
        .accessibilityAction(named: "Nhìn thẳng") { look.goal = .zero; look.base = .zero; nudge &+= 1 }
    }

    private func eased() -> CGPoint {
        var goal = look.goal
        if model.progress.settings.tiltEnabled && model.tilt.isAvailable && !reduceMotion {
            goal.x = min(1, max(-1, goal.x + model.tilt.x))
            goal.y = min(1, max(-1, goal.y + model.tilt.y))
        }
        let k: CGFloat = reduceMotion ? 1 : 0.12
        look.current.x += (goal.x - look.current.x) * k
        look.current.y += (goal.y - look.current.y) * k
        return look.current
    }

    @ViewBuilder
    private func layer(_ name: String, size: CGSize) -> some View {
        if let image = ImageStore.image("parallax/\(scene.file)-\(name).webp", maxPixel: 1600) {
            Image(uiImage: image)
                .resizable()
                .frame(width: size.width, height: size.height)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        } else if name == "scene" {
            Label("Chưa mở được tranh", systemImage: "exclamationmark.triangle.fill")
                .font(.reading(18, bold: true))
        }
    }

    private func speak(_ spot: Spot) {
        said = spot.word
        // Turn the picture towards the thing being read.
        look.goal = CGPoint(x: min(1, max(-1, (spot.at.x - 0.5) * 2.4)), y: 0)
        look.base = look.goal
        nudge &+= 1
        model.haptics.tap()
        model.audio.pop()
        Task {
            let epoch = model.audio.epoch
            try? await Task.sleep(for: .milliseconds(200))
            guard epoch == model.audio.epoch else { return }
            await model.sayPhrase(spot.word)
        }
    }

    private func strip(panel: Bool) -> some View {
        PictureStrip(
            cards: Self.scenes.indices.map { StripCard(id: $0, title: Self.scenes[$0].title, label: "Cảnh \(Self.scenes[$0].title)") },
            selection: index, accent: .plum, panel: panel
        ) { i in
            guard i != index else { return }
            index = i
            model.haptics.tick()
            model.audio.pop()
        } picture: { i in
            StripPicture(path: "parallax/\(Self.scenes[i].file)-scene.webp")
                .overlay { StripPicture(path: "parallax/\(Self.scenes[i].file)-mid.webp") }
        }
    }
}

/// Petals, dust or fireflies drifting between the layers.
private struct MoteCanvas: View {
    let kind: ParallaxZone.Motes
    let time: Double
    let front: Bool

    private func noise(_ index: Int, _ salt: Double) -> Double {
        let value = sin(Double(index) * 12.9898 + salt + (front ? 4.1 : 0)) * 43758.5453
        return value - value.rounded(.down)
    }

    var body: some View {
        Canvas { context, size in
            let count = front ? 14 : 26
            for i in 0..<count {
                let scale = (front ? 1.6 : 1) * (0.6 + noise(i, 1))
                let wrap = { (v: Double) -> Double in v - v.rounded(.down) }
                switch kind {
                case .petals:
                    let y = wrap(noise(i, 2) + time * (0.025 + 0.03 * noise(i, 3))) * (size.height + 20) - 10
                    let x = wrap(noise(i, 4) + time * 0.012) * size.width + sin(time + Double(i)) * 18
                    var petal = context
                    petal.translateBy(x: x, y: y)
                    petal.rotate(by: .radians(time * (0.6 + noise(i, 5)) + Double(i)))
                    petal.fill(Path(ellipseIn: CGRect(x: -5 * scale, y: -3 * scale, width: 10 * scale, height: 6 * scale)),
                               with: .color(Color(red: 1, green: 0.68, blue: 0.76).opacity(0.85)))
                case .dust, .fireflies:
                    let firefly = kind == .fireflies
                    let y = wrap(noise(i, 2) - time * (0.008 + 0.014 * noise(i, 3))) * size.height
                    let x = noise(i, 4) * size.width + sin(time * 0.7 + Double(i) * 1.7) * (firefly ? 30 : 10)
                    let blink = firefly ? max(0, sin(time * 2.2 + Double(i) * 2.3)) : 0.55 + 0.45 * sin(time + Double(i))
                    let radius = (firefly ? 9 : 5) * scale
                    let color = firefly ? Color(red: 0.86, green: 1, blue: 0.5) : Color(red: 1, green: 0.9, blue: 0.65)
                    let center = CGPoint(x: x, y: y)
                    var glow = context
                    glow.blendMode = .plusLighter
                    glow.fill(Path(ellipseIn: CGRect(x: x - radius, y: y - radius, width: radius * 2, height: radius * 2)),
                              with: .radialGradient(Gradient(colors: [color.opacity(0.95 * blink), color.opacity(0)]),
                                                    center: center, startRadius: 0, endRadius: radius))
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
