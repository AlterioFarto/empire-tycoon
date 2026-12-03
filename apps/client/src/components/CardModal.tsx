import { useLocalGameStore } from '../store/localGameStore.js';
import { CardPopup } from './CardPopup.js';

export function CardModal() {
  const isOpen = useLocalGameStore((s) => s.activeModal === 'card');
  const lastDrawnCard = useLocalGameStore((s) => s.lastDrawnCard);
  const closeModal = useLocalGameStore((s) => s.closeModal);

  return <CardPopup card={lastDrawnCard} isOpen={isOpen} onClose={closeModal} />;
}
