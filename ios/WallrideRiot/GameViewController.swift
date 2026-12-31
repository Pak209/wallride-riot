import CoreHaptics
import UIKit
import WebKit

/// The whole screen is the web game: the same single HTML file that browsers get.
final class GameViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private let haptics = Haptics()
    private var web: WKWebView!

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    // Thumbs live at the edges: the first swipe there belongs to the game.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func loadView() {
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(GameFile(), forURLScheme: GameFile.scheme)
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.allowsInlineMediaPlayback = true
        let bridge = setup.userContentController
        // Weak, or the web view and this controller would keep each other alive.
        for name in ["buzz", "copy"] { bridge.add(Weak(self), name: name) }
        // Pages outside https have no clipboard of their own.
        bridge.addUserScript(
            WKUserScript(
                source: """
                    Object.defineProperty(navigator, "clipboard", { value: {
                      writeText: async (text) =>
                        window.webkit.messageHandlers.copy.postMessage(String(text)),
                    } });
                    """,
                injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: setup)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Night")
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        #if DEBUG
            web.isInspectable = true
        #endif
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        web.load(URLRequest(url: GameFile.address))
    }

    // iOS ends the page when memory is short. The save is on disk: start again.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        web.load(URLRequest(url: GameFile.address))
    }

    // Nothing but the game opens in here.
    func webView(
        _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
    ) {
        decisionHandler(action.request.url?.scheme == GameFile.scheme ? .allow : .cancel)
    }

    func userContentController(
        _ controller: WKUserContentController, didReceive message: WKScriptMessage
    ) {
        switch message.name {
        case "buzz":
            guard let n = message.body as? [Double], n.count == 3 else { return }
            haptics.buzz(strong: n[0], weak: n[1], seconds: n[2] / 1000)
        case "copy":
            UIPasteboard.general.string = message.body as? String
        default: break
        }
    }
}

private final class Weak: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(
        _ controller: WKUserContentController, didReceive message: WKScriptMessage
    ) {
        target?.userContentController(controller, didReceive: message)
    }
}

/// Serves the one file at an address that never changes, so that what the game
/// has saved is still there after an update.
final class GameFile: NSObject, WKURLSchemeHandler {
    static let scheme = "wallride"
    static let address = URL(string: "wallride://game/")!

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard task.request.url?.path == "/" || task.request.url?.path == "",
            let file = Bundle.main.url(forResource: "Wallride-Riot-Demo", withExtension: "html"),
            let data = try? Data(contentsOf: file, options: .mappedIfSafe)
        else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        task.didReceive(
            URLResponse(
                url: task.request.url!, mimeType: "text/html",
                expectedContentLength: data.count, textEncodingName: "utf-8"))
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

/// Plays a controller's two motors on the phone: one low and heavy, one sharp.
final class Haptics {
    private var engine: CHHapticEngine?

    init() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
        engine = try? CHHapticEngine()
        engine?.playsHapticsOnly = true
        engine?.isAutoShutdownEnabled = true
        engine?.resetHandler = { [weak self] in try? self?.engine?.start() }
    }

    func buzz(strong: Double, weak: Double, seconds: Double) {
        guard let engine else { return }
        let hum = CHHapticEvent(
            eventType: .hapticContinuous,
            parameters: [
                .init(parameterID: .hapticIntensity, value: Float(min(1, strong * 0.8))),
                .init(parameterID: .hapticSharpness, value: 0.2),
            ], relativeTime: 0, duration: min(1, max(0.03, seconds)))
        let knock = CHHapticEvent(
            eventType: .hapticTransient,
            parameters: [
                .init(parameterID: .hapticIntensity, value: Float(min(1, max(strong, weak)))),
                .init(parameterID: .hapticSharpness, value: Float(min(1, 0.3 + weak * 0.5))),
            ], relativeTime: 0)
        try? engine.start()
        try? engine.makePlayer(with: CHHapticPattern(events: [knock, hum], parameters: []))
            .start(atTime: CHHapticTimeImmediate)
    }
}
