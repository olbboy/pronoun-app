import RealityKit
import UIKit
import simd

/// Gives each model its own character: what idles, and what happens when a child taps it.
final class Performer {
    /// A group of parts that swings or spins around one point.
    private struct Joint {
        let entity: Entity
        let rest: Transform
        let axis: SIMD3<Float>
    }

    let kind: Exhibit.Kind
    private let actor: Entity
    private let model: Entity
    private let height: Float
    private var joints: [String: Joint] = [:]
    private var lamps: [Entity] = []
    private var glowing: [(Entity, [Int])] = []

    /// Seconds since the last tap; large means at rest.
    private var since: Float = 100
    private var spinSpeed: Float = 0
    private var spinAngle: Float = 0
    private(set) var glow: Float = 0
    private var glowGoal: Float = 0
    private var appliedGlow: Float = -1
    var night: Float = 0 { didSet { if night != oldValue { appliedGlow = -1 } } }

    init(kind: Exhibit.Kind, actor: Entity, model: Entity, height: Float) {
        self.kind = kind
        self.actor = actor
        self.model = model
        self.height = height
        collectGlow()
        rig()
    }

    // MARK: Rigging

    /// Parts were joined by material when the USDZ was built, so joints are found by name.
    private func parts(_ prefixes: [String]) -> [Entity] {
        var found: [Entity] = []
        func walk(_ entity: Entity) {
            if prefixes.contains(where: { entity.name.hasPrefix($0) }) {
                found.append(entity)
            } else {
                entity.children.forEach(walk)
            }
        }
        walk(model)
        return found
    }

    private enum Pivot { case center, top, bottom }

    private func joint(_ name: String, _ prefixes: [String], pivot: Pivot, axis: SIMD3<Float>) {
        let members = parts(prefixes)
        guard !members.isEmpty else { return }
        var bounds = members[0].visualBounds(relativeTo: actor)
        for member in members.dropFirst() { bounds = bounds.union(member.visualBounds(relativeTo: actor)) }
        let holder = Entity()
        var point = bounds.center
        if pivot == .top { point.y = bounds.max.y }
        if pivot == .bottom { point.y = bounds.min.y }
        holder.position = point
        actor.addChild(holder)
        for member in members { member.setParent(holder, preservingWorldTransform: true) }
        joints[name] = Joint(entity: holder, rest: holder.transform, axis: simd_normalize(axis))
    }

    private func rig() {
        switch kind {
        case .chong:
            // The axle runs from the stick towards the hub cap.
            var axis = SIMD3<Float>(0, 0, 1)
            if let hub = parts(["HubCap"]).first, let axle = parts(["PinAxle"]).first {
                let direction = hub.visualBounds(relativeTo: actor).center - axle.visualBounds(relativeTo: actor).center
                if simd_length(direction) > 0.001 { axis = direction }
            }
            joint("rotor", ["Blade_", "HubCap"], pivot: .center, axis: axis)
        case .trong:
            joint("sticks", ["Stick_"], pivot: .center, axis: [0, 0, 1])
        case .chuong:
            joint("bell", ["BellHook", "BellLoop"], pivot: .top, axis: [0, 0, 1])
        case .den:
            joint("tassel", ["SilkTassel"], pivot: .top, axis: [0, 0, 1])
            addLamp(at: [0, height * 0.55, 0.35], color: [1.0, 0.62, 0.22], radius: 3)
        case .dieu:
            joint("ribbonL", ["Ribbon__1"], pivot: .top, axis: [0, 0, 1])
            joint("ribbonR", ["Ribbon_1"], pivot: .top, axis: [0, 0, 1])
        case .thuyen:
            joint("flag", ["Pennant"], pivot: .center, axis: [0, 1, 0])
            joint("oar", ["Oar"], pivot: .center, axis: [1, 0, 0])
        case .ship:
            addLamp(at: [0, height * 0.22, 0], color: [1.0, 0.66, 0.28], radius: 1.6)
        case .pavilion:
            for x in [-0.35, 0.05] as [Float] {
                addLamp(at: [x, height * 0.36, 0.2], color: [1.0, 0.6, 0.22], radius: 1.8)
            }
        }
    }

    private func addLamp(at position: SIMD3<Float>, color: SIMD3<Float>, radius: Float) {
        let lamp = PointLight()
        lamp.light.color = UIColor(color)
        lamp.light.attenuationRadius = radius
        lamp.light.intensity = 0
        lamp.position = position
        actor.addChild(lamp)
        lamps.append(lamp)
    }

    /// RealityKit loads every glow at strength 1, so remember which surfaces glow and drive them here.
    private func collectGlow() {
        func walk(_ entity: Entity) {
            if let materials = entity.components[ModelComponent.self]?.materials {
                remember(entity, materials)
            }
            entity.children.forEach(walk)
        }
        walk(model)
    }

    private func remember(_ part: Entity, _ materials: [any RealityKit.Material]) {
        let lit = materials.indices.filter { index in
            guard let material = materials[index] as? PhysicallyBasedMaterial else { return false }
            if material.emissiveColor.texture != nil { return true }
            var red: CGFloat = 0, green: CGFloat = 0, blue: CGFloat = 0, alpha: CGFloat = 0
            material.emissiveColor.color.getRed(&red, green: &green, blue: &blue, alpha: &alpha)
            return red + green + blue > 0.15
        }
        if !lit.isEmpty { glowing.append((part, lit)) }
    }

