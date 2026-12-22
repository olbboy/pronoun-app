import Foundation
import Testing
@testable import VanVuiCore

@Suite("A text cut into short pages that follow the voice")
struct ReadingPagesTests {
    private func mark(_ number: Int, _ start: Double, _ end: Double) -> ClipTiming {
        ClipTiming(kind: "line", number: number, start: start, end: end)
    }

    @Test func shortVersesShareAPageAndLongSentencesStandAlone() {
        let verse = ReadingPages(sections: [.init(lines: ["Bé ngủ ngon quá", "Đầy cả giấc trưa", "Cái võng thương bé", "Thức hoài đưa đưa", "Đều đều võng đưa"])])
        #expect(verse.pages == [0..<4, 4..<5])
        let long = Array(repeating: "chữ", count: 19).joined(separator: " ") + "."
        #expect(ReadingPages(sections: [.init(lines: [long, long])]).pages == [0..<1, 1..<2])
    }

    @Test func aLineOfSeveralSentencesIsCutAtTheirEnds() {
        let text = ReadingPages(sections: [.init(lines: ["Mẹ ơi! “Bố về rồi.” Bé cười…"])])
        #expect(text.sentences.map(\.text) == ["Mẹ ơi!", "“Bố về rồi.”", "Bé cười…"])
    }

    @Test func aPageNeverCrossesASection() {
        let text = ReadingPages(sections: [.init(lines: ["Một."]), .init(lines: ["Hai."])])
        #expect(text.pages == [0..<1, 1..<2])
        #expect(text.sentences.map(\.section) == [0, 1])
    }

    @Test func theVoiceTurnsThePages() {
        let text = ReadingPages(sections: [.init(lines: ["a a a a a a a a a a a", "b b b b b b b b b b b"], marks: [mark(1, 0, 4), mark(2, 4.4, 8)])])
        #expect(text.page(at: 1) == 0)
        #expect(text.page(at: 4.2) == 0)
        #expect(text.page(at: 5) == 1)
        #expect(text.start(ofPage: 1) == 4.4)
        // The first page begins with the recording itself, title and all.
        #expect(text.start(ofPage: 0) == 0)
    }

    /// One mark for a whole chapter: the sentences share its time by their length.
    @Test func sentencesOfOneMarkShareItsTimeByLength() throws {
        let text = ReadingPages(sections: [.init(lines: ["aaaa. bbbb."], marks: [mark(1, 10, 20)])])
        #expect(try abs(#require(text.sentences[1].start) - 15) < 0.01)
        #expect(text.sentence(at: 12) == 0)
        #expect(text.sentence(at: 16) == 1)
    }

    @Test func everyWordOfEveryPassageStaysOnAPage() throws {
        for passage in try PhonicsEngine().catalog.readingPassages {
            let text = ReadingPages(sections: [.init(lines: passage.lines)])
            let shown = text.pages.flatMap { $0.map { text.sentences[$0].text } }.joined(separator: " ")
            #expect(shown.split(separator: " ") == passage.lines.joined(separator: " ").split(separator: " "), "\(passage.id)")
        }
    }

    @Test("A sentence too long for a page is parted at a comma, and nothing is lost")
    func longSentence() {
        let line = "Em vội chạy vào nhà, rót một cốc nước mát, hai tay bưng ra mời bác uống."
        let pages = ReadingPages(sections: [.init(lines: [line], marks: [ClipTiming(kind: "line", number: 1, start: 0, end: 8)])], maxWords: 10)
        #expect(pages.sentences.map(\.text).joined(separator: " ") == line)
        #expect(pages.sentences.allSatisfy { $0.text.split(separator: " ").count <= 10 })
        #expect(pages.sentences.last?.end == 8)
    }
}
