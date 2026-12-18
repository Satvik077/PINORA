"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PinGrid } from "@/components/PinGrid";
import { useAuth } from "@/components/AuthProvider";
import { usePinoraState } from "@/components/PinoraStateProvider";
import type { Pin } from "@/types/pin";
import type { Database } from "@/types/database.types";
import { createClient } from "@/utils/supabase/client";

type PublicProfile = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "username" | "display_name" | "avatar_url"
>;

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,32}$/;
const OFFICIAL_CREATOR_USER_ID = "8bacf5e2-3f2a-4d2a-a4a1-2de1e9dddf5c";

export function PublicProfileView() {
  const { username } = useParams<{ username: string }>();
  const { user, signOut } = useAuth();
  const {
    savedIds,
    toggleSaved,
    pendingSavedPinIds,
    savedPinsLoading,
    savedPinsLoadFailed,
  } = usePinoraState();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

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

  useEffect(() => {
    let active = true;

    async function loadProfileAndPins() {
      setIsLoading(true);
      setProfile(null);
      setPins([]);
      setNotFound(false);
      setErrorMessage(null);

      if (!USERNAME_PATTERN.test(username)) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      try {
        const supabase = createClient();
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url")
          .eq("username", username)
          .maybeSingle();

        if (profileError) {
          throw profileError;
        }

        if (!profileData) {
          if (active) {
            setNotFound(true);
          }
          return;
        }

        const { data: pinRows, error: pinsError } = await supabase
          .from("pins")
          .select("id, image_url, title, description, category")
          .eq("owner_id", profileData.id)
          .eq("visibility", "public")
          .order("created_at", { ascending: false });

        if (pinsError) {
          throw pinsError;
        }

        if (active) {
          const creator =
            profileData.display_name?.trim() || profileData.username;
          setProfile(profileData);
          setPins(
            pinRows.map((pin) => ({
              id: pin.id,
              title: pin.title,
              description: pin.description,
              creator,
              category: pin.category,
              image: pin.image_url,
              ratio: 0.8,
              unoptimized: true,
            })),
          );
        }
      } catch (caughtError) {
        console.error("Unable to load public profile.", caughtError);
        if (active) {
          setErrorMessage(
            "This profile could not be loaded. Please try again later.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProfileAndPins();

    return () => {
      active = false;
    };
  }, [username]);

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <p className="text-sm text-muted" role="status">
          Loading profile…
        </p>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <p className="max-w-md text-center text-sm text-danger" role="alert">
          {errorMessage}
        </p>
      </main>
    );
  }

  if (notFound || !profile) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5 py-12 text-center">
        <div className="max-w-md">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
            Profile not found
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">
            This profile isn’t here
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            The username may have changed, or the profile may no longer be
            available.
          </p>
          <Link
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#df3f33] px-5 text-sm font-bold text-white transition hover:bg-[#c93228]"
            href="/"
          >
            Discover pins
          </Link>
        </div>
      </main>
    );
  }

  const displayName = profile.display_name?.trim() || profile.username;
  const isOfficialCreator = profile.id === OFFICIAL_CREATOR_USER_ID;
  const isOwner = user?.id === profile.id;

  return (
    <main className="min-h-screen bg-background px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-[1400px]">
        <Link
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface-muted"
          href="/"
        >
          <span aria-hidden="true" className="text-lg leading-none">←</span>
          Back to discovery
        </Link>

        <section className="mt-5 flex flex-col items-center gap-5 rounded-[28px] border border-border bg-surface px-5 py-8 text-center shadow-[0_8px_32px_rgba(37,31,23,.05)] sm:mt-7 sm:flex-row sm:items-center sm:px-9 sm:py-9 sm:text-left">
          <div className="relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-avatar-surface text-3xl font-bold uppercase text-accent-strong ring-4 ring-surface-soft sm:size-32">
            {profile.avatar_url ? (
              <Image
                alt={`${displayName}'s avatar`}
                className="object-cover"
                fill
                sizes="128px"
                src={profile.avatar_url}
                unoptimized
              />
            ) : (
              displayName.slice(0, 1)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
              {isOfficialCreator ? "PINORA CREATOR" : displayName}
            </p>
            <h1 className="mt-2 break-words text-3xl font-bold tracking-[-0.045em] sm:text-4xl">
              {displayName}
            </h1>
            <p className="mt-1 text-sm text-muted">@{profile.username}</p>
            <p className="mt-3 text-sm font-semibold text-muted">
              {pins.length} {pins.length === 1 ? "published pin" : "published pins"}
            </p>
          </div>
          {isOwner && (
            <div className="flex flex-wrap justify-center gap-2 sm:justify-end">
              <Link
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-semibold text-muted transition hover:bg-surface-muted"
                href="/boards"
              >
                Boards
              </Link>
              <Link
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-semibold text-muted transition hover:bg-surface-muted"
                href="/?view=saved"
              >
                Saved pins
              </Link>
              <Link
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-semibold text-muted transition hover:bg-surface-muted"
                href="/profile/edit"
              >
                Edit profile
              </Link>
            </div>
          )}
          {user && (
            <button
              type="button"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] disabled:cursor-not-allowed disabled:opacity-55"
              disabled={isSigningOut}
              onClick={handleSignOut}
            >
              {isSigningOut ? "Logging out…" : "Log out"}
            </button>
          )}
        </section>
        {signOutError && (
          <p className="mt-3 rounded-xl bg-danger-surface px-3.5 py-3 text-sm text-danger" role="alert">
            {signOutError}
          </p>
        )}

        <section aria-label={`${displayName}'s published pins`} className="mt-8">
          {pins.length > 0 ? (
            <PinGrid
              pins={pins}
              savedIds={savedIds}
              onToggleSaved={toggleSaved}
              pendingSavedPinIds={pendingSavedPinIds}
              savedPinsLoading={savedPinsLoading}
              savedPinsLoadFailed={savedPinsLoadFailed}
            />
          ) : (
            <div className="grid min-h-72 place-items-center rounded-[24px] border border-dashed border-border bg-surface/70 px-6 py-10 text-center">
              <div>
                <span
                  aria-hidden="true"
                  className="mx-auto grid size-14 place-items-center rounded-full bg-surface-muted text-2xl"
                >
                  ✦
                </span>
                <h2 className="mt-4 text-xl font-bold">
                  {isOwner ? "Your collection is ready" : "No public pins yet"}
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                  {isOwner
                    ? "Publish a pin and it will appear on your profile."
                    : "This creator hasn’t published any pins yet."}
                </p>
                {isOwner && (
                  <Link
                    className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#df3f33] px-5 text-sm font-bold text-white transition hover:bg-[#c93228]"
                    href="/create"
                  >
                    Create a pin
                  </Link>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
