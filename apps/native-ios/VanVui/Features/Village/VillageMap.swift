import SwiftUI
import VanVuiCore

/// The village itself: one painted map whose six places open the six activities.
struct VillageMap: View {
    let art: VillageArt
    /// The whole village in view within this height, or, for the scenes that run to the edges of a
    /// large screen, the area to cover.
    let space: Space
    enum Space { case height(CGFloat), cover(CGSize) }
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// What the map shows. It lags behind the progress, so a finished lesson is seen as a walk.
    @State private var shown: Journey?
    @State private var shownTrack: CurriculumTrack?
    @State private var cheering = false
    /// The stage whose flowers are opening right now; they stand tall while the chick cheers.
    @State private var opening: Int?

    private struct Place: Identifiable {
        let id: Route
        let title: String
        let detail: String
        let accent: Accent
    }

    private let places = [
        Place(id: .letterGarden, title: "Vườn chữ", detail: "29 chữ cái, nghe và tô", accent: .bamboo),
        Place(id: .blendLab, title: "Ghép vần", detail: "Âm đầu, vần và thanh", accent: .ocean),
        Place(id: .toneGarden, title: "Dấu thanh", detail: "Sáu thanh lên xuống", accent: .honey),
        Place(id: .reading, title: "Tập đọc", detail: "Thơ, truyện, bài học", accent: .plum),
        Place(id: .discover, title: "Khám phá", detail: "Tranh nổi và đồ chơi 3D", accent: .jade),
        Place(id: .poemField, title: "Đồng Thơ", detail: "Thả diều và nghe thơ", accent: .coral),
    ]

    var body: some View {
        // No accessibility container around the map: grouping it hid the six buttons from VoiceOver.
        switch space {
        case let .height(limit):
            map
                .aspectRatio(art.size, contentMode: .fit)
                .frame(maxWidth: limit * art.size.width / art.size.height)
                .padding(.bottom, 16)
                .frame(maxWidth: .infinity)
        case let .cover(area):
            let scale = max(area.width / art.size.width, area.height / art.size.height)
            map
                .frame(width: art.size.width * scale, height: art.size.height * scale)
                // What does not fit is sky, and a little meadow on either side.
                .frame(width: area.width, height: area.height, alignment: .bottom)
                .clipped()
        }
    }

