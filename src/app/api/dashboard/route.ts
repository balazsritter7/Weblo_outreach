import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, isPasswordEnabled, isValidSession } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";

export async function GET(request: NextRequest) {
  if (isPasswordEnabled()) {
    const cookie = request.cookies.get(AUTH_COOKIE)?.value;
    if (!(await isValidSession(cookie))) {
      return NextResponse.json(
        { error: "A dashboard megtekintéséhez bejelentkezés szükséges." },
        { status: 401 },
      );
    }
  }

  const refresh = request.nextUrl.searchParams.get("refresh") === "1";
  const payload = await getDashboardData(refresh);
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": refresh
        ? "no-store"
        : "public, s-maxage=60, stale-while-revalidate=30",
    },
  });
}
