import CoreGraphics
import Foundation

/// The small part of SVG path syntax the letter catalog uses: absolute M, L, C and Q.
public enum SVGPath {
    public enum ParseError: Error, Equatable {
        case unsupportedCommand(Character)
        case malformed(String)
    }

    public enum Segment: Equatable, Sendable {
        case move(CGPoint)
        case line(CGPoint)
        case quad(control: CGPoint, end: CGPoint)
        case cubic(control1: CGPoint, control2: CGPoint, end: CGPoint)
    }

    public static func segments(from path: String) throws -> [Segment] {
        var segments: [Segment] = []
        var command: Character?
        var numbers: [Double] = []
        var buffer = ""

        func flushNumber() throws {
            guard !buffer.isEmpty else { return }
            guard let value = Double(buffer) else { throw ParseError.malformed(buffer) }
            numbers.append(value)
            buffer = ""
        }
        func point(_ index: Int) -> CGPoint { CGPoint(x: numbers[index], y: numbers[index + 1]) }
        func flushCommand() throws {
            try flushNumber()
            guard let current = command else {
                if !numbers.isEmpty { throw ParseError.malformed(path) }
                return
            }
            let arity: Int
            switch current {
            case "M", "L": arity = 2
            case "Q": arity = 4
            case "C": arity = 6
            default: throw ParseError.unsupportedCommand(current)
            }
            guard !numbers.isEmpty, numbers.count % arity == 0 else { throw ParseError.malformed(path) }
            for start in stride(from: 0, to: numbers.count, by: arity) {
                switch current {
                case "M": segments.append(start == 0 ? .move(point(start)) : .line(point(start)))
                case "L": segments.append(.line(point(start)))
                case "Q": segments.append(.quad(control: point(start), end: point(start + 2)))
                default: segments.append(.cubic(control1: point(start), control2: point(start + 2), end: point(start + 4)))
                }
            }
            numbers = []
        }

        for character in path {
            if character.isLetter, character != "e", character != "E" {
                try flushCommand()
                command = character
            } else if character.isWhitespace || character == "," {
                try flushNumber()
            } else if character == "-", !buffer.isEmpty, buffer.last != "e", buffer.last != "E" {
                try flushNumber()
                buffer.append(character)
            } else {
                buffer.append(character)
            }
        }
        try flushCommand()
        guard case .move = segments.first else { throw ParseError.malformed(path) }
        return segments
    }

    /// A dense polyline through the path; curves are sampled finely enough to look smooth.
    public static func polyline(from path: String, curveSteps: Int = 32) throws -> [CGPoint] {
        var points: [CGPoint] = []
        var current = CGPoint.zero
        for segment in try segments(from: path) {
            switch segment {
            case let .move(point), let .line(point):
                points.append(point)
                current = point
            case let .quad(control, end):
                for step in 1..<curveSteps {
                    let t = Double(step) / Double(curveSteps), u = 1 - t
                    points.append(CGPoint(
                        x: u * u * current.x + 2 * u * t * control.x + t * t * end.x,
                        y: u * u * current.y + 2 * u * t * control.y + t * t * end.y
                    ))
                }
                points.append(end)
                current = end
            case let .cubic(c1, c2, end):
                for step in 1..<curveSteps {
                    let t = Double(step) / Double(curveSteps), u = 1 - t
                    let a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
                    points.append(CGPoint(
                        x: a * current.x + b * c1.x + c * c2.x + d * end.x,
                        y: a * current.y + b * c1.y + c * c2.y + d * end.y
                    ))
                }
                points.append(end)
                current = end
            }
        }
        return points
    }
}

/// The strokes of one letter as evenly spaced checkpoints, in the catalog's 100 × 100 box.
public struct TraceGuide: Equatable, Sendable {
    public let strokes: [[CGPoint]]

    public init(strokes paths: [String], spacing: Double = 2.5) throws {
        strokes = try paths.map { Self.resample(try SVGPath.polyline(from: $0), spacing: spacing) }
    }

    public var checkpointCount: Int { strokes.reduce(0) { $0 + $1.count } }

    /// Where the two ruled lines of a handwriting book fall for this letter, in the 100-unit
    /// drawing space: the top of the letter's body and the line it sits on.
    public struct Ruling: Equatable, Sendable {
        public let top: Double
        public let base: Double

        public init(top: Double, base: Double) {
            self.top = top
            self.base = base
        }
    }

