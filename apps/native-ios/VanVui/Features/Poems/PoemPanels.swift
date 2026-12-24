import SwiftUI
import VanVuiCore

/// "Nghe": the teacher reads and each tiếng lights up in turn. Touch a line to hear only that line.
struct PoemListenPanel: View {
    let session: PoemSession

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button { session.listen() } label: {
                Label(session.speaking ? "Dừng lại" : "Nghe cô đọc", systemImage: session.speaking ? "stop.fill" : "play.fill")
            }
            .buttonStyle(CraftButtonStyle(accent: .ocean, kind: session.speaking ? .soft : .filled, fullWidth: true, fontSize: 24))

            VStack(spacing: 0) {
                ForEach(Array(session.poem.lines.enumerated()), id: \.offset) { index, line in
                    let reading = session.cursor?.line
                    Button { session.hear(line: index) } label: {
                        PoemWords(line: line, lit: reading == index ? session.cursor?.word : nil)
                            .opacity(reading == nil || reading == index ? 1 : 0.55)
                            .padding(.horizontal, 12)
                            .frame(maxWidth: .infinity, minHeight: Metrics.touch, alignment: .leading)
                            .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(reading == index ? Palette.honeySoft : .clear))
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(PressScaleStyle())
                    .accessibilityLabel(line.text)
                    .accessibilityHint("Chạm để nghe câu này")
                    .id(index)
                }
            }
            .animation(.easeOut(duration: 0.18), value: session.cursor?.line)
        }
    }
}

/// A line of a poem, its tiếng wrapping like text, one of them lit by the voice.
struct PoemWords: View {
    let line: PoemLine
    var lit: Int?
    @Environment(\.horizontalSizeClass) private var horizontalSize

    var body: some View {
        LineFlow(gap: horizontalSize == .regular ? 9 : 7, breath: line.breath) {
            ForEach(Array(line.words.enumerated()), id: \.offset) { index, word in
                Text(word.text)
                    .font(.reading(horizontalSize == .regular ? 30 : 22, relativeTo: .title2))
                    .foregroundStyle(Palette.foreground)
                    .padding(.vertical, 1)
                    .background { RoundedRectangle(cornerRadius: 9, style: .continuous).fill(Palette.honey).padding(.horizontal, -4).opacity(lit == index ? 1 : 0) }
            }
        }
    }
}

/// Words left to right, wrapping, first word at the left edge.
struct LineFlow: Layout {
    var gap: CGFloat = 7
    /// Where a line too long for the screen breaks first: before this word.
    var breath: Int?

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let places = arrange(width: proposal.width ?? .infinity, subviews: subviews)
        return CGSize(width: places.map(\.maxX).max() ?? 0, height: places.map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (place, view) in zip(arrange(width: bounds.width, subviews: subviews), subviews) {
            view.place(at: CGPoint(x: bounds.minX + place.minX, y: bounds.minY + place.minY), proposal: ProposedViewSize(place.size))
        }
    }

    private func arrange(width: CGFloat, subviews: Subviews) -> [CGRect] {
        var at = CGPoint.zero
        var rowHeight: CGFloat = 0
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let tooLong = sizes.map(\.width).reduce(0, +) + gap * CGFloat(max(0, sizes.count - 1)) > width + 0.5
        return sizes.enumerated().map { index, size in
            if at.x > 0, at.x + size.width > width + 0.5 || (tooLong && index == breath) {
                // Set in like a printed poem, so the rest of a line is not taken for a new one.
                at = CGPoint(x: breath == nil ? 0 : 26, y: at.y + rowHeight + 4)
                rowHeight = 0
            }
            defer {
                at.x += size.width + gap
                rowHeight = max(rowHeight, size.height)
            }
            return CGRect(origin: at, size: size)
        }
    }
}

/// The opening and closing card of the two games.
private struct GameCard: View {
    let text: String
    let button: String
    let symbol: String
    let accent: Accent
    let filled: Bool
    let action: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            Text(text)
                .font(.display(20, .heavy, relativeTo: .title3))
                .foregroundStyle(Palette.foreground)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: 380)
            Button(action: action) { Label(button, systemImage: symbol) }
                .buttonStyle(CraftButtonStyle(accent: accent, kind: filled ? .filled : .soft))
        }
        .frame(maxWidth: .infinity)
    }
}

/// "Gõ nhịp": the teacher reads one line, the child answers on the drum, one hit per beat.
struct PoemBeatPanel: View {
    let session: PoemSession
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    private var drumSize: CGFloat { verticalSize == .compact ? 170 : horizontalSize == .regular ? 310 : 225 }