    @ViewBuilder private var picture: some View {
        if art.coversScreen {
            Illustration(key: art.key, maxPixel: 1280, meltsIntoPaper: false)
                .mask(LinearGradient(
                    stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.2), .init(color: .black, location: 0.95), .init(color: .clear, location: 1)],
                    startPoint: .top, endPoint: .bottom
                ))
        } else {
            Illustration(key: art.key, maxPixel: 1200)
        }
    }

    private var map: some View {
        Color.clear
            .background { picture }
            .overlay {
                GeometryReader { proxy in
                    let scale = proxy.size.width / art.size.width
                    let journey = shown ?? startingJourney
                    let share = art.road.share(of: journey.position, legs: journey.legs.count)
                    JourneyTrail(road: art.road, share: share, scale: scale)
                    ForEach(Array(journey.legs.enumerated()), id: \.offset) { index, leg in
                        let bed = art.road.bed(index, of: journey.legs.count)
                        FlowerBed(growth: leg.growth)
                            .frame(width: 136 * scale, height: 136 * scale)
                            .scaleEffect(opening == index ? 2.3 : 1, anchor: .bottom)
                            .position(x: bed.x * scale, y: (bed.y - 20) * scale)
                            .zIndex(opening == index ? 1 : 0)
                    }
                    todaysKite(scale: scale)
                    ForEach(places) { place in
                        let frame = art.frame(of: place.id)
                        button(place, labelSize: min(art.coversScreen ? 20 : 17, max(13, 38 * scale)))
                            .frame(width: frame.width * scale, height: frame.height * scale)
                            .position(x: frame.midX * scale, y: frame.midY * scale)
                    }
                    chick(scale: scale, journey: journey)
                        .scaleEffect(cheering ? 1.35 : 1, anchor: .bottom)
                        .modifier(OnRoad(road: art.road, share: share, scale: scale, rise: art.chickSize * 0.44))
                        .zIndex(2)
                }
            }
            .overlay { if opening != nil { ConfettiView() } }
            .task(id: Moment(atHome: model.path.isEmpty, journey: model.journey)) { await catchUp() }
    }

    /// The poem of the day flies over the rice field, so the place says what is in it.
    @ViewBuilder private func todaysKite(scale: CGFloat) -> some View {
        let poems = model.engine.catalog.poems.filter { $0.band == model.ageBand }
        if let poem = model.progress.poemOfTheDay(from: poems, on: .now) {
            let kite = art.kite.at
            let peg = art.kitePeg
            // The string runs from behind the kite down to a peg in the field.
            Path { path in
                path.move(to: CGPoint(x: kite.x * scale, y: kite.y * scale))
                path.addQuadCurve(to: CGPoint(x: peg.x * scale, y: peg.y * scale), control: CGPoint(x: kite.x * scale, y: (peg.y - 8) * scale))
            }
            .stroke(Palette.foreground.opacity(0.5), style: StrokeStyle(lineWidth: max(1.2, 2.4 * scale), lineCap: .round))
            .allowsHitTesting(false)
            PoemKite(poem: poem, done: model.progress.ways(of: poem.id), width: art.kite.width * scale)
                .position(x: art.kite.at.x * scale, y: art.kite.at.y * scale)
                .allowsHitTesting(false)
        }
    }

    /// The chick is the child on the road and the guide: tap it to hear what the map is for.
    private func chick(scale: CGFloat, journey: Journey) -> some View {
        Button {
            model.haptics.tap()
            Task { await model.audio.speak((model.suggestsRest ? GuideLine.rest : .home).clipKey) }
        } label: {
            RoadChick(pose: cheering ? .cheer : model.suggestsRest ? .sleep : .point)
                .frame(width: art.chickSize * scale, height: art.chickSize * scale)
                .frame(minWidth: Metrics.touch, minHeight: Metrics.touch)
                .contentShape(Rectangle())
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("Gà Nắng đang ở bài \(min(journey.lessonsDone + 1, journey.lessonsTotal)) trên \(journey.lessonsTotal). Chạm để nghe chỉ đường")
    }

    private struct Moment: Equatable {
        let atHome: Bool
        let journey: Journey
    }

    private var startingJourney: Journey { model.replaysLastWalk ? model.journeyBeforeLastLesson : model.journey }

    /// Walks the chick from what the map shows to where the child is now, then opens the flowers.
    private func catchUp() async {
        let target = model.journey
        guard let from = shown ?? (model.replaysLastWalk ? startingJourney : nil), shownTrack ?? model.progress.track == model.progress.track,
              target.position >= from.position, !reduceMotion else {
            shown = target
            shownTrack = model.progress.track
            return
        }
        shown = from
        shownTrack = model.progress.track
        guard model.path.isEmpty, target != from else { return }
        // The page before slides away first.
        try? await Task.sleep(for: .milliseconds(700))
        guard !Task.isCancelled else { return }
        let seconds = min(3.2, 1.1 + (target.position - from.position) * 1.6)
        withAnimation(.easeInOut(duration: seconds)) { shown = from.moved(to: target.position) }
        try? await Task.sleep(for: .seconds(seconds))
        guard !Task.isCancelled else { return }
        let opened = zip(from.legs, target.legs).enumerated().first { $1.0.growth != .bloom && $1.1.growth == .bloom }?.offset
        withAnimation(.spring(duration: 0.8, bounce: 0.45)) {
            shown = target
            opening = opened
            cheering = opened != nil
        }
        guard opened != nil else { return model.haptics.tick() }
        model.audio.chime()
        model.haptics.success()
        try? await Task.sleep(for: .seconds(3.6))
        withAnimation(.spring(duration: 0.6, bounce: 0.2)) {
            opening = nil
            cheering = false
        }
    }

    private func button(_ place: Place, labelSize: CGFloat) -> some View {
        let labelAbove = art.labelsAbove(place.id)
        return Button {
            model.haptics.tap()
            model.audio.tap()
            model.path.append(place.id)
        } label: {
            Color.clear
                .contentShape(Rectangle())
                .overlay(alignment: labelAbove ? .top : .bottom) {
                    Text(place.title)
                        .font(.display(labelSize, .heavy, relativeTo: .headline))
                        .foregroundStyle(place.accent.ink)
                        .fixedSize()
                        .padding(.horizontal, labelSize * 0.8)
                        .padding(.vertical, labelSize * 0.4)
                        .background(Capsule().fill(Palette.card))
                        .overlay(Capsule().strokeBorder(place.accent.fill, lineWidth: 2))
                        .craftShadow(.small)
                        .offset(y: labelSize * (labelAbove ? -0.7 : 1.2))
                }
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("\(place.title). \(place.detail)")
    }
}

/// Gà Nắng cut out of the paper, solid enough to walk in front of the pond and the flowers.
private struct RoadChick: View {
    let pose: Mascot.Pose

    private var key: String {
        switch pose {
        case .cheer: "journey-chick-vui"
        case .sleep: "journey-chick-ngu"
        default: "journey-chick-chi"
        }
    }

    var body: some View {
        Illustration(key: key, maxPixel: 400, meltsIntoPaper: false)
            .id(key)
            .transition(.opacity)
    }
}

/// The plants at the end of a stage: a sprout, then buds, then open flowers.
private struct FlowerBed: View {
    let growth: Journey.Growth

    private var key: String {
        switch growth {
        case .sprout: "journey-sprout"
        case .bud: "journey-bud"
        case .bloom: "journey-bloom"
        }
    }

    var body: some View {
        Illustration(key: key, maxPixel: 320, meltsIntoPaper: false)
            .id(key)
            .transition(.scale(scale: 0.4, anchor: .bottom).combined(with: .opacity))
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}
