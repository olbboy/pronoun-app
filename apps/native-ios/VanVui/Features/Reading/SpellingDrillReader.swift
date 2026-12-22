import SwiftUI
import VanVuiCore

/// Spelling practice as a small dictation: hear the word, pick the letters that are missing.
struct SpellingDrillReader: View {
    let drill: SpellingDrillSet

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var index = 0
    @State private var picked: String?
    @State private var wrongCount = 0
    @State private var finished = false

    private var item: SpellingDrillItem { drill.items[index] }
    private var solved: Bool { picked == item.answer }

    var body: some View {
        GeometryReader { proxy in
            let wide = proxy.size.width > proxy.size.height
            let roomy = min(proxy.size.width, proxy.size.height) >= 700
            VStack(spacing: 12) {
                header
                if finished {
                    ending
                } else {
                    let layout = wide ? AnyLayout(HStackLayout(spacing: 28)) : AnyLayout(VStackLayout(spacing: roomy ? 40 : 24))
                    ViewThatFits(in: .vertical) {
                        layout { heard(wide: wide, roomy: roomy); choices(roomy: roomy) }.frame(maxHeight: .infinity)
                        ScrollView { layout { heard(wide: wide, roomy: roomy); choices(roomy: roomy) } }
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .padding(.horizontal, 20)
            .padding(.bottom, 12)
        }
        .background(PaperBackground(accent: .ocean))
        .overlay { if finished { ConfettiView().ignoresSafeArea() } }
        .task(id: index) {
            try? await Task.sleep(for: .milliseconds(500))
            if !Task.isCancelled { dictate() }
        }
        .onDisappear { model.audio.stop() }
    }

    private var header: some View {
        HStack(spacing: 14) {
            RoundIconButton(systemName: "chevron.left", label: "Đóng sách, về kệ") {
                model.haptics.tap()
                dismiss()
            }
            ProgressTrack(value: Double(index + (solved ? 1 : 0)) / Double(drill.items.count), accent: .bamboo)
                .accessibilityLabel("\(drill.title), câu \(index + 1) trên \(drill.items.count)")
        }
        .padding(.top, 8)
    }

    /// The word with its gap, over the large speaker.
    private func heard(wide: Bool, roomy: Bool) -> some View {
        VStack(spacing: roomy ? 32 : 18) {
            if !wide || roomy { Mascot(pose: solved ? .cheer : .listen, size: roomy ? 260 : 150).accessibilityHidden(true) }
            Text(solved ? item.fullWord : item.blankWord.replacingOccurrences(of: "___", with: " ▢ "))
                .font(.display(roomy ? 104 : 60, .heavy, relativeTo: .largeTitle))
                .foregroundStyle(solved ? Palette.bambooInk : Palette.oceanInk)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .contentTransition(.opacity)
                .accessibilityLabel(solved ? item.fullWord : "Từ còn thiếu: \(item.blankWord.replacingOccurrences(of: "___", with: " chỗ trống "))")
            SpeakerButton(size: roomy ? 148 : wide ? 84 : 112, accent: .ocean, label: "Nghe từ", action: dictate)
        }
        .frame(maxWidth: .infinity)
    }

    private func choices(roomy: Bool) -> some View {
        VStack(spacing: 18) {
            HStack(spacing: 12) {
                ForEach(item.choices, id: \.self) { choice in
                    Button { pick(choice) } label: {
                        Text(choice)
                            .font(.display(roomy ? 56 : 34, .heavy))
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                            .frame(maxWidth: .infinity)
                            .frame(height: roomy ? 140 : 92)
                    }
                    .buttonStyle(TileButtonStyle(
                        accent: picked == choice ? (solved ? .bamboo : .coral) : .ocean,
                        selected: picked == choice, minSize: 64, horizontalPadding: 6
                    ))
                    .modifier(Shake(animatableData: picked == choice && !solved ? CGFloat(wrongCount) : 0))
                    .disabled(solved)
                    .accessibilityLabel("Chọn \(choice)")
                }
            }
            if picked != nil { SilentText(text: solved ? item.explanation : drill.ruleHint) }
            // Keeps its place, so the letters do not jump when it appears.
            Button(index + 1 < drill.items.count ? "Câu tiếp theo" : "Xong rồi") { advance() }
                .buttonStyle(CraftButtonStyle(accent: .bamboo, fullWidth: true))
                .opacity(solved ? 1 : 0)
                .disabled(!solved)
                .accessibilityHidden(!solved)
        }
        .frame(maxWidth: roomy ? 700 : 560)
    }

    private var ending: some View {
        VStack(spacing: 20) {
            Mascot(pose: .cheer, size: 200)
            Button("Chơi lại") {
                index = 0
                picked = nil
                finished = false
            }
            .buttonStyle(CraftButtonStyle(accent: .ocean, kind: .soft, fullWidth: true))
            Button("Về kệ sách") { dismiss() }
                .buttonStyle(CraftButtonStyle(accent: .bamboo, fullWidth: true))
        }
        .frame(maxWidth: 420, maxHeight: .infinity)
    }

    private func dictate() {
        Task { await model.say(item.fullWord) }
    }

    private func pick(_ choice: String) {
        picked = choice
        let correct = choice == item.answer
        model.answerFeedback(correct: correct, then: correct ? item.explanation : drill.ruleHint)
        if !correct, !reduceMotion {
            withAnimation(.linear(duration: 0.4)) { wrongCount += 1 }
        }
    }

    private func advance() {
        model.audio.stop()
        model.haptics.tap()
        if index + 1 < drill.items.count {
            index += 1
            picked = nil
        } else {
            finished = true
            Task { await model.audio.praise(.finish) }
        }
    }
}
