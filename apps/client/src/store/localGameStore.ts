import { create } from 'zustand';
import type { GameState, GameSettings, PlayerColor, DiceRoll, MonopolyCard, PropertyTile, RailroadTile, UtilityTile } from '@monopoly/shared';
import { DEFAULT_GAME_SETTINGS } from '@monopoly/config';
import { MonopolyEngine } from '@monopoly/game-engine';
import { movementDuration, movementSteps } from '../lib/ui.js';

const engine = new MonopolyEngine();

const idleAnimation = (): AnimationState => ({
  isRolling: false,
  isMoving: false,
  moveFrom: 0,
  moveTo: 0,
  movePlayerId: null,
});

/**
 * Finds a card drawn in the logs added since `fromIndex`.
 * Scans backwards so chained card draws (a card that moves onto another card
 * space) surface the most recent card only.
 */
function findDrawnCard(game: GameState, fromIndex: number): MonopolyCard | null {
  for (let i = game.logs.length - 1; i >= Math.max(0, fromIndex); i--) {
    const log = game.logs[i];
    if (log?.type === 'card' && log.data?.card) {
      return log.data.card as MonopolyCard;
    }
  }
  return null;
}

/** Opens the contextual popup for a resolved landing (buy, rent, own, GO). */
function presentLanding(
  game: GameState,
  options: {
    playerId: string;
    logStart: number;
    passedGo: boolean;
    goAmount: number;
    endPos: number;
  },
): void {
  const { playerId, logStart, passedGo, goAmount, endPos } = options;
  const openModal = useLocalGameStore.getState().openModal;
  const player = game.players.find((p) => p.id === playerId);
  const tile = player ? game.tiles[player.position] : undefined;

  if (tile && (tile.type === 'property' || tile.type === 'railroad' || tile.type === 'utility')) {
    const ownerId = (tile as PropertyTile | RailroadTile | UtilityTile).ownerId;
    if (ownerId == null) {
      openModal('property-detail', { tileId: tile.id, tileIndex: tile.tileIndex });
      return;
    }
    const owner = game.players.find((p) => p.id === ownerId);
    const isOwn = ownerId === playerId;
    const payLog = [...game.logs.slice(logStart)].reverse().find((log) => log.type === 'pay');
    const amount = payLog
      ? Number(((payLog.data as Record<string, unknown>)?.amount as number) ?? 0)
      : 0;
    openModal('info', {
      title: isOwn ? 'Your Property' : 'Rent Paid',
      message: isOwn
        ? `You landed on ${tile.name}, which you already own.`
        : `You paid $${amount} rent to ${owner?.name ?? 'the owner'} for ${tile.name}.`,
      accent: isOwn ? 'own' : 'rent',
    });
    return;
  }

  if (passedGo) {
    openModal('info', {
      title: endPos === 0 ? 'Landed on GO' : 'Passed GO',
      message: endPos === 0
        ? `You landed on GO and collected $${goAmount}!`
        : `You passed GO and collected $${goAmount}!`,
      accent: 'go',
    });
  }
}

interface LocalPlayerSetup {
  id: string;
  name: string;
  color: PlayerColor;
}

type ModalType = 'property-detail' | 'card' | 'game-log' | 'manage-properties' | 'trade' | 'settings' | 'info' | null;

interface AnimationState {
  isRolling: boolean;
  isMoving: boolean;
  moveFrom: number;
  moveTo: number;
  movePlayerId: string | null;
}

interface LocalGameStore {
  // Setup phase
  phase: 'setup' | 'playing' | 'finished';
  players: LocalPlayerSetup[];
  settings: GameSettings;
  addPlayer: (name: string, color: PlayerColor) => boolean;
  removePlayer: (id: string) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  startGame: () => void;

  // Playing phase
  game: GameState | null;
  lastRoll: DiceRoll | null;

  // UI state
  activeModal: ModalType;
  modalData: Record<string, unknown>;
  lastDrawnCard: MonopolyCard | null;
  openModal: (modal: ModalType, data?: Record<string, unknown>) => void;
  closeModal: () => void;

  // Animation state
  animation: AnimationState;
  setAnimation: (patch: Partial<AnimationState>) => void;

