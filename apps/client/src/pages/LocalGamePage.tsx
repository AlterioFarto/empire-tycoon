import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLocalGameStore } from '../store/localGameStore.js';
import { Board } from '../components/Board.js';
import { PlayerList } from '../components/PlayerList.js';
import { DiceRollDisplay } from '../components/DiceRoll.js';
import { PropertyDetailModal } from '../components/PropertyDetailModal.js';
import { CardModal } from '../components/CardModal.js';
import { InfoPopup } from '../components/InfoPopup.js';
import { GameLogModal } from '../components/GameLogModal.js';
import { PropertyManager } from '../components/PropertyManager.js';
import { TradePanel } from '../components/TradePanel.js';
import { SettingsModal } from '../components/SettingsModal.js';
import { GameLogFeed } from '../components/GameLogFeed.js';
import {
  GameHeader,
  GameLayout,
  Panel,
  PlayerDot,
  WinnerOverlay,
  type GameTab,
} from '../components/GameLayout.js';
import { formatMoney, phaseLabel } from '../lib/ui.js';

export function LocalGamePage() {
  const navigate = useNavigate();
  const game = useLocalGameStore((s) => s.game);
  const phase = useLocalGameStore((s) => s.phase);
  const lastRoll = useLocalGameStore((s) => s.lastRoll);
  const animation = useLocalGameStore((s) => s.animation);

  const rollDice = useLocalGameStore((s) => s.rollDice);
  const buyProperty = useLocalGameStore((s) => s.buyProperty);
  const payTaxFlat = useLocalGameStore((s) => s.payTaxFlat);
  const payTaxPercentage = useLocalGameStore((s) => s.payTaxPercentage);
  const passAuction = useLocalGameStore((s) => s.passAuction);
  const payJailFine = useLocalGameStore((s) => s.payJailFine);
  const useJailCard = useLocalGameStore((s) => s.useJailCard);
  const rollForJail = useLocalGameStore((s) => s.rollForJail);
  const endTurn = useLocalGameStore((s) => s.endTurn);
  const reset = useLocalGameStore((s) => s.reset);
  const openModal = useLocalGameStore((s) => s.openModal);

  // Redirect to setup if no game
  useEffect(() => {
    if (phase === 'setup' || !game) {
      navigate('/local/setup', { replace: true });
    }
  }, [phase, game, navigate]);

  if (!game) return null;

  const currentTurn = game.currentTurn;
  const currentPlayer = currentTurn
    ? game.players.find((player) => player.id === currentTurn.playerId) ?? null
    : null;
  const currentPhase = currentTurn?.phase;
  const canRoll = currentPhase === 'waiting-to-roll' && !animation.isRolling && !animation.isMoving;
  const canEndTurn = currentPhase === 'optional-actions' || currentPhase === 'end-turn';
  const isDecidingBuy = currentPhase === 'deciding-buy';
  const isDecidingTax = currentPhase === 'deciding-tax';
  const isJailOptions = currentPhase === 'jail-options';
  const isAnimating = animation.isRolling || animation.isMoving;
  const winner = game.winnerId ? game.players.find((player) => player.id === game.winnerId) ?? null : null;
  const pendingTradeForActive =
    game.tradeOffer && game.tradeOffer.toPlayerId === currentTurn?.playerId ? 1 : 0;

  function handleRoll() {
    rollDice();
  }

  function handleEndTurnClick() {
    endTurn();
  }

  function handleLeave() {
    reset();
    navigate('/', { replace: true });
  }

  function handleTileClick(tileId: string, _tileIndex: number) {
    openModal('property-detail', { tileId });
  }

  function turnHint(): string {
    switch (currentPhase) {
      case 'deciding-buy':
        return 'Buy this property or decline to leave it unowned.';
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

  const activeTurnSummary = currentPlayer ? (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-slate-800">
        <PlayerDot color={currentPlayer.color} size={15} glow />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Current turn
        </div>
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-white">{currentPlayer.name}</span>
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

  const actionButtons = (
    <div className="space-y-2">
      {isDecidingTax && (
        <>
          <button className="btn-primary w-full" onClick={payTaxFlat}>
            Pay $200 flat
          </button>
          <button className="btn-gold w-full" onClick={payTaxPercentage}>
            Pay 10% ({formatMoney(Math.floor((currentPlayer?.money ?? 0) * 0.1))})
          </button>
        </>
      )}

      {isDecidingBuy && (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secondary w-full" onClick={passAuction}>
            Decline
          </button>
          <button className="btn-primary w-full" onClick={buyProperty}>
            Buy property
          </button>
        </div>
      )}

      {isJailOptions && (
        <>
          <button className="btn-gold w-full" onClick={payJailFine} disabled={isAnimating}>
            Pay $50 fine
          </button>
          <button
            className="btn-secondary w-full"
            onClick={useJailCard}
            disabled={isAnimating || (currentPlayer?.getOutOfJailCards ?? 0) <= 0}
          >
            Use jail card
          </button>
          <button className="btn-blue w-full" onClick={rollForJail} disabled={isAnimating}>
            Roll for doubles
          </button>
        </>
      )}

      {canEndTurn && (
        <button className="btn-blue w-full" onClick={handleEndTurnClick}>
          End turn
        </button>
      )}
    </div>
  );

  const tableActions = (
    <div className="grid grid-cols-2 gap-2">
      <button className="btn-secondary px-2.5 py-2.5 text-xs" onClick={() => openModal('manage-properties')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1" />
        </svg>
        Manage
      </button>
      <button
        className="btn-secondary relative px-2.5 py-2.5 text-xs"
        onClick={() => openModal('trade')}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 16V4M7 4 3 8M7 4l4 4M17 8v12M17 20l4-4M17 20l-4-4" />
        </svg>
        Trade
        {pendingTradeForActive > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-lg">
            1
          </span>
        )}
      </button>
    </div>
  );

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
      {currentPhase === 'waiting-to-roll' && !isAnimating && currentPlayer && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-300/15 bg-amber-300/[0.055] px-2.5 py-2 text-[10.5px] text-amber-200/90">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 12h16M14 6l6 6-6 6" />
          </svg>
          <span>
            Pass the device to <strong className="font-semibold text-amber-100">{currentPlayer.name}</strong>
          </span>
        </div>
      )}
      <DiceRollDisplay
        roll={lastRoll}
        rolling={animation.isRolling}
        onRoll={handleRoll}
        canRoll={canRoll}
        phase={currentPhase ?? ''}
        hint={turnHint()}
      />
      {actionButtons}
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
            {game.players.filter((player) => !player.bankrupt).length}
          </span>
        </div>
      }
      className="min-h-[158px] flex-1"
      bodyClassName="ui-scroll min-h-0 flex-1 overflow-y-auto p-2.5"
    >
      <PlayerList players={game.players} currentTurn={currentTurn} playerId={null} />
    </Panel>
  );

  const logPanel = (
    <Panel
      title="Game Log"
      action={
        <button className="ui-panel-action" onClick={() => openModal('game-log')}>
          Full log
        </button>
      }
      className="min-h-[220px] flex-1"
      bodyClassName="flex min-h-0 flex-1 flex-col p-0"
    >
      <GameLogFeed logs={game.logs} className="min-h-0 flex-1" />
    </Panel>
  );

  const statusPanel = (
    <Panel title="Table Status" bodyClassName="space-y-2 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">Houses in bank</span>
        <span className="font-mono text-[11px] font-semibold text-slate-200 tabular-nums">{game.housesRemaining}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">Hotels in bank</span>
        <span className="font-mono text-[11px] font-semibold text-slate-200 tabular-nums">{game.hotelsRemaining}</span>
      </div>
      {game.settings.freeParkingJackpot && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-300/10 bg-emerald-300/[0.055] px-2 py-1.5">
          <span className="text-[11px] text-emerald-200/80">Free Parking pot</span>
          <span className="font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
            {formatMoney(game.freeParkingMoney)}
          </span>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <span className="ui-chip">{game.settings.doubleMoneyOnGo ? 'Double on GO' : 'Standard GO'}</span>
        <span className="ui-chip">{game.settings.noAuctions ? 'No auctions' : 'Auctions on'}</span>
      </div>
    </Panel>
  );

  const playTabContent = (
    <div className="ui-scroll min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
      {activeTurnSummary}
      {currentPhase === 'waiting-to-roll' && !isAnimating && currentPlayer && (
        <div className="rounded-lg border border-amber-300/15 bg-amber-300/[0.055] px-2.5 py-2 text-[10.5px] text-amber-200/90">
          Pass the device to <strong className="font-semibold text-amber-100">{currentPlayer.name}</strong>
        </div>
      )}
      <DiceRollDisplay
        roll={lastRoll}
        rolling={animation.isRolling}
        onRoll={handleRoll}
        canRoll={canRoll}
        phase={currentPhase ?? ''}
        hint={turnHint()}
      />
      {actionButtons}
      <div className="h-px bg-white/[0.06]" />
      {tableActions}
    </div>
  );

  const tabs: GameTab[] = [
    { id: 'play', label: 'Play', icon: 'dice', badge: pendingTradeForActive, content: playTabContent },
    {
      id: 'players',
      label: 'Players',
      icon: 'players',
      content: (
        <div className="ui-scroll min-h-0 flex-1 overflow-y-auto pr-0.5">
          <PlayerList players={game.players} currentTurn={currentTurn} playerId={null} />
        </div>
      ),
    },
    {
      id: 'log',
      label: 'Log',
      icon: 'log',
      content: (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5">
          <GameLogFeed logs={game.logs} className="min-h-0 flex-1" />
          <button className="btn-secondary shrink-0 py-2 text-xs" onClick={() => openModal('game-log')}>
            Open full log & filters
          </button>
        </div>
      ),
    },
  ];

  const boardStage = (
    <div className="relative h-full w-full">
      <Board
        tiles={game.tiles}
        players={game.players}
        currentPlayerId={currentTurn?.playerId ?? null}
        onTileClick={handleTileClick}
        animation={animation}
      />
      {isAnimating && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center">
          <span className="rounded-full border border-amber-300/20 bg-slate-950/85 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200 shadow-xl backdrop-blur">
            {animation.isRolling ? 'Rolling dice…' : 'Moving…'}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <>
      <GameLayout
        notices={winner ? <WinnerOverlay winner={winner} onLeave={handleLeave} /> : null}
        header={
          <GameHeader
            modeLabel="Local hot-seat"
            currentPlayer={currentPlayer}
            phase={currentPhase ?? null}
            statusItems={[
              ...(game.settings.freeParkingJackpot
                ? [{ label: 'Free parking', value: formatMoney(game.freeParkingMoney), tone: 'emerald' as const }]
                : []),
              { label: 'Bank', value: `${game.housesRemaining}H / ${game.hotelsRemaining}H`, tone: 'default' as const },
            ]}
            onSettings={() => openModal('settings')}
            onLeave={handleLeave}
            leaveLabel="Leave"
          />
        }
        board={boardStage}
        left={
          <>
            {logPanel}
            {statusPanel}
          </>
        }
        right={
          <>
            {playersPanel}
            {turnPanel}
          </>
        }
        tabs={tabs}
      />

      {/* Modals */}
      <PropertyDetailModal />
      <CardModal />
      <InfoPopup />
      <GameLogModal />
      <PropertyManager />
      <TradePanel />
      <SettingsModal />
    </>
  );
}
