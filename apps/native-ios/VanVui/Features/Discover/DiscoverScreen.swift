import SwiftUI
import VanVuiCore

/// The three corners of "Khám phá".
enum DiscoverZone: String, CaseIterable, Identifiable {
    case toys, relight, stage

    var id: String { rawValue }

    var title: String {
        switch self {
        case .toys: "Xưởng đồ chơi"
        case .relight: "Tranh đổi sáng"
        case .stage: "Tranh nổi"
        }
    }

    var guide: GuideLine {
        switch self {
        case .toys: .toys
        case .relight: .relight
        case .stage: .stage
        }
    }


    var symbol: String {
        switch self {
        case .toys: "cube.fill"
        case .relight: "flashlight.on.fill"
        case .stage: "square.3.layers.3d"
        }
    }
}

/// Launch switches used by QA runs: `-route discover -zone relight -item 2`.
struct DiscoverLaunch {
    var zone: DiscoverZone = .toys
    var item = 0
    /// Replays the toy reaction on a timer so a screenshot can catch it.
    var autoReact = false
    /// 0 dawn … 1 night, for the pavilion.
    var hour: Double?
    /// Shows a relight data map instead of the painting: 1 normal, 2 depth, 3 roughness.
    var debugMap = 0

    init(arguments: [String] = ProcessInfo.processInfo.arguments) {
        func value(after flag: String) -> String? {
            guard let index = arguments.firstIndex(of: flag), index + 1 < arguments.count else { return nil }
            return arguments[index + 1]
        }
        zone = value(after: "-zone").flatMap(DiscoverZone.init(rawValue:)) ?? .toys
        item = value(after: "-item").flatMap(Int.init) ?? 0
        autoReact = value(after: "-react") != nil
        hour = value(after: "-hour").flatMap(Double.init)
        debugMap = value(after: "-debugmap").flatMap(Int.init) ?? 0
    }
}

struct DiscoverScreen: View {
    @Environment(AppModel.self) private var model
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private let launch = DiscoverLaunch()
    @State private var zone = DiscoverLaunch().zone
    @State private var visible = false

    var body: some View {
        GeometryReader { proxy in
            // A phone on its side has no room for a second row of chrome.
            let short = proxy.size.height < 500
            KidScreen(title: "Khám phá", accent: .jade, scrolls: false, guide: zone.guide, trailing: {
                if short { picker(compact: true) }
            }) {
                VStack(spacing: 12) {
                    if !short { picker(compact: proxy.size.width < 560) }
                    // Only the zone on screen is alive: one 3D view, one set of draw loops.
                    Group {
                        switch zone {
                        case .toys: WorkshopZone(launch: launch, active: isActive)
                        case .relight: RelightZone(launch: launch, active: isActive)
                        case .stage: ParallaxZone(launch: launch, active: isActive)
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
        }
        .onChange(of: zone) { Task { await model.guide(zone.guide) } }
        .onAppear { visible = true; updateTilt() }
        .onDisappear { visible = false; model.tilt.stop(); model.audio.stop() }
        .onChange(of: scenePhase) { updateTilt() }
        .onChange(of: model.progress.settings.tiltEnabled) { updateTilt() }
        .onChange(of: reduceMotion) { updateTilt() }
    }

    private var isActive: Bool { visible && scenePhase == .active }

    private func updateTilt() {
        if isActive && model.progress.settings.tiltEnabled && !reduceMotion {
            model.tilt.start()
        } else {
            model.tilt.stop()
        }
    }

    private func picker(compact: Bool) -> some View {
        HStack(spacing: 8) {
            ForEach(DiscoverZone.allCases) { item in
                let selected = zone == item
                Button {
                    guard zone != item else { return }
                    model.haptics.tick()
                    model.audio.tap()
                    model.audio.stop()
                    zone = item
                } label: {
                    let layout = compact ? AnyLayout(VStackLayout(spacing: 2)) : AnyLayout(HStackLayout(spacing: 8))
                    layout {
                        Image(systemName: item.symbol)
                            .font(.system(size: compact ? 18 : 22, weight: .bold))
                        Text(item.title)
                            .font(.display(compact ? 12 : 17, .heavy, relativeTo: .subheadline))
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                    }
                    .foregroundStyle(selected ? Accent.jade.onFill : Accent.jade.ink)
                    .padding(.horizontal, 8)
                    .frame(maxWidth: .infinity, minHeight: Metrics.touch)
                    .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(selected ? Accent.jade.fill : Palette.card))
                    .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(selected ? Accent.jade.lip : Accent.jade.fill.opacity(0.45)).offset(y: 4))
                    .padding(.bottom, 4)
                }
                .buttonStyle(PressScaleStyle())
                .accessibilityLabel(item.title)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .frame(maxWidth: compact ? 420 : 760)
    }
}
