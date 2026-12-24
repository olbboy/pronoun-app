import SwiftUI
import VanVuiCore

/// Đồng Thơ: a rice field under an open sky. Every kite is a poem, and each age has its own sky.
struct PoemFieldScreen: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var chosen: AgeBand?

    private var catalog: PhonicsEngine.Catalog { model.engine.catalog }
    private var band: AgeBand { chosen ?? model.ageBand }
    private var poems: [Poem] { catalog.poems.filter { $0.band == band } }

    var body: some View {
        KidScreen(title: "Cánh Đồng Thơ", subtitle: greeting, accent: .honey, scrolls: false, guide: .poemField, onPaper: false) {
            GeometryReader { proxy in
                let sideways = proxy.size.width > proxy.size.height
                let columns = proxy.size.width >= 620 ? 4 : 2
                ScrollView {
                    VStack(spacing: 0) {
                        beds
                            .frame(maxWidth: 560)
                            .padding(.top, 4)
                        kites(columns: columns, width: kiteWidth(in: proxy.size, columns: columns))
                            .padding(.top, 18)
                        parentNote
                            .padding(.top, sideways ? 26 : 34)
                    }
                    .padding(.bottom, 44)
                    .frame(maxWidth: .infinity, minHeight: proxy.size.height, alignment: .top)
                }
                .scrollIndicators(.hidden)
            }
            .reachesBottomEdge()
        }
        .background { field }
    }

    /// Two rows of kites fit a tablet in either direction; a phone shows them larger and scrolls.
    private func kiteWidth(in size: CGSize, columns: Int) -> CGFloat {
        let byWidth = (size.width - CGFloat(columns - 1) * 18) / CGFloat(columns)
        let byHeight = size.height >= 560 && columns == 4 ? (size.height - 225) / 2 / 1.4 - 30 : 178
        return min(210, max(112, min(byWidth, byHeight)))
    }

    private var greeting: String {
        let flying = poems.filter { model.progress.isFlying($0.id) }.count
        if flying == 0 { return "Chạm một cánh diều để nghe thơ nhé!" }
        return flying == poems.count ? "Cả bầu trời diều của con đang bay!" : "\(flying) cánh diều đã bay cao. Mình thả thêm nhé!"
    }

    private var field: some View {
        GeometryReader { proxy in
            let wide = proxy.size.width > proxy.size.height
            if let image = ImageStore.image("illustrations/poem-field-\(wide ? "wide" : "tall").webp", maxPixel: 1344) {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFill()
                    .frame(width: proxy.size.width, height: proxy.size.height, alignment: .bottom)
                    .clipped()
            } else {
                LinearGradient(colors: [Palette.oceanSoft, Palette.honeySoft], startPoint: .top, endPoint: .bottom)
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }

    private var beds: some View {
        HStack(spacing: 10) {
            ForEach(catalog.poemBeds) { bed in
                let active = bed.band == band
                Button {
                    model.haptics.tap()
                    model.audio.tap()
                    withAnimation(reduceMotion ? nil : .bouncy) { chosen = bed.band }
                } label: {
                    HStack(spacing: 6) {
                        Illustration(key: ["3-4": "journey-sprout", "4-5": "journey-bud"][bed.band.rawValue] ?? "journey-bloom", maxPixel: 200)
                            .scaleEffect(1.4)
                            .frame(width: 42, height: 42)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(bed.name).font(.display(18, .heavy, relativeTo: .headline)).foregroundStyle(Palette.foreground)
                            Text(bed.ages).font(.reading(13, bold: true, relativeTo: .caption)).foregroundStyle(Palette.mutedForeground)
                        }
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    }
                    .padding(.horizontal, 6)
                    .frame(maxWidth: .infinity, minHeight: 64)
                    .background(RoundedRectangle(cornerRadius: 22, style: .continuous).fill(Palette.card.opacity(active ? 1 : 0.78)))
                    .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).strokeBorder(active ? Palette.bamboo : .clear, lineWidth: 3))
                    .craftShadow(.small)
                }
                .buttonStyle(PressScaleStyle())
                .accessibilityLabel("Lứa \(bed.name), \(bed.ages)")
                .accessibilityAddTraits(active ? .isSelected : [])
            }
        }
    }

    /// No two neighbours hang at the same height or lean the same way: a sky, not a shelf.
    private static let lean: [Double] = [-5, 4, -2, 6]
    private static let drop: [CGFloat] = [4, 24, 0, 18]

    private func kites(columns: Int, width: CGFloat) -> some View {
        let today = model.progress.poemOfTheDay(from: poems, on: .now)
        return LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 14, alignment: .top), count: columns), spacing: 16) {
            ForEach(Array(poems.enumerated()), id: \.element.id) { index, poem in
                let ways = model.progress.ways(of: poem.id)
                let isToday = poem == today
                Button {
                    model.haptics.tap()
                    model.audio.tap()
                    model.path.append(.poem(poem.id))
                } label: {
                    VStack(spacing: 2) {
                        PoemKite(poem: poem, done: ways, index: index, width: width)
                            .rotationEffect(.degrees(Self.lean[index % 4]), anchor: .top)
                            .background { FlyingString().stroke(Palette.foreground.opacity(0.2), lineWidth: 1.4) }
                        VStack(spacing: 0) {
                            if isToday {
                                // The sun marks today's poem for a child who cannot read the words beside it.
                                Label("Bài thơ hôm nay", systemImage: "sun.max.fill")
                                    .labelStyle(SunLabelStyle())
                                    .font(.reading(13, bold: true, relativeTo: .caption))
                            }
                            Text(poem.title)
                                .font(.display(17, .heavy, relativeTo: .headline))
                                .multilineTextAlignment(.center)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .foregroundStyle(Palette.foreground)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 7)
                        .frame(minHeight: 44)
                        .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(Palette.card.opacity(0.96)))
                        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder(isToday ? Palette.honey : .clear, lineWidth: 3))
                        .craftShadow(.small)
                    }
                    .padding(.top, Self.drop[index % 4])
                    .contentShape(Rectangle())
                }
                .buttonStyle(PressScaleStyle())
                .accessibilityLabel("\(poem.title), \(ways.count) trên 3 chiếc nơ\(isToday ? ", bài thơ hôm nay" : "")")
                .transition(.scale(scale: 0.7).combined(with: .opacity))
            }
        }
        .id(band)
    }

    private var parentNote: some View {
        let bed = catalog.poemBeds.first { $0.band == band }
        return (Text("Ba mẹ ơi, lứa \(bed?.name ?? ""): ").font(.reading(14, bold: true, relativeTo: .footnote)) + Text(bed?.why ?? "").font(.reading(14, relativeTo: .footnote)))
            .foregroundStyle(Palette.foreground)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(Palette.card.opacity(0.9)))
            .frame(maxWidth: 620)
    }
}

/// The string of a kite, from behind its sail down past the lower edge of the screen to the child who holds it.
private nonisolated struct FlyingString: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.midX, y: rect.minY + rect.width * 0.5))
        path.addQuadCurve(
            to: CGPoint(x: rect.midX + rect.width * 1.9, y: rect.minY + rect.width * 7),
            control: CGPoint(x: rect.midX + rect.width * 0.62, y: rect.minY + rect.width * 2.6)
        )
        return path
    }
}

private struct SunLabelStyle: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 4) {
            configuration.icon.font(.system(size: 17, weight: .bold)).foregroundStyle(Palette.honey)
            configuration.title
        }
    }
}
