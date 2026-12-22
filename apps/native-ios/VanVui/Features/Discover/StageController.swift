import Observation
import RealityKit
import SwiftUI
import UIKit

/// Owns the 3D scene of the workshop: camera, lights, the thing on stage and its motion.
/// Only one model is in the scene at a time, with one shadow-casting light.
@Observable
final class StageController {
    enum Phase { case loading, ready, failed }

    private(set) var phase = Phase.loading

    @ObservationIgnored let root = Entity()
    @ObservationIgnored var subscription: EventSubscription?
    @ObservationIgnored var paused = false
    @ObservationIgnored var reduceMotion = false
    @ObservationIgnored var holding = false
    @ObservationIgnored var hour = 0.68 { didSet { if hour != oldValue { relight() } } }
    @ObservationIgnored var viewSize = CGSize(width: 600, height: 400) { didSet { frameCamera() } }
    /// Pinch zoom, kept inside bounds so a child can never lose the toy.
    @ObservationIgnored var zoom: Float = 1 {
        didSet {
            zoom = min(1.6, max(0.75, zoom))
            frameCamera()
        }
    }

    @ObservationIgnored private let camera = PerspectiveCamera()
    @ObservationIgnored private let key = DirectionalLight()
    @ObservationIgnored private let rim = DirectionalLight()
    /// Soft light from the child's side so red lacquer does not sink to brown. Casts no shadow.
    @ObservationIgnored private let fill = DirectionalLight()
    @ObservationIgnored private let ambient = Entity()
    @ObservationIgnored private let turntable = Entity()
    @ObservationIgnored private var scenery = Entity()
    @ObservationIgnored private var performer: Performer?
    @ObservationIgnored private var sea: Sea?
    @ObservationIgnored private var exhibit: Exhibit?
    @ObservationIgnored private var environment: EnvironmentResource?
    @ObservationIgnored private var wash: TextureResource?

    @ObservationIgnored private var yaw: Float = 0
    @ObservationIgnored private var pitch: Float = 0
    @ObservationIgnored private var spin: Float = 0
    @ObservationIgnored private var extent = SIMD3<Float>(2, 2, 2)
    @ObservationIgnored private var clock: Float = 0
    @ObservationIgnored private var dimmed: Float = 0

    private static let fieldOfView: Float = 30

    init() {
        camera.camera.fieldOfViewInDegrees = Self.fieldOfView
        key.shadow = DirectionalLightComponent.Shadow(maximumDistance: 14, depthBias: 2)
        root.addChild(camera)
        root.addChild(key)
        root.addChild(rim)
        root.addChild(fill)
        fill.look(at: .zero, from: [1.5, 1.2, 5], relativeTo: nil)
        root.addChild(ambient)
        root.addChild(turntable)
    }

    // MARK: Loading

    func show(_ next: Exhibit, force: Bool = false) async {
        guard force || next != exhibit || phase != .ready else { return }
        exhibit = next
        phase = .loading
        clear()
        do {
            if environment == nil, let image = StageArt.environment() {
                environment = try await EnvironmentResource(equirectangular: image)
            }
            guard let url = Bundle.main.url(forResource: next.model, withExtension: "usdz") else {
                throw CocoaError(.fileNoSuchFile)
            }
            let model = try await Entity(contentsOf: url)
            if wash == nil { wash = await StageArt.wash() }
            // A faster tap may have asked for something else while this one was loading.
            guard !Task.isCancelled, exhibit == next else { return }
            if let wash { StageArt.paint(model, wash: wash) }
            mount(model, as: next)
            phase = .ready
        } catch {
            guard !Task.isCancelled, exhibit == next else { return }
            phase = .failed
        }
    }

    private func clear() {
        performer = nil
        sea = nil
        dimmed = 0
        turntable.children.removeAll()
        scenery.removeFromParent()
        scenery = Entity()
    }

