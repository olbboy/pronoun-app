import Testing
@testable import VanVuiCore

@Suite("Journey through the village")
struct JourneyTests {
    private let stages = [["a1", "a2", "a3", "a4"], ["b1", "b2"], ["c1", "c2", "c3"]]

    private func journey(_ done: String...) -> Journey { Journey(stages: stages, completed: Set(done)) }

    @Test func aNewChildStandsAtTheStartWithNothingInBloom() {
        let start = journey()
        #expect(start.position == 0)
        #expect(start.legs.map(\.growth) == [.sprout, .sprout, .sprout])
        #expect(start.lessonsDone == 0)
        #expect(start.lessonsTotal == 9)
    }

    @Test func eachLessonMovesTheChildAlongTheLeg() {
        #expect(journey("a1").position == 0.25)
        #expect(journey("a1", "a2").position == 0.5)
        #expect(journey("a1").legs[0].growth == .bud)
    }

    @Test func finishingAStageOpensItsFlowersAndReachesTheMilestone() {
        let done = journey("a1", "a2", "a3", "a4")
        #expect(done.position == 1)
        #expect(done.legs.map(\.growth) == [.bloom, .sprout, .sprout])
    }

    /// A child may pick any lesson: its flowers grow, but the chick waits at the first one left.
    @Test func lessonsTakenOutOfOrderGrowTheirFlowersWithoutMovingTheChild() {
        let skipped = journey("a1", "c2")
        #expect(skipped.position == 0.25)
        #expect(skipped.legs.map(\.growth) == [.bud, .sprout, .bud])
    }

    @Test func theWholeTrackEndsAtTheLastMilestone() {
        let all = Journey(stages: stages, completed: Set(stages.flatMap { $0 }))
        #expect(all.position == 3)
        #expect(all.isComplete)
    }

    @Test func lessonsOfAnotherTrackAndEmptyStagesAreIgnored() {
        let odd = Journey(stages: [["a1"], []], completed: ["a1", "elsewhere"])
        #expect(odd.legs.count == 1)
        #expect(odd.lessonsDone == 1)
        #expect(odd.isComplete)
        #expect(Journey(stages: [], completed: []).position == 0)
    }
}
