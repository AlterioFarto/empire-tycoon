import { useEffect, useState, type ReactNode } from 'react';
import type { Player } from '@monopoly/shared';
import { PLAYER_COLORS, formatMoney, phaseLabel } from '../lib/ui.js';

/* ── Responsive helper ─────────────────────────────────────── */

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    setMatches(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/* ── Small shared pieces ───────────────────────────────────── */

export function PlayerDot({ color, size = 10, glow = false }: { color: string; size?: number; glow?: boolean }) {
  const token = PLAYER_COLORS[color as keyof typeof PLAYER_COLORS] ?? color;
  return (
    <span
      className="inline-block shrink-0 rounded-full border border-white/50"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 32%, #ffffff 0%, ${token} 46%, ${token} 76%, rgba(0,0,0,0.55) 100%)`,
        boxShadow: glow ? `0 0 0 3px ${token}22, 0 0 12px ${token}88` : '0 1px 3px rgba(0,0,0,0.45)',
      }}
      aria-hidden
    />
  );
}

export function Panel({
  title,
  action,
  children,
  className = '',
  bodyClassName = '',
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`ui-panel ${className}`}>
      {(title || action) && (
        <header className="ui-panel-header">
          {typeof title === 'string' ? <h2 className="ui-panel-title">{title}</h2> : title}
          {action}
        </header>
      )}
      <div className={`min-h-0 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/* ── Header ────────────────────────────────────────────────── */

interface StatusItem {
  label: string;
  value: string;
  tone?: 'default' | 'gold' | 'emerald';
}

interface GameHeaderProps {
  modeLabel: string;
  currentPlayer: Player | null;
  phase: string | null;
  statusItems?: StatusItem[];
  onSettings?: () => void;
  onLeave: () => void;
  leaveLabel?: string;
}

export function GameHeader({
  modeLabel,
  currentPlayer,
  phase,
  statusItems = [],
  onSettings,
  onLeave,
  leaveLabel = 'Leave',
}: GameHeaderProps) {
  const currentColor = currentPlayer?.color ?? 'teal';
  const playersToken = currentPlayer ? PLAYER_COLORS[currentPlayer.color] : '#64748b';

  return (
    <header className="relative z-20 shrink-0 border-b border-white/[0.07] bg-slate-950/55 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-2 px-2.5 sm:h-16 sm:gap-3 sm:px-4 lg:px-5">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 text-slate-950 shadow-lg shadow-amber-950/30 sm:h-10 sm:w-10">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 9 12 3l9 6-9 6-9-6Z" />
              <path d="m3 15 9 6 9-6" />
            </svg>
          </div>
          <div className="hidden min-w-0 leading-tight min-[380px]:block">
            <div className="truncate font-serif text-[15px] font-black uppercase tracking-[0.13em] text-amber-100 sm:text-[17px]">
              Empire Tycoon
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              <span className="h-1 w-1 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
              {modeLabel}
            </div>
          </div>
        </div>

        {/* Current turn */}
        <div className="mx-auto flex min-w-0 max-w-md flex-1 items-center justify-center">
          <div className="flex min-w-0 max-w-full items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.035] py-1.5 pl-2 pr-2.5 sm:gap-3 sm:py-2 sm:pl-2.5 sm:pr-3">
            <span className="relative flex h-7 w-7 shrink-0 items-center justify-center sm:h-8 sm:w-8">
              <span
                className="absolute inset-0 rounded-full opacity-25 animate-soft-pulse"
                style={{ backgroundColor: playersToken }}
              />
              <PlayerDot color={currentColor} size={13} glow />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-slate-500 sm:text-[9px]">
                Current turn
              </div>
              <div className="flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-[12.5px] font-semibold text-slate-100 sm:text-sm">
                  {currentPlayer?.name ?? 'Waiting for players'}
                </span>
                {currentPlayer && (
                  <span className="hidden shrink-0 font-mono text-[10px] text-emerald-300 tabular-nums min-[460px]:inline sm:text-[11px]">
                    {formatMoney(currentPlayer.money)}
                  </span>
                )}
              </div>
            </div>
            <span className="hidden shrink-0 rounded-full border border-amber-300/15 bg-amber-300/[0.07] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-amber-200/90 sm:block">
              {phaseLabel(phase)}
            </span>
          </div>
        </div>

        {/* Status + actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {statusItems.map((item) => (
            <div
              key={item.label}
              className={`hidden items-center gap-2 rounded-xl border px-2.5 py-1.5 lg:flex ${
                item.tone === 'gold'
                  ? 'border-amber-300/20 bg-amber-300/[0.07]'
                  : item.tone === 'emerald'
                    ? 'border-emerald-300/20 bg-emerald-300/[0.07]'
                    : 'border-white/10 bg-white/[0.035]'
              }`}
            >
              <span className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                {item.label}
              </span>
              <span
                className={`font-mono text-[11px] font-semibold tabular-nums ${
                  item.tone === 'gold'
                    ? 'text-amber-200'
                    : item.tone === 'emerald'
                      ? 'text-emerald-300'
                      : 'text-slate-200'
                }`}
              >
                {item.value}
              </span>
            </div>
          ))}

          {onSettings && (
            <button className="btn-icon" onClick={onSettings} title="House rules" aria-label="House rules">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.12.36.38.66.73.85.25.14.53.21.81.21H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </button>
          )}

          <button className="btn-ghost gap-1.5 px-2.5 py-2" onClick={onLeave} title={leaveLabel}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5M21 12H9" />
            </svg>
            <span className="hidden sm:inline">{leaveLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/* ── Tabbed command panel ──────────────────────────────────── */

export type GameTabIcon = 'dice' | 'players' | 'log' | 'chat' | 'building' | 'bank';

export interface GameTab {
  id: string;
  label: string;
  icon?: GameTabIcon;
  badge?: number;
  content: ReactNode;
}

function TabIcon({ icon }: { icon: GameTabIcon }) {
  const common = {
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (icon) {
    case 'players':
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'log':
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...common}>
          <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        </svg>
      );
    case 'building':
      return (
        <svg {...common}>
          <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1" />
        </svg>
      );
    case 'bank':
      return (
        <svg {...common}>
          <path d="m3 10 9-6 9 6M4 10h16v10H4zM8 14v2M12 14v2M16 14v2" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="9" cy="9" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="9" r="1" fill="currentColor" stroke="none" />
          <circle cx="9" cy="15" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="15" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

export function SideTabs({ tabs, className = '' }: { tabs: GameTab[]; className?: string }) {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? '');
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  return (
    <div className={`ui-panel ${className}`}>
      <div role="tablist" className="flex shrink-0 gap-1 border-b border-white/[0.07] p-1.5">
        {tabs.map((tab) => {
          const selected = tab.id === active?.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={selected}
              className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                selected
                  ? 'bg-white/[0.09] text-white shadow-sm'
                  : 'text-slate-500 hover:bg-white/[0.04] hover:text-slate-300'
              }`}
              onClick={() => setActiveId(tab.id)}
            >
              {tab.icon && <TabIcon icon={tab.icon} />}
              <span>{tab.label}</span>
              {!!tab.badge && tab.badge > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-3">{active?.content}</div>
    </div>
  );
}

