import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  Blocks,
  BookOpen,
  BookOpenText,
  Box,
  Compass,
  Flame,
  Lock,
  Music,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ParentGateDialog } from './ParentGateDialog';

const DESKTOP_NAV_ITEMS = [
  { to: '/hoc', label: 'Lộ trình', shortLabel: 'Lộ trình', icon: Compass },
  { to: '/xuong-3d', label: 'Xưởng 3D', shortLabel: 'Xưởng 3D', icon: Box },
  { to: '/tap-doc', label: 'Tập đọc', shortLabel: 'Tập đọc', icon: BookOpenText },
  { to: '/ghep-van', label: 'Ghép vần', shortLabel: 'Ghép vần', icon: Blocks },
  { to: '/thanh-dieu', label: 'Thanh điệu', shortLabel: 'Dấu thanh', icon: Music },
  { to: '/kho-chu', label: 'Kho chữ', shortLabel: 'Kho chữ', icon: BookOpen },
] as const;

const MOBILE_NAV_ITEMS = [
  { to: '/hoc', label: 'Lộ trình', shortLabel: 'Lộ trình', icon: Compass },
  { to: '/tap-doc', label: 'Tập đọc', shortLabel: 'Tập đọc', icon: BookOpenText },
  { to: '/ghep-van', label: 'Ghép vần', shortLabel: 'Ghép vần', icon: Blocks },
  { to: '/thanh-dieu', label: 'Thanh điệu', shortLabel: 'Dấu thanh', icon: Music },
  { to: '/kho-chu', label: 'Kho chữ', shortLabel: 'Kho chữ', icon: BookOpen },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, toggleMute, screenTimeReached, dismissScreenTimeReminder, minutesUsedToday } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [gateOpen, setGateOpen] = useState(false);

  const buddy = getBuddyMeta(state.profile?.avatarId);
  const onParentRoute = location.pathname === '/phu-huynh';

  function handleParentNav() {
    if (onParentRoute) return;
    setGateOpen(true);
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Desktop Left Rail (Mobbin Duolingo + Montessori Atelier) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-border/80 bg-card/90 px-4 py-6 lg:flex">
        <div>
          <Link to="/" className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
            <img
              src="/illustrations/mascot-ga-nang.webp"
              alt="Bé Gà Nắng — Vần Vui"
              className="h-11 w-11 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
            />
            <div>
              <span className="block font-display text-xl font-extrabold leading-none text-foreground">
                Vần Vui
              </span>
              <span className="mt-0.5 block text-xs font-semibold text-muted-foreground">
                Đánh vần 3–6 tuổi
              </span>
            </div>
          </Link>

          <nav aria-label="Điều hướng chính" className="mt-7 space-y-2">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'flex min-h-14 items-center gap-3.5 rounded-2xl px-4 font-display text-base font-bold transition-[background-color,color,transform] duration-150',
                    active
                      ? 'bg-coral-soft text-coral-ink shadow-craft-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          {state.profile ? (
            <div className="flex items-center gap-3 rounded-2xl bg-muted/70 p-3">
              <img
                src={buddy.image}
                alt={buddy.name}
                className="h-11 w-11 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-foreground">
                  Bé {state.profile.displayName}
                </p>
                <p className="text-xs font-semibold text-muted-foreground tabular-nums">
                  {state.profile.ageYears} tuổi · {state.profile.totalStars} sao
                </p>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleParentNav}
            className={cn(
              'flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 font-display text-sm font-bold transition-colors cursor-pointer',
              onParentRoute
                ? 'border-ocean/35 bg-ocean-soft text-ocean-ink'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Lock className="h-4 w-4" />
            <span>Góc Ba Mẹ</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:pl-64">
        {/* Compact Top Status Header */}
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/92 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
            <Link to="/hoc" className="flex min-w-0 items-center gap-2 lg:hidden">
              <img
                src={buddy.image}
                alt={state.profile ? `Bé ${state.profile.displayName}` : 'Vần Vui'}
                className="h-10 w-10 shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
              />
              <span className="hidden truncate font-display text-lg font-extrabold text-foreground sm:inline">
                {state.profile ? `Bé ${state.profile.displayName}` : 'Vần Vui'}
              </span>
            </Link>

            <div className="hidden items-center gap-2 lg:flex">
              <span className="font-display text-sm font-bold text-muted-foreground">
                {state.profile
                  ? `Xin chào bé ${state.profile.displayName} (${state.profile.ageYears} tuổi)`
                  : 'Ngôi Làng Đánh Vần Tiếng Việt'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/xuong-3d"
                aria-label="Mở Xưởng Gỗ 3D"
                className={cn(
                  'inline-flex min-h-11 items-center gap-1 rounded-xl border px-2.5 font-display text-xs font-extrabold shadow-craft-sm transition-colors lg:hidden',
                  location.pathname === '/xuong-3d'
                    ? 'border-coral bg-coral text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted'
                )}
              >
                <Box className="h-4 w-4" />
                <span>3D</span>
              </Link>
              <div
                aria-label="Chuỗi ngày học"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 font-display text-sm font-bold tabular-nums text-coral-ink"
              >
                <Flame className="h-4 w-4" />
                <span>{state.profile?.streakDays ?? 1}</span>
              </div>
              <div
                aria-label="Tổng số sao"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-honey-soft px-3 py-1 font-display text-sm font-bold tabular-nums text-honey-ink"
              >
                <Star className="h-4 w-4 fill-current" />
                <span>{state.profile?.totalStars ?? 0}</span>
              </div>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={state.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-craft-sm transition-colors hover:bg-muted cursor-pointer"
              >
                {state.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={handleParentNav}
                aria-label="Mở Góc Ba Mẹ"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-craft-sm transition-colors hover:bg-muted hover:text-foreground cursor-pointer lg:hidden"
              >
                <Lock className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Gentle Montessori Screen-Time Eye-Rest Reminder */}
        {screenTimeReached ? (
          <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-honey/40 bg-honey-soft px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 shrink-0 text-coral" />
                <p className="text-sm font-semibold text-foreground">
                  Bé đã học rất chăm chỉ ({minutesUsedToday} phút hôm nay)! Nghỉ mắt 5 phút nhìn ra xa nhé bé ơi.
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={dismissScreenTimeReminder}>
                Đã nghỉ mắt rồi
              </Button>
            </div>
          </div>
        ) : null}

        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>
      </div>

      {/* Mobile Bottom 5-Tab Icon-First Navigation (Apple HIG / Mobbin Duolingo 5-tab bar) */}
      <nav
        aria-label="Thanh điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/96 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 font-display text-[11px] font-bold transition-colors',
                  active ? 'bg-coral-soft text-coral-ink' : 'text-muted-foreground'
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                <span className="truncate leading-none">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ParentGateDialog
        open={gateOpen}
        onOpenChange={setGateOpen}
        onUnlocked={() => navigate('/phu-huynh')}
      />
    </div>
  );
}
