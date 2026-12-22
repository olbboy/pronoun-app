import SwiftUI
import VanVuiCore

/// Dấu thanh: six tones as six slides, plus a listen-and-guess game.
struct ToneGardenScreen: View {
    @Environment(AppModel.self) private var model
    @Environment(\.verticalSizeClass) private var verticalSize
    @State private var base = "ba"
    @State private var selected: ToneId = .huyen
    @State private var ride = 0
    @State private var guessing = false
    /// Tones whose picture story the child has already heard on this visit.
    @State private var told: Set<ToneId> = []

    private var short: Bool { verticalSize == .compact }

    var body: some View {
        KidScreen(
            title: "Dấu thanh",
            accent: .honey,
            scrolls: false,
            guide: guessing ? .toneGuess : .toneGarden,
            trailing: { headerButtons }
        ) {
            GeometryReader { proxy in
                let wide = proxy.size.width > proxy.size.height
                Group {
                    if guessing {
                        ToneGuessGame(base: base, wide: wide)
                            .id(base)
                    } else {
                        explore(wide: wide, size: proxy.size)
                    }
                }
                .frame(width: proxy.size.width, height: proxy.size.height)
            }
            .roomyScale(limit: 1.35)
        }
    }

    /// The way back from the quiz. On the slide the header stays empty: the buttons sit under it.
    @ViewBuilder private var headerButtons: some View {
        if guessing {
            Button { play(quiz: false) } label: { Label("Chơi", systemImage: "figure.play") }
                .buttonStyle(CraftButtonStyle(accent: .honey, kind: .soft, fontSize: 17))
                .fixedSize()
                .accessibilityLabel("Về cầu trượt")
        }
    }

    private func play(quiz: Bool) {
        model.haptics.tap()
        model.audio.stop()
        model.audio.pop()
        guessing = quiz
        ride = 0
    }

    private func nextBase() {
        let bases = model.engine.catalog.tonePlaygroundBases
        guard !bases.isEmpty else { return }
        choose(base: bases[((bases.firstIndex(of: base) ?? 0) + 1) % bases.count])
    }

    private func choose(base newBase: String) {
        model.haptics.tick()
        model.audio.tap()
        base = newBase
        ride = 0
        Task { await model.say(newBase) }
    }

    private func word(_ tone: ToneId) -> String {
        (try? model.engine.applyTone(tone, to: base)) ?? base
    }

    private var tone: ToneEntry? { model.tone(selected) }

    @ViewBuilder
    private func explore(wide: Bool, size: CGSize) -> some View {
        if let tone {
            if wide {
                HStack(spacing: 18) {
                    VStack(spacing: 8) {
                        title(tone)
                        stage(tone)
                    }
                    VStack(spacing: 12) {
                        tiles(columns: 2)
                        controls(tone)
                    }
                    .frame(width: min(340, size.width * 0.4))
                }
            } else {
                VStack(spacing: 14) {
                    title(tone)
                    stage(tone)
                    controls(tone)
                    tiles(columns: 6)
                }
                .readableColumn(720)
            }
        }
    }

    private func title(_ tone: ToneEntry) -> some View {
        Text(word(tone.id))
            .font(.display(short ? 48 : 92, .heavy, relativeTo: .largeTitle))
            .foregroundStyle(Palette.honeyInk)
            .contentTransition(.numericText())
            .lineLimit(1)
            .accessibilityLabel("Tiếng \(word(tone.id)), \(tone.name)")
    }

    /// The large speaker in the middle, with another syllable and the quiz on either side.
    private func controls(_ tone: ToneEntry) -> some View {
        HStack(spacing: 0) {
            sideButton("arrow.triangle.2.circlepath", caption: base, accent: .coral, label: "Đổi tiếng gốc, đang là \(base)", action: nextBase)
            Spacer(minLength: 8)
            SpeakerButton(size: short ? 72 : 108, accent: .honey, label: "Nghe đánh vần \(word(tone.id))") { tell(tone) }
            Spacer(minLength: 8)
            sideButton("questionmark", accent: .jade, label: "Đố con: nghe và đoán thanh") { play(quiz: true) }
        }
        .frame(maxWidth: 380)
    }

    private func sideButton(_ symbol: String, caption: String? = nil, accent: Accent, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 0) {
                Image(systemName: symbol)
                    .font(.system(size: caption == nil ? 28 : short ? 15 : 20, weight: .heavy, design: .rounded))
                if let caption { Text(caption).font(.display(short ? 18 : 24, .heavy)) }
            }
                .frame(width: short ? 36 : 48, height: short ? 48 : 64)
        }
        .buttonStyle(TileButtonStyle(accent: accent, minSize: Metrics.touch))
        .accessibilityLabel(label)
    }

    /// Spells the syllable; the first time for each tone, also what its slide is like.
    private func tell(_ tone: ToneEntry) {
        Task {
            let before = model.audio.epoch
            await model.saySpelled(word(tone.id))
            guard model.audio.epoch == before + 1, told.insert(tone.id).inserted else { return }
            await model.audio.speak(nil, fallback: "\(tone.metaphor). \(tone.kidAction).")
        }
    }

    private func stage(_ tone: ToneEntry) -> some View {
        ToneSlideStage(tone: tone, word: word(tone.id), ride: ride)
            .id("\(tone.id.rawValue)-\(base)")
            .frame(maxHeight: .infinity)
    }

    /// All six tones by the shape of their voice: one row, or two columns beside the slide.
    private func tiles(columns: Int) -> some View {
        let tones = model.engine.catalog.tones
        let rows = stride(from: 0, to: tones.count, by: columns).map { Array(tones[$0..<min($0 + columns, tones.count)]) }
        return Grid(horizontalSpacing: columns > 2 ? 5 : 10, verticalSpacing: 8) {
            ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
                GridRow {
                    ForEach(row, id: \.id) { entry in
                        Button {
                            model.haptics.tap()
                            selected = entry.id
                            ride += 1
                        } label: {
                            ToneTile(tone: entry, word: word(entry.id), compact: short)
                                .frame(maxHeight: columns == 2 ? .infinity : nil)
                        }
                        .buttonStyle(TileButtonStyle(accent: .honey, selected: selected == entry.id, minSize: Metrics.touch, horizontalPadding: 2))
                        .accessibilityLabel("\(entry.name), tiếng \(word(entry.id))")
                        .accessibilityAddTraits(selected == entry.id ? .isSelected : [])
                    }
                }
            }
        }
    }
}
