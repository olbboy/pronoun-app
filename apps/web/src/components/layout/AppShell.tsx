import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Button } from '@/components/ui/button';
import {
  getMobileDockDestinations,
  getTabletDesktopDockDestinations,
  isDestinationActive,
  WORLD_ACCENT_STYLES,
} from '@/components/world/worldDestinations';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Flame, Home, Lock, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ParentGateDialog } from './ParentGateDialog';

const MOBILE_DOCK_ITEMS = getMobileDockDestinations();
const FULL_DOCK_ITEMS = getTabletDesktopDockDestinations();

/**
 * Adaptive Learning World Shell (Mobile · iPad Portrait/Landscape · Desktop · PWA/Capacitor-ready).
 * Replaces the old fixed 256px SaaS left sidebar with a sunlit storybook canvas,
 * compact translucent top HUD, and centered floating iPadOS/Mobile World Dock.
 */
export function AppShell({
  children,
  dock = true,
}: {
  children: React.ReactNode;
  /** false on a page where the child is busy with a game: the floating dock would lie over it. */
  dock?: boolean;
}) {
  const { state, toggleMute, screenTimeReached, dismissScreenTimeReminder, minutesUsedToday } =
    useAppStore();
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
    <div className="bg-world-canvas flex min-h-dvh flex-col text-foreground">
      {/* Floating Translucent World Top HUD (safe-area-inset-top ready for iPhone/iPad) */}
      {/* Left padding also clears the iPadOS window controls (--wc-left) and, in a short landscape
          window, the side rail. There the bar scrolls away with the page: height is the scarce axis. */}
      <header className="sticky top-0 z-30 pl-[max(0.75rem,var(--sal),var(--wc-left))] pr-[max(0.75rem,var(--sar))] pt-[max(0.6rem,var(--sat))] sm:pl-[max(1.5rem,var(--sal),var(--wc-left))] sm:pr-[max(1.5rem,var(--sar))] short:static short:pl-[calc(max(0.5rem,var(--sal))+var(--rail-w)+0.75rem)] short:pt-[max(0.5rem,var(--sat))]">
        <div className="world-glass mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full px-2 py-1.5 sm:px-3.5 sm:py-2">
          {/* Left: Buddy Home Pill + Quiet Portal Link */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/hoc"
              onClick={() => audioEngine.playWoodTap(470)}
              className="flex min-h-11 min-w-0 items-center gap-2 rounded-full pr-2.5 transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-muted/70 active:scale-[0.96]"
              aria-label="Về Ngôi Làng Vần Vui"
            >
              <img
                src={buddy.image}
                alt={state.profile ? `Bé ${state.profile.displayName}` : 'Bé Gà Nắng'}
                className="h-10 w-10 shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10 shadow-craft-sm"
              />
              <div className="min-w-0">
                <span className="block truncate font-display text-sm font-extrabold leading-tight text-foreground sm:text-base">
                  {state.profile ? `Bé ${state.profile.displayName}` : 'Vần Vui'}
                </span>
                <span className="hidden text-[11px] font-bold leading-none text-muted-foreground sm:block">
                  {state.profile ? `${state.profile.ageYears} tuổi · Ngôi Làng Học Vần` : 'Ngôi Làng Đánh Vần'}
                </span>
              </div>
            </Link>

            <Link
              to="/"
              aria-label="Về trang giới thiệu Vần Vui"
              className="hidden min-h-10 min-w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex standalone:hidden!"
            >
              <Home className="h-4 w-4" />
            </Link>
          </div>

          {/* Right: Compact Kid Rewards + Sound + Tucked Parent Gate */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              aria-label="Chuỗi ngày học"
              className="inline-flex min-h-10 items-center gap-1 rounded-full bg-coral-soft/90 px-2.5 py-1 font-display text-sm font-extrabold tabular-nums text-coral-ink sm:px-3"
            >
              <Flame className="h-4 w-4 shrink-0" />
              <span>{state.profile?.streakDays ?? 1}</span>
            </div>

            <div
              aria-label="Tổng số sao"
              className="inline-flex min-h-10 items-center gap-1 rounded-full bg-honey-soft/95 px-2.5 py-1 font-display text-sm font-extrabold tabular-nums text-honey-ink sm:px-3"
            >
              <Star className="h-4 w-4 shrink-0 fill-current" />
              <span>{state.profile?.totalStars ?? 0}</span>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={state.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border/75 bg-card/90 text-foreground shadow-craft-sm transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-muted enabled:active:scale-[0.96] cursor-pointer"
            >
              {state.muted ? <VolumeX className="h-5 w-5 text-muted-foreground" /> : <Volume2 className="h-5 w-5 text-ocean" />}
            </button>

            <button
              type="button"
              onClick={handleParentNav}
              aria-label="Mở Góc Ba Mẹ"
              className={cn(
                'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-2 font-display text-xs font-extrabold transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:px-3.5',
                onParentRoute
                  ? 'border-ocean/40 bg-ocean-soft text-ocean-ink shadow-craft-sm'
                  : 'border-border/75 bg-card/80 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Ba Mẹ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Gentle Eye-Rest Reminder */}
      {screenTimeReached ? (
        <div className="mx-auto w-full max-w-6xl pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] pt-3 sm:pl-[max(1.5rem,var(--sal))] sm:pr-[max(1.5rem,var(--sar))] short:pl-[calc(max(0.5rem,var(--sal))+var(--rail-w)+0.75rem)]">
          <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-honey/45 bg-honey-soft/95 px-4 py-3.5 shadow-craft-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 shrink-0 text-coral" />
              <p className="text-sm font-bold text-foreground">
                Bé đã chơi rất giỏi ({minutesUsedToday} phút hôm nay)! Cùng cho mắt nghỉ 5 phút nhìn ra xa nhé.
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={dismissScreenTimeReminder}>
              Đã nghỉ mắt rồi
            </Button>
          </div>
        </div>
      ) : null}

      {/* Full-Width Adaptive World Canvas */}
      <main
        className={cn(
          dock ? 'pb-32' : 'pb-[max(2rem,var(--sab))]',
          'mx-auto w-full max-w-6xl flex-1 pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] pt-4 sm:pl-[max(1.5rem,var(--sal))] sm:pr-[max(1.5rem,var(--sar))] sm:pt-6 short:pb-[max(1.25rem,var(--sab))] short:pl-[calc(max(0.5rem,var(--sal))+var(--rail-w)+0.75rem)] short:pt-3'
        )}
      >
        {children}
      </main>

      {/* Unified Floating World Dock (Mobile 5-slot + iPad/Desktop 7-slot Glass Dock) */}
      {/* Short landscape window (iPhone on its side): the dock turns into a side rail on the left,
          so the low screen keeps its full height for the lesson. */}
      <div
        className={cn(
          !dock && 'hidden',
          'pointer-events-none fixed inset-x-0 bottom-0 z-30 pb-[max(0.65rem,var(--sab))] pl-[max(0.75rem,var(--sal))] pr-[max(0.75rem,var(--sar))] pt-2 short:inset-x-auto short:inset-y-0 short:left-0 short:flex short:items-center short:py-[max(0.5rem,var(--sab))] short:pl-[max(0.5rem,var(--sal))] short:pr-0'
        )}
      >
        {/* Phone (< 640px) and short landscape: 5 Kid-First Landmarks, generous touch targets */}
        <nav
          aria-label="Thanh khám phá Ngôi Làng"
          className="world-glass pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[28px] p-1.5 sm:hidden short:mx-0 short:grid! short:w-(--rail-w) short:max-w-none short:grid-cols-1 short:rounded-[26px]"
        >
          {MOBILE_DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            // Đồng Thơ has no slot here; it is reached from the village, so the village stays lit.
            const active =
              isDestinationActive(location.pathname, item.to) ||
              (item.id === 'village' && isDestinationActive(location.pathname, '/dong-tho'));
            const accent = WORLD_ACCENT_STYLES[item.accent];
            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={() => audioEngine.playWoodTap(490)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] px-0.5 font-display text-[11px] tracking-tight font-extrabold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] active:scale-[0.96] select-none short:gap-0.5 short:rounded-[20px] short:text-[10px]',
                  active ? accent.activePill : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.6 : 2.1} />
                <span className="max-w-full truncate leading-[1.35]">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* iPad Portrait/Landscape & Desktop (>= 640px): Centered iPadOS 7-Landmark Glass Dock */}
        <nav
          aria-label="Thanh điều hướng Ngôi Làng"
          className="world-glass pointer-events-auto mx-auto hidden w-fit max-w-[calc(100vw-2rem)] grid-cols-7 gap-1 rounded-[30px] md:gap-1.5 p-2 sm:grid short:hidden!"
        >
          {FULL_DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isDestinationActive(location.pathname, item.to);
            const accent = WORLD_ACCENT_STYLES[item.accent];
            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={() => audioEngine.playWoodTap(490)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-14 min-w-[78px] flex-col items-center justify-center gap-1 rounded-[22px] px-2 font-display text-xs font-extrabold transition-[background-color,color,transform] duration-150 active:scale-[0.96] select-none md:min-w-[92px] lg:min-w-[106px]',
                  active
                    ? accent.activePill
                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.5 : 2.1} />
                <span className="whitespace-nowrap leading-none">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <ParentGateDialog
        open={gateOpen}
        onOpenChange={setGateOpen}
        onUnlocked={() => navigate('/phu-huynh')}
      />
    </div>
  );
}
