import Metal
import RealityKit
import UIKit
import simd

/// A faceted, toy-like sea: a small grid whose vertices are rewritten each frame.
final class Sea {
    private struct Vertex {
        var position: SIMD3<Float>
        var normal: SIMD3<Float>
    }

    private static let cells = 34
    private static let radius: Float = 2.6

    let entity = Entity()
    private let mesh: LowLevelMesh
    private var swellStrength: Float = 0
    private var lastTime: Float = -1

    init?(tint: UIColor) {
        let count = Self.cells * Self.cells * 6
        var descriptor = LowLevelMesh.Descriptor()
        descriptor.vertexCapacity = count
        descriptor.indexCapacity = count
        descriptor.indexType = .uint32
        descriptor.vertexAttributes = [
            .init(semantic: .position, format: .float3, offset: 0),
            .init(semantic: .normal, format: .float3, offset: MemoryLayout<SIMD3<Float>>.stride),
        ]
        descriptor.vertexLayouts = [.init(bufferIndex: 0, bufferStride: MemoryLayout<Vertex>.stride)]
        guard let mesh = try? LowLevelMesh(descriptor: descriptor) else { return nil }
        self.mesh = mesh
        mesh.withUnsafeMutableIndices { raw in
            let indices = raw.bindMemory(to: UInt32.self)
            for i in 0..<count { indices[i] = UInt32(i) }
        }
        let r = Self.radius
        mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: count, topology: .triangle,
                                                  bounds: BoundingBox(min: [-r, -0.4, -r], max: [r, 0.4, r]))])
        update(time: 0, still: false)
        guard let resource = try? MeshResource(from: mesh) else { return nil }
        var water = PhysicallyBasedMaterial()
        water.baseColor = .init(tint: tint)
        water.roughness = 0.45
        water.metallic = 0.0
        entity.components.set(ModelComponent(mesh: resource, materials: [water]))
    }

    func swell() { swellStrength = 1 }

    func update(time: Float, still: Bool) {
        if still && lastTime >= 0 { return }
        swellStrength *= 0.985
        lastTime = time
        let n = Self.cells
        let r = Self.radius
        let strength = 1 + swellStrength * 1.8

        func point(_ i: Int, _ j: Int) -> SIMD3<Float> {
            var x = Float(i) / Float(n) * 2 * r - r
            var z = Float(j) / Float(n) * 2 * r - r
            // Pull the square's corners in so the sea reads as a round island of water.
            let length = sqrt(x * x + z * z)
            if length > r {
                x *= r / length
                z *= r / length
            }
            let edge = max(0, 1 - pow(min(1, length / r), 4))
            let height = (sin(x * 3.1 + time * 1.7) * 0.035 + sin(z * 4.3 - time * 1.3) * 0.028
                          + sin((x + z) * 6.7 + time * 2.4) * 0.012) * strength * edge
            return [x, height, z]
        }

        mesh.withUnsafeMutableBytes(bufferIndex: 0) { raw in
            let vertices = raw.bindMemory(to: Vertex.self)
            var cursor = 0
            func triangle(_ a: SIMD3<Float>, _ b: SIMD3<Float>, _ c: SIMD3<Float>) {
                let cross = simd_cross(b - a, c - a)
                let normal = simd_length_squared(cross) > 1e-10 ? simd_normalize(cross) : [0, 1, 0]
                for p in [a, b, c] {
                    vertices[cursor] = Vertex(position: p, normal: normal)
                    cursor += 1
                }
            }
            for j in 0..<n {
                for i in 0..<n {
                    let a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1)
                    triangle(a, c, b)
                    triangle(b, c, d)
                }
            }
        }
    }
}
