import SwiftUI
import VanVuiCore

/// The grown-up check in front of Góc Ba Mẹ and anything that leaves the child area.
/// Three digits are written out as words; a child who cannot read yet cannot enter them.
struct ParentGateView: View {
    let onUnlocked: () -> Void

    @Environment(\.dismiss) private var dismiss
    @Environment(AppModel.self) private var model
    @State private var challenge = ParentGateView.newChallenge()
    @State private var entered: [Int] = []
    @State private var wrongCount = 0

    private static func newChallenge(after previous: ParentGateChallenge? = nil) -> ParentGateChallenge {
        var generator = SystemRandomNumberGenerator()
        return ParentGateChallenge.make(using: &generator, differentFrom: previous)
    }

    var body: some View {
        // Scrolls when the sheet is short (a phone on its side, large text) so no key is cut off.
        ScrollView { gate }
            .scrollBounceBehavior(.basedOnSize)
    }

    private var gate: some View {
        VStack(spacing: 18) {
            HStack {
                Text("Dành cho người lớn")
                    .font(.display(22, .heavy, relativeTo: .title2))
                    .foregroundStyle(Palette.foreground)
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                RoundIconButton(systemName: "xmark", label: "Đóng") { dismiss() }
            }
            Text("Ba mẹ hãy bấm ba số được viết bằng chữ dưới đây.")
                .font(.reading(16, relativeTo: .callout))
                .foregroundStyle(Palette.mutedForeground)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)

            Text(challenge.prompt)
                .font(.display(28, .heavy, relativeTo: .title))
                .foregroundStyle(Palette.oceanInk)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 16)
                .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(Palette.oceanSoft))
                .modifier(MistakeShake(count: wrongCount))

            HStack(spacing: 10) {
                ForEach(0..<3, id: \.self) { index in
                    Circle()
                        .fill(index < entered.count ? Palette.ocean : Palette.muted)
                        .frame(width: 16, height: 16)
                }
            }
            .accessibilityElement()
            .accessibilityLabel("Đã nhập \(entered.count) trên 3 số")

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 5), spacing: 10) {
                ForEach([1, 2, 3, 4, 5, 6, 7, 8, 9, 0], id: \.self) { digit in
                    Button {
                        press(digit)
                    } label: {
                        Text("\(digit)").font(.display(24, .heavy)).frame(maxWidth: .infinity)
                    }
                    .buttonStyle(TileButtonStyle(accent: .ocean, minSize: Metrics.touch))
                }
            }
            Spacer(minLength: 0)
        }
        .padding(24)
        .background(Palette.background)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    }

    private func press(_ digit: Int) {
        model.haptics.tick()
        entered.append(digit)
        guard entered.count == challenge.digits.count else { return }
        if challenge.accepts(entered) {
            model.haptics.success()
            dismiss()
            onUnlocked()
        } else {
            model.haptics.retry()
            withAnimation(.linear(duration: 0.4)) { wrongCount += 1 }
            entered = []
            challenge = ParentGateView.newChallenge(after: challenge)
        }
    }
}
