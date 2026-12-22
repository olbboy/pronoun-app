import SwiftUI
import VanVuiCore

/// The letters for whichever slot is open: one row at a time, turned like a page.
struct BlendTray: View {
    let slot: BlendSlot
    let onset: String?
    let rime: String
    let tone: ToneId
    let perPage: Int
    var tileHeight: CGFloat = 84
    let pickOnset: (String?) -> Void
    let pickRime: (String) -> Void
    let pickTone: (ToneId) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var page: Int?

    /// Stands for "no onset" among the onset letters.
    private static let none = "–"

    private var tray: LetterTray {
        let catalog = model.engine.catalog
        let groups: [[String]] = switch slot {
        case .onset:
            [[Self.none] + catalog.letters.filter { $0.role == .consonant }.map(\.letter), catalog.digraphs.map(\.digraph)]
        case .rime:
            RimeGroup.allCases.map { group in catalog.rimes.filter(group.contains).map(\.rime).filter(isOffered) }
        case .tone:
            [catalog.tones.map(\.id).filter(isOffered).map(\.rawValue)]
        }
        // Six tones do not fit across a phone: they come three at a time.
        return LetterTray(groups: groups, perPage: slot == .tone && perPage < 6 ? 3 : perPage)
    }

    private func isOffered(_ rime: String) -> Bool {
        model.blends?.offers(rime: rime, with: onset) ?? true
    }

    /// A tone the rime can never carry stays: the teacher says why.
    private func isOffered(_ tone: ToneId) -> Bool {
        guard let blends = model.blends, !blends.offers(.init(onset: onset, rime: rime, tone: tone)) else { return true }
        if case .invalid = try? model.engine.blend(onset: onset, rime: rime, tone: tone) { return true }
        return false
    }

    private var chosen: String {
        switch slot {
        case .onset: onset ?? Self.none
        case .rime: rime
        case .tone: tone.rawValue
        }
    }

    var body: some View {
        let tray = tray
        let current = min(page ?? tray.page(holding: chosen), tray.pages.count - 1)
        let columns = slot == .tone && perPage < 6 ? 3 : perPage
        VStack(spacing: 10) {
            HStack(spacing: 10) {
                ForEach(tray.pages[current].items, id: \.self) { tile($0, on: current) }
                // A short last row keeps its tiles the same size.
                ForEach(tray.pages[current].items.count..<max(columns, tray.pages[current].items.count), id: \.self) { _ in
                    Color.clear.frame(maxWidth: .infinity, maxHeight: 1)
                }
            }
            .id("\(slot)-\(current)")
            .transition(.opacity)
            HStack(spacing: 8) {
                turn(to: current - 1, in: tray, symbol: "chevron.left", label: "Hàng chữ trước")
                whereabouts(tray, current: current).frame(maxWidth: .infinity)
                turn(to: current + 1, in: tray, symbol: "chevron.right", label: "Hàng chữ sau")
            }
        }
        .padding(12)
        .background(RoundedRectangle(cornerRadius: Metrics.radiusLarge, style: .continuous).fill(slot.accent.soft.opacity(0.7)))
        .contentShape(Rectangle())
        .simultaneousGesture(DragGesture(minimumDistance: 30).onEnded { value in
            guard abs(value.translation.width) > abs(value.translation.height) else { return }
            open(current + (value.translation.width < 0 ? 1 : -1), in: tray)
        })
        .onChange(of: slot) { page = nil }
        .onChange(of: perPage) { page = nil }
        .onChange(of: onset) { if slot != .onset { page = nil } }
    }

    // MARK: Turning the row

    private func open(_ next: Int, in tray: LetterTray) {
        guard tray.pages.indices.contains(next) else { return }
        model.haptics.tick()
        model.audio.tap()
        withAnimation(reduceMotion ? nil : .snappy18) { page = next }
    }

    private func turn(to next: Int, in tray: LetterTray, symbol: String, label: String) -> some View {
        let exists = tray.pages.indices.contains(next)
        return RoundIconButton(systemName: symbol, label: label, accent: exists ? slot.accent : nil) { open(next, in: tray) }
            .disabled(!exists)
            .opacity(exists ? 1 : 0.35)
    }

    /// Dots for the rows of this group. For rimes they are also the way to jump to another family.
    @ViewBuilder private func whereabouts(_ tray: LetterTray, current: Int) -> some View {
        let place = tray.place(of: current)
        let dots = HStack(spacing: 6) {
            ForEach(0..<place.count, id: \.self) { index in
                Circle()
                    .fill(slot.accent.fill.opacity(index == place.index ? 1 : 0.3))
                    .frame(width: index == place.index ? 11 : 7, height: index == place.index ? 11 : 7)
            }
        }
        if slot == .rime {
            Menu {
                ForEach(Array(RimeGroup.allCases.enumerated()).filter { group in tray.pages.contains { $0.group == group.offset } }, id: \.element) { index, group in
                    Button(group.rawValue) { open(tray.firstPage(ofGroup: index), in: tray) }
                }
            } label: {
                VStack(spacing: 5) {
                    Label(RimeGroup.allCases[tray.pages[current].group].rawValue, systemImage: "square.grid.2x2.fill")
                        .font(.display(16, .bold))
                        .foregroundStyle(slot.accent.ink)
                        .lineLimit(1)
                    dots
                }
                .frame(maxWidth: .infinity, minHeight: Metrics.touch)
                .contentShape(Rectangle())
            }
            .accessibilityLabel("Nhóm vần \(RimeGroup.allCases[tray.pages[current].group].rawValue), hàng \(place.index + 1) trên \(place.count)")
        } else {
            dots.accessibilityElement().accessibilityLabel("Hàng \(place.index + 1) trên \(place.count)")
        }
    }

    // MARK: Tiles

    private func tile(_ item: String, on current: Int) -> some View {
        let toneEntry = slot == .tone ? model.engine.catalog.tones.first { $0.id.rawValue == item } : nil
        return Button {
            // Some rimes belong to two families: picking one must not turn the row.
            page = current
            switch slot {
            case .onset: pickOnset(item == Self.none ? nil : item)
            case .rime: pickRime(item)
            case .tone: if let toneEntry { pickTone(toneEntry.id) }
            }
        } label: {
            Group {
                if let toneEntry {
                    VStack(spacing: 2) {
                        ToneCurve(path: toneEntry.contourPath)
                            .stroke(style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                            .frame(width: 46, height: 22)
                        Text((try? model.engine.applyTone(toneEntry.id, to: "a")) ?? "a").font(.display(34, .heavy))
                    }
                } else if item == Self.none {
                    Image(systemName: "circle.slash").font(.system(size: 30, weight: .bold))
                } else {
                    Text(item).font(.display(max(38, tileHeight * 0.42), .heavy))
                }
            }
            .lineLimit(1)
            .minimumScaleFactor(0.45)
            .frame(maxWidth: .infinity)
            .frame(height: tileHeight)
        }
        .buttonStyle(TileButtonStyle(accent: slot.accent, selected: chosen == item, minSize: Metrics.touch, horizontalPadding: 4))
        .accessibilityLabel(toneEntry?.name ?? (item == Self.none ? "Không âm đầu" : "\(slot.title) \(item)"))
        .accessibilityAddTraits(chosen == item ? .isSelected : [])
    }
}
