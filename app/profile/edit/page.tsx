"use client";

import Link from "next/link";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/components/AuthProvider";

export default function EditProfilePage() {
  const {
    user,
    isLoading,
    profile,
    isProfileLoading,
    profileError,
  } = useAuth();

  return (
    <main className="min-h-screen bg-background px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-2xl">
        <Link
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface-muted"
          href="/"
        >
          <span aria-hidden="true" className="text-lg leading-none">←</span>
          Back to discovery
        </Link>

        <section className="mt-5 rounded-[24px] border border-border bg-surface p-5 shadow-[0_8px_32px_rgba(37,31,23,.05)] sm:mt-7 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
                Your account
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em]">
                Edit profile
              </h1>
            </div>
            <ThemeToggle />
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">
            Update the public details shown on your Pinora profile.
          </p>

          {isLoading || (user && isProfileLoading && !profile) ? (
            <p className="mt-6 text-sm text-muted" role="status">
              Loading your profile…
            </p>
          ) : !user ? (
            <div className="mt-6 rounded-xl bg-surface-soft p-4">
              <p className="text-sm text-muted">
                Sign in to edit your profile.
              </p>
              <Link
                className="mt-3 inline-flex min-h-10 items-center rounded-full bg-[#df3f33] px-4 text-sm font-bold text-white transition hover:bg-[#c93228]"
                href="/login?next=%2Fprofile%2Fedit"
              >
                Sign in
              </Link>
            </div>
          ) : profileError ? (
            <p className="mt-6 rounded-xl bg-danger-surface px-3.5 py-3 text-sm text-danger" role="alert">
              {profileError}
            </p>
          ) : !profile ? (
            <p className="mt-6 rounded-xl bg-danger-surface px-3.5 py-3 text-sm text-danger" role="alert">
              Your profile could not be loaded. Please try again later.
            </p>
          ) : (
            <div className="mt-7">
              <ProfileEditor profile={profile} />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
