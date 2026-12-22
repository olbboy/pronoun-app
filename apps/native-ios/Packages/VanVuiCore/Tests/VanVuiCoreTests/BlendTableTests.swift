import Foundation
import Testing
@testable import VanVuiCore

@Suite("BlendTable: one voice from the rime to the whole tiếng")
struct BlendTableTests {
    let engine: PhonicsEngine
    let table: BlendTable

    init() throws {
        engine = try PhonicsEngine()
        table = try BlendTable(tableData: Data(contentsOf: SpokenLineTests.linesRoot.appending(path: "blends.json")))
    }

    private var onsets: [String?] {
        [nil] + engine.catalog.letters.filter { $0.role == .consonant }.map(\.letter) + engine.catalog.digraphs.map(\.digraph)
    }

    /// The fault this table exists for: a rime in the teacher's voice, its tiếng in the system's.
    @Test func everyTiếngOnOfferIsSpelledByTheTeacher() throws {
        let lines = try SpokenLineIndex(indexData: Data(contentsOf: SpokenLineTests.linesRoot.appending(path: "lines.json")))
        let clips = try ClipCatalog(manifestData: Data(contentsOf: ClipCatalogTests.repositoryRoot.appending(path: "apps/web/public/audio/manifest.json")))
        var offered = 0
        for onset in onsets {
            for rime in engine.catalog.rimes.map(\.rime) where table.offers(rime: rime, with: onset) {
                for tone in ToneId.allCases where table.offers(.init(onset: onset, rime: rime, tone: tone)) {
                    guard case let .valid(word, spelling, _) = try engine.blend(onset: onset, rime: rime, tone: tone) else {
                        Issue.record("\(onset ?? "")+\(rime)+\(tone) makes no tiếng")
                        continue
                    }
                    offered += 1
                    for region in VoiceRegion.allCases {
                        let clip = try engine.spellAudioKey(forWord: word).flatMap { clips.relativePath(for: $0, region: region) }
                        #expect(clip != nil || lines.relativePath(for: spelling.ttsText, region: region) != nil, "\(word)")
                    }
                }
            }
        }
        #expect(offered > 2000)
    }

    @Test func everyOnsetOffersTiếng() {
        #expect(onsets.allSatisfy { table.offers(onset: $0) })
    }

    @Test func almostEveryRimeCanBeReached() {
        let missing = engine.catalog.rimes.map(\.rime).filter { rime in !onsets.contains { table.offers(rime: rime, with: $0) } }
        #expect(missing == ["oao", "oăm"])
    }

    @Test func aPickWithoutARecordingMovesToTheNearestOneThatHasIt() {
        let rimes = engine.catalog.rimes.map(\.rime)
        for onset in onsets {
            for rime in rimes {
                let settled = table.settled(.init(onset: onset, rime: rime, tone: .nga), rimes: rimes)
                #expect(table.offers(settled))
                #expect(settled.onset == onset)
                if table.offers(rime: rime, with: onset) { #expect(settled.rime == rime) }
            }
        }
        let known = BlendTable.Pick(onset: "b", rime: "a", tone: .huyen)
        #expect(table.settled(known, rimes: rimes) == known)
    }
}
