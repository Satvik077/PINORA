import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookmarkIcon } from "@/components/Icons";
import { SaveToBoardButton } from "@/components/SaveToBoardButton";
import type { Pin, PinId } from "@/types/pin";

type PinCardProps = {
  pin: Pin;
  compact?: boolean;
  saved: boolean;
  onToggleSaved: (id: PinId) => void | Promise<void>;
  pendingSavedPinIds?: string[];
  savedPinsLoading?: boolean;
  savedPinsLoadFailed?: boolean;
  boardId?: string;
  pendingBoardPinIds?: PinId[];
  onRemoveFromBoard?: (boardId: string, pinId: PinId) => void;
};

export function PinCard({
  pin,
  compact = false,
  saved,
  onToggleSaved,
  pendingSavedPinIds = [],
  savedPinsLoading = false,
  savedPinsLoadFailed = false,
  boardId,
  pendingBoardPinIds = [],
  onRemoveFromBoard,
}: PinCardProps) {
  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const databasePinId = typeof pin.id === "string" ? pin.id : null;
  const isPending = databasePinId !== null && pendingSavedPinIds.includes(databasePinId);
  const isPendingBoardRemoval = pendingBoardPinIds.includes(pin.id);
  const databaseSaveDisabled =
    databasePinId !== null &&
    (isPending || savedPinsLoading || savedPinsLoadFailed);

  useEffect(() => {
    if (!isActionsOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !actionsRef.current?.contains(event.target)
      ) {
        setIsActionsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsActionsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isActionsOpen]);

  return (
    <article className="pin-card group relative">
      <Link
        aria-label={`View ${pin.title} by ${pin.creator}`}
        className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#df3f33]"
        href={`/pin/${pin.id}`}
      >
        <div
          className="relative overflow-hidden rounded-2xl bg-image-placeholder"
          style={{ aspectRatio: `${pin.ratio}` }}
        >
          <Image
            alt={`${pin.title} by ${pin.creator}`}
            className="object-cover transition duration-500 ease-out group-hover:scale-[1.025]"
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 960px) 33vw, (max-width: 1280px) 25vw, 20vw"
            src={pin.image}
            unoptimized={pin.unoptimized}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/5 opacity-0 transition group-hover:opacity-100" />
        </div>
        {!compact && (
          <div className="min-w-0 px-1 pt-2.5">
            <h2 className="truncate text-[13px] font-bold leading-5 sm:text-[14px]">
              {pin.title}
            </h2>
            <p className="mt-0.5 truncate text-[12px] text-subtle">{pin.creator}</p>
          </div>
        )}
      </Link>
      <div className="relative mt-1 flex justify-end" ref={actionsRef}>
        <button
          type="button"
          aria-label={`More actions for ${pin.title}`}
          aria-expanded={isActionsOpen}
          aria-controls={`pin-actions-${pin.id}`}
          className="grid size-8 place-items-center rounded-full text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          onClick={() => setIsActionsOpen((isOpen) => !isOpen)}
        >
          <span aria-hidden="true" className="text-xl leading-none">•••</span>
        </button>
        {isActionsOpen && (
          <div
            className="absolute bottom-full right-0 z-20 mb-1 flex w-44 flex-col gap-1 rounded-2xl border border-border bg-surface p-2 shadow-[0_12px_36px_rgba(0,0,0,.2)]"
            id={`pin-actions-${pin.id}`}
          >
            <SaveToBoardButton
              onClose={() => setIsActionsOpen(false)}
              pin={pin}
              variant="menu"
            />
            <button
              type="button"
              aria-label={saved ? `Remove ${pin.title} from saved pins` : `Save ${pin.title}`}
              aria-pressed={saved}
              aria-busy={isPending}
              className={`flex min-h-10 items-center gap-2 rounded-xl px-2.5 text-left text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                saved
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
                  : "bg-[#df3f33] text-white hover:bg-[#c93228]"
              }`}
              disabled={databaseSaveDisabled}
              onClick={() => {
                setIsActionsOpen(false);
                void onToggleSaved(pin.id);
              }}
            >
              <BookmarkIcon filled={saved} size={17} />
              {isPending ? (saved ? "Removing…" : "Saving…") : saved ? "Saved" : "Save pin"}
            </button>
          </div>
        )}
      </div>
      {boardId && onRemoveFromBoard && (
        <button
          className="mt-2 px-1 text-xs font-semibold text-muted underline-offset-2 hover:text-[#df3f33] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPendingBoardRemoval}
          onClick={() => onRemoveFromBoard(boardId, pin.id)}
          type="button"
        >
          {isPendingBoardRemoval ? "Removing…" : "Remove from board"}
        </button>
      )}
    </article>
  );
}