    var body: some View {
        VStack(spacing: 14) {
            Group {
                if let line = session.drummed {
                    VStack(spacing: 12) {
                        FlowLayout(spacing: 9) {
                            ForEach(Array(line.beatGroups.enumerated()), id: \.offset) { beat, words in
                                let struck = beat < session.hits
                                Text(words.map(\.text).joined(separator: " "))
                                    .font(.reading(horizontalSize == .regular ? 28 : 23, relativeTo: .title2))
                                    .foregroundStyle(Palette.foreground)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(struck ? Palette.coralSoft : Palette.card))
                                    .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                                        .strokeBorder(struck ? Palette.coral : Palette.border, style: StrokeStyle(lineWidth: 2, dash: struck ? [] : [6, 5])))
                                    .offset(y: struck ? -2 : 0)
                            }
                        }
                        Text(session.speaking ? "Nghe cô đọc nhé…" : "Đến lượt con: gõ \(line.beats.count) tiếng trống!")
                            .font(.display(17, .bold, relativeTo: .headline))
                            .foregroundStyle(Palette.mutedForeground)
                    }
                } else if session.beatFinished {
                    GameCard(text: "Tùng tùng! Con gõ hết bài rồi.", button: "Gõ lại từ đầu", symbol: "arrow.counterclockwise", accent: .coral, filled: false) { session.startBeat() }
                } else {
                    GameCard(text: "Cô đọc một câu, con gõ trống theo nhịp câu ấy.", button: "Bắt đầu", symbol: "play.fill", accent: .coral, filled: true) { session.startBeat() }
                }
            }
            .frame(maxWidth: .infinity, minHeight: 150)

