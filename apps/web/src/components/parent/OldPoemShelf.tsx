import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { platform } from '@/lib/platform';
import { OLD_POEM_BOOKS } from '@vanvui/phonics-engine';
import { ExternalLink } from 'lucide-react';

const SCANS_URL = 'https://thuongmaitruongxua.vn/sach/ban-scan-tu-lieu-hoc-sinh-xua/tho-thieu-nhi-xua/';

const DECADES = [
  { label: 'Trước 1975', from: 0, to: 1974 },
  { label: '1975 đến 1979', from: 1975, to: 1979 },
  { label: 'Những năm 1980', from: 1980, to: 1989 },
  { label: 'Từ 1990', from: 1990, to: 9999 },
].map((decade) => ({
  ...decade,
  books: OLD_POEM_BOOKS.filter((book) => book.year >= decade.from && book.year <= decade.to).sort(
    (a, b) => a.year - b.year || a.title.localeCompare(b.title, 'vi')
  ),
}));

/** For parents: the old poetry books of their own childhood, to look up and read together. */
export function OldPoemShelf() {
  return (
    <Card data-testid="old-poem-shelf">
      <CardHeader>
        <CardTitle>Tủ sách thơ thiếu nhi xưa ({OLD_POEM_BOOKS.length} cuốn)</CardTitle>
        <CardDescription>
          Những tập thơ ba mẹ, ông bà có thể đã đọc ngày bé, được Thương Mái Trường Xưa chụp lại. Vần Vui chỉ ghi tên
          sách và tác giả, vì phần lớn các bài thơ còn trong thời hạn bảo hộ quyền tác giả.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* The iOS app has no way out to the web, so the link belongs to the web edition only. */}
        {platform.isNative ? null : (
          <Button asChild variant="secondary" size="lg">
            <a href={SCANS_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-5 w-5" />
              Mở trang sách để đọc cùng con
            </a>
          </Button>
        )}
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {DECADES.map(({ label, books }) => (
            <section key={label} aria-label={label}>
              <h3 className="font-display text-base font-extrabold text-honey-ink">{label}</h3>
              <ul className="mt-1 divide-y divide-border/70">
                {books.map((book) => (
                  <li key={`${book.title}-${book.year}`} className="flex items-baseline justify-between gap-4 py-2">
                    <span className="min-w-0">
                      <span className="font-bold text-foreground">{book.title}</span>
                      <span className="block text-sm text-muted-foreground">{book.author ?? 'Trang sách không ghi tác giả'}</span>
                    </span>
                    <span className="max-w-[45%] shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                      {book.publisher}, {book.year}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
