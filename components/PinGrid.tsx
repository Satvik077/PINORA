import { PinCard } from "@/components/PinCard";
import type { Pin, PinId } from "@/types/pin";

type PinGridProps = {
  pins: Pin[];
  compact?: boolean;
  savedIds: PinId[];
  onToggleSaved: (id: PinId) => void | Promise<void>;
  pendingSavedPinIds?: string[];
  savedPinsLoading?: boolean;
  savedPinsLoadFailed?: boolean;
  boardId?: string;
  pendingBoardPinIds?: PinId[];
  onRemoveFromBoard?: (boardId: string, pinId: PinId) => void;
};

export function PinGrid({
  pins,
  compact = false,
  savedIds,
  onToggleSaved,
  pendingSavedPinIds,
  savedPinsLoading,
  savedPinsLoadFailed,
  boardId,
  pendingBoardPinIds,
  onRemoveFromBoard,
}: PinGridProps) {
  return (
    <div className="pin-grid">
      {pins.map((pin) => (
        <PinCard
          key={`${typeof pin.id}:${pin.id}`}
          pin={pin}
          compact={compact}
          saved={savedIds.includes(pin.id)}
          onToggleSaved={onToggleSaved}
          pendingSavedPinIds={pendingSavedPinIds}
          savedPinsLoading={savedPinsLoading}
          savedPinsLoadFailed={savedPinsLoadFailed}
          boardId={boardId}
          pendingBoardPinIds={pendingBoardPinIds}
          onRemoveFromBoard={onRemoveFromBoard}
        />
      ))}
    </div>
  );
}
