import SwiftUI
import VanVuiCore

private extension PoemInstrument {
    var title: String {
        switch self {
        case .drum: "Trống"
        case .woodBlock: "Mõ"
        case .gong: "Thanh la"
        }
    }

    var picture: String {
        switch self {
        case .drum: "poem-drum"
        case .woodBlock: "poem-mo"
        case .gong: "poem-thanh-la"
        }
    }

    var accent: Accent {
        switch self {
        case .drum: .coral
        case .woodBlock: .bamboo
        case .gong: .honey
        }
    }

    var said: String {
        switch self {
        case .drum: "Tùng"
        case .woodBlock: "cốc"
        case .gong: "keng"
        }
    }
}

/// "Gõ nhịp": the teacher reads one line, the child answers it, one hit per beat, at any pace. The pictures
/// over the words say what to strike. Children of three have the drum alone; a wood block joins at four and
/// a gong at five.
struct PoemBeatPanel: View {
    let session: PoemSession
    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    /// Where the page scrolls to on a phone, so the instruments never wait below its edge.
    static let kitID = "kit"
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The width of the card, which the instruments share.
    @State private var room: CGFloat = 299

    private var regular: Bool { horizontalSize == .regular }

    var body: some View {
        VStack(spacing: 14) {
            Group {
                if let line = session.drummed {
                    VStack(spacing: 12) {
                        FlowLayout(spacing: regular ? 9 : 6) {
                            ForEach(Array(line.beatGroups.enumerated()), id: \.offset) { beat, words in
                                chip(words, instrument: line.strokes[beat], struck: beat < session.hits, next: beat == session.hits && !session.speaking)
                            }
                        }
                        Text(prompt(line))
                            .font(.display(17, .bold, relativeTo: .headline))
                            .foregroundStyle(Palette.mutedForeground)
                    }
                } else if session.beatFinished {
                    GameCard(text: "\(session.kit.map(\.said).joined(separator: ", "))! Con gõ hết bài rồi.", button: "Gõ lại từ đầu", symbol: "arrow.counterclockwise", accent: .coral, filled: false) { session.startBeat() }
                } else {
                    GameCard(text: "Cô đọc một câu, con gõ theo nhịp câu ấy.", button: "Bắt đầu", symbol: "play.fill", accent: .coral, filled: true) { session.startBeat() }
                }
            }
            .frame(maxWidth: .infinity, minHeight: 170)

            HStack(alignment: .bottom, spacing: regular ? 14 : 4) {
                ForEach(session.kit, id: \.self) { kind in
                    InstrumentPad(
                        instrument: kind,
                        size: size(of: kind),
                        strikes: session.strikes[kind] ?? 0,
                        calls: session.calls[kind] ?? 0,
                        waiting: session.kit.count > 1 && session.wanted == kind && !session.speaking
                    ) { session.strike(kind) }
                }
            }
            .id(Self.kitID)
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { room = $0 }
    }

    private func prompt(_ line: PoemLine) -> String {
        if session.speaking { return "Nghe cô đọc nhé…" }
        return session.kit.count == 1 ? "Đến lượt con: gõ \(line.beats.count) tiếng trống!" : "Đến lượt con: gõ theo hình nhé!"
    }

    private func size(of kind: PoemInstrument) -> CGFloat {
        let alone: CGFloat = verticalSize == .compact ? 170 : regular ? 370 : 225
        if session.kit.count == 1 { return alone }
        return kind == .drum ? min(alone * 0.7, room * 0.4) : min(alone * 0.5, room * 0.28)
    }

    private func chip(_ words: [PoemWord], instrument: PoemInstrument, struck: Bool, next: Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius: 16, style: .continuous)
        let picture: CGFloat = verticalSize == .compact ? 40 : regular ? 84 : 54
        return VStack(spacing: 2) {
            // The drum is painted smaller on its paper than the other two.
            Illustration(key: instrument.picture, maxPixel: 240).frame(width: picture, height: picture)
                .scaleEffect(instrument == .drum ? 1.4 : 1)
            Text(words.map(\.text).joined(separator: " "))
                .font(.reading(regular ? 28 : 21, relativeTo: .title2))
                .foregroundStyle(Palette.foreground)
        }
        .padding(.horizontal, regular ? 12 : 8)
        .padding(.vertical, 7)
        .background(shape.fill(struck ? instrument.accent.soft : next ? Palette.honey.opacity(0.42) : Palette.card))
        .overlay(shape.strokeBorder(struck ? instrument.accent.fill : next ? Palette.honey : Palette.border, style: StrokeStyle(lineWidth: next ? 3 : 2, dash: struck || next ? [] : [6, 5])))
        .offset(y: struck && !reduceMotion ? -3 : 0)
        .accessibilityElement(children: .combine)
        .accessibilityHint(instrument.title)
    }
}

