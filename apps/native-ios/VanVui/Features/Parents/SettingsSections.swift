import SwiftUI
import VanVuiCore

struct SettingsSection: View {
    @Environment(AppModel.self) private var model
    @State private var name = ""
    @FocusState private var editingName: Bool

    var body: some View {
        ParentCard(title: "Cài đặt") {
            group("Bé") {
                TextField("Tên của bé", text: $name)
                    .font(.reading(18))
                    .focused($editingName)
                    .submitLabel(.done)
                    .textInputAutocapitalization(.words)
                    .autocorrectionDisabled()
                    .padding(.horizontal, 14)
                    .frame(minHeight: 48)
                    .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Palette.muted))
                    .accessibilityLabel("Tên của bé")
                    .onSubmit(saveName)
                Picker("Tuổi của bé", selection: age) {
                    ForEach(3...6, id: \.self) { Text("\($0) tuổi").tag($0) }
                }
                .pickerStyle(.segmented)
            }

            group("Lộ trình") {
                Picker("Lộ trình", selection: setting(\.track)) {
                    Text("Mầm non").tag(CurriculumTrack.preschool)
                    Text("Lớp 1").tag(CurriculumTrack.sgkFull)
                }
                .pickerStyle(.segmented)
                ParentNote(text: model.progress.track == .preschool
                    ? "Lộ trình ngắn, vui, cho bé 3–6 tuổi làm quen đánh vần."
                    : "Theo trọn sách Tiếng Việt 1, từng bài như trên lớp.")
            }

            group("Giọng đọc") {
                HStack {
                    Text("Tốc độ đọc")
                    Spacer()
                    Text(model.progress.settings.audioSpeed.formatted(.number.precision(.fractionLength(1)).locale(VietnamCalendar.locale)) + "×")
                        .monospacedDigit()
                }
                .font(.reading(16, relativeTo: .callout))
                .foregroundStyle(Palette.foreground)
                Slider(value: setting(\.settings.audioSpeed), in: 0.7...1.2, step: 0.1) { Text("Tốc độ đọc") }
                voice("Cô giáo", setting(\.settings.teacherRegion)) {
                    await model.say("bà")
                }
                voice("Lời khen", setting(\.settings.praiseRegion)) {
                    await model.audio.praise(.success)
                }
            }

            group("Mỗi ngày") {
                Stepper(value: setting(\.settings.dailyLimitMinutes), in: 5...60, step: 5) {
                    Text("Giới hạn \(model.progress.settings.dailyLimitMinutes) phút")
                        .font(.reading(16, relativeTo: .callout))
                        .foregroundStyle(Palette.foreground)
                }
                .frame(minHeight: 44)
            }

            group("Bật và tắt") {
                toggle("Âm thanh", "speaker.wave.2.fill", setting(\.settings.soundEnabled))
                toggle("Rung khi chạm", "iphone.radiowaves.left.and.right", setting(\.settings.hapticsEnabled))
                toggle("Nghiêng máy trong tranh 3D", "gyroscope", setting(\.settings.tiltEnabled))
                toggle("Gợi ý phiên âm", "textformat.abc", setting(\.settings.showPhoneticHints))
            }
        }
        .onAppear { name = model.progress.profile?.name ?? "" }
        .onDisappear(perform: saveName)
        .onChange(of: editingName) { _, editing in
            if !editing { saveName() }
        }
    }

    private func group<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.display(15, .heavy, relativeTo: .subheadline))
                .foregroundStyle(Palette.oceanInk)
                .accessibilityAddTraits(.isHeader)
            content()
        }
        .padding(.top, 4)
    }

    private func setting<Value>(_ path: WritableKeyPath<ProgressState, Value>) -> Binding<Value> {
        Binding(
            get: { model.progress[keyPath: path] },
            set: { value in model.update { $0[keyPath: path] = value } }
        )
    }

    private var age: Binding<Int> {
        Binding(
            get: { model.progress.profile?.age ?? 4 },
            set: { value in model.update { $0.profile?.age = value } }
        )
    }

    /// Saved when editing ends: rebuilding the profile on every key would replace an empty field with "Bé".
    private func saveName() {
        guard let profile = model.progress.profile else { return }
        let updated = ChildProfile(name: name, age: profile.age, avatar: profile.avatar)
        name = updated.name
        if updated != profile { model.update { $0.profile = updated } }
    }

    private func toggle(_ title: String, _ symbol: String, _ value: Binding<Bool>) -> some View {
        Toggle(isOn: value) {
            Label(title, systemImage: symbol)
                .font(.reading(16, relativeTo: .callout))
                .foregroundStyle(Palette.foreground)
        }
        .tint(Palette.bamboo)
        .frame(minHeight: 44)
    }

    private func voice(_ title: String, _ region: Binding<VoiceRegion>, sample: @escaping () async -> Void) -> some View {
        HStack(spacing: 10) {
            Text(title)
                .font(.reading(16, relativeTo: .callout))
                .foregroundStyle(Palette.foreground)
                .frame(width: 72, alignment: .leading)
            Picker("Giọng \(title.lowercased())", selection: region) {
                Text("Bắc").tag(VoiceRegion.north)
                Text("Nam").tag(VoiceRegion.south)
            }
            .pickerStyle(.segmented)
            Button {
                Task { await sample() }
            } label: {
                Image(systemName: "play.fill")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(Palette.oceanInk)
                    .frame(width: 44, height: 44)
                    .background(Circle().fill(Palette.oceanSoft))
            }
            .buttonStyle(PressScaleStyle())
            .disabled(!model.progress.settings.soundEnabled)
            .accessibilityLabel("Nghe thử giọng \(title.lowercased())")
        }
    }
}

