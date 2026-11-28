import { motion } from 'framer-motion';
import type { DiceRoll } from '@monopoly/shared';

interface DiceRollProps {
  roll: DiceRoll | null;
  rolling: boolean;
  onRoll: () => void;
  canRoll: boolean;
  phase: string;
  hint?: string;
}

const DOT_PATTERNS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 2], [2, 0]],
  3: [[0, 2], [1, 1], [2, 0]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

function Die({ value, rolling, delay }: { value: number; rolling: boolean; delay: number }) {
  const dots = DOT_PATTERNS[rolling ? 6 : value] ?? [];

  return (
    <motion.div
      className="grid h-[52px] w-[52px] grid-cols-3 grid-rows-3 gap-1 rounded-2xl border border-white/70 bg-gradient-to-br from-white to-slate-200 p-2 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.9),inset_0_1px_0_#fff] sm:h-14 sm:w-14"
      animate={
        rolling
          ? { rotate: [0, -9, 9, -6, 6, 0], y: [0, -3, 0, -2, 0], scale: [1, 1.04, 0.97, 1.02, 1] }
          : { rotate: 0, y: 0, scale: 1 }
      }
      transition={
        rolling
          ? { duration: 0.55, repeat: Infinity, ease: 'easeInOut', delay }
          : { type: 'spring', stiffness: 320, damping: 22 }
      }
      aria-label={`Die showing ${value}`}
    >
      {Array.from({ length: 3 }, (_, row) =>
        Array.from({ length: 3 }, (_, col) => {
          const active = dots.some(([r, c]) => r === row && c === col);
          return (
            <span key={`${row}-${col}`} className="flex items-center justify-center">
              {active && (
                <span className="h-[7px] w-[7px] rounded-full bg-slate-900 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)] sm:h-2 sm:w-2" />
              )}
            </span>
          );
        }),
      )}
    </motion.div>
  );
}

export function DiceRollDisplay({ roll, rolling, onRoll, canRoll, phase, hint }: DiceRollProps) {
  const isWaitingToRoll = phase === 'waiting-to-roll';
  const defaultHint = isWaitingToRoll
    ? 'Roll to begin your turn.'
    : 'Finish the current decision before rolling again.';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2.5">
          {rolling ? (
            <>
              <Die value={1} rolling delay={0} />
              <Die value={2} rolling delay={0.08} />
            </>
          ) : roll ? (
            <>
              <Die value={roll.die1} rolling={false} delay={0} />
              <Die value={roll.die2} rolling={false} delay={0} />
            </>
          ) : (
            <>
              <div className="grid h-[52px] w-[52px] place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.025] text-slate-600 sm:h-14 sm:w-14">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
                  <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
                </svg>
              </div>
              <div className="grid h-[52px] w-[52px] place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.025] text-slate-600 sm:h-14 sm:w-14">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
                  <circle cx="12" cy="12" r="1" fill="currentColor" />
                  <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
                </svg>
              </div>
            </>
          )}
        </div>

        <div className="text-right">
          {roll && !rolling ? (
            <>
              <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Total
              </div>
              <div className="font-mono text-2xl font-bold leading-none text-white tabular-nums">
                {roll.total}
              </div>
              {roll.isDoubles && (
                <motion.div
                  className="mt-1 inline-flex items-center gap-1 rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                >
                  Doubles
                </motion.div>
              )}
            </>
          ) : (
            <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-600">
              {rolling ? 'Rolling' : 'Awaiting roll'}
            </div>
          )}
        </div>
      </div>

      <button
        className={`${canRoll ? 'btn-gold' : 'btn-secondary'} w-full py-3`}
        onClick={onRoll}
        disabled={!canRoll || rolling}
      >
        {rolling ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-950/30 border-t-amber-950" />
            Rolling dice...
          </>
        ) : (
          <>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 12a9 9 0 1 1-9-9" />
              <path d="M21 3v6h-6" />
            </svg>
            Roll Dice
          </>
        )}
      </button>

      {!canRoll && !rolling && (
        <p className="text-center text-[10.5px] leading-relaxed text-slate-500">{hint ?? defaultHint}</p>
      )}
    </div>
  );
}
