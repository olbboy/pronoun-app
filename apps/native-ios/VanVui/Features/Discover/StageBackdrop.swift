import SwiftUI

/// What stands behind the 3D view: a workshop wall, a sunset sea or the village sky.
struct StageBackdrop: View {
    let kind: Exhibit.Kind
    let hour: Double
    let active: Bool

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 24.0, paused: !active || reduceMotion)) { timeline in
            let time = reduceMotion ? 0 : timeline.date.timeIntervalSinceReferenceDate
            ZStack {
                switch kind {
                case .pavilion: EmptyView()
                case .ship: painting("s3-scene", horizon: 0.62)
                default: painting("s2-scene", horizon: 0.5)
                }
                Canvas { context, size in
                    switch kind {
                    case .ship: break
                    case .pavilion: drawSky(&context, size, time)
                    default: drawDust(&context, size, time)
                    }
                }
            }
        }
        .accessibilityHidden(true)
    }

    private func fill(_ context: inout GraphicsContext, _ size: CGSize, _ colors: [Color]) {
        context.fill(Path(CGRect(origin: .zero, size: size)), with: .linearGradient(
            Gradient(colors: colors), startPoint: .zero, endPoint: CGPoint(x: 0, y: size.height)))
    }

    private func glow(_ context: inout GraphicsContext, _ center: CGPoint, _ radius: CGFloat, _ color: Color) {
        let rect = CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2)
        context.fill(Path(ellipseIn: rect), with: .radialGradient(
            Gradient(colors: [color, color.opacity(0)]), center: center, startRadius: 0, endRadius: radius))
    }

    /// Stable pseudo-random in 0…1 so particles keep their place between frames.
    private func noise(_ index: Int, _ salt: Double) -> Double {
        let value = sin(Double(index) * 12.9898 + salt) * 43758.5453
        return value - value.rounded(.down)
    }

    /// The room of the pop-up paintings, enlarged so its horizon sits a little above the middle of the stage.
    private func painting(_ name: String, horizon: CGFloat) -> some View {
        GeometryReader { proxy in
            let height = max(proxy.size.height * 1.45, proxy.size.width * 9 / 16)
            if let image = ImageStore.image("parallax/\(name).webp", maxPixel: 1600) {
                Image(uiImage: image)
                    .resizable()
                    .frame(width: height * 16 / 9, height: height)
                    .position(x: proxy.size.width / 2, y: proxy.size.height * 0.46 + height * (0.5 - horizon))
            }
        }
        .clipped()
    }

    private func drawDust(_ context: inout GraphicsContext, _ size: CGSize, _ time: Double) {
        for i in 0..<22 {
            let speed = 0.008 + 0.016 * noise(i, 3)
            let y = (noise(i, 5) - time * speed).truncatingRemainder(dividingBy: 1)
            let point = CGPoint(x: noise(i, 7) * size.width + sin(time * 0.5 + Double(i)) * 10, y: (y < 0 ? y + 1 : y) * size.height)
            glow(&context, point, 2 + 4 * noise(i, 9), .white.opacity(0.3 + 0.4 * noise(i, 11)))
        }
    }

    private func drawSky(_ context: inout GraphicsContext, _ size: CGSize, _ time: Double) {
        let sky = DayLight(hour: hour)
        fill(&context, size, [sky.skyTop.color, sky.skyBottom.color])
        if sky.night > 0.05 {
            for i in 0..<60 {
                let point = CGPoint(x: noise(i, 21) * size.width, y: noise(i, 23) * size.height * 0.62)
                let twinkle = 0.55 + 0.45 * sin(time * 2 + Double(i))
                glow(&context, point, 1.6 + 2 * noise(i, 25), .white.opacity(sky.night * twinkle))
            }
        }
        // The sun crosses the sky with the slider; the moon takes over at night.
        let t = min(1, hour / 0.82)
        let sun = CGPoint(x: size.width * (0.08 + 0.84 * t), y: size.height * (0.5 - 0.38 * sin(t * .pi)))
        if hour < 0.86 {
            glow(&context, sun, 90, Color(red: 1, green: 0.85, blue: 0.45).opacity(0.8))
            context.fill(Path(ellipseIn: CGRect(x: sun.x - 24, y: sun.y - 24, width: 48, height: 48)), with: .color(Color(red: 1, green: 0.92, blue: 0.62)))
        }
        if sky.night > 0.2 {
            let moon = CGPoint(x: size.width * 0.82, y: size.height * 0.16)
            glow(&context, moon, 70, .white.opacity(0.35 * sky.night))
            context.fill(Path(ellipseIn: CGRect(x: moon.x - 22, y: moon.y - 22, width: 44, height: 44)), with: .color(Color(red: 0.98, green: 0.96, blue: 0.85).opacity(sky.night)))
        }
        for i in 0..<12 where sky.night > 0.45 {
            let x = noise(i, 31) * size.width + sin(time * 0.6 + Double(i)) * 22
            let y = size.height * (0.55 + 0.4 * noise(i, 33)) + cos(time * 0.8 + Double(i) * 2) * 14
            glow(&context, CGPoint(x: x, y: y), 9, Color(red: 0.85, green: 1, blue: 0.45).opacity(sky.night * (0.5 + 0.5 * sin(time * 3 + Double(i) * 4))))
        }
    }
}

/// Draggable sun: the child turns morning into night.
struct SunSlider: View {
    @Binding var hour: Double
    @Environment(AppModel.self) private var model

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "sunrise.fill").foregroundStyle(Palette.honey)
            GeometryReader { proxy in
                let knob: CGFloat = 56
                let travel = max(1, proxy.size.width - knob)
                ZStack(alignment: .leading) {
                    Capsule()
                        .fill(LinearGradient(colors: [Color(red: 1, green: 0.76, blue: 0.55), Color(red: 0.55, green: 0.8, blue: 0.97), Color(red: 0.96, green: 0.56, blue: 0.35), Color(red: 0.16, green: 0.18, blue: 0.4)], startPoint: .leading, endPoint: .trailing))
                        .frame(height: 14)
                    Image(systemName: hour > 0.8 ? "moon.stars.fill" : "sun.max.fill")
                        .font(.system(size: 26, weight: .bold))
                        .foregroundStyle(hour > 0.8 ? Palette.oceanInk : Palette.honeyInk)
                        .frame(width: knob, height: knob)
                        .background(Circle().fill(hour > 0.8 ? Palette.oceanSoft : Palette.honeySoft))
                        .overlay(Circle().strokeBorder(.white, lineWidth: 3))
                        .shadow(color: .black.opacity(0.3), radius: 6, y: 3)
                        .offset(x: travel * hour)
                }
                .frame(maxHeight: .infinity)
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance: 0).onChanged { drag in
                    hour = min(1, max(0, (drag.location.x - knob / 2) / travel))
                }.onEnded { _ in model.haptics.tick() })
            }
            .frame(height: 56)
            Image(systemName: "moon.fill").foregroundStyle(.white)
        }
        .font(.system(size: 20, weight: .bold))
        .padding(.horizontal, 16)
        .padding(.vertical, 6)
        .background(Capsule().fill(.black.opacity(0.32)))
        .frame(maxWidth: 480)
        .accessibilityElement()
        .accessibilityLabel("Mặt trời, giờ trong ngày")
        .accessibilityValue(DayLight(hour: hour).name)
        .accessibilityAdjustableAction { direction in
            hour = min(1, max(0, hour + (direction == .increment ? 0.2 : -0.2)))
        }
    }
}
