import SwiftUI

/// A tone's `contourPath` (in a 100×60 box) sampled into points, so the same line can be drawn,
/// ridden by the chick and compared with the child's finger.
nonisolated struct ToneCurve: Shape {
    static let box = CGSize(width: 100, height: 60)

    let points: [CGPoint]

    /// Understands the commands the catalogue uses: absolute M, L, Q and T.
    init(path: String) {
        let tokens = path.split(whereSeparator: { $0 == " " || $0 == "," }).map(String.init)
        var points: [CGPoint] = []
        var command = "M"
        var control: CGPoint?
        var index = 0

        func next() -> CGPoint? {
            guard index + 1 < tokens.count, let x = Double(tokens[index]), let y = Double(tokens[index + 1]) else { return nil }
            index += 2
            return CGPoint(x: x, y: y)
        }

        func quad(to end: CGPoint, control: CGPoint) {
            guard let start = points.last else { return }
            for step in 1...24 {
                let t = CGFloat(step) / 24, u = 1 - t
                points.append(CGPoint(x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
                                      y: u * u * start.y + 2 * u * t * control.y + t * t * end.y))
            }
        }

        while index < tokens.count {
            if tokens[index].first?.isLetter == true {
                command = tokens[index]
                index += 1
            }
            switch command {
            case "Q":
                guard let c = next(), let end = next() else { index = tokens.count; break }
                quad(to: end, control: c)
                control = c
            case "T":
                guard let end = next(), let start = points.last else { index = tokens.count; break }
                let mirrored = control.map { CGPoint(x: 2 * start.x - $0.x, y: 2 * start.y - $0.y) } ?? start
                quad(to: end, control: mirrored)
                control = mirrored
            default:
                guard let point = next() else { index = tokens.count; break }
                if command == "L", let start = points.last {
                    for step in 1...24 {
                        let t = CGFloat(step) / 24
                        points.append(CGPoint(x: start.x + (point.x - start.x) * t, y: start.y + (point.y - start.y) * t))
                    }
                } else {
                    points.append(point)
                }
                control = nil
            }
        }
        self.points = points
    }

    var startX: CGFloat { points.first?.x ?? 0 }
    var endX: CGFloat { points.last?.x ?? Self.box.width }

    /// Height of the line at `x`. Every contour moves left to right, so one value is enough.
    func y(atX x: CGFloat) -> CGFloat {
        guard let first = points.first else { return Self.box.height / 2 }
        var previous = first
        for point in points {
            if point.x >= x {
                let span = point.x - previous.x
                return span > 0 ? previous.y + (point.y - previous.y) * (x - previous.x) / span : point.y
            }
            previous = point
        }
        return previous.y
    }

    static func map(_ point: CGPoint, in rect: CGRect) -> CGPoint {
        CGPoint(x: rect.minX + point.x / box.width * rect.width, y: rect.minY + point.y / box.height * rect.height)
    }

    func path(in rect: CGRect) -> Path {
        var path = Path()
        guard let first = points.first else { return path }
        path.move(to: Self.map(first, in: rect))
        for point in points.dropFirst() {
            path.addLine(to: Self.map(point, in: rect))
        }
        return path
    }
}
