/// How far one child has walked through a learning track, stage by stage.
/// The village draws it: a road with one flower bed per stage and the chick at the next lesson.
public struct Journey: Equatable, Sendable {
    /// What stands at the end of a stage.
    public enum Growth: Equatable, Sendable {
        /// No lesson of the stage done yet, some of them, all of them.
        case sprout, bud, bloom
    }

    public struct Leg: Equatable, Sendable {
        public let done: Int
        public let total: Int

        public var growth: Growth { done == 0 ? .sprout : done < total ? .bud : .bloom }
    }

    public let legs: [Leg]
    /// Whole stages walked plus the share of the current one: 1.25 is a quarter into the second stage.
    /// It stops at the first lesson not done yet, even when later ones are.
    public let position: Double

    public var lessonsDone: Int { legs.reduce(0) { $0 + $1.done } }
    public var lessonsTotal: Int { legs.reduce(0) { $0 + $1.total } }
    public var isComplete: Bool { lessonsDone == lessonsTotal }

    /// - Parameters:
    ///   - stages: Lesson ids in teaching order, one list per stage.
    ///   - completed: Ids of finished lessons; ids of other tracks are ignored.
    public init(stages: [[String]], completed: Set<String>) {
        let stages = stages.filter { !$0.isEmpty }
        legs = stages.map { ids in Leg(done: ids.count { completed.contains($0) }, total: ids.count) }
        var position = Double(stages.count)
        for (index, ids) in stages.enumerated() {
            if let next = ids.firstIndex(where: { !completed.contains($0) }) {
                position = Double(index) + Double(next) / Double(ids.count)
                break
            }
        }
        self.position = position
    }

    private init(legs: [Leg], position: Double) {
        self.legs = legs
        self.position = position
    }

    /// The same flowers seen from another point of the road: the picture halfway through a walk.
    public func moved(to position: Double) -> Journey { Journey(legs: legs, position: position) }
}
