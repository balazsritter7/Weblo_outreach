import { connection } from "next/server";
import { normalizeDashboardPayload } from "./normalize";
import { buildSnapshotPayload } from "./snapshot";
import type { DashboardApiResponse } from "./types";

const FETCH_TIMEOUT_MS = 15_000;

function webhookUrl(): string | undefined {
  const value = process.env.N8N_DASHBOARD_WEBHOOK_URL?.trim();
  return value ? value : undefined;
}

async function fetchLivePayload(refresh: boolean): Promise<unknown> {
  const url = webhookUrl();
  if (!url) {
    throw new Error("N8N_DASHBOARD_WEBHOOK_URL nincs beállítva.");
  }

  const headers: HeadersInit = {
    Accept: "application/json",
  };
  const apiKey = process.env.N8N_DASHBOARD_API_KEY?.trim();
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
      ...(refresh
        ? { cache: "no-store" as const }
        : { next: { revalidate: 60 } }),
    });

    if (!response.ok) {
      throw new Error(`Az n8n webhook ${response.status} státusszal tért vissza.`);
    }

    return (await response.json()) as unknown;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getDashboardData(
  refresh: boolean,
): Promise<DashboardApiResponse> {
  await connection();
  const fetchedAt = new Date().toISOString();

  if (!webhookUrl()) {
    return { ...buildSnapshotPayload(), fetchedAt };
  }

  try {
    const raw = await fetchLivePayload(refresh);
    const payload = normalizeDashboardPayload(raw);
    return { ...payload, dataSource: "live", fetchedAt };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Az élő adatforrás most nem érhető el.";
    return { ...buildSnapshotPayload(message), fetchedAt };
  }
}
