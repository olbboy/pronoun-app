import SwiftUI
import VanVuiCore

/// One poem: its painting, three ways to play with it, and two parts for the family.
struct PoemScreen: View {
    let poemId: String
    @Environment(AppModel.self) private var model
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var session: PoemSession?

    var body: some View {
        Group {
            if let session {
                PoemRoom(session: session)
            } else {
                PaperBackground(accent: .honey)
            }
        }
        .onAppear {
            followTilt()
            guard session == nil, let poem = model.engine.catalog.poems.first(where: { $0.id == poemId }) else { return }
            let session = PoemSession(poem: poem, model: model)
            if let name = LaunchOptions.poemWay, let way = PoemWay(rawValue: name) { session.way = way }
            self.session = session
        }
        .onDisappear {
            session?.stop()
            followTilt()
        }
        .onChange(of: scenePhase) { _, phase in
            if phase != .active { session?.stop() }
            followTilt()
        }
    }

    /// The sun of a painting leans with the device. Asked of the route rather than of this screen: on the way
    /// to the next poem the old screen disappears after the new one has appeared.
    private func followTilt() {
        var onPoem = false
        if case .poem = model.path.last { onPoem = true }
        if onPoem, scenePhase == .active, model.progress.settings.tiltEnabled, !reduceMotion {
            model.tilt.start()
        } else {
            model.tilt.stop()
        }
    }
}

