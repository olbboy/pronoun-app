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
    /// The third bow was tied just now: the kite takes off.
    private(set) var launched = false

    // Gõ nhịp
    private(set) var beatLine: Int?
    private(set) var hits = 0
    private(set) var strikes = 0

    // Nhớ thơ
    private(set) var gapIndex: Int?
    private(set) var found = false
    private(set) var missed: String?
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
    private func say(_ clip: PoemClip, lines range: ClosedRange<Int>? = nil) async -> Bool {
        run += 1
        let mine = run
        let range = range ?? 0...(clip.lines.count - 1)
        let counts = clip.lines.map { $0.split(separator: " ").count }
        let timings = model.audio.timings(of: clip.key).filter { $0.kind == "line" }
        following?.cancel()
        speaking = true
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
        launched = false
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
        withAnimation(.bouncy) { launched = true }
        guard aloud else { return }
        model.audio.chime()
        later(.milliseconds(700)) { [self] in Task { await model.audio.praise(.finish) } }
    }

    // MARK: Nghe

    func listen() {
        if speaking { return stop() }
        model.haptics.tap()
        launched = false
        Task { if await say(poem.reading) { finish(.nghe) } }
    }

    func hear(line: Int) {
        model.haptics.tap()
        Task { await say(poem.reading, lines: line...line) }
    }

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

    func startBeat() { openBeat(0) }

    private func openBeat(_ line: Int) {
        nextStep?.cancel()
        withAnimation(.snappy18) {
            beatLine = line
            hits = 0
        }
        guard line < beatLines.count else { return finish(.nhip) }
        launched = false
        Task {
            if await say(poem.reading, lines: line...line) { advanceBeat() }
        }
    }

    /// There is no wrong moment to hit, and a child may drum along while the teacher still reads.
    func hitDrum() {
        strikes += 1
        model.haptics.tap()
        model.audio.drum(strong: hits == 0 || beaten)
        guard drummed != nil, !beaten else { return }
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

    private func ask(_ index: Int) {
        withAnimation(.snappy18) {
            gapIndex = index
            found = false
            missed = nil
        }
        guard index < poem.gaps.count else { return finish(.nho) }
        launched = false
        Task { await say(poem.question(index)) }
    }

    func answer(_ option: String) {
        guard let gap, let gapIndex, !found else { return }
        nextStep?.cancel()
        guard option == gap.answer else {
            missed = option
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
