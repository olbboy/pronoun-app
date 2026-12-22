import SwiftUI
import VanVuiCore

/// Follows one recording and reports how far the voice is.
@Observable
final class Narrator {
    private(set) var isPlaying = false
    /// Seconds into the recording; nil when silent or when the system voice reads.
    private(set) var time: Double?

    @ObservationIgnored private var generation = 0

    func start(_ model: AppModel, key: String, fallback: String, from start: Double = 0) {
        generation += 1
        let token = generation
        isPlaying = true
        time = nil
        Task {
            await model.audio.speak(key, fallback: fallback, from: start)
            if token == generation { finish() }
        }
        Task {
            while token == generation {
                try? await Task.sleep(for: .milliseconds(120))
                guard token == generation else { return }
                // `speak` only returns after the full length, so an outside stop is noticed here.
                guard model.audio.isSpeaking else { return finish() }
                time = model.audio.currentTime
            }
        }
    }

    func stop(_ model: AppModel) {
        model.audio.stop()
        finish()
    }

    /// Call before another clip takes over the player, so its position is not read as ours.
    func interrupt() { finish() }

    private func finish() {
        generation += 1
        isPlaying = false
        time = nil
    }
}

/// A book open full screen: the picture, one short page of text and one large speaker in the
/// middle. The pages turn by themselves with the voice. After the text come the question pages.
struct BookFrame<Art: View, TextPage: View, ExtraPage: View, Footer: View>: View {
    let title: String
    /// Who wrote it and where it is printed.
    var credit: String?
    let accent: Accent
    let audioKey: String
    let text: ReadingPages
    /// Pages after the text: questions, hard words.
    let extras: Int
    let narrator: Narrator
    @Binding var page: Int
    /// What the large speaker says on a page after the text.
    let sayExtra: (Int) -> Void
    @ViewBuilder let art: () -> Art
    /// The sentences of the page, and the one being read.
    @ViewBuilder let textPage: (_ sentences: Range<Int>, _ reading: Int?, _ roomy: Bool) -> TextPage
    @ViewBuilder let extraPage: (_ index: Int, _ roomy: Bool) -> ExtraPage
    /// Sits over the foot of the picture, for the spelling of a tapped word.
    @ViewBuilder let footer: () -> Footer

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var count: Int { text.pages.count + extras }
    private var onText: Bool { page < text.pages.count }

    var body: some View {
        GeometryReader { proxy in
            let size = proxy.size
            let wide = size.width > size.height
            let roomy = min(size.width, size.height) >= 700
            // One layout for both shapes: the page keeps its place in the tree when the device turns,
            // so an answer already picked survives the rotation.
            // A phone on its side has no height to spare: there the buttons go under the picture.
            let tight = wide && !roomy
            let layout = wide ? AnyLayout(HStackLayout(spacing: 24)) : AnyLayout(VStackLayout(spacing: 14))
            VStack(spacing: wide ? 6 : 12) {
                header
                layout {
                    VStack(spacing: 8) {
                        art()
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .overlay(alignment: .bottom) { footer() }
                        if tight { controls(speaker: 68, progress: false) }
                    }
                        .frame(
                            width: wide ? size.width * 0.4 : nil,
                            height: wide ? nil : size.height * (onText ? (roomy ? 0.4 : 0.27) : (roomy ? 0.32 : 0.14))
                        )
                    paper(roomy: roomy)
                }
                .frame(maxHeight: .infinity)
                if !tight { controls(speaker: roomy ? 128 : 100, progress: true) }
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 8)
        }
        .background(PaperBackground(accent: accent))
        .onChange(of: narrator.time) { _, time in
            guard let time, let reached = text.page(at: time + 0.1), reached != page else { return }
            withAnimation(turning) { page = reached }
        }
        .onDisappear { narrator.stop(model) }
    }

    private var turning: Animation? { reduceMotion ? nil : .snappy(duration: 0.35) }

