import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        VanVuiBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Tells the web layer how much room the iPadOS window controls (close, minimise, arrange) take at
/// the top-left corner of a resizable window. WebKit exposes no `env()` value for them, so without
/// this the top bar's first button would sit underneath the controls. The width is published as the
/// CSS variable `--wc-left`; it is 0 on iPhone and on a full-screen iPad.
final class VanVuiBridgeViewController: CAPBridgeViewController {
    private var publishedInset: CGFloat = -1
    private var loadingObservation: NSKeyValueObservation?

    override func viewDidLoad() {
        super.viewDidLoad()
        // The page replaces its root element while loading, so publish again once it has finished.
        loadingObservation = webView?.observe(\.isLoading, options: [.new]) { [weak self] _, change in
            guard change.newValue == false else { return }
            DispatchQueue.main.async { self?.publishWindowControlsInset(force: true) }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        publishWindowControlsInset(force: false)
    }

    private func publishWindowControlsInset(force: Bool) {
        var inset: CGFloat = 0
        if #available(iOS 26.0, *) {
            // The corner-adapted safe area starts to the right of the window controls;
            // the plain safe area does not know about them.
            let guide = view.layoutGuide(for: .safeArea(cornerAdaptation: .horizontal))
            inset = max(0, guide.layoutFrame.minX - view.safeAreaInsets.left)
        }
        guard force || abs(inset - publishedInset) > 0.5 else { return }
        publishedInset = inset
        let script = "document.documentElement.style.setProperty('--wc-left','\(Int(inset.rounded()))px')"
        webView?.evaluateJavaScript(script, completionHandler: nil)
    }
}
