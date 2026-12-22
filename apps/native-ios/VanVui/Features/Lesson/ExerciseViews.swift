import SwiftUI
import VanVuiCore

/// Picks the view for one exercise.
struct ExerciseView: View {
    let exercise: Exercise
    let accent: Accent
    let onEvent: (ExerciseEvent) -> Void

    var body: some View {
        switch exercise {
        case let .sgkAnchor(value): AnchorExerciseView(exercise: value, onEvent: onEvent)
        case let .listenPick(value): ListenPickExerciseView(exercise: value, onEvent: onEvent)
        case let .blendBuild(value): BlendBuildExerciseView(exercise: value, onEvent: onEvent)
        case let .toneMatch(value): ToneMatchExerciseView(exercise: value, onEvent: onEvent)
        case let .traceLetter(value): TraceExerciseView(exercise: value, onEvent: onEvent)
        case let .wordStory(value): WordStoryExerciseView(exercise: value, onEvent: onEvent)
        case let .matrixReview(value): MatrixExerciseView(exercise: value, accent: accent, onEvent: onEvent)
        case let .poemReading(value): PoemExerciseView(exercise: value, accent: accent, onEvent: onEvent)
        }
    }
}

/// The instruction at the top of an exercise.
extension EnvironmentValues {
    /// Height the lesson screen leaves for an exercise, so one that must not scroll can fit itself in.
    @Entry var exerciseAreaHeight: CGFloat = 600
    @Entry var exerciseRoom = ExerciseRoom()
}

/// The room an exercise can lay itself out in, by size and shape, never by device name.
struct ExerciseRoom {
    /// Large in both directions: bigger tiles, and the chick keeps the child company.
    var tablet = false
    /// Wider than high: what is asked sits on the left, what the child touches on the right.
    var sideways = false
    /// The one large speaker each exercise has in its middle.
    var speaker: CGFloat { sideways && !tablet ? 76 : tablet ? 112 : 104 }
}

/// The title of an exercise, centred. The instruction is spoken when the page opens and again when
/// the title is touched, so nothing else has to be written.
struct ExercisePrompt: View {
    let text: String
    /// The author of a poem; instructions are never put here.
    var credit: String?
    let guide: GuideLine

    @Environment(AppModel.self) private var model

    var body: some View {
        Button {
            model.haptics.tap()
            Task { await model.audio.speak(guide.clipKey) }
        } label: {
            VStack(spacing: 2) {
                Text(text)
                    .font(.display(26, .heavy, relativeTo: .title2))
                    .foregroundStyle(Palette.foreground)
                if let credit {
                    Text(credit)
                        .font(.reading(15, relativeTo: .callout))
                        .foregroundStyle(Palette.mutedForeground)
                }
            }
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, minHeight: Metrics.touch)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityHint("Chạm để nghe hướng dẫn")
        .accessibilityAddTraits(.isHeader)
    }
}

// MARK: - 1. SGK anchor: phrase → syllable → sound

private struct AnchorExerciseView: View {
    let exercise: SgkAnchorExercise
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.exerciseRoom) private var room
    @State private var heard: Set<Int> = []

    var body: some View {
        VStack(spacing: 14) {
            ExercisePrompt(text: exercise.title, guide: .anchor)
                .guided(by: .anchor)
            SpeakerButton(size: 72, accent: .ocean, label: "Nghe hướng dẫn") {
                Task { await model.audio.speak(GuideLine.anchor.clipKey) }
            }
            ForEach(Array(exercise.ladders.enumerated()), id: \.offset) { index, ladder in
                LadderCard(ladder: ladder, done: heard.contains(index)) {
                    let isNew = heard.insert(index).inserted
                    if isNew, heard.count == exercise.ladders.count {
                        onEvent(.solved(items: exercise.ladders.map(\.focusUnit)))
                    }
                }
            }
            if !exercise.applicationWords.isEmpty {
                FlowLayout(spacing: 10) {
                    ForEach(exercise.applicationWords, id: \.self) { word in
                        Button {
                            model.haptics.tap()
                            Task { await model.saySpelled(word) }
                        } label: {
                            Text(word).font(.display(24, .bold))
                        }
                        .buttonStyle(TileButtonStyle(accent: .bamboo, minSize: Metrics.touch))
                        .accessibilityLabel("Nghe đánh vần \(word)")
                    }
                }
            }
        }
    }
}

