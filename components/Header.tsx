import Image from "next/image";
import Link from "next/link";
import { useState, type RefObject } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CategoryFilter } from "@/components/CategoryFilter";
import { BellIcon, PlusIcon } from "@/components/Icons";
import { SearchBar } from "@/components/SearchBar";
import { Sidebar } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { PinView } from "@/types/pin";

type HeaderProps = {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  view: PinView;
  savedCount: number;
  search: string;
  desktopSearchRef: RefObject<HTMLInputElement | null>;
  mobileSearchRef: RefObject<HTMLInputElement | null>;
  isMobileSearchOpen: boolean;
  onSearchChange: (value: string) => void;
  onMobileSearchClose: () => void;
  onViewChange: (view: PinView) => void;
  onHome: () => void;
};

export function Header({
  categories,
  activeCategory,
  onCategoryChange,
  view,
  savedCount,
  search,
  desktopSearchRef,
  mobileSearchRef,
  isMobileSearchOpen,
  onSearchChange,
  onMobileSearchClose,
  onViewChange,
  onHome,
}: HeaderProps) {
  const { user, profile, isLoading, error: authError, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const profileHref = profile
    ? `/profile/${encodeURIComponent(profile.username)}`
    : "/profile/edit";
  const profileName = profile?.display_name?.trim() || profile?.username || "Your profile";
  const profileHandle = profile ? `@${profile.username}` : "Profile unavailable";
  const profileInitial = (profile?.display_name?.trim() || profile?.username || "P")
    .trim()
    .slice(0, 1)
    .toUpperCase();

  async function handleSignOut() {
    setIsSigningOut(true);
    setSignOutError(null);

    try {
      await signOut();
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to log out. Please try again.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-2 px-3 sm:px-6 md:h-[72px] lg:px-8">
        <button
          type="button"
          aria-label="Pinora home"
          aria-current={view === "discover" ? "page" : undefined}
          className="flex shrink-0 items-center gap-2.5"
          onClick={onHome}
        >
          <span className="grid size-9 place-items-center rounded-full bg-[#df3f33] text-white shadow-[0_5px_16px_rgba(223,63,51,.22)]">
            <span className="text-xl font-black leading-none">P</span>
          </span>
          <span className="text-[19px] font-bold tracking-[-0.04em] sm:text-[21px]">Pinora</span>
        </button>

        <Sidebar view={view} savedCount={savedCount} onViewChange={onViewChange} />

        <div className="relative ml-auto hidden max-w-[620px] flex-1 md:block">
          <SearchBar
            id="desktop-search"
            inputRef={desktopSearchRef}
            value={search}
            onChange={onSearchChange}
          />
        </div>

        <Link
          aria-label="Create a new pin"
          className="hidden h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold shadow-sm transition hover:border-border-strong md:flex"
          href="/create"
        >
          <PlusIcon size={18} />
          <span>Create</span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 md:gap-2">
          <Link
            aria-label="Create a new pin"
            className="grid size-10 place-items-center rounded-full text-foreground transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:hidden"
            href="/create"
          >
            <PlusIcon size={22} />
          </Link>
          <button
            type="button"
            aria-label="Notifications"
            className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface-muted"
          >
            <BellIcon />
          </button>
          <ThemeToggle />
        </div>

        {isLoading ? (
          <span className="hidden shrink-0 text-xs text-muted md:block" role="status">
            Checking…
          </span>
        ) : user ? (
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <Link
              aria-label="View your profile"
              className="flex min-w-0 items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
              href={profileHref}
            >
              <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-avatar-surface text-sm font-bold uppercase text-accent-strong ring-2 ring-surface">
                {profile?.avatar_url ? (
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="36px"
                    src={profile.avatar_url}
                    unoptimized
                  />
                ) : (
                  profileInitial
                )}
              </span>
              <span className="hidden max-w-36 min-w-0 flex-col leading-tight lg:flex">
                <span className="truncate text-xs font-semibold text-muted">
                  {profileName}
                </span>
                <span className="truncate text-[10px] text-muted">
                  {profileHandle}
                </span>
              </span>
            </Link>
            <button
              className="min-h-10 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] disabled:opacity-55 sm:px-4 sm:text-sm"
              disabled={isSigningOut}
              onClick={handleSignOut}
              type="button"
            >
              {isSigningOut ? "Logging out…" : "Log out"}
            </button>
          </div>
        ) : (
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <Link
              className="rounded-full px-2 py-2 text-xs font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] sm:px-3 sm:text-sm"
              href="/login"
            >
              Log in
            </Link>
            <Link
              className="rounded-full bg-[#df3f33] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] sm:px-4 sm:text-sm"
              href="/signup"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>

      <div className="border-t border-border/70">
        <CategoryFilter
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      </div>
      {isMobileSearchOpen && (
        <div
          className="flex items-center gap-2 border-t border-border px-3 py-2 md:hidden"
          role="search"
        >
          <SearchBar
            id="mobile-search"
            inputRef={mobileSearchRef}
            mobile
            value={search}
            onChange={onSearchChange}
          />
          <button
            type="button"
            aria-label="Close search"
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-muted"
            onClick={onMobileSearchClose}
          >
            ×
          </button>
        </div>
      )}
      {(authError || signOutError) && (
        <p
          className="absolute right-4 top-full mt-2 max-w-[calc(100vw-2rem)] rounded-xl bg-danger-surface px-3.5 py-2.5 text-sm text-danger shadow-lg"
          role="alert"
        >
          {signOutError ?? authError}
        </p>
      )}
    </header>
  );
}
