"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCetClock } from "@/lib/time";
import type { DashboardApiResponse } from "@/lib/types";
import { AccountCards } from "./AccountCards";
import { CallListSection } from "./CallListSection";
import { DailyChart } from "./DailyChart";
import { KpiGrid } from "./KpiGrid";
import { LeadsTable } from "./LeadsTable";
import { NicheBreakdown } from "./NicheBreakdown";
import { ThemeToggle } from "./ThemeToggle";

export function DashboardApp({
  initialData,
}: {
  initialData: DashboardApiResponse;
}) {
  const router = useRouter();
  const [data, setData] = useState<DashboardApiResponse>(initialData);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard?refresh=1", {
        cache: "no-store",
      });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        throw new Error("A dashboard adatokat nem sikerült betölteni.");
      }
      const payload = (await response.json()) as DashboardApiResponse;
      setData(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ismeretlen hiba történt a betöltéskor.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  const live = data.dataSource === "live";
  const callList = data.callList ?? [];
  const kpis = {
    ...data.kpis,
    callListCount: data.kpis.callListCount ?? callList.length,
  };

  function scrollToCallList() {
    document
      .getElementById("hivando-leadek")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-[var(--card-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
            Weblo Agency
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Weblo Outreach Dashboard
          </h1>
          <p className="mt-1 text-sm muted">
            Napi megkeresési összesítő · 100 e-mail / nap · 4 feladó fiók
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
              live
                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/12 text-amber-800 dark:text-amber-300"
            }`}
          >
            {live ? "Élő kapcsolat" : "Pillanatkép mód"}
          </span>
          <span className="tabular text-xs muted">
            Frissítve: {formatCetClock(data.fetchedAt)} CET
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 text-sm disabled:opacity-60"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Frissítés
          </button>
          <ThemeToggle />
        </div>
      </header>

      {data.liveError ? (
        <p className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm">
          Az élő n8n kapcsolat most nem elérhető, ezért a pillanatkép látszik.{" "}
          {data.liveError}
        </p>
      ) : null}

      {data.dataSource === "snapshot" && !data.liveError ? (
        <p className="mb-4 rounded-xl border border-[var(--card-border)] px-4 py-3 text-sm muted">
          Pillanatkép a 2026. december 21–24. közötti induló küldésekről. Az élő
          adatokhoz állítsd be a Vercelen az `N8N_DASHBOARD_WEBHOOK_URL` változót.
        </p>
      ) : null}

      {error ? (
        <p className="mb-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-4 pb-10">
        <KpiGrid kpis={kpis} onCallListClick={scrollToCallList} />
        <CallListSection leads={callList} />
        <DailyChart dailySends={data.dailySends} />
        <AccountCards accounts={data.accounts} />
        <NicheBreakdown niches={data.niches} />
        <LeadsTable leads={data.leads} />
      </div>
    </div>
  );
}
