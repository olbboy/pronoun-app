import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ParentGateChallenge } from './ParentGateChallenge';

interface ParentGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnlocked: () => void;
}

/**
 * Adult-only Parent Gate in front of settings, sync and anything that leaves the app.
 * The dialog body unmounts when closed, so every opening draws a new challenge.
 */
export function ParentGateDialog({ open, onOpenChange, onUnlocked }: ParentGateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* No key gets focus on open: a highlighted "1" would read as a hint. */}
      <DialogContent className="short:w-[min(92vw,40rem)]" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Dành cho người lớn</DialogTitle>
          <DialogDescription className="sr-only">
            Bước xác nhận nhanh để bé không vô tình mở phần cài đặt của ba mẹ.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-3">
          <ParentGateChallenge
            onPassed={() => {
              onOpenChange(false);
              onUnlocked();
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
