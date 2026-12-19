import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Lock } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface ParentGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnlocked: () => void;
}

/**
 * Adult-only lightweight Parent Gate protecting settings, screen-time limits & custom words
 * from accidental toddler taps while taking <2 seconds for parents.
 */
export function ParentGateDialog({ open, onOpenChange, onUnlocked }: ParentGateDialogProps) {
  const [challenge, setChallenge] = useState({ a: 7, b: 5 });
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      const a = 4 + Math.floor(Math.random() * 6);
      const b = 3 + Math.floor(Math.random() * 6);
      setChallenge({ a, b });
      setAnswer('');
      setError('');
    }
  }, [open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (Number(answer.trim()) === challenge.a + challenge.b) {
      try {
        window.sessionStorage.setItem('vanvui_parent_unlocked', '1');
      } catch {
        // ignore storage restrictions
      }
      onOpenChange(false);
      onUnlocked();
    } else {
      setError('Kết quả chưa đúng, ba mẹ thử lại nhé.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ocean-soft text-ocean-ink">
            <Lock className="h-6 w-6" />
          </div>
          <DialogTitle>Cổng Ba Mẹ</DialogTitle>
          <DialogDescription>
            Bước xác nhận nhanh dành cho người lớn để giữ an toàn trải nghiệm học của bé.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-2xl bg-muted/70 p-4 text-center">
            <p className="text-sm font-semibold text-muted-foreground">Ba mẹ nhập kết quả phép tính nhỏ:</p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {challenge.a} + {challenge.b} = ?
            </p>
          </div>

          <Input
            type="number"
            inputMode="numeric"
            placeholder="Nhập đáp án..."
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setError('');
            }}
            aria-label="Đáp án phép tính Cổng Ba Mẹ"
            autoFocus
          />

          {error ? <p className="text-sm font-semibold text-coral-ink">{error}</p> : null}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button type="submit" variant="ocean" className="w-full">
              Mở Góc Ba Mẹ
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
