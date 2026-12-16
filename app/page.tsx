"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { PinGrid } from "@/components/PinGrid";
import { usePinoraState } from "@/components/PinoraStateProvider";
import { PIN_CATEGORIES } from "@/lib/categories";
import type { PinView } from "@/types/pin";

const categories = ["All", ...PIN_CATEGORIES];

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-background" aria-busy="true">
          <p className="p-6 text-sm text-muted" role="status">
            Loading Pinora…
          </p>
        </main>
      }
    >
      <HomeFeed />
    </Suspense>
  );
}

function HomeFeed() {
  const searchParams = useSearchParams();
  const initialView = searchParams.get("view") === "saved" ? "saved" : "discover";
  const initialSearchOpen = searchParams.get("search") === "open";
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(initialSearchOpen);
  const {
    savedIds: saved,
    toggleSaved,
    allPins,
    publicPinsLoading,
    publicPinsError,
    pendingSavedPinIds,
    savedPinsLoading,
    savedPinsLoadFailed,
    savedPinsError,
    retrySavedPins,
  } = usePinoraState();
  const [view, setView] = useState<PinView>(initialView);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  const replaceSearchParam = useCallback((name: string, value: string | null) => {
    const url = new URL(window.location.href);
    if (value) {
      url.searchParams.set(name, value);
    } else {
      url.searchParams.delete(name);
    }

    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const handleViewChange = useCallback((nextView: PinView) => {
    setView(nextView);
    replaceSearchParam("view", nextView === "saved" ? "saved" : null);
  }, [replaceSearchParam]);

  const handleHome = useCallback(() => {
    handleViewChange("discover");
    setSearch("");
    setActiveCategory("All");
    setIsMobileSearchOpen(false);
    replaceSearchParam("search", null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [handleViewChange, replaceSearchParam]);

  const toggleMobileSearch = useCallback(() => {
    setIsMobileSearchOpen((isOpen) => {
      const nextState = !isOpen;
      replaceSearchParam("search", nextState ? "open" : null);
      return nextState;
    });
  }, [replaceSearchParam]);

  useEffect(() => {
    function handleDockHome() {
      handleHome();
    }

    function handleDockSearch() {
      toggleMobileSearch();
    }

    function handleDockSaved() {
      handleViewChange("saved");
    }

    window.addEventListener("pinora:home", handleDockHome);
    window.addEventListener("pinora:search", handleDockSearch);
    window.addEventListener("pinora:saved", handleDockSaved);
    return () => {
      window.removeEventListener("pinora:home", handleDockHome);
      window.removeEventListener("pinora:search", handleDockSearch);
      window.removeEventListener("pinora:saved", handleDockSaved);
    };
  }, [handleHome, handleViewChange, toggleMobileSearch]);

  useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  const filteredPins = useMemo(() => {
    const source =
      view === "saved"
        ? allPins.filter((pin) => saved.includes(pin.id))
        : allPins;
    const query = search.trim().toLowerCase();

    return source.filter((pin) => {
      const matchesCategory = activeCategory === "All" || pin.category === activeCategory;
      const matchesSearch =
        !query ||
        pin.title.toLowerCase().includes(query) ||
        pin.description.toLowerCase().includes(query) ||
        pin.creator.toLowerCase().includes(query) ||
        pin.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, allPins, saved, search, view]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        view={view}
        savedCount={saved.length}
        search={search}
        desktopSearchRef={desktopSearchRef}
        mobileSearchRef={mobileSearchRef}
        isMobileSearchOpen={isMobileSearchOpen}
        onSearchChange={setSearch}
        onMobileSearchClose={() => {
          setIsMobileSearchOpen(false);
          replaceSearchParam("search", null);
          mobileSearchRef.current?.blur();
        }}
        onViewChange={handleViewChange}
        onHome={handleHome}
      />

      <main className="mx-auto max-w-[1600px] px-2 pb-28 pt-3 sm:px-6 md:pb-12 lg:px-8">
        {publicPinsLoading && (
          <p className="mb-4 text-sm text-muted" role="status">
            Loading public pins…
          </p>
        )}
        {publicPinsError && (
          <p
            className="mb-4 rounded-xl border border-danger-border bg-danger-surface px-4 py-3 text-sm text-danger"
            role="alert"
          >
            {publicPinsError}
          </p>
        )}
        {savedPinsLoading && (
          <p className="mb-4 text-sm text-muted" role="status">
            Loading your saved pins…
          </p>
        )}
        {savedPinsError && (
          <p
            className="mb-4 rounded-xl border border-danger-border bg-danger-surface px-4 py-3 text-sm text-danger"
            role="alert"
          >
            {savedPinsError}
            {savedPinsLoadFailed && (
              <>
                {" "}
                <button
                  className="font-bold underline underline-offset-2"
                  onClick={retrySavedPins}
                  type="button"
                >
                  Retry
                </button>
              </>
            )}
          </p>
        )}

        {filteredPins.length > 0 ? (
          <PinGrid
            compact
            pins={filteredPins}
            savedIds={saved}
            onToggleSaved={toggleSaved}
            pendingSavedPinIds={pendingSavedPinIds}
            savedPinsLoading={savedPinsLoading}
            savedPinsLoadFailed={savedPinsLoadFailed}
          />
        ) : view === "saved" && (savedPinsLoading || savedPinsLoadFailed) ? (
          <p className="rounded-2xl bg-surface px-5 py-8 text-sm text-muted" role="status">
            {savedPinsLoading
              ? "Your saved pins are loading."
              : "Saved pins are unavailable until they can be loaded."}
          </p>
        ) : (
          <EmptyState view={view} />
        )}
      </main>

    </div>
  );
}