private struct LadderCard: View {
    let ladder: AnchorLadder
    let done: Bool
    let onFocusHeard: () -> Void

    @Environment(AppModel.self) private var model
    @State private var active: Int?

    var body: some View {
        let accent = Accent(role: ladder.role)
        HStack(spacing: 16) {
            Illustration(key: ladder.illustrationKey, maxPixel: 500)
                .frame(width: 104, height: 104)
            VStack(alignment: .leading, spacing: 8) {
                rung(0, ladder.phrase, size: 20, accent: .bamboo, label: "Nghe câu \(ladder.phrase)") {
                    await model.sayPhrase(ladder.phrase)
                }
                rung(1, ladder.syllable, size: 24, accent: .plum, label: "Nghe tiếng \(ladder.syllable)") {
                    await model.saySpelled(ladder.syllable)
                }
                rung(2, ladder.focusUnit, size: 30, accent: accent, label: "Nghe âm \(ladder.focusUnit)") {
                    await model.say(ladder.focusUnit)
                    onFocusHeard()
                }
            }
            Spacer(minLength: 0)
            Image(systemName: done ? "checkmark.circle.fill" : "circle.dashed")
                .font(.system(size: 26, weight: .bold))
                .foregroundStyle(done ? Palette.bamboo : Palette.border)
                .accessibilityLabel(done ? "Đã nghe" : "Chưa nghe âm")
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .craftCard(padding: 16)
    }

    private func rung(_ index: Int, _ text: String, size: CGFloat, accent: Accent, label: String, speak: @escaping () async -> Void) -> some View {
        Button {
            model.haptics.tap()
            active = index
            Task {
                await speak()
                if active == index { active = nil }
            }
        } label: {
            HStack(spacing: 8) {
                Image(systemName: "speaker.wave.2.fill").font(.system(size: 13, weight: .bold)).opacity(0.7)
                Text(text).font(.display(size, .heavy))
            }
            .padding(.leading, CGFloat(index) * 14)
        }
        .buttonStyle(TileButtonStyle(accent: accent, selected: active == index, minSize: Metrics.touch))
        .accessibilityLabel(label)
    }
}

// MARK: - 2. Listen and pick

private struct ListenPickExerciseView: View {
    let exercise: ListenPickExercise
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @State private var wrong: Set<String> = []
    @State private var solved = false
    @State private var shakes = 0
    @Environment(\.exerciseRoom) private var room
    @Environment(\.exerciseAreaHeight) private var areaHeight

    /// Room for the chick to keep the child company.
    private var roomy: Bool { !room.sideways && areaHeight >= 620 || room.tablet }

    var body: some View {
        VStack(spacing: 28) {
            if roomy { Mascot(pose: solved ? .cheer : .listen, size: 116).accessibilityHidden(true) }
            // The engine's own prompt names the answer; shown here it would turn listening into
            // matching shapes, so the child is only told what to do.
            ExercisePrompt(text: "Bé nghe rồi chạm vào ô đúng nhé!", guide: .listen)
            SpeakerButton(size: max(112, room.speaker), accent: .ocean, label: "Nghe lại", action: play)
            HStack(spacing: 14) {
                ForEach(exercise.options, id: \.value) { option in
                    let isAnswer = option.value == exercise.targetValue
                    Button {
                        pick(option)
                    } label: {
                        Text(option.label)
                            .font(.display((option.label.count > 2 ? 34 : 48) * (room.tablet ? 1.3 : 1), .heavy))
                            .frame(maxWidth: .infinity)
                            .frame(height: room.tablet ? 124 : 96)
                    }
                    .buttonStyle(TileButtonStyle(accent: solved && isAnswer ? .bamboo : Accent(role: option.role), selected: solved && isAnswer))
                    .opacity(wrong.contains(option.value) ? 0.35 : 1)
                    .disabled(solved || wrong.contains(option.value))
                    .accessibilityLabel("Chữ \(option.label)")
                }
            }
            .modifier(MistakeShake(count: shakes))
        }
        .guided(by: .listen, then: play)
    }

