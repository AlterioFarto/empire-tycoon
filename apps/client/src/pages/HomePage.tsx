import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSocket, emitEvent, getStablePlayerId } from '../hooks/useSocket.js';
import { useGameStore } from '../store/gameStore.js';
import { GROUP_COLORS } from '../lib/ui.js';

const COLORS = [
  { value: 'red', label: 'Red', hex: '#ef4444' },
  { value: 'blue', label: 'Blue', hex: '#3b82f6' },
  { value: 'green', label: 'Green', hex: '#22c55e' },
  { value: 'yellow', label: 'Yellow', hex: '#eab308' },
  { value: 'orange', label: 'Orange', hex: '#f97316' },
  { value: 'purple', label: 'Purple', hex: '#a855f7' },
  { value: 'pink', label: 'Pink', hex: '#ec4899' },
  { value: 'teal', label: 'Teal', hex: '#14b8a6' },
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  useSocket();

  const inviteCode = (searchParams.get('code') ?? '').toUpperCase();
  const [joinCode, setJoinCode] = useState(inviteCode);
  const [playerName, setPlayerName] = useState(
    () => (typeof window !== 'undefined' ? localStorage.getItem('monopoly:playerName') ?? '' : ''),
  );
  const [playerColor, setPlayerColor] = useState('red');
  const [error, setError] = useState<string | null>(null);
  const storeError = useGameStore((s) => s.error);
  const setStoreError = useGameStore((s) => s.setError);

  function rememberPlayer() {
    localStorage.setItem('monopoly:playerName', playerName.trim());
    localStorage.setItem('monopoly:playerColor', playerColor);
  }

  function handleCreateLobby() {
    if (!playerName.trim()) {
      setError('Enter your name');
      return;
    }
    setError(null);
    setStoreError(null);
    rememberPlayer();
    emitEvent('lobby:create', {
      settings: {},
      playerId: getStablePlayerId(),
      playerName: playerName.trim(),
      playerColor,
    });

    const checkLobby = setInterval(() => {
      const { lobbyCode } = useGameStore.getState();
      if (lobbyCode) {
        clearInterval(checkLobby);
        navigate(`/lobby/${lobbyCode}`);
      }
    }, 100);

    setTimeout(() => clearInterval(checkLobby), 5000);
  }

  function handleJoinLobby() {
    if (!joinCode.trim()) {
      setError('Enter a lobby code');
      return;
    }
    if (!playerName.trim()) {
      setError('Enter your name');
      return;
    }
    setError(null);
    setStoreError(null);
    rememberPlayer();

    emitEvent('lobby:join', {
      code: joinCode.toUpperCase(),
      playerName: playerName.trim(),
      playerColor,
      playerId: getStablePlayerId(),
    });

    const checkJoin = setInterval(() => {
      const { lobby } = useGameStore.getState();
      if (lobby) {
        clearInterval(checkJoin);
        navigate(`/lobby/${lobby.code}`);
      }
    }, 100);

    setTimeout(() => clearInterval(checkJoin), 5000);
  }

  const propertyChips = Object.entries(GROUP_COLORS);

  return (
    <div className="app-screen flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Brand + atmosphere */}
        <div className="relative hidden lg:block">
          <div className="pointer-events-none absolute -inset-8 rounded-[3rem] bg-emerald-400/[0.035] blur-3xl" />

          <div className="relative">
            <div className="mb-6 flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 text-slate-950 shadow-xl shadow-amber-950/40">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 9 12 3l9 6-9 6-9-6Z" />
                  <path d="m3 15 9 6 9-6" />
                </svg>
              </div>
              <div>
                <div className="font-serif text-2xl font-black uppercase tracking-[0.16em] text-amber-100">
                  Empire Tycoon
                </div>
                <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.3em] text-slate-500">
                  The luxury monopoly experience
                </div>
              </div>
            </div>

            <h1 className="max-w-md font-serif text-4xl font-black leading-[1.06] tracking-tight text-white xl:text-5xl">
              Build an empire.
              <br />
              <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600 bg-clip-text text-transparent">
                Outlast your rivals.
              </span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-400">
              A polished classic board for online tables and same-screen rivalries. Buy districts,
              negotiate deals, and make every roll count.
            </p>

            {/* Decorative board */}
            <div className="relative mt-8 aspect-[1.45/1] max-w-md overflow-hidden rounded-3xl border border-white/[0.07] bg-slate-950/40 p-5 shadow-2xl shadow-black/40">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.10),transparent_62%)]" />
              <div className="relative flex h-full flex-wrap content-start gap-1.5">
                {propertyChips.map(([name, color]) => (
                  <span
                    key={name}
                    className="h-2.5 flex-1 rounded-sm opacity-80"
                    style={{ backgroundColor: color, minWidth: 18 }}
                  />
                ))}
              </div>
              <div className="absolute inset-5 top-12 rounded-xl border border-amber-200/10" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="rounded-2xl border border-amber-200/15 bg-slate-950/80 px-5 py-4 text-center shadow-2xl backdrop-blur">
                  <div className="font-serif text-lg font-black uppercase tracking-[0.2em] text-amber-100">
                    Start here
                  </div>
                  <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                    Take your seat
                  </div>
                </div>
              </div>
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                2–8 players · online or local
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {['Online multiplayer', 'Local hot-seat', 'House rules', 'Auctions & trades'].map((feature) => (
                <span key={feature} className="ui-chip">
                  {feature}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Entry card */}
        <div className="ui-panel relative overflow-hidden">
          <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-emerald-400/[0.08] blur-3xl" />
          <div className="relative p-5 sm:p-7">
            {/* Mobile brand */}
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 text-slate-950 shadow-lg shadow-amber-950/30">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 9 12 3l9 6-9 6-9-6Z" />
                  <path d="m3 15 9 6 9-6" />
                </svg>
              </div>
              <div>
                <div className="font-serif text-lg font-black uppercase tracking-[0.14em] text-amber-100">
                  Empire Tycoon
                </div>
                <div className="text-[8.5px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                  The luxury monopoly experience
                </div>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-emerald-300/80">
                Welcome to the table
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">Take your seat</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Pick a name and token color. Then create a private table or join with a code.
              </p>
            </div>

            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Your name
            </label>
            <input
              type="text"
              className="ui-input mb-5"
              placeholder="Enter your name"
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value)}
              maxLength={20}
              autoComplete="nickname"
            />

            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Token color
                </span>
                <span className="text-[10px] capitalize text-slate-500">{playerColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {COLORS.map((color) => (
                  <button
                    key={color.value}
                    className={`relative h-8 w-8 rounded-full border-2 transition ${
                      playerColor === color.value
                        ? 'scale-110 border-white shadow-[0_0_0_3px_rgba(255,255,255,0.12)]'
                        : 'border-white/20 hover:scale-105 hover:border-white/50'
                    }`}
                    style={{
                      background: `radial-gradient(circle at 34% 30%, #ffffff 0%, ${color.hex} 42%, ${color.hex} 74%, #0f172a 130%)`,
                    }}
                    onClick={() => setPlayerColor(color.value)}
                    aria-label={color.label}
                    aria-pressed={playerColor === color.value}
                    title={color.label}
                  />
                ))}
              </div>
            </div>

            {(error ?? storeError) && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2.5 text-[11.5px] text-red-200">
                <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
                {error ?? storeError}
              </div>
            )}

            <button className="btn-gold w-full py-3" onClick={handleCreateLobby}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
              Create private table
            </button>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-white/[0.07]" />
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                or join a table
              </span>
              <span className="h-px flex-1 bg-white/[0.07]" />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                className="ui-input min-w-0 flex-1 text-center font-mono uppercase tracking-[0.3em] placeholder:tracking-[0.15em]"
                placeholder="LOBBY CODE"
                maxLength={6}
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                onKeyDown={(event) => event.key === 'Enter' && handleJoinLobby()}
              />
              <button className="btn-primary shrink-0 px-5" onClick={handleJoinLobby}>
                Join
              </button>
            </div>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-white/[0.07]" />
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                same screen
              </span>
              <span className="h-px flex-1 bg-white/[0.07]" />
            </div>

            <button className="btn-secondary w-full" onClick={() => navigate('/local/setup')}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Local hot-seat game
            </button>

            <p className="mt-5 text-center text-[9.5px] leading-relaxed text-slate-600">
              No account needed. Your seat is remembered on this device.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