    private func mount(_ model: Entity, as next: Exhibit) {
        // Every model is normalised to the same size and set on the floor of the stage.
        let holder = Entity()
        holder.addChild(model)
        let bounds = model.visualBounds(relativeTo: holder)
        let largest = max(bounds.extents.x, max(bounds.extents.y, bounds.extents.z))
        let scale = 2 / max(largest, 0.001)
        model.scale *= scale
        model.position = (model.position - bounds.center) * scale
        model.position.y += bounds.extents.y * scale / 2
        extent = bounds.extents * scale

        let actor = Entity()
        actor.addChild(holder)
        turntable.addChild(actor)
        performer = Performer(kind: next.kind, actor: actor, model: model, height: extent.y)

        if let environment {
            ambient.components.set(ImageBasedLightComponent(source: .single(environment), intensityExponent: 0))
            actor.components.set(ImageBasedLightReceiverComponent(imageBasedLight: ambient))
            scenery.components.set(ImageBasedLightReceiverComponent(imageBasedLight: ambient))
        }

        switch next.kind {
        case .ship:
            // The dusk water of the painting behind the ship.
            let water = Sea(tint: UIColor(red: 0.27, green: 0.50, blue: 0.58, alpha: 1))
            sea = water
            if let water {
                // Wide enough to run off both sides of a landscape screen.
                water.entity.scale = [2.8, 1, 1.35]
                scenery.addChild(water.entity)
            }
            // Sink the keel so the hull sits in the water, not on it.
            holder.position.y = -extent.y * 0.09
        case .pavilion:
            break
        default:
            // The toy boat gets a basin of water: its oar reaches below the hull, so it cannot sit on wood.
            if next.kind == .thuyen, let hull = model.findEntity(named: "SampanHull"), let water = Sea(tint: UIColor(red: 0.36, green: 0.68, blue: 0.74, alpha: 1)) {
                sea = water
                water.entity.scale = [0.48, 0.48, 0.48]
                water.entity.position.y = max(0.05, hull.visualBounds(relativeTo: turntable).min.y + 0.07)
                scenery.addChild(water.entity)
            }
            if let wash {
                var paper = PhysicallyBasedMaterial()
                paper.baseColor = .init(tint: UIColor(red: 0.98, green: 0.84, blue: 0.62, alpha: 1), texture: .init(wash))
                paper.roughness = 1.0
                let table = ModelEntity(mesh: .generateCylinder(height: 0.16, radius: 1.45), materials: [paper])
                table.position.y = -0.085
                scenery.addChild(table)
            }
        }
        root.addChild(scenery)
        relight()
        resetView()
    }

    // MARK: Light

    private func relight() {
        guard let kind = exhibit?.kind else { return }
        let keyColor: SIMD3<Float>
        let keyIntensity: Float
        var keyFrom = SIMD3<Float>(-2.2, 4, 3)
        let rimColor: SIMD3<Float>
        let rimIntensity: Float
        var exposure: Float = 0
        switch kind {
        case .pavilion:
            let day = DayLight(hour: hour)
            keyColor = day.sun.v
            keyIntensity = day.sunIntensity
            keyFrom = SIMD3(sin(day.azimuth) * cos(day.elevation), sin(day.elevation), cos(day.azimuth) * cos(day.elevation)) * 6
            rimColor = day.skyTop.v
            rimIntensity = 1200
            exposure = day.ambient
            performer?.night = Float(day.night)
        case .ship:
            keyColor = [1.0, 0.86, 0.72]
            keyIntensity = 2800
            keyFrom = [3.5, 2.4, 1.5]
            rimColor = [0.55, 0.62, 1.0]
            rimIntensity = 1000
            exposure = 0.2
        default:
            keyColor = [1.0, 0.95, 0.86]
            keyIntensity = 2600
            rimColor = [1.0, 0.86, 0.68]
            rimIntensity = 900
            exposure = 0.25
        }
        // A lit lantern lowers the room.
        let room = 1 - 0.7 * dimmed
        exposure -= 1.6 * dimmed
        fill.light.color = UIColor(kind == .pavilion ? DayLight(hour: hour).skyBottom.v : [1.0, 0.94, 0.86])
        fill.light.intensity = kind == .pavilion ? 700 * Float(1 - DayLight(hour: hour).night * 0.8) : kind == .ship ? 700 : 1500 * room
        key.light.color = UIColor(keyColor)
        key.light.intensity = keyIntensity * room
        key.look(at: .zero, from: keyFrom, relativeTo: nil)
        rim.light.color = UIColor(rimColor)
        rim.light.intensity = rimIntensity * room
        // Higher over the sea: a low back light turns the whole water into glare.
        rim.look(at: .zero, from: [2.6, kind == .ship ? 4 : 1.6, -3], relativeTo: nil)
        if var light = ambient.components[ImageBasedLightComponent.self] {
            light.intensityExponent = exposure
            ambient.components.set(light)
        }
    }

