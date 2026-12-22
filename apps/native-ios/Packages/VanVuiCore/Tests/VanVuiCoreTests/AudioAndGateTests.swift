import Foundation
import Testing
@testable import VanVuiCore

/// Reads the real manifest the web app ships, so a renamed clip breaks this test, not the child's lesson.
@Suite("ClipCatalog: every spoken thing resolves to a recorded file")
struct ClipCatalogTests {
    static let repositoryRoot: URL = {
        var url = URL(fileURLWithPath: #filePath)
        for _ in 0..<7 { url.deleteLastPathComponent() }
        return url
    }()

    static let audioRoot = repositoryRoot.appending(path: "apps/web/public/audio")

    func catalog() throws -> ClipCatalog {
        try ClipCatalog(manifestData: Data(contentsOf: Self.audioRoot.appending(path: "manifest.json")))
    }

    @Test func aClipResolvesPerRegion() throws {
        let catalog = try catalog()
        #expect(catalog.relativePath(for: "letters/a", region: .north) == "north/letters/a.mp3")
        #expect(catalog.relativePath(for: "letters/a", region: .south) == "south/letters/a.mp3")
        #expect(catalog.relativePath(for: "khong/co", region: .north) == nil)
        #expect(catalog.clipCount == 457)
    }

    @Test func everyListedClipExistsOnDisk() throws {
        let catalog = try catalog()
        for region in VoiceRegion.allCases {
            for key in catalog.keys {
                let path = try #require(catalog.relativePath(for: key, region: region))
                #expect(FileManager.default.fileExists(atPath: Self.audioRoot.appending(path: path).path), "\(path)")
            }
        }
    }

    @Test func durationsAndStoryTimingsAreAvailable() throws {
        let catalog = try catalog()
        let duration = try #require(catalog.duration(of: "letters/a", region: .north))
        #expect(duration > 0.3 && duration < 2)
        let timings = catalog.timings(of: "ethics/dd-01", region: .south)
        #expect(timings.first?.kind == "title")
        #expect(timings.count >= 3)
        #expect(zip(timings, timings.dropFirst()).allSatisfy { $0.end <= $1.start })
    }

    /// A child who cannot read yet depends on hearing what to do.
    @Test func everyInstructionIsRecordedInBothRegions() throws {
        let catalog = try catalog()
        for line in GuideLine.allCases {
            for region in VoiceRegion.allCases {
                #expect(catalog.relativePath(for: line.clipKey, region: region) != nil, "\(line) \(region)")
            }
            #expect(ClipCatalog.role(of: line.clipKey) == .teacher)
        }
    }

    @Test func praiseIsSpokenByTheBuddyVoice() {
        #expect(ClipCatalog.role(of: "praise/great") == .buddy)
        #expect(ClipCatalog.role(of: "letters/a") == .teacher)
    }

    @Test func everyLetterRimeAndToneOfTheEngineHasAClip() throws {
        let catalog = try catalog()
        let engine = try PhonicsEngine()
        for tone in engine.catalog.tones {
            #expect(catalog.relativePath(for: "tones/\(tone.id.rawValue)", region: .north) != nil, "\(tone.id)")
        }
        for rime in engine.catalog.rimes.prefix(40) {
            let key = try engine.rimeAudioKey(for: rime.rime)
            #expect(catalog.relativePath(for: key, region: .north) != nil, "\(rime.rime) → \(key)")
        }
        for kind in PraiseKind.allCases {
            for key in kind.clipKeys {
                #expect(catalog.relativePath(for: key, region: .south) != nil, "\(key)")
            }
        }
    }
}

@Suite("ParentGate: three digits spelled out in Vietnamese")
struct ParentGateTests {
    struct FixedGenerator: RandomNumberGenerator {
        var values: [UInt64]
        mutating func next() -> UInt64 { values.isEmpty ? 0 : values.removeFirst() }
    }

    @Test func aChallengeShowsWordsAndAcceptsOnlyItsDigits() {
        let challenge = ParentGateChallenge(digits: [0, 8, 6])
        #expect(challenge.prompt == "không · tám · sáu")
        #expect(challenge.accepts([0, 8, 6]))
        #expect(!challenge.accepts([0, 8]))
        #expect(!challenge.accepts([6, 8, 0]))
        #expect(!challenge.accepts([0, 8, 6, 1]))
    }

    @Test func aNewChallengeHasThreeDifferentDigits() {
        var generator = SystemRandomNumberGenerator()
        for _ in 0..<200 {
            let challenge = ParentGateChallenge.make(using: &generator)
            #expect(challenge.digits.count == 3)
            #expect(Set(challenge.digits).count == 3)
            #expect(challenge.digits.allSatisfy { (0...9).contains($0) })
        }
    }

    @Test func aRetryNeverRepeatsTheSameChallenge() {
        var generator = SystemRandomNumberGenerator()
        let first = ParentGateChallenge.make(using: &generator)
        for _ in 0..<50 {
            #expect(ParentGateChallenge.make(using: &generator, differentFrom: first) != first)
        }
    }
}
