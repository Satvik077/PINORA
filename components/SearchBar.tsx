import type { RefObject } from "react";
import { SearchIcon } from "@/components/Icons";

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  id: string;
  mobile?: boolean;
};

export function SearchBar({
  value,
  onChange,
  inputRef,
  id,
  mobile = false,
}: SearchBarProps) {
  return (
    <div className="relative w-full">
      <SearchIcon
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted ${
          mobile ? "left-4" : "left-4"
        }`}
      />
      <input
        ref={inputRef}
        id={id}
        aria-label={mobile ? "Search inspiration on mobile" : "Search inspiration"}
        className={
          mobile
            ? "h-11 w-full rounded-full border border-transparent bg-surface-muted pl-11 pr-4 text-sm outline-none placeholder:text-subtle"
            : "h-12 w-full rounded-full border border-transparent bg-surface-muted pl-12 pr-4 text-sm outline-none transition placeholder:text-subtle focus:border-border focus:bg-surface focus:ring-4 focus:ring-foreground/5"
        }
        onChange={(event) => onChange(event.target.value)}
        placeholder={mobile ? "Search ideas" : "Search ideas, styles, creators"}
        type="search"
        value={value}
      />
    </div>
  );
}
