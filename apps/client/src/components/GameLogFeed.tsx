import type { GameLogEntry } from '@monopoly/shared';
import { LOG_TYPE_STYLES } from '../lib/ui.js';

interface GameLogFeedProps {
  logs: GameLogEntry[];
  limit?: number;
  showTimestamps?: boolean;
  emptyMessage?: string;
  className?: string;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function GameLogFeed({
  logs,
  limit = 80,
  showTimestamps = true,
  emptyMessage = 'The table is quiet. Rolls and events will appear here.',
  className = '',
}: GameLogFeedProps) {
  const visible = logs.slice(-limit).reverse();

  return (
    <div className={`ui-scroll min-h-0 overflow-y-auto ${className}`}>
      {visible.length === 0 ? (
        <div className="flex h-full min-h-[8rem] flex-col items-center justify-center gap-2 px-4 py-8 text-center">
          <div className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.035] text-slate-500">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h10" />
            </svg>
          </div>
          <p className="max-w-[16rem] text-xs leading-relaxed text-slate-500">{emptyMessage}</p>
        </div>
      ) : (
        <ol className="divide-y divide-white/[0.045]">
          {visible.map((log) => {
            const tone = LOG_TYPE_STYLES[log.type] ?? LOG_TYPE_STYLES.system!;
            return (
              <li key={log.id} className="group flex items-start gap-2.5 px-3.5 py-2">
                <span
                  className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full ring-4 ring-white/[0.025]"
                  style={{ backgroundColor: tone.dot }}
                  aria-hidden
                />
                <p className={`min-w-0 flex-1 text-[11.5px] leading-snug ${tone.text}`}>
                  {log.message}
                </p>
                {showTimestamps && (
                  <time
                    className="mt-0.5 shrink-0 font-mono text-[9px] tabular-nums text-slate-600 transition group-hover:text-slate-500"
                    dateTime={new Date(log.timestamp).toISOString()}
                  >
                    {formatTime(log.timestamp)}
                  </time>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
