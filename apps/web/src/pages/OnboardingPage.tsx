import { BUDDY_AVATARS } from '@/components/phonics/IllustrationCard';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { audioEngine } from '@/lib/audio-engine';
import { apiConfig, platform } from '@/lib/platform';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { AvatarId } from '@vanvui/shared-contracts';
import { ArrowLeft, ArrowRight, GraduationCap, HeartHandshake, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const AGE_OPTIONS = [
  { age: 3, title: '3 tuổi', note: 'Làm quen âm & hình ảnh to' },
  { age: 4, title: '4 tuổi', note: 'Ghép tiếng 2 chữ & dấu thanh' },
  { age: 5, title: '5 tuổi', note: 'Phụ âm ghép & tập tô chữ' },
  { age: 6, title: '6 tuổi', note: 'Vần ghép & tự tin vào lớp 1' },
] as const;

const HAS_HARDWARE_KEYBOARD =
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export function OnboardingPage() {
  const { onboardChild, restoreBySyncCode } = useAppStore();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<'parent' | 'teacher'>('parent');
  const [displayName, setDisplayName] = useState('');
  const [ageYears, setAgeYears] = useState<number>(4);
  const [avatarId, setAvatarId] = useState<AvatarId>('ga-nang');
  const [submitting, setSubmitting] = useState(false);

  const [restoreMode, setRestoreMode] = useState(false);
  const [syncInput, setSyncInput] = useState('');
  const [restoreError, setRestoreError] = useState('');

  async function handleFinish() {
    if (submitting) return;
    setSubmitting(true);
    audioEngine.playCelebrationChime();
    void audioEngine.playPraise('onboard', { delayMs: 280 });
    await onboardChild({
      role,
      displayName: displayName.trim() || 'Bống',
      ageYears,
      avatarId,
    });
    setSubmitting(false);
    navigate('/hoc');
  }

  async function handleRestore() {
    if (!syncInput.trim()) return;
    setSubmitting(true);
    setRestoreError('');
    const ok = await restoreBySyncCode(syncInput.trim());
    setSubmitting(false);
    if (ok) {
      navigate('/hoc');
    } else {
      setRestoreError('Không tìm thấy Mã gia đình này trên máy chủ. Ba mẹ kiểm tra lại nhé.');
    }
  }

  return (
    <div className="min-h-dvh bg-background bg-paper-dots pb-[max(1.5rem,var(--sab))] pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] pt-[max(1.5rem,calc(var(--sat)+0.5rem))] sm:pb-10 sm:pl-[max(1.5rem,var(--sal))] sm:pr-[max(1.5rem,var(--sar))] sm:pt-[max(2.5rem,calc(var(--sat)+0.5rem))] short:pt-[max(0.75rem,var(--sat))]">
      <div className="mx-auto w-full max-w-xl">
        {/* Top Progress Header (Mobbin Duolingo ABC Onboarding) */}
        <div className="flex items-center gap-4">
          {step > 1 && !restoreMode ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              aria-label="Quay lại bước trước"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          ) : platform.shell === 'browser' ? (
            <Button asChild variant="outline" size="icon" aria-label="Về trang chủ">
              <Link to="/">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
          ) : null /* inside the app there is no landing page to go back to */}

          <div className="flex-1">
            <Progress value={restoreMode ? 100 : (step / 3) * 100} />
          </div>
          <span className="font-display text-sm font-bold tabular-nums text-muted-foreground">
            {restoreMode ? 'Đồng bộ' : `${step}/3`}
          </span>
        </div>

        <Card className="mt-6 p-6 sm:p-8">
          {restoreMode ? (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                  Nhập Mã gia đình đã có
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Dùng mã ẩn danh (ví dụ <strong className="text-foreground">GA-4829</strong>) để tải lại tiến độ học của bé từ máy khác.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sync-code-input">Mã gia đình</Label>
                <Input
                  id="sync-code-input"
                  placeholder="Ví dụ: GA-4829"
                  value={syncInput}
                  onChange={(e) => setSyncInput(e.target.value.toUpperCase())}
                />
              </div>
              {restoreError ? <p className="text-sm font-semibold text-coral-ink">{restoreError}</p> : null}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="button" variant="ocean" size="lg" className="flex-1" disabled={submitting} onClick={handleRestore}>
                  Khôi phục tiến độ
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={() => setRestoreMode(false)}>
                  Tạo hồ sơ mới
                </Button>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <img
                  src="/illustrations/mascot-ga-nang.webp"
                  alt="Bé Gà Nắng"
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
                />
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                    Ai đang đồng hành cùng bé?
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Miễn phí · Không quảng cáo · Không cần tài khoản.
                  </p>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playWoodTap(460);
                    setRole('parent');
                  }}
                  className={cn(
                    'tile-tactile flex min-h-32 flex-col items-start justify-between rounded-2xl p-5 text-left cursor-pointer',
                    role === 'parent' ? 'tile-coral-solid' : 'tile-coral'
                  )}
                >
                  <HeartHandshake className="h-8 w-8" />
                  <div>
                    <span className="block font-display text-xl font-extrabold">Ba / Mẹ ở nhà</span>
                    <span className="mt-0.5 block text-xs font-semibold opacity-85">
                      Cùng con chơi 10–15 phút mỗi ngày
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playWoodTap(520);
                    setRole('teacher');
                  }}
                  className={cn(
                    'tile-tactile flex min-h-32 flex-col items-start justify-between rounded-2xl p-5 text-left cursor-pointer',
                    role === 'teacher' ? 'tile-ocean-solid' : 'tile-ocean'
                  )}
                >
                  <GraduationCap className="h-8 w-8" />
                  <div>
                    <span className="block font-display text-xl font-extrabold">Cô / Thầy mầm non</span>
                    <span className="mt-0.5 block text-xs font-semibold opacity-85">
                      Minh họa ghép vần trên lớp học
                    </span>
                  </div>
                </button>
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <Button type="button" size="lg" className="w-full" onClick={() => setStep(2)}>
                  <span>Tiếp tục</span>
                  <ArrowRight className="h-5 w-5" />
                </Button>
                {apiConfig.syncAvailable ? (
                  <button
                    type="button"
                    onClick={() => setRestoreMode(true)}
                    className="min-h-11 text-sm font-bold text-ocean-ink underline-offset-4 hover:underline cursor-pointer"
                  >
                    Đã có Mã gia đình trên máy khác? Đồng bộ tại đây
                  </button>
                ) : null}
              </div>
            </div>
          ) : step === 2 ? (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                  Tên gọi ở nhà & độ tuổi của bé
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vần Vui không hỏi email hay số điện thoại — chỉ dùng tên gọi thân mật của bé.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="child-name">Tên gọi ở nhà của bé</Label>
                <Input
                  id="child-name"
                  placeholder="Ví dụ: Bống, Mít, Sóc, Na..."
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={24}
                  /* A touch keyboard would cover the age choices and the Continue button, so the field
                     only takes focus by itself where there is a real keyboard. */
                  autoFocus={HAS_HARDWARE_KEYBOARD}
                  enterKeyHint="done"
                  autoCapitalize="words"
                  autoComplete="off"
                  autoCorrect="off"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                />
              </div>

              <div className="space-y-2.5">
                <Label>Độ tuổi hiện tại của bé</Label>
                <div className="grid grid-cols-2 gap-3">
                  {AGE_OPTIONS.map((item) => {
                    const selected = ageYears === item.age;
                    return (
                      <button
                        key={item.age}
                        type="button"
                        onClick={() => {
                          audioEngine.playWoodTap(420 + item.age * 35);
                          setAgeYears(item.age);
                        }}
                        className={cn(
                          'tile-tactile flex min-h-24 flex-col items-start justify-center rounded-2xl p-4 text-left cursor-pointer',
                          selected ? 'tile-honey-solid' : 'tile-honey'
                        )}
                      >
                        <span className="font-display text-2xl font-extrabold">{item.title}</span>
                        <span className="mt-1 text-xs font-semibold opacity-85">{item.note}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button type="button" size="lg" className="w-full" onClick={() => setStep(3)}>
                <span>Chọn bạn đồng hành</span>
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                  Chọn bạn đồng hành cho bé {displayName.trim() || 'yêu'}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Bạn thú nhỏ sẽ đi cùng bé qua cả 6 chặng học vui.
                </p>
              </div>

              {/* 3-Column Circular Animal Picker (Mobbin Duolingo ABC pattern) */}
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {BUDDY_AVATARS.map((buddy) => {
                  const selected = avatarId === buddy.id;
                  return (
                    <button
                      key={buddy.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(540);
                        setAvatarId(buddy.id);
                      }}
                      className={cn(
                        'tile-tactile flex flex-col items-center rounded-2xl border-2 p-3.5 text-center cursor-pointer transition-colors',
                        selected
                          ? 'border-coral bg-coral-soft/75 shadow-craft-md'
                          : 'border-border bg-card hover:bg-muted/50'
                      )}
                    >
                      <div className={cn('h-20 w-20 overflow-hidden rounded-full p-1', buddy.bgClass)}>
                        <img
                          src={buddy.image}
                          alt={buddy.name}
                          className="h-full w-full rounded-full object-cover"
                        />
                      </div>
                      <span className="mt-2.5 font-display text-base font-extrabold text-foreground">
                        {buddy.name}
                      </span>
                      <span className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                        {buddy.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="bamboo"
                size="kid"
                className="w-full"
                disabled={submitting}
                onClick={handleFinish}
              >
                <Sparkles className="h-5 w-5" />
                <span>{submitting ? 'Đang mở Ngôi Làng...' : 'Vào học ngay!'}</span>
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
