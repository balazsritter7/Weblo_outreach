export const AUTH_COOKIE = "weblo_dashboard_session";

export function dashboardPassword(): string | undefined {
  const value = process.env.DASHBOARD_PASSWORD?.trim();
  return value ? value : undefined;
}

export function isPasswordEnabled(): boolean {
  return Boolean(dashboardPassword());
}

export async function sessionToken(password: string): Promise<string> {
  const payload = new TextEncoder().encode(`weblo-outreach:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", payload);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function isValidSession(
  cookieValue: string | undefined,
): Promise<boolean> {
  const password = dashboardPassword();
  if (!password) return true;
  if (!cookieValue) return false;
  const expected = await sessionToken(password);
  if (cookieValue.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= cookieValue.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function passwordMatches(candidate: string): Promise<boolean> {
  const password = dashboardPassword();
  if (!password) return true;
  if (candidate.length !== password.length) {
    await sessionToken(candidate);
    return false;
  }
  let mismatch = 0;
  for (let i = 0; i < password.length; i += 1) {
    mismatch |= candidate.charCodeAt(i) ^ password.charCodeAt(i);
  }
  return mismatch === 0;
}
