import SwiftUI
import VanVuiCore

/// First run: a welcome, then one short form a parent fills in with the child.
struct OnboardingScreen: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var step = 0
    @State private var name = ""
    @State private var age = 4
    @State private var avatar = "mascot-ga-nang"
    @State private var region = VoiceRegion.north
    @FocusState private var nameFocused: Bool

    private let avatars = ["mascot-ga-nang", "tho", "meo", "bo"]

    var body: some View {
        ZStack {
            PaperBackground(accent: .honey)
            Group {
                if step == 0 { welcome.transition(.opacity) } else { setup.transition(.opacity) }
            }
            .roomyScale(limit: 1.4)
        }
        .animation(reduceMotion ? nil : .easeInOut(duration: 0.3), value: step)
    }

    private var welcome: some View {
        VStack(spacing: 20) {
            Spacer(minLength: 12)
            Illustration(key: "hero-village", maxPixel: 1400)
                .frame(maxWidth: 560, maxHeight: 380)
            VStack(spacing: 8) {
                HStack(alignment: .center, spacing: 6) {
                    Mascot(size: 84)
                    Text("Vần Vui")
                        .font(.display(46, .heavy, relativeTo: .largeTitle))
                        .foregroundStyle(Palette.coralInk)
                }
                .padding(.trailing, 24)
                Text("Ngôi làng đánh vần của bé")
                    .font(.display(20, .semibold, relativeTo: .title3))
                    .foregroundStyle(Palette.foreground)
                Text("Học chữ, ghép vần và dấu thanh theo sách Tiếng Việt 1. Không quảng cáo, không cần mạng.")
                    .font(.reading(16, relativeTo: .callout))
                    .foregroundStyle(Palette.mutedForeground)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: 420)
                    .padding(.top, 2)
            }
            Spacer(minLength: 12)
            Button("Bắt đầu nào") {
                model.haptics.tap()
                model.audio.pop()
                step = 1
                Task { await model.audio.praise(.welcome) }
            }
            .buttonStyle(CraftButtonStyle(accent: .coral, fullWidth: true, fontSize: 22))
            .frame(maxWidth: 420)
        }
        .padding(24)
    }

    private var setup: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 26) {
                HStack(spacing: 14) {
                    Mascot(pose: .point, size: 84)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Làm quen nhé!")
                            .font(.display(28, .heavy, relativeTo: .title))
                            .foregroundStyle(Palette.coralInk)
                        Text("Ba mẹ điền giúp bé ba điều nhỏ.")
                            .font(.reading(16, relativeTo: .callout))
                            .foregroundStyle(Palette.mutedForeground)
                    }
                }

                field("Tên của bé") {
                    TextField("Ví dụ: Na", text: $name)
                        .font(.display(22, .semibold, relativeTo: .title3))
                        .textInputAutocapitalization(.words)
                        .autocorrectionDisabled()
                        .submitLabel(.done)
                        .focused($nameFocused)
                        .accessibilityLabel("Tên của bé")
                        .padding(.horizontal, 18)
                        .frame(minHeight: Metrics.touch)
                        .background(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).fill(Palette.card))
                        .overlay(RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous).strokeBorder(nameFocused ? Palette.coral : Palette.input, lineWidth: 2))
                }

                field("Bé mấy tuổi?") {
                    HStack(spacing: 12) {
                        ForEach(3...6, id: \.self) { value in
                            Button {
                                age = value
                                model.haptics.tick()
                                model.audio.tap()
                            } label: {
                                Text("\(value)").font(.display(26, .heavy)).frame(maxWidth: .infinity)
                            }
                            .buttonStyle(TileButtonStyle(accent: .ocean, selected: age == value, minSize: 60))
                            .accessibilityLabel("\(value) tuổi")
                            .accessibilityAddTraits(age == value ? .isSelected : [])
                        }
                    }
                }

                field("Bé chọn bạn đồng hành") {
                    HStack(spacing: 12) {
                        ForEach(avatars, id: \.self) { key in
                            Button {
                                avatar = key
                                model.haptics.tick()
                                model.audio.pop()
                            } label: {
                                Illustration(key: key, maxPixel: 300)
                                    .padding(6)
                                    .frame(width: 68, height: 68)
                                    .background(Circle().fill(Palette.card))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 6)
                            }
                            .buttonStyle(TileButtonStyle(accent: .honey, selected: avatar == key, minSize: 60))
                            .accessibilityLabel(avatarName(key))
                            .accessibilityAddTraits(avatar == key ? .isSelected : [])
                        }
                    }
                }

                field("Giọng cô giáo") {
                    HStack(spacing: 12) {
                        ForEach(VoiceRegion.allCases, id: \.self) { value in
                            Button {
                                region = value
                                model.haptics.tick()
                                model.update { $0.settings.teacherRegion = value }
                                Task { await model.audio.speak("letters/a") }
                            } label: {
                                Label(value == .north ? "Miền Bắc" : "Miền Nam", systemImage: "speaker.wave.2.fill")
                                    .font(.display(18, .bold, relativeTo: .headline))
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(TileButtonStyle(accent: .jade, selected: region == value, minSize: 60))
                            .accessibilityAddTraits(region == value ? .isSelected : [])
                        }
                    }
                }

                Button("Vào làng thôi!") {
                    nameFocused = false
                    model.haptics.success()
                    model.audio.chime()
                    model.update { state in
                        state.profile = ChildProfile(name: name, age: age, avatar: avatar)
                        state.settings.teacherRegion = region
                    }
                    Task { await model.audio.praise(.onboardDone) }
                }
                .buttonStyle(CraftButtonStyle(accent: .bamboo, fullWidth: true, fontSize: 22))
                .padding(.top, 4)
            }
            .padding(24)
            .readableColumn(560)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private func field(_ title: String, @ViewBuilder content: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(.display(18, .bold, relativeTo: .headline))
                .foregroundStyle(Palette.foreground)
            content()
        }
    }

    private func avatarName(_ key: String) -> String {
        switch key {
        case "tho": "Bạn Thỏ"
        case "meo": "Bạn Mèo"
        case "bo": "Bạn Bò"
        default: "Gà Nắng"
        }
    }
}
