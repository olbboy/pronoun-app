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
                        HStack(spacing: 12) {
                            LinePicture(key: line.picture, speaking: reading == index)
                            PoemWords(line: line, lit: reading == index ? session.cursor?.word : nil)
                        }
                            .opacity(reading == nil || reading == index ? 1 : 0.7)
                            .padding(.leading, 6)
                            .padding(.trailing, 10)
                            .padding(.vertical, 3)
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

/// What the line is about, for a child who cannot read yet: it grows and hops while the teacher reads it.
private struct LinePicture: View {
    let key: String
    let speaking: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.horizontalSizeClass) private var horizontalSize

    var body: some View {
        let side: CGFloat = horizontalSize == .regular ? 96 : 64
        let hopping = speaking && !reduceMotion
        Illustration(key: key, maxPixel: 192)
            .frame(width: side, height: side)
            .phaseAnimator(hopping ? [false, true] : [false]) { view, up in
                view.offset(y: up ? -5 : 0).rotationEffect(.degrees(up ? -4 : 0))
            } animation: { _ in .easeInOut(duration: 0.32) }
            .scaleEffect(hopping ? 1.15 : 1)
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
struct GameCard: View {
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

/// "Nhớ thơ": a tiếng hides. The teacher reads up to it and names every choice, so a child who cannot
/// read yet still answers, by ear: the hidden tiếng rhymes with the one glowing before it.
struct PoemRecallPanel: View {
    /// The choices, so the page can bring them into view when the question is asked.
    static let optionsID = "options"
    let session: PoemSession
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    var body: some View {
        if let gap = session.gap, let index = session.gapIndex {
            let low = verticalSize == .compact
            VStack(alignment: .leading, spacing: low ? 6 : 18) {
                // On a low screen the verse itself is the button that asks again, so the whole question fits.
                if low {
                    Button { session.repeatQuestion() } label: {
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                steps(index)
                                Spacer()
                                Image(systemName: "speaker.wave.2.fill").font(.system(size: 20, weight: .bold)).foregroundStyle(Palette.oceanInk)
                            }
                            verses(gap)
                        }
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(PressScaleStyle())
                    .disabled(session.found)
                    .accessibilityHint("Chạm để nghe lại câu hỏi")
                } else {
                    HStack {
                        steps(index)
                        Spacer()
                        again
                    }
                    verses(gap)
                }
                options(gap)
                    .id(Self.optionsID)
            }
        } else {
            VStack(spacing: 14) {
                hiding
                GameCard(
                    text: session.recallFinished ? "Con nhớ hết những tiếng đi trốn rồi!" : "Có tiếng đang trốn trong bài thơ. Con nghe rồi tìm nhé!",
                    button: session.recallFinished ? "Chơi lại" : "Bắt đầu",
                    symbol: session.recallFinished ? "arrow.counterclockwise" : "play.fill",
                    accent: .bamboo, filled: !session.recallFinished
                ) { session.startRecall() }
            }
            .frame(minHeight: 240)
        }
    }

    /// Shows a child who cannot read what the game is: listen, and look for the tiếng that hides.
    private var hiding: some View {
        HStack(alignment: .bottom, spacing: 4) {
            Illustration(key: session.recallFinished ? "mascot-ga-vui" : "mascot-ga-nghe", maxPixel: 500)
                .frame(width: verticalSize == .compact ? 88 : 150, height: verticalSize == .compact ? 88 : 150)
            if !session.recallFinished {
                Hideout(poem: session.poem, size: verticalSize == .compact ? 88 : 150)
            }
        }
        .accessibilityHidden(true)
    }

    private func steps(_ index: Int) -> some View {
        HStack(spacing: 7) {
            ForEach(session.poem.gaps.indices, id: \.self) { step in
                Capsule().fill(step <= index ? Palette.bamboo : Palette.border).frame(width: step == index ? 34 : 14, height: 14)
            }
        }
        .accessibilityElement()
        .accessibilityLabel("Tiếng thứ \(index + 1) trên \(session.poem.gaps.count)")
    }

    private var again: some View {
        Button { session.repeatQuestion() } label: { Label("Nghe lại", systemImage: "speaker.wave.2.fill") }
            .buttonStyle(CraftButtonStyle(accent: .ocean, kind: .soft, fontSize: 17))
            .disabled(session.found)
    }

    private func verses(_ gap: PoemGap) -> some View {
        VStack(alignment: .leading, spacing: verticalSize == .compact ? 4 : 10) {
            ForEach(min(gap.echo.line, gap.line)...gap.line, id: \.self) { line in
                verse(line: line, gap: gap)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(spoken(line: line, gap: gap))
            }
        }
    }

    private func spoken(line: Int, gap: PoemGap) -> String {
        session.poem.lines[line].words.enumerated()
            .map { line == gap.line && $0.offset == gap.word && !session.found ? "tiếng đang trốn" : $0.element.text }
            .joined(separator: " ")
    }

    private func verse(line: Int, gap: PoemGap) -> some View {
        let size: CGFloat = verticalSize == .compact ? 21 : horizontalSize == .regular ? 30 : 24
        return LineFlow(gap: size * 0.3, breath: session.poem.lines[line].breath) {
            ForEach(Array(session.poem.lines[line].words.enumerated()), id: \.offset) { index, word in
                if line == gap.line, index == gap.word {
                    Text(word.text)
                        .font(.reading(size, bold: true, relativeTo: .title))
                        .foregroundStyle(Palette.bambooInk)
                        .opacity(session.found ? 1 : 0)
                        // One width for every hidden tiếng, or its length would give it away.
                        .frame(minWidth: size * 3.2, minHeight: size * (session.found ? 1.7 : 2.2))
                        .padding(.horizontal, 8)
                        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(session.found ? Palette.bambooSoft : Palette.card))
                        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .strokeBorder(Palette.bamboo, style: StrokeStyle(lineWidth: 3, dash: session.found ? [] : [7, 5])))
                        .overlay(alignment: .bottom) {
                            if !session.found {
                                Hideout(poem: session.poem, size: size * 2.3)
                                    .transition(reduceMotion ? .opacity : .asymmetric(insertion: .opacity, removal: .offset(x: 26, y: 8).combined(with: .opacity)))
                            }
                        }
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
        let low = verticalSize == .compact
        return HStack(spacing: 12) {
            ForEach(Array(gap.options.enumerated()), id: \.element) { index, option in
                let right = session.found && option == gap.answer
                let named = session.naming == index
                let picked = session.picked == index && !session.found
                let badge: CGFloat = low ? 40 : horizontalSize == .regular ? 60 : 50
                Button { session.touch(choice: index) } label: {
                    VStack(spacing: low ? 2 : 6) {
                        // A speaker says "listen to me"; once heard, a hand says "touch again". The tick is kept for the answer.
                        Image(systemName: right ? "checkmark" : picked ? "hand.tap.fill" : "speaker.wave.2.fill")
                            .font(.system(size: badge * 0.42, weight: .heavy))
                            .symbolEffect(.variableColor.iterative, isActive: named && !picked && !reduceMotion)
                            .foregroundStyle(right ? Palette.bambooInk : picked ? Palette.foreground : named ? Color.white : Palette.oceanInk)
                            .frame(width: badge, height: badge)
                            .background(Circle().fill(picked ? Palette.honey : right ? Color.white : named ? Palette.ocean : Palette.oceanSoft))
                        Text(option)
                            .font(.reading(horizontalSize == .regular ? 38 : 30, bold: true, relativeTo: .largeTitle))
                            .minimumScaleFactor(0.6)
                            .lineLimit(1)
                    }
                    .padding(.vertical, low ? 6 : 12)
                    .frame(maxWidth: .infinity)
                }
                .buttonStyle(TileButtonStyle(accent: right ? .bamboo : picked ? .honey : .ocean, selected: right, horizontalPadding: 4))
                .accessibilityLabel(option)
                .accessibilityValue(picked ? "đã nghe" : "")
                .accessibilityHint(picked ? "Chạm lần nữa để chọn" : "Chạm để nghe")
                .scaleEffect(picked && !reduceMotion ? 1.05 : 1)
                .offset(y: picked ? -6 : 0)
                .modifier(MistakeShake(count: session.missed == option ? session.misses : 0))
                .animation(.snappy18, value: named)
                .opacity(session.found && !right ? 0.35 : 1)
                .allowsHitTesting(!session.found)
            }
        }
    }
}

/// Where a tiếng hides: a lotus leaf in the pond poem, a cloud in the kite poem. Something stirs behind it.
private struct Hideout: View {
    let poem: Poem
    let size: CGFloat
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        Illustration(key: "poem-hide-\(poem.hideout)", maxPixel: 500)
            .frame(width: size, height: size)
            .phaseAnimator(reduceMotion ? [0.0] : [0.0, 0, 0, -6, 5]) { view, turn in
                view.rotationEffect(.degrees(turn), anchor: .bottom)
            } animation: { _ in .easeInOut(duration: 0.3) }
            .accessibilityHidden(true)
    }
}
