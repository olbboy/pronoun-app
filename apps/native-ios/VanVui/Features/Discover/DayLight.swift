import SwiftUI
import simd

/// The light of one moment in the village: sky colours and the key light, blended between key frames.
struct DayLight {
    struct RGB {
        var v: SIMD3<Float>
        init(_ r: Float, _ g: Float, _ b: Float) { v = [r, g, b] }
        var color: Color { Color(red: Double(v.x), green: Double(v.y), blue: Double(v.z)) }
    }

    let skyTop: RGB
    let skyBottom: RGB
    let sun: RGB
    let sunIntensity: Float
    /// Sun position as azimuth and elevation in radians.
    let azimuth: Float
    let elevation: Float
    /// 0 in daylight, 1 in the dark: drives lanterns and stars.
    let night: Double
    let ambient: Float
    let name: String

    private struct Key {
        let at: Double
        let top, bottom, sun: RGB
        let intensity, azimuth, elevation: Float
        let night: Double
        let ambient: Float
        let name: String
    }

    private static let keys: [Key] = [
        Key(at: 0.00, top: RGB(0.45, 0.55, 0.80), bottom: RGB(1.00, 0.79, 0.68), sun: RGB(1.0, 0.72, 0.55),
            intensity: 2600, azimuth: -1.1, elevation: 0.30, night: 0.15, ambient: -0.3, name: "Sáng sớm"),
        Key(at: 0.34, top: RGB(0.36, 0.66, 0.93), bottom: RGB(0.82, 0.93, 0.98), sun: RGB(1.0, 0.97, 0.92),
            intensity: 4200, azimuth: -0.2, elevation: 1.05, night: 0.0, ambient: 0.1, name: "Buổi trưa"),
        Key(at: 0.68, top: RGB(0.42, 0.38, 0.64), bottom: RGB(1.00, 0.63, 0.38), sun: RGB(1.0, 0.55, 0.25),
            intensity: 3400, azimuth: 0.9, elevation: 0.34, night: 0.35, ambient: -0.5, name: "Chiều tà"),
        Key(at: 1.00, top: RGB(0.04, 0.06, 0.18), bottom: RGB(0.16, 0.21, 0.42), sun: RGB(0.50, 0.64, 1.0),
            intensity: 1100, azimuth: 0.5, elevation: 0.85, night: 1.0, ambient: -1.7, name: "Đêm trăng"),
    ]

    init(hour: Double) {
        let h = min(1, max(0, hour))
        let upper = Self.keys.firstIndex { $0.at >= h } ?? Self.keys.count - 1
        let b = Self.keys[upper]
        let a = Self.keys[max(0, upper - 1)]
        let t = b.at > a.at ? Float((h - a.at) / (b.at - a.at)) : 1
        func mix(_ x: Float, _ y: Float) -> Float { x + (y - x) * t }
        func rgb(_ x: RGB, _ y: RGB) -> RGB { RGB(mix(x.v.x, y.v.x), mix(x.v.y, y.v.y), mix(x.v.z, y.v.z)) }
        skyTop = rgb(a.top, b.top)
        skyBottom = rgb(a.bottom, b.bottom)
        sun = rgb(a.sun, b.sun)
        sunIntensity = mix(a.intensity, b.intensity)
        azimuth = mix(a.azimuth, b.azimuth)
        elevation = mix(a.elevation, b.elevation)
        night = a.night + (b.night - a.night) * Double(t)
        ambient = mix(a.ambient, b.ambient)
        name = t < 0.5 ? a.name : b.name
    }
}
