"use client";

import { Phone } from "lucide-react";
import type { DashboardKpis } from "@/lib/types";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("hu-HU").format(value);
}

function KpiCard({
  label,
  value,
  hint,
  progress,
}: {
  label: string;
  value: string;
  hint?: string;
  progress?: number;
}) {
  return (
    <article className="card p-4 sm:p-5">
      <p className="text-xs font-medium uppercase tracking-[0.14em] muted">
        {label}
      </p>
      <p className="tabular mt-3 text-3xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-2 text-sm muted">{hint}</p> : null}
      {typeof progress === "number" ? (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/8">
          <div
            className="h-full rounded-full bg-[var(--accent)]"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      ) : null}
    </article>
  );
}

export function KpiGrid({
  kpis,
  onCallListClick,
}: {
  kpis: DashboardKpis;
  onCallListClick?: () => void;
}) {
  const progress = (kpis.sentToday / kpis.dailyGoal) * 100;
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Ma kiküldött e-mailek"
        value={`${formatNumber(kpis.sentToday)} / ${formatNumber(kpis.dailyGoal)}`}
        hint={`${Math.round(progress)}% a napi célból`}
        progress={progress}
      />
      <KpiCard
        label="Elmúlt 7 nap kiküldései"
        value={formatNumber(kpis.sentLast7Days)}
        hint="CET napok szerint"
      />
      <KpiCard
        label="Összes kiküldött e-mail"
        value={formatNumber(kpis.sentTotal)}
        hint="Sikeresen kiküldött első levelek"
      />
      <KpiCard
        label="Beérkezett válaszok"
        value={formatNumber(kpis.replied)}
        hint={`Válaszarány: ${kpis.replyRate.toFixed(1).replace(".", ",")}%`}
      />
      <KpiCard
        label="Küldésre kész ellenőrzött leadek"
        value={formatNumber(kpis.verifiedQueued)}
        hint="Várólista, még nem ment ki"
      />
      <KpiCard
        label="Visszapattant / tiltott"
        value={formatNumber(kpis.bounced + kpis.doNotContact)}
        hint={`${formatNumber(kpis.bounced)} visszapattanás · ${formatNumber(kpis.doNotContact)} tiltás`}
      />
      <button
        type="button"
        onClick={onCallListClick}
        className="card p-4 text-left transition hover:border-[var(--accent)] sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.14em] muted">
            Hívandó leadek
          </p>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Phone size={16} />
          </span>
        </div>
        <p className="tabular mt-3 text-3xl font-semibold tracking-tight">
          {formatNumber(kpis.callListCount)}
        </p>
        <p className="mt-2 text-sm muted">Day 8–14 híváseskaláció</p>
      </button>
    </section>
  );
}
