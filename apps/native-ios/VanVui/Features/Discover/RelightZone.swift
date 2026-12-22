import SwiftUI

/// Four painted dioramas lit by the child's finger. Finding a thing with the lamp reads its name.
struct RelightZone: View {
    let launch: DiscoverLaunch
    let active: Bool

    fileprivate struct Spot: Identifiable {
        let word: String
        /// Position in the painting, 0…1.
        let at: CGPoint
        var id: String { word }
    }

    fileprivate struct Painting {
        let file: String
        let title: String
        let spots: [Spot]
    }

    private static let paintings: [Painting] = [
        Painting(file: "village", title: "Làng quê", spots: [
            Spot(word: "đình", at: CGPoint(x: 0.36, y: 0.42)), Spot(word: "cầu", at: CGPoint(x: 0.70, y: 0.68)),
            Spot(word: "hoa", at: CGPoint(x: 0.22, y: 0.12)), Spot(word: "núi", at: CGPoint(x: 0.72, y: 0.16)),
        ]),
        Painting(file: "workshop", title: "Xưởng gỗ", spots: [
            Spot(word: "chuông", at: CGPoint(x: 0.17, y: 0.55)), Spot(word: "trống", at: CGPoint(x: 0.49, y: 0.66)),
            Spot(word: "chong chóng", at: CGPoint(x: 0.61, y: 0.40)), Spot(word: "thuyền", at: CGPoint(x: 0.81, y: 0.73)),
        ]),
        Painting(file: "moon-bay", title: "Vịnh trăng", spots: [
            Spot(word: "trăng", at: CGPoint(x: 0.65, y: 0.17)), Spot(word: "buồm", at: CGPoint(x: 0.36, y: 0.35)),
            Spot(word: "núi", at: CGPoint(x: 0.85, y: 0.45)), Spot(word: "sen", at: CGPoint(x: 0.72, y: 0.87)),
        ]),
        Painting(file: "kite-hill", title: "Đồi diều", spots: [
            Spot(word: "diều", at: CGPoint(x: 0.66, y: 0.38)), Spot(word: "mây", at: CGPoint(x: 0.22, y: 0.14)),
            Spot(word: "nhà", at: CGPoint(x: 0.27, y: 0.75)), Spot(word: "cỏ", at: CGPoint(x: 0.78, y: 0.85)),
        ]),
    ]

    private enum Glow: String, CaseIterable, Identifiable {
        case dawn = "Nắng sớm", moon = "Trăng", lantern = "Đèn lồng"

        var id: String { rawValue }
        var symbol: String {
            switch self {
            case .dawn: "sunrise.fill"
            case .moon: "moon.stars.fill"
            case .lantern: "lamp.table.fill"
            }
        }
        var color: SIMD3<Float> {
            switch self {
            case .dawn: [1.05, 0.88, 0.66]
            case .moon: [0.62, 0.78, 1.15]
            case .lantern: [1.25, 0.66, 0.24]
            }
        }
        var ambient: SIMD3<Float> {
            switch self {
            case .dawn: [0.80, 0.76, 0.74]
            case .moon: [0.36, 0.42, 0.62]
            case .lantern: [0.46, 0.36, 0.34]
            }
        }
        var reach: Float {
            switch self {
            case .dawn: 0.62
            case .moon: 0.46
            case .lantern: 0.34
            }
        }
        var next: Glow {
            let all = Self.allCases
            return all[((all.firstIndex(of: self) ?? 0) + 1) % all.count]
        }
        var accent: Accent {
            switch self {
            case .dawn: .honey
            case .moon: .ocean
            case .lantern: .coral
            }
        }
    }

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var index: Int
    @State private var renderer: RelightRenderer?
    /// Index of the painting whose textures are on the GPU.
    @State private var shown: Int?
    @State private var failed = false
    @State private var glow = Glow.dawn
    @State private var lamp = CGPoint(x: 0.3, y: 0.35)
    @State private var touching = false
    @State private var found: Set<String> = []
    /// An upright iPad: bigger chips and a taller painting.
    @State private var large = false

    init(launch: DiscoverLaunch, active: Bool) {
        self.launch = launch
        self.active = active
        _index = State(initialValue: min(max(launch.item, 0), Self.paintings.count - 1))
    }

    private var painting: Painting { Self.paintings[index] }
    private var usesTilt: Bool { model.progress.settings.tiltEnabled && model.tilt.isAvailable && !reduceMotion }