    private func play() {
        Task { await model.audio.speak(exercise.targetAudioKey, fallback: exercise.spokenPrompt) }
    }

    private func pick(_ option: ListenPickExercise.Option) {
        if option.value == exercise.targetValue {
            solved = true
            onEvent(.solved(items: [exercise.targetValue]))
        } else {
            wrong.insert(option.value)
            withAnimation(.linear(duration: 0.4)) { shakes += 1 }
            onEvent(.mistake)
        }
    }
}

/// A tone shown on the letter "a" with its name underneath.
struct ToneLabel: View {
    let tone: ToneId
    @Environment(AppModel.self) private var model
    @Environment(\.exerciseRoom) private var room

    var body: some View {
        VStack(spacing: 0) {
            Text((try? model.engine.applyTone(tone, to: "a")) ?? "a")
                .font(.display(room.tablet ? 46 : 32, .heavy))
            Text(model.tone(tone)?.shortName ?? tone.rawValue)
                .font(.reading(room.tablet ? 17 : 13, bold: true, relativeTo: .caption))
        }
        .accessibilityElement()
        .accessibilityLabel("Thanh \(model.tone(tone)?.shortName ?? tone.rawValue)")
    }
}

// MARK: - 4. Match the tone

private struct ToneMatchExerciseView: View {
    let exercise: ToneMatchExercise
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @State private var wrong: Set<ToneId> = []
    @State private var solved = false
    @State private var shakes = 0
    @State private var flown: ToneId?
    @Environment(\.exerciseRoom) private var room
    @Environment(\.exerciseAreaHeight) private var areaHeight

    var body: some View {
        VStack(spacing: 18) {
            if areaHeight >= 600 {
                ToneKite(tone: flown).frame(maxWidth: 460).frame(height: 130)
            }
            ExercisePrompt(text: "Nghe và chọn dấu thanh", guide: .tone)
            let word = Text(solved ? exercise.targetWord : exercise.baseWord)
                .font(.display(room.tablet ? 80 : 72, .heavy, relativeTo: .largeTitle))
                .foregroundStyle(solved ? Palette.bambooInk : Palette.foreground)
                .contentTransition(.numericText())
            let speaker = SpeakerButton(size: room.speaker, accent: .honey, label: "Nghe lại", action: play)
            // Side by side only where there is no height to stack them.
            if room.sideways && !room.tablet {
                HStack(spacing: 22) { word; speaker }
            } else {
                word
                speaker
            }
            HStack(spacing: 12) {
                ForEach(exercise.toneChoices, id: \.self) { choice in
                    let isAnswer = choice == exercise.targetTone
                    Button {
                        pick(choice)
                    } label: {
                        VStack(spacing: 4) {
                            ToneCurve(path: model.tone(choice)?.contourPath ?? "")
                                .stroke(style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                                .frame(width: 54, height: 26)
                            ToneLabel(tone: choice)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, room.tablet ? 14 : 8)
                    }
                    .buttonStyle(TileButtonStyle(accent: solved && isAnswer ? .bamboo : .honey, selected: solved && isAnswer))
                    .opacity(wrong.contains(choice) ? 0.35 : 1)
                    .disabled(solved || wrong.contains(choice))
                }
            }
            .modifier(MistakeShake(count: shakes))
        }
        .guided(by: .tone, then: play)
    }

    /// Says the word only. Spelling it out would name the tone and give the answer away.
    private func play() {
        Task { await model.say(exercise.targetWord) }
    }

    private func pick(_ choice: ToneId) {
        flown = choice
        if let pitch = model.tone(choice)?.pitchHz { model.audio.toneContour(pitch) }
        if choice == exercise.targetTone {
            withAnimation(.bouncy) { solved = true }
            onEvent(.solved(items: [choice.rawValue]))
            // Once answered, the spelled form ties the tone's name to what was heard.
            Task {
                // If anything stopped or replaced the voice meanwhile (the child moved on), stay quiet.
                let epoch = model.audio.epoch
                try? await Task.sleep(for: .milliseconds(700))
                guard epoch == model.audio.epoch else { return }
                await model.saySpelled(exercise.targetWord)
            }
        } else {
            wrong.insert(choice)
            withAnimation(.linear(duration: 0.4)) { shakes += 1 }
            onEvent(.mistake)
        }
    }
}

// MARK: - 6. A word and its little story

private struct WordStoryExerciseView: View {
    let exercise: WordStoryExercise
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @State private var lit = 0
    @State private var playing = false
    @Environment(\.exerciseRoom) private var room
    @Environment(\.exerciseAreaHeight) private var areaHeight

