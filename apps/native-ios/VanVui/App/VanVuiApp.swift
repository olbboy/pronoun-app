import SwiftUI
import VanVuiCore

@main
struct VanVuiApp: App {
    @State private var model: AppModel?
    @Environment(\.scenePhase) private var scenePhase

    init() {
        FontRegistry.registerBundledFonts()
        _model = State(initialValue: try? AppModel())
    }

    var body: some Scene {
        WindowGroup {
            Group {
                if let model {
                    RootView().environment(model)
                } else {
                    StartFailureView()
                }
            }
            .tint(Palette.coral)
            .preferredColorScheme(.light)
        }
        .onChange(of: scenePhase) { _, phase in
            if phase != .active {
                model?.saveNow()
                model?.audio.stop()
            }
        }
    }
}

/// Shown only if the bundled phonics engine cannot be loaded, which means a broken build.
private struct StartFailureView: View {
    var body: some View {
        VStack(spacing: 16) {
            Mascot(size: 140)
            Text("Vần Vui chưa mở được")
                .font(.display(26, .heavy))
            Text("Ba mẹ vui lòng cài lại ứng dụng nhé.")
                .font(.reading(18))
                .foregroundStyle(Palette.mutedForeground)
        }
        .padding(32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(PaperBackground())
    }
}

struct RootView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        Group {
            if model.progress.profile == nil {
                OnboardingScreen()
                    .transition(.opacity)
            } else {
                NavigationStack(path: $model.path) {
                    VillageScreen()
                        .toolbar(.hidden, for: .navigationBar)
                        .navigationDestination(for: Route.self) { route in
                            destination(route)
                                .toolbar(.hidden, for: .navigationBar)
                        }
                }
                .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: 0.35), value: model.progress.profile == nil)
    }

    @ViewBuilder
    private func destination(_ route: Route) -> some View {
        switch route {
        // The id makes "next lesson" a new screen with fresh state, not the old one renamed.
        case let .lesson(id): LessonScreen(lessonId: id).id(id)
        case .letterGarden: LetterGardenScreen()
        case .blendLab: BlendLabScreen()
        case .toneGarden: ToneGardenScreen()
        case .reading: ReadingScreen()
        case .discover: DiscoverScreen()
        case .poemField: PoemFieldScreen()
        case let .poem(id): PoemScreen(poemId: id).id(id)
        case .parents: ParentsScreen()
        }
    }
}
