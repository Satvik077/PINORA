import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const confirmationUrl = request.nextUrl.clone();
  confirmationUrl.pathname = "/auth/confirm";
  return NextResponse.redirect(confirmationUrl);
}
