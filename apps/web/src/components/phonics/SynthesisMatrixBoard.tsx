import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  getRimeAudioKey,
  getSpellAudioKeyForWord,
  spellRime,
  spellSyllable,
  type SynthesisMatrix,
  type SynthesisMatrixCell,
} from '@vanvui/phonics-engine';
import { CheckCircle2, Sparkles, Volume2 } from 'lucide-react';
import { useState } from 'react';

interface SynthesisMatrixBoardProps {
  matrix: SynthesisMatrix;
  onExploreCell?: (cellKey: string, totalExplored: number) => void;
  minExplorations?: number;
}

/**
 * Deep UI Module: Interactive SGK 1990/1996 Synthesis & Review Matrix
 * (Bài 7, Bài 22 quy tắc k, Bài 79 Ma trận 11×7 vần Tập 1, Bài 95 Sơ đồ vần đôi Tập 2).
 * Always wrapped in an internal horizontal scroll container so mobile 375px never overflows.
 */
export function SynthesisMatrixBoard({
  matrix,
  onExploreCell,
  minExplorations,
}: SynthesisMatrixBoardProps) {
  const [exploredKeys, setExploredKeys] = useState<Set<string>>(() => new Set());
  const [selectedPreview, setSelectedPreview] = useState<{
    label: string;
    detail: string;
    audioKey: string | null;
    fallbackTts: string;
  } | null>(null);

  function handleCellClick(rowKey: string, cell: SynthesisMatrixCell) {
    const cellKey = `${rowKey}:${cell.colKey}:${cell.label}`;
    const next = new Set(exploredKeys);
    next.add(cellKey);
    setExploredKeys(next);
    onExploreCell?.(cellKey, next.size);

    audioEngine.playWoodTap(490);

    if (cell.rime) {
      const spelled = spellRime(cell.rime);
      const audioKey = cell.audioKey ?? getRimeAudioKey(cell.rime);
      setSelectedPreview({
        label: cell.label,
        detail: spelled.displayText,
        audioKey,
        fallbackTts: spelled.ttsText,
      });
      void audioEngine.playClipOrSpeak(audioKey, spelled.ttsText);
      return;
    }

    const targetWord = cell.word ?? cell.label;
    const spelled = spellSyllable(targetWord);
    const audioKey = cell.audioKey ?? getSpellAudioKeyForWord(targetWord);
    setSelectedPreview({
      label: cell.label,
      detail: spelled.displayText,
      audioKey,
      fallbackTts: spelled.ttsText,
    });
    void audioEngine.playClipOrSpeak(audioKey, spelled.ttsText);
  }

  return (
    <Card className="overflow-hidden border border-border/80 bg-card p-4 shadow-craft-md sm:p-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <Badge variant="ocean">{matrix.sgkSource}</Badge>
          <h3 className="mt-2 font-display text-xl font-extrabold text-foreground sm:text-2xl">
            {matrix.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{matrix.subtitle}</p>
        </div>

        {minExplorations ? (
          <div
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-extrabold tabular-nums',
              exploredKeys.size >= minExplorations
                ? 'bg-bamboo-soft text-bamboo-ink'
                : 'bg-honey-soft text-honey-ink'
            )}
          >
            {exploredKeys.size >= minExplorations ? (
              <CheckCircle2 className="h-4 w-4 text-bamboo" />
            ) : (
              <Sparkles className="h-4 w-4 text-coral" />
            )}
            <span>
              Đã chạm {exploredKeys.size}/{minExplorations} ô
            </span>
          </div>
        ) : null}
      </div>

      {/* Live Preview Strip */}
      <div className="mt-4 flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/80 px-4 py-2.5">
        {selectedPreview ? (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-xl bg-coral-soft px-3 py-1 font-display text-xl font-extrabold text-coral-ink">
                {selectedPreview.label}
              </span>
              <span className="font-display text-sm font-bold text-ocean-ink sm:text-base">
                {selectedPreview.detail}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                void audioEngine.playClipOrSpeak(selectedPreview.audioKey, selectedPreview.fallbackTts)
              }
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-honey-soft px-3.5 py-1.5 font-display text-xs font-extrabold text-honey-ink hover:bg-honey/30 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              <span>Nghe lại</span>
            </button>
          </>
        ) : (
          <p className="text-sm font-semibold text-muted-foreground">
            Chạm vào bất kỳ ô chữ màu sáng nào trong bảng bên dưới để nghe đánh vần chuẩn nhé!
          </p>
        )}
      </div>

      {/* Mobile swipe hint for multi-column SGK matrices */}
      <p className="mt-3 text-right text-[11px] font-bold text-muted-foreground sm:hidden">
        Vuốt ngang bảng để xem hết các cột →
      </p>

      {/* Horizontally scrollable table inside card (zero page overflow on 375px mobile!) */}
      <div className="mt-2 max-w-full overflow-x-auto pb-1 sm:mt-4">
        <table className="w-full min-w-[460px] border-separate border-spacing-1.5 text-center">
          <thead>
            <tr>
              <th className="rounded-xl bg-muted/80 px-2.5 py-2 font-display text-xs font-extrabold text-muted-foreground">
                {matrix.mode === 'vowel_coda'
                  ? 'Nguyên âm'
                  : matrix.mode === 'rime_branch'
                    ? 'Nhóm vần'
                    : 'Âm đầu'}
              </th>
              {matrix.columns.map((col) => (
                <th
                  key={col.key}
                  className="rounded-xl bg-coral-soft/75 px-2 py-2 font-display text-sm font-extrabold text-coral-ink"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.rows.map((row) => (
              <tr key={row.key}>
                <th
                  scope="row"
                  className="rounded-xl bg-ocean-soft/85 px-2.5 py-2 text-center font-display text-base font-extrabold text-ocean-ink"
                >
                  <span>{row.label}</span>
                  {row.note ? (
                    <span className="mt-0.5 block text-[10px] font-bold leading-tight text-ocean-ink/80">
                      {row.note}
                    </span>
                  ) : null}
                </th>
                {row.cells.map((cell, idx) => {
                  if (!cell) {
                    return (
                      <td
                        key={`${row.key}-empty-${idx}`}
                        className="rounded-xl bg-muted/40 px-2 py-2 text-xs font-bold text-muted-foreground/45"
                        title="Không ghép trong chính tả Tiếng Việt"
                      >
                        —
                      </td>
                    );
                  }
                  const cellKey = `${row.key}:${cell.colKey}:${cell.label}`;
                  const visited = exploredKeys.has(cellKey);
                  return (
                    <td key={cellKey} className="p-0">
                      <button
                        type="button"
                        onClick={() => handleCellClick(row.key, cell)}
                        className={cn(
                          'tile-tactile flex min-h-11 w-full items-center justify-center rounded-xl px-2 py-1.5 font-display text-base font-extrabold cursor-pointer',
                          visited
                            ? 'bg-bamboo-soft text-bamboo-ink border border-bamboo/35 shadow-craft-sm'
                            : 'bg-background text-foreground border border-border/80 hover:bg-honey-soft/70'
                        )}
                      >
                        {cell.label}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
