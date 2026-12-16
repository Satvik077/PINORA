"use client";

import { BookmarkIcon } from "@/components/Icons";
import { usePinoraState } from "@/components/PinoraStateProvider";
import { SaveToBoardButton } from "@/components/SaveToBoardButton";
import type { Pin } from "@/types/pin";

export function PinDetailSaveButton({
  pin,
}: {
  pin: Pin;
}) {
  const {
    savedIds,
    toggleSaved,
    pendingSavedPinIds,
    savedPinsLoading,
    savedPinsLoadFailed,
  } = usePinoraState();
  const saved = savedIds.includes(pin.id);
  const isDatabasePin = typeof pin.id === "string";
  const isPending =
    typeof pin.id === "string" && pendingSavedPinIds.includes(pin.id);
  const disabled =
    isDatabasePin && (isPending || savedPinsLoading || savedPinsLoadFailed);

  return (
    <>
      <button
        type="button"
        aria-pressed={saved}
        aria-busy={isPending}
        disabled={disabled}
        className={`flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] sm:w-auto ${
          saved
            ? "bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            : "bg-[#df3f33] text-white hover:bg-[#c93228]"
        }`}
        onClick={() => void toggleSaved(pin.id)}
      >
        <BookmarkIcon filled={saved} size={18} />
        {isPending ? (saved ? "Removing…" : "Saving…") : saved ? "Saved" : "Save pin"}
      </button>
      <SaveToBoardButton pin={pin} />
    </>
  );
}