/// The teaching notes of each stage, from the curriculum itself.
struct GuideSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        ParentCard(title: "Cách đồng hành cùng con", detail: "Gợi ý theo từng chặng") {
            ForEach(model.engine.catalog.stages) { stage in
                DisclosureGroup {
                    VStack(alignment: .leading, spacing: 8) {
                        ParentNote(text: stage.guidebookSummary)
                        ForEach(stage.guidebookTips, id: \.self) { tip in
                            HStack(alignment: .firstTextBaseline, spacing: 8) {
                                Image(systemName: "lightbulb.fill")
                                    .font(.system(size: 13))
                                    .foregroundStyle(Palette.honey)
                                    .accessibilityHidden(true)
                                Text(tip)
                                    .font(.reading(15, relativeTo: .callout))
                                    .foregroundStyle(Palette.foreground)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                    .padding(.top, 8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                } label: {
                    Text(stage.title)
                        .font(.reading(16, bold: true))
                        .foregroundStyle(Palette.foreground)
                        .multilineTextAlignment(.leading)
                        .frame(minHeight: 44)
                }
            }
        }
    }
}

struct PrivacySection: View {
    @Environment(AppModel.self) private var model
    @State private var confirming = false

    private let promises = [
        ("hand.raised.fill", "Không thu thập dữ liệu, không cần tài khoản."),
        ("nosign", "Không quảng cáo."),
        ("wifi.slash", "Chạy hoàn toàn ngoại tuyến."),
        ("lock.iphone", "Tiến độ của bé chỉ lưu trên máy này. Xoá ứng dụng là mất tiến độ."),
    ]

    var body: some View {
        ParentCard(title: "Dữ liệu và quyền riêng tư") {
            ForEach(promises, id: \.1) { symbol, text in
                Label(text, systemImage: symbol)
                    .font(.reading(15, relativeTo: .callout))
                    .foregroundStyle(Palette.foreground)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Button("Xoá toàn bộ tiến độ") { confirming = true }
                .buttonStyle(CraftButtonStyle(accent: .coral, kind: .soft, fullWidth: true, fontSize: 16))
                .accessibilityLabel("Xoá toàn bộ tiến độ")
        }
        .alert("Xoá toàn bộ tiến độ?", isPresented: $confirming) {
            Button("Huỷ", role: .cancel) {}
            Button("Xoá", role: .destructive) {
                model.audio.stop()
                // Empty the stack first, or the parents' corner reopens after onboarding.
                model.path = []
                model.eraseEverything()
            }
        } message: {
            Text("Hồ sơ, sao, nhật ký và cài đặt của bé sẽ bị xoá khỏi máy này. Không thể hoàn tác.")
        }
    }
}