    var body: some View {
        GeometryReader { proxy in
            // Wider than tall: the picture takes the full height and the words sit beside it.
            let beside = proxy.size.width > proxy.size.height * 1.1
            let layout = beside ? AnyLayout(HStackLayout(spacing: 14)) : AnyLayout(VStackLayout(spacing: 14))
            layout {
                stage
                    .frame(maxHeight: beside ? .infinity : proxy.size.width / (large || proxy.size.width < 560 ? 1.12 : 3 / 2))
                if beside {
                    ScrollView {
                        VStack(spacing: 12) {
                            words
                            strip(panel: true)
                        }
                    }
                    .scrollIndicators(.hidden)
                    .frame(width: min(300, proxy.size.width * 0.38))
                } else {
                    words
                    strip(panel: false)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .onChange(of: proxy.size.width >= 700 && proxy.size.height > proxy.size.width, initial: true) { _, value in large = value }
        }
        .task(id: index) {
            shown = nil
            failed = false
            found = []
            if renderer == nil { renderer = await RelightRenderer.make() }
            let plate = await RelightPlate.load(painting.file)
            guard !Task.isCancelled else { return }
            if let renderer, let plate, renderer.load(plate) {
                shown = index
            } else {
                failed = true
            }
        }
        .onChange(of: glow) { model.haptics.tick() }
    }

    // MARK: Painting

    private var stage: some View {
        GeometryReader { proxy in
            // Nearly the whole painting on a wide screen; a phone crops more of the sides to gain height.
            let narrowest = proxy.size.width < 600 || large ? 1.12 : 1.3
            let aspect = max(narrowest, min(16.0 / 9.0, proxy.size.width / max(1, proxy.size.height)))
            let height = max(1, min(proxy.size.height, proxy.size.width / aspect))
            let frame = CGSize(width: height * aspect, height: height)
            let full = CGSize(width: height * 16 / 9, height: height)

            Group {
                if let renderer, let shown {
                    lit(renderer, plateID: shown, size: full, window: frame)
                } else if failed {
                    Label("Chưa mở được tranh này", systemImage: "exclamationmark.triangle.fill")
                        .font(.reading(18, bold: true))
                        .foregroundStyle(.white)
                } else {
                    ProgressView().controlSize(.large).tint(.white)
                }
            }
            .frame(width: frame.width, height: frame.height)
            .background(Color(red: 0.1, green: 0.08, blue: 0.12))
            .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).strokeBorder(Palette.honeyLip.opacity(0.4), lineWidth: 3))
            .overlay(alignment: .topTrailing) { lampButton.padding(12) }
            .background(CardShadow())
            .position(x: proxy.size.width / 2, y: proxy.size.height / 2)
        }
    }

