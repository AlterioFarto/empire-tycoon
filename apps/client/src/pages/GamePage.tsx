import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BOARD_SIZE } from '@monopoly/shared';
import { useGameStore } from '../store/gameStore.js';
import { useSocket, emitEvent } from '../hooks/useSocket.js';
import { Board } from '../components/Board.js';
import { PlayerList } from '../components/PlayerList.js';
import { DiceRollDisplay } from '../components/DiceRoll.js';
import { Chat } from '../components/Chat.js';
import { GameLogFeed } from '../components/GameLogFeed.js';
import {
  GameHeader,
  GameLayout,
  GameToast,
  Panel,
  PlayerDot,
  WinnerOverlay,
  type GameTab,
} from '../components/GameLayout.js';
import { formatMoney, movementDuration, movementSteps, phaseLabel } from '../lib/ui.js';
import {
  OnlineAuctionPanel,
  OnlinePropertyCardModal,
  OnlinePropertyManager,
  OnlineTradePanel,
} from '../components/OnlineGamePanels.js';
import { CardPopup } from '../components/CardPopup.js';

type ActivePanel = 'properties' | 'trade' | null;

interface BoardAnimation {
  isMoving: boolean;
  moveFrom: number;
  moveTo: number;
  movePlayerId: string | null;
  direction?: 'forward' | 'backward';
}

const IDLE_BOARD_ANIMATION: BoardAnimation = {
  isMoving: false,
  moveFrom: 0,
  moveTo: 0,
  movePlayerId: null,
};