/* ── Game layout ───────────────────────────────────────────── */

interface GameLayoutProps {
  header: ReactNode;
  notices?: ReactNode;
  board: ReactNode;
  left: ReactNode;
  right: ReactNode;
  tabs: GameTab[];
}

export function GameLayout({ header, notices, board, left, right, tabs }: GameLayoutProps) {
  const isDesktop = useMediaQuery('(min-width: 1280px)');
  const isTablet = useMediaQuery('(min-width: 768px)');
  const isShortLandscape = useMediaQuery('(orientation: landscape) and (max-height: 620px)');

  if (isDesktop) {
    return (
      <div className="game-screen flex flex-col overflow-hidden">
        {notices}
        {header}
        <main className="grid min-h-0 flex-1 grid-cols-[326px_minmax(0,1fr)_270px] gap-3 p-3 2xl:grid-cols-[352px_minmax(0,1fr)_288px] 2xl:gap-4 2xl:p-4">
          <aside className="ui-scroll min-h-0 overflow-y-auto pr-0.5">
            <div className="flex h-full min-h-0 flex-col gap-3">{left}</div>
          </aside>
          <section className="board-fit min-h-0 min-w-0 p-0.5">{board}</section>
          <aside className="ui-scroll min-h-0 overflow-y-auto pr-0.5">
            <div className="flex h-full min-h-0 flex-col gap-3">{right}</div>
          </aside>
        </main>
      </div>
    );
  }

  if (isTablet) {
    return (
      <div className="game-screen flex flex-col overflow-hidden">
        {notices}
        {header}
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_296px] gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_332px]">
          <section className="board-fit min-h-0 min-w-0 p-0.5">{board}</section>
          <SideTabs tabs={tabs} className="min-h-0" />
        </main>
      </div>
    );
  }

  if (isShortLandscape) {
    return (
      <div className="game-screen flex flex-col overflow-hidden">
        {notices}
        {header}
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_284px] gap-2 p-2">
          <section className="board-fit min-h-0 min-w-0">{board}</section>
          <SideTabs tabs={tabs} className="min-h-0" />
        </main>
      </div>
    );
  }

  return (
    <div className="game-screen flex flex-col overflow-hidden">
      {notices}
      {header}
      <main className="flex min-h-0 flex-1 flex-col gap-2 p-2">
        <section className="board-fit min-h-0 flex-1">{board}</section>
        <SideTabs tabs={tabs} className="h-[35dvh] max-h-[296px] min-h-[172px] shrink-0" />
      </main>
    </div>
  );
}