/// One instrument to strike. It gives under the hand, sends out a ring, and hops when it is the one to strike
/// and the child has struck another.
private struct InstrumentPad: View {
    let instrument: PoemInstrument
    let size: CGFloat
    let strikes: Int
    let calls: Int
    /// The next to strike, once the teacher has finished the line.
    let waiting: Bool
    let strike: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private struct Ring { var scale = 0.7; var opacity = 0.0 }

    var body: some View {
        Illustration(key: instrument.picture, maxPixel: 700)
            .keyframeAnimator(initialValue: 1.0, trigger: strikes) { view, scale in
                view.scaleEffect(x: 2 - scale, y: scale)
            } keyframes: { _ in
                CubicKeyframe(reduceMotion ? 1 : 0.93, duration: 0.06)
                SpringKeyframe(1, duration: 0.3, spring: .bouncy)
            }
            .keyframeAnimator(initialValue: 0.0, trigger: calls) { view, up in
                view.offset(y: up)
            } keyframes: { _ in
                CubicKeyframe(reduceMotion || calls == 0 ? 0 : -14, duration: 0.14)
                SpringKeyframe(0, duration: 0.4, spring: .bouncy)
            }
            .frame(width: size, height: size)
            .background {
                Circle().fill(Palette.honey.opacity(waiting ? 0.42 : 0)).padding(2).animation(.easeOut(duration: 0.2), value: waiting)
            }
            .background {
                Circle()
                    .stroke(instrument.accent.fill, lineWidth: 6)
                    .keyframeAnimator(initialValue: Ring(), trigger: strikes) { view, ring in
                        view.scaleEffect(ring.scale).opacity(ring.opacity)
                    } keyframes: { _ in
                        KeyframeTrack(\.scale) {
                            MoveKeyframe(0.7)
                            CubicKeyframe(1.12, duration: 0.5)
                        }
                        KeyframeTrack(\.opacity) {
                            MoveKeyframe(0.7)
                            CubicKeyframe(0, duration: 0.5)
                        }
                    }
                    .opacity(reduceMotion ? 0 : 1)
            }
            .contentShape(Circle())
            .gesture(TouchDown { strike() })
            .accessibilityElement()
            .accessibilityLabel(instrument.title)
            .accessibilityValue(waiting ? "đến lượt" : "")
            .accessibilityHint("Chạm để gõ")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { strike() }
    }
}

/// Reports each finger the moment it lands, so two hands can drum in turn and the sound is not late.
/// The page underneath still scrolls.
private struct TouchDown: UIGestureRecognizerRepresentable {
    let action: () -> Void

    final class Recognizer: UIGestureRecognizer {
        var onTouch: () -> Void = {}

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
            for _ in touches { onTouch() }
        }

        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
            if event.touches(for: self)?.allSatisfy({ $0.phase == .ended || $0.phase == .cancelled }) ?? true { state = .failed }
        }

        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { state = .failed }
    }

    func makeUIGestureRecognizer(context: Context) -> Recognizer {
        let recognizer = Recognizer()
        recognizer.cancelsTouchesInView = false
        recognizer.onTouch = action
        return recognizer
    }

    func updateUIGestureRecognizer(_ recognizer: Recognizer, context: Context) { recognizer.onTouch = action }
}
