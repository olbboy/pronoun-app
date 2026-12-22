/// A text cut into short pages for a child who is just learning to read, with the moment the
/// recording reaches each sentence, so the pages can turn with the voice.
public struct ReadingPages: Sendable {
    /// A stretch of text no page may cross: a panel, a chapter, the moral.
    public struct Section: Sendable {
        public let lines: [String]
        /// One mark for each line, or a single mark for the whole section.
        public let marks: [ClipTiming]

        public init(lines: [String], marks: [ClipTiming] = []) {
            self.lines = lines
            self.marks = marks
        }
    }

    public struct Sentence: Sendable {
        public let text: String
        public let section: Int
        public let start: Double?
        public let end: Double?
    }

    public let sentences: [Sentence]
    /// Each page as a range of `sentences`.
    public let pages: [Range<Int>]

    public init(sections: [Section], maxWords: Int = 20, maxLines: Int = 4) {
        var sentences: [Sentence] = []
        for (number, section) in sections.enumerated() {
            let lines = section.lines.map { Self.split($0).flatMap { Self.clauses($0, maxWords: maxWords) } }
            if !section.lines.isEmpty, section.marks.count == section.lines.count {
                for (parts, mark) in zip(lines, section.marks) { sentences += Self.share(mark, among: parts, section: number) }
            } else {
                sentences += Self.share(section.marks.first, among: lines.flatMap(\.self), section: number)
            }
        }
        self.sentences = sentences

        var pages: [Range<Int>] = []
        var start = 0, words = 0
        for (index, sentence) in sentences.enumerated() {
            let count = sentence.text.split(separator: " ").count
            let full = words + count > maxWords || index - start >= maxLines || sentence.section != sentences[start].section
            if index > start, full {
                pages.append(start..<index)
                start = index
                words = 0
            }
            words += count
        }
        if start < sentences.count { pages.append(start..<sentences.count) }
        self.pages = pages
    }

    /// Where in the recording a page begins. The first page begins with the title.
    public func start(ofPage page: Int) -> Double {
        guard page > 0, pages.indices.contains(page) else { return 0 }
        return sentences[pages[page].lowerBound].start ?? 0
    }

    /// The sentence being read, or the last one read during a pause; nil before the first.
    public func sentence(at time: Double) -> Int? {
        sentences.lastIndex { $0.start.map { $0 <= time } ?? false }
    }

    public func page(at time: Double) -> Int? {
        guard let index = sentence(at: time) else { return nil }
        return pages.firstIndex { $0.contains(index) }
    }

    /// Splits after closing punctuation, keeping a closing quote with its sentence.
    private static func split(_ line: String) -> [String] {
        var parts: [String] = []
        var current: [Substring] = []
        for word in line.split(separator: " ") {
            current.append(word)
            let bare = word.reversed().drop { "”\"’»)".contains($0) }
            if let last = bare.first, ".!?…".contains(last) {
                parts.append(current.joined(separator: " "))
                current = []
            }
        }
        if !current.isEmpty { parts.append(current.joined(separator: " ")) }
        return parts
    }

    /// A sentence too long for one page is parted at the comma nearest its middle, again and again.
    private static func clauses(_ sentence: String, maxWords: Int) -> [String] {
        let words = sentence.split(separator: " ")
        guard words.count > maxWords else { return [sentence] }
        let breaks = words.indices.dropLast().filter { ",;:".contains(words[$0].last ?? " ") }
        guard let cut = breaks.min(by: { abs(2 * ($0 + 1) - words.count) < abs(2 * ($1 + 1) - words.count) }) else { return [sentence] }
        return [words[...cut], words[(cut + 1)...]].flatMap { clauses($0.joined(separator: " "), maxWords: maxWords) }
    }

    private static func share(_ mark: ClipTiming?, among parts: [String], section: Int) -> [Sentence] {
        let total = Double(max(1, parts.reduce(0) { $0 + $1.count }))
        var passed = 0.0
        return parts.map { text in
            let from = passed / total
            passed += Double(text.count)
            let to = passed / total
            return Sentence(
                text: text, section: section,
                start: mark.map { $0.start + ($0.end - $0.start) * from },
                end: mark.map { $0.start + ($0.end - $0.start) * to }
            )
        }
    }
}
