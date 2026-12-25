import Observation
import SwiftUI
import VanVuiCore

/// One child with one poem: the teacher's voice, and how far each of the three ways has come.
/// It lives in the screen, not in the panels, so turning the device never restarts a game.
@Observable
final class PoemSession {
    let poem: Poem
    var way = PoemWay.nghe
    /// The line and tiếng being read; nil when the voice is quiet.
    private(set) var cursor: VoiceSpot?
    private(set) var speaking = false
    /// The whole poem is being read, so the page follows the voice.
    private(set) var reciting = false
    /// Steps when a whole poem has been heard to its end.
    private(set) var recitals = 0
    /// The third bow was tied just now: the kite takes off.
    private(set) var launched = false

    // Gõ nhịp
    private(set) var beatLine: Int?
    private(set) var hits = 0
    private(set) var strikes: [PoemInstrument: Int] = [:]
    /// Steps for the next instrument when another one was struck, so it can call the hand.
    private(set) var calls: [PoemInstrument: Int] = [:]

    // Nhớ thơ
    private(set) var gapIndex: Int?
    private(set) var found = false
    private(set) var missed: String?
    /// The choice that has been listened to and waits for a second touch.
    private(set) var picked: Int?
    private(set) var misses = 0

    @ObservationIgnored private let model: AppModel
    /// Steps every time the voice is asked to say something else or to stop.
    @ObservationIgnored private var run = 0
    @ObservationIgnored private var following: Task<Void, Never>?
    @ObservationIgnored private var nextStep: Task<Void, Never>?

    /// A long poem is drummed only this far: a small arm tires before the rhythm does.
    private static let mostBeatLines = 8

    init(poem: Poem, model: AppModel) {
        self.poem = poem
        self.model = model
    }

    // MARK: Voice

    func stop() {
        run += 1
        following?.cancel()
        nextStep?.cancel()
        model.audio.stop()
        settle()
    }

    /// Leaves a game where the child can go on by hand: nothing may wait for a voice that was cut off.
    private func settle() {
        cursor = nil
        speaking = false
        reciting = false
        if beaten { hits = 0 }
        guard found, let gapIndex else { return }
        found = false
        self.gapIndex = gapIndex + 1
        // The last tiếng was found, so the bow and the kite are earned; only the sounds make way.
        if recallFinished { finish(.nho, aloud: false) }
    }

    /// Reads lines `from`…`to` of a clip while `cursor` follows. Works with the recording and its line
    /// times, with the system voice line by line when there is no recording, and at a silent reading
    /// pace when the sound is off. True when the end was reached.
    @discardableResult
    private func say(_ clip: PoemClip, lines range: ClosedRange<Int>? = nil, reciting whole: Bool = false) async -> Bool {
        run += 1
        let mine = run
        let range = range ?? 0...(clip.lines.count - 1)
        let counts = clip.lines.map { $0.split(separator: " ").count }
        let timings = model.audio.timings(of: clip.key).filter { $0.kind == "line" }
        following?.cancel()
        speaking = true
        reciting = whole
        cursor = VoiceSpot(line: range.lowerBound, word: 0)
        var reachedEnd = true

        if model.progress.settings.soundEnabled, timings.count == clip.lines.count {
            following = Task { [weak self] in
                while !Task.isCancelled {
                    guard let self, self.run == mine else { return }
                    if let second = self.model.audio.currentTime,
                       let spot = VoiceSpot.at(second, timings: timings, wordCounts: counts), range.contains(spot.line), spot != self.cursor {
                        self.cursor = spot
                    }
                    try? await Task.sleep(for: .milliseconds(40))
                }
            }
            reachedEnd = await model.audio.speak(
                clip.key,
                fallback: clip.lines[range].joined(separator: " "),
                from: range.lowerBound == 0 ? 0 : timings[range.lowerBound].start,
                until: range.upperBound == clip.lines.count - 1 ? nil : timings[range.upperBound].end
            )
        } else {
            for line in range where run == mine && reachedEnd {
                following?.cancel()
                following = Task { [weak self] in
                    for word in 0..<max(1, counts[line]) {
                        guard let self, !Task.isCancelled, self.run == mine else { return }
                        self.cursor = VoiceSpot(line: line, word: word)
                        try? await Task.sleep(for: .milliseconds(330))
                    }
                }
                if model.progress.settings.soundEnabled {
                    reachedEnd = await model.audio.speak(nil, fallback: clip.lines[line])
                } else {
                    try? await Task.sleep(for: .milliseconds(330 * counts[line] + 160))
                }
            }
        }
        guard run == mine else { return false }
        following?.cancel()
        cursor = nil
        speaking = false
        reciting = false
        if !reachedEnd { settle() }
        return reachedEnd
    }

    /// Runs a step after a pause, unless the child moves on first.
    private func later(_ delay: Duration, _ step: @escaping () -> Void) {
        nextStep?.cancel()
        nextStep = Task {
            try? await Task.sleep(for: delay)
            guard !Task.isCancelled else { return }
            step()
        }
    }

    // MARK: Moving between the ways

    func choose(_ next: PoemWay) {
        guard next != way else { return }
        stop()
        way = next
        // Waits its turn like any next step, so starting to play at once silences it.
        switch next {
        case .nghe: break
        case .nhip: nextStep = Task { await model.guide(.poemBeat) }
        case .nho: nextStep = Task { await model.guide(.poemRecall) }
        }
    }

    /// The parts for parents, read aloud on request.
    func tell(_ clip: PoemClip) {
        stop()
        model.haptics.tap()
        Task { await model.audio.speak(clip.key, fallback: clip.lines[0]) }
    }

