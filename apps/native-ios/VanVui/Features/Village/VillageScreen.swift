import SwiftUI
import VanVuiCore

/// Home: the village. One clear next step, five places to play, and the whole learning path.
struct VillageScreen: View {
    @Environment(AppModel.self) private var model
    @State private var gateOpen = false
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.verticalSizeClass) private var verticalSizeClass

    private var tablet: Bool { horizontalSizeClass == .regular && verticalSizeClass == .regular }

    var body: some View {
        GeometryReader { proxy in
            Group {
                if tablet, proxy.size.width >= 520 {
                    ScrollView {
                        VStack(spacing: 8) {
                            // The village fills the first screen; the heading of the lesson list shows below it.
                            // Held sideways, that strip goes to the sky instead, which the rainbow needs.
                            let sideways = proxy.size.width > proxy.size.height
                            let area = CGSize(width: proxy.size.width, height: proxy.size.height - (sideways ? 0 : 40))
                            VillageMap(art: sideways ? .wideScene : .tallScene, space: .cover(area))
                                .overlay(alignment: .top) { greeting(width: area.width) }
                            LearningPath()
                                .padding(.top, sideways ? 20 : 0)
                                .padding(.horizontal, 20)
                                .readableColumn(760)
                        }
                        .padding(.bottom, 20)
                    }
                    .scrollIndicators(.hidden)
                } else {
                    ScrollView {
                        VStack(spacing: 14) {
                            if proxy.size.width > proxy.size.height {
                                // A phone on its side: the village and the next step share the first screen.
                                HStack(alignment: .top, spacing: 18) {
                                    VillageMap(art: .landscape, space: .height(proxy.size.height * 0.86))
                                        .frame(maxWidth: .infinity)
                                    VStack(spacing: 14) {
                                        header
                                        RestCard()
                                        ContinueCard()
                                    }
                                    .frame(width: proxy.size.width * 0.38)
                                }
                            } else {
                                header
                                RestCard()
                                ContinueCard()
                                // What the header and the lesson card leave: all five places show without scrolling.
                                VillageMap(art: .portrait, space: .height(max(380, proxy.size.height - 232)))
                            }
                            LearningPath()
                        }
                        .padding(.horizontal, 20)
                        .padding(.vertical, 14)
                        .readableColumn(proxy.size.width > proxy.size.height ? 900 : 760)
                    }
                    .scrollIndicators(.hidden)
                }
            }
        }
        .roomyScale(limit: 1.3)
        .background(PaperBackground(accent: .honey))
        .guided(by: model.suggestsRest ? .rest : .home, after: .milliseconds(900))
        .sheet(isPresented: $gateOpen) {
            ParentGateView { model.path.append(.parents) }
        }
    }

    /// One row on the painted sky, so the rainbow stays in view. The rest card hangs under the
    /// greeting, over the rice field, the one part of the village that opens nothing.
    private func greeting(width: CGFloat) -> some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 14) {
                child
                // The chick already sleeps on the road, right in view.
                RestCard(showsChick: false)
            }
            .frame(width: min(330, width * (model.suggestsRest ? 0.4 : 0.34)))
            ContinueCard(titleLines: 2)
            parentsButton
        }
        .padding(.horizontal, 20)
        .padding(.top, 14)
    }

    private var header: some View {
        HStack(spacing: 12) {
            child
            parentsButton
        }
    }

    private var parentsButton: some View {
        RoundIconButton(systemName: "person.2.fill", label: "Góc Ba Mẹ") {
            model.haptics.tap()
            gateOpen = true
        }
    }

    private var child: some View {
        let state = model.progress
        return HStack(spacing: 12) {
            Illustration(key: state.profile?.avatar ?? "mascot-ga-nang", maxPixel: 300)
                .frame(width: 64, height: 64)
                .background(Circle().fill(Palette.honeySoft))
                .clipShape(Circle())
                .overlay(Circle().strokeBorder(Palette.honey.opacity(0.5), lineWidth: 2))
            VStack(alignment: .leading, spacing: 4) {
                Text("Chào \(state.profile?.name ?? "bé")!")
                    .font(.display(24, .heavy, relativeTo: .title))
                    .foregroundStyle(Palette.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                HStack(spacing: 8) {
                    StatPill(systemName: "star.fill", value: state.totalStars, label: "sao", accent: .honey)
                    StatPill(systemName: "flame.fill", value: state.streakDays(asOf: .now), label: "ngày liên tiếp", accent: .coral)
                }
            }
            Spacer(minLength: 0)
        }
    }
}

private struct StatPill: View {
    let systemName: String
    let value: Int
    let label: String
    let accent: Accent

    var body: some View {
        HStack(spacing: 5) {
            Image(systemName: systemName).font(.system(size: 13, weight: .bold)).foregroundStyle(accent.fill)
            Text("\(value)").font(.display(15, .heavy, relativeTo: .subheadline)).foregroundStyle(accent.ink)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 5)
        .background(Capsule().fill(accent.soft))
        .accessibilityElement()
        .accessibilityLabel("\(value) \(label)")
    }
}