            drum
            dots
        }
    }

    private var drum: some View {
        Illustration(key: "poem-drum", maxPixel: 700)
            .keyframeAnimator(initialValue: 1.0, trigger: session.strikes) { view, scale in
                view.scaleEffect(x: 2 - scale, y: scale)
            } keyframes: { _ in
                CubicKeyframe(reduceMotion ? 1 : 0.93, duration: 0.06)
                SpringKeyframe(1, duration: 0.3, spring: .bouncy)
            }
            .frame(width: drumSize, height: drumSize)
            .background {
                Circle()
                    .stroke(Palette.coral, lineWidth: 6)
                    .keyframeAnimator(initialValue: Ring(), trigger: session.strikes) { view, ring in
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
            .gesture(TouchDown { session.hitDrum() })
            .accessibilityElement()
            .accessibilityLabel("Trống")
            .accessibilityHint("Chạm để gõ")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { session.hitDrum() }
    }

    private struct Ring { var scale = 0.7; var opacity = 0.0 }

    private var dots: some View {
        HStack(spacing: 10) {
            let line = session.drummed ?? session.beatLines[0]
            ForEach(line.beats.indices, id: \.self) { beat in
                let struck = beat < session.hits && session.drummed != nil
                Circle()
                    .fill(struck ? Palette.coral : Palette.card)
                    .overlay(Circle().strokeBorder(struck ? Palette.coral : Palette.border, lineWidth: 2))
                    .frame(width: 20, height: 20)
                    .scaleEffect(struck ? 1.12 : 1)
            }
        }
        .accessibilityHidden(true)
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

/// "Nhớ thơ": a tiếng hides. The teacher reads up to it and names every choice, so a child who cannot
/// read yet still answers, by ear: the hidden tiếng rhymes with the one glowing before it.
struct PoemRecallPanel: View {
    let session: PoemSession
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    var body: some View {
        if let gap = session.gap, let index = session.gapIndex {
            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    HStack(spacing: 7) {
                        ForEach(session.poem.gaps.indices, id: \.self) { step in
                            Capsule().fill(step <= index ? Palette.bamboo : Palette.border).frame(width: step == index ? 34 : 14, height: 14)
                        }
                    }
                    .accessibilityElement()
                    .accessibilityLabel("Tiếng thứ \(index + 1) trên \(session.poem.gaps.count)")
                    Spacer()
                    Button { session.repeatQuestion() } label: { Label("Nghe lại", systemImage: "speaker.wave.2.fill") }
                        .buttonStyle(CraftButtonStyle(accent: .ocean, kind: .soft, fontSize: 17))
                        .disabled(session.found)
                }
                VStack(alignment: .leading, spacing: 10) {
                    ForEach(min(gap.echo.line, gap.line)...gap.line, id: \.self) { line in
                        verse(line: line, gap: gap)
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel(spoken(line: line, gap: gap))
                    }
                }
                options(gap)
            }
        } else {
            VStack(spacing: 14) {
                // The kite and the chick already cheer above; a second chick would only pull the eye away.
                if !session.launched { hiding }
                GameCard(
                text: session.recallFinished ? "Con nhớ hết những tiếng đi trốn rồi!" : "Có tiếng đang trốn trong bài thơ. Con nghe rồi tìm nhé!",
                button: session.recallFinished ? "Chơi lại" : "Bắt đầu",
                symbol: session.recallFinished ? "arrow.counterclockwise" : "play.fill",
                accent: .bamboo, filled: !session.recallFinished
            ) { session.startRecall() }
            }
            .frame(minHeight: session.launched ? 0 : 240)
        }
    }

    /// Shows a child who cannot read what the game is: listen, and look for the tiếng that hides.
    private var hiding: some View {
        HStack(spacing: 14) {
            Illustration(key: session.recallFinished ? "mascot-ga-vui" : "mascot-ga-nghe", maxPixel: 500)
                .frame(width: verticalSize == .compact ? 88 : 150, height: verticalSize == .compact ? 88 : 150)
            if !session.recallFinished {
                Text("?")
                    .font(.display(40, .heavy, relativeTo: .largeTitle))
                    .foregroundStyle(Palette.bambooInk)
                    .frame(width: 96, height: 80)
                    .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(Palette.bambooSoft))
                    .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .strokeBorder(Palette.bamboo, style: StrokeStyle(lineWidth: 3, dash: [8, 6])))
            }
        }
        .accessibilityHidden(true)
    }

    private func spoken(line: Int, gap: PoemGap) -> String {
        session.poem.lines[line].words.enumerated()
            .map { line == gap.line && $0.offset == gap.word && !session.found ? "tiếng đang trốn" : $0.element.text }
            .joined(separator: " ")
    }

    private func verse(line: Int, gap: PoemGap) -> some View {
        let size: CGFloat = horizontalSize == .regular ? 30 : 24
        return LineFlow(gap: size * 0.3, breath: session.poem.lines[line].breath) {
            ForEach(Array(session.poem.lines[line].words.enumerated()), id: \.offset) { index, word in
                if line == gap.line, index == gap.word {
                    Text(session.found ? word.text : "?")
                        .font(.reading(size, bold: true, relativeTo: .title))
                        .foregroundStyle(session.found ? Palette.bambooInk : Palette.foreground)
                        .frame(minWidth: size * 2.6)
                        .padding(.horizontal, 8)
                        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(session.found ? Palette.bambooSoft : Palette.card))
                        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .strokeBorder(Palette.bamboo, style: StrokeStyle(lineWidth: 3, dash: session.found ? [] : [7, 5])))
                } else {
                    let echo = line == gap.echo.line && index == gap.echo.word
                    Text(word.text)
                        .font(.reading(size, bold: echo, relativeTo: .title))
                        .foregroundStyle(Palette.foreground)
                        .background { RoundedRectangle(cornerRadius: 10, style: .continuous).fill(Palette.honey.opacity(echo ? 0.55 : 0)).padding(.horizontal, -5) }
                }
            }
        }
    }

    private func options(_ gap: PoemGap) -> some View {
        HStack(spacing: 12) {
            ForEach(Array(gap.options.enumerated()), id: \.element) { index, option in
                let right = session.found && option == gap.answer
                let named = session.naming == index
                Button { session.answer(option) } label: {
                    Text(option)
                        .font(.reading(horizontalSize == .regular ? 36 : 28, bold: true, relativeTo: .largeTitle))
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                        .frame(maxWidth: .infinity, minHeight: verticalSize == .compact ? 64 : horizontalSize == .regular ? 116 : 96)
                        // The teacher says this choice now: a voice on the tile, not a tick on the answer.
                        .overlay(alignment: .top) {
                            Image(systemName: "speaker.wave.2.fill")
                                .font(.system(size: 17, weight: .bold))
                                .foregroundStyle(named ? Color.white : Palette.ocean.opacity(0.45))
                                .symbolEffect(.variableColor.iterative, isActive: named && !reduceMotion)
                                .frame(width: 34, height: 34)
                                .background(Circle().fill(named ? Palette.ocean : .clear))
                                .offset(y: 2)
                        }
                }
                .buttonStyle(TileButtonStyle(accent: right ? .bamboo : .ocean, selected: right, horizontalPadding: 4))
                .scaleEffect(named && !reduceMotion ? 1.06 : 1)
                .animation(.snappy18, value: named)
                .modifier(MistakeShake(count: session.missed == option ? session.misses : 0))
                .opacity(session.found && !right ? 0.35 : 1)
                .allowsHitTesting(!session.found)
            }
        }
    }
}
