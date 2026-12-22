import RealityKit
import UIKit

/// Textures painted at run time, so the stage needs no extra asset files.
enum StageArt {
    private static func image(_ size: CGSize, draw: (CGContext) -> Void) -> CGImage? {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { draw($0.cgContext) }.cgImage
    }

    /// The colours of the picture books, by the name each surface was given in Blender.
    private static let paints: [String: SIMD3<Float>] = [
        "LacquerRed": [0.93, 0.36, 0.27], "SilkRed": [0.95, 0.42, 0.36], "RoofTiles": [0.90, 0.47, 0.33],
        "AmberLacquer": [1.0, 0.76, 0.30], "GoldTrim": [0.97, 0.78, 0.38], "Brass": [0.90, 0.69, 0.35],
        "TealLacquer": [0.38, 0.72, 0.84], "SilkTeal": [0.45, 0.78, 0.76], "WaterPond": [0.50, 0.79, 0.84],
        "JadeLacquer": [0.44, 0.77, 0.54], "GrassMoss": [0.60, 0.79, 0.44], "StoneMoss": [0.74, 0.76, 0.68],
        "Teak": [0.80, 0.57, 0.37], "DarkWood": [0.60, 0.41, 0.29], "Bamboo": [0.93, 0.80, 0.52], "Rope": [0.80, 0.68, 0.48],
        "SailCanvas": [1.0, 0.95, 0.83], "Parchment": [1.0, 0.95, 0.83],
        "BlossomPink": [0.98, 0.68, 0.74], "BlossomLight": [1.0, 0.86, 0.88], "LanternGlow": [1.0, 0.86, 0.48],
    ]

    /// Repaints a model in matte gouache, so the toys look like they stepped out of the watercolours:
    /// no metal, no lacquer shine, and an uneven wash of pigment instead of photographic grain.
    static func paint(_ model: Entity, wash: TextureResource) {
        if var part = model.components[ModelComponent.self] {
            part.materials = part.materials.map { surface in
                guard var material = surface as? PhysicallyBasedMaterial,
                      let color = paints.first(where: { material.name?.contains($0.key) == true })?.value else { return surface }
                material.baseColor = .init(tint: UIColor(color), texture: .init(wash))
                material.normal = .init()
                material.ambientOcclusion = .init()
                material.roughness = 0.95
                material.metallic = 0.0
                material.specular = 0.15
                material.clearcoat = 0.0
                return material
            }
            model.components.set(part)
        }
        model.children.forEach { paint($0, wash: wash) }
    }

    /// Near-white paper with soft blooms of pigment and brush streaks; it is tinted by each paint.
    static func wash() async -> TextureResource? {
        let size = CGSize(width: 512, height: 512)
        var random = SystemRandomNumberGenerator()
        let picture = image(size) { context in
            UIColor(white: 0.95, alpha: 1).setFill()
            context.fill(CGRect(origin: .zero, size: size))
            let space = CGColorSpaceCreateDeviceRGB()
            for index in 0..<46 {
                let shade: CGFloat = index % 2 == 0 ? 1 : 0.62
                let tones = [UIColor(white: shade, alpha: 0.16).cgColor, UIColor(white: shade, alpha: 0).cgColor]
                guard let bloom = CGGradient(colorsSpace: space, colors: tones as CFArray, locations: [0.2, 1]) else { continue }
                let center = CGPoint(x: .random(in: 0...512, using: &random), y: .random(in: 0...512, using: &random))
                context.drawRadialGradient(bloom, startCenter: center, startRadius: 0, endCenter: center,
                                           endRadius: .random(in: 40...150, using: &random), options: [])
            }
            for index in 0..<150 {
                let start = CGPoint(x: .random(in: -60...512, using: &random), y: .random(in: 0...512, using: &random))
                let stroke = UIBezierPath()
                stroke.move(to: start)
                stroke.addQuadCurve(to: CGPoint(x: start.x + .random(in: 60...220, using: &random), y: start.y + .random(in: -10...10, using: &random)),
                                    controlPoint: CGPoint(x: start.x + 60, y: start.y + .random(in: -12...12, using: &random)))
                UIColor(white: index % 2 == 0 ? 1 : 0.55, alpha: 0.09).setStroke()
                stroke.lineWidth = .random(in: 1...7, using: &random)
                stroke.stroke()
            }
        }
        guard let picture else { return nil }
        return try? await TextureResource(image: picture, options: .init(semantic: .color))
    }

    /// Soft daylight in equirectangular form, brightest above: a painted thing needs light, not reflections.
    static func environment() -> CGImage? {
        let size = CGSize(width: 256, height: 128)
        return image(size) { context in
            let sky = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [
                UIColor(red: 1.0, green: 0.98, blue: 0.94, alpha: 1).cgColor,
                UIColor(red: 0.96, green: 0.90, blue: 0.82, alpha: 1).cgColor,
                UIColor(red: 0.74, green: 0.64, blue: 0.55, alpha: 1).cgColor,
            ] as CFArray, locations: [0, 0.5, 1])
            if let sky { context.drawLinearGradient(sky, start: .zero, end: CGPoint(x: 0, y: size.height), options: []) }
        }
    }
}
