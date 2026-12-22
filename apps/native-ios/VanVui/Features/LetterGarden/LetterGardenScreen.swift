import SwiftUI
import VanVuiCore

/// Vườn chữ: the 29 letters and 11 digraphs, planted in three beds by role.
struct LetterGardenScreen: View {
    @Environment(AppModel.self) private var model
    @State private var selected: LetterGlyph?

    private struct Bed: Identifiable {
        var id: String { title }
        let title: String
        let accent: Accent
        let glyphs: [LetterGlyph]
    }

    private var beds: [Bed] {
        let letters = model.engine.catalog.letters
        let vowels = letters.filter { $0.role == .vowel }.map { LetterGlyph($0) }
        let consonants = letters.filter { $0.role != .vowel }.map { LetterGlyph($0) }
        let digraphs = model.engine.catalog.digraphs.map { LetterGlyph($0) }
        return [
            Bed(title: "Nguyên âm", accent: .coral, glyphs: vowels),
            Bed(title: "Phụ âm", accent: .ocean, glyphs: consonants),
            Bed(title: "Chữ ghép", accent: .ocean, glyphs: digraphs),
        ]
    }

    var body: some View {
        let beds = beds
        KidScreen(title: "Vườn chữ", accent: .bamboo, guide: .letterGarden) {
            VStack(spacing: 18) {
                ForEach(beds) { bed in
                    bedView(bed)
                }
            }
            .padding(.top, 4)
        }
        .fullScreenCover(item: $selected) { glyph in
            LetterDetailView(glyphs: beds.flatMap(\.glyphs), start: glyph)
        }
        #if DEBUG
        .onAppear {
            // QA shortcut: `-open ch` lands on a detail page without tapping.
            let arguments = ProcessInfo.processInfo.arguments
            if let index = arguments.firstIndex(of: "-open"), index + 1 < arguments.count {
                selected = beds.flatMap(\.glyphs).first { $0.text == arguments[index + 1] }
            }
        }
        #endif
    }

    private func bedView(_ bed: Bed) -> some View {
        VStack(spacing: 14) {
            SectionTitle(text: bed.title)
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 92, maximum: 140), spacing: 12)], spacing: 12) {
                ForEach(bed.glyphs) { glyph in
                    plot(glyph)
                }
            }
        }
        .padding(14)
        .background(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).fill(bed.accent.soft.opacity(0.65)))
    }

    private func plot(_ glyph: LetterGlyph) -> some View {
        let level = model.progress.mastery[glyph.text]?.box ?? 0
        return Button {
            model.haptics.tap()
            model.audio.pop()
            selected = glyph
        } label: {
            VStack(spacing: 2) {
                Text(glyph.text)
                    .font(.display(40, .heavy, relativeTo: .largeTitle))
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                MasteryFlower(level: level, accent: glyph.accent, size: 24)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 8)
        }
        .buttonStyle(TileButtonStyle(accent: glyph.accent, minSize: 72))
        .accessibilityLabel("Chữ \(glyph.text), \(glyph.kindName), \(MasteryFlower.spoken(level))")
    }
}