/* ── Overlays ──────────────────────────────────────────────── */

export function WinnerOverlay({
  winner,
  onLeave,
}: {
  winner: Player | null;
  onLeave: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-amber-300/20 bg-gradient-to-b from-slate-900 to-slate-950 p-8 text-center shadow-2xl">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-200 to-amber-600 text-slate-950 shadow-xl shadow-amber-950/40">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M6 3h12l1 6a7 7 0 0 1-14 0l1-6Zm0 2H4a2 2 0 0 0 0 4h1.2A6.5 6.5 0 0 1 4 6l2-1Zm12 0 2 1a6.5 6.5 0 0 1-1.2 3H20a2 2 0 0 0 0-4h-2ZM10 17h4v2h3v2H7v-2h3v-2Z" />
          </svg>
        </div>
        <p className="relative mt-4 text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-200/80">
          Game over
        </p>
        <h2 className="relative mt-1.5 font-serif text-2xl font-black tracking-tight text-white">
          {winner?.name ?? 'The tycoon'} wins!
        </h2>
        <p className="relative mt-2 text-sm leading-relaxed text-slate-400">
          Every district is on the table. An empire worth remembering.
        </p>
        <button className="btn-gold relative mt-6 w-full" onClick={onLeave}>
          Back to menu
        </button>
      </div>
    </div>
  );
}

export function GameToast({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'error' | 'gold' }) {
  const styles =
    tone === 'error'
      ? 'border-red-400/30 bg-red-950/90 text-red-100'
      : tone === 'gold'
        ? 'border-amber-300/30 bg-amber-950/90 text-amber-100'
        : 'border-white/10 bg-slate-900/95 text-slate-100';
  return (
    <div className={`toast-in fixed left-1/2 top-3 z-50 -translate-x-1/2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-2xl backdrop-blur ${styles}`}>
      {children}
    </div>
  );
}
