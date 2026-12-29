import { SENDER_ACCOUNTS } from "./constants";
import { computeDashboardFromLeads } from "./snapshot";
import type {
  DashboardPayload,
  LeadRow,
  LeadStatus,
  LeadType,
  SenderAccountId,
} from "./types";

const STATUS_ALIASES: Record<string, LeadStatus> = {
  sent: "sent",
  kikuldve: "sent",
  replied: "replied",
  reply: "replied",
  valaszolt: "replied",
  queued: "queued",
  ready: "queued",
  verified: "queued",
  varolistan: "queued",
  bounced: "bounced",
  bounce: "bounced",
  do_not_contact: "do_not_contact",
  opted_out: "do_not_contact",
  unsubscribed: "do_not_contact",
};

const ACCOUNT_IDS = new Set<string>(SENDER_ACCOUNTS.map((account) => account.id));

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asString(value: unknown): string {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function unwrapPayload(raw: unknown): unknown {
  if (Array.isArray(raw) && raw.length === 1) {
    const first = asRecord(raw[0]);
    if (first?.json) return first.json;
    return raw[0];
  }
  const record = asRecord(raw);
  if (!record) return raw;
  if (record.data) return record.data;
  if (record.json) return record.json;
  if (record.payload) return record.payload;
  return raw;
}

function normalizeStatus(value: unknown): LeadStatus {
  const key = asString(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");
  return STATUS_ALIASES[key] ?? "sent";
}

function normalizeLeadType(value: unknown): LeadType {
  const key = asString(value).toLowerCase();
  if (key.includes("nincs") || key === "no_website" || key === "none") {
    return "nincs_weboldal";
  }
  return "gyenge_weboldal";
}

function normalizeAccount(value: unknown): SenderAccountId | "" {
  const raw = asString(value);
  if (ACCOUNT_IDS.has(raw)) return raw as SenderAccountId;
  const lower = raw.toLowerCase();
  if (lower.includes("blaze")) return "Blaze_email";
  if (lower.includes("peter") || lower.includes("szende")) {
    return "szendevideosemail";
  }
  if (lower.includes("balazs@") || lower.includes("balazs_webloteam")) {
    return "balazs_webloteam";
  }
  if (lower.includes("balazsritter6") || lower.includes("ritter6")) {
    return "balazsritter6";
  }
  return "";
}

function normalizeLead(raw: unknown, index: number): LeadRow | null {
  const record = asRecord(raw);
  if (!record) return null;
  const company =
    asString(record.company) ||
    asString(record.companyName) ||
    asString(record["Company Name"]);
  const email =
    asString(record.email) ||
    asString(record["email address"]) ||
    asString(record["Email Address"]);
  if (!company && !email) return null;

  const outreach = asString(record.status || record["Outreach Status"]);
  const emailStatus = asString(record.emailStatus || record["Email Status"]);
  let status = normalizeStatus(outreach || emailStatus);
  if (!outreach && emailStatus.toLowerCase() === "verified") {
    status = "queued";
  }
  if (asString(record.repliedAt || record["Replied At"])) {
    status = "replied";
  }

  return {
    id: asString(record.id) || `${email || company}-${index}`,
    company: company || "—",
    email: email || "—",
    niche:
      asString(record.niche) ||
      asString(record.Niche) ||
      asString(record._niche) ||
      "Person Lead Found",
    leadType: normalizeLeadType(record.leadType || record.lead_type),
    status,
    senderAccount: normalizeAccount(
      record.senderAccount || record.sent_from || record.sender,
    ),
    sentAt:
      asString(record.sentAt || record["Sent At"] || record.timestamp) || null,
    icebreaker: asString(record.icebreaker || record.Icebreaker),
  };
}

function looksLikeCanonical(record: Record<string, unknown>): boolean {
  return Boolean(record.kpis && record.leads && record.accounts);
}

export function normalizeDashboardPayload(raw: unknown): DashboardPayload {
  const unwrapped = unwrapPayload(raw);
  const record = asRecord(unwrapped);

  if (record && looksLikeCanonical(record)) {
    const leads = Array.isArray(record.leads)
      ? record.leads
          .map((lead, index) => normalizeLead(lead, index))
          .filter((lead): lead is LeadRow => Boolean(lead))
      : [];
    const computed = computeDashboardFromLeads(leads, {
      generatedAt: asString(record.generatedAt) || new Date().toISOString(),
      dataSource: "live",
    });

    const kpis = asRecord(record.kpis);
    if (kpis) {
      computed.kpis = {
        sentToday: asNumber(kpis.sentToday) ?? computed.kpis.sentToday,
        sentLast7Days:
          asNumber(kpis.sentLast7Days) ?? computed.kpis.sentLast7Days,
        sentTotal: asNumber(kpis.sentTotal) ?? computed.kpis.sentTotal,
        replied: asNumber(kpis.replied) ?? computed.kpis.replied,
        replyRate: asNumber(kpis.replyRate) ?? computed.kpis.replyRate,
        verifiedQueued:
          asNumber(kpis.verifiedQueued) ?? computed.kpis.verifiedQueued,
        bounced: asNumber(kpis.bounced) ?? computed.kpis.bounced,
        doNotContact: asNumber(kpis.doNotContact) ?? computed.kpis.doNotContact,
        dailyGoal: asNumber(kpis.dailyGoal) ?? computed.kpis.dailyGoal,
      };
    }

    if (Array.isArray(record.dailySends) && record.dailySends.length > 0) {
      computed.dailySends = record.dailySends
        .map((item) => {
          const row = asRecord(item);
          if (!row) return null;
          const date = asString(row.date);
          const sent = asNumber(row.sent);
          if (!date || sent === null) return null;
          return { date, sent };
        })
        .filter((item): item is { date: string; sent: number } => Boolean(item));
    }

    if (Array.isArray(record.accounts) && record.accounts.length > 0) {
      computed.accounts = SENDER_ACCOUNTS.map((fallback) => {
        const match = record.accounts as unknown[];
        const found = match
          .map((item) => asRecord(item))
          .find((item) => item && asString(item.id) === fallback.id);
        return {
          ...fallback,
          sentToday: asNumber(found?.sentToday) ?? 0,
          sentTotal: asNumber(found?.sentTotal) ?? 0,
          dailyCap: asNumber(found?.dailyCap) ?? fallback.dailyCap,
          email: asString(found?.email) || fallback.email,
          label: asString(found?.label) || fallback.label,
        };
      });
    }

    if (Array.isArray(record.niches) && record.niches.length > 0) {
      computed.niches = record.niches
        .map((item) => {
          const row = asRecord(item);
          if (!row) return null;
          const niche = asString(row.niche);
          if (!niche) return null;
          return {
            niche,
            sent: asNumber(row.sent) ?? 0,
            replied: asNumber(row.replied) ?? 0,
            queuedVerified: asNumber(row.queuedVerified) ?? 0,
          };
        })
        .filter(
          (
            item,
          ): item is {
            niche: string;
            sent: number;
            replied: number;
            queuedVerified: number;
          } => Boolean(item),
        );
    }

    computed.dataSource = "live";
    return computed;
  }

  const leadSource = Array.isArray(unwrapped)
    ? unwrapped
    : Array.isArray(record?.leads)
      ? record?.leads
      : Array.isArray(record?.rows)
        ? record?.rows
        : null;

  if (!leadSource) {
    throw new Error("A webhook válasza nem tartalmaz felismerhető dashboard adatot.");
  }

  const leads = leadSource
    .map((lead, index) => normalizeLead(lead, index))
    .filter((lead): lead is LeadRow => Boolean(lead));

  return computeDashboardFromLeads(leads, {
    generatedAt: asString(record?.generatedAt) || new Date().toISOString(),
    dataSource: "live",
  });
}