/// A gentle nudge once today's play time is used up. It suggests; it does not lock the app,
/// because a child locked out mid-lesson learns to dislike the lesson, not to rest.
private struct RestCard: View {
    var showsChick = true
    @Environment(AppModel.self) private var model

    var body: some View {
        if model.suggestsRest {
            HStack(spacing: 14) {
                if showsChick { Mascot(pose: .sleep, size: 84) }
                VStack(alignment: .leading, spacing: 4) {
                    Text("Nghỉ mắt nhé!")
                        .font(.display(18, .heavy, relativeTo: .headline))
                        .foregroundStyle(Palette.jadeInk)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    Button("Con biết rồi") {
                        model.haptics.tap()
                        withAnimation(.snappy18) { model.restReminderDismissed = true }
                    }
                    .buttonStyle(CraftButtonStyle(accent: .jade, kind: .soft, fontSize: 16))
                    .fixedSize()
                    .padding(.top, 4)
                }
                Spacer(minLength: 0)
                SpeakerButton(size: 72, accent: .jade, label: "Nghe lời nhắc nghỉ mắt") {
                    Task { await model.audio.speak(GuideLine.rest.clipKey) }
                }
            }
            .craftCard(padding: 16, fill: Palette.jadeSoft)
            .transition(.opacity.combined(with: .scale(scale: 0.97)))
            .accessibilityElement(children: .contain)
        }
    }
}

/// The single most important thing on the screen: carry on with the next lesson.
private struct ContinueCard: View {
    var titleLines = 1
    @Environment(AppModel.self) private var model

    private func title(_ text: String, size: CGFloat) -> some View {
        Text(text)
            .font(.display(size, .heavy, relativeTo: .title2))
            .multilineTextAlignment(.leading)
    }

    var body: some View {
        if let lesson = model.nextLesson {
            let accent = model.accent(for: lesson)
            Button {
                model.haptics.tap()
                model.audio.pop()
                model.path.append(.lesson(lesson.id))
            } label: {
                HStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 5) {
                        Badge(text: lesson.sgkBadge ?? "Bài \(lesson.order)", accent: accent)
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                        // One line whenever it fits, a little smaller if need be, before it breaks.
                        ViewThatFits(in: .horizontal) {
                            title(lesson.title, size: 21).lineLimit(1)
                            title(lesson.title, size: 17).lineLimit(1)
                            title(lesson.title, size: 21).lineLimit(titleLines).minimumScaleFactor(0.7)
                        }
                        .foregroundStyle(accent.ink)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "play.fill")
                        .font(.system(size: 24, weight: .black))
                        .foregroundStyle(accent.onFill)
                        .frame(width: 58, height: 58)
                        .background(Circle().fill(accent.fill))
                        .background(Circle().fill(accent.lip).offset(y: 4))
                        .padding(.bottom, 4)
                }
                .craftCard(padding: 14, fill: accent.soft)
            }
            .buttonStyle(PressScaleStyle())
            // After the rest reminder the invitation to carry on steps back; it still works.
            .saturation(model.suggestsRest ? 0.25 : 1)
            .opacity(model.suggestsRest ? 0.6 : 1)
            .background(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).fill(Palette.card))
            .accessibilityLabel("Học tiếp: \(lesson.title). \(lesson.subtitle)")
        }
    }
}

/// Every lesson of the chosen track, grouped the way the textbook groups them.
private struct LearningPath: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let nextId = model.nextLesson?.id
        LazyVStack(spacing: 18) {
            SectionTitle(text: "Đường học của bé")
            TrackSwitch()
            ForEach(model.lessonGroups) { group in
                VStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(group.title)
                            .font(.display(19, .heavy, relativeTo: .headline))
                            .foregroundStyle(group.accent.ink)
                        Text(group.subtitle)
                            .font(.reading(14, relativeTo: .footnote))
                            .foregroundStyle(Palette.mutedForeground)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                    .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(group.accent.soft))

                    ForEach(Array(group.lessons.enumerated()), id: \.element.id) { index, lesson in
                        LessonNode(
                            lesson: lesson,
                            accent: group.accent,
                            stars: model.progress.completedLessons[lesson.id] ?? 0,
                            isNext: lesson.id == nextId,
                            leansRight: index % 2 == 1
                        )
                    }
                }
            }
        }
    }
}

