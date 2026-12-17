"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { BookmarkIcon, HomeIcon, SearchIcon } from "@/components/Icons";

const dockButtonClassName =
  "grid h-13 w-13 place-items-center rounded-[18px] border border-white/25 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.3)] backdrop-blur-xl transition-all active:scale-95 dark:border-white/15";
const idleDockSurfaceClassName =
  "bg-neutral-900/60 text-white dark:bg-white/12 dark:text-white";
const activeDockSurfaceClassName =
  "bg-white text-neutral-950 dark:bg-neutral-200 dark:text-neutral-950";

export function MobileNavigation() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, profile, error: authError } = useAuth();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // Auth-dependent markup must wait until the server-rendered tree has hydrated.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  const isHome = pathname === "/";
  const isSaved = isHome && searchParams.get("view") === "saved";
  const isSearchOpen = isHome && searchParams.get("search") === "open";
  const visibleProfile = isMounted ? profile : null;
  const profileDisplayName =
    visibleProfile?.display_name?.trim() ||
    visibleProfile?.username ||
    "your profile";
  const profileHref = isMounted && user
    ? visibleProfile
      ? `/profile/${encodeURIComponent(visibleProfile.username)}`
      : "/profile/edit"
    : "/login";
  const profileInitial = profileDisplayName.slice(0, 1).toUpperCase();
  const homeButtonClassName = `${dockButtonClassName} ${
    isHome && !isSaved ? activeDockSurfaceClassName : idleDockSurfaceClassName
  }`;
  const searchButtonClassName = `${dockButtonClassName} ${
    isSearchOpen ? activeDockSurfaceClassName : idleDockSurfaceClassName
  }`;
  const savedLinkClassName = `${dockButtonClassName} ${
    isSaved ? activeDockSurfaceClassName : idleDockSurfaceClassName
  }`;

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 md:hidden"
      >
        {isHome ? (
          <button
            type="button"
            aria-label="Home / Discover"
            aria-current={!isSaved ? "page" : undefined}
            className={homeButtonClassName}
            title="Home / Discover"
            onClick={() => window.dispatchEvent(new Event("pinora:home"))}
          >
            <HomeIcon filled={!isSaved} size={24} />
          </button>
        ) : (
          <Link
            aria-label="Home / Discover"
            className={homeButtonClassName}
            href="/"
            title="Home / Discover"
          >
            <HomeIcon size={24} />
          </Link>
        )}

        {isHome ? (
          <button
            type="button"
            aria-label="Search"
            aria-expanded={isSearchOpen}
            className={searchButtonClassName}
            title="Search"
            onClick={() => window.dispatchEvent(new Event("pinora:search"))}
          >
            <SearchIcon size={24} />
          </button>
        ) : (
          <Link
            aria-label="Search"
            className={searchButtonClassName}
            href="/?search=open"
            title="Search"
          >
            <SearchIcon size={24} />
          </Link>
        )}

        {isHome ? (
          <button
            type="button"
            aria-label="Saved pins"
            aria-current={isSaved ? "page" : undefined}
            className={savedLinkClassName}
            title="Saved pins"
            onClick={() => window.dispatchEvent(new Event("pinora:saved"))}
          >
            <BookmarkIcon filled={isSaved} size={23} />
          </button>
        ) : (
          <Link
            aria-label="Saved pins"
            className={savedLinkClassName}
            href="/?view=saved"
            title="Saved pins"
          >
            <BookmarkIcon size={23} />
          </Link>
        )}

        <Link
          aria-label={
            visibleProfile
              ? `View ${profileDisplayName}'s profile`
              : "View your profile"
          }
          className={`${dockButtonClassName} ${idleDockSurfaceClassName}`}
          href={profileHref}
          title={profileDisplayName}
        >
          <span className="relative grid size-9 place-items-center overflow-hidden rounded-full bg-avatar-surface text-sm font-bold uppercase text-accent-strong">
            {visibleProfile?.avatar_url ? (
              <Image
                alt=""
                className="object-cover"
                fill
                sizes="36px"
                src={visibleProfile.avatar_url}
                unoptimized
              />
            ) : (
              profileInitial
            )}
          </span>
        </Link>
      </nav>
      {isMounted && authError && (
        <p
          className="fixed bottom-24 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-danger-surface px-3.5 py-2.5 text-sm text-danger shadow-lg md:hidden"
          role="alert"
        >
          {authError}
        </p>
      )}
    </>
  );
}
