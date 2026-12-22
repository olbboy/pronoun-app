import SwiftUI
import VanVuiCore

/// The four shelves of the reading corner.
enum ReadingShelf: String, CaseIterable, Identifiable {
    case passages, stories, morals, drills

    var id: String { rawValue }

    var title: String {
        switch self {
        case .passages: "Bài đọc"
        case .stories: "Truyện kể"
        case .morals: "Đạo đức"
        case .drills: "Chính tả"
        }
    }

    var symbol: String {
        switch self {
        case .passages: "book.fill"
        case .stories: "sparkles"
        case .morals: "heart.fill"
        case .drills: "pencil"
        }
    }
}

/// One thing that can be opened from a shelf.
enum ReadingBook: Identifiable {
    case passage(ReadingPassage)
    case story(StoryTale)
    case moral(MoralLesson)
    case drill(SpellingDrillSet)

    var id: String {
        switch self {
        case let .passage(value): value.id
        case let .story(value): value.id
        case let .moral(value): value.id
        case let .drill(value): value.id
        }
    }
}

extension ReadingPassage.Kind {
    var label: String {
        switch self {
        case .poem: "Thơ"
        case .dongDao: "Đồng dao"
        case .riddle: "Câu đố"
        case .story: "Truyện ngắn"
        }
    }
}

/// Tập đọc: a shelf picker and a grid of book covers. A cover opens the full-screen reader.
struct ReadingScreen: View {
    @Environment(AppModel.self) private var model
    @State private var shelf = ReadingShelf.passages
    @State private var open: ReadingBook?

    var body: some View {
        KidScreen(title: "Tập đọc", accent: .plum, guide: .reading) {
            VStack(spacing: 20) {
                ShelfPicker(selection: $shelf)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 156, maximum: 260), spacing: 16, alignment: .top)], spacing: 14) {
                    ForEach(books) { book in
                        Button {
                            model.haptics.tap()
                            model.audio.pop()
                            open = book
                        } label: {
                            BookCover(book: book)
                        }
                        .buttonStyle(PressScaleStyle())
                    }
                }
                .id(shelf)
            }
        }
        .fullScreenCover(item: $open) { book in
            switch book {
            case let .passage(passage): PassageReader(passage: passage)
            case let .story(story): StoryReader(story: story)
            case let .moral(lesson): MoralReader(lesson: lesson)
            case let .drill(drill): SpellingDrillReader(drill: drill)
            }
        }
        .onAppear(perform: applyLaunchArguments)
    }

    private var books: [ReadingBook] { books(on: shelf) }

    private func books(on shelf: ReadingShelf) -> [ReadingBook] {
        let catalog = model.engine.catalog
        return switch shelf {
        case .passages: catalog.readingPassages.map(ReadingBook.passage)
        case .stories: catalog.storyTales.map(ReadingBook.story)
        case .morals: catalog.moralLessons.map(ReadingBook.moral)
        case .drills: catalog.spellingDrills.map(ReadingBook.drill)
        }
    }

    /// QA runs open a shelf or a book directly: `-shelf stories`, `-open td-01`.
    private func applyLaunchArguments() {
        #if DEBUG
        guard !Self.launchHandled else { return }
        Self.launchHandled = true
        let arguments = ProcessInfo.processInfo.arguments
        func value(after flag: String) -> String? {
            guard let index = arguments.firstIndex(of: flag), index + 1 < arguments.count else { return nil }
            return arguments[index + 1]
        }
        if let name = value(after: "-shelf"), let wanted = ReadingShelf(rawValue: name) { shelf = wanted }
        if let id = value(after: "-open") {
            open = ReadingShelf.allCases.flatMap { books(on: $0) }.first { $0.id == id }
        }
        #endif
    }

    private static var launchHandled = false
}

private struct ShelfPicker: View {
    @Binding var selection: ReadingShelf
    @Environment(AppModel.self) private var model

