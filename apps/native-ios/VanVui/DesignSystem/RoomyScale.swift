import SwiftUI

/// Lays a screen out at the size it was composed for and enlarges the result to fill a roomy
/// display, so an iPad shows big letters and big tiles instead of a phone layout in a sea of paper.
/// Only where both size classes are regular; everywhere else it does nothing.
private struct RoomyScale: ViewModifier {
    let base: CGSize
    let limit: CGFloat
    @Environment(\.horizontalSizeClass) private var horizontalSize
    @Environment(\.verticalSizeClass) private var verticalSize

    func body(content: Content) -> some View {
        GeometryReader { proxy in
            let roomy = horizontalSize == .regular && verticalSize == .regular
            let scale = roomy ? max(1, min(limit, proxy.size.width / base.width, proxy.size.height / base.height)) : 1
            content
                .frame(width: proxy.size.width / scale, height: proxy.size.height / scale)
                .scaleEffect(scale)
                .frame(width: proxy.size.width, height: proxy.size.height)
        }
    }
}

extension View {
    func roomyScale(base: CGSize = CGSize(width: 560, height: 660), limit: CGFloat = 1.5) -> some View {
        modifier(RoomyScale(base: base, limit: limit))
    }
}
