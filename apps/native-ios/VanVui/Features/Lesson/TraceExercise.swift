import SwiftUI
import VanVuiCore

// MARK: - 5. Trace the letter

struct TraceExerciseView: View {
    let exercise: TraceLetterExercise
    let onEvent: (ExerciseEvent) -> Void

    @Environment(AppModel.self) private var model
    @State private var attempt = 0
    @Environment(\.exerciseRoom) private var room
    @Environment(\.exerciseAreaHeight) private var areaHeight

    private var accent: Accent { Accent(role: exercise.letter.role) }

    var body: some View {
        Group {
            // Tracing cannot scroll, so on a screen held sideways the board takes the full height
            // on the right and the words and buttons move to its left.
            if room.sideways {
                let side = max(200, min(room.tablet ? 620 : 440, areaHeight - 24))
                HStack(spacing: 24) {
                    VStack(spacing: 16) {
                        if room.tablet { Mascot(pose: .point, size: 140).accessibilityHidden(true) }
                        prompt
                        buttons
                    }
                    .frame(maxWidth: .infinity)
                    canvas.frame(width: side, height: side)
                }
            } else {
                VStack(spacing: 14) {
                    prompt
                    canvas.frame(maxWidth: 520, maxHeight: room.tablet ? 520 : 440)
                    buttons
                }
            }
        }
        .guided(by: .trace) {
            Task { await model.audio.speak("letters/\(exercise.letter.id)", fallback: exercise.letter.isolatedSpeech) }
        }
    }

    private var prompt: some View {
        ExercisePrompt(text: "Tô chữ «\(exercise.letter.letter)»", guide: .trace)
    }

    private var canvas: some View {
        TraceCanvas(strokes: exercise.letter.traceStrokes, accent: accent) {
            onEvent(.solved(items: [exercise.letter.letter]))
            Task { await model.audio.speak("letters/\(exercise.letter.id)", fallback: exercise.letter.isolatedSpeech) }
        }
        .id(attempt)
    }

    /// The large speaker in the middle; starting over waits at its side.
    private var buttons: some View {
        SpeakerButton(size: room.sideways && !room.tablet ? 76 : 92, accent: accent, label: "Nghe chữ \(exercise.letter.letter)") {
            Task { await model.audio.speak("letters/\(exercise.letter.id)", fallback: exercise.letter.isolatedSpeech) }
        }
        .frame(maxWidth: .infinity)
        .overlay(alignment: .leading) {
            RoundIconButton(systemName: "arrow.counterclockwise", label: "Tô lại") {
                model.haptics.tap()
                attempt += 1
            }
            .padding(.leading, 12)
        }
        .frame(maxWidth: 420)
    }
}
