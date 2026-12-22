import SwiftUI
import VanVuiCore

// MARK: - 3. Build the syllable on the lotus pond

/// The pieces wait on the bank and the lotus leaves float below. A piece is dragged onto the water, or
/// simply tapped, and flies to the leaf of its kind; the right syllable makes the koi leap over it.
struct BlendBuildExerciseView: View {
    let exercise: BlendBuildExercise
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.exerciseRoom) private var room
    @Environment(\.exerciseAreaHeight) private var areaHeight
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var flight

    @State private var build: SyllableBuild
    @State private var dragged: SyllableBuild.Piece?
    @State private var drag = CGSize.zero
    @State private var water = CGRect.zero
    @State private var shakes = 0
    @State private var ripples = 0
    @State private var leaps = 0

    init(exercise: BlendBuildExercise, onEvent: @escaping (ExerciseEvent) -> Void) {
        self.exercise = exercise
        self.onEvent = onEvent
        let spelling = exercise.spelling
        _build = State(initialValue: SyllableBuild(onset: spelling.onset, rime: spelling.rime, tone: exercise.requireTone ? spelling.tone : nil))
    }

    var body: some View {
        Group {
            if room.sideways {
                // The leaves float on the left and the pieces wait on the right, both in view at once.
                HStack(spacing: room.tablet ? 44 : 24) {
                    VStack(spacing: 8) {
                        if room.tablet { companion }
                        prompt
                        Spacer(minLength: 0)
                        pond
                    }
                    .frame(maxWidth: .infinity)
                    VStack(spacing: room.tablet ? 20 : 10) { pieces }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .zIndex(build.isSolved ? -1 : 1)
                }
            } else {
                VStack(spacing: room.tablet ? 22 : 14) {
                    // Three rows of pieces need the chick's place.
                    if room.tablet, !exercise.requireTone { companion }
                    prompt
                    // Letters fly over the pond; once solved, the leaping fish passes in front of them.
                    VStack(spacing: room.tablet ? 18 : 12) { pieces }.zIndex(build.isSolved ? -1 : 1)
                    Spacer(minLength: 0)
                    // On a tall screen the leaves drift nearer, so no letter has far to go.
                    pond.padding(.bottom, areaHeight > 620 ? 70 : 0)
                }
            }
        }
        // The leaves lie at the lower edge, where the painting has its water.
        .frame(minHeight: max(0, areaHeight - 16))
        .coordinateSpace(.named("pond"))
    }

    /// Gà Nắng watches where the screen has room for it.
    private var companion: some View {
        Mascot(pose: build.isSolved ? .cheer : .point, size: 116).accessibilityHidden(true)
    }

    private var prompt: some View {
        // A child who cannot read yet hears which tiếng to build.
        VStack(spacing: 4) {
            SpeakerButton(size: exercise.requireTone && !room.tablet ? 80 : room.speaker * 0.9, accent: .ocean, label: "Nghe tiếng cần ghép") {
                Task { await model.say(exercise.targetWord) }
            }
            ExercisePrompt(text: "Ghép tiếng «\(exercise.targetWord)»", guide: .blend)
                .guided(by: .blend) { Task { await model.say(exercise.targetWord) } }
        }
    }

    // MARK: The bank

    @ViewBuilder private var pieces: some View {
        if build.leaves.contains(.onset) { row(exercise.onsetOptions.map { .onset($0) }) }
        row(exercise.rimeOptions.map { .rime($0) })
        if exercise.requireTone { row(exercise.toneOptions.map { .tone($0) }) }
    }

    private func row(_ pieces: [SyllableBuild.Piece]) -> some View {
        HStack(spacing: 10) {
            ForEach(pieces, id: \.self) { tile($0) }
        }
        .zIndex(pieces.contains { $0 == dragged } ? 1 : 0)
    }

    private func tile(_ piece: SyllableBuild.Piece) -> some View {
        let away = build.holds(piece)
        let held = dragged == piece
        return Button { place(piece) } label: {
            // The letter itself leaves for the pond, so its tile stays behind empty.
            ZStack {
                PieceFace(piece: piece, size: room.tablet ? 40 : 34).hidden()
                if !away { PieceFace(piece: piece, size: room.tablet ? 40 : 34).matchedGeometryEffect(id: piece, in: flight) }
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(TileButtonStyle(accent: piece.accent, minSize: room.tablet ? 84 : (room.sideways || exercise.requireTone ? 62 : 80), horizontalPadding: 4))
        .opacity(away || build.isSolved ? 0.45 : 1)
        .scaleEffect(held ? 1.1 : 1)
        .offset(held ? drag : .zero)
        .zIndex(held ? 1 : 0)
        .highPriorityGesture(carrying(piece), including: away || build.isSolved ? .subviews : .all)
        .disabled(build.isSolved || away)
        .accessibilityLabel(piece.spokenLabel(model))
        .accessibilityHint("Thả xuống lá sen")
    }

    private func carrying(_ piece: SyllableBuild.Piece) -> some Gesture {
        DragGesture(minimumDistance: 6, coordinateSpace: .named("pond"))
            .onChanged { value in
                if dragged != piece {
                    dragged = piece
                    model.haptics.tick()
                }
                drag = value.translation
            }
            .onEnded { value in
                // Anywhere on the water counts: small hands should not have to aim for one leaf.
                if water.insetBy(dx: -40, dy: -40).contains(value.location) {
                    place(piece)
                } else {
                    withAnimation(.bouncy) { release() }
                }
            }
    }

    private func release() {
        dragged = nil
        drag = .zero
    }

    // MARK: The water

    private var pond: some View {
        let solved = build.isSolved
        let height: CGFloat = room.tablet ? 190 : (room.sideways ? 104 : 144)
        return ZStack {
            HStack(spacing: solved ? -36 : (build.leaves.count > 2 ? -12 : 6)) {
                ForEach(build.leaves, id: \.self) { leaf in
                    LotusLeaf(sways: !reduceMotion, phase: leaf == .rime ? 1 : 0) {
                        if !solved { seat(leaf) }
                    }
                    .scaleEffect(dragged?.leaf == leaf ? 1.08 : 1)
                    .animation(.snappy18, value: dragged)
                }
            }
            .frame(maxWidth: CGFloat(build.leaves.count) * (room.tablet ? 250 : 180))
            Ripples(count: ripples)
            if solved {
                Text(built)
                    .font(.display(room.tablet ? 72 : 54, .heavy, relativeTo: .largeTitle))
                    .foregroundStyle(Palette.bambooInk)
                    .padding(.horizontal, 26)
                    .padding(.vertical, 4)
                    .background(Capsule().fill(Palette.card))
                    .overlay(Capsule().strokeBorder(Palette.bamboo, lineWidth: 3))
                    .transition(reduceMotion ? .opacity : .scale(scale: 0.3).combined(with: .opacity))
                    .accessibilityLabel("Tiếng \(built)")
            }
            LeapingKoi(leaps: leaps, height: height, resting: solved && reduceMotion)
        }
        .frame(maxWidth: .infinity)
        .frame(height: height)
        .modifier(MistakeShake(count: shakes))
        .contentShape(Rectangle())
        .onTapGesture {
            // Touching the pond is part of the game: the water answers, and the koi leaps again once called.
            ripples += 1
            model.audio.pop()
            if solved { leaps += 1 }
        }
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("pond")) } action: { water = $0 }
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder private func seat(_ leaf: SyllableBuild.Leaf) -> some View {
        let shape = RoundedRectangle(cornerRadius: 16, style: .continuous)
        let accent = leaf.accent
        ZStack {
            if let piece = build.piece(on: leaf) {
                PieceFace(piece: piece, size: room.tablet ? 48 : 36)
                    .foregroundStyle(accent.ink)
                    .matchedGeometryEffect(id: piece, in: flight)
            } else {
                Text(leaf.name)
                    .font(.reading(room.tablet ? 18 : 13, bold: true))
                    .lineLimit(1)
                    .foregroundStyle(accent.ink)
            }
        }
        .frame(minWidth: room.tablet ? 104 : (build.leaves.count > 2 ? 62 : 72), minHeight: room.tablet ? 80 : (build.leaves.count > 2 ? 48 : 56))
        .background(shape.fill(Palette.card.opacity(build.piece(on: leaf) == nil ? 0.8 : 1)))
        .overlay(shape.strokeBorder(accent.fill, style: StrokeStyle(lineWidth: 2.5, dash: build.piece(on: leaf) == nil ? [7, 6] : [])))
        .accessibilityElement()
        .accessibilityLabel(build.piece(on: leaf).map { "Lá sen có \($0.spokenLabel(model))" } ?? "Lá sen \(leaf.name) còn trống")
    }

    // MARK: Play

    private var built: String {
        let onset = build.onset, rime = build.rime ?? "", tone = build.tone ?? .ngang
        // Through the engine, so spelling rules show as they are written: gi + iêng is "giêng".
        if case let .valid(word, _, _)? = try? model.engine.blend(onset: onset, rime: rime, tone: tone) { return word }
        return exercise.targetWord
    }

    private func place(_ piece: SyllableBuild.Piece) {
        guard !build.isSolved else { return }
        model.haptics.tick()
        if case let .tone(tone) = piece {
            if let pitch = model.tone(tone)?.pitchHz { model.audio.toneContour(pitch) }
        } else {
            Task { await model.say(piece.text) }
        }
        ripples += 1
        var next = build
        let outcome = next.place(piece)
        withAnimation(reduceMotion ? nil : .bouncy) {
            build = next
            release()
        }
        if outcome == .solved {
            leaps += 1
            onEvent(.solved(items: [exercise.targetWord]))
            Task {
                // If anything stopped or replaced the voice meanwhile (the child moved on), stay quiet.
                let epoch = model.audio.epoch
                try? await Task.sleep(for: .milliseconds(700))
                guard epoch == model.audio.epoch else { return }
                await model.saySpelled(exercise.targetWord)
            }
        } else if outcome == .mistake {
            onEvent(.mistake)
            Task {
                // The wrong syllable is seen for a moment before its letters go home.
                try? await Task.sleep(for: .milliseconds(500))
                withAnimation(.linear(duration: 0.4)) { shakes += 1 }
                try? await Task.sleep(for: .milliseconds(450))
                guard build == next else { return }
                withAnimation(reduceMotion ? nil : .bouncy) { build.giveBackWrongPieces() }
            }
        }
    }
}

