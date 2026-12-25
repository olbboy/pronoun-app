import AVFoundation
import Observation
import VanVuiCore

/// Plays the recorded Vietnamese clips and the small synthesized interface sounds.
@Observable
final class AudioService {
    private(set) var isSpeaking = false
    var settings = ParentSettings()

    @ObservationIgnored private let clips: ClipCatalog?
    @ObservationIgnored private let lines: SpokenLineIndex?
    @ObservationIgnored private var player: AVAudioPlayer?
    @ObservationIgnored private var generation = 0
    @ObservationIgnored private let speech = AVSpeechSynthesizer()
    @ObservationIgnored private let synth = ToneSynth()

    init(clips: ClipCatalog?, lines: SpokenLineIndex?) {
        self.clips = clips
        self.lines = lines
        // The app teaches by sound, so it plays even with the ring switch off; parents can mute it in Góc Ba Mẹ.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    func hasClip(_ key: String) -> Bool {
        clips?.relativePath(for: key, region: .north) != nil
    }

    func duration(of key: String) -> Double? {
        clips?.duration(of: key, region: settings.teacherRegion)
    }

    /// Length of the recording that says `text`, if there is one.
    func duration(ofLine text: String) -> Double? {
        guard let path = recording(nil, text: text) else { return nil }
        return (try? AVAudioPlayer(contentsOf: Bundle.main.bundleURL.appending(path: path)))?.duration
    }

    func timings(of key: String) -> [ClipTiming] {
        clips?.timings(of: key, region: settings.teacherRegion) ?? []
    }

    /// Position of the clip that is playing, in seconds of the recording; nil when silent.
    var currentTime: Double? { player?.isPlaying == true ? player?.currentTime : nil }

    /// Speaks one clip and returns when it has finished, or at once if something newer started.
    /// `fallback` is the text to say when `key` names no clip: its own recording if there is one,
    /// the system voice otherwise. `start` skips into the clip, `end` stops before the rest of it.
    @discardableResult
    func speak(_ key: String?, fallback: String? = nil, from start: Double = 0, until end: Double? = nil) async -> Bool {
        generation += 1
        let token = generation
        stopCurrent()
        guard settings.soundEnabled else { return false }

        if let path = recording(key, text: fallback),
           let player = try? AVAudioPlayer(contentsOf: Bundle.main.bundleURL.appending(path: path)) {
            player.enableRate = true
            player.rate = Float(settings.audioSpeed)
            // The recordings carry a little silence at both ends; skipping it keeps sequences tight.
            let lead = max(start, player.duration > 0.6 ? 0.07 : 0)
            let tail = player.duration > 0.6 ? 0.12 : 0
            player.currentTime = lead
            self.player = player
            isSpeaking = true
            player.play()
            let last = min(player.duration - tail, end ?? .infinity)
            try? await Task.sleep(for: .seconds(max(0, last - lead) / settings.audioSpeed))
            guard token == generation else { return false }
            if end != nil { player.stop() }
            isSpeaking = false
            return true
        }
        guard let fallback, !fallback.isEmpty else { return false }
        let utterance = AVSpeechUtterance(string: fallback)
        utterance.voice = AVSpeechSynthesisVoice(language: "vi-VN")
        utterance.rate = AVSpeechUtteranceDefaultSpeechRate * 0.82
        isSpeaking = true
        speech.speak(utterance)
        try? await Task.sleep(for: .seconds(0.35 + Double(fallback.count) * 0.085))
        guard token == generation else { return false }
        isSpeaking = false
        return true
    }

    /// Path in the app bundle of the recording to play.
    private func recording(_ key: String?, text: String?) -> String? {
        if let key {
            let region = ClipCatalog.role(of: key) == .buddy ? settings.praiseRegion : settings.teacherRegion
            if let path = clips?.relativePath(for: key, region: region) { return "audio/\(path)" }
        }
        return text.flatMap { lines?.relativePath(for: $0, region: settings.teacherRegion) }.map { "Lines/\($0)" }
    }

    func praise(_ kind: PraiseKind) async {
        await speak(kind.clipKeys.randomElement())
    }

    /// Changes whenever a voice starts or is stopped; lets a delayed line check nothing took over.
    var epoch: Int { generation }

    func stop() {
        generation += 1
        stopCurrent()
    }

    private func stopCurrent() {
        player?.stop()
        player = nil
        if speech.isSpeaking { speech.stopSpeaking(at: .immediate) }
        isSpeaking = false
    }

    // MARK: Interface sounds

    func tap() { play(.woodTap) }
    func pop() { play(.pop) }
    func boing() { play(.boing) }
    func chime() { play(.chime) }
    func strike(_ instrument: PoemInstrument, strong: Bool) {
        switch instrument {
        case .drum: play(.drum(strong: strong))
        case .woodBlock: play(.woodBlock)
        case .gong: play(.gong)
        }
    }

    /// Sings the pitch contour of a tone, the way the web Tone Playground does.
    func toneContour(_ pitchHz: [Double]) { play(.contour(pitchHz)) }

