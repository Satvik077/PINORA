import { BookmarkIcon, SearchIcon } from "@/components/Icons";
import type { PinView } from "@/types/pin";

type EmptyStateProps = {
  view: PinView;
};

export function EmptyState({ view }: EmptyStateProps) {
  return (
    <div className="grid min-h-[420px] place-items-center rounded-[24px] border border-dashed border-border bg-surface/50 px-6 text-center">
      <div>
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-surface-muted text-muted">
          {view === "saved" ? <BookmarkIcon size={24} /> : <SearchIcon size={24} />}
        </div>
        <h2 className="text-lg font-bold">{view === "saved" ? "No saved ideas yet" : "No ideas found"}</h2>
        <p className="mt-1 max-w-sm text-sm text-muted">
          {view === "saved"
            ? "Save the ideas you love and they will appear here."
            : "Try a different search or category."}
        </p>
      </div>
    </div>
  );
}
