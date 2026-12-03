import type {
  Player,
  PropertyTile,
  RailroadTile,
  Tile,
  TurnPhase,
  UtilityTile,
} from '@monopoly/shared';
import { Modal } from './Modal.js';

const COLOR_MAP: Record<string, string> = {
  brown: '#8B4513',
  'light-blue': '#87CEEB',
  pink: '#FF69B4',
  orange: '#FF8C00',
  red: '#DC143C',
  yellow: '#FFD700',
  green: '#228B22',
  'dark-blue': '#00008B',
};

const COLOR_LABELS: Record<string, string> = {
  brown: 'Brown',
  'light-blue': 'Light Blue',
  pink: 'Pink',
  orange: 'Orange',
  red: 'Red',
  yellow: 'Yellow',
  green: 'Green',
  'dark-blue': 'Dark Blue',
};

type OwnableTile = PropertyTile | RailroadTile | UtilityTile;

export interface PropertyCardActions {
  onBuy?: (tileId: string) => void;
  onDecline?: (tileId: string) => void;
  declineLabel?: string;
  onBuild?: (tileId: string) => void;
  onSell?: (tileId: string) => void;
  onMortgage?: (tileId: string) => void;
  onUnmortgage?: (tileId: string) => void;
}

interface PropertyCardModalProps {
  isOpen: boolean;
  tile: Tile | null;
  tiles: Tile[];
  players: Player[];
  /** The player viewing the card and acting on it. */
  viewerPlayerId: string | null;
  /** The player whose turn it is. */
  currentTurnPlayerId: string | null;
  phase?: TurnPhase | null;
  onClose: () => void;
  actions?: PropertyCardActions;
}

