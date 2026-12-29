import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE,
  isPasswordEnabled,
  passwordMatches,
  sessionToken,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!isPasswordEnabled()) {
    return NextResponse.json({ ok: true, gated: false });
  }

  let password = "";
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json()) as { password?: string };
    password = body.password ?? "";
  } else {
    const form = await request.formData();
    password = String(form.get("password") ?? "");
  }

  if (!(await passwordMatches(password))) {
    return NextResponse.json(
      { error: "Hibás jelszó. Próbáld újra." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true, gated: true });
  response.cookies.set({
    name: AUTH_COOKIE,
    value: await sessionToken(password),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
