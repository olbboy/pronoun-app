import Testing
@testable import VanVuiCore

@Suite("One row of letters at a time")
struct LetterTrayTests {
    @Test func aPageNeverMixesTwoGroups() {
        let tray = LetterTray(groups: [["a", "o", "ô"], ["an", "on"]], perPage: 2)
        #expect(tray.pages.map(\.items) == [["a", "o"], ["ô"], ["an", "on"]])
        #expect(tray.pages.map(\.group) == [0, 0, 1])
    }

    @Test func opensOnThePageHoldingTheChosenLetter() {
        let tray = LetterTray(groups: [["a", "o", "ô"], ["an", "on"]], perPage: 2)
        #expect(tray.page(holding: "on") == 2)
        #expect(tray.page(holding: "xyz") == 0)
        #expect(tray.firstPage(ofGroup: 1) == 2)
    }

    @Test func saysWhereAPageStandsInItsGroup() {
        let tray = LetterTray(groups: [["a", "o", "ô"], [], ["an"]], perPage: 2)
        #expect(tray.place(of: 1).index == 1)
        #expect(tray.place(of: 1).count == 2)
        #expect(tray.place(of: 2).count == 1)
    }

    /// Showing fewer letters at once must not hide any of them.
    @Test func everyRimeCanStillBeReached() throws {
        let rimes = try PhonicsEngine().catalog.rimes
        for perPage in [3, 4, 6] {
            let tray = LetterTray(groups: RimeGroup.allCases.map { group in rimes.filter(group.contains).map(\.rime) }, perPage: perPage)
            #expect(Set(tray.pages.flatMap(\.items)) == Set(rimes.map(\.rime)))
            #expect(tray.pages.allSatisfy { !$0.items.isEmpty && $0.items.count <= perPage })
        }
    }
}
