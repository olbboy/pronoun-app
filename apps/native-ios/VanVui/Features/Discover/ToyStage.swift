import RealityKit
import SwiftUI

/// The 3D view with its gestures: drag to spin (with momentum), pinch to zoom, double tap to reset, tap to play.
struct ToyStage: View {
    let controller: StageController
    let exhibit: Exhibit
    let hour: Double
    let active: Bool
    let onTap: () -> Void

    @State private var lastDrag: CGSize = .zero
    /// True while a drag is live; it also drops to false when the system cancels the gesture,
    /// which `onEnded` never hears about.
    @GestureState private var dragging = false
    @State private var zoomAtStart: Float?

    var body: some View {
        GeometryReader { proxy in
            ZStack {
                StageBackdrop(kind: exhibit.kind, hour: hour, active: active)
                RealityView { content in
                    content.camera = .virtual
                    let stage = controller
                    content.add(stage.root)
                    // Weak: the controller keeps the subscription, so a strong capture would never free it.
                    stage.subscription = content.subscribe(to: SceneEvents.Update.self) { [weak stage] event in
                        stage?.tick(Float(event.deltaTime))
                    }
                }
                .allowsHitTesting(false)
            }
            .contentShape(Rectangle())
            .gesture(drag)
            .onChange(of: dragging) { _, live in
                if !live {
                    lastDrag = .zero
                    controller.holding = false
                }
            }
            .simultaneousGesture(pinch)
            .simultaneousGesture(TapGesture(count: 2).onEnded { controller.resetView() })
            .onTapGesture(perform: onTap)
            .onChange(of: proxy.size, initial: true) { controller.viewSize = proxy.size }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(exhibit.description). Mô hình ba chiều\(controller.phase == .loading ? ", đang mở" : controller.phase == .failed ? ", chưa mở được" : "")")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { onTap() }
        .accessibilityAction(named: exhibit.action) { onTap() }
        .accessibilityAction(named: "Xoay sang trái") { controller.turn(by: -.pi / 6) }
        .accessibilityAction(named: "Xoay sang phải") { controller.turn(by: .pi / 6) }
        .accessibilityAction(named: "Phóng to") { controller.zoom *= 1.25 }
        .accessibilityAction(named: "Thu nhỏ") { controller.zoom /= 1.25 }
        .accessibilityAction(named: "Về vị trí đầu") { controller.resetView() }
        // Outside the combined element, so VoiceOver can still reach the retry button.
        .overlay { status }
    }

    @ViewBuilder
    private var status: some View {
        switch controller.phase {
        case .loading:
            VStack(spacing: 10) {
                ProgressView().controlSize(.large).tint(.white)
                Text("Đang mở \(exhibit.name)…").font(.reading(17, bold: true))
            }
            .foregroundStyle(.white)
            .padding(20)
            .background(RoundedRectangle(cornerRadius: 20).fill(.black.opacity(0.4)))
        case .failed:
            VStack(spacing: 10) {
                Image(systemName: "exclamationmark.triangle.fill").font(.title)
                Text("Chưa mở được \(exhibit.name)").font(.reading(17, bold: true))
                Button("Thử lại") { Task { await controller.show(exhibit, force: true) } }
                    .buttonStyle(CraftButtonStyle(accent: .jade))
            }
            .foregroundStyle(.white)
            .padding(20)
            .background(RoundedRectangle(cornerRadius: 20).fill(.black.opacity(0.55)))
        case .ready:
            EmptyView()
        }
    }

    private var drag: some Gesture {
        DragGesture(minimumDistance: 8)
            .updating($dragging) { _, live, _ in live = true }
            .onChanged { value in
                controller.holding = true
                let dx = Float(value.translation.width - lastDrag.width)
                let dy = Float(value.translation.height - lastDrag.height)
                lastDrag = value.translation
                controller.turn(by: dx * 0.012)
                controller.lean(by: dy * 0.006)
            }
            .onEnded { value in
                lastDrag = .zero
                controller.holding = false
                controller.fling(Float(value.velocity.width) * 0.008)
            }
    }

    private var pinch: some Gesture {
        MagnifyGesture()
            .onChanged { value in
                let start = zoomAtStart ?? controller.zoom
                zoomAtStart = start
                controller.zoom = start * Float(value.magnification)
            }
            .onEnded { _ in zoomAtStart = nil }
    }
}