// MARK: - Pieces

private extension SyllableBuild.Leaf {
    var accent: Accent {
        switch self {
        case .onset: .ocean
        case .rime: .coral
        case .tone: .honey
        }
    }

    var name: String {
        switch self {
        case .onset: "âm đầu"
        case .rime: "vần"
        case .tone: "thanh"
        }
    }
}

private extension SyllableBuild.Piece {
    var accent: Accent { leaf.accent }

    var text: String {
        switch self {
        case let .onset(value), let .rime(value): value
        case let .tone(tone): tone.rawValue
        }
    }

    @MainActor func spokenLabel(_ model: AppModel) -> String {
        if case let .tone(tone) = self { return "Thanh \(model.tone(tone)?.shortName ?? tone.rawValue)" }
        return "\(leaf == .onset ? "Âm đầu" : "Vần") \(text)"
    }
}

private struct PieceFace: View {
    let piece: SyllableBuild.Piece
    let size: CGFloat

    var body: some View {
        if case let .tone(tone) = piece {
            ToneLabel(tone: tone)
        } else {
            Text(piece.text).font(.display(size, .heavy)).lineLimit(1).minimumScaleFactor(0.6)
        }
    }
}

// MARK: - The living pond

private struct LotusLeaf<Content: View>: View {
    let sways: Bool
    let phase: Int
    @ViewBuilder let content: Content