    private var header: some View {
        HStack(spacing: 14) {
            RoundIconButton(systemName: "chevron.left", label: "Đóng sách, về kệ") {
                narrator.stop(model)
                model.haptics.tap()
                dismiss()
            }
            VStack(alignment: .leading, spacing: 0) {
                Text(title)
                    .font(.display(22, .heavy, relativeTo: .title2))
                    .foregroundStyle(accent.ink)
                if let credit {
                    Text(credit)
                        .font(.reading(13, relativeTo: .footnote))
                        .foregroundStyle(Palette.mutedForeground)
                }
            }
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isHeader)
            Spacer(minLength: 0)
        }
        .padding(.top, 8)
    }

    private func paper(roomy: Bool) -> some View {
        GeometryReader { area in
            ScrollView {
                Group {
                    if text.pages.isEmpty {
                        // The text is cut into pages as the book opens.
                        Color.clear
                    } else if onText {
                        let range = text.pages[page]
                        let reading = narrator.time.flatMap { text.sentence(at: $0 + 0.1) }
                        textPage(range, reading.flatMap { range.contains($0) ? $0 : nil }, roomy)
                    } else if page < count {
                        extraPage(page - text.pages.count, roomy)
                    }
                }
                .frame(maxWidth: 740)
                .frame(maxWidth: .infinity, minHeight: area.size.height)
                .id(page)
                .transition(.opacity)
            }
            .scrollIndicators(.hidden)
            .scrollBounceBehavior(.basedOnSize)
        }
        .simultaneousGesture(DragGesture(minimumDistance: 40).onEnded { value in
            guard abs(value.translation.width) > 1.5 * abs(value.translation.height) else { return }
            turn(by: value.translation.width < 0 ? 1 : -1)
        })
    }

    // MARK: Turning and listening

    private func controls(speaker: CGFloat, progress: Bool) -> some View {
        VStack(spacing: 8) {
            HStack(spacing: 0) {
                arrow(by: -1, "chevron.left", "Trang trước")
                Spacer(minLength: 8)
                SpeakerButton(size: speaker, accent: accent, label: narrator.isPlaying ? "Dừng đọc" : onText ? "Nghe cô đọc" : "Nghe câu hỏi", stops: narrator.isPlaying) {
                    if narrator.isPlaying { narrator.stop(model) } else if onText { read() } else { sayExtra(page - text.pages.count) }
                }
                .opacity(model.progress.settings.soundEnabled ? 1 : 0.4)
                .disabled(!model.progress.settings.soundEnabled)
                Spacer(minLength: 8)
                arrow(by: 1, "chevron.right", "Trang sau")
            }
            if progress { ProgressTrack(value: Double(page + 1) / Double(max(1, count)), accent: accent)
                .frame(maxWidth: 220)
                .accessibilityLabel("Trang \(page + 1) trên \(count)") }
        }
        .frame(maxWidth: 460)
    }

    private func arrow(by step: Int, _ symbol: String, _ label: String) -> some View {
        let exists = (0..<count).contains(page + step)
        return RoundIconButton(systemName: symbol, label: label, accent: exists && step > 0 ? accent : nil) { turn(by: step) }
            .disabled(!exists)
            .opacity(exists ? 1 : 0.35)
    }

    private func turn(by step: Int) {
        guard (0..<count).contains(page + step) else { return }
        let reading = narrator.isPlaying
        narrator.stop(model)
        model.haptics.tick()
        withAnimation(turning) { page += step }
        // A page turned while the voice reads is read on from there; a question asks itself.
        if !onText { sayExtra(page - text.pages.count) } else if reading { read() }
    }

    private func read() {
        let rest = text.sentences[text.pages[page].lowerBound...].map(\.text).joined(separator: " ")
        narrator.start(model, key: audioKey, fallback: rest, from: text.start(ofPage: page))
    }
}

extension EnvironmentValues {
    /// Words that fit on one book page without scrolling.
    var wordsPerPage: Int { horizontalSizeClass == .regular ? 22 : 16 }
}

/// The sentences of one page, each word touchable, with the sentence being read on a tinted strip.
struct BookLines: View {
    let sentences: Range<Int>
    let units: [[WordUnit]]
    let reading: Int?
    let accent: Accent
    let roomy: Bool
    var found: Set<String> = []
    var selected: String?
    var wrong: (id: String, count: Int)?
    let onTap: (WordUnit) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            ForEach(sentences, id: \.self) { index in
                if units.indices.contains(index) {
                    TappableLine(units: units[index], accent: accent, size: roomy ? 46 : 28, found: found, selected: selected, wrong: wrong, onTap: onTap)
                        .padding(.horizontal, 6)
                        .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(reading == index ? accent.soft : .clear))
                        .animation(.easeInOut(duration: 0.25), value: reading)
                }
            }
        }
    }
}

extension AppModel {
    /// The words of every sentence, ready to be touched.
    func wordUnits(of text: ReadingPages, targetRimes: [String]) -> [[WordUnit]] {
        text.sentences.enumerated().map { index, sentence in
            WordUnit.units(from: (try? engine.tokenize(line: sentence.text, targetRimes: targetRimes)) ?? [], line: index)
        }
    }
}
