import Foundation
import Testing
@testable import VanVuiCore

@Suite("Đồng Thơ: poems, kites and the voice that reads them")
struct PoemTests {
    let catalog: PhonicsEngine.Catalog

    init() throws {
        catalog = try PhonicsEngine().catalog
    }

    @Test func eightPoemsForEachAge() {
        #expect(catalog.poemBeds.map(\.name) == ["Mầm", "Chồi", "Lá"])
        for bed in catalog.poemBeds { #expect(catalog.poems.filter { $0.band == bed.band }.count == 8) }
        #expect(catalog.oldPoemBooks.count == 49)
        #expect(catalog.oldPoemBooks.contains { $0.title == "Ông và cháu" && $0.author == "Tú Mỡ" && $0.year == 1975 })
    }

    @Test func aLineFallsIntoItsBeats() throws {
        let poem = try #require(catalog.poems.first { $0.id == "trong-dam" })
        #expect(poem.lines[1].beatGroups.map { $0.map(\.text).joined(separator: " ") } == ["Lá xanh", "bông trắng", "lại chen", "nhị vàng."])
        #expect(poem.lines[1].breath == 4)
        #expect(poem.lines[0].breath == 2 || poem.lines[0].breath == 4)
        #expect(poem.question(0).key == "poems/trong-dam-gap-1")
        #expect(poem.question(0).lines.count == poem.gaps[0].options.count + 1)
    }

    @Test func eachAgeBringsOneMoreInstrumentAndEachLineItsPicture() throws {
        let kits: [AgeBand: Set<PoemInstrument>] = Dictionary(grouping: catalog.poems, by: \.band)
            .mapValues { Set($0.flatMap(\.lines).flatMap(\.strokes)) }
        #expect(kits.values.map(\.count).sorted() == [1, 2, 3])
        let poem = try #require(catalog.poems.first { $0.id == "trong-dam" })
        #expect(poem.lines[0].strokes == [.drum, .woodBlock, .gong])
        #expect(poem.hideout == "la-sen")
    }

    /// The paintings are shared with the web; a missing one would show as an empty box.
    @Test func everyPicturePoemsAskForIsPainted() {
        let folder = ClipCatalogTests.audioRoot.deletingLastPathComponent().appending(path: "illustrations")
        let keys = catalog.poems.flatMap { poem in [poem.illustrationKey, "poem-hide-\(poem.hideout)"] + poem.lines.map(\.picture) }
        for key in Set(keys) { #expect(FileManager.default.fileExists(atPath: folder.appending(path: "\(key).webp").path), "\(key)") }
    }

    @Test(arguments: VoiceRegion.allCases)
    func everyRecordingKnowsWhenEachLineIsRead(region: VoiceRegion) throws {
        let clips = try ClipCatalog(manifestData: Data(contentsOf: ClipCatalogTests.audioRoot.appending(path: "manifest.json")))
        for poem in catalog.poems {
            let questions = poem.gaps.indices.map { (poem.question($0).key, poem.question($0).lines.count) }
            for (key, lines) in [("poems/\(poem.id)", poem.lines.count)] + questions {
                let timings = clips.timings(of: key, region: region)
                #expect(timings.map(\.number) == Array(1...lines), "\(region) \(key)")
                #expect(zip(timings, timings.dropFirst()).allSatisfy { $0.end <= $1.start }, "\(region) \(key)")
            }
        }
    }

    @Test func threeBowsLetTheKiteFly() {
        var state = ProgressState()
        state.finish(.nghe, of: "keo-cua")
        state.finish(.nghe, of: "keo-cua")
        #expect(state.poemWays["keo-cua"] == [.nghe])
        #expect(!state.isFlying("keo-cua"))
        state.finish(.nhip, of: "keo-cua")
        state.finish(.nho, of: "keo-cua")
        #expect(state.isFlying("keo-cua"))
    }

    @Test func progressSavedBeforePoemsExistedStillOpens() throws {
        let old = Data(#"{"schemaVersion":1,"completedLessons":{"stage-1-1":3}}"#.utf8)
        let state = try JSONDecoder().decode(ProgressState.self, from: old)
        #expect(state.poemWays.isEmpty)
        #expect(state.completedLessons["stage-1-1"] == 3)
    }

    @Test func oneUnknownWayDoesNotLoseTheFile() throws {
        let newer = Data(#"{"schemaVersion":1,"completedLessons":{"stage-1-1":3},"poemWays":{"nu-na":["nghe","hat"]}}"#.utf8)
        let state = try JSONDecoder().decode(ProgressState.self, from: newer)
        #expect(state.completedLessons["stage-1-1"] == 3)
    }

    @Test func todayHasOnePoem() throws {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = try #require(TimeZone(identifier: "Asia/Ho_Chi_Minh"))
        let day = { (d: Int, h: Int) in calendar.date(from: DateComponents(year: 2026, month: 12, day: d, hour: h))! }
        let poems = catalog.poems.filter { $0.band == .threeToFour }
        var state = ProgressState()
        let morning = try #require(state.poemOfTheDay(from: poems, on: day(24, 0), calendar: calendar))
        #expect(state.poemOfTheDay(from: poems, on: day(24, 23), calendar: calendar) == morning)
        #expect(state.poemOfTheDay(from: poems, on: day(25, 7), calendar: calendar) != morning)
        for way in PoemWay.allCases { state.finish(way, of: morning.id) }
        #expect(state.poemOfTheDay(from: poems, on: day(24, 9), calendar: calendar) != morning)
    }

    @Test func theVoicePointsAtTheTiengBeingRead() throws {
        let json = Data(#"[{"kind":"line","number":1,"start":0.1,"end":1.1},{"kind":"line","number":2,"start":1.5,"end":2.5}]"#.utf8)
        let timings = try JSONDecoder().decode([ClipTiming].self, from: json)
        let spot = { VoiceSpot.at($0, timings: timings, wordCounts: [4, 4]) }
        #expect(spot(0) == nil)
        #expect(spot(0.65) == VoiceSpot(line: 0, word: 2))
        #expect(spot(1.3) == VoiceSpot(line: 0, word: 3))
        #expect(spot(1.6) == VoiceSpot(line: 1, word: 0))
    }
}