    private func finish(_ finished: PoemWay, aloud: Bool = true) {
        let isNew = !model.progress.ways(of: poem.id).contains(finished)
        model.update { $0.finish(finished, of: poem.id) }
        model.haptics.success()
        guard isNew, model.progress.isFlying(poem.id) else {
            if aloud { model.audio.pop() }
            return
        }
        withAnimation(.easeOut(duration: 0.3)) { launched = true }
        guard aloud else { return }
        model.audio.chime()
        later(.milliseconds(700)) { [self] in Task { await model.audio.praise(.finish) } }
    }

    // MARK: Nghe

    func listen() {
        if speaking { return stop() }
        model.haptics.tap()
        Task {
            guard await say(poem.reading, reciting: true) else { return }
            recitals += 1
            finish(.nghe)
        }
    }

    func hear(line: Int) {
        model.haptics.tap()
        Task { await say(poem.reading, lines: line...line) }
    }

    /// Back from the sky to the page of the poem.
    func land() { launched = false }

    /// 0 to 1 while the whole poem is read: the sun crosses the painting with the voice.
    var journey: Double? {
        guard way == .nghe, let cursor else { return nil }
        return Double(cursor.line) / Double(max(1, poem.lines.count - 1))
    }

    // MARK: Gõ nhịp

    var beatLines: [PoemLine] { Array(poem.lines.prefix(Self.mostBeatLines)) }
    var drummed: PoemLine? { beatLine.flatMap { beatLines.indices.contains($0) ? beatLines[$0] : nil } }
    var beatFinished: Bool { beatLine.map { $0 >= beatLines.count } ?? false }
    private var beaten: Bool { drummed.map { hits >= $0.beats.count } ?? false }

    /// The instruments this poem needs, the drum first.
    var kit: [PoemInstrument] { PoemInstrument.allCases.filter { kind in beatLines.contains { $0.strokes.contains(kind) } } }
    /// The instrument of the next beat.
    var wanted: PoemInstrument? { beaten ? nil : drummed?.strokes[hits] }

    func startBeat() { openBeat(0) }

    private func openBeat(_ line: Int) {
        nextStep?.cancel()
        withAnimation(.snappy18) {
            beatLine = line
            hits = 0
        }
        guard line < beatLines.count else { return finish(.nhip) }
        Task {
            if await say(poem.reading, lines: line...line) { advanceBeat() }
        }
    }

    /// There is no wrong moment to hit, and a child may drum along while the teacher still reads.
    /// Another instrument than the next one still sounds; only the right one moves the line on.
    func strike(_ instrument: PoemInstrument) {
        strikes[instrument, default: 0] += 1
        model.haptics.tap()
        model.audio.strike(instrument, strong: hits == 0 || beaten)
        guard let wanted else { return }
        guard instrument == wanted else {
            calls[wanted, default: 0] += 1
            return
        }
        withAnimation(.snappy18) { hits += 1 }
        advanceBeat()
    }

    /// The next line waits for both the voice and the last beat.
    private func advanceBeat() {
        guard way == .nhip, beaten, !speaking, let beatLine else { return }
        later(.milliseconds(650)) { [self] in openBeat(beatLine + 1) }
    }

    // MARK: Nhớ thơ

    var gap: PoemGap? { gapIndex.flatMap { poem.gaps.indices.contains($0) ? poem.gaps[$0] : nil } }
    var recallFinished: Bool { gapIndex.map { $0 >= poem.gaps.count } ?? false }
    /// The choice the teacher is naming: parts 1, 2, 3… of a question are the choices in order.
    var naming: Int? {
        guard way == .nho, gap != nil, !found, let cursor, cursor.line > 0 else { return nil }
        return cursor.line - 1
    }

    func startRecall() { ask(0) }

    func repeatQuestion() {
        guard let gapIndex, gap != nil, !found else { return }
        nextStep?.cancel()
        Task { await say(poem.question(gapIndex)) }
    }

    /// The first touch of a choice says it and lifts it; touching the lifted one is the answer. A child who
    /// cannot read may listen to all of them before choosing.
    func touch(choice index: Int) {
        guard let gapIndex, let gap, !found, gap.options.indices.contains(index) else { return }
        guard picked != index else { return answer(gap.options[index]) }
        nextStep?.cancel()
        withAnimation(.snappy18) { picked = index }
        model.haptics.tap()
        Task { await say(poem.question(gapIndex), lines: (index + 1)...(index + 1)) }
    }

    private func ask(_ index: Int) {
        withAnimation(.snappy18) {
            gapIndex = index
            found = false
            missed = nil
            picked = nil
        }
        guard index < poem.gaps.count else { return finish(.nho) }
        Task { await say(poem.question(index)) }
    }

    private func answer(_ option: String) {
        guard let gap, let gapIndex, !found else { return }
        nextStep?.cancel()
        guard option == gap.answer else {
            missed = option
            picked = nil
            withAnimation(.linear(duration: 0.4)) { misses += 1 }
            model.audio.boing()
            model.haptics.retry()
            return later(.milliseconds(420)) { [self] in repeatQuestion() }
        }
        stop()
        withAnimation(.bouncy) {
            found = true
            missed = nil
        }
        model.audio.pop()
        model.haptics.success()
        later(.milliseconds(380)) { [self] in
            Task {
                // Hearing the rhyme land is the reward, and the lesson.
                if await say(poem.reading, lines: min(gap.echo.line, gap.line)...gap.line) { ask(gapIndex + 1) }
            }
        }
    }
}
