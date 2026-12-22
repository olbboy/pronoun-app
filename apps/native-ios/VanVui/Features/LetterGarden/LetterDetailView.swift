import SwiftUI
import VanVuiCore

/// One letter up close: see it big, hear it, meet a word, then trace it.
struct LetterDetailView: View {
    let glyphs: [LetterGlyph]
    let start: LetterGlyph

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var index: Int
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.verticalSizeClass) private var verticalSizeClass

    private var tablet: Bool { horizontalSizeClass == .regular && verticalSizeClass == .regular }

    init(glyphs: [LetterGlyph], start: LetterGlyph) {
        self.glyphs = glyphs
        self.start = start
        _index = State(initialValue: glyphs.firstIndex(of: start) ?? 0)
    }

    private var glyph: LetterGlyph { glyphs.indices.contains(index) ? glyphs[index] : start }

    var body: some View {
        let glyph = glyph
        VStack(spacing: 0) {
            header(glyph)
            GeometryReader { proxy in
                let size = proxy.size
                let wide = size.width > size.height
                let short = size.height < 460
                Group {
                    if wide {
                        HStack(spacing: 22) {
                            VStack(spacing: short ? 10 : 18) {
                                hero(glyph, fontSize: short ? 76 : 150)
                                ExampleCard(glyph: glyph, pictureSize: short ? 72 : 200, stacked: !short)
                            }
                            .frame(width: min(440, size.width * 0.46))
                            practice(glyph, sideButtons: short)
                        }
                    } else if size.width >= 600 {
                        // The letter and its word share one row, and the writing board gets all the rest.
                        VStack(spacing: 24) {
                            HStack(spacing: 20) {
                                hero(glyph, fontSize: 124)
                                ExampleCard(glyph: glyph, pictureSize: 190, stacked: true)
                            }
                            .fixedSize(horizontal: false, vertical: true)
                            practice(glyph, sideButtons: false)
                        }
                    } else {
                        VStack(spacing: 12) {
                            hero(glyph, fontSize: 88)
                            ExampleCard(glyph: glyph, pictureSize: 76)
                            practice(glyph, sideButtons: false)
                        }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 10)
            // A new letter means a fresh tracing session and fresh praise.
            .id(glyph.id)
        }
        .background {
            if tablet { LessonScene(place: .garden, accent: glyph.accent, coloured: false) } else { PaperBackground(accent: glyph.accent) }
        }
        .task(id: glyph.id) {
            try? await Task.sleep(for: .milliseconds(450))
            guard !Task.isCancelled else { return }
            await model.audio.speak(glyph.audioKey, fallback: glyph.speech)
        }
        .onDisappear { model.audio.stop() }
    }

    private func header(_ glyph: LetterGlyph) -> some View {
        HStack(spacing: 12) {
            RoundIconButton(systemName: "xmark", label: "Về vườn chữ") {
                model.haptics.tap()
                dismiss()
            }
            VStack(alignment: .leading, spacing: 2) {
                Text("Chữ \(glyph.text)")
                    .font(.display(24, .heavy, relativeTo: .title))
                    .foregroundStyle(glyph.accent.ink)
                Text(glyph.kindName)
                    .font(.reading(tablet ? 19 : 15, relativeTo: .subheadline))
                    .foregroundStyle(Palette.mutedForeground)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isHeader)
            MasteryFlower(level: model.progress.mastery[glyph.text]?.box ?? 0, accent: glyph.accent, size: 36)
            Spacer(minLength: 4)
            RoundIconButton(systemName: "arrow.left", label: "Chữ trước") { step(-1) }
                .disabled(index == 0)
                .opacity(index == 0 ? 0.35 : 1)
            RoundIconButton(systemName: "arrow.right", label: "Chữ tiếp theo") { step(1) }
                .disabled(index == glyphs.count - 1)
                .opacity(index == glyphs.count - 1 ? 0.35 : 1)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 10)
    }

    private func step(_ delta: Int) {
        model.haptics.tick()
        model.audio.stop()
        index = min(max(index + delta, 0), glyphs.count - 1)
    }

    private func hero(_ glyph: LetterGlyph, fontSize: CGFloat) -> some View {
        HStack(spacing: 14) {
            HStack(alignment: .firstTextBaseline, spacing: fontSize * 0.2) {
                Text(glyph.text)
                    .foregroundStyle(glyph.accent.ink)
                Text(glyph.uppercase)
                    .foregroundStyle(glyph.accent.fill)
            }
            .font(.display(fontSize, .heavy, relativeTo: .largeTitle))
            .lineLimit(1)
            .minimumScaleFactor(0.35)
            .frame(maxWidth: .infinity)
            .accessibilityElement()
            .accessibilityLabel("Chữ \(glyph.text), chữ hoa \(glyph.uppercase)")
            SpeakerButton(size: 80, accent: glyph.accent, label: "Nghe chữ \(glyph.text)") {
                Task { await model.audio.speak(glyph.audioKey, fallback: glyph.speech) }
            }
        }
        .frame(maxHeight: tablet ? .infinity : nil)
        .craftCard(padding: 16)
    }

    @ViewBuilder
    private func practice(_ glyph: LetterGlyph, sideButtons: Bool) -> some View {
        if let letter = glyph.letter {
            TracePractice(glyph: glyph, strokes: letter.traceStrokes, sideButtons: sideButtons, tablet: tablet)
        } else {
            DigraphParts(glyph: glyph)
        }
    }
}

/// The example word with its picture; the whole card spells it aloud.
private struct ExampleCard: View {
    let glyph: LetterGlyph
    let pictureSize: CGFloat
    /// The picture above its word, for a column or a wide row with height to spare.
    var stacked = false

    @Environment(AppModel.self) private var model

    var body: some View {
        Button {
            model.haptics.tap()
            Task { await model.saySpelled(glyph.exampleWord) }
        } label: {
            Group {
                if stacked {
                    VStack(spacing: 10) {
                        picture
                        HStack(spacing: 14) {
                            words
                            Spacer(minLength: 0)
                            speaker
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    HStack(spacing: 14) {
                        picture
                        words
                        Spacer(minLength: 0)
                        speaker
                    }
                }
            }
            .craftCard(padding: 14)
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("Từ ví dụ \(glyph.exampleWord). Chạm để nghe đánh vần")
    }

    /// Some words have no drawing yet; the word then simply takes the room.
    @ViewBuilder private var picture: some View {
        if let picture = glyph.picture {
            Illustration(key: picture, maxPixel: 600)
                .frame(width: pictureSize, height: pictureSize)
        }
    }

    private var words: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(glyph.exampleWord)
                .font(.display(stacked ? 44 : 34, .heavy, relativeTo: .title))
                .foregroundStyle(Palette.foreground)
            Text(glyph.gloss)
                .font(.reading(stacked ? 20 : 15, relativeTo: .footnote))
                .foregroundStyle(Palette.mutedForeground)
                .lineLimit(2)
                .multilineTextAlignment(.leading)
        }
    }

    private var speaker: some View {
        Image(systemName: "speaker.wave.2.fill")
            .font(.system(size: 22, weight: .bold))
            .foregroundStyle(glyph.accent.ink)
            .frame(width: Metrics.touch, height: Metrics.touch)
            .background(Circle().fill(glyph.accent.soft))
    }
}

private struct TracePractice: View {
    let glyph: LetterGlyph
    let strokes: [String]
    let sideButtons: Bool
    var tablet = false

    @Environment(AppModel.self) private var model
    @State private var attempt = 0
    @State private var praised = false
    @State private var cheer: Task<Void, Never>?

    var body: some View {
        let layout = sideButtons ? AnyLayout(HStackLayout(spacing: 14)) : AnyLayout(VStackLayout(spacing: 10))
        layout {
            TraceCanvas(strokes: strokes, accent: glyph.accent) {
                praised = true
                model.audio.chime()
                model.haptics.success()
                cheer = Task {
                    try? await Task.sleep(for: .milliseconds(700))
                    guard !Task.isCancelled else { return }
                    await model.audio.speak(glyph.audioKey, fallback: glyph.speech)
                }
            }
            .id(attempt)
            .frame(maxWidth: 720, maxHeight: 720)

            VStack(spacing: 8) {
                // Keeps its place while hidden, so the button below does not jump.
                Text("Giỏi quá!")
                    .font(.display(22, .heavy))
                    .foregroundStyle(Palette.bambooInk)
                    .paperSlip()
                    .opacity(praised ? 1 : 0)
                    .accessibilityHidden(!praised)
                Button {
                    model.haptics.tap()
                    cheer?.cancel()
                    praised = false
                    attempt += 1
                } label: {
                    Label("Tô lại", systemImage: "arrow.counterclockwise")
                }
                .buttonStyle(CraftButtonStyle(accent: praised ? .bamboo : glyph.accent, kind: .soft, fontSize: 18))
            }
            .frame(width: sideButtons ? 130 : nil)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay { if praised { ConfettiView() } }
        .onDisappear { cheer?.cancel() }
    }
}

/// Digraphs have no strokes to trace, so the child takes them apart into their letters instead.
private struct DigraphParts: View {
    let glyph: LetterGlyph

    @Environment(AppModel.self) private var model

    var body: some View {
        VStack(spacing: 14) {
            Text("Các chữ nắm tay nhau")
                .font(.display(17, .bold, relativeTo: .headline))
                .foregroundStyle(Palette.mutedForeground)
            ViewThatFits(in: .horizontal) {
                parts(size: 44, spacing: 14)
                parts(size: 32, spacing: 6)
            }
            if let note = glyph.note {
                Text(note)
                    .font(.reading(17, relativeTo: .callout))
                    .foregroundStyle(Palette.oceanInk)
                    .multilineTextAlignment(.center)
                    .padding(14)
                    .frame(maxWidth: .infinity)
                    .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(Palette.oceanSoft))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func parts(size: CGFloat, spacing: CGFloat) -> some View {
        HStack(spacing: spacing) {
            ForEach(Array(glyph.text.enumerated()), id: \.offset) { offset, character in
                if offset > 0 { symbol("plus") }
                tile(String(character), size: size, selected: false) { await model.say(String(character)) }
            }
            symbol("arrow.right")
            tile(glyph.text, size: size, selected: true) {
                await model.audio.speak(glyph.audioKey, fallback: glyph.speech)
            }
        }
    }

    private func symbol(_ name: String) -> some View {
        Image(systemName: name)
            .font(.system(size: 18, weight: .heavy))
            .foregroundStyle(Palette.mutedForeground)
            .accessibilityHidden(true)
    }

    private func tile(_ text: String, size: CGFloat, selected: Bool, speak: @escaping () async -> Void) -> some View {
        Button {
            model.haptics.tap()
            Task { await speak() }
        } label: {
            Text(text).font(.display(size, .heavy)).fixedSize()
        }
        .buttonStyle(TileButtonStyle(accent: glyph.accent, selected: selected, minSize: Metrics.touch))
        .accessibilityLabel("Nghe \(text)")
    }
}
