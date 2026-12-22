import SwiftUI
import VanVuiCore

/// Ghép vần: a free-play table. Pick an onset, a rime and a tone and see what they make.
struct BlendLabScreen: View {
    @Environment(AppModel.self) private var model
    @State private var onset: String? = "b"
    @State private var rime = "a"
    @State private var tone: ToneId = .huyen
    @State private var slot: BlendSlot = .rime
    /// The slot being spelled aloud right now.
    @State private var speaking: BlendSlot?

    var body: some View {
        KidScreen(title: "Ghép vần", accent: .ocean, scrolls: false, guide: .blendLab) {
            GeometryReader { proxy in
                let size = proxy.size
                if size.width > size.height {
                    HStack(spacing: 20) {
                        board(height: size.height)
                            .frame(width: size.width * 0.42, height: size.height)
                        VStack(spacing: 14) {
                            slots
                            tray(perPage: 4, tileHeight: size.height > 460 ? 140 : 76)
                        }
                        .frame(maxHeight: .infinity)
                    }
                } else {
                    VStack(spacing: 14) {
                        board(height: size.height - 290)
                            .frame(maxHeight: .infinity)
                        slots
                        tray(perPage: size.width > 480 ? 6 : 4, tileHeight: 92)
                    }
                    .readableColumn(760)
                }
            }
            .roomyScale(limit: 1.35)
        }
    }

    private var result: BlendResult? {
        try? model.engine.blend(onset: onset, rime: rime, tone: tone)
    }

    @ViewBuilder private func board(height: CGFloat) -> some View {
        if let result {
            BlendResultBoard(result: result, height: height, speaking: $speaking) { pick(tone: $0) }
                .id("\(onset ?? "")|\(rime)|\(tone.rawValue)")
        }
    }

    /// The syllable in its three parts. Touching a part opens its letters in the row below.
    private var slots: some View {
        HStack(spacing: 8) {
            slotButton(.onset)
            plus
            slotButton(.rime)
            plus
            slotButton(.tone)
        }
    }

    private var plus: some View {
        Image(systemName: "plus")
            .font(.system(size: 16, weight: .heavy))
            .foregroundStyle(Palette.mutedForeground)
            .accessibilityHidden(true)
    }

    private func slotButton(_ which: BlendSlot) -> some View {
        Button {
            model.haptics.tick()
            model.audio.tap()
            slot = which
        } label: {
            Group {
                switch which {
                case .onset:
                    if let onset { Text(onset) } else { Image(systemName: "circle.slash").font(.system(size: 26, weight: .bold)) }
                case .rime:
                    Text(rime)
                case .tone:
                    if let entry = model.tone(tone) {
                        ToneCurve(path: entry.contourPath)
                            .stroke(style: StrokeStyle(lineWidth: 5, lineCap: .round, lineJoin: .round))
                            .frame(width: 54, height: 30)
                    }
                }
            }
            .font(.display(36, .heavy))
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(TileButtonStyle(accent: which.accent, selected: slot == which))
        .scaleEffect(speaking == which ? 1.12 : 1)
        .accessibilityLabel(slotLabel(which))
        .accessibilityAddTraits(slot == which ? .isSelected : [])
    }

    private func slotLabel(_ which: BlendSlot) -> String {
        switch which {
        case .onset: "Âm đầu: \(onset ?? "không có")"
        case .rime: "Vần: \(rime)"
        case .tone: "Thanh: \(model.tone(tone)?.shortName ?? "")"
        }
    }

    private func tray(perPage: Int, tileHeight: CGFloat) -> some View {
        BlendTray(
            slot: slot, onset: onset, rime: rime, tone: tone, perPage: perPage, tileHeight: tileHeight,
            pickOnset: { pick(onset: $0) },
            pickRime: { pick(rime: $0) },
            pickTone: { pick(tone: $0) }
        )
    }

    private func pick(onset value: String?) {
        model.haptics.tap()
        settle(.init(onset: value, rime: rime, tone: tone))
        if let value { Task { await model.say(value) } } else { model.audio.tap() }
    }

    private func pick(rime value: String) {
        model.haptics.tap()
        settle(.init(onset: onset, rime: value, tone: tone))
        Task { await model.say(value) }
    }

    /// Keeps the table on tiếng the teacher says: a letter that has none with the others moves them.
    private func settle(_ pick: BlendTable.Pick) {
        let settled = model.blends?.settled(pick, rimes: model.engine.catalog.rimes.map(\.rime)) ?? pick
        onset = settled.onset
        rime = settled.rime
        tone = settled.tone
    }

    private func pick(tone value: ToneId) {
        model.haptics.tap()
        tone = value
        model.audio.stop()
        if let pitch = model.tone(value)?.pitchHz { model.audio.toneContour(pitch) }
    }
}
