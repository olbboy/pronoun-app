import SwiftUI
import VanVuiCore

/// One plot of the garden: a letter or a digraph, flattened to what the screens need.
struct LetterGlyph: Identifiable, Hashable {
    var id: String { text }
    let text: String
    let uppercase: String
    let audioKey: String
    let speech: String
    let role: PhonemeRole
    let exampleWord: String
    let gloss: String
    let picture: String?
    /// Only single letters have handwriting strokes.
    let letter: LetterEntry?
    let note: String?

    init(_ entry: LetterEntry) {
        text = entry.letter
        uppercase = entry.uppercase
        audioKey = "letters/\(entry.id)"
        speech = entry.isolatedSpeech
        role = entry.role
        exampleWord = entry.exampleWord
        gloss = entry.exampleGloss
        picture = entry.illustrationKey
        letter = entry
        note = nil
    }

    init(_ entry: DigraphEntry) {
        text = entry.digraph
        uppercase = entry.uppercase
        audioKey = "digraphs/\(entry.id)"
        speech = entry.isolatedSpeech
        role = .digraph
        exampleWord = entry.exampleWord
        gloss = entry.exampleGloss
        picture = entry.illustrationKey
        letter = nil
        note = entry.orthographyNote
    }

    var accent: Accent { Accent(role: role) }

    var kindName: String {
        switch role {
        case .vowel: "Nguyên âm"
        case .digraph: "Chữ ghép"
        default: "Phụ âm"
        }
    }
}

/// Mastery as a flower: one coloured petal per Leitner box, so a child can read it without numbers.
struct MasteryFlower: View {
    let level: Int
    var accent: Accent = .coral
    var size: CGFloat = 26

    var body: some View {
        ZStack {
            ForEach(0..<5, id: \.self) { index in
                Ellipse()
                    .fill(index < level ? accent.fill : Palette.muted)
                    .overlay(Ellipse().strokeBorder(index < level ? accent.lip.opacity(0.5) : Palette.input, lineWidth: 1))
                    .frame(width: size * 0.36, height: size * 0.48)
                    .offset(y: -size * 0.25)
                    .rotationEffect(.degrees(Double(index) * 72))
            }
            Circle()
                .fill(level > 0 ? Palette.honey : Palette.border)
                .frame(width: size * 0.28, height: size * 0.28)
        }
        .frame(width: size, height: size)
        .accessibilityElement()
        .accessibilityLabel(MasteryFlower.spoken(level))
    }

    static func spoken(_ level: Int) -> String {
        level > 0 ? "hoa nở \(level) trên 5 cánh" : "hoa chưa nở"
    }
}
