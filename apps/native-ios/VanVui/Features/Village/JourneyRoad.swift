import SwiftUI
import VanVuiCore

/// The painted road of one village map, measured in the units of its picture.
struct JourneyRoad {
    /// Points along the middle of the road, evenly spaced, from the garden gate to the far end.
    let points: [CGPoint]
    /// Free ground beside the road where a flower bed fits, in walking order.
    private let beds: [CGPoint]
    /// How far along the road (0...1) each bed lies.
    private let bedShares: [Double]

    init(through corners: [CGPoint], beds: [CGPoint]) {
        let points = Self.evenlySpaced(Self.smooth(corners), step: 4)
        self.points = points
        self.beds = beds
        bedShares = beds.map { bed in
            let nearest = points.indices.min { points[$0].distance(to: bed) < points[$1].distance(to: bed) } ?? 0
            return Double(nearest) / Double(max(1, points.count - 1))
        }
    }

    /// Spreads the stages over the beds: a track with fewer stages skips some.
    private func bedIndex(_ leg: Int, of count: Int) -> Int {
        min(beds.count - 1, max(0, Int((Double(leg + 1) * Double(beds.count) / Double(count)).rounded()) - 1))
    }

    func bed(_ leg: Int, of count: Int) -> CGPoint { beds[bedIndex(leg, of: count)] }

    /// Turns a position in the journey (1.25 = a quarter into the second stage) into a share of the road.
    func share(of position: Double, legs count: Int) -> Double {
        guard count > 0 else { return 0 }
        func milestone(_ leg: Int) -> Double {
            leg < 0 ? 0 : leg >= count - 1 ? 1 : bedShares[bedIndex(leg, of: count)]
        }
        let leg = min(count - 1, Int(position))
        let within = min(1, position - Double(leg))
        return milestone(leg - 1) + (milestone(leg) - milestone(leg - 1)) * within
    }

    func point(at share: Double) -> CGPoint {
        points[min(points.count - 1, max(0, Int((share * Double(points.count - 1)).rounded())))]
    }

    private static func smooth(_ corners: [CGPoint]) -> [CGPoint] {
        guard corners.count > 2 else { return corners }
        var curve: [CGPoint] = []
        for i in 0..<(corners.count - 1) {
            let a = corners[max(0, i - 1)], b = corners[i], c = corners[i + 1], d = corners[min(corners.count - 1, i + 2)]
            for step in 0..<24 {
                let t = CGFloat(step) / 24
                func blend(_ a: CGFloat, _ b: CGFloat, _ c: CGFloat, _ d: CGFloat) -> CGFloat {
                    let linear = (c - a) * t
                    let square = (2 * a - 5 * b + 4 * c - d) * t * t
                    let cube = (3 * b - a - 3 * c + d) * t * t * t
                    return (2 * b + linear + square + cube) / 2
                }
                curve.append(CGPoint(x: blend(a.x, b.x, c.x, d.x), y: blend(a.y, b.y, c.y, d.y)))
            }
        }
        return curve + [corners[corners.count - 1]]
    }

    private static func evenlySpaced(_ curve: [CGPoint], step: CGFloat) -> [CGPoint] {
        guard var last = curve.first else { return [] }
        var result = [last]
        for point in curve {
            while last.distance(to: point) >= step {
                let share = step / last.distance(to: point)
                last = CGPoint(x: last.x + (point.x - last.x) * share, y: last.y + (point.y - last.y) * share)
                result.append(last)
            }
        }
        return result
    }
}

private extension CGPoint {
    func distance(to other: CGPoint) -> CGFloat { hypot(other.x - x, other.y - y) }
}

/// The stretch already walked: a warm wash over the road and a line of small chick footprints.
struct JourneyTrail: View, Animatable {
    let road: JourneyRoad
    var share: Double
    let scale: CGFloat

    var animatableData: Double {
        get { share }
        set { share = newValue }
    }

    var body: some View {
        Canvas { context, _ in
            let walked = road.points.prefix(max(1, Int(share * Double(road.points.count - 1)) + 1))
            guard walked.count > 2 else { return }
            var path = Path()
            path.addLines(walked.map { CGPoint(x: $0.x * scale, y: $0.y * scale) })
            context.drawLayer { wash in
                wash.blendMode = .multiply
                wash.stroke(path, with: .color(Palette.honey.opacity(0.42)), style: StrokeStyle(lineWidth: 27 * scale, lineCap: .round, lineJoin: .round))
            }
            // One print every seven points, left and right in turn, toes pointing the way.
            for (step, index) in stride(from: 4, to: walked.count - 8, by: 7).enumerated() {
                let here = road.points[index], ahead = road.points[index + 1]
                let angle = atan2(ahead.y - here.y, ahead.x - here.x)
                let side: CGFloat = step % 2 == 0 ? 6 : -6
                let heel = CGPoint(x: here.x - sin(angle) * side, y: here.y + cos(angle) * side)
                var print = Path()
                for toe in [-0.6, 0, 0.6] {
                    print.move(to: CGPoint(x: heel.x * scale, y: heel.y * scale))
                    print.addLine(to: CGPoint(x: (heel.x + cos(angle + toe) * 11) * scale, y: (heel.y + sin(angle + toe) * 11) * scale))
                }
                context.stroke(print, with: .color(Palette.honeyInk.opacity(0.62)), style: StrokeStyle(lineWidth: 2.6 * scale, lineCap: .round))
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// Puts its content on the road, feet on the ground, hopping while the share changes.
struct OnRoad: ViewModifier, Animatable {
    let road: JourneyRoad
    var share: Double
    let scale: CGFloat
    /// Height of the content above its feet.
    let rise: CGFloat

    var animatableData: Double {
        get { share }
        set { share = newValue }
    }

    func body(content: Content) -> some View {
        let point = road.point(at: share)
        // A hop every 26 units of road; it is flat where a walk starts and ends only by a hair.
        let steps = share * Double(road.points.count - 1) * 4 / 26
        content.position(x: point.x * scale, y: (point.y - rise) * scale - abs(sin(steps * .pi)) * 9 * scale)
    }
}
