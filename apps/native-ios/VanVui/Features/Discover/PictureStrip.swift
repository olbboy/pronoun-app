import SwiftUI

struct StripCard: Identifiable {
    let id: Int
    let title: String
    /// Read by VoiceOver.
    let label: String
}

/// One row of picture cards under a stage. All three corners of Khám phá choose with it, so a child
/// who cannot read yet picks by picture and learns one gesture only.
struct PictureStrip<Picture: View>: View {
    let cards: [StripCard]
    let selection: Int
    var accent: Accent = .honey
    /// Two columns in a side panel instead of a row under the stage.
    var panel = false
    let onPick: (Int) -> Void
    @ViewBuilder let picture: (Int) -> Picture

    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    private var roomy: Bool { horizontalSize == .regular && verticalSize == .regular }

    var body: some View {
        if panel {
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible())], spacing: 10) {
                ForEach(cards) { card($0, width: nil) }
            }
            .padding(.bottom, 6)
        } else {
            ScrollViewReader { reader in
                ScrollView(.horizontal) {
                    HStack(spacing: 10) {
                        ForEach(cards) { card($0, width: roomy ? 150 : 100) }
                    }
                    .padding(.horizontal, 4)
                    .padding(.top, 4)
                    .padding(.bottom, 10)
                }
                .scrollIndicators(.hidden)
                .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
                .defaultScrollAnchor(.center, for: .alignment)
                .fixedSize(horizontal: false, vertical: true)
                .onAppear { reader.scrollTo(selection, anchor: .center) }
                .onChange(of: selection) { withAnimation(.snappy18) { reader.scrollTo(selection, anchor: .center) } }
            }
        }
    }

    private func card(_ card: StripCard, width: CGFloat?) -> some View {
        let selected = card.id == selection
        return Button {
            onPick(card.id)
        } label: {
            VStack(spacing: 4) {
                Color.clear
                    .frame(height: roomy ? 84 : panel ? 48 : 54)
                    .overlay { picture(card.id) }
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .accessibilityHidden(true)
                Text(card.title)
                    .font(.display(roomy ? 18 : 14, .heavy, relativeTo: .footnote))
                    .foregroundStyle(selected ? accent.ink : Palette.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            .padding(6)
            .frame(width: width)
            .frame(maxWidth: width == nil ? .infinity : nil)
            .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(selected ? accent.soft : Palette.card))
            .overlay(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).strokeBorder(selected ? accent.fill : Palette.border, lineWidth: selected ? 3 : 1.5))
            .craftShadow(.small)
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel(card.label)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

/// A picture from the bundle, cropped to fill its frame.
struct StripPicture: View {
    let path: String

    var body: some View {
        if let image = ImageStore.image(path, maxPixel: 360) {
            Image(uiImage: image).resizable().aspectRatio(contentMode: .fill)
        } else {
            Palette.muted
        }
    }
}