export function GamePage() {
  const { id } = useParams<{ id: string }>();
  useSocket(id);
  const navigate = useNavigate();

  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [boardAnimation, setBoardAnimation] = useState<BoardAnimation>(IDLE_BOARD_ANIMATION);
  const [popupsReady, setPopupsReady] = useState(true);
  const [rolling, setRolling] = useState(false);
  const [selectedTile, setSelectedTile] = useState<{ turnKey: string; tileId: string } | null>(null);
  const [dismissedBuyKey, setDismissedBuyKey] = useState<string | null>(null);
  const previousPositions = useRef<Map<string, number>>(new Map());
  const animationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const game = useGameStore((s) => s.game);
  const playerId = useGameStore((s) => s.playerId);
  const lastRoll = useGameStore((s) => s.lastRoll);
  const lastDrawnCard = useGameStore((s) => s.lastDrawnCard);
  const error = useGameStore((s) => s.error);
  const setGame = useGameStore((s) => s.setGame);
  const setLastRoll = useGameStore((s) => s.setLastRoll);
  const setLastDrawnCard = useGameStore((s) => s.setLastDrawnCard);

  // Clear roll and card display when turn changes (avoids showing previous player's result)
  useEffect(() => {
    setLastRoll(null);
    setLastDrawnCard(null);
  }, [game?.currentTurn?.playerId, setLastRoll, setLastDrawnCard]);

  // Derive token movement animations from server state updates.
  useLayoutEffect(() => {
    if (!game) {
      previousPositions.current = new Map();
      return;
    }

    const previous = previousPositions.current;
    const changed = game.players.filter((player) => {
      const from = previous.get(player.id);
      return from !== undefined && from !== player.position && !player.inJail;
    });
    const mover =
      changed.find((player) => player.id === game.currentTurn?.playerId) ?? changed[0] ?? null;

    previousPositions.current = new Map(game.players.map((player) => [player.id, player.position]));

    if (!mover) {
      if (!animationTimer.current) setPopupsReady(true);
      return;
    }

    const from = previous.get(mover.id)!;
    const forward = movementSteps(from, mover.position, BOARD_SIZE);
    const backward = (BOARD_SIZE - forward) % BOARD_SIZE;
    const direction: 'forward' | 'backward' = forward <= backward ? 'forward' : 'backward';
    const steps = direction === 'forward' ? forward : backward;

    if (animationTimer.current) clearTimeout(animationTimer.current);
    setPopupsReady(false);
    setBoardAnimation({
      isMoving: true,
      moveFrom: from,
      moveTo: mover.position,
      movePlayerId: mover.id,
      direction,
    });

    animationTimer.current = setTimeout(() => {
      setBoardAnimation(IDLE_BOARD_ANIMATION);
      setPopupsReady(true);
      animationTimer.current = null;
    }, movementDuration(steps) + 120);
  }, [game]);

  useEffect(
    () => () => {
      if (animationTimer.current) clearTimeout(animationTimer.current);
      if (rollTimer.current) clearTimeout(rollTimer.current);
    },
    [],
  );

  if (!game) {
    return (
      <div className="game-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 text-slate-950 shadow-xl shadow-amber-950/40">
            <span className="absolute inset-0 animate-ping rounded-2xl border border-amber-200/20" />
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 9 12 3l9 6-9 6-9-6Z" />
              <path d="m3 15 9 6 9-6" />
            </svg>
          </div>
          <div className="text-center">
            <div className="text-sm font-semibold text-white">Joining the table</div>
            <div className="mt-1 text-xs text-slate-500">Restoring your seat and game state…</div>
          </div>
        </div>
      </div>
    );
  }

  const gameCurrentTurn = game.currentTurn;
  const currentPlayer = gameCurrentTurn
    ? game.players.find((player) => player.id === gameCurrentTurn.playerId) ?? null
    : null;
  const isMyTurn = currentPlayer?.id === playerId;
  const currentPhase = gameCurrentTurn?.phase;
  const canRoll = isMyTurn && currentPhase === 'waiting-to-roll';
  const canEndTurn = isMyTurn && (currentPhase === 'optional-actions' || currentPhase === 'end-turn');
  const isDecidingTax = isMyTurn && currentPhase === 'deciding-tax';
  const isDecidingBuy = isMyTurn && currentPhase === 'deciding-buy';
  const isJailOptions = isMyTurn && currentPhase === 'jail-options';
  const winner = game.winnerId
    ? game.players.find((player) => player.id === game.winnerId) ?? null
    : null;
  const incomingTrade =
    !!game.tradeOffer && game.tradeOffer.toPlayerId === playerId ? game.tradeOffer : null;
  const activePlayers = game.players.filter((player) => !player.bankrupt).length;
  const gameId = game.id;
  const turnIndex = game.turnIndex;

  const buyTile = currentPlayer ? game.tiles[currentPlayer.position] ?? null : null;
  const buyTileId =
    buyTile &&
    (buyTile.type === 'property' || buyTile.type === 'railroad' || buyTile.type === 'utility') &&
    !buyTile.ownerId
      ? buyTile.id
      : null;
  const buyKey =
    isDecidingBuy && currentPlayer
      ? `${gameId}:${turnIndex}:${currentPlayer.id}:${currentPlayer.position}`
      : null;
  const showBuyCard = Boolean(
    popupsReady &&
      !rolling &&
      !boardAnimation.isMoving &&
      isDecidingBuy &&
      buyTileId &&
      buyKey !== dismissedBuyKey,
  );
  const selectedTileId =
    selectedTile &&
    selectedTile.turnKey === `${gameId}:${turnIndex}:${gameCurrentTurn?.playerId ?? ''}`
      ? selectedTile.tileId
      : null;
  const propertyCardTileId = selectedTileId ?? (showBuyCard ? buyTileId : null);

  function handleLeave() {
    setGame(null);
    navigate('/', { replace: true });
  }

  function emitWithRoll(event: string) {
    setRolling(true);
    if (rollTimer.current) clearTimeout(rollTimer.current);
    rollTimer.current = setTimeout(() => {
      setRolling(false);
      rollTimer.current = null;
    }, 600);
    emitEvent(event);
  }

  function handleRoll() {
    if (!canRoll) return;
    emitWithRoll('game:roll-dice');
  }

  function handleTileClick(tileId: string) {
    setSelectedTile({
      turnKey: `${gameId}:${turnIndex}:${gameCurrentTurn?.playerId ?? ''}`,
      tileId,
    });
  }

  function handleClosePropertyCard() {
    if (selectedTileId) {
      setSelectedTile(null);
      return;
    }
    if (showBuyCard) setDismissedBuyKey(buyKey);
  }

  function turnHint(): string {
    if (!isMyTurn) {
      return `Waiting for ${currentPlayer?.name ?? 'the current player'} to finish their turn.`;
    }
    switch (currentPhase) {
      case 'deciding-buy':
        return 'Buy this property now, or send it to auction.';
      case 'deciding-tax':
        return 'Choose the flat fee or pay 10% of your cash.';
      case 'jail-options':
        return 'Pay the fine, use a jail card, or roll for doubles.';
      case 'optional-actions':
        return 'Build, mortgage or trade — then end your turn.';
      case 'end-turn':
        return 'End your turn when you are ready.';
      default:
        return 'Roll to begin your turn.';
    }
  }

  const actionButtons = (
    <div className="space-y-2">
      {isDecidingTax && (
        <>
          <button className="btn-primary w-full" onClick={() => emitEvent('game:pay-tax-flat')}>
            Pay $200 flat
          </button>
          <button className="btn-gold w-full" onClick={() => emitEvent('game:pay-tax-percentage')}>
            Pay 10% ({formatMoney(Math.floor((currentPlayer?.money ?? 0) * 0.1))})
          </button>
        </>
      )}

      {isDecidingBuy && (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secondary w-full" onClick={() => emitEvent('game:decline-property')}>
            Send to auction
          </button>
          <button className="btn-primary w-full" onClick={() => emitEvent('game:buy-property')}>
            Buy property
          </button>
        </div>
      )}

      {isJailOptions && (
        <>
          <button className="btn-gold w-full" onClick={() => emitEvent('game:pay-jail-fine')}>
            Pay $50 fine
          </button>
          <button className="btn-secondary w-full" onClick={() => emitEvent('game:use-jail-card')}>
            Use jail card
          </button>
          <button className="btn-blue w-full" onClick={() => emitWithRoll('game:roll-for-jail')}>
            Roll for doubles
          </button>
        </>
      )}

      {canEndTurn && (
        <button className="btn-blue w-full" onClick={() => emitEvent('game:end-turn')}>
          End turn
        </button>
      )}
    </div>
  );

  const tableActions = (
    <div className="grid grid-cols-2 gap-2">
      <button className="btn-secondary px-2.5 py-2.5 text-xs" onClick={() => setActivePanel('properties')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1" />
        </svg>
        Manage
      </button>
      <button className="btn-secondary relative px-2.5 py-2.5 text-xs" onClick={() => setActivePanel('trade')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 16V4M7 4 3 8M7 4l4 4M17 8v12M17 20l4-4M17 20l-4-4" />
        </svg>
        Trade
        {incomingTrade && (
          <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-lg">
            1
          </span>
        )}
      </button>
    </div>
  );

  const activeTurnSummary = currentPlayer ? (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-slate-800">
        <PlayerDot color={currentPlayer.color} size={15} glow />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          {isMyTurn ? 'Your turn' : 'Current turn'}
        </div>
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-white">{currentPlayer.name}</span>
          {isMyTurn && (
            <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-medium text-emerald-300">
              You
            </span>
          )}
          {currentPlayer.inJail && (
            <span className="rounded bg-orange-400/10 px-1.5 py-0.5 text-[9px] font-medium text-orange-300">
              In jail
            </span>
          )}
        </div>
      </div>
      <div className="text-right">
        <div className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Cash</div>
        <div className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
          {formatMoney(currentPlayer.money)}
        </div>
      </div>
    </div>
  ) : null;

  const waitingNotice = !isMyTurn && currentPlayer ? (
    <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-2 text-[10.5px] text-slate-400">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-400" />
      </span>
      <span>
        Waiting for <strong className="font-semibold text-slate-200">{currentPlayer.name}</strong> to play…
      </span>
    </div>
  ) : null;

  const turnPanel = (
    <Panel
      title="Turn & Dice"
      action={
        <span className="rounded-full border border-amber-300/15 bg-amber-300/[0.07] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-200/90">
          {phaseLabel(currentPhase)}
        </span>
      }
      className="shrink-0"
      bodyClassName="space-y-3 p-3.5"
    >
      {activeTurnSummary}
      {waitingNotice}
      <DiceRollDisplay
        roll={lastRoll}
        rolling={rolling}
        onRoll={handleRoll}
        canRoll={canRoll}
        phase={currentPhase ?? ''}
        hint={turnHint()}
      />
      {isMyTurn && actionButtons}
      <div className="h-px bg-white/[0.06]" />
      {tableActions}
    </Panel>
  );

  const playersPanel = (
    <Panel
      title={
        <div className="flex items-center gap-2">
          <h2 className="ui-panel-title">Players</h2>
          <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
            {activePlayers}/{game.players.length}
          </span>
        </div>
      }
      className="min-h-[158px] flex-1"
      bodyClassName="ui-scroll min-h-0 flex-1 overflow-y-auto p-2.5"
    >
      <PlayerList players={game.players} currentTurn={game.currentTurn} playerId={playerId} />
    </Panel>
  );

  const auctionPanel = <OnlineAuctionPanel game={game} playerId={playerId} />;

  const tradeAlert = incomingTrade ? (
    <button
      className="group flex w-full items-center gap-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] px-3 py-2.5 text-left transition hover:border-amber-300/40 hover:bg-amber-300/[0.09]"
      onClick={() => setActivePanel('trade')}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-300/15 text-amber-300">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 16V4M7 4 3 8M7 4l4 4M17 8v12M17 20l4-4M17 20l-4-4" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold text-amber-200">Incoming trade offer</span>
        <span className="mt-0.5 block text-[10px] text-amber-200/55">
          {game.players.find((player) => player.id === incomingTrade.fromPlayerId)?.name ?? 'A rival'} wants to make a deal
        </span>
      </span>
      <svg className="shrink-0 text-amber-300/70 transition group-hover:translate-x-0.5" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  ) : null;

  const chatPanel = (
    <Panel title="Table Chat" className="h-[230px] shrink-0" bodyClassName="min-h-0 flex-1">
      <Chat />
    </Panel>
  );

  const logPanel = (
    <Panel title="Game Log" className="min-h-[220px] flex-1" bodyClassName="flex min-h-0 flex-1 flex-col p-0">
      <GameLogFeed logs={game.logs} className="min-h-0 flex-1" />
    </Panel>
  );

  const playTabContent = (
    <div className="ui-scroll min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
      {activeTurnSummary}
      {waitingNotice}
      <DiceRollDisplay
        roll={lastRoll}
        rolling={rolling}
        onRoll={handleRoll}
        canRoll={canRoll}
        phase={currentPhase ?? ''}
        hint={turnHint()}
      />
      {isMyTurn && actionButtons}
      {game.auction?.active && auctionPanel}
      <div className="h-px bg-white/[0.06]" />
      {tableActions}
      {tradeAlert}
    </div>
  );

  const tabs: GameTab[] = [
    { id: 'play', label: 'Play', icon: 'dice', badge: incomingTrade ? 1 : 0, content: playTabContent },
    {
      id: 'players',
      label: 'Players',
      icon: 'players',
      content: (
        <div className="ui-scroll min-h-0 flex-1 overflow-y-auto pr-0.5">
          <PlayerList players={game.players} currentTurn={game.currentTurn} playerId={playerId} />
        </div>
      ),
    },
    {
      id: 'log',
      label: 'Log',
      icon: 'log',
      content: <GameLogFeed logs={game.logs} className="min-h-0 flex-1" />,
    },
    {
      id: 'chat',
      label: 'Chat',
      icon: 'chat',
      content: (
        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-white/[0.06] bg-slate-950/25">
          <Chat />
        </div>
      ),
    },
  ];

  const boardStage = (
    <div className="relative h-full w-full">
      <Board
        tiles={game.tiles}
        players={game.players}
        currentPlayerId={game.currentTurn?.playerId ?? null}
        onTileClick={handleTileClick}
        animation={boardAnimation}
      />
    </div>
  );

  return (
    <>
      <GameLayout
        notices={
          <>
            {winner && <WinnerOverlay winner={winner} onLeave={handleLeave} />}
            {error && <GameToast tone="error">{error}</GameToast>}
          </>
        }
        header={
          <GameHeader
            modeLabel="Online game"
            currentPlayer={currentPlayer}
            phase={currentPhase ?? null}
            statusItems={[
              ...(game.settings.freeParkingJackpot
                ? [{ label: 'Free parking', value: formatMoney(game.freeParkingMoney), tone: 'emerald' as const }]
                : []),
              { label: 'Players', value: `${activePlayers}/${game.players.length}`, tone: 'default' as const },
            ]}
            onLeave={handleLeave}
            leaveLabel="Exit"
          />
        }
        board={boardStage}
        left={
          <>
            {chatPanel}
            {logPanel}
          </>
        }
        right={
          <>
            {playersPanel}
            {turnPanel}
            {auctionPanel}
            {tradeAlert}
          </>
        }
        tabs={tabs}
      />

      <OnlinePropertyManager
        game={game}
        playerId={playerId}
        isOpen={activePanel === 'properties'}
        onClose={() => setActivePanel(null)}
      />

      <OnlineTradePanel
        game={game}
        playerId={playerId}
        isOpen={activePanel === 'trade'}
        onClose={() => setActivePanel(null)}
      />

      <OnlinePropertyCardModal
        game={game}
        playerId={playerId}
        tileId={propertyCardTileId}
        isOpen={Boolean(propertyCardTileId)}
        onClose={handleClosePropertyCard}
      />

      <CardPopup
        card={lastDrawnCard}
        isOpen={Boolean(
          lastDrawnCard && popupsReady && !rolling && !boardAnimation.isMoving,
        )}
        onClose={() => setLastDrawnCard(null)}
      />
    </>
  );
}
