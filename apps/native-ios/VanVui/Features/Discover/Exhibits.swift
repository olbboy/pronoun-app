import Foundation

/// Everything that can stand on the workshop table or in one of the two big scenes.
/// Each one has a name the child can read.
struct Exhibit: Identifiable, Equatable {
    enum Kind: Equatable { case chong, trong, den, thuyen, chuong, dieu, ship, pavilion }

    let kind: Kind
    /// Name as separate syllables, the unit the child learns to spell.
    let syllables: [String]
    let model: String
    /// Its watercolour on the picture strip.
    let card: String
    /// What a tap does, spoken by VoiceOver.
    let action: String
    /// Short description of the scene for VoiceOver.
    let description: String

    var id: String { model }
    var name: String { syllables.joined(separator: " ") }
    var isScene: Bool { kind == .ship || kind == .pavilion }

    static let all: [Exhibit] = [
        Exhibit(kind: .chong, syllables: ["chong", "chóng"], model: "toy-chong", card: "toy-chong",
                action: "Thổi cho chong chóng quay", description: "Chong chóng bốn cánh nhiều màu"),
        Exhibit(kind: .trong, syllables: ["trống"], model: "toy-trong", card: "toy-trong",
                action: "Đánh trống", description: "Trống hội sơn đỏ và đôi dùi"),
        Exhibit(kind: .den, syllables: ["đèn", "sao"], model: "toy-den", card: "toy-den",
                action: "Thắp đèn", description: "Đèn ông sao năm cánh có tua rua đỏ"),
        Exhibit(kind: .thuyen, syllables: ["thuyền"], model: "toy-thuyen", card: "toy-thuyen",
                action: "Đẩy thuyền", description: "Thuyền gỗ có mui và cánh buồm"),
        Exhibit(kind: .chuong, syllables: ["chuông"], model: "toy-chuong", card: "toy-chuong",
                action: "Lắc chuông", description: "Chuông đồng treo trên giá gỗ"),
        Exhibit(kind: .dieu, syllables: ["diều"], model: "toy-dieu", card: "toy-dieu",
                action: "Thả diều", description: "Diều sáo có dải lụa"),
        Exhibit(kind: .ship, syllables: ["tàu", "buồm"], model: "vietnamese-junk-ship", card: "toy-tau-buom",
                action: "Gọi sóng lớn", description: "Tàu buồm dập dềnh trên biển hoàng hôn"),
        Exhibit(kind: .pavilion, syllables: ["đình", "làng"], model: "vietnamese-pavilion-diorama", card: "toy-dinh-lang",
                action: "Thắp đèn đình", description: "Ngôi đình làng bên suối có cầu đỏ và hoa đào"),
    ]
}
