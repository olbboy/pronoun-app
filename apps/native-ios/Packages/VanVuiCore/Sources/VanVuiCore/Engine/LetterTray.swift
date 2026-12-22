/// Letters laid out one short row at a time, so a small child only ever chooses among a few.
/// Groups follow one another; a row never mixes two of them.
public struct LetterTray: Sendable {
    public struct Page: Sendable {
        public let group: Int
        public let items: [String]
    }

    public let pages: [Page]

    public init(groups: [[String]], perPage: Int) {
        let size = max(1, perPage)
        pages = groups.enumerated().flatMap { group, items in
            stride(from: 0, to: items.count, by: size).map { start in
                Page(group: group, items: Array(items[start..<min(start + size, items.count)]))
            }
        }
    }

    public func page(holding item: String) -> Int {
        pages.firstIndex { $0.items.contains(item) } ?? 0
    }

    public func firstPage(ofGroup group: Int) -> Int {
        pages.firstIndex { $0.group == group } ?? 0
    }

    /// Which row of its group a page is, and how many rows that group has.
    public func place(of page: Int) -> (index: Int, count: Int) {
        guard pages.indices.contains(page) else { return (0, 0) }
        let group = pages[page].group
        return (page - firstPage(ofGroup: group), pages.count { $0.group == group })
    }
}

/// How the 153 rimes are filed, the easy ones first.
public enum RimeGroup: String, CaseIterable, Identifiable, Sendable {
    case easy = "Dễ trước"
    case offglide = "i · y · o · u"
    case nasalShort = "n · m"
    case nasalLong = "ng · nh"
    case checked = "c · ch · p · t"
    case diphthong = "Vần đôi"
    case glide = "oa · uê · uy"
    case rare = "Hiếm gặp"

    public var id: String { rawValue }

    public func contains(_ rime: RimeEntry) -> Bool {
        let rare = rime.isRare ?? false
        switch self {
        case .easy: return rime.stage <= 2
        case .offglide: return rime.family == "coda" && rime.codaGroup == "offglide"
        case .nasalShort: return rime.family == "coda" && rime.codaGroup == "nasal_nm"
        case .nasalLong: return rime.family == "coda" && rime.codaGroup == "nasal_ngnh"
        case .checked: return rime.family == "coda" && rime.codaGroup == "checked"
        case .diphthong: return rime.family == "diphthong" && !rare
        case .glide: return rime.family == "glide" && !rare
        case .rare: return rare
        }
    }
}
