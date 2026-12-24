import ImageIO
import MetalKit
import SwiftUI

/// One painting and its data maps, decoded to raw pixels off the main thread.
nonisolated struct RelightPlate: Sendable {
    struct Pixels: Sendable {
        let width: Int
        let height: Int
        let bytes: [UInt8]
    }

    /// Painting, normal, depth, roughness.
    let layers: [Pixels]

    @concurrent
    static func load(_ name: String) async -> RelightPlate? {
        let folder = Bundle.main.bundleURL.appending(path: "relight")
        let layers = ["", "-normal", "-depth", "-roughness"].compactMap { suffix -> Pixels? in
            let url = folder.appending(path: "diorama-\(name)\(suffix).webp")
            // The maps are smooth; half the pixels are plenty and save memory.
            return decode(url, maxPixel: suffix.isEmpty ? 1600 : 960)
        }
        return layers.count == 4 ? RelightPlate(layers: layers) : nil
    }

    static func decode(_ url: URL, maxPixel: Int) -> Pixels? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixel,
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary).flatMap(pixels)
    }

    /// Draws into an sRGB buffer so the stored numbers reach the shader unchanged.
    private static func pixels(_ image: CGImage) -> Pixels? {
        let width = image.width, height = image.height
        guard let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        var bytes = [UInt8](repeating: 0, count: width * height * 4)
        let drawn = bytes.withUnsafeMutableBytes { raw -> Bool in
            guard let context = CGContext(data: raw.baseAddress, width: width, height: height, bitsPerComponent: 8,
                                          bytesPerRow: width * 4, space: space,
                                          bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        return drawn ? Pixels(width: width, height: height, bytes: bytes) : nil
    }
}

/// Matches `Light` in the shader source.
nonisolated struct RelightUniforms: Equatable {
    var lampColor: SIMD4<Float>
    var ambient: SIMD4<Float>
    var lamp: SIMD2<Float>
    var lean: SIMD2<Float>
    var size: SIMD2<Float>
    var reach: Float
    var height: Float
    var debugMap: Float
}

/// Device, compiled pipeline and textures of the painting on screen.
/// It only draws when something changes, so a still picture costs nothing.
final class RelightRenderer: NSObject, MTKViewDelegate {
    let device: any MTLDevice
    private let queue: any MTLCommandQueue
    private let pipeline: any MTLRenderPipelineState
    private var textures: [any MTLTexture] = []
    var uniforms: RelightUniforms?

    private init(device: any MTLDevice, queue: any MTLCommandQueue, pipeline: any MTLRenderPipelineState) {
        self.device = device
        self.queue = queue
        self.pipeline = pipeline
    }

    static func make() async -> RelightRenderer? {
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue() else { return nil }
        do {
            let library = try await device.makeLibrary(source: RelightShader.source, options: nil)
            let descriptor = MTLRenderPipelineDescriptor()
            descriptor.vertexFunction = library.makeFunction(name: "relightVertex")
            descriptor.fragmentFunction = library.makeFunction(name: "relightFragment")
            descriptor.colorAttachments[0].pixelFormat = .bgra8Unorm
            let pipeline = try await device.makeRenderPipelineState(descriptor: descriptor)
            return RelightRenderer(device: device, queue: queue, pipeline: pipeline)
        } catch {
            print("Relight shader failed: \(error)")
            return nil
        }
    }

    func load(_ plate: RelightPlate) -> Bool {
        textures = plate.layers.compactMap { layer in
            let descriptor = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm, width: layer.width, height: layer.height, mipmapped: false)
            guard let texture = device.makeTexture(descriptor: descriptor) else { return nil }
            layer.bytes.withUnsafeBytes { raw in
                if let base = raw.baseAddress {
                    texture.replace(region: MTLRegionMake2D(0, 0, layer.width, layer.height), mipmapLevel: 0, withBytes: base, bytesPerRow: layer.width * 4)
                }
            }
            return texture
        }
        return textures.count == 4
    }

    func mtkView(_ view: MTKView, drawableSizeWillChange size: CGSize) {
        view.setNeedsDisplay()
    }

    func draw(in view: MTKView) {
        guard textures.count == 4, var uniforms,
              let pass = view.currentRenderPassDescriptor, let drawable = view.currentDrawable,
              let buffer = queue.makeCommandBuffer(),
              let encoder = buffer.makeRenderCommandEncoder(descriptor: pass) else { return }
        encoder.setRenderPipelineState(pipeline)
        encoder.setFragmentBytes(&uniforms, length: MemoryLayout<RelightUniforms>.stride, index: 0)
        for (index, texture) in textures.enumerated() { encoder.setFragmentTexture(texture, index: index) }
        encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
        encoder.endEncoding()
        buffer.present(drawable)
        buffer.commit()
    }
}

struct RelightSurface: UIViewRepresentable {
    let renderer: RelightRenderer
    /// Changes when another painting has been uploaded.
    let plateID: Int
    let uniforms: RelightUniforms

    func makeUIView(context: Context) -> MTKView {
        let view = MTKView(frame: .zero, device: renderer.device)
        view.delegate = renderer
        view.colorPixelFormat = .bgra8Unorm
        view.isPaused = true
        view.enableSetNeedsDisplay = true
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        return view
    }

    func updateUIView(_ view: MTKView, context: Context) {
        renderer.uniforms = uniforms
        view.setNeedsDisplay()
    }
}
