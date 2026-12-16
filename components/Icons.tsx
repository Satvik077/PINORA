type IconProps = {
  size?: number;
  className?: string;
};

export function SearchIcon({ size = 20, className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

export function PlusIcon({ size = 20, className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

export function BellIcon({ size = 21, className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M18 9a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9zM10 21h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

export function BookmarkIcon({
  size = 20,
  className = "",
  filled = false,
}: IconProps & { filled?: boolean }) {
  return (
    <svg aria-hidden="true" className={className} fill={filled ? "currentColor" : "none"} height={size} viewBox="0 0 24 24" width={size}>
      <path d="M6.5 3.5h11v17l-5.5-3.7-5.5 3.7v-17z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

export function HomeIcon({
  size = 22,
  className = "",
  filled = false,
}: IconProps & { filled?: boolean }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path
        d="M3.5 10.5L12 3l8.5 7.5V21h-6v-6h-5v6h-6v-10.5z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export function BoardIcon({ size = 20, className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <rect height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" width="7" x="3.5" y="3.5" />
      <rect height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" width="7" x="13.5" y="3.5" />
      <rect height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" width="7" x="3.5" y="13.5" />
      <rect height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" width="7" x="13.5" y="13.5" />
    </svg>
  );
}
