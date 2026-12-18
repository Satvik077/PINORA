"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  getAuthRedirectOrigin,
  getSafeRedirectPath,
} from "@/utils/auth/redirect";
import { createClient } from "@/utils/supabase/client";

type AuthFormProps = {
  mode: "login" | "signup";
};

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,32}$/;

function getNextPath() {
  const requestedPath = new URLSearchParams(window.location.search).get("next");
  return getSafeRedirectPath(requestedPath, window.location.origin);
}

function getEmailRedirectTo() {
  return new URL(
    "/auth/confirm",
    getAuthRedirectOrigin(window.location.origin),
  ).toString();
}

function getAuthErrorCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return null;
}

function getAuthErrorMessage(error: unknown, mode: AuthFormProps["mode"]) {
  const errorCode = getAuthErrorCode(error);
  const errorStatus =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
      ? error.status
      : null;

  if (mode === "login" && errorCode === "email_not_confirmed") {
    return "Please confirm your email before logging in. You can resend the confirmation link below.";
  }

  if (
    errorStatus === 429 ||
    errorCode === "over_request_rate_limit" ||
    errorCode === "over_email_send_rate_limit"
  ) {
    return "Too many attempts. Please wait a little while before trying again.";
  }

  if (errorCode === "email_exists" || errorCode === "user_already_exists") {
    return "An account with this email already exists. Try logging in instead.";
  }

  if (errorCode === "weak_password") {
    return "Choose a stronger password and try again.";
  }

  if (errorCode === "email_address_invalid") {
    return "Enter a valid email address and try again.";
  }

  if (errorCode === "signup_disabled" || errorCode === "email_provider_disabled") {
    return "Email sign-up is currently unavailable. Please try again later.";
  }

  if (
    mode === "login" &&
    (errorCode === "invalid_credentials" ||
      (error instanceof Error &&
        error.message === "Invalid login credentials"))
  ) {
    return "Email or password is incorrect.";
  }

  if (
    error instanceof Error &&
    (error.name === "AuthRetryableFetchError" ||
      /network|fetch failed/i.test(error.message))
  ) {
    return "Unable to reach the authentication service. Check your connection and try again.";
  }

  return mode === "signup"
    ? "We couldn't create your account. Check your details and try again."
    : "Unable to log in. Check your details and try again.";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, error: authError } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [canResendConfirmation, setCanResendConfirmation] = useState(false);
  const [isResendingConfirmation, setIsResendingConfirmation] = useState(false);
  const isSignup = mode === "signup";
  const callbackError = !isSignup && searchParams.get("error") === "confirmation"
    ? searchParams.get("reason") === "expired"
      ? "This confirmation link has expired or was already used. Request a new confirmation email if your address is still unconfirmed."
      : "This confirmation link is invalid or was already used. Request a new confirmation email if your address is still unconfirmed."
    : null;

  useEffect(() => {
    if (!isLoading && user && !(isSignup && (isSubmitting || accountCreated))) {
      router.replace(getNextPath());
    }
  }, [accountCreated, isLoading, isSignup, isSubmitting, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || isResendingConfirmation) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setCanResendConfirmation(false);
    const normalizedDisplayName = displayName.trim();
    const normalizedUsername = username.trim();
    if (isSignup && !normalizedDisplayName) {
      setErrorMessage("Enter your display name.");
      return;
    }

    if (isSignup && normalizedDisplayName.length > 80) {
      setErrorMessage("Display names must be 80 characters or fewer.");
      return;
    }

    if (isSignup && !USERNAME_PATTERN.test(normalizedUsername)) {
      setErrorMessage(
        "Username must be 3–32 characters and contain only letters, numbers, or underscores.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim();

      if (isSignup) {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: getEmailRedirectTo(),
            data: {
              display_name: normalizedDisplayName,
              username: normalizedUsername,
            },
          },
        });

        if (signupError) {
          throw signupError;
        }

        if (data.session) {
          setAccountCreated(true);
        } else {
          setSuccessMessage(
            "Supabase did not return a sign-in session, so you are not logged in. Email confirmation may be required; check your inbox for a link, or try logging in if you already have an account.",
          );
        }
      } else {
        const { data, error: loginError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (loginError) {
          throw loginError;
        }

        if (!data.session) {
          throw new Error(
            "Login could not be completed because no session was created. Please try again.",
          );
        }

        router.replace(getNextPath());
        router.refresh();
      }
    } catch (caughtError) {
      setCanResendConfirmation(
        !isSignup && getAuthErrorCode(caughtError) === "email_not_confirmed",
      );
      setErrorMessage(getAuthErrorMessage(caughtError, mode));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendConfirmation() {
    if (isSubmitting || isResendingConfirmation || !email.trim()) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsResendingConfirmation(true);

    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: getEmailRedirectTo(),
        },
      });

      if (resendError) {
        throw resendError;
      }

      setSuccessMessage(
        "If this account still needs email confirmation, a new link has been sent.",
      );
      setCanResendConfirmation(false);
    } catch (caughtError) {
      setErrorMessage(getAuthErrorMessage(caughtError, mode));
    } finally {
      setIsResendingConfirmation(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-12">
      <section className="w-full max-w-md rounded-[24px] border border-border bg-surface p-6 shadow-[0_8px_32px_rgba(37,31,23,.05)] sm:p-8">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-[#df3f33]"
          href="/"
        >
          <span aria-hidden="true">←</span>
          Pinora
        </Link>

        <h1 className="mt-7 text-2xl font-bold tracking-[-0.04em]">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          {isSignup
            ? "Choose your public name and username, then sign up with your email and a password."
            : "Log in to continue to Pinora."}
        </p>

        {isLoading ? (
          <p className="mt-6 text-sm text-muted" role="status">
            Checking your session…
          </p>
        ) : isSignup && accountCreated ? (
          <div className="mt-6 space-y-4">
            <p
              className="rounded-xl bg-success-surface px-3.5 py-3 text-sm text-success"
              role="status"
            >
              Account created successfully. You’re signed in and ready to use
              Pinora.
            </p>
            <button
              className="min-h-12 w-full rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
              onClick={() => {
                router.replace(getNextPath());
                router.refresh();
              }}
              type="button"
            >
              Continue to Pinora
            </button>
          </div>
        ) : user ? (
          <p className="mt-6 text-sm text-muted" role="status">
            You’re already signed in. Returning to Pinora…
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <div>
                  <label
                    className="mb-1.5 block text-sm font-semibold text-muted"
                    htmlFor="auth-display-name"
                  >
                    Display name
                  </label>
                  <input
                    autoComplete="name"
                    className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
                    id="auth-display-name"
                    maxLength={80}
                    onChange={(event) => setDisplayName(event.target.value)}
                    required
                    value={displayName}
                  />
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-sm font-semibold text-muted"
                    htmlFor="auth-username"
                  >
                    Username
                  </label>
                  <div className="flex h-12 items-center rounded-xl border border-border bg-surface px-3.5 focus-within:border-[#df3f33] focus-within:ring-2 focus-within:ring-[#df3f33]/15">
                    <span className="mr-1 text-sm text-subtle">@</span>
                    <input
                      autoComplete="username"
                      className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
                      id="auth-username"
                      maxLength={32}
                      minLength={3}
                      onChange={(event) => setUsername(event.target.value)}
                      pattern="[A-Za-z0-9_]{3,32}"
                      required
                      value={username}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-subtle">
                    3–32 characters: letters, numbers, and underscores.
                  </p>
                </div>
              </>
            )}

            <div>
              <label
                className="mb-1.5 block text-sm font-semibold text-muted"
                htmlFor="auth-email"
              >
                Email
              </label>
              <input
                autoComplete="email"
                className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
                id="auth-email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-sm font-semibold text-muted"
                htmlFor="auth-password"
              >
                Password
              </label>
              <input
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
                id="auth-password"
                minLength={6}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
              {isSignup && (
                <p className="mt-1.5 text-xs text-subtle">
                  Use at least 6 characters.
                </p>
              )}
              {!isSignup && (
                <Link
                  className="mt-2 inline-flex text-sm font-semibold text-danger underline-offset-2 hover:underline"
                  href="/forgot-password"
                >
                  Forgot your password?
                </Link>
              )}
            </div>

            {(errorMessage ||
              (!successMessage && (callbackError || authError))) && (
              <p
                className="rounded-xl bg-danger-surface px-3.5 py-3 text-sm text-danger"
                role="alert"
              >
                {errorMessage ?? callbackError ?? authError}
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
              disabled={isSubmitting || isResendingConfirmation}
              type="submit"
            >
              {isSubmitting
                ? isSignup
                  ? "Creating account…"
                  : "Logging in…"
                : isSignup
                  ? "Sign up"
                  : "Log in"}
            </button>
            {canResendConfirmation && (
              <button
                className="w-full py-2 text-sm font-semibold text-danger underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-55"
                disabled={
                  isSubmitting || isResendingConfirmation || !email.trim()
                }
                onClick={handleResendConfirmation}
                type="button"
              >
                {isResendingConfirmation
                  ? "Sending confirmation link…"
                  : "Resend confirmation email"}
              </button>
            )}
          </form>
        )}

        {!isLoading && !user && (
          <p className="mt-6 text-center text-sm text-muted">
            {isSignup ? "Already have an account?" : "New to Pinora?"}{" "}
            <Link
              className="font-semibold text-danger underline-offset-2 hover:underline"
              href={isSignup ? "/login" : "/signup"}
            >
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
