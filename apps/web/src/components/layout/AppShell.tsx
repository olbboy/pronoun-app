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
export function AppShell({ children }: { children: React.ReactNode }) {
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
      <header className="sticky top-0 z-30 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] sm:px-6">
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
              className="hidden min-h-10 min-w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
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
                'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-2.5 font-display text-xs font-extrabold transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:px-3.5',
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
        <div className="mx-auto w-full max-w-6xl px-4 pt-3 sm:px-6">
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-4 sm:px-6 sm:pb-32 sm:pt-6">
        {children}
      </main>

      {/* Unified Floating World Dock (Mobile 5-slot + iPad/Desktop 6-slot Glass Dock) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2">
        {/* Mobile (< 640px): 5 Kid-First Landmarks, generous touch targets */}
        <nav
          aria-label="Thanh khám phá Ngôi Làng"
          className="world-glass pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[28px] p-1.5 sm:hidden"
        >
          {MOBILE_DOCK_ITEMS.map((item) => {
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
                  'flex min-h-14 flex-col items-center justify-center gap-1 rounded-[22px] px-1 font-display text-[11px] font-extrabold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] active:scale-[0.96] select-none',
                  active ? accent.activePill : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.6 : 2.1} />
                <span className="max-w-full truncate leading-none">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* iPad Portrait/Landscape & Desktop (>= 640px): Centered iPadOS 6-Landmark Glass Dock */}
        <nav
          aria-label="Thanh điều hướng Ngôi Làng"
          className="world-glass pointer-events-auto mx-auto hidden w-fit max-w-[calc(100vw-2rem)] grid-cols-6 gap-1.5 rounded-[30px] p-2 sm:grid"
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
                  'flex min-h-14 min-w-[92px] flex-col items-center justify-center gap-1 rounded-[22px] px-2.5 font-display text-xs font-extrabold transition-[background-color,color,transform] duration-150 active:scale-[0.96] select-none md:min-w-[106px]',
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
