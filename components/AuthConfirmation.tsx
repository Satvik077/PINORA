"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getSafeRedirectPath } from "@/utils/auth/redirect";
import { createClient } from "@/utils/supabase/client";

type ConfirmationFlow = "signup" | "recovery";

type ConfirmationState =
  | { status: "processing" }
  | { status: "signup-complete"; destination: string }
  | { status: "error"; flow: ConfirmationFlow | null; expired: boolean };

const AUTH_QUERY_PARAMS = [
  "access_token",
  "refresh_token",
  "provider_token",
  "provider_refresh_token",
  "token_hash",
  "code",
  "type",
  "error",
  "error_code",
  "error_description",
  "error_uri",
  "expires_in",
  "expires_at",
  "token_type",
];

function isExpiredAuthError(error: {
  code?: string;
  message: string;
} | null) {
  return Boolean(
    error &&
      (error.code === "otp_expired" ||
        error.code === "session_expired" ||
        error.code === "bad_jwt" ||
        /expired|already used/i.test(error.message)),
  );
}

function getErrorMessage(
  flow: ConfirmationFlow | null,
  expired: boolean,
) {
  if (flow === "recovery") {
    return expired
      ? "This password reset link has expired or was already used. Request a new one."
      : "This password reset link is invalid or incomplete. Request a new one.";
  }

  if (flow === "signup") {
    return expired
      ? "This confirmation link has expired or was already used. Request a new confirmation email."
      : "This confirmation link is invalid or incomplete. Request a new confirmation email.";
  }

  return "This authentication link is missing required information or is invalid. Request a new link and try again.";
}

export function AuthConfirmation() {
  const router = useRouter();
  const processedRef = useRef(false);
  const [confirmationState, setConfirmationState] =
    useState<ConfirmationState>({ status: "processing" });

  useEffect(() => {
    if (processedRef.current) {
      return;
    }

    processedRef.current = true;

    async function processCallback() {
      const callbackUrl = new URL(window.location.href);
      const fragment = new URLSearchParams(callbackUrl.hash.slice(1));
      const requestedPath = getSafeRedirectPath(
        callbackUrl.searchParams.get("next"),
        callbackUrl.origin,
      );
      const type = fragment.get("type") ?? callbackUrl.searchParams.get("type");
      const flow: ConfirmationFlow =
        type === "recovery" || requestedPath === "/reset-password"
          ? "recovery"
          : "signup";
      const accessToken = fragment.get("access_token");
      const refreshToken = fragment.get("refresh_token");
      const tokenHash = callbackUrl.searchParams.get("token_hash");
      const code = callbackUrl.searchParams.get("code");
      const errorCode =
        fragment.get("error_code") ??
        callbackUrl.searchParams.get("error_code") ??
        callbackUrl.searchParams.get("reason");
      const errorDescription =
        fragment.get("error_description") ??
        callbackUrl.searchParams.get("error_description") ??
        callbackUrl.searchParams.get("error");

      const hasAuthResponse =
        accessToken !== null ||
        refreshToken !== null ||
        tokenHash !== null ||
        code !== null ||
        errorCode !== null ||
        errorDescription !== null;

      if (
        callbackUrl.hash ||
        AUTH_QUERY_PARAMS.some((name) =>
          callbackUrl.searchParams.has(name),
        )
      ) {
        AUTH_QUERY_PARAMS.forEach((name) => callbackUrl.searchParams.delete(name));
        callbackUrl.hash = "";
        window.history.replaceState(
          window.history.state,
          "",
          `${callbackUrl.pathname}${callbackUrl.search}`,
        );
      }

      if (errorCode || errorDescription) {
        setConfirmationState({
          status: "error",
          flow,
          expired:
            errorCode === "expired" ||
            errorCode === "otp_expired" ||
            errorCode === "session_expired" ||
            /expired|already used/i.test(errorDescription ?? ""),
        });
        return;
      }

      if (!hasAuthResponse) {
        setConfirmationState({ status: "error", flow, expired: false });
        return;
      }

      try {
        const supabase = createClient();
        let response;
        let completedFlow = flow;

        if (accessToken !== null || refreshToken !== null) {
          const fragmentType = fragment.get("type");
          if (
            !accessToken ||
            !refreshToken ||
            (fragmentType !== null &&
              fragmentType !== "signup" &&
              fragmentType !== "recovery" &&
              fragmentType !== "email")
          ) {
            setConfirmationState({
              status: "error",
              flow,
              expired: false,
            });
            return;
          }

          if (fragmentType === "recovery") {
            completedFlow = "recovery";
          } else if (fragmentType) {
            completedFlow = "signup";
          }
          response = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        } else if (tokenHash !== null) {
          const tokenType = type;
          if (
            !tokenHash ||
            (tokenType !== "email" &&
              tokenType !== "signup" &&
              tokenType !== "recovery")
          ) {
            setConfirmationState({
              status: "error",
              flow,
              expired: false,
            });
            return;
          }

          completedFlow =
            tokenType === "recovery" ? "recovery" : flow;
          response = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: tokenType,
          });
        } else if (code !== null) {
          if (!code) {
            setConfirmationState({
              status: "error",
              flow,
              expired: false,
            });
            return;
          }

          response = await supabase.auth.exchangeCodeForSession(code);
        } else {
          setConfirmationState({ status: "error", flow, expired: false });
          return;
        }

        if (response.error || !response.data.session) {
          setConfirmationState({
            status: "error",
            flow: completedFlow,
            expired: isExpiredAuthError(response.error),
          });
          return;
        }

        if (completedFlow === "recovery") {
          router.replace("/reset-password");
          return;
        }

        setConfirmationState({
          status: "signup-complete",
          destination: requestedPath,
        });
      } catch {
        setConfirmationState({
          status: "error",
          flow,
          expired: false,
        });
      }
    }

    void processCallback();
  }, [router]);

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

        {confirmationState.status === "processing" ? (
          <>
            <h1 className="mt-7 text-2xl font-bold tracking-[-0.04em]">
              Confirming your email
            </h1>
            <p className="mt-2 text-sm text-muted" role="status">
              Please wait while we securely verify your link…
            </p>
          </>
        ) : confirmationState.status === "signup-complete" ? (
          <>
            <h1 className="mt-7 text-2xl font-bold tracking-[-0.04em]">
              Email confirmed
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted" role="status">
              Your email is confirmed and your account is ready.
            </p>
            <Link
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228]"
              href={confirmationState.destination}
            >
              Continue to Pinora
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-7 text-2xl font-bold tracking-[-0.04em]">
              {confirmationState.flow === "recovery"
                ? "Reset link unavailable"
                : "Confirmation unsuccessful"}
            </h1>
            <p
              className="mt-2 text-sm leading-6 text-danger"
              role="alert"
            >
              {getErrorMessage(
                confirmationState.flow,
                confirmationState.expired,
              )}
            </p>
            <Link
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228]"
              href={
                confirmationState.flow === "recovery"
                  ? "/forgot-password"
                  : "/login"
              }
            >
              {confirmationState.flow === "recovery"
                ? "Request another reset link"
                : "Go to login"}
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