    var body: some View {
        // Held sideways, the picture and the word sit on the left, the speaker and the sentence on the right.
        let layout = room.sideways && !room.tablet ? AnyLayout(HStackLayout(spacing: 24)) : AnyLayout(VStackLayout(spacing: 18))
        layout {
            VStack(spacing: room.sideways && !room.tablet ? 8 : 18) {
                ExercisePrompt(text: "Từ mới của con", guide: .word)
                Illustration(key: exercise.wordItem.illustrationKey, maxPixel: 800)
                    // The praise bar takes height from the page; the picture gives it up so the
                    // sentence below stays whole.
                    .frame(maxWidth: 260, maxHeight: min(220, max(110, areaHeight - (room.sideways && !room.tablet ? 190 : 510))))
                ColouredWord(spelling: exercise.spelling, size: 72)
            }
            VStack(spacing: 18) {
                SpellingSteps(spelling: exercise.spelling, litCount: lit)
                SpeakerButton(size: room.speaker, accent: .ocean, label: "Nghe đánh vần", action: play)
                    .disabled(playing)
                // The sentence is there to be heard: touching it reads it, and what the word means.
                Button {
                    model.haptics.tap()
                    Task { await model.audio.speak(nil, fallback: "\(exercise.wordItem.sentence). \(exercise.wordItem.meaning)") }
                } label: {
                    Text(exercise.wordItem.sentence)
                        .font(.reading(22, bold: true, relativeTo: .body))
                        .foregroundStyle(Palette.foreground)
                        .multilineTextAlignment(.center)
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .craftCard(padding: 14)
                }
                .buttonStyle(PressScaleStyle())
                .accessibilityHint("Chạm để nghe câu và nghĩa của từ")
            }
        }
        .guided(by: .word, then: play)
    }

    /// Lights the spelling steps one by one, in time with the recording.
    private func play() {
        guard !playing else { return }
        playing = true
        lit = 0
        let steps = exercise.spelling.steps.count
        let total = model.spellingDuration(exercise.spelling) ?? Double(steps) * 0.55
        Task {
            async let spoken: Void = model.saySpelled(exercise.spelling.raw)
            for step in 1...max(steps, 1) {
                withAnimation(.bouncy) { lit = step }
                try? await Task.sleep(for: .seconds(total / Double(max(steps, 1))))
            }
            await spoken
            playing = false
            onEvent(.solved(items: [exercise.wordItem.word]))
        }
    }
}

// MARK: - 7. Review matrix

private struct MatrixExerciseView: View {
    let exercise: MatrixReviewExercise
    let accent: Accent
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.exerciseRoom) private var room
    @State private var explored: Set<String> = []
    @State private var active: String?

