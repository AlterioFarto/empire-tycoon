import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLocalGameStore } from '../store/localGameStore.js';
import { SettingsModal } from '../components/SettingsModal.js';
import { PLAYER_COLORS } from '../lib/ui.js';
import type { PlayerColor } from '@monopoly/shared';

const COLORS: { value: PlayerColor; label: string; cls: string }[] = [
  { value: 'red', label: 'Red', cls: 'bg-red-500' },
  { value: 'blue', label: 'Blue', cls: 'bg-blue-500' },
  { value: 'green', label: 'Green', cls: 'bg-green-500' },
  { value: 'yellow', label: 'Yellow', cls: 'bg-yellow-500' },
  { value: 'orange', label: 'Orange', cls: 'bg-orange-500' },
  { value: 'purple', label: 'Purple', cls: 'bg-purple-500' },
  { value: 'pink', label: 'Pink', cls: 'bg-pink-500' },
  { value: 'teal', label: 'Teal', cls: 'bg-teal-500' },
];

export function LocalSetupPage() {
  const navigate = useNavigate();
  const players = useLocalGameStore((s) => s.players);
  const addPlayer = useLocalGameStore((s) => s.addPlayer);
  const removePlayer = useLocalGameStore((s) => s.removePlayer);
  const startGame = useLocalGameStore((s) => s.startGame);
  const game = useLocalGameStore((s) => s.game);
  const openModal = useLocalGameStore((s) => s.openModal);
  const settings = useLocalGameStore((s) => s.settings);

  const [name, setName] = useState('');

  useEffect(() => {
    if (game) navigate('/local/game', { replace: true });
  }, [game, navigate]);

  function handleAdd() {
    if (!name.trim()) return;
    const usedColors = players.map((player) => player.color);
    const available = COLORS.find((color) => !usedColors.includes(color.value));
    if (!available) return;
    addPlayer(name.trim(), available.value);
    setName('');
  }

  const canStart = players.length >= 2;
  const usedColors = new Set(players.map((player) => player.color));

  return (
    <div className="app-screen flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-3xl">
        <div className="mb-5 flex items-center justify-between">
          <button className="btn-ghost gap-2 px-2.5 py-2" onClick={() => navigate('/')}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m15 18-6-6 6-6" />
            </svg>
            Main menu
          </button>
          <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Same-screen mode
          </div>
        </div>

        <div className="ui-panel overflow-hidden">
          <div className="border-b border-white/[0.07] bg-white/[0.015] px-5 py-5 sm:px-7">
            <div className="flex items-start gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 text-slate-950 shadow-lg shadow-amber-950/30">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-emerald-300/80">
                  Local game
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">Pass &amp; play</h1>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                  Add 2–8 players, then pass the device around the table. The first player you add
                  takes the opening turn.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_250px]">
              <div>
                <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Add a player
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="ui-input min-w-0 flex-1"
                    placeholder="Player name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && handleAdd()}
                    maxLength={20}
                    disabled={players.length >= 8}
                  />
                  <button
                    className="btn-primary shrink-0 px-5"
                    onClick={handleAdd}
                    disabled={players.length >= 8 || !name.trim()}
                  >
                    Add
                  </button>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    Seated players
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{players.length}/8</span>
                </div>

                <div className="mt-2.5 space-y-2">
                  {players.length === 0 && (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.09] px-4 py-8 text-center">
                      <div className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.025] text-slate-500">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </div>
                      <p className="text-[11px] text-slate-500">Add at least two players to start.</p>
                    </div>
                  )}

                  {players.map((player, index) => {
                    const color = COLORS.find((option) => option.value === player.color);
                    return (
                      <div
                        key={player.id}
                        className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
                      >
                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-[10px] font-bold text-white shadow-inner"
                          style={{
                            background: `radial-gradient(circle at 34% 30%, #ffffff 0%, ${PLAYER_COLORS[player.color]} 44%, ${PLAYER_COLORS[player.color]} 76%, #0f172a 130%)`,
                          }}
                        >
                          {player.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-semibold text-slate-100">
                            {player.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[9.5px] text-slate-500">
                            <span className={`h-1.5 w-1.5 rounded-full ${color?.cls ?? 'bg-slate-500'}`} />
                            {color?.label ?? player.color}
                          </div>
                        </div>
                        {index === 0 && (
                          <span className="rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-amber-300">
                            Starts
                          </span>
                        )}
                        <button
                          className="btn-ghost px-2 py-1 text-[10px] text-red-300 hover:bg-red-500/10 hover:text-red-200"
                          onClick={() => removePlayer(player.id)}
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                  <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Token colors
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {COLORS.map((color) => {
                      const taken = usedColors.has(color.value);
                      return (
                        <span
                          key={color.value}
                          className={`h-7 w-7 rounded-full border-2 transition ${
                            taken ? 'scale-105 border-white/70' : 'border-white/10 opacity-30'
                          }`}
                          style={{
                            background: `radial-gradient(circle at 34% 30%, #ffffff 0%, ${PLAYER_COLORS[color.value]} 44%, ${PLAYER_COLORS[color.value]} 76%, #0f172a 130%)`,
                          }}
                          title={taken ? `${color.label} · seated` : `${color.label} · available`}
                        />
                      );
                    })}
                  </div>
                  <p className="mt-2.5 text-[10px] leading-relaxed text-slate-500">
                    Colors are assigned automatically to the first available token.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      House rules
                    </div>
                    <button
                      className="btn-ghost px-1.5 py-1 text-[10px] text-emerald-300"
                      onClick={() => openModal('settings')}
                    >
                      Edit
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="ui-chip">${settings.startingCash} start</span>
                    {settings.freeParkingJackpot && <span className="ui-chip">Free parking pot</span>}
                    {settings.doubleMoneyOnGo && <span className="ui-chip">Double on GO</span>}
                    {settings.noAuctions && <span className="ui-chip">No auctions</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-white/[0.07] pt-5">
              <button
                className="btn-gold w-full py-3"
                onClick={startGame}
                disabled={!canStart}
              >
                {canStart ? `Start game · ${players.length} players` : 'Add at least 2 players'}
              </button>
              <p className="mt-3 text-center text-[9.5px] text-slate-600">
                You can open House Rules any time before the first roll.
              </p>
            </div>
          </div>
        </div>
      </div>
      <SettingsModal />
    </div>
  );
}
