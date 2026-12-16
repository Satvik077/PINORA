import { NextResponse, type NextRequest } from "next/server";
import { getSafeRedirectPath } from "@/utils/auth/redirect";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const code = request.nextUrl.searchParams.get("code");
  const type = request.nextUrl.searchParams.get("type");
  const requestedDestination = getSafeRedirectPath(
    request.nextUrl.searchParams.get("next"),
    request.nextUrl.origin,
  );
  const isRecoveryFlow =
    type === "recovery" || requestedDestination === "/reset-password";

  if (!tokenHash && !code) {
    return isRecoveryFlow
      ? redirectToPasswordReset(request)
      : redirectToLogin(request, "invalid");
  }

  const supabase = await createClient();
  if (tokenHash) {
    if (type !== "email" && type !== "signup" && type !== "recovery") {
      return redirectToLogin(request, "invalid");
    }

    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (error || !data.session) {
      if (isRecoveryFlow) {
        return redirectToPasswordReset(request);
      }

      const reason =
        error?.code === "otp_expired" ||
        error?.message.toLowerCase().includes("expired")
          ? "expired"
          : "invalid";
      return redirectToLogin(request, reason);
    }
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.session) {
      if (isRecoveryFlow) {
        return redirectToPasswordReset(request);
      }

      return redirectToLogin(request, "invalid");
    }
  }

  const destination = isRecoveryFlow
    ? "/reset-password"
    : requestedDestination;
  return NextResponse.redirect(new URL(destination, request.url));
}

function redirectToPasswordReset(request: NextRequest) {
  return NextResponse.redirect(new URL("/reset-password", request.url));
}

function redirectToLogin(request: NextRequest, reason: "expired" | "invalid") {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("error", "confirmation");
  loginUrl.searchParams.set("reason", reason);
  return NextResponse.redirect(loginUrl);
}