    private func lit(_ renderer: RelightRenderer, plateID: Int, size: CGSize, window: CGSize) -> some View {
        let crop = (size.width - window.width) / 2
        let moving = active && !touching && usesTilt
        return TimelineView(.animation(minimumInterval: 1.0 / 30.0, paused: !moving)) { timeline in
            let _ = timeline.date
            let at = lampPosition
            let lean = reduceMotion ? CGSize.zero : CGSize(width: (at.x - 0.5) * 2, height: (at.y - 0.5) * 2)
            ZStack(alignment: .topLeading) {
                RelightSurface(renderer: renderer, plateID: plateID, uniforms: RelightUniforms(
                    lampColor: SIMD4(glow.color, 1),
                    ambient: SIMD4(glow.ambient, 1),
                    lamp: SIMD2(Float(at.x), Float(at.y)),
                    lean: SIMD2(Float(lean.width), Float(lean.height)),
                    size: SIMD2(Float(size.width), Float(size.height)),
                    reach: glow.reach,
                    height: 0.24,
                    debugMap: Float(launch.debugMap)
                ))
                .frame(width: size.width, height: size.height)
                lampOrb
                    .position(x: at.x * size.width, y: at.y * size.height)
                    .allowsHitTesting(false)
                ForEach(painting.spots.filter { found.contains($0.word) }) { spot in
                    WordTag(word: spot.word, found: true, large: large) { say(spot.word) }
                        .position(x: min(max(spot.at.x * size.width, crop + 60), size.width - crop - 60),
                                  y: max(36, spot.at.y * size.height - 40))
                        .transition(.scale.combined(with: .opacity))
                }
            }
            .frame(width: size.width, height: size.height)
        }
        .contentShape(Rectangle())
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { value in
                    touching = true
                    move(to: CGPoint(x: value.location.x / size.width, y: value.location.y / size.height), size: size)
                }
                .onEnded { _ in touching = false }
        )
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Tranh \(painting.title). Ngón tay là ngọn đèn, kéo để soi và tìm vật.")
        .frame(width: window.width, height: window.height)
    }

    private var lampOrb: some View {
        ZStack {
            Circle()
                .fill(RadialGradient(colors: [.white, Color(red: Double(min(1, glow.color.x)), green: Double(min(1, glow.color.y)), blue: Double(min(1, glow.color.z))).opacity(0.85), .clear], center: .center, startRadius: 0, endRadius: 30))
                .frame(width: 60, height: 60)
            Circle().strokeBorder(.white.opacity(touching ? 0.9 : 0.45), lineWidth: 2).frame(width: 46, height: 46)
        }
        .blendMode(.plusLighter)
        .accessibilityHidden(true)
    }

    private var lampPosition: CGPoint {
        guard usesTilt, !touching else { return lamp }
        return CGPoint(x: min(1, max(0, lamp.x + model.tilt.x * 0.45)), y: min(1, max(0, lamp.y + model.tilt.y * 0.45)))
    }

    private func move(to point: CGPoint, size: CGSize) {
        lamp = CGPoint(x: min(1, max(0, point.x)), y: min(1, max(0, point.y)))
        let aspect = size.width / size.height
        for spot in painting.spots where !found.contains(spot.word) {
            if hypot((spot.at.x - lamp.x) * aspect, spot.at.y - lamp.y) < 0.13 {
                discover(spot)
                break
            }
        }
    }

    private func discover(_ spot: Spot) {
        withAnimation(reduceMotion ? nil : .bouncy) { _ = found.insert(spot.word) }
        model.haptics.success()
        model.audio.chime()
        let done = found.count == painting.spots.count
        Task {
            // If a voice started or was stopped meanwhile (the child left or moved on), stay quiet.
            let epoch = model.audio.epoch
            try? await Task.sleep(for: .milliseconds(450))
            guard epoch == model.audio.epoch else { return }
            let heard = await model.sayPhrase(spot.word)
            if done, heard { await model.audio.praise(.finish) }
        }
    }

    private func say(_ word: String) {
        model.haptics.tap()
        Task { await model.sayPhrase(word) }
    }

    // MARK: Controls

    private var words: some View {
        FlowLayout(spacing: large ? 14 : 6) {
            ForEach(painting.spots) { spot in
                let seen = found.contains(spot.word)
                Button {
                    if !seen { lamp = spot.at; discover(spot) } else { say(spot.word) }
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: seen ? "star.fill" : "magnifyingglass")
                            .font(.system(size: large ? 20 : 14, weight: .bold))
                            .foregroundStyle(seen ? Palette.honey : Palette.mutedForeground)
                        Text(spot.word).font(.display(large ? 32 : 20, .heavy, relativeTo: .title3))
                    }
                }
                .buttonStyle(TileButtonStyle(accent: seen ? .bamboo : .jade, selected: seen, minSize: large ? 84 : Metrics.touch, horizontalPadding: large ? 20 : 9))
                .accessibilityLabel(seen ? "\(spot.word), đã tìm thấy. Nghe lại" : "Tìm \(spot.word). Chạm để đèn soi tới")
            }
        }
    }

    /// One lamp, three lights: each tap changes it, and it always shows its name.
    private var lampButton: some View {
        Button {
            glow = glow.next
            model.audio.tap()
        } label: {
            HStack(spacing: 8) {
                Image(systemName: glow.symbol)
                    .font(.system(size: 20, weight: .bold))
                    .contentTransition(.symbolEffect(.replace))
                Text(glow.rawValue).font(.display(16, .heavy, relativeTo: .subheadline)).fixedSize()
            }
            .foregroundStyle(glow.accent.ink)
            .padding(.horizontal, 14)
            .frame(minHeight: Metrics.touch)
            .background(Capsule().fill(glow.accent.soft))
            .overlay(Capsule().strokeBorder(.white, lineWidth: 3))
            .shadow(color: .black.opacity(0.25), radius: 8, y: 4)
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("Đổi đèn. Đang là \(glow.rawValue)")
    }

    private func strip(panel: Bool) -> some View {
        PictureStrip(
            cards: Self.paintings.indices.map { StripCard(id: $0, title: Self.paintings[$0].title, label: "Tranh \(Self.paintings[$0].title)") },
            selection: index, accent: .honey, panel: panel
        ) { i in
            guard i != index else { return }
            index = i
            model.haptics.tick()
            model.audio.pop()
        } picture: { i in
            StripPicture(path: "relight/diorama-\(Self.paintings[i].file).webp")
        }
    }
}