    /// Lighting the lantern lowers the room lights, so the child sees the light come from the toy.
    private func dimForLantern() {
        let level = exhibit?.kind == .den ? min(1, performer?.glow ?? 0) : 0
        guard abs(level - dimmed) > 0.02 else { return }
        dimmed = level
        relight()
    }

    // MARK: Camera and gestures

    private func frameCamera() {
        guard viewSize.width > 1, viewSize.height > 1 else { return }
        let aspect = Float(viewSize.width / viewSize.height)
        let half = tan(Self.fieldOfView * .pi / 360)
        // Room for the longest side while it turns, whichever way the screen is held.
        let width = simd_length(SIMD2(extent.x, extent.z))
        let tall = extent.y * 0.62 + width * 0.12
        let kind = exhibit?.kind
        let fit: Float = kind == .pavilion ? 0.72 : kind == .ship ? (aspect > 1.6 ? 0.72 : 0.96) : 0.95
        let distance = max(tall / half, width * 0.52 / (half * aspect)) * fit / zoom + width * 0.2
        let target = SIMD3<Float>(0, extent.y * (kind == .pavilion ? 0.36 : 0.46), 0)
        let elevation: Float = kind == .pavilion ? 0.42 : kind == .ship ? 0.13 : 0.24
        camera.look(at: target, from: target + SIMD3(0, sin(elevation), cos(elevation)) * distance, relativeTo: nil)
    }

    private var homeYaw: Float {
        switch exhibit?.kind {
        case .ship: 1.15
        case .pavilion: -0.3
        case .thuyen: 0.2
        default: 0
        }
    }

    func resetView() {
        yaw = homeYaw
        pitch = 0
        spin = 0
        zoom = 1
        applyTurn()
    }

    func turn(by angle: Float) {
        yaw += angle
        spin = 0
        applyTurn()
    }

    func lean(by angle: Float) {
        pitch = min(0.35, max(-0.2, pitch + angle))
        applyTurn()
    }

    func fling(_ velocity: Float) {
        spin = reduceMotion ? 0 : min(9, max(-9, velocity))
    }

    func react() {
        guard phase == .ready else { return }
        performer?.react(reduceMotion: reduceMotion)
        if !reduceMotion { sea?.swell() }
    }

    private func applyTurn() {
        turntable.orientation = simd_quatf(angle: pitch, axis: [1, 0, 0]) * simd_quatf(angle: yaw, axis: [0, 1, 0])
    }

    func tick(_ delta: Float) {
        guard !paused else { return }
        let dt = min(delta, 1.0 / 20.0)
        if !holding && abs(spin) > 0.02 {
            yaw += spin * dt
            spin *= exp(-2.2 * dt)
            applyTurn()
        }
        if !reduceMotion { clock += dt }
        sea?.update(time: clock, still: reduceMotion)
        performer?.update(dt: dt, time: clock, reduceMotion: reduceMotion)
        dimForLantern()
    }
}

extension UIColor {
    convenience init(_ rgb: SIMD3<Float>) {
        self.init(red: CGFloat(rgb.x), green: CGFloat(rgb.y), blue: CGFloat(rgb.z), alpha: 1)
    }
}
