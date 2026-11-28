import type { GameLogType, PlayerColor, TurnPhase } from '@monopoly/shared';

export const PLAYER_COLORS: Record<PlayerColor, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  purple: '#a855f7',
  pink: '#ec4899',
  teal: '#14b8a6',
};

export const GROUP_COLORS: Record<string, string> = {
  brown: '#8b5e3c',
  'light-blue': '#60a5fa',
  pink: '#ec4899',
  orange: '#f97316',
  red: '#ef4444',
  yellow: '#facc15',
  green: '#22c55e',
  'dark-blue': '#1d4ed8',
};

export const PHASE_LABELS: Record<TurnPhase | string, string> = {
  'waiting-to-roll': 'Ready to roll',
  rolling: 'Rolling dice',
  moving: 'Moving',
  'resolving-tile': 'Resolving space',
  'deciding-buy': 'Buy or pass',
  'deciding-tax': 'Choose tax',
  auction: 'Auction',
  'optional-actions': 'Optional actions',
  'rolling-for-jail': 'Rolling for doubles',
  'jail-options': 'Jail options',
  'end-turn': 'End turn',
};

export function phaseLabel(phase: string | null | undefined): string {
  if (!phase) return 'Waiting';
  return PHASE_LABELS[phase] ?? phase.replace(/-/g, ' ');
}

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

/** Duration of a single board step for token movement animations. */
export const MOVE_STEP_MS = 170;

/** Number of spaces travelled forward from `from` to `to` on a circular board. */
export function movementSteps(from: number, to: number, boardSize = 40): number {
  if (boardSize <= 0) return 0;
  return (((to - from) % boardSize) + boardSize) % boardSize;
}

/** Total animation time for a token move, clamped so long moves stay snappy. */
export function movementDuration(steps: number): number {
  if (steps <= 0) return 0;
  return Math.min(Math.max(steps * MOVE_STEP_MS, 240), 2200);
}

export const LOG_TYPE_STYLES: Partial<Record<GameLogType, { dot: string; text: string; label: string }>> = {
  roll: { dot: '#94a3b8', text: 'text-slate-300', label: 'Roll' },
  move: { dot: '#64748b', text: 'text-slate-300', label: 'Move' },
  buy: { dot: '#34d399', text: 'text-emerald-300', label: 'Purchase' },
  auction: { dot: '#22d3ee', text: 'text-cyan-300', label: 'Auction' },
  pay: { dot: '#f87171', text: 'text-red-300', label: 'Payment' },
  collect: { dot: '#4ade80', text: 'text-green-300', label: 'Collect' },
  card: { dot: '#fbbf24', text: 'text-amber-300', label: 'Card' },
  jail: { dot: '#fb923c', text: 'text-orange-300', label: 'Jail' },
  build: { dot: '#60a5fa', text: 'text-blue-300', label: 'Build' },
  mortgage: { dot: '#c084fc', text: 'text-purple-300', label: 'Mortgage' },
  trade: { dot: '#f472b6', text: 'text-pink-300', label: 'Trade' },
  bankrupt: { dot: '#dc2626', text: 'text-red-400', label: 'Bankrupt' },
  eliminate: { dot: '#dc2626', text: 'text-red-400', label: 'Eliminated' },
  win: { dot: '#facc15', text: 'text-yellow-300', label: 'Win' },
  system: { dot: '#64748b', text: 'text-slate-400', label: 'System' },
};

export function playerInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
