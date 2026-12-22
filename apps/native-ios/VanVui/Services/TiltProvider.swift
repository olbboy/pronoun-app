import CoreMotion
import UIKit
import Observation
import SwiftUI

/// How the device is held, as a small vector for parallax and lighting.
/// Where there is no motion sensor (the simulator), `x` and `y` stay at zero and screens fall back to dragging.
@Observable
final class TiltProvider {
    /// Roughly -1…1, left/right and away/toward the viewer, relative to the pose when updates started.
    private(set) var x = 0.0
    private(set) var y = 0.0
    private(set) var isAvailable = false

    @ObservationIgnored private let manager = CMMotionManager()
    @ObservationIgnored private var reference: (roll: Double, pitch: Double)?
    @ObservationIgnored private var orientation: UIInterfaceOrientation = .unknown

    func start() {
        guard manager.isDeviceMotionAvailable, !manager.isDeviceMotionActive else { return }
        isAvailable = true
        reference = nil
        manager.deviceMotionUpdateInterval = 1.0 / 60.0
        manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
            guard let attitude = motion?.attitude else { return }
            let roll = attitude.roll, pitch = attitude.pitch
            MainActor.assumeIsolated {
                // The sensor speaks in the device's own axes; the picture follows the screen as held.
                let orientation = UIApplication.shared.connectedScenes
                    .compactMap { ($0 as? UIWindowScene)?.interfaceOrientation }.first ?? .portrait
                if orientation != self?.orientation {
                    // The axes just changed places: the old resting pose no longer means anything.
                    self?.orientation = orientation
                    self?.reference = nil
                }
                switch orientation {
                case .landscapeRight: self?.update(roll: pitch, pitch: -roll)
                case .landscapeLeft: self?.update(roll: -pitch, pitch: roll)
                case .portraitUpsideDown: self?.update(roll: -roll, pitch: -pitch)
                default: self?.update(roll: roll, pitch: pitch)
                }
            }
        }
    }

    func stop() {
        manager.stopDeviceMotionUpdates()
        x = 0
        y = 0
    }

    private func update(roll: Double, pitch: Double) {
        let base = reference ?? (roll, pitch)
        reference = base
        let range = 0.45 // radians of tilt that reach full deflection
        let goalX = max(-1, min(1, (roll - base.roll) / range))
        let goalY = max(-1, min(1, (pitch - base.pitch) / range))
        // A jump this large is the sensor re-settling after a rotation, not the hand.
        if abs(goalX - x) > 0.9 || abs(goalY - y) > 0.9 {
            reference = (roll, pitch)
            return
        }
        x += (goalX - x) * 0.18
        y += (goalY - y) * 0.18
    }
}
