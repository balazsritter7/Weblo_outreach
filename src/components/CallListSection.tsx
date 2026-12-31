"use client";

import { Check, ExternalLink, Phone } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { CALL_LIST_STORAGE_KEY, CALL_STAGE_LABELS } from "@/lib/constants";
import type { CallListLead, CallStage } from "@/lib/types";

type StageFilter = "all" | CallStage;

const STAGE_FILTERS: { id: StageFilter; label: string }[] = [
  { id: "all", label: "Mind" },
  { id: "Call #1", label: CALL_STAGE_LABELS["Call #1"] },
  { id: "Call #2", label: CALL_STAGE_LABELS["Call #2"] },
  { id: "Call #3", label: CALL_STAGE_LABELS["Call #3"] },
  { id: "Nurture", label: CALL_STAGE_LABELS.Nurture },
];

const STAGE_STYLES: Record<CallStage, string> = {
  "Call #1": "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  "Call #2": "bg-orange-500/12 text-orange-800 dark:text-orange-300",
  "Call #3": "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  Nurture: "bg-zinc-500/12 text-zinc-700 dark:text-zinc-300",
};

function calledKey(lead: CallListLead): string {
  const email = lead.email.trim().toLowerCase();
  if (email && email !== "—") return `email:${email}`;
  return `id:${lead.id}`;
}

const calledListeners = new Set<() => void>();

function emitCalledChange() {
  calledListeners.forEach((listener) => listener());
}

function subscribeCalled(onStoreChange: () => void) {
  calledListeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    calledListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getCalledSnapshot(): string {
  try {
    return window.localStorage.getItem(CALL_LIST_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getCalledServerSnapshot(): string {
  return "[]";
}

function parseCalledKeys(raw: string): Set<string> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

function writeCalledKeys(keys: Set<string>) {
  window.localStorage.setItem(
    CALL_LIST_STORAGE_KEY,
    JSON.stringify([...keys]),
  );
  emitCalledChange();
}

function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith("36")) {
    return `+36 ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone.trim();
}

function telHref(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

function websiteHref(website: string): string {
  const trimmed = website.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function CallListSection({ leads }: { leads: CallListLead[] }) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<StageFilter>("all");
  const [niche, setNiche] = useState("all");
  const [hideCalled, setHideCalled] = useState(true);
  const calledRaw = useSyncExternalStore(
    subscribeCalled,
    getCalledSnapshot,
    getCalledServerSnapshot,
  );
  const called = useMemo(() => parseCalledKeys(calledRaw), [calledRaw]);

  const niches = useMemo(
    () =>
      [...new Set(leads.map((lead) => lead.niche).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "hu"),
      ),
    [leads],
  );

  const remainingCount = useMemo(
    () => leads.filter((lead) => !called.has(calledKey(lead))).length,
    [called, leads],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return leads
      .filter((lead) => {
        if (stage !== "all" && lead.callStage !== stage) return false;
        if (niche !== "all" && lead.niche !== niche) return false;
        if (hideCalled && called.has(calledKey(lead))) return false;
        if (!needle) return true;
        return [lead.company, lead.phone, lead.email, lead.city, lead.niche]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => {
        const stageOrder: Record<CallStage, number> = {
          "Call #3": 0,
          "Call #2": 1,
          "Call #1": 2,
          Nurture: 3,
        };
        const byStage = stageOrder[a.callStage] - stageOrder[b.callStage];
        if (byStage !== 0) return byStage;
        return b.daysSinceSent - a.daysSinceSent;
      });
  }, [called, hideCalled, leads, niche, query, stage]);

  function toggleCalled(lead: CallListLead) {
    const key = calledKey(lead);
    const next = new Set(called);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    writeCalledKeys(next);
  }

  return (
    <section id="hivando-leadek" className="card scroll-mt-6 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Hívandó leadek (Call List)</h2>
          <p className="mt-1 text-sm muted">
            Day 8–14 híváseskaláció a 7 napos cold e-mail sorozat után
          </p>
        </div>
        <p className="tabular text-sm muted">
          Ma még hívandó: {remainingCount} / {leads.length}
        </p>
      </div>

      {leads.length === 0 ? (
        <p className="rounded-xl border border-[var(--card-border)] px-4 py-8 text-center text-sm muted">
          Jelenleg nincs 7+ napja megkeresett, telefonszámos lead a híváslistán.
        </p>
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Keresés cég, telefon, e-mail vagy város alapján..."
              className="h-10 rounded-lg border border-[var(--card-border)] bg-transparent px-3 text-sm outline-none ring-[var(--ring)] focus:ring-2"
            />
            <select
              value={niche}
              onChange={(event) => setNiche(event.target.value)}
              className="h-10 rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 text-sm"
            >
              <option value="all">Minden niche</option>
              {niches.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {STAGE_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStage(item.id)}
                  className={`rounded-full px-3 py-1.5 text-sm ${
                    stage === item.id
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border border-[var(--card-border)] muted"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={hideCalled}
                onChange={(event) => setHideCalled(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Elrejtés: hívva
            </label>
          </div>

          <div className="mt-4 grid gap-3">
            {filtered.map((lead) => {
              const isCalled = called.has(calledKey(lead));
              const href = telHref(lead.phone);
              const site = websiteHref(lead.website);
              return (
                <article
                  key={lead.id}
                  className={`rounded-xl border border-[var(--card-border)] p-4 ${
                    isCalled ? "opacity-70" : ""
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">{lead.company}</h3>
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)]">
                          {lead.niche}
                        </span>
                        {lead.city ? (
                          <span className="text-sm muted">{lead.city}</span>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STAGE_STYLES[lead.callStage]}`}
                        >
                          {lead.callStage}
                        </span>
                        <span className="tabular text-sm muted">
                          {lead.daysSinceSent} napja küldve
                        </span>
                        {lead.followupStage ? (
                          <span className="text-sm muted">{lead.followupStage}</span>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:gap-x-4">
                        <span className="muted">{lead.email}</span>
                        {site ? (
                          <a
                            href={site}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                          >
                            Weboldal
                            <ExternalLink size={13} />
                          </a>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
                      {href ? (
                        <a
                          href={href}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[#042f2e]"
                        >
                          <Phone size={16} />
                          {formatPhoneDisplay(lead.phone)}
                        </a>
                      ) : (
                        <span className="inline-flex h-11 items-center justify-center rounded-lg border border-[var(--card-border)] px-4 text-sm muted">
                          Nincs telefonszám
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleCalled(lead)}
                        className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm ${
                          isCalled
                            ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : "border-[var(--card-border)]"
                        }`}
                      >
                        <Check size={16} />
                        {isCalled ? "Hívva" : "Hívva?"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            {filtered.length === 0 ? (
              <p className="rounded-xl border border-[var(--card-border)] px-4 py-8 text-center text-sm muted">
                {hideCalled && remainingCount === 0
                  ? "Minden híváslistás leadet felhívtál. Kapcsold ki az „Elrejtés: hívva” szűrőt a hívottak megtekintéséhez."
                  : "Nincs a szűrésnek megfelelő hívandó lead."}
              </p>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
