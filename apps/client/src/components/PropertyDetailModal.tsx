import { useLocalGameStore } from '../store/localGameStore.js';
import { PropertyCardModal } from './PropertyCard.js';

export function PropertyDetailModal() {
  const isOpen = useLocalGameStore((s) => s.activeModal === 'property-detail');
  const modalData = useLocalGameStore((s) => s.modalData);
  const closeModal = useLocalGameStore((s) => s.closeModal);
  const game = useLocalGameStore((s) => s.game);
  const currentTurn = useLocalGameStore((s) => s.game?.currentTurn);
  const buyProperty = useLocalGameStore((s) => s.buyProperty);
  const buildHouse = useLocalGameStore((s) => s.buildHouse);
  const sellHouse = useLocalGameStore((s) => s.sellHouse);
  const mortgage = useLocalGameStore((s) => s.mortgage);
  const unmortgage = useLocalGameStore((s) => s.unmortgage);

  if (!isOpen || !game) return null;

  const tileId = modalData.tileId as string | undefined;
  const tile = game.tiles.find((candidate) => candidate.id === tileId) ?? null;
  if (!tile) return null;

  const currentPlayerId = currentTurn?.playerId ?? null;

  return (
    <PropertyCardModal
      isOpen={isOpen}
      tile={tile}
      tiles={game.tiles}
      players={game.players}
      viewerPlayerId={currentPlayerId}
      currentTurnPlayerId={currentPlayerId}
      phase={currentTurn?.phase ?? null}
      onClose={closeModal}
      actions={{
        onBuy: () => buyProperty(),
        onBuild: (propertyId) => buildHouse(propertyId),
        onSell: (propertyId) => sellHouse(propertyId),
        onMortgage: (propertyId) => mortgage(propertyId),
        onUnmortgage: (propertyId) => unmortgage(propertyId),
      }}
    />
  );
}