  // Actions (passthrough to engine)
  rollDice: () => void;
  buyProperty: () => void;
  payTaxFlat: () => void;
  payTaxPercentage: () => void;
  passAuction: () => void;
  auctionBid: (amount: number) => void;
  buildHouse: (propertyId: string) => void;
  sellHouse: (propertyId: string) => void;
  mortgage: (propertyId: string) => void;
  unmortgage: (propertyId: string) => void;
  payJailFine: () => void;
  useJailCard: () => void;
  rollForJail: () => void;
  endTurn: () => void;
  handleTileLanding: () => void;

  // Trade actions
  createTrade: (
    toId: string,
    offerProps: string[],
    offerMoney: number,
    requestProps: string[],
    requestMoney: number,
  ) => void;
  acceptTrade: () => void;
  rejectTrade: () => void;
  cancelTrade: () => void;

  // Chat (local only – simple log)
  chatMessages: { playerId: string; message: string; timestamp: number }[];
  sendChat: (message: string) => void;

  reset: () => void;
}

let playerCounter = 0;

export const useLocalGameStore = create<LocalGameStore>((set, get) => ({
  phase: 'setup',
  players: [],
  settings: {
    ...DEFAULT_GAME_SETTINGS,
    allowSpectators: false,
  },
  game: null,
  lastRoll: null,

  // UI state
  activeModal: null,
  modalData: {},
  lastDrawnCard: null,
  openModal: (modal, data = {}) => set({ activeModal: modal, modalData: data }),
  closeModal: () =>
    set((s) => ({
      activeModal: null,
      modalData: {},
      // Dismissing a card popup must also consume the drawn card, otherwise the
      // stale card would immediately re-open the popup.
      lastDrawnCard: s.activeModal === 'card' ? null : s.lastDrawnCard,
    })),

  // Animation state
  animation: {
    isRolling: false,
    isMoving: false,
    moveFrom: 0,
    moveTo: 0,
    movePlayerId: null,
  },
  setAnimation: (patch) => set((s) => ({ animation: { ...s.animation, ...patch } })),

  chatMessages: [],

  addPlayer: (name, color) => {
    const state = get();
    if (state.players.length >= 8) return false;
    if (state.players.some((p) => p.color === color)) return false;
    playerCounter++;
    set({
      players: [...state.players, { id: `local-${playerCounter}`, name, color }],
    });
    return true;
  },

  removePlayer: (id) => {
    set((s) => ({ players: s.players.filter((p) => p.id !== id) }));
  },

  updateSettings: (patch) => {
    set((s) => ({ settings: { ...s.settings, ...patch } }));
  },

  startGame: () => {
    const state = get();
    if (state.players.length < 2) return;

    let game = engine.createGame('local-game', state.settings);
    for (const p of state.players) {
      game = engine.addPlayer(game, p.id, p.name, p.color, p.id === state.players[0]!.id);
    }
    game = engine.startGame(game);

    set({ phase: 'playing', game });
  },

  // ── Game actions ──

  payTaxFlat: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.payTaxFlat(state.game, state.game.currentTurn.playerId);
    set({ game });
  },

  payTaxPercentage: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.payTaxPercentage(state.game, state.game.currentTurn.playerId);
    set({ game });
  },

  rollDice: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    // Re-entrancy guard: ignore extra clicks while a roll/move is in flight.
    if (state.animation.isRolling || state.animation.isMoving) return;

    const playerId = state.game.currentTurn.playerId;
    const player = state.game.players.find((p) => p.id === playerId);
    if (!player) return;

    const startPos = player.position;
    const rollLogStart = state.game.logs.length;

    // Start dice rolling animation
    set({ animation: { ...state.animation, isRolling: true }, lastDrawnCard: null });

    // After dice animation, resolve roll and start movement
    setTimeout(() => {
      const s = get();
      // Cancelled (reset / another action) while the dice were spinning.
      if (!s.animation.isRolling) return;
      if (!s.game?.currentTurn || s.game.currentTurn.playerId !== playerId) {
        set({ animation: idleAnimation() });
        return;
      }

      // Engine rollDice: moves player, handles GO salary, doubles → jail
      const { game: rolledGame, roll } = engine.rollDice(s.game, playerId);
      const playerAfterRoll = rolledGame.players.find((p) => p.id === playerId);

      if (roll.total <= 0 || !playerAfterRoll || playerAfterRoll.inJail) {
        // Jail / invalid roll — no movement animation needed
        set({
          animation: idleAnimation(),
          game: rolledGame,
          lastRoll: roll,
        });
        return;
      }

      const endPos = playerAfterRoll.position;
      const landingLogStart = rolledGame.logs.length;
      const goLog = rolledGame.logs
        .slice(rollLogStart)
        .find((log) => log.type === 'collect' && log.data?.amount != null);
      const goAmount = goLog
        ? Number((goLog.data as Record<string, unknown>).amount as number)
        : rolledGame.settings.doubleMoneyOnGo ? 400 : 200;
      const passedGo = Boolean(goLog) || endPos === 0;

      if (startPos === endPos) {
        // No movement — resolve immediately
        const resolved = engine.handleTileLanding(rolledGame, playerId);
        const drawnCard = findDrawnCard(resolved, landingLogStart);
        set({
          animation: idleAnimation(),
          game: resolved,
          lastRoll: roll,
          lastDrawnCard: drawnCard,
        });
        if (drawnCard) {
          get().openModal('card');
        } else {
          presentLanding(resolved, { playerId, logStart: landingLogStart, passedGo, goAmount, endPos });
        }
        return;
      }

      // Show dice result + start movement animation.
      // Game state NOT updated yet — AnimatedToken follows the board path.
      const steps = movementSteps(startPos, endPos, rolledGame.tiles.length || 40);
      const moveDuration = movementDuration(steps);

      set({
        lastRoll: roll,
        lastDrawnCard: null,
        animation: {
          isRolling: false,
          isMoving: true,
          moveFrom: startPos,
          moveTo: endPos,
          movePlayerId: playerId,
        },
      });

      // After movement animation, resolve tile at the NEW position
      setTimeout(() => {
        const s2 = get();
        // Interrupted or superseded move — do not touch game state.
        if (!s2.animation.isMoving || s2.animation.movePlayerId !== playerId) return;
        if (!s2.game?.currentTurn || s2.game.currentTurn.playerId !== playerId) {
          set({ animation: idleAnimation() });
          return;
        }

        const resolved = engine.handleTileLanding(rolledGame, playerId);
        const drawnCard = findDrawnCard(resolved, landingLogStart);

        // Stop movement animation and update game state exactly once.
        set({
          animation: idleAnimation(),
          game: resolved,
          lastDrawnCard: drawnCard,
        });

        // A drawn card owns the popup slot; do not stack a landing popup on top.
        if (drawnCard) {
          get().openModal('card');
          return;
        }

        presentLanding(resolved, { playerId, logStart: landingLogStart, passedGo, goAmount, endPos });
      }, moveDuration + 80);
    }, 600);
  },

  handleTileLanding: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const logStart = state.game.logs.length;
    const game = engine.handleTileLanding(state.game, state.game.currentTurn.playerId);
    const drawnCard = findDrawnCard(game, logStart);
    set({ game, lastDrawnCard: drawnCard });
    if (drawnCard) get().openModal('card');
  },

  buyProperty: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.buyProperty(state.game, state.game.currentTurn.playerId);
    set({ game });
  },

  passAuction: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    // Skip auction entirely in local mode — treat noAuctions as true
    const gameWithNoAuction = {
      ...state.game,
      settings: { ...state.game.settings, noAuctions: true },
    };
    const game = engine.declineProperty(gameWithNoAuction, state.game.currentTurn.playerId);
    set({ game });
  },

  auctionBid: (amount) => {
    const state = get();
    if (!state.game) return;
    const activeBidders = state.game.auction?.bidders ?? [];
    // Find next bidder after current
    const game = engine.placeAuctionBid(state.game, activeBidders[0] ?? '', amount);
    set({ game });
  },

  buildHouse: (propertyId) => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.buildHouse(state.game, state.game.currentTurn.playerId, propertyId);
    set({ game });
  },

  sellHouse: (propertyId) => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.sellHouse(state.game, state.game.currentTurn.playerId, propertyId);
    set({ game });
  },

  mortgage: (propertyId) => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.mortgage(state.game, state.game.currentTurn.playerId, propertyId);
    set({ game });
  },

  unmortgage: (propertyId) => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.unmortgage(state.game, state.game.currentTurn.playerId, propertyId);
    set({ game });
  },

  payJailFine: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    if (state.animation.isRolling || state.animation.isMoving) return;
    const game = engine.payJail(state.game, state.game.currentTurn.playerId);
    set({ game });
  },

  useJailCard: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    if (state.animation.isRolling || state.animation.isMoving) return;
    const game = engine.useGetOutOfJail(state.game, state.game.currentTurn.playerId);
    set({ game });
  },

  rollForJail: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    if (state.animation.isRolling || state.animation.isMoving) return;

    const playerId = state.game.currentTurn.playerId;

    // Always show the dice animation, even when the roll fails to release.
    set({ animation: { ...state.animation, isRolling: true }, lastDrawnCard: null });

    setTimeout(() => {
      const s = get();
      // Cancelled (reset / another action) while the dice were spinning.
      if (!s.animation.isRolling) return;
      if (!s.game?.currentTurn || s.game.currentTurn.playerId !== playerId) {
        set({ animation: idleAnimation() });
        return;
      }

      const before = s.game.players.find((p) => p.id === playerId);
      const logStart = s.game.logs.length;
      const { game, roll } = engine.rollForJail(s.game, playerId);

      // A jail roll may move the player onto a card tile; surface it for the card modal.
      const drawnCard = findDrawnCard(game, logStart);
      const after = game.players.find((p) => p.id === playerId);
      const moved = Boolean(before && after && !after.inJail && before.position !== after.position);

      if (moved && before && after) {
        const steps = movementSteps(before.position, after.position, game.tiles.length || 40);
        set({
          game,
          lastRoll: roll,
          lastDrawnCard: drawnCard,
          animation: {
            isRolling: false,
            isMoving: true,
            moveFrom: before.position,
            moveTo: after.position,
            movePlayerId: playerId,
          },
        });
        setTimeout(() => {
          const current = get();
          if (!current.animation.isMoving || current.animation.movePlayerId !== playerId) return;
          set({ animation: idleAnimation() });
        }, movementDuration(steps) + 80);
      } else {
        // Failed roll: engine keeps the turn in "end-turn" so the player can
        // confirm the result and press End Turn manually.
        set({ game, lastRoll: roll, lastDrawnCard: drawnCard, animation: idleAnimation() });
      }

      if (drawnCard) get().openModal('card');
    }, 600);
  },

  endTurn: () => {
    const state = get();
    if (!state.game?.currentTurn) return;
    if (state.animation.isRolling || state.animation.isMoving) return;
    const game = engine.endTurn(state.game, state.game.currentTurn.playerId);
    set((s) => ({
      game,
      lastRoll: null,
      lastDrawnCard: null,
      animation: idleAnimation(),
      // Never leave a stale card popup on screen across turns.
      activeModal: s.activeModal === 'card' ? null : s.activeModal,
      modalData: s.activeModal === 'card' ? {} : s.modalData,
    }));
  },

  createTrade: (toId, offerProps, offerMoney, requestProps, requestMoney) => {
    const state = get();
    if (!state.game?.currentTurn) return;
    const game = engine.createTrade(
      state.game,
      state.game.currentTurn.playerId,
      toId,
      offerProps,
      offerMoney,
      requestProps,
      requestMoney,
    );
    set({ game });
  },

  acceptTrade: () => {
    const state = get();
    const offer = state.game?.tradeOffer;
    if (!state.game || !offer) return;
    const game = engine.acceptTrade(state.game, offer.toPlayerId);
    set({ game });
  },

  rejectTrade: () => {
    const state = get();
    const offer = state.game?.tradeOffer;
    if (!state.game || !offer) return;
    const game = engine.rejectTrade(state.game, offer.toPlayerId);
    set({ game });
  },

  cancelTrade: () => {
    const state = get();
    const offer = state.game?.tradeOffer;
    if (!state.game || !offer) return;
    const game = engine.cancelTrade(state.game, offer.fromPlayerId);
    set({ game });
  },

  sendChat: (message) => {
    const state = get();
    const currentPlayerId = state.game?.currentTurn?.playerId ?? 'system';
    set({
      chatMessages: [
        ...state.chatMessages,
        { playerId: currentPlayerId, message, timestamp: Date.now() },
      ],
    });
  },

  reset: () => {
    playerCounter = 0;
    set({
      phase: 'setup',
      players: [],
      game: null,
      lastRoll: null,
      activeModal: null,
      modalData: {},
      lastDrawnCard: null,
      animation: { isRolling: false, isMoving: false, moveFrom: 0, moveTo: 0, movePlayerId: null },
      chatMessages: [],
    });
  },
}));
