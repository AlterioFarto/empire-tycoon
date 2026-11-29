import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { GameSettings, PlayerColor } from '@monopoly/shared';
import { useGameStore } from '../store/gameStore.js';
import { useSocket, emitEvent, getStablePlayerId } from '../hooks/useSocket.js';
import { PLAYER_COLORS, playerInitials } from '../lib/ui.js';
import { SettingsModal } from '../components/SettingsModal.js';

export function LobbyPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  useSocket();

  const lobby = useGameStore((s) => s.lobby);
  const setLobbyCode = useGameStore((s) => s.setLobbyCode);
  const game = useGameStore((s) => s.game);
  const playerId = useGameStore((s) => s.playerId);
  const error = useGameStore((s) => s.error);
  const autoJoinAttempted = useRef(false);
  const [copied, setCopied] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => {
    if (code) setLobbyCode(code);
  }, [code, setLobbyCode]);

  useEffect(() => {
    if (game) {
      navigate(`/game/${game.id}`);
    }
  }, [game, navigate]);

  useEffect(() => {
    if (!code || lobby?.code === code || autoJoinAttempted.current) return;
    const storedName = localStorage.getItem('monopoly:playerName');
    if (!storedName) {
      navigate(`/?code=${encodeURIComponent(code)}`, { replace: true });
      return;
    }
    autoJoinAttempted.current = true;
    const storedColor = (localStorage.getItem('monopoly:playerColor') ?? 'red') as PlayerColor;
    emitEvent('lobby:join', {
      code,
      playerName: storedName,
      playerColor: storedColor,
      playerId: getStablePlayerId(),
    });
  }, [code, lobby?.code, navigate]);

  if (!lobby) {
    return (
      <div className="app-screen flex min-h-screen items-center justify-center px-4">
        <div className="ui-panel w-full max-w-sm items-center p-7 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] text-amber-300">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-300/30 border-t-amber-300" />
          </div>
          <div className="mt-4 text-sm font-semibold text-white">
            {error ?? 'Connecting to your table…'}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            {error ? 'Check the lobby code or try again.' : 'Restoring the room and your seat.'}
          </p>
          <button className="btn-secondary mt-5 w-full" onClick={() => navigate('/', { replace: true })}>
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const lobbyData = lobby;
  const isHost = lobbyData.hostId === playerId;

  function handleStart() {
    emitEvent('lobby:start-game', {});
  }

  function handleSaveRules(draft: Partial<GameSettings>) {
    emitEvent('lobby:update-settings', { settings: draft });
  }

  function handleLeave() {
    emitEvent('lobby:leave', {});
    navigate('/');
  }

  async function handleCopyCode() {
    const lobbyCode = lobbyData?.code;
    if (!lobbyCode) return;
    try {
      await navigator.clipboard.writeText(lobbyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const settings = lobbyData.settings;

  return (
    <div className="app-screen flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-3xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 text-slate-950 shadow-lg shadow-amber-950/30">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 9 12 3l9 6-9 6-9-6Z" />
                <path d="m3 15 9 6 9-6" />
              </svg>
            </div>
            <div>
              <div className="font-serif text-[15px] font-black uppercase tracking-[0.14em] text-amber-100">
                Empire Tycoon
              </div>
              <div className="text-[8.5px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                Game lobby
              </div>
            </div>
          </div>
          <button className="btn-ghost gap-2 px-2.5 py-2" onClick={handleLeave}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5M21 12H9" />
            </svg>
            Leave
          </button>
        </div>

        <div className="ui-panel overflow-hidden">
          <div className="border-b border-white/[0.07] bg-white/[0.015] px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-emerald-300/80">
                  Private table
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">The table is open</h1>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Share the code, settle your tokens, and get ready to roll.
                </p>
              </div>

              <button
                className="group flex items-center justify-between gap-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.055] px-4 py-3 text-left transition hover:border-amber-300/35 hover:bg-amber-300/[0.08]"
                onClick={handleCopyCode}
                title="Copy lobby code"
              >
                <div>
                  <div className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-amber-200/60">
                    Lobby code
                  </div>
                  <div className="mt-0.5 font-mono text-2xl font-bold tracking-[0.26em] text-amber-100">
                    {lobbyData.code}
                  </div>
                </div>
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-amber-200/15 bg-slate-950/30 text-amber-200/80 transition group-hover:text-amber-100">
                  {copied ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m20 6-11 11-5-5" />
                    </svg>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="9" y="9" width="12" height="12" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  )}
                </span>
              </button>
            </div>
            {copied && <p className="mt-2 text-right text-[9.5px] text-emerald-300">Copied to clipboard</p>}
          </div>

          <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_250px]">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Players
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {lobbyData.players.length}/{settings.maxPlayers}
                </span>
              </div>

              <div className="space-y-2">
                {lobbyData.players.map((player) => {
                  const isYou = player.id === playerId;
                  const tokenColor = PLAYER_COLORS[player.color] ?? '#64748b';
                  return (
                    <div
                      key={player.id}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
                    >
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-[10px] font-bold text-white shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 34% 30%, #ffffff 0%, ${tokenColor} 44%, ${tokenColor} 76%, #0f172a 130%)`,
                        }}
                      >
                        {playerInitials(player.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[12.5px] font-semibold text-slate-100">
                            {player.name}
                          </span>
                          {isYou && (
                            <span className="rounded bg-white/[0.07] px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-slate-400">
                              You
                            </span>
                          )}
                          {player.isHost && (
                            <span className="rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-amber-300">
                              Host
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[9.5px] text-slate-500">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              player.connected ? 'bg-emerald-400' : 'bg-slate-600'
                            }`}
                          />
                          {player.connected ? 'Connected' : 'Reconnecting'}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {Array.from({ length: Math.max(0, Math.min(settings.maxPlayers, 8) - lobbyData.players.length) }).map(
                  (_, index) => (
                    <div
                      key={`empty-${index}`}
                      className="flex items-center gap-3 rounded-xl border border-dashed border-white/[0.06] px-3 py-2.5 text-slate-600"
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-full border border-dashed border-white/[0.08] text-[11px]">
                        +
                      </span>
                      <span className="text-[11px]">Waiting for a player…</span>
                    </div>
                  ),
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    House rules
                  </div>
                  {isHost && (
                    <button
                      className="text-[9.5px] font-semibold text-amber-300 transition hover:text-amber-200"
                      onClick={() => setRulesOpen(true)}
                    >
                      Edit
                    </button>
                  )}
                </div>
                <div className="mt-2.5 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Starting cash</span>
                    <span className="font-mono font-semibold text-emerald-300">${settings.startingCash}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Free parking</span>
                    <span className="text-slate-300">{settings.freeParkingJackpot ? 'Jackpot' : 'Off'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">GO salary</span>
                    <span className="text-slate-300">{settings.doubleMoneyOnGo ? 'Double' : 'Standard'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Auctions</span>
                    <span className="text-slate-300">{settings.noAuctions ? 'Off' : 'On'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Buildings</span>
                    <span className="text-slate-300">{settings.houseLimit}H · {settings.hotelLimit} hotels</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Quick tips
                </div>
                <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-slate-500">
                  <li>Tap any property on the board for rent details.</li>
                  <li>Trade and manage properties from the side panel.</li>
                  <li>The host starts once at least two players join.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.07] p-5 sm:px-7">
            {isHost ? (
              <button
                className="btn-gold w-full py-3"
                onClick={handleStart}
                disabled={lobbyData.players.length < 2}
              >
                {lobbyData.players.length < 2
                  ? 'Waiting for at least 2 players…'
                  : `Start game · ${lobbyData.players.length} players`}
              </button>
            ) : (
              <div className="flex items-center justify-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 text-[11px] text-slate-400">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
                Waiting for the host to start the game…
              </div>
            )}
            <p className="mt-3 text-center text-[9.5px] text-slate-600">
              Everyone currently in the room will be dealt into the same table.
            </p>
          </div>
        </div>
      </div>

      <SettingsModal
        isOpen={rulesOpen}
        onClose={() => setRulesOpen(false)}
        settings={settings}
        onSave={handleSaveRules}
      />
    </div>
  );
}
