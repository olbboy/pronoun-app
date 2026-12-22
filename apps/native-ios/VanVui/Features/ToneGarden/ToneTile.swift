import SwiftUI
import VanVuiCore

/// One of the six tone buttons: the shape of the voice and the syllable it makes.
struct ToneTile: View {
    let tone: ToneEntry
    let word: String
    var compact = false

    var body: some View {
        let layout = compact ? AnyLayout(HStackLayout(spacing: 8)) : AnyLayout(VStackLayout(spacing: 0))
        layout {
            ToneCurve(path: tone.contourPath)
                .stroke(style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                .frame(width: 40, height: 24)
                .accessibilityHidden(true)
            Text(word)
                .font(.display(28, .heavy))
        }
        .lineLimit(1)
        .minimumScaleFactor(0.6)
        .frame(maxWidth: .infinity)
        .padding(.vertical, compact ? 0 : 6)
    }
}