    var body: some View {
        Illustration(key: "play-leaf", maxPixel: 480, meltsIntoPaper: false)
            .aspectRatio(contentMode: .fit)
            .overlay { content.offset(y: -4) }
            .phaseAnimator(sways ? [phase, 1 - phase] : [0]) { leaf, step in
                leaf.offset(y: step == 0 ? 3 : -3).rotationEffect(.degrees(step == 0 ? -1.2 : 1.2))
            } animation: { _ in .easeInOut(duration: 2.4) }
    }
}

/// Rings that spread on the water each time `count` goes up.
private struct Ripples: View {
    let count: Int
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ZStack {
            ForEach(0..<2, id: \.self) { ring in
                Ellipse()
                    .stroke(.white, lineWidth: 4)
                    .aspectRatio(3, contentMode: .fit)
                    .keyframeAnimator(initialValue: Ring(), trigger: count) { ellipse, value in
                        ellipse.scaleEffect(value.scale).opacity(value.opacity)
                    } keyframes: { _ in
                        KeyframeTrack(\.scale) {
                            MoveKeyframe(0.3)
                            LinearKeyframe(0.3, duration: Double(ring) * 0.18 + 0.01)
                            CubicKeyframe(1.05, duration: 0.8)
                        }
                        KeyframeTrack(\.opacity) {
                            MoveKeyframe(0)
                            LinearKeyframe(reduceMotion ? 0 : 0.9, duration: Double(ring) * 0.18 + 0.01)
                            CubicKeyframe(0, duration: 0.8)
                        }
                    }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private struct Ring { var scale = 0.3; var opacity = 0.0 }
}

/// A koi that leaps from one side of the leaves to the other each time `leaps` goes up.
private struct LeapingKoi: View {
    let leaps: Int
    let height: CGFloat
    /// With reduced motion the koi does not fly; it simply looks out of the water.
    let resting: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        GeometryReader { proxy in
            let reach = min(proxy.size.width, 520) * 0.44
            Illustration(key: "play-koi", maxPixel: 480, meltsIntoPaper: false)
                .frame(width: height * 0.95, height: height * 0.95)
                .keyframeAnimator(initialValue: Leap(), trigger: leaps) { koi, value in
                    koi.rotationEffect(.degrees(value.angle))
                        .offset(x: value.x * reach, y: -value.lift * height * 1.15)
                        .opacity(resting ? 1 : (reduceMotion ? 0 : value.opacity))
                } keyframes: { _ in
                    KeyframeTrack(\.x) { MoveKeyframe(-1); LinearKeyframe(1, duration: 1.3) }
                    KeyframeTrack(\.lift) {
                        MoveKeyframe(-0.2)
                        CubicKeyframe(1, duration: 0.65)
                        CubicKeyframe(-0.2, duration: 0.65)
                    }
                    KeyframeTrack(\.angle) { MoveKeyframe(-48); LinearKeyframe(48, duration: 1.3) }
                    KeyframeTrack(\.opacity) {
                        MoveKeyframe(0)
                        LinearKeyframe(1, duration: 0.14)
                        LinearKeyframe(1, duration: 1.02)
                        LinearKeyframe(0, duration: 0.14)
                    }
                }
                .position(x: proxy.size.width / 2, y: resting ? 0 : proxy.size.height / 2)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private struct Leap { var x = -1.0; var lift = -0.2; var angle = -48.0; var opacity = 0.0 }
}
