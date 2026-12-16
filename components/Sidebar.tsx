import Link from "next/link";
import type { PinView } from "@/types/pin";

type SidebarProps = {
  view: PinView;
  savedCount: number;
  onViewChange: (view: PinView) => void;
};

export function Sidebar({ view, savedCount, onViewChange }: SidebarProps) {
  return (
    <nav aria-label="Primary navigation" className="ml-2 hidden items-center md:flex">
      <button
        type="button"
        aria-current={view === "discover" ? "page" : undefined}
        className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
          view === "discover"
            ? "bg-neutral-900 text-white"
            : "text-muted hover:bg-surface-muted"
        }`}
        onClick={() => onViewChange("discover")}
      >
        <span className="relative z-10">Discover</span>
      </button>
      <button
        type="button"
        aria-current={view === "saved" ? "page" : undefined}
        className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
          view === "saved"
            ? "bg-neutral-900 text-white"
            : "text-muted hover:bg-surface-muted"
        }`}
        onClick={() => onViewChange("saved")}
      >
        <span className="relative z-10">Saved</span>
        {savedCount > 0 && (
          <span
            className={`relative z-10 ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] ${
              view === "saved"
                ? "bg-white/15 text-white"
                : "bg-surface-muted text-muted"
            }`}
          >
            {savedCount}
          </span>
        )}
      </button>
      <Link
        aria-label="Boards"
        className="rounded-full px-4 py-2.5 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
        href="/boards"
      >
        Boards
      </Link>
    </nav>
  );
}
