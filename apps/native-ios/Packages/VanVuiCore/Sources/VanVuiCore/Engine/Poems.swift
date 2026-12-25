import Foundation

public enum PoemOrigin: String, Decodable, Sendable {
    case dongDao = "dong_dao", caDao = "ca_dao", new
}

public struct PoemWord: Decodable, Hashable, Sendable {
    /// As printed, punctuation included.
    public let text: String
    /// Lower case without punctuation.
    public let said: String
}

/// What is struck in "Gõ nhịp": the drum at three, a wood block from four, a hand gong from five.
public enum PoemInstrument: String, Decodable, Sendable, CaseIterable {
    case drum = "trong", woodBlock = "mo", gong = "thanh-la"
}

public struct PoemLine: Decodable, Hashable, Sendable {
    public let text: String
    public let words: [PoemWord]
    /// Number of tiếng in each beat; adds up to the number of words.
    public let beats: [Int]
    /// What to strike on each beat, in order.
    public let strokes: [PoemInstrument]
    /// The small picture at the head of the line, for a child who cannot read yet.
    public let picture: String

    /// How many tiếng come before the end of a beat that lies nearest the middle: where a long line breaks.
    public var breath: Int {
        var sum = 0
        let ends = beats.map { size in
            sum += size
            return sum
        }
        return ends.min { abs(2 * $0 - words.count) < abs(2 * $1 - words.count) } ?? words.count
    }

    /// The words of each beat, in order.
    public var beatGroups: [[PoemWord]] {
        var rest = words[...]
        return beats.map { size in
            defer { rest = rest.dropFirst(size) }
            return Array(rest.prefix(size))
        }
    }
}

/// A tiếng that hides in "Nhớ thơ". Only the answer rhymes with the echo, the tiếng heard before it.
public struct PoemGap: Decodable, Hashable, Sendable {
    public struct Spot: Decodable, Hashable, Sendable {
        public let line: Int
        public let word: Int
    }

    public let line: Int
    public let word: Int
    public let answer: String
    public let echo: Spot
    public let options: [String]
    /// What the teacher says: the poem up to the hidden tiếng, then one part for each option.
    public let ask: [String]
}

/// One recording: what is said, line by line, so the screen can follow the voice.
public struct PoemClip: Decodable, Hashable, Sendable {
    public let key: String
    public let lines: [String]
}

public struct Poem: Decodable, Hashable, Sendable, Identifiable {
    public let id: String
    public let title: String
    public let band: AgeBand
    public let origin: PoemOrigin
    public let source: String
    public let illustrationKey: String
    /// Which part of the square painting a lower frame keeps: 0 its top, 1 its foot.
    public let artFocus: Double
    public let audioKey: String
    public let lines: [PoemLine]
    public let gaps: [PoemGap]
    /// The thing a tiếng hides behind in "Nhớ thơ", such as a lotus leaf.
    public let hideout: String
    /// How a grown-up plays the poem with the child, in movements.
    public let play: String
    /// One open question to talk about after reading.
    public let talk: String

    public var reading: PoemClip { PoemClip(key: audioKey, lines: lines.map(\.text)) }
    public func question(_ index: Int) -> PoemClip { PoemClip(key: "\(audioKey)-gap-\(index + 1)", lines: gaps[index].ask) }
    public var playing: PoemClip { PoemClip(key: "\(audioKey)-play", lines: [play]) }
    public var talking: PoemClip { PoemClip(key: "\(audioKey)-talk", lines: [talk]) }
}

/// The poems of one age, named after a kindergarten class.
public struct PoemBed: Decodable, Hashable, Sendable, Identifiable {
    public let band: AgeBand
    public let name: String
    public let ages: String
    public let why: String
    public var id: AgeBand { band }
}

public struct OldPoemBook: Decodable, Hashable, Sendable {
    public let title: String
    /// nil when the source page names none.
    public let author: String?
    public let publisher: String
    public let year: Int
}

/// The three ways to play a poem. Each one finished ties a bow on the tail of its kite.
public enum PoemWay: String, Codable, CaseIterable, Sendable {
    case nghe, nhip, nho
}

extension ProgressState {
    public func ways(of poemId: String) -> Set<PoemWay> { Set(poemWays[poemId] ?? []) }

    public mutating func finish(_ way: PoemWay, of poemId: String) {
        guard !ways(of: poemId).contains(way) else { return }
        poemWays[poemId, default: []].append(way)
    }

    /// A kite flies high, with a golden rim, once all three bows are tied.
    public func isFlying(_ poemId: String) -> Bool { ways(of: poemId).count == PoemWay.allCases.count }

    /// The poem to offer today: the same one all day, and one not finished yet if there is any.
    public func poemOfTheDay(from poems: [Poem], on date: Date, calendar: Calendar = .current) -> Poem? {
        let open = poems.filter { !isFlying($0.id) }
        let choice = open.isEmpty ? poems : open
        guard !choice.isEmpty else { return nil }
        let start = calendar.startOfDay(for: date)
        let day = calendar.dateComponents([.day], from: calendar.startOfDay(for: Date(timeIntervalSince1970: 0)), to: start).day ?? 0
        return choice[((day % choice.count) + choice.count) % choice.count]
    }
}

/// Where the voice is in a clip.
public struct VoiceSpot: Hashable, Sendable {
    public let line: Int
    public let word: Int

    public init(line: Int, word: Int) {
        self.line = line
        self.word = word
    }

    /// The line and tiếng being read at `second`, from the start and end of each line in the recording.
    public static func at(_ second: Double, timings: [ClipTiming], wordCounts: [Int]) -> VoiceSpot? {
        guard let timing = timings.last(where: { second >= $0.start }), wordCounts.indices.contains(timing.number - 1) else { return nil }
        let part = min(0.999, (second - timing.start) / max(0.01, timing.end - timing.start))
        return VoiceSpot(line: timing.number - 1, word: Int(part * Double(wordCounts[timing.number - 1])))
    }
}
