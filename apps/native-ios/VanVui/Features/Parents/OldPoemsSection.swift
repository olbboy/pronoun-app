import SwiftUI
import VanVuiCore

/// For parents: the old poetry books of their own childhood, by title and author. The poems themselves
/// are mostly still protected, so the app lists them and does not copy them.
struct OldPoemsSection: View {
    @Environment(AppModel.self) private var model
    @State private var open = false

    private struct Decade: Identifiable {
        let id: String
        let books: [OldPoemBook]
    }

    private var decades: [Decade] {
        let sorted = model.engine.catalog.oldPoemBooks.sorted { ($0.year, $0.title) < ($1.year, $1.title) }
        return [("Trước 1975", 0...1974), ("1975 đến 1979", 1975...1979), ("Những năm 1980", 1980...1989), ("Từ 1990", 1990...9999)]
            .map { name, years in Decade(id: name, books: sorted.filter { years.contains($0.year) }) }
    }

    var body: some View {
        ParentCard(title: "Tủ sách thơ thiếu nhi xưa", detail: "\(model.engine.catalog.oldPoemBooks.count) cuốn được Thương Mái Trường Xưa chụp lại") {
            ParentNote(text: "Những tập thơ ba mẹ, ông bà có thể đã đọc ngày bé. Vần Vui chỉ ghi tên sách và tác giả, vì phần lớn các bài thơ còn trong thời hạn bảo hộ quyền tác giả.")
            if open {
                ForEach(decades) { decade in
                    VStack(alignment: .leading, spacing: 8) {
                        Text(decade.id).font(.display(17, .heavy, relativeTo: .headline)).foregroundStyle(Palette.honeyInk)
                        ForEach(decade.books, id: \.self) { book in
                            VStack(alignment: .leading, spacing: 1) {
                                Text(book.title).font(.reading(17, bold: true)).foregroundStyle(Palette.foreground)
                                Text("\(book.author ?? "Trang sách không ghi tác giả") · \(book.publisher), \(String(book.year))")
                                    .font(.reading(14, relativeTo: .footnote)).foregroundStyle(Palette.mutedForeground)
                            }
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityElement(children: .combine)
                        }
                    }
                }
            }
            Button(open ? "Thu gọn" : "Xem danh sách") { withAnimation(.snappy18) { open.toggle() } }
                .buttonStyle(CraftButtonStyle(accent: .honey, kind: .soft, fullWidth: true, fontSize: 16))
        }
    }
}
