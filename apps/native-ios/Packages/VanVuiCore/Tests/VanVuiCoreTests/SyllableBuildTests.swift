import Testing
@testable import VanVuiCore

@Suite("Building a syllable from its pieces")
struct SyllableBuildTests {
    @Test func waitsUntilEveryLeafHoldsAPiece() {
        var build = SyllableBuild(onset: "b", rime: "a")
        #expect(build.leaves == [.onset, .rime])
        #expect(build.place(.onset("b")) == .waiting)
        #expect(build.place(.rime("a")) == .solved)
        #expect(build.isSolved)
    }

    @Test func theOrderOfThePiecesDoesNotMatter() {
        var build = SyllableBuild(onset: "b", rime: "a", tone: .huyen)
        #expect(build.leaves == [.onset, .rime, .tone])
        #expect(build.place(.tone(.huyen)) == .waiting)
        #expect(build.place(.rime("a")) == .waiting)
        #expect(build.place(.onset("b")) == .solved)
    }

    /// The wrong piece is seen on its leaf first; what was right stays there, so the child sees what to change.
    @Test func aWrongTryGivesBackOnlyTheWrongPieces() {
        var build = SyllableBuild(onset: "b", rime: "a")
        _ = build.place(.onset("m"))
        #expect(build.place(.rime("a")) == .mistake)
        #expect(build.onset == "m")
        build.giveBackWrongPieces()
        #expect(build.onset == nil)
        #expect(build.rime == "a")
        #expect(build.place(.onset("b")) == .solved)
    }

    /// A quick child need not wait for the wrong piece to go home.
    @Test func theNextPieceSendsTheWrongOneHome() {
        var build = SyllableBuild(onset: "b", rime: "a")
        _ = build.place(.onset("m"))
        _ = build.place(.rime("o"))
        #expect(build.place(.rime("a")) == .waiting)
        #expect(build.onset == nil)
        #expect(build.place(.onset("b")) == .solved)
    }

    @Test func aNewPieceTakesTheLeafOfTheOldOne() {
        var build = SyllableBuild(onset: "b", rime: "a")
        _ = build.place(.onset("m"))
        _ = build.place(.onset("b"))
        #expect(build.holds(.onset("b")))
        #expect(!build.holds(.onset("m")))
    }

    @Test func aSyllableWithoutAnInitialHasOneLeaf() {
        var build = SyllableBuild(onset: nil, rime: "ong")
        #expect(build.leaves == [.rime])
        #expect(build.place(.rime("ong")) == .solved)
    }

    @Test func aFinishedSyllableTakesNoMorePieces() {
        var build = SyllableBuild(onset: nil, rime: "a")
        _ = build.place(.rime("a"))
        #expect(build.place(.rime("o")) == .waiting)
        #expect(build.rime == "a")
    }
}
