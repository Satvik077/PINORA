const PRODUCTION_APP_ORIGIN = "https://pinora-gold.vercel.app";

export function getAuthRedirectOrigin(currentOrigin: string) {
  const { hostname } = new URL(currentOrigin);

  return hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
    ? currentOrigin
    : PRODUCTION_APP_ORIGIN;
}

export function getSafeRedirectPath(
  requestedPath: string | null,
  origin: string,
) {
  if (
    !requestedPath ||
    !requestedPath.startsWith("/") ||
    requestedPath.startsWith("//") ||
    requestedPath.includes("\\")
  ) {
    return "/";
  }

  try {
    const destination = new URL(requestedPath, origin);
    return destination.origin === origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/";
  } catch {
    return "/";
  }
}
