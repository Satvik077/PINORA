"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { getAuthRedirectOrigin } from "@/utils/auth/redirect";
import { createClient } from "@/utils/supabase/client";

function getRecoveryErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    (error.code === "over_request_rate_limit" ||
      error.code === "over_email_send_rate_limit")
  ) {
    return "Too many requests. Please wait a little while before trying again.";
  }

  if (
    error instanceof Error &&
    (error.name === "AuthRetryableFetchError" ||
      /network|fetch failed/i.test(error.message))
  ) {
    return "Unable to reach the authentication service. Check your connection and try again.";
  }

  return "Unable to send a password reset email. Please try again.";
}

export function PasswordRecoveryForm() {
  const [email, setEmail] = useState("");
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
    setIsSubmitting(true);

    try {
      const redirectTo = new URL(
        "/auth/confirm",
        getAuthRedirectOrigin(window.location.origin),
      );
      redirectTo.searchParams.set("next", "/reset-password");

      const { error } = await createClient().auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: redirectTo.toString() },
      );

      if (error) {
        throw error;
      }

      setSuccessMessage(
        "If an account exists and Supabase can deliver to this address, you may receive a password reset link. If it doesn’t arrive, email delivery may be restricted.",
      );
    } catch (caughtError) {
      setErrorMessage(getRecoveryErrorMessage(caughtError));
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
          Back to login
        </Link>

        <h1 className="mt-7 text-2xl font-bold tracking-[-0.04em]">
          Reset your password
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Enter your account email. Supabase may accept the request without
          delivering an email; without custom SMTP, delivery can be limited to
          project-authorized addresses.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-muted"
              htmlFor="recovery-email"
            >
              Email
            </label>
            <input
              autoComplete="email"
              className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
              id="recovery-email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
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
          {successMessage && (
            <p
              className="rounded-xl bg-success-surface px-3.5 py-3 text-sm text-success"
              role="status"
            >
              {successMessage}
            </p>
          )}

          <button
            className="min-h-12 w-full rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] disabled:cursor-not-allowed disabled:opacity-55"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Sending reset link…" : "Send reset link"}
          </button>
        </form>
      </section>
    </main>
  );
}
