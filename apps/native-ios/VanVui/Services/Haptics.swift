import UIKit

/// Touch feedback. It only ever doubles a signal the child can also see and hear,
/// because iPad has no haptic engine.
final class Haptics {
    var enabled = true
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let soft = UIImpactFeedbackGenerator(style: .soft)
    private let rigid = UIImpactFeedbackGenerator(style: .rigid)
    private let notification = UINotificationFeedbackGenerator()

    func tap() { if enabled { light.impactOccurred() } }
    func tick() { if enabled { soft.impactOccurred(intensity: 0.6) } }
    func thud() { if enabled { rigid.impactOccurred() } }
    func success() { if enabled { notification.notificationOccurred(.success) } }
    func retry() { if enabled { notification.notificationOccurred(.warning) } }
}
