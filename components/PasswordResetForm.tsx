"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { createClient } from "@/utils/supabase/client";

function getPasswordErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    if (error.code === "weak_password") {
      return "Choose a stronger password and try again.";
    }

    if (
      error.code === "session_not_found" ||
      error.code === "session_expired" ||
      error.code === "bad_jwt"
    ) {
      return "This reset link has expired or was already used. Request a new one.";
    }
  }

  if (
    error instanceof Error &&
    (error.name === "AuthRetryableFetchError" ||
      /network|fetch failed/i.test(error.message))
  ) {
    return "Unable to reach the authentication service. Check your connection and try again.";
  }

  return "Unable to update your password. Please try again.";
}

export function PasswordResetForm() {
  const { user, isLoading } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) {
        throw error;
      }

      setPassword("");
      setConfirmPassword("");
      setSuccessMessage("Your password has been updated.");
    } catch (caughtError) {
      setErrorMessage(getPasswordErrorMessage(caughtError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-[24px] border border-border bg-surface p-6 shadow-[0_8px_32px_rgba(37,31,23,.05)] sm:p-8">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-[#df3f33]"
          href="/login"
        >
          <span aria-hidden="true">←</span>
          Pinora
        </Link>

        <h1 className="mt-7 text-2xl font-bold tracking-[-0.04em]">
          Choose a new password
        </h1>

        {isLoading ? (
          <p className="mt-6 text-sm text-muted" role="status">
            Checking your reset session…
          </p>
        ) : !user ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-6 text-muted" role="alert">
              This reset link is invalid, expired, or already used. Request a
              new link to continue.
            </p>
            <Link
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228]"
              href="/forgot-password"
            >
              Request another reset link
            </Link>
          </div>
        ) : successMessage ? (
          <div className="mt-4 space-y-4">
            <p
              className="rounded-xl bg-success-surface px-3.5 py-3 text-sm text-success"
              role="status"
            >
              {successMessage}
            </p>
            <Link
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228]"
              href="/"
            >
              Continue to Pinora
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-muted">
              Set a new password for {user.email ?? "your account"}.
            </p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label
                  className="mb-1.5 block text-sm font-semibold text-muted"
                  htmlFor="new-password"
                >
                  New password
                </label>
                <input
                  autoComplete="new-password"
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
                  id="new-password"
                  minLength={6}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-semibold text-muted"
                  htmlFor="confirm-password"
                >
                  Confirm new password
                </label>
                <input
                  autoComplete="new-password"
                  className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
                  id="confirm-password"
                  minLength={6}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  type="password"
                  value={confirmPassword}
                />
              </div>

              {errorMessage && (
                <p
                  className="rounded-xl bg-danger-surface px-3.5 py-3 text-sm text-danger"
                  role="alert"
                >
                  {errorMessage}
                </p>
              )}

              <button
                className="min-h-12 w-full rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] disabled:cursor-not-allowed disabled:opacity-55"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Updating password…" : "Update password"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