private struct TrackSwitch: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        HStack(spacing: 6) {
            option(.preschool, "Mầm non", "23 bài")
            option(.sgkFull, "Lớp 1", "125 bài SGK")
        }
        .padding(5)
        .background(RoundedRectangle(cornerRadius: Metrics.radius + 5, style: .continuous).fill(Palette.muted))
    }

    private func option(_ track: CurriculumTrack, _ title: String, _ detail: String) -> some View {
        let selected = model.progress.track == track
        return Button {
            model.haptics.tick()
            model.audio.tap()
            model.update { $0.track = track }
        } label: {
            VStack(spacing: 0) {
                Text(title).font(.display(16, .bold, relativeTo: .subheadline))
                Text(detail).font(.reading(12, relativeTo: .caption))
            }
            .foregroundStyle(selected ? Palette.foreground : Palette.mutedForeground)
            .frame(maxWidth: .infinity, minHeight: Metrics.touch)
            .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(selected ? Palette.card : .clear))
            .shadow(color: .black.opacity(selected ? 0.08 : 0), radius: 3, y: 1)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(title), \(detail)")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

/// One stop on the path: a round stone with the lesson's stars, its title beside it.
private struct LessonNode: View {
    @Environment(AppModel.self) private var model
    let lesson: MicroLesson
    let accent: Accent
    let stars: Int
    let isNext: Bool
    let leansRight: Bool

    var body: some View {
        Button {
            model.haptics.tap()
            model.audio.pop()
            model.path.append(.lesson(lesson.id))
        } label: {
            HStack(spacing: 14) {
                if leansRight { Spacer(minLength: 0).frame(maxWidth: 36) }
                stone
                VStack(alignment: .leading, spacing: 3) {
                    Text(lesson.title)
                        .font(.display(17, .bold, relativeTo: .headline))
                        .foregroundStyle(Palette.foreground)
                        .multilineTextAlignment(.leading)
                        .lineLimit(2)
                    Text(lesson.subtitle)
                        .font(.reading(13, relativeTo: .footnote))
                        .foregroundStyle(Palette.mutedForeground)
                        .multilineTextAlignment(.leading)
                        .lineLimit(2)
                    if stars > 0 { StarRow(earned: stars, size: 13) }
                }
                Spacer(minLength: 0)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("Bài \(lesson.order): \(lesson.title)" + (stars > 0 ? ", \(stars) sao" : "") + (isNext ? ", bài tiếp theo" : ""))
    }

    private var stone: some View {
        let done = stars > 0
        let fill = done ? accent.fill : isNext ? Palette.card : Palette.muted
        return ZStack {
            Circle().fill(done ? accent.lip : isNext ? accent.fill : Palette.border).offset(y: 5)
            Circle().fill(fill)
            if isNext && !done { Circle().strokeBorder(accent.fill, lineWidth: 4) }
            if done {
                Image(systemName: "checkmark").font(.system(size: 26, weight: .black)).foregroundStyle(accent.onFill)
            } else {
                Text("\(lesson.order)")
                    .font(.display(24, .heavy))
                    .foregroundStyle(isNext ? accent.ink : Palette.mutedForeground)
            }
        }
        .frame(width: 72, height: 72)
        .padding(.bottom, 5)
    }
}

/// One stage of the preschool track or one section of the textbook.
struct LessonGroup: Identifiable {
    let id: String
    let title: String
    let subtitle: String
    let accent: Accent
    let lessons: [MicroLesson]
}

extension AppModel {
    var lessonGroups: [LessonGroup] {
        let catalog = engine.catalog
        switch progress.track {
        case .preschool:
            return catalog.stages.map {
                LessonGroup(id: "stage-\($0.id)", title: $0.title, subtitle: $0.subtitle, accent: Accent($0.accentToken), lessons: $0.lessons)
            }
        case .sgkFull:
            return catalog.sgkSections.map { section in
                let range = (section.lessonRange.first ?? 0)...(section.lessonRange.last ?? 0)
                return LessonGroup(
                    id: section.id, title: section.title, subtitle: section.subtitle, accent: Accent(section.accentToken),
                    lessons: catalog.sgkMicroLessons.filter { range.contains($0.order) }
                )
            }
        }
    }

    var journey: Journey { journey(completed: Set(progress.completedLessons.keys)) }

    var journeyBeforeLastLesson: Journey {
        journey(completed: Set(progress.completedLessons.keys).subtracting(progress.sessions.last.map { [$0.lessonId] } ?? []))
    }

    /// The lesson just finished, for the first time, was the last one missing in its stage.
    func openedFlowers(with lesson: MicroLesson) -> Bool {
        guard let stage = lessonGroups.first(where: { $0.lessons.contains { $0.id == lesson.id } }) else { return false }
        return stage.lessons.allSatisfy { progress.completedLessons[$0.id] != nil }
            && progress.sessions.count { $0.lessonId == lesson.id } == 1
    }

    private func journey(completed: Set<String>) -> Journey {
        Journey(stages: lessonGroups.map { $0.lessons.map(\.id) }, completed: completed)
    }

    /// The colour family of the stage or textbook section a lesson belongs to.
    func accent(for lesson: MicroLesson) -> Accent {
        let catalog = engine.catalog
        if progress.track == .sgkFull,
           let section = catalog.sgkSections.first(where: { ($0.lessonRange.first ?? 0)...($0.lessonRange.last ?? 0) ~= lesson.order }),
           catalog.sgkMicroLessons.contains(where: { $0.id == lesson.id }) {
            return Accent(section.accentToken)
        }
        if let stage = catalog.stages.first(where: { $0.id == lesson.stageId }) { return Accent(stage.accentToken) }
        return .coral
    }
}