    var body: some View {
        // One row where the labels fit, otherwise two by two.
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 10) { ForEach(ReadingShelf.allCases) { button($0) } }
            Grid(horizontalSpacing: 10, verticalSpacing: 8) {
                GridRow { button(.passages); button(.stories) }
                GridRow { button(.morals); button(.drills) }
            }
        }
    }

    private func button(_ shelf: ReadingShelf) -> some View {
        Button {
            model.haptics.tick()
            model.audio.tap()
            selection = shelf
        } label: {
            Label(shelf.title, systemImage: shelf.symbol)
                .font(.display(17, .heavy, relativeTo: .headline))
                .lineLimit(1)
                .fixedSize()
                .frame(maxWidth: .infinity)
        }
        .buttonStyle(TileButtonStyle(accent: .plum, selected: selection == shelf, minSize: Metrics.touch))
        .accessibilityLabel("Kệ \(shelf.title)")
        .accessibilityAddTraits(selection == shelf ? .isSelected : [])
    }
}

private struct BookCover: View {
    let book: ReadingBook

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            picture
                .frame(maxWidth: .infinity)
                .frame(height: 150)
                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            Text(shortTitle)
                .font(.display(17, .heavy, relativeTo: .headline))
                .foregroundStyle(accent.ink)
                .multilineTextAlignment(.leading)
                .lineLimit(2, reservesSpace: true)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .craftCard(padding: 12, radius: 22, fill: accent.soft)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(kind): \(title)")
        .accessibilityAddTraits(.isButton)
    }

    @ViewBuilder
    private var picture: some View {
        switch book {
        case let .passage(passage):
            // A riddle's picture is its answer, so the cover keeps it hidden.
            if passage.kind == .riddle {
                MysteryPicture(passage: passage, accent: accent)
            } else {
                Illustration(key: passage.illustrationKey, maxPixel: 500)
            }
        case let .story(story):
            Illustration(key: story.illustrationKey, maxPixel: 500)
        case let .moral(lesson):
            Illustration(key: lesson.illustrationKey, maxPixel: 500)
        case let .drill(drill):
            Text(drill.items.first?.blankWord.replacingOccurrences(of: "___", with: "…") ?? "…")
                .font(.display(30, .heavy, relativeTo: .title))
                .foregroundStyle(accent.ink)
                .lineLimit(2)
                .multilineTextAlignment(.center)
                .minimumScaleFactor(0.5)
                .padding(.horizontal, 10)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Palette.card)
        }
    }

    /// "Câu đố: Con gì mào đỏ" is only "Con gì mào đỏ" on a cover: the question mark says it is a riddle.
    private var shortTitle: String {
        guard let colon = title.firstIndex(of: ":"), title.index(after: colon) < title.endIndex else { return title }
        return title[title.index(after: colon)...].trimmingCharacters(in: .whitespaces)
    }

    private var title: String {
        switch book {
        case let .passage(value): value.title
        case let .story(value): value.title
        case let .moral(value): value.title
        case let .drill(value): value.title
        }
    }

    private var kind: String {
        switch book {
        case let .passage(value): value.kind.label
        case let .story(value): "Truyện \(value.storyNumber)"
        case let .moral(value): "Bài \(value.lessonNumber)"
        case let .drill(value): "\(value.items.count) câu"
        }
    }

    private var accent: Accent {
        switch book {
        case let .passage(value): value.kind == .riddle ? .honey : .plum
        case .story: .jade
        case let .moral(value): Accent(value.accent)
        case .drill: .ocean
        }
    }
}

/// A riddle's cover: a scene that hints at the answer without showing it, under a question badge.
struct MysteryPicture: View {
    let passage: ReadingPassage
    var accent: Accent = .honey

    /// `do-em-chu-heo` is hinted at by `riddle-chu-heo`.
    private var hintKey: String { passage.id.replacingOccurrences(of: "do-em-", with: "riddle-") }

    var body: some View {
        Palette.card
            .overlay {
                if let image = ImageStore.image("illustrations/\(hintKey).webp", maxPixel: 700) {
                    Image(uiImage: image).resizable().aspectRatio(contentMode: .fill)
                }
            }
            .clipped()
            .overlay(alignment: .topTrailing) {
                Image(systemName: "questionmark")
                    .font(.system(size: 20, weight: .black, design: .rounded))
                    .foregroundStyle(accent.onFill)
                    .frame(width: 38, height: 38)
                    .background(Circle().fill(accent.fill))
                    .padding(8)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Tranh gợi ý câu đố")
    }
}
