import SwiftUI
import VanVuiCore

/// Six folk toys and two big scenes, all real 3D.
struct WorkshopZone: View {
    let launch: DiscoverLaunch
    let active: Bool

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var stage = StageController()
    @State private var selection: Exhibit
    @State private var hour: Double

    init(launch: DiscoverLaunch, active: Bool) {
        self.launch = launch
        self.active = active
        _selection = State(initialValue: Exhibit.all[min(max(launch.item, 0), Exhibit.all.count - 1)])
        _hour = State(initialValue: launch.hour ?? 0.68)
    }

    var body: some View {
        GeometryReader { proxy in
            // Wider than tall: the picture takes the full height and the words sit beside it.
            let beside = proxy.size.width > proxy.size.height * 1.1
            let narrow = proxy.size.width < 560
            // One layout that changes shape: swapping view trees would tear down the live 3D view.
            let layout = beside ? AnyLayout(HStackLayout(spacing: 14)) : AnyLayout(VStackLayout(spacing: 10))
            layout {
                stageCard
                if beside {
                    ScrollView {
                        VStack(spacing: 10) {
                            WordPlaque(syllables: selection.syllables, compact: true)
                            strip(panel: true)
                        }
                    }
                    .scrollIndicators(.hidden)
                    .frame(width: min(320, proxy.size.width * 0.4))
                } else {
                    WordPlaque(syllables: selection.syllables, compact: narrow)
                    strip(panel: false)
                }
            }
        }
        .task(id: selection.id) {
            stage.reduceMotion = reduceMotion
            stage.hour = hour
            await stage.show(selection)
        }
        .task {
            guard launch.autoReact else { return }
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.3))
                stage.react()
            }
        }
        .onChange(of: active, initial: true) { stage.paused = !active }
        .onChange(of: reduceMotion, initial: true) { stage.reduceMotion = reduceMotion }
        .onChange(of: hour) { stage.hour = hour }
    }

    private var stageCard: some View {
        ToyStage(controller: stage, exhibit: selection, hour: hour, active: active, onTap: tapExhibit)
            .overlay(alignment: .bottom) {
                if selection.kind == .pavilion {
                    SunSlider(hour: $hour).padding(12)
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).strokeBorder(Palette.honeyLip.opacity(0.35), lineWidth: 2))
            .background(CardShadow())
    }

    private func tapExhibit() {
        stage.react()
        model.haptics.thud()
        switch selection.kind {
        case .trong: model.audio.pop()
        case .chuong, .den, .pavilion: model.audio.chime()
        case .chong, .dieu: model.audio.boing()
        case .thuyen, .ship: model.audio.tap()
        }
        let name = selection.name
        Task {
            // Let the toy's own sound land before the word.
            let epoch = model.audio.epoch
            try? await Task.sleep(for: .milliseconds(380))
            guard epoch == model.audio.epoch else { return }
            await model.sayPhrase(name)
        }
    }

    private func strip(panel: Bool) -> some View {
        PictureStrip(
            cards: Exhibit.all.indices.map {
                let exhibit = Exhibit.all[$0]
                return StripCard(id: $0, title: exhibit.name, label: exhibit.isScene ? "Cảnh \(exhibit.name)" : "Đồ chơi \(exhibit.name)")
            },
            selection: Exhibit.all.firstIndex(of: selection) ?? 0, accent: .jade, panel: panel
        ) { i in
            guard Exhibit.all[i] != selection else { return tapExhibit() }
            model.haptics.tick()
            model.audio.tap()
            selection = Exhibit.all[i]
            Task { await model.sayPhrase(selection.name) }
        } picture: { i in
            StripPicture(path: "illustrations/\(Exhibit.all[i].card).webp")
        }
    }
}