    /// The catalog draws each letter at its own height, so the lines are read off the strokes.
    /// Marks above the letter (breve, hat, dot, crossbar) are left out; a tail hangs below the
    /// base line and a tall stem rises above the top line, because the other body stroke stops
    /// short of them.
    public var ruling: Ruling {
        let spans = strokes.compactMap { stroke -> (top: Double, bottom: Double)? in
            guard let top = stroke.map(\.y).min(), let bottom = stroke.map(\.y).max() else { return nil }
            return (Double(top), Double(bottom))
        }
        guard let highest = spans.map(\.top).min(), let lowest = spans.map(\.bottom).max() else {
            return Ruling(top: 28, base: 74)
        }
        let middle = (highest + lowest) / 2
        let body = spans.filter { $0.bottom > middle }
        let base = body.map(\.bottom).min() ?? lowest
        var top = body.map(\.top).max() ?? highest
        // A letter that is a single tall stroke (l, t) has no bowl to show its body height.
        if base - top > 56 { top = base - 46 }
        return Ruling(top: top, base: base)
    }

    private static func resample(_ points: [CGPoint], spacing: Double) -> [CGPoint] {
        guard let first = points.first, let last = points.last, points.count > 1 else { return points }
        var lengths = [0.0]
        for (a, b) in zip(points, points.dropFirst()) {
            lengths.append(lengths[lengths.count - 1] + hypot(b.x - a.x, b.y - a.y))
        }
        let total = lengths[lengths.count - 1]
        guard total > 0 else { return [first, last] }
        let count = max(1, Int((total / spacing).rounded()))
        var result = [first]
        var index = 0
        for step in 1..<max(count, 1) {
            let target = total * Double(step) / Double(count)
            while index < lengths.count - 2, lengths[index + 1] < target { index += 1 }
            let span = lengths[index + 1] - lengths[index]
            let t = span > 0 ? (target - lengths[index]) / span : 0
            result.append(CGPoint(
                x: points[index].x + (points[index + 1].x - points[index].x) * t,
                y: points[index].y + (points[index + 1].y - points[index].y) * t
            ))
        }
        result.append(last)
        return result
    }
}

/// Scores a finger against a guide. A stroke counts only when the finger passes its checkpoints
/// in order, staying inside the corridor; drawing a lot somewhere else earns nothing.
public struct TraceSession: Sendable {
    public enum Event: Equatable, Sendable {
        case ignored
        case advanced
        case strokeCompleted(Int)
        case finished
    }

    public let guide: TraceGuide
    public let tolerance: Double
    /// How many checkpoints ahead a fast finger may skip.
    public let lookahead = 6
    public private(set) var strokeIndex = 0
    public private(set) var checkpointIndex = 0

    public init(guide: TraceGuide, tolerance: Double) {
        self.guide = guide
        self.tolerance = tolerance
    }

    /// Corridor half-width in guide units; wider for smaller hands.
    public static func tolerance(for ageBand: AgeBand) -> Double {
        switch ageBand {
        case .threeToFour: 15
        case .fourToFive: 12
        case .fiveToSix: 9.5
        }
    }

    public var isFinished: Bool { strokeIndex >= guide.strokes.count }

    public var progress: Double {
        let total = guide.checkpointCount
        guard total > 0 else { return 1 }
        if isFinished { return 1 }
        let done = guide.strokes.prefix(strokeIndex).reduce(0) { $0 + $1.count } + checkpointIndex
        return Double(done) / Double(total)
    }

    /// Where the finger should go next; nil once the letter is done.
    public var guidePoint: CGPoint? {
        guard !isFinished else { return nil }
        let stroke = guide.strokes[strokeIndex]
        return stroke[min(checkpointIndex, stroke.count - 1)]
    }

    public mutating func touch(at point: CGPoint) -> Event {
        guard !isFinished else { return .ignored }
        let stroke = guide.strokes[strokeIndex]
        let window = checkpointIndex..<min(stroke.count, checkpointIndex + lookahead)
        var nearest: (index: Int, distance: Double)?
        for index in window {
            let distance = hypot(stroke[index].x - point.x, stroke[index].y - point.y)
            if distance <= tolerance, distance < (nearest?.distance ?? .infinity) {
                nearest = (index, distance)
            }
        }
        guard let nearest else { return .ignored }
        checkpointIndex = nearest.index + 1
        guard checkpointIndex >= stroke.count else { return .advanced }
        let completed = strokeIndex
        strokeIndex += 1
        checkpointIndex = 0
        return isFinished ? .finished : .strokeCompleted(completed)
    }

    /// Lifting keeps what was traced; the child carries on from the guide dot.
    public mutating func liftFinger() {}

    public mutating func reset() {
        strokeIndex = 0
        checkpointIndex = 0
    }
}
