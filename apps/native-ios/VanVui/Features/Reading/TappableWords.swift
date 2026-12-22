import SwiftUI
import VanVuiCore

/// One tiếng of a line with the punctuation that belongs to it.
struct WordUnit: Identifiable, Hashable {
    let id: String
    let lead: String
    let word: String
    var trail: String
    let cleanWord: String
    let matchedRime: String?

    /// Folds the engine's word and punctuation tokens into tappable units.
    static func units(from tokens: [LineToken], line: Int) -> [WordUnit] {
        var units: [WordUnit] = []
        var lead = ""
        for token in tokens {
            if token.kind == .word {
                units.append(WordUnit(
                    id: "\(line)-\(units.count)", lead: lead, word: token.text, trail: "",
                    cleanWord: token.cleanWord ?? token.text, matchedRime: token.matchedRime
                ))
                lead = ""
            } else {
                // Marks before the first space close the previous word; marks after the last one open the next.
                let parts = token.text.split(separator: " ", omittingEmptySubsequences: false).map(String.init)
                if units.isEmpty {
                    lead += parts.joined()
                } else if parts.count == 1 {
                    units[units.count - 1].trail += parts[0]
                } else {
                    units[units.count - 1].trail += parts.dropLast().joined()
                    lead += parts.last ?? ""
                }
            }
        }
        if !lead.isEmpty, !units.isEmpty { units[units.count - 1].trail += lead }
        return units
    }
}

/// A line whose every tiếng can be touched to hear it.
struct TappableLine: View {
    let units: [WordUnit]
    let accent: Accent
    var size: CGFloat = 26
    var found: Set<String> = []
    var selected: String?
    /// The unit that was just a wrong guess, and how many wrong guesses there have been.
    var wrong: (id: String, count: Int)?
    let onTap: (WordUnit) -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        WordFlow(spacing: 2, lineSpacing: 0) {
            ForEach(units) { unit in
                let isTarget = unit.matchedRime != nil
                let isFound = found.contains(unit.id)
                Button { onTap(unit) } label: {
                    Text(unit.lead + unit.word + unit.trail)
                        .font(.reading(size, bold: isTarget))
                        .foregroundStyle(isFound ? Palette.bambooInk : isTarget ? accent.ink : Palette.foreground)
                        .fixedSize()
                        .padding(.horizontal, 5)
                        // Words keep their natural width so the spaces between them stay even; a short
                        // word borrows touch area from its neighbours instead (see WideHit).
                        .frame(minHeight: Metrics.touch)
                        .background(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .fill(isFound ? Palette.bambooSoft : selected == unit.id ? accent.soft : .clear)
                                .padding(.vertical, 5)
                        )
                        .overlay(alignment: .bottom) {
                            if isFound {
                                Image(systemName: "checkmark.circle.fill")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundStyle(Palette.bamboo)
                            }
                        }
                        .contentShape(WideHit())
                }
                .buttonStyle(PressScaleStyle())
                .modifier(Shake(animatableData: reduceMotion ? 0 : wrong?.id == unit.id ? CGFloat(wrong?.count ?? 0) : 0))
                .accessibilityLabel(unit.cleanWord)
                .accessibilityHint("Nghe đánh vần tiếng này")
                .accessibilityValue(isFound ? "Đã tìm thấy" : "")
            }
        }
    }
}

/// Wraps words from the leading edge; `FlowLayout` centres its rows, which breaks running text.
struct WordFlow: Layout {
    var spacing: CGFloat = 4
    var lineSpacing: CGFloat = 4

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let placed = arrange(width: proposal.width ?? .infinity, subviews: subviews)
        let offered = proposal.width.flatMap { $0.isFinite ? $0 : nil }
        return CGSize(width: offered ?? placed.size.width, height: placed.size.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let placed = arrange(width: bounds.width, subviews: subviews)
        for (index, origin) in placed.origins.enumerated() {
            subviews[index].place(at: CGPoint(x: bounds.minX + origin.x, y: bounds.minY + origin.y), proposal: .unspecified)
        }
    }

    private func arrange(width: CGFloat, subviews: Subviews) -> (origins: [CGPoint], size: CGSize) {
        var origins: [CGPoint] = []
        var x: CGFloat = 0
        var y: CGFloat = 0
        var rowHeight: CGFloat = 0
        var widest: CGFloat = 0
        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > 0, x + size.width > width {
                x = 0
                y += rowHeight + lineSpacing
                rowHeight = 0
            }
            origins.append(CGPoint(x: x, y: y))
            x += size.width + spacing
            widest = max(widest, x - spacing)
            rowHeight = max(rowHeight, size.height)
        }
        return (origins, CGSize(width: widest, height: y + rowHeight))
    }
}

/// A touch area at least 44 points wide, reaching past the edges of a narrow word.
private struct WideHit: Shape {
    nonisolated func path(in rect: CGRect) -> Path {
        Path(rect.insetBy(dx: min(0, (rect.width - 44) / 2), dy: 0))
    }
}

/// The spelling of the tiếng just touched, shown under the text.
struct SpelledWordBar: View {
    let word: String
    let close: () -> Void

    @Environment(AppModel.self) private var model

    var body: some View {
        if let spelling = try? model.engine.spell(word) {
            HStack(spacing: 8) {
                SpellingSteps(spelling: spelling, fontSize: 18)
                    .frame(maxWidth: .infinity)
                RoundIconButton(systemName: "xmark", label: "Đóng ô đánh vần", action: close)
            }
            .craftCard(padding: 10, radius: 22)
        }
    }
}