export function PropertyCardModal({
  isOpen,
  tile,
  tiles,
  players,
  viewerPlayerId,
  currentTurnPlayerId,
  phase,
  onClose,
  actions,
}: PropertyCardModalProps) {
  if (!isOpen || !tile) return null;

  const tileId = tile.id;
  const ownable = hasOwner(tile) ? tile : null;
  const owner = ownable?.ownerId
    ? players.find((player) => player.id === ownable.ownerId) ?? null
    : null;
  const viewer = viewerPlayerId
    ? players.find((player) => player.id === viewerPlayerId) ?? null
    : null;

  const isViewerOwner = Boolean(ownable && viewer && ownable.ownerId === viewer.id);
  const isViewerTurn = Boolean(viewer && currentTurnPlayerId === viewer.id);
  const viewerOnTile = Boolean(viewer && tile.tileIndex === viewer.position);
  const canManage = isViewerOwner && isViewerTurn;

  const property = tile.type === 'property' ? tile : null;
  const groupProps = property
    ? tiles.filter(
        (candidate): candidate is PropertyTile =>
          candidate.type === 'property' && candidate.color === property.color,
      )
    : [];
  const ownsFullSet =
    property && viewer ? groupProps.every((candidate) => candidate.ownerId === viewer.id) : false;

  const canBuy = Boolean(
    ownable &&
      !ownable.ownerId &&
      viewer &&
      isViewerTurn &&
      viewerOnTile &&
      phase === 'deciding-buy',
  );
  const canAfford = Boolean(viewer && ownable && viewer.money >= ownable.price);
  const canBuild = Boolean(
    property &&
      canManage &&
      ownsFullSet &&
      !property.isMortgaged &&
      !property.isHotel &&
      property.houses < 4,
  );
  const canSell = Boolean(property && canManage && (property.houses > 0 || property.isHotel));
  const canUnmortgage = Boolean(
    ownable &&
      canManage &&
      ownable.isMortgaged &&
      viewer &&
      viewer.money >= Math.ceil(ownable.mortgageValue * 1.1),
  );

  function run(action?: (tileId: string) => void) {
    if (!action) return;
    action(tileId);
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={tile.name} size="md">
      {property && (
        <div
          className="h-3 -mx-5 -mt-4 mb-4 rounded-t"
          style={{ backgroundColor: COLOR_MAP[property.color] ?? '#6b7280' }}
        />
      )}

      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
          {getTypeLabel(tile)}
        </span>
        {property && (
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded"
            style={{
              backgroundColor: COLOR_MAP[property.color] + '33',
              color: COLOR_MAP[property.color],
            }}
          >
            {COLOR_LABELS[property.color]}
          </span>
        )}
      </div>

      {property && <PropertyRentTable tile={property} />}
      {tile.type === 'railroad' && <RailroadRentInfo tile={tile} />}
      {tile.type === 'utility' && (
        <div className="text-sm text-gray-300 mb-4">
          Rent is 4x dice roll if owner has 1 utility, 10x if owner has both.
        </div>
      )}

      <div className="flex items-center justify-between py-3 border-t border-gray-700">
        <span className="text-sm text-gray-400">Owner</span>
        {owner ? (
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: owner.color }} />
            <span className="text-sm font-medium text-white">{owner.name}</span>
            {isViewerOwner && <span className="text-xs text-gray-400">(You)</span>}
          </div>
        ) : (
          <span className="text-sm text-gray-500">Unowned</span>
        )}
      </div>

      {property && isViewerOwner && (
        <div className="flex items-center justify-between py-3 border-t border-gray-700">
          <span className="text-sm text-gray-400">Buildings</span>
          <span className="text-sm font-medium text-white">
            {property.isHotel
              ? 'Hotel'
              : property.houses > 0
                ? `${property.houses} House${property.houses > 1 ? 's' : ''}`
                : 'None'}
          </span>
        </div>
      )}

      {ownable && (
        <div className="flex items-center justify-between py-3 border-t border-gray-700">
          <span className="text-sm text-gray-400">Mortgage Value</span>
          <span className="text-sm font-medium text-white">
            ${ownable.mortgageValue}
            {ownable.isMortgaged && <span className="text-red-400 ml-2">(Mortgaged)</span>}
          </span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-700 pt-4">
        <button
          className="text-gray-400 hover:text-white text-sm transition py-2 px-4"
          onClick={onClose}
        >
          Close
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {canBuy && actions?.onDecline && (
            <button
              className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition"
              onClick={() => run(actions.onDecline)}
            >
              {actions.declineLabel ?? 'Decline'}
            </button>
          )}

          {canSell && actions?.onSell && (
            <button
              className="bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-40"
              onClick={() => run(actions.onSell)}
            >
              Sell Building
            </button>
          )}

          {canManage && ownable && !ownable.isMortgaged && actions?.onMortgage && (
            <button
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition"
              onClick={() => run(actions.onMortgage)}
            >
              Mortgage
            </button>
          )}

          {canManage && ownable && ownable.isMortgaged && actions?.onUnmortgage && (
            <button
              className="bg-orange-600 hover:bg-orange-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-40"
              onClick={() => run(actions.onUnmortgage)}
              disabled={!canUnmortgage}
            >
              Unmortgage
            </button>
          )}

          {property && canManage && actions?.onBuild && (
            <button
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-40"
              onClick={() => run(actions.onBuild)}
              disabled={!canBuild}
              title={!ownsFullSet ? 'You must own the full color set to build' : 'Build a house'}
            >
              Build House
            </button>
          )}

          {canBuy && actions?.onBuy && ownable && (
            <button
              className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-40"
              onClick={() => run(actions.onBuy)}
              disabled={!canAfford}
            >
              Buy ${ownable.price}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

function PropertyRentTable({ tile }: { tile: PropertyTile }) {
  const rows = [
    { label: 'Base Rent', value: tile.rent },
    { label: '1 House', value: tile.rentWithOneHouse },
    { label: '2 Houses', value: tile.rentWithTwoHouses },
    { label: '3 Houses', value: tile.rentWithThreeHouses },
    { label: '4 Houses', value: tile.rentWithFourHouses },
    { label: 'Hotel', value: tile.rentWithHotel },
  ];

  return (
    <div className="mb-4">
      <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Rent Schedule
      </h4>
      <div className="grid grid-cols-2 gap-1">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between bg-gray-700/50 rounded px-3 py-1.5"
          >
            <span className="text-xs text-gray-400">{row.label}</span>
            <span className="text-xs font-medium text-green-400">${row.value}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 text-xs text-gray-500">House cost: ${tile.houseCost}</div>
    </div>
  );
}

function RailroadRentInfo({ tile }: { tile: RailroadTile }) {
  return (
    <div className="mb-4">
      <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Rent Schedule
      </h4>
      <div className="grid grid-cols-2 gap-1">
        {tile.rent.map((rent, i) => (
          <div
            key={i}
            className="flex items-center justify-between bg-gray-700/50 rounded px-3 py-1.5"
          >
            <span className="text-xs text-gray-400">
              {i + 1} Railroad{i > 0 ? 's' : ''}
            </span>
            <span className="text-xs font-medium text-green-400">${rent}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function hasOwner(tile: Tile): tile is OwnableTile {
  return tile.type === 'property' || tile.type === 'railroad' || tile.type === 'utility';
}

function getTypeLabel(tile: Tile): string {
  switch (tile.type) {
    case 'property':
      return 'Property';
    case 'railroad':
      return 'Railroad';
    case 'utility':
      return 'Utility';
    default:
      return tile.type;
  }
}
