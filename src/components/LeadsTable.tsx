"use client";

import { useMemo, useState } from "react";
import { LEAD_TYPE_LABELS, PAGE_SIZE, SENDER_ACCOUNTS } from "@/lib/constants";
import { formatCetDateTime } from "@/lib/time";
import type { LeadRow, LeadStatus } from "@/lib/types";
import { StatusPill } from "./StatusPill";

type StatusFilter = "all" | "sent" | "replied" | "queued" | "blocked";
type SortKey = "newest" | "company" | "niche";

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Összes" },
  { id: "sent", label: "Kiküldve" },
  { id: "replied", label: "Válaszolt" },
  { id: "queued", label: "Várólistán" },
  { id: "blocked", label: "Visszapattant / Tiltva" },
];

function matchesStatus(status: LeadStatus, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "blocked") {
    return status === "bounced" || status === "do_not_contact";
  }
  if (filter === "sent") {
    return status === "sent" || status === "replied";
  }
  return status === filter;
}

export function LeadsTable({ leads }: { leads: LeadRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [niche, setNiche] = useState("all");
  const [account, setAccount] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);

  const niches = useMemo(
    () => [...new Set(leads.map((lead) => lead.niche))].sort((a, b) => a.localeCompare(b, "hu")),
    [leads],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = leads.filter((lead) => {
      if (!matchesStatus(lead.status, status)) return false;
      if (niche !== "all" && lead.niche !== niche) return false;
      if (account !== "all" && lead.senderAccount !== account) return false;
      if (!needle) return true;
      return [lead.company, lead.email, lead.niche, lead.icebreaker]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });

    rows.sort((a, b) => {
      if (sort === "company") return a.company.localeCompare(b.company, "hu");
      if (sort === "niche") return a.niche.localeCompare(b.niche, "hu");
      return (b.sentAt ?? "").localeCompare(a.sentAt ?? "");
    });
    return rows;
  }, [account, leads, niche, query, sort, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function updateFilter<T>(setter: (value: T) => void, value: T) {
    setter(value);
    setPage(1);
  }

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold">Leadek és kiküldött e-mailek</h2>
        <p className="mt-1 text-sm muted">
          Keresés cég, e-mail, niche vagy icebreaker alapján
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-4">
        <input
          value={query}
          onChange={(event) => updateFilter(setQuery, event.target.value)}
          placeholder="Keresés..."
          className="h-10 rounded-lg border border-[var(--card-border)] bg-transparent px-3 text-sm outline-none ring-[var(--ring)] focus:ring-2 lg:col-span-2"
        />
        <select
          value={niche}
          onChange={(event) => updateFilter(setNiche, event.target.value)}
          className="h-10 rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 text-sm"
        >
          <option value="all">Minden niche</option>
          {niches.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={account}
          onChange={(event) => updateFilter(setAccount, event.target.value)}
          className="h-10 rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 text-sm"
        >
          <option value="all">Minden feladó</option>
          {SENDER_ACCOUNTS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => updateFilter(setStatus, item.id)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                status === item.id
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border border-[var(--card-border)] muted"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <select
          value={sort}
          onChange={(event) => updateFilter(setSort, event.target.value as SortKey)}
          className="h-10 rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 text-sm"
        >
          <option value="newest">Legújabb elöl</option>
          <option value="company">Cég A–Z</option>
          <option value="niche">Niche</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-[980px] w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.12em] muted">
            <tr>
              <th className="px-2 py-2 font-medium">Cég</th>
              <th className="px-2 py-2 font-medium">E-mail</th>
              <th className="px-2 py-2 font-medium">Niche</th>
              <th className="px-2 py-2 font-medium">Típus</th>
              <th className="px-2 py-2 font-medium">Állapot</th>
              <th className="px-2 py-2 font-medium">Feladó fiók</th>
              <th className="px-2 py-2 font-medium">Időpont (CET)</th>
              <th className="px-2 py-2 font-medium">Icebreaker</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((lead) => {
              const open = expanded === lead.id;
              return (
                <tr key={lead.id} className="border-t border-[var(--card-border)] align-top">
                  <td className="px-2 py-3 font-medium">{lead.company}</td>
                  <td className="px-2 py-3 muted">{lead.email}</td>
                  <td className="px-2 py-3">{lead.niche}</td>
                  <td className="px-2 py-3">
                    {LEAD_TYPE_LABELS[lead.leadType] ?? "—"}
                  </td>
                  <td className="px-2 py-3">
                    <StatusPill status={lead.status} />
                  </td>
                  <td className="px-2 py-3">{lead.senderAccount || "—"}</td>
                  <td className="tabular px-2 py-3 whitespace-nowrap">
                    {formatCetDateTime(lead.sentAt)}
                  </td>
                  <td className="max-w-[260px] px-2 py-3">
                    {lead.icebreaker ? (
                      <button
                        type="button"
                        title={lead.icebreaker}
                        onClick={() => setExpanded(open ? null : lead.id)}
                        className="text-left muted hover:text-[var(--foreground)]"
                      >
                        {open
                          ? lead.icebreaker
                          : `${lead.icebreaker.slice(0, 72)}${
                              lead.icebreaker.length > 72 ? "…" : ""
                            }`}
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-2 py-8 text-center muted">
                  Nincs a szűrésnek megfelelő lead.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="tabular text-sm muted">
          {filtered.length} találat · {currentPage}. / {pageCount} oldal
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="h-9 rounded-lg border border-[var(--card-border)] px-3 text-sm disabled:opacity-40"
          >
            Előző
          </button>
          <button
            type="button"
            disabled={currentPage >= pageCount}
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
            className="h-9 rounded-lg border border-[var(--card-border)] px-3 text-sm disabled:opacity-40"
          >
            Következő
          </button>
        </div>
      </div>
    </section>
  );
}
