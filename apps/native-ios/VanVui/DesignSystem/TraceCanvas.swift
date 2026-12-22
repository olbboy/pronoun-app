import SwiftUI
import VanVuiCore

/// A letter to trace with a finger. The guide is a soft track; the part already traced fills with
/// colour, a pulsing dot shows where to go next, and numbered dots show where each stroke starts.
/// Scoring lives in `TraceSession` (VanVuiCore); this view only draws and forwards touches.
struct TraceCanvas: View {
    let strokes: [String]
    var accent: Accent = .coral
    let onFinished: () -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var session: TraceSession?
    @State private var lastTick = 0
    @State private var finished = false

    var body: some View {
        GeometryReader { proxy in
            let side = min(proxy.size.width, proxy.size.height)
            let scale = side / 100
            ZStack {
                RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous)
                    .fill(Palette.card)
                    .overlay(guideLines(scale: scale))
                    .overlay(
                        RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous)
                            .strokeBorder(accent.fill.opacity(0.35), lineWidth: 2)
                    )
                    .craftShadow(.medium)

                if let session {
                    TimelineView(.animation(paused: reduceMotion || finished)) { timeline in
                        Canvas { context, _ in
                            draw(session, in: &context, scale: scale, time: timeline.date.timeIntervalSinceReferenceDate)
                        }
                    }
                }
            }
            .frame(width: side, height: side)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0, coordinateSpace: .local)
                    .onChanged { value in touch(CGPoint(x: value.location.x / scale, y: value.location.y / scale)) }
                    .onEnded { _ in session?.liftFinger() }
            )
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .aspectRatio(1, contentMode: .fit)
        .onAppear(perform: start)
        .accessibilityElement()
        .accessibilityLabel("Khung tô chữ")
        .accessibilityValue("\(Int((session?.progress ?? 0) * 100)) phần trăm")
        .accessibilityHint("Kéo ngón tay theo nét chữ, bắt đầu từ chấm số 1")
        .accessibilityAction(named: "Bỏ qua phần tô") { finish() }
    }

    /// Width of the soft track, in the letters' 0...100 drawing space.
    private static let track: CGFloat = 11

    /// The ruled lines of a handwriting book, set to this letter's own body: its top, its middle
    /// and the line it sits on.
    private func guideLines(scale: CGFloat) -> some View {
        let ruling = (try? TraceGuide(strokes: strokes))?.ruling ?? TraceGuide.Ruling(top: 28, base: 74)
        // The ruling follows the middle of the strokes; the lines touch the outer edge of the wide track.
        let top = ruling.top - Self.track / 2, base = ruling.base + Self.track / 2
        let lines = [top, (top + base) / 2, base]
        return Canvas { context, size in
            for y in lines {
                var line = Path()
                line.move(to: CGPoint(x: 8 * scale, y: y * scale))
                line.addLine(to: CGPoint(x: size.width - 8 * scale, y: y * scale))
                context.stroke(line, with: .color(Palette.border.opacity(y == base ? 0.9 : 0.5)), style: StrokeStyle(lineWidth: 1.5, dash: y == base ? [] : [5, 6]))
            }
        }
        .allowsHitTesting(false)
    }

    private func draw(_ session: TraceSession, in context: inout GraphicsContext, scale: CGFloat, time: Double) {
        let strokes = session.guide.strokes
        let track = StrokeStyle(lineWidth: Self.track * scale, lineCap: .round, lineJoin: .round)

        for stroke in strokes {
            context.stroke(path(stroke, scale: scale), with: .color(accent.soft), style: track)
        }
        for stroke in strokes {
            context.stroke(path(stroke, scale: scale), with: .color(accent.fill.opacity(0.45)), style: StrokeStyle(lineWidth: 1.4 * scale, lineCap: .round, dash: [0.1 * scale, 4.5 * scale]))
        }
        for (index, stroke) in strokes.enumerated() {
            let done: [CGPoint]
            if index < session.strokeIndex {
                done = stroke
            } else if index == session.strokeIndex, session.checkpointIndex > 0 {
                done = Array(stroke.prefix(session.checkpointIndex + 1))
            } else {
                continue
            }
            context.stroke(path(done, scale: scale), with: .color(accent.fill), style: track)
            context.stroke(path(done, scale: scale), with: .color(.white.opacity(0.28)), style: StrokeStyle(lineWidth: 3 * scale, lineCap: .round, lineJoin: .round))
        }
        for (index, stroke) in strokes.enumerated() where index >= session.strokeIndex {
            guard let first = stroke.first, !(index == session.strokeIndex && session.checkpointIndex > 0) else { continue }
            let centre = CGPoint(x: first.x * scale, y: first.y * scale)
            let isCurrent = index == session.strokeIndex
            // A later stroke that starts where the current one does would sit on top of its dot
            // and hide where the finger goes; it appears once its turn comes.
            if !isCurrent, let now = strokes[session.strokeIndex].first, hypot(now.x - first.x, now.y - first.y) < 14 { continue }
            // Later strokes show a smaller dot so two starts that sit close together do not collide.
            let radius = (isCurrent ? 5.2 : 3.8) * scale
            context.fill(Path(ellipseIn: CGRect(x: centre.x - radius, y: centre.y - radius, width: radius * 2, height: radius * 2)), with: .color(isCurrent ? accent.ink : Palette.mutedForeground))
            context.draw(
                Text("\(index + 1)").font(.display((isCurrent ? 6.4 : 4.6) * scale, .heavy)).foregroundStyle(.white),
                at: centre
            )
        }
        if let point = session.guidePoint {
            let pulse = reduceMotion ? 0.5 : (sin(time * 5) + 1) / 2
            let centre = CGPoint(x: point.x * scale, y: point.y * scale)
            let halo = (7 + 3.5 * pulse) * scale
            context.fill(Path(ellipseIn: CGRect(x: centre.x - halo, y: centre.y - halo, width: halo * 2, height: halo * 2)), with: .color(accent.fill.opacity(0.22)))
            if session.checkpointIndex > 0 {
                let dot = 3.2 * scale
                context.fill(Path(ellipseIn: CGRect(x: centre.x - dot, y: centre.y - dot, width: dot * 2, height: dot * 2)), with: .color(.white))
            }
        }
    }

    private func path(_ points: [CGPoint], scale: CGFloat) -> Path {
        var path = Path()
        guard let first = points.first else { return path }
        path.move(to: CGPoint(x: first.x * scale, y: first.y * scale))
        for point in points.dropFirst() {
            path.addLine(to: CGPoint(x: point.x * scale, y: point.y * scale))
        }
        if points.count == 1 { path.addLine(to: CGPoint(x: first.x * scale + 0.01, y: first.y * scale)) }
        return path
    }

    private func start() {
        guard session == nil, let guide = try? TraceGuide(strokes: strokes) else { return }
        session = TraceSession(guide: guide, tolerance: TraceSession.tolerance(for: model.ageBand))
    }

    private func touch(_ point: CGPoint) {
        guard !finished, var current = session else { return }
        let event = current.touch(at: point)
        session = current
        switch event {
        case .ignored:
            break
        case .advanced:
            // A tick every few checkpoints: enough to feel the pencil, not a buzz.
            if current.checkpointIndex - lastTick >= 3 || current.checkpointIndex < lastTick {
                lastTick = current.checkpointIndex
                model.haptics.tick()
            }
        case .strokeCompleted:
            lastTick = 0
            model.haptics.thud()
            model.audio.pop()
        case .finished:
            finish()
        }
    }

    private func finish() {
        guard !finished else { return }
        finished = true
        onFinished()
    }
}
