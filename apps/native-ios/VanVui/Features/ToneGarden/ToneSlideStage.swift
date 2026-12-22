import SwiftUI
import VanVuiCore

/// The slide of one tone. A tap on the tone makes Gà Nắng ride it in time with the sung curve;
/// dragging lets the child sing it, high where the finger is high.
struct ToneSlideStage: View {
    let tone: ToneEntry
    let word: String
    /// Changes each time the curve should be ridden again; zero means not yet.
    let ride: Int

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var rideStart: Date?
    @State private var rested = false
    /// Finger position in the curve's 100×60 box while dragging.
    @State private var finger: CGPoint?
    /// True while a drag is live. It also falls back to false when the system cancels the
    /// gesture (a call, a swipe home), which `onEnded` never hears about.
    @GestureState private var dragging = false
    /// How far along the slide the child has followed the line.
    @State private var reached: CGFloat = 0
    @State private var sungThrough = false
    @State private var voice = SlideVoice()
    /// Delayed speech after singing through; cancelled when the slide goes away.
    @State private var praise: Task<Void, Never>?

    /// Matches the length of the contour sound in `ToneSynth`.
    private let rideSeconds = 0.62

    var body: some View {
        let curve = ToneCurve(path: tone.contourPath)
        GeometryReader { proxy in
            let chick = min(84, max(48, min(proxy.size.width, proxy.size.height) * 0.26))
            let rect = CGRect(origin: .zero, size: proxy.size).insetBy(dx: chick * 0.4, dy: chick * 0.6)
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous)
                    .fill(LinearGradient(colors: [Palette.oceanSoft, Palette.card, Palette.bambooSoft], startPoint: .top, endPoint: .bottom))
                pitchLabels
                curve.path(in: rect)
                    .stroke(Palette.honeySoft, style: StrokeStyle(lineWidth: chick * 0.42, lineCap: .round, lineJoin: .round))
                curve.path(in: rect)
                    .stroke(Palette.honey, style: StrokeStyle(lineWidth: 5, lineCap: .round, lineJoin: .round, dash: [2, 12]))

                TimelineView(.animation(paused: rideStart == nil)) { timeline in
                    let progress = progress(at: timeline.date)
                    let x = curve.startX + (curve.endX - curve.startX) * progress
                    let onLine = CGPoint(x: x, y: curve.y(atX: x))
                    let place = ToneCurve.map(finger ?? onLine, in: rect)
                    let trailEnd = finger != nil || reached > 0 ? reached : (rideStart != nil || rested ? x : curve.startX)
                    ZStack(alignment: .topLeading) {
                        curve.path(in: rect)
                            .trim(from: 0, to: trim(curve, upTo: trailEnd, in: rect))
                            .stroke(Palette.honey, style: StrokeStyle(lineWidth: 12, lineCap: .round, lineJoin: .round))
                        chickToken(size: chick)
                            .position(x: place.x, y: place.y - chick * 0.18)
                    }
                }
            }
            .contentShape(Rectangle())
            .gesture(drag(curve: curve, rect: rect))
        }
        .clipShape(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).strokeBorder(Palette.honey.opacity(0.45), lineWidth: 2))
        // A ride of zero is a freshly shown slide: it waits for the child.
        .task(id: ride) { if ride > 0 { await play() } }
        .onChange(of: dragging) { _, live in
            if !live, finger != nil {
                voice.hush()
                finger = nil
            }
        }
        .onDisappear {
            praise?.cancel()
            voice.shutDown()
        }
        .accessibilityElement()
        .accessibilityLabel("Cầu trượt \(tone.shortName), tiếng \(word)")
        .accessibilityHint("Kéo ngón tay theo đường cong để hát")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { Task { await play() } }
    }

    private var pitchLabels: some View {
        VStack(alignment: .leading) {
            Label("cao", systemImage: "arrow.up")
            Spacer()
            Label("thấp", systemImage: "arrow.down")
        }
        .font(.reading(13, bold: true, relativeTo: .caption))
        .foregroundStyle(Palette.mutedForeground)
        .padding(12)
        .accessibilityHidden(true)
    }

    private func chickToken(size: CGFloat) -> some View {
        Illustration(key: "mascot-ga-nang", maxPixel: 300, feather: 4)
            .padding(size * 0.08)
            .frame(width: size, height: size)
            .background(Circle().fill(.white))
            .clipShape(Circle())
            .overlay(Circle().strokeBorder(Palette.honey, lineWidth: 3))
            .craftShadow(.medium)
            .scaleEffect(finger == nil ? 1 : 1.12)
    }

    private func progress(at date: Date) -> CGFloat {
        guard let rideStart else { return rested ? 1 : 0 }
        return min(1, max(0, date.timeIntervalSince(rideStart) / rideSeconds))
    }

    /// `trim` works on length, not on x, so measure the drawn line up to `x`.
    private func trim(_ curve: ToneCurve, upTo x: CGFloat, in rect: CGRect) -> CGFloat {
        var total: CGFloat = 0, part: CGFloat = 0
        for (from, to) in zip(curve.points, curve.points.dropFirst()) {
            let a = ToneCurve.map(from, in: rect), b = ToneCurve.map(to, in: rect)
            let length = hypot(b.x - a.x, b.y - a.y)
            total += length
            if to.x <= x { part += length }
        }
        return total > 0 ? part / total : 0
    }

    private func play() async {
        reached = 0
        finger = nil
        rested = reduceMotion
        rideStart = reduceMotion ? nil : .now
        model.audio.stop()
        model.audio.toneContour(tone.pitchHz)
        try? await Task.sleep(for: .seconds(rideSeconds + 0.15))
        guard !Task.isCancelled else { return }
        rested = true
        rideStart = nil
        await model.say(word)
    }

    private func drag(curve: ToneCurve, rect: CGRect) -> some Gesture {
        DragGesture(minimumDistance: 4)
            .updating($dragging) { _, live, _ in live = true }
            .onChanged { value in
                if finger == nil {
                    model.audio.stop()
                    rideStart = nil
                    rested = false
                    reached = curve.startX
                    sungThrough = false
                }
                let point = CGPoint(
                    x: min(100, max(0, (value.location.x - rect.minX) / rect.width * 100)),
                    y: min(60, max(0, (value.location.y - rect.minY) / rect.height * 60))
                )
                finger = point
                if model.progress.settings.soundEnabled { voice.sing(pitch(atHeight: point.y)) }
                follow(point, curve: curve)
            }
            .onEnded { _ in
                voice.hush()
                finger = nil
                if !sungThrough { reached = 0 }
                rested = sungThrough
            }
    }

    /// The line only grows while the finger stays near it and moves forward without jumping.
    private func follow(_ point: CGPoint, curve: ToneCurve) {
        let near = abs(point.y - curve.y(atX: point.x)) < 11
        guard near, point.x > reached, point.x - reached < 16 else { return }
        if Int(point.x / 12) != Int(reached / 12) { model.haptics.tick() }
        reached = point.x
        guard !sungThrough, reached >= curve.endX - 6 else { return }
        sungThrough = true
        reached = curve.endX
        voice.hush()
        model.audio.chime()
        model.haptics.success()
        praise = Task {
            try? await Task.sleep(for: .milliseconds(700))
            guard !Task.isCancelled else { return }
            await model.say(word)
        }
    }

    /// Log scale over the range of the catalogue's contours: top of the box is high.
    private func pitch(atHeight y: CGFloat) -> Double {
        let t = min(1, max(0, (Double(y) - 8) / 48))
        return 520 * pow(175.0 / 520, t)
    }
}
