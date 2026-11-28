import type { Player, TurnState } from '@monopoly/shared';
import { PLAYER_COLORS, formatMoney, playerInitials } from '../lib/ui.js';
import { PlayerDot } from './GameLayout.js';

interface PlayerListProps {
  players: Player[];
  currentTurn: TurnState | null;
  playerId: string | null;
}

export function PlayerList({ players, currentTurn, playerId }: PlayerListProps) {
  const ordered = [...players]
    .filter((player) => !player.bankrupt)
    .sort((a, b) => {
      if (currentTurn?.playerId === a.id) return -1;
      if (currentTurn?.playerId === b.id) return 1;
      return a.turnOrder - b.turnOrder;
    });

  if (ordered.length === 0) {
    return <p className="px-1 py-4 text-center text-xs text-slate-500">No active players.</p>;
  }

  return (
    <ul className="space-y-2">
      {ordered.map((player) => {
        const isActive = currentTurn?.playerId === player.id;
        const isMe = player.id === playerId;
        const tokenColor = PLAYER_COLORS[player.color] ?? '#64748b';

        return (
          <li
            key={player.id}
            className={`relative overflow-hidden rounded-xl border px-2.5 py-2.5 transition ${
              isActive
                ? 'border-amber-300/25 bg-amber-300/[0.055] shadow-[inset_0_0_0_1px_rgba(252,211,77,0.06)]'
                : 'border-white/[0.06] bg-white/[0.022] hover:border-white/[0.11] hover:bg-white/[0.035]'
            }`}
          >
            <span
              className="absolute inset-y-0 left-0 w-[3px]"
              style={{
                backgroundColor: tokenColor,
                opacity: isActive ? 1 : 0.55,
                boxShadow: isActive ? `0 0 12px ${tokenColor}` : 'none',
              }}
            />
            <div className="flex items-center gap-2.5 pl-1">
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[10px] font-bold text-white shadow-inner"
                style={{
                  borderColor: `${tokenColor}99`,
                  background: `radial-gradient(circle at 32% 28%, ${tokenColor}ee, ${tokenColor}88 60%, #0f172a 130%)`,
                  boxShadow: isActive ? `0 0 0 3px ${tokenColor}22` : undefined,
                }}
              >
                {playerInitials(player.name)}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12.5px] font-semibold text-slate-100">
                    {player.name}
                  </span>
                  {isMe && (
                    <span className="shrink-0 rounded bg-white/[0.07] px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-slate-400">
                      You
                    </span>
                  )}
                  {isActive && (
                    <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-amber-300/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-300">
                      <span className="h-1 w-1 rounded-full bg-amber-300 animate-soft-pulse" />
                      Turn
                    </span>
                  )}
                </div>

                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <PlayerDot color={player.color} size={6} />
                      {player.properties.length} properties
                    </span>
                    {player.inJail && (
                      <span className="rounded bg-orange-400/10 px-1.5 py-0.5 font-medium text-orange-300">
                        In jail
                      </span>
                    )}
                    {player.getOutOfJailCards > 0 && (
                      <span
                        className="rounded bg-sky-400/10 px-1.5 py-0.5 font-medium text-sky-300"
                        title={`${player.getOutOfJailCards} Get Out of Jail Free card(s)`}
                      >
                        {player.getOutOfJailCards} jail card{player.getOutOfJailCards > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[11.5px] font-semibold text-emerald-300 tabular-nums">
                    {formatMoney(player.money)}
                  </span>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