    private func play(_ sound: ToneSynth.Sound) {
        guard settings.soundEnabled else { return }
        synth.play(sound)
    }
}

/// Renders short sounds into PCM buffers: no audio files, no latency to load.
final class ToneSynth {
    enum Sound {
        case woodTap, pop, boing, chime
        case drum(strong: Bool), woodBlock, gong
        case contour([Double])
    }

    private let engine = AVAudioEngine()
    /// A few voices in rotation: a new sound starts at once instead of queueing behind the last,
    /// and a short pop does not cut off a chime that is still ringing.
    private let nodes = [AVAudioPlayerNode(), AVAudioPlayerNode(), AVAudioPlayerNode()]
    private var nextNode = 0
    private let format = AVAudioFormat(standardFormatWithSampleRate: 44_100, channels: 1)
    private var isReady = false

    func play(_ sound: Sound) {
        guard let format, let buffer = render(sound, format: format) else { return }
        if !isReady {
            for node in nodes {
                engine.attach(node)
                engine.connect(node, to: engine.mainMixerNode, format: format)
            }
            isReady = true
        }
        if !engine.isRunning {
            do { try engine.start() } catch { return }
        }
        let node = nodes[nextNode]
        nextNode = (nextNode + 1) % nodes.count
        node.scheduleBuffer(buffer, at: nil, options: .interrupts)
        // Always: after an interruption the engine restarts but a node can still claim to be playing.
        node.play()
    }

    private func render(_ sound: Sound, format: AVAudioFormat) -> AVAudioPCMBuffer? {
        let rate = format.sampleRate
        let duration: Double
        let pitch: (Double) -> Double
        let envelope: (Double, Double) -> Double
        var harmonics: [(multiple: Double, gain: Double)] = [(1, 1)]
        var volume = 0.28

        switch sound {
        case .woodTap:
            duration = 0.09
            pitch = { _ in 520 }
            envelope = { t, _ in exp(-t * 60) }
            harmonics = [(1, 1), (2.7, 0.4)]
        case .pop:
            duration = 0.16
            pitch = { t in 620 + 900 * t / 0.16 }
            envelope = { t, _ in exp(-t * 22) }
        case .boing:
            duration = 0.28
            pitch = { t in 300 - 120 * t / 0.28 + 30 * sin(t * 60) }
            envelope = { t, _ in exp(-t * 9) }
            volume = 0.22
        case .chime:
            duration = 0.9
            pitch = { t in t < 0.14 ? 784 : t < 0.28 ? 988 : 1175 }
            envelope = { t, _ in
                let local = t < 0.14 ? t : t < 0.28 ? t - 0.14 : t - 0.28
                return min(1, local * 200) * exp(-local * 5)
            }
            harmonics = [(1, 1), (2, 0.3), (3, 0.12)]
            volume = 0.24
        case let .drum(strong):
            // The skin drops in pitch as it settles; the first beat of a line is the deep one.
            duration = 0.36
            pitch = { t in (strong ? 84 : 112) + (strong ? 90 : 104) * exp(-t * 26) }
            envelope = { t, _ in min(1, t * 400) * exp(-t * 11) }
            harmonics = [(1, 1), (1.59, 0.35), (2.7, 0.12)]
            volume = strong ? 0.5 : 0.36
        case .woodBlock:
            duration = 0.14
            pitch = { t in 640 + 120 * exp(-t * 60) }
            envelope = { t, _ in min(1, t * 600) * exp(-t * 34) }
            harmonics = [(1, 1), (2.6, 0.28)]
            volume = 0.4
        case .gong:
            // Uneven overtones are what makes metal sound like metal.
            duration = 1.4
            pitch = { _ in 520 }
            envelope = { t, total in min(1, t * 300) * exp(-t * 3.4) * min(1, (total - t) * 12) }
            harmonics = [(1, 1), (1.51, 0.6), (2.44, 0.42), (3.84, 0.2)]
            volume = 0.16
        case let .contour(points):
            guard points.count >= 2 else { return nil }
            duration = 0.62
            pitch = { t in
                let position = min(0.9999, t / 0.62) * Double(points.count - 1)
                let index = Int(position)
                return points[index] + (points[index + 1] - points[index]) * (position - Double(index))
            }
            envelope = { t, total in min(1, t * 30) * min(1, (total - t) * 12) }
            harmonics = [(1, 1), (2, 0.35), (3, 0.15)]
            volume = 0.2
        }

        let frames = AVAudioFrameCount(duration * rate)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames), let samples = buffer.floatChannelData?[0] else { return nil }
        buffer.frameLength = frames
        var phase = 0.0
        for frame in 0..<Int(frames) {
            let t = Double(frame) / rate
            phase += 2 * .pi * pitch(t) / rate
            var value = 0.0
            for harmonic in harmonics { value += sin(phase * harmonic.multiple) * harmonic.gain }
            samples[frame] = Float(value * envelope(t, duration) * volume)
        }
        return buffer
    }
}