    var body: some View {
        let matrix = exercise.matrix
        let goal = max(1, exercise.minExplorations)
        VStack(spacing: 16) {
            ExercisePrompt(text: matrix.title, guide: .matrix)
                .guided(by: .matrix)
            SpeakerButton(size: room.speaker * 0.85, accent: accent, label: "Nghe hướng dẫn") {
                Task { await model.audio.speak(GuideLine.matrix.clipKey) }
            }
            ProgressTrack(value: Double(explored.count) / Double(goal), accent: .bamboo)
                .frame(maxWidth: 220)
                .accessibilityLabel("Đã nghe \(min(explored.count, goal)) trên \(goal) ô")
            ScrollView(.horizontal) {
                Grid(horizontalSpacing: 8, verticalSpacing: 8) {
                    GridRow {
                        Color.clear.frame(width: 1, height: 1)
                        ForEach(matrix.columns, id: \.key) { column in
                            Text(column.label)
                                .font(.display(20, .heavy))
                                .foregroundStyle(Palette.coralInk)
                                .frame(minWidth: 64)
                        }
                    }
                    ForEach(matrix.rows, id: \.key) { row in
                        GridRow {
                            Text(row.label)
                                .font(.display(20, .heavy))
                                .foregroundStyle(Palette.oceanInk)
                                .paperSlip()
                                .frame(minWidth: 44)
                            ForEach(Array(row.cells.enumerated()), id: \.offset) { index, cell in
                                if let cell, let text = cell.word ?? cell.rime {
                                    let id = "\(row.key)-\(index)"
                                    Button {
                                        tap(cell, text: text, id: id, goal: goal)
                                    } label: {
                                        Text(cell.label.isEmpty ? text : cell.label).font(.display(22, .bold))
                                    }
                                    .buttonStyle(TileButtonStyle(accent: explored.contains(id) ? .bamboo : accent, selected: active == id, minSize: 64))
                                    .accessibilityLabel("Nghe \(text)")
                                } else {
                                    RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous)
                                        .fill(Palette.muted.opacity(0.4))
                                        .frame(width: 64, height: 64)
                                        .accessibilityHidden(true)
                                }
                            }
                        }
                    }
                }
                .padding(.horizontal, 4)
                .padding(.bottom, 8)
            }
            .scrollIndicators(.hidden)
            .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
            // A table wider than the screen fades out at the edge, which says "there is more this way".
            .mask(LinearGradient(stops: [.init(color: .black, location: 0), .init(color: .black, location: 0.9), .init(color: .black.opacity(0.15), location: 1)], startPoint: .leading, endPoint: .trailing))
        }
    }

    private func tap(_ cell: SynthesisMatrixCell, text: String, id: String, goal: Int) {
        model.haptics.tap()
        active = id
        explored.insert(id)
        Task {
            if let key = cell.audioKey, model.audio.hasClip(key) {
                await model.audio.speak(key, fallback: text)
            } else if cell.word != nil {
                await model.saySpelled(text)
            } else {
                await model.say(text)
            }
            if active == id { active = nil }
        }
        if explored.count == goal { onEvent(.solved(items: [])) }
    }
}

// MARK: - 8. Read a poem

private struct PoemExerciseView: View {
    let exercise: PoemReadingExercise
    let accent: Accent
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.exerciseRoom) private var room

    var body: some View {
        let passage = exercise.passage
        VStack(spacing: 18) {
            ExercisePrompt(text: passage.title, credit: passage.author.map { "Thơ: \($0)" }, guide: .poem)
                .guided(by: .poem)
            if passage.illustrationKey != nil {
                Illustration(key: passage.illustrationKey, maxPixel: 800).frame(maxHeight: 180)
            }
            VStack(alignment: .leading, spacing: 10) {
                ForEach(Array(passage.lines.enumerated()), id: \.offset) { _, line in
                    RimeLine(line: line, targetRimes: passage.targetRimes, accent: accent)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .craftCard()
            SpeakerButton(size: room.speaker, accent: accent, label: "Nghe cô đọc") {
                Task {
                    await model.audio.speak(passage.audioKey, fallback: passage.lines.joined(separator: ". "))
                }
                onEvent(.solved(items: []))
            }
        }
    }
}

/// A line of text with the words that carry a target rime tinted, each word tappable to hear.
struct RimeLine: View {
    let line: String
    let targetRimes: [String]
    var accent: Accent = .coral
    var size: CGFloat = 22

    @Environment(AppModel.self) private var model

    var body: some View {
        let tokens = (try? model.engine.tokenize(line: line, targetRimes: targetRimes)) ?? []
        if tokens.isEmpty {
            Text(line).font(.reading(size)).foregroundStyle(Palette.foreground).fixedSize(horizontal: false, vertical: true)
        } else {
            tokens.reduce(Text("")) { text, token in
                let piece = Text(token.text)
                    .foregroundStyle(token.matchedRime != nil ? accent.ink : Palette.foreground)
                    .fontWeight(token.matchedRime != nil ? .bold : .regular)
                return text + piece
            }
            .font(.reading(size))
            .lineSpacing(6)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityLabel(line)
        }
    }
}