/// The paper of a poem page, with the rice field of Đồng Thơ showing faintly at its foot.
private struct MeadowPaper: View {
    var body: some View {
        GeometryReader { proxy in
            let wide = proxy.size.width > proxy.size.height
            ZStack(alignment: .bottom) {
                PaperBackground(accent: .honey)
                if let image = ImageStore.image("illustrations/poem-field-\(wide ? "wide" : "tall").webp", maxPixel: 1344) {
                    Image(uiImage: image)
                        .resizable()
                        .scaledToFill()
                        .frame(width: proxy.size.width, height: proxy.size.height, alignment: .bottom)
                        .clipped()
                        .mask(LinearGradient(stops: [.init(color: .clear, location: 0.5), .init(color: .black, location: 1)], startPoint: .top, endPoint: .bottom))
                        .opacity(0.6)
                }
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}

private struct PoemRoom: View {
    let session: PoemSession
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// Room inside a scrolling column for the shadows of its cards.
    private static let margin: CGFloat = 18
    private static let foot: CGFloat = 40
    private var poem: Poem { session.poem }
    private var bed: PoemBed? { model.engine.catalog.poemBeds.first { $0.band == poem.band } }

    var body: some View {
        KidScreen(title: poem.title, subtitle: bed.map { "Lứa \($0.name), \($0.ages)" }, accent: .honey, scrolls: false, onPaper: false) {
            GeometryReader { proxy in
                let roomy = proxy.size.width >= 640
                if roomy, proxy.size.width > proxy.size.height {
                    HStack(alignment: .top, spacing: 22) {
                        ScrollView { leftColumn(height: proxy.size.height).padding(.top, 14).padding(.horizontal, Self.margin).padding(.bottom, Self.foot) }
                            .scrollIndicators(.hidden)
                            .frame(width: proxy.size.width * 0.42 + 2 * Self.margin)
                            .padding(.horizontal, -Self.margin)
                        // As tall as the painting beside it, so a short game does not leave a hole.
                        page { panel(minHeight: proxy.size.height < 420 ? 0 : proxy.size.width * 0.42) }
                    }
                } else {
                    page {
                        // A game needs the drum or the choices in reach, so the painting makes room.
                        painting.frame(height: session.way == .nghe || session.launched ? min(proxy.size.width * 0.78, proxy.size.height * 0.4) : proxy.size.width * (roomy ? 0.56 : 0.54))
                        ways
                        if session.launched { nextKite }
                        panel(minHeight: 0)
                        if roomy {
                            HStack(alignment: .top, spacing: 12) { familyParts }
                        } else {
                            family
                        }
                        if !session.launched { nextKite }
                    }
                }
            }
            .frame(maxWidth: 1240)
            .reachesBottomEdge()
        }
        .background { MeadowPaper() }
        .overlay { if session.launched, !reduceMotion { KiteFlight(poem: poem) } }
    }

    /// A scrolling column that keeps the line being read in view.
    private func page<Content: View>(@ViewBuilder _ content: @escaping () -> Content) -> some View {
        ScrollViewReader { scroller in
            ScrollView {
                VStack(spacing: 20, content: content)
                    .padding(.top, 6)
                    .padding(.horizontal, Self.margin)
                    .padding(.bottom, Self.foot)
            }
            .scrollIndicators(.hidden)
            .padding(.horizontal, -Self.margin)
            .onChange(of: session.cursor?.line) { _, line in
                guard session.way == .nghe, let line else { return }
                withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.35)) { scroller.scrollTo(line, anchor: .center) }
            }
        }
    }

    private func leftColumn(height: CGFloat) -> some View {
        VStack(spacing: 22) {
            painting.aspectRatio(height < 420 ? 1.5 : 1, contentMode: .fit)
            ways
            // The next kite waits right under the one that has just gone up.
            if session.launched { nextKite }
            family
            if !session.launched { nextKite }
        }
    }

    private var painting: some View {
        PoemPainting(poem: poem, journey: session.journey)
            .overlay {
                if session.launched {
                    LaunchedSky(poem: poem)
                    .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
            .overlay { if session.launched { ConfettiView() } }
    }

    private var ways: some View {
        let done = model.progress.ways(of: poem.id)
        return HStack(spacing: 10) {
            ForEach(PoemWay.allCases, id: \.self) { way in
                let selected = way == session.way
                Button {
                    model.haptics.tap()
                    model.audio.tap()
                    withAnimation(reduceMotion ? nil : .snappy18) { session.choose(way) }
                } label: {
                    VStack(spacing: 4) {
                        way.icon.frame(height: 30)
                        Text(way.title).font(.display(16, .heavy, relativeTo: .headline)).lineLimit(1).minimumScaleFactor(0.7)
                    }
                    .padding(.top, 8)
                    .frame(maxWidth: .infinity, minHeight: 80)
                }
                .buttonStyle(TileButtonStyle(accent: way.accent, selected: selected, horizontalPadding: 4))
                .overlay(alignment: .top) {
                    PaperBow(way: way, tied: done.contains(way)).frame(width: 50, height: 32).offset(y: -15).allowsHitTesting(false)
                }
                .accessibilityLabel("\(way.title)\(done.contains(way) ? ", đã được nơ" : "")")
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(.top, 4)
    }

    private func panel(minHeight: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 18) {
            Group {
                switch session.way {
                case .nghe: PoemListenPanel(session: session)
                case .nhip: PoemBeatPanel(session: session)
                case .nho: PoemRecallPanel(session: session)
                }
            }
            .transition(.opacity)
            // Words start at the top like a page; a game sits in the middle of its table.
            .frame(maxHeight: .infinity, alignment: session.way == .nghe ? .top : .center)
            Divider()
            Text(poem.source)
                .font(.reading(13, relativeTo: .caption))
                .foregroundStyle(Palette.mutedForeground)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, minHeight: max(0, minHeight - 36), alignment: .topLeading)
        .craftCard(padding: 18)
    }

    private var family: some View {
        VStack(spacing: 12) { familyParts }
    }

    @ViewBuilder private var familyParts: some View {
        familyPart("Chơi cùng ba mẹ", clip: poem.playing, fill: Palette.honeySoft)
        familyPart("Kể ba mẹ nghe", clip: poem.talking, fill: Palette.jadeSoft)
    }

    private func familyPart(_ title: String, clip: PoemClip, fill: Color) -> some View {
        HStack(alignment: .top, spacing: 14) {
            RoundIconButton(systemName: "speaker.wave.2.fill", label: "Nghe: \(title)") { session.tell(clip) }
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.display(18, .heavy, relativeTo: .headline))
                Text(clip.lines[0]).font(.reading(17, relativeTo: .body)).fixedSize(horizontal: false, vertical: true)
            }
            .foregroundStyle(Palette.foreground)
            Spacer(minLength: 0)
        }
        .padding(16)
        .background(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).fill(fill))
    }

    @ViewBuilder private var nextKite: some View {
        let others = model.engine.catalog.poems.filter { $0.band == poem.band && $0.id != poem.id }
        if let next = model.progress.poemOfTheDay(from: others, on: .now) {
            Button {
                model.haptics.tap()
                session.stop()
                model.path = model.path.dropLast() + [.poem(next.id)]
            } label: {
                HStack(spacing: 14) {
                    PoemPicture(poem: next, maxPixel: 240)
                        .frame(width: 66, height: 66)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    VStack(alignment: .leading, spacing: 1) {
                        Text("Cánh diều tiếp theo").font(.reading(14, bold: true, relativeTo: .caption)).foregroundStyle(Palette.mutedForeground)
                        Text(next.title).font(.display(18, .heavy, relativeTo: .headline)).foregroundStyle(Palette.foreground).multilineTextAlignment(.leading)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right").font(.system(size: 18, weight: .bold)).foregroundStyle(Palette.mutedForeground)
                }
                .craftCard(padding: 10, radius: 24)
            }
            .buttonStyle(PressScaleStyle())
        }
    }
}