    private func applyGlow(_ level: Float) {
        guard abs(level - appliedGlow) > 0.02 else { return }
        appliedGlow = level
        let lampPower: Float = kind == .den ? 26000 : kind == .ship ? 3500 : 7000
        for lamp in lamps.compactMap({ $0 as? PointLight }) {
            lamp.light.intensity = level * lampPower
        }
        for (part, indices) in glowing {
            guard var component = part.components[ModelComponent.self] else { continue }
            for index in indices {
                guard var material = component.materials[index] as? PhysicallyBasedMaterial else { continue }
                // The file's over-bright colours clip to white on load, so set a warm one here.
                material.emissiveColor = .init(color: UIColor(red: 1, green: 0.58, blue: 0.16, alpha: 1))
                material.emissiveIntensity = 0.06 + level * 0.9
                component.materials[index] = material
            }
            part.components.set(component)
        }
    }

    // MARK: Motion

    func react(reduceMotion: Bool) {
        since = 0
        if kind == .den { glowGoal = glowGoal > 0.5 ? 0 : 1 }
        if kind == .pavilion { glowGoal = 1 }
        if kind == .chong && !reduceMotion { spinSpeed = min(spinSpeed + 14, 26) }
    }

    func update(dt: Float, time: Float, reduceMotion: Bool) {
        since += dt
        if kind == .pavilion && since > 3.5 { glowGoal = 0 }
        glow += (glowGoal - glow) * min(1, dt * (reduceMotion ? 60 : 5))
        let flicker: Float = reduceMotion ? 1 : 1 + 0.06 * sin(time * 11) * sin(time * 7.3)
        let base: Float = kind == .pavilion ? night * 0.8 : kind == .ship ? 0.55 : kind == .den ? 0.12 : 0
        applyGlow(min(1.2, max(base, glow) * flicker))

        guard !reduceMotion else { return }
        // A tap rings out and dies away.
        let ring = since < 6 ? exp(-since * 1.3) : 0

        actor.position = .zero
        actor.scale = .one
        actor.orientation = simd_quatf(angle: 0, axis: [0, 1, 0])

        switch kind {
        case .chong:
            // A light breeze always turns it; a tap is a strong puff.
            spinSpeed += (1.1 - spinSpeed) * min(1, dt * 0.7)
            spinAngle += spinSpeed * dt
            swing("rotor", spinAngle)
        case .trong:
            let beat = since < 1.4 ? exp(-since * 2.6) * sin(since * 26) : 0
            actor.scale = [1 + beat * 0.06, 1 - beat * 0.09, 1 + beat * 0.06]
            if let sticks = joints["sticks"] {
                let strike = since < 1.2 ? abs(sin(since * 13)) * exp(-since * 2) : 0
                sticks.entity.position = sticks.rest.translation + [0, strike * 0.32, 0]
            }
        case .chuong:
            swing("bell", ring * 0.45 * sin(since * 8) + 0.015 * sin(time * 1.3))
            actor.orientation = simd_quatf(angle: ring * 0.025 * sin(since * 8 - 1), axis: [0, 0, 1])
        case .den:
            swing("tassel", 0.09 * sin(time * 1.8) + ring * 0.5 * sin(since * 7))
            actor.orientation = simd_quatf(angle: 0.025 * sin(time * 1.1) + ring * 0.09 * sin(since * 5), axis: [0, 0, 1])
        case .dieu:
            let gust = 1 + ring * 4
            actor.position = [0.05 * sin(time * 0.9) * gust, 0.16 + 0.05 * sin(time * 1.4) + ring * 0.28, 0]
            actor.orientation = simd_quatf(angle: 0.07 * sin(time * 1.1) * gust, axis: [0, 0, 1])
                * simd_quatf(angle: 0.06 * sin(time * 1.7), axis: [1, 0, 0])
            swing("ribbonL", 0.16 * sin(time * 3.2) * gust)
            swing("ribbonR", 0.16 * sin(time * 3.2 + 1.6) * gust)
        case .thuyen:
            let wave = 1 + ring * 3
            actor.position = [0, 0.02 + 0.025 * sin(time * 1.9) * wave, 0]
            actor.orientation = simd_quatf(angle: 0.035 * sin(time * 1.4) * wave, axis: [0, 0, 1])
            swing("flag", 0.35 * sin(time * 5))
            swing("oar", ring * 0.5 * sin(since * 6))
        case .ship:
            let wave = 1 + ring * 2.5
            actor.position = [0, 0.035 * sin(time * 1.3) * wave, 0]
            actor.orientation = simd_quatf(angle: 0.035 * sin(time * 1.05) * wave, axis: [1, 0, 0])
                * simd_quatf(angle: 0.02 * sin(time * 0.8) * wave, axis: [0, 0, 1])
        case .pavilion:
            break
        }
    }

    private func swing(_ name: String, _ angle: Float) {
        guard let joint = joints[name] else { return }
        joint.entity.orientation = simd_quatf(angle: angle, axis: joint.axis) * joint.rest.rotation
    }
}
