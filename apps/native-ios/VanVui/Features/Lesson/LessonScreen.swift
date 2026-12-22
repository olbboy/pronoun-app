import SwiftUI
import VanVuiCore

/// What an exercise tells the lesson.
enum ExerciseEvent {
    /// A wrong try.
    case mistake
    /// The exercise is done. `items` are the things practised, for spaced review.
    case solved(items: [String])
}

/// One lesson, full screen: a close button, a progress bar and one exercise at a time.
struct LessonScreen: View {
    let lessonId: String

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var exercises: [Exercise] = []
    @State private var index = 0
    @State private var solved = false
    @State private var mistakes = 0
    @State private var mistakesHere = 0
    @State private var practiced: [AppModel.Practiced] = []
    /// Seconds spent with the lesson on screen. Time in the background is not play time.
    @State private var playedSeconds = 0.0
    @State private var resumedAt: Date? = Date()
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.verticalSizeClass) private var verticalSizeClass
    @State private var earnedStars: Int?
    @State private var praiseLine = "Giỏi quá!"

    private var lesson: MicroLesson? { model.engine.lesson(id: lessonId) }
    private var accent: Accent { lesson.map { model.accent(for: $0) } ?? .coral }

    var body: some View {
        ZStack {
            LessonScene(
                place: exercises.indices.contains(index) ? LessonPlace(exercises[index]) : nil,
                accent: accent, coloured: solved || earnedStars != nil
            )
            if let stars = earnedStars, let lesson {
                LessonCompleteView(lesson: lesson, stars: stars, accent: accent) { next in
                    if let next {
                        model.path = [.lesson(next)]
                    } else {
                        dismiss()
                    }
                }
                .transition(.opacity.combined(with: .scale(scale: 0.96)))
            } else {
                player
                LessonForeground(place: exercises.indices.contains(index) ? LessonPlace(exercises[index]) : nil, solved: solved)
            }
        }
        .animation(reduceMotion ? nil : .bouncy, value: earnedStars)
        .onAppear(perform: load)
        .onChange(of: scenePhase) { _, phase in
            if phase == .active {
                if resumedAt == nil { resumedAt = .now }
            } else if let since = resumedAt {
                playedSeconds += Date().timeIntervalSince(since)
                resumedAt = nil
            }
        }
        .onDisappear { model.audio.stop() }
    }

    private var player: some View {
        VStack(spacing: 0) {
            HStack(spacing: 14) {
                RoundIconButton(systemName: "xmark", label: "Thoát bài học") {
                    model.audio.stop()
                    dismiss()
                }
                ProgressTrack(value: exercises.isEmpty ? 0 : (Double(index) + (solved ? 1 : 0)) / Double(exercises.count), accent: accent)
                Text("\(min(index + 1, max(exercises.count, 1)))/\(max(exercises.count, 1))")
                    .font(.display(15, .bold, relativeTo: .subheadline))
                    .foregroundStyle(Palette.mutedForeground)
                    .monospacedDigit()
                    .accessibilityLabel("Phần \(index + 1) trên \(exercises.count)")
            }
            .padding(.horizontal, 20)
            .padding(.top, 8)
            .padding(.bottom, 10)

            if exercises.indices.contains(index) {
                let exercise = exercises[index]
                GeometryReader { proxy in
                    ScrollView {
                        // An event carries the exercise it came from: a voice still finishing from the
                        // previous exercise must not mark the new one as solved.
                        ExerciseView(exercise: exercise, accent: accent) { handle($0, from: exercise.id) }
                            .padding(.horizontal, 20)
                            .padding(.vertical, 8)
                            .frame(maxWidth: 1000)
                            .frame(maxWidth: .infinity, minHeight: proxy.size.height)
                            .environment(\.exerciseAreaHeight, proxy.size.height)
                            .environment(\.exerciseRoom, ExerciseRoom(
                                tablet: horizontalSizeClass == .regular && verticalSizeClass == .regular,
                                sideways: verticalSizeClass == .compact || proxy.size.width > proxy.size.height * 1.15
                            ))
                    }
                    .scrollIndicators(.hidden)
                    .scrollBounceBehavior(.basedOnSize)
                    .scrollDisabled(exercise.kindName == "trace_letter")
                }
                .roomyScale()
                .id(exercise.id)
                .transition(reduceMotion ? .opacity : .asymmetric(
                    insertion: .move(edge: .trailing).combined(with: .opacity),
                    removal: .move(edge: .leading).combined(with: .opacity)
                ))
            } else {
                Spacer()
            }

            footer
        }
    }

    /// The bar that rises when an exercise is done, the way a teacher nods before moving on.
    private var footer: some View {
        VStack(spacing: 0) {
            if solved {
                HStack(spacing: 14) {
                    Mascot(pose: .cheer, size: 60)
                    Text(praiseLine)
                        .font(.display(20, .heavy, relativeTo: .title3))
                        .foregroundStyle(Palette.bambooInk)
                        .lineLimit(2)
                        .minimumScaleFactor(0.8)
                    Spacer(minLength: 4)
                    Button(index + 1 >= exercises.count ? "Xong bài" : "Tiếp tục", action: advance)
                        .buttonStyle(CraftButtonStyle(accent: .bamboo))
                        .fixedSize()
                }
                .padding(.horizontal, 20)
                .padding(.top, 14)
                .padding(.bottom, 10)
                .frame(maxWidth: 800)
                .frame(maxWidth: .infinity)
                .background(Palette.bambooSoft.ignoresSafeArea(edges: .bottom))
                .overlay(alignment: .top) { Rectangle().fill(Palette.bamboo.opacity(0.35)).frame(height: 2) }
                .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .animation(reduceMotion ? .easeOut(duration: 0.15) : .bouncy, value: solved)
    }

    /// `-step` applies to the lesson the app was opened on, not to the ones reached after it.
    private static var stepHandled = false

    private func load() {
        guard exercises.isEmpty else { return }
        exercises = (try? model.engine.exercises(forLessonId: lessonId, ageBand: model.ageBand)) ?? []
        playedSeconds = 0
        resumedAt = .now
        // QA runs can open a given exercise directly: `-route lesson:stage-1-1 -step 3`.
        let arguments = ProcessInfo.processInfo.arguments
        if !Self.stepHandled, let flag = arguments.firstIndex(of: "-step"), flag + 1 < arguments.count, let step = Int(arguments[flag + 1]) {
            Self.stepHandled = true
            index = min(max(step - 1, 0), max(exercises.count - 1, 0))
        }
    }

    private func handle(_ event: ExerciseEvent, from exerciseId: String) {
        guard exercises.indices.contains(index), exercises[index].id == exerciseId, earnedStars == nil else { return }
        switch event {
        case .mistake:
            mistakes += 1
            mistakesHere += 1
            model.haptics.retry()
            model.audio.boing()
            if mistakesHere == 2 { Task { await model.audio.praise(.retry) } }
        case let .solved(items):
            guard !solved else { return }
            let clean = mistakesHere == 0
            practiced += items.map { AppModel.Practiced(key: $0, type: model.masteryType(for: $0), correct: clean) }
            praiseLine = (clean ? ["Giỏi quá!", "Đúng rồi!", "Tuyệt vời!", "Con làm tốt lắm!"] : ["Con làm được rồi!", "Cố gắng lắm!"]).randomElement() ?? "Giỏi quá!"
            solved = true
            model.haptics.success()
            model.audio.chime()
        }
    }

    private func advance() {
        model.haptics.tap()
        model.audio.stop()
        guard index + 1 < exercises.count else {
            finish()
            return
        }
        withAnimation(reduceMotion ? .easeOut(duration: 0.15) : .spring(duration: 0.45, bounce: 0.15)) {
            solved = false
            mistakesHere = 0
            index += 1
        }
    }

    private func finish() {
        guard let lesson else {
            dismiss()
            return
        }
        earnedStars = model.completeLesson(
            lesson, exerciseCount: exercises.count, mistakes: mistakes,
            seconds: Int(playedSeconds + (resumedAt.map { Date().timeIntervalSince($0) } ?? 0)), practiced: practiced
        )
    }
}

/// The end of a lesson: stars, what was learned, and the way on.
private struct LessonCompleteView: View {
    let lesson: MicroLesson
    let stars: Int
    let accent: Accent
    /// Called with the next lesson's id, or `nil` to go back to the village.
    let onLeave: (String?) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shownStars = 0

    private var nextLesson: MicroLesson? {
        let lessons = model.lessons
        guard let position = lessons.firstIndex(where: { $0.id == lesson.id }), position + 1 < lessons.count else { return nil }
        return lessons[position + 1]
    }

    var body: some View {
        ZStack {
            ScrollView {
                VStack(spacing: 22) {
                    Mascot(pose: .cheer, size: 150)
                    HStack(spacing: 10) {
                        ForEach(0..<3, id: \.self) { index in
                            Image(systemName: index < shownStars ? "star.fill" : "star")
                                .font(.system(size: index == 1 ? 64 : 50, weight: .bold))
                                .foregroundStyle(index < shownStars ? Palette.honey : Palette.border)
                                .shadow(color: index < shownStars ? Palette.honeyLip.opacity(0.5) : .clear, radius: 0, y: 3)
                                .offset(y: index == 1 ? -10 : 0)
                                .scaleEffect(index < shownStars ? 1 : 0.8)
                                .animation(reduceMotion ? nil : .spring(duration: 0.5, bounce: 0.55), value: shownStars)
                        }
                    }
                    .accessibilityElement()
                    .accessibilityLabel("\(stars) trên 3 sao")

                    VStack(spacing: 6) {
                        Text("Giỏi lắm, \(model.progress.profile?.name ?? "bé")!")
                            .font(.display(32, .heavy, relativeTo: .largeTitle))
                            .foregroundStyle(accent.ink)
                            .multilineTextAlignment(.center)
                        Text("Con đã học xong bài «\(lesson.title)».")
                            .font(.reading(18, relativeTo: .body))
                            .foregroundStyle(Palette.mutedForeground)
                            .multilineTextAlignment(.center)
                    }

                    if !lesson.targetWords.isEmpty {
                        VStack(spacing: 10) {
                            Text("Từ con vừa học")
                                .font(.display(15, .bold, relativeTo: .subheadline))
                                .foregroundStyle(Palette.mutedForeground)
                            FlowLayout(spacing: 10) {
                                ForEach(lesson.targetWords, id: \.self) { word in
                                    Button {
                                        model.haptics.tap()
                                        Task { await model.saySpelled(word) }
                                    } label: {
                                        Text(word).font(.display(24, .bold))
                                    }
                                    .buttonStyle(TileButtonStyle(accent: accent, minSize: Metrics.touch))
                                    .accessibilityLabel("Nghe từ \(word)")
                                }
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .craftCard()
                    }

                    VStack(spacing: 12) {
                        if model.openedFlowers(with: lesson) {
                            // A whole stage is done: its flowers open on the map, so the village comes first.
                            Button("Về làng xem hoa nở") { onLeave(nil) }
                                .buttonStyle(CraftButtonStyle(accent: accent, fullWidth: true, fontSize: 22))
                            if let nextLesson {
                                Button("Bài tiếp theo") { onLeave(nextLesson.id) }
                                    .buttonStyle(CraftButtonStyle(accent: accent, kind: .soft, fullWidth: true))
                            }
                        } else {
                            if let nextLesson {
                                Button("Bài tiếp theo") { onLeave(nextLesson.id) }
                                    .buttonStyle(CraftButtonStyle(accent: accent, fullWidth: true, fontSize: 22))
                            }
                            Button("Về làng") { onLeave(nil) }
                                .buttonStyle(CraftButtonStyle(accent: accent, kind: .soft, fullWidth: true))
                        }
                    }
                }
                .padding(24)
                .readableColumn(520)
            }
            .scrollBounceBehavior(.basedOnSize)
            ConfettiView()
        }
        .task {
            model.audio.chime()
            for step in 1...max(stars, 1) {
                try? await Task.sleep(for: .milliseconds(reduceMotion ? 0 : 320))
                if Task.isCancelled { return }
                shownStars = min(step, stars)
                model.haptics.thud()
                model.audio.pop()
            }
            if Task.isCancelled { return }
            await model.audio.praise(.finish)
        }
    }
}
