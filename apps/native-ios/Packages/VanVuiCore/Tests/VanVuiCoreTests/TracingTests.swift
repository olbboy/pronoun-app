import CoreGraphics
import Foundation
import Testing
@testable import VanVuiCore

@Suite("Tracing: a letter counts only when its strokes are followed in order")
struct TracingTests {
    @Test func svgPathsBecomePolylines() throws {
        let line = try SVGPath.polyline(from: "M 68 28 L 68 74")
        #expect(line.first == CGPoint(x: 68, y: 28))
        #expect(line.last == CGPoint(x: 68, y: 74))

        let curve = try SVGPath.polyline(from: "M 66 36 C 58 24 32 24 28 50 C 26 72 52 78 66 64")
        #expect(curve.first == CGPoint(x: 66, y: 36))
        #expect(curve.last == CGPoint(x: 66, y: 64))
        #expect(curve.count > 20)
        #expect(curve.allSatisfy { $0.x >= 20 && $0.x <= 70 && $0.y >= 20 && $0.y <= 80 })

        let quad = try SVGPath.polyline(from: "M 38 16 Q 50 26 62 16")
        #expect(quad.last == CGPoint(x: 62, y: 16))
        #expect(quad.contains { $0.y > 19 })
    }

    @Test func everyLetterInTheCatalogParses() throws {
        let engine = try PhonicsEngine()
        for letter in engine.catalog.letters {
            let guide = try TraceGuide(strokes: letter.traceStrokes)
            #expect(guide.strokes.count == letter.traceStrokes.count, "\(letter.letter)")
            #expect(guide.strokes.allSatisfy { $0.count >= 2 })
        }
    }

    @Test func anUnknownCommandIsRejected() {
        #expect(throws: SVGPath.ParseError.self) { _ = try SVGPath.polyline(from: "M 0 0 A 5 5 0 0 1 10 10") }
    }

    func letterA() throws -> TraceGuide {
        try TraceGuide(strokes: ["M 66 36 C 58 24 32 24 28 50 C 26 72 52 78 66 64", "M 68 28 L 68 74"])
    }

    @Test func followingBothStrokesFinishesTheLetter() throws {
        let guide = try letterA()
        var session = TraceSession(guide: guide, tolerance: 9)
        #expect(session.strokeIndex == 0)
        #expect(session.progress == 0)

        var events: [TraceSession.Event] = []
        for point in guide.strokes[0] { events.append(session.touch(at: point)) }
        #expect(events.contains(.strokeCompleted(0)))
        #expect(session.strokeIndex == 1)
        #expect(session.progress > 0.4 && session.progress < 1)
        #expect(!session.isFinished)

        for point in guide.strokes[1] { events.append(session.touch(at: point)) }
        #expect(events.last == .finished)
        #expect(session.isFinished)
        #expect(session.progress == 1)
    }

    @Test func scribblingFarFromTheLetterEarnsNothing() throws {
        var session = TraceSession(guide: try letterA(), tolerance: 9)
        for step in 0..<400 {
            let point = CGPoint(x: 5 + Double(step % 20), y: 90 + Double(step % 7))
            #expect(session.touch(at: point) == .ignored)
        }
        #expect(session.progress == 0)
    }

    @Test func aLongWiggleInPlaceDoesNotFinishTheStroke() throws {
        let guide = try letterA()
        var session = TraceSession(guide: guide, tolerance: 9)
        let start = guide.strokes[0][0]
        for step in 0..<500 {
            _ = session.touch(at: CGPoint(x: start.x + Double(step % 3), y: start.y + Double(step % 2)))
        }
        #expect(session.strokeIndex == 0)
        #expect(session.progress < 0.2)
    }

    @Test func theSecondStrokeCannotBeDrawnFirst() throws {
        let guide = try letterA()
        var session = TraceSession(guide: guide, tolerance: 6)
        for point in guide.strokes[1].dropFirst(6) { _ = session.touch(at: point) }
        #expect(session.strokeIndex == 0)
    }

    @Test func liftingTheFingerKeepsWhatWasTraced() throws {
        let guide = try letterA()
        var session = TraceSession(guide: guide, tolerance: 9)
        let half = guide.strokes[0].prefix(guide.strokes[0].count / 2)
        for point in half { _ = session.touch(at: point) }
        let before = session.progress
        session.liftFinger()
        #expect(session.progress == before)
        #expect(before > 0.15)
    }

    @Test func theGuideDotLeadsTheFinger() throws {
        let guide = try letterA()
        var session = TraceSession(guide: guide, tolerance: 9)
        #expect(session.guidePoint == guide.strokes[0][0])
        for point in guide.strokes[0].prefix(8) { _ = session.touch(at: point) }
        let lead = try #require(session.guidePoint)
        #expect(lead != guide.strokes[0][0])
    }

    @Test func youngerChildrenGetAWiderCorridor() {
        #expect(TraceSession.tolerance(for: .threeToFour) > TraceSession.tolerance(for: .fourToFive))
        #expect(TraceSession.tolerance(for: .fourToFive) > TraceSession.tolerance(for: .fiveToSix))
    }

    /// The ruled lines must hug each letter's body, or a child learns to write off the line.
    @Test func ruledLinesFollowTheBodyOfEachLetter() throws {
        func ruling(_ strokes: [String]) throws -> TraceGuide.Ruling { try TraceGuide(strokes: strokes).ruling }

        let a = try ruling(["M 66 36 C 58 24 32 24 28 50 C 26 72 52 78 66 64", "M 68 28 L 68 74"])
        #expect(abs(a.top - 28) < 3)
        #expect(abs(a.base - 72) < 3)

        // The tall stem of b does not move the top line; the bowl decides it.
        let b = try ruling(["M 32 16 L 32 82", "M 32 50 C 44 36 72 40 72 60 C 72 78 46 84 32 72"])
        #expect(abs(b.top - 42) < 4)
        #expect(abs(b.base - 80) < 3)

        // The tail of p hangs below the base line.
        let p = try ruling(["M 32 32 L 32 90", "M 32 46 C 44 32 72 34 72 54 C 72 72 44 76 32 64"])
        #expect(abs(p.base - 72) < 4)

        // The breve of ă sits above the top line instead of dragging it up.
        let breve = try ruling(["M 66 42 C 58 30 32 30 28 54 C 26 74 52 80 66 68", "M 68 34 L 68 78", "M 38 16 Q 50 26 62 16"])
        #expect(abs(breve.top - 34) < 3)

        // A letter that is one tall stroke still gets a body of ordinary height.
        let l = try ruling(["M 48 16 L 48 76 C 48 82 56 84 62 80"])
        #expect(l.base - l.top < 50)
        #expect(abs(l.base - 82) < 3)
    }
}
