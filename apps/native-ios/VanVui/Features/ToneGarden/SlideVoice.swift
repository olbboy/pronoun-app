import AVFoundation
import os

/// A voice that lasts as long as the finger does. `AudioService.toneContour` plays a fixed curve,
/// so following a finger needs its own small oscillator.
nonisolated final class SlideVoice: @unchecked Sendable {
    private struct State {
        var pitch = 300.0
        var loudness = 0.0
        var currentPitch = 300.0
        var currentLoudness = 0.0
        var phase = 0.0
    }

    private let state = OSAllocatedUnfairLock(initialState: State())
    private let engine = AVAudioEngine()
    private var isWired = false

    /// Starts or bends the note.
    func sing(_ pitch: Double) {
        state.withLock {
            if $0.loudness == 0 { $0.currentPitch = pitch }
            $0.pitch = pitch
            $0.loudness = 0.18
        }
        wire()
        if !engine.isRunning { try? engine.start() }
    }

    /// Fades out; the engine keeps running silently until `shutDown`.
    func hush() {
        state.withLock { $0.loudness = 0 }
    }

    func shutDown() {
        hush()
        engine.stop()
    }

    private func wire() {
        guard !isWired, let format = AVAudioFormat(standardFormatWithSampleRate: 44_100, channels: 1) else { return }
        let state = state
        let node = AVAudioSourceNode(format: format) { _, _, frameCount, list in
            let buffers = UnsafeMutableAudioBufferListPointer(list)
            state.withLockUnchecked { voice in
                for frame in 0..<Int(frameCount) {
                    // Glide toward the target so finger jitter and lifting never click.
                    voice.currentPitch += (voice.pitch - voice.currentPitch) * 0.002
                    voice.currentLoudness += (voice.loudness - voice.currentLoudness) * 0.001
                    voice.phase += 2 * .pi * voice.currentPitch / 44_100
                    if voice.phase > 2 * .pi { voice.phase -= 2 * .pi }
                    let wave = sin(voice.phase) + 0.35 * sin(voice.phase * 2) + 0.15 * sin(voice.phase * 3)
                    for buffer in buffers {
                        buffer.mData?.assumingMemoryBound(to: Float.self)[frame] = Float(wave * voice.currentLoudness)
                    }
                }
            }
            return noErr
        }
        engine.attach(node)
        engine.connect(node, to: engine.mainMixerNode, format: format)
        isWired = true
    }
}
