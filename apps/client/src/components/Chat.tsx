import { useState, useRef, useEffect } from 'react';
import { useGameStore } from '../store/gameStore.js';
import { emitEvent } from '../hooks/useSocket.js';
import { PLAYER_COLORS } from '../lib/ui.js';

export function Chat() {
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const players = useGameStore((s) => s.game?.players ?? []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  function handleSend(event: React.FormEvent) {
    event.preventDefault();
    if (!message.trim()) return;
    emitEvent('chat:message', { message: message.trim() });
    setMessage('');
  }

  function getPlayerName(id: string): string {
    return players.find((p) => p.id === id)?.name ?? id.slice(0, 6);
  }

  function getPlayerColor(id: string): string {
    const player = players.find((p) => p.id === id);
    return player ? PLAYER_COLORS[player.color] : '#64748b';
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="ui-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2.5">
        {chatMessages.length === 0 && (
          <div className="flex h-full min-h-[6rem] flex-col items-center justify-center gap-2 text-center">
            <div className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.035] text-slate-500">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
              </svg>
            </div>
            <p className="max-w-[13rem] text-[11px] leading-relaxed text-slate-500">
              Table talk starts here. Say hello to your rivals.
            </p>
          </div>
        )}
        {chatMessages.map((msg, i) => (
          <div key={`${msg.timestamp}-${i}`} className="flex items-start gap-2">
            <span
              className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: getPlayerColor(msg.playerId) }}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-1.5">
                <span className="truncate text-[10.5px] font-semibold text-slate-300">
                  {getPlayerName(msg.playerId)}
                </span>
                <span className="font-mono text-[8.5px] text-slate-600">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="mt-0.5 break-words text-[11.5px] leading-snug text-slate-400">{msg.message}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="flex shrink-0 gap-1.5 border-t border-white/[0.07] p-2">
        <input
          type="text"
          className="ui-input min-w-0 flex-1 px-3 py-2 text-[12px]"
          placeholder="Message the table..."
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={200}
          aria-label="Chat message"
        />
        <button
          type="submit"
          className="btn-primary h-9 w-10 shrink-0 rounded-xl px-0"
          disabled={!message.trim()}
          aria-label="Send message"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m22 2-7 20-4-9-9-4 20-7Z" />
            <path d="M22 2 11 13" />
          </svg>
        </button>
      </form>
    </div>
  );
}
