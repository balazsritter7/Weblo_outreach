import { SENDER_ACCOUNTS } from "./constants";
import { computeDashboardFromLeads } from "./snapshot";
import { daysSinceCet, toIsoTimestamp } from "./time";
import type {
  CallListLead,
  CallStage,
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
  visszapattant: "bounced",
  do_not_contact: "do_not_contact",
  opted_out: "do_not_contact",
  unsubscribed: "do_not_contact",
  tiltva: "do_not_contact",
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

function firstNumber(
  record: Record<string, unknown> | null,
  keys: string[],
): number | null {
  if (!record) return null;
  for (const key of keys) {
    const value = asNumber(record[key]);
    if (value !== null) return value;
  }
  return null;
}

function unwrapPayload(raw: unknown): unknown {
  if (typeof raw === "string") {
    try {
      return unwrapPayload(JSON.parse(raw) as unknown);
    } catch {
      return raw;
    }
  }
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
  if (record._body) return record._body;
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
  if (!key) return "";
  if (key.includes("nincs") || key === "no_website" || key === "none") {
    return "nincs_weboldal";
  }
  if (key.includes("jo_weboldal") || key === "good_website" || key === "good") {
    return "jo_weboldal";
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
  if (
    lower.includes("balazsritter6") ||
    lower.includes("balazsritter7") ||
    lower.includes("ritter6")
  ) {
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

  const sentAtRaw =
    asString(record.sentAt || record["Sent At"] || record.timestamp) || null;

  return {
    id: asString(record.id) || `${email || company}-${index}`,
    company: company || "—",
    email: email || "—",
    niche:
      asString(record.niche) ||
      asString(record.Niche) ||
      asString(record._niche) ||
      "Person Lead Found",
    leadType: normalizeLeadType(
      record.leadType || record.lead_type || record["Lead Type"],
    ),
    status,
    senderAccount: normalizeAccount(
      record.senderAccount || record.sent_from || record.sender,
    ),
    sentAt: toIsoTimestamp(sentAtRaw),
    icebreaker: asString(record.icebreaker || record.Icebreaker),
  };
}

const CALL_STAGES: CallStage[] = ["Call #1", "Call #2", "Call #3", "Nurture"];

function normalizeCallStage(value: unknown, daysSinceSent: number): CallStage {
  const raw = asString(value)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  if (raw.includes("nurture") || raw.includes("ápol") || raw.includes("apol")) {
    return "Nurture";
  }
  if (/\b3\b/.test(raw) || raw.includes("call #3") || raw.includes("call 3")) {
    return "Call #3";
  }
  if (/\b2\b/.test(raw) || raw.includes("call #2") || raw.includes("call 2")) {
    return "Call #2";
  }
  if (/\b1\b/.test(raw) || raw.includes("call #1") || raw.includes("call 1")) {
    return "Call #1";
  }
  const exact = CALL_STAGES.find((stage) => stage.toLowerCase() === raw);
  if (exact) return exact;
  if (daysSinceSent >= 15) return "Nurture";
  if (daysSinceSent >= 12) return "Call #3";
  if (daysSinceSent >= 10) return "Call #2";
  return "Call #1";
}

function normalizeCallLead(raw: unknown, index: number): CallListLead | null {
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
  const phone =
    asString(record.phone) ||
    asString(record.phoneNumber) ||
    asString(record["Phone"]) ||
    asString(record["Phone Number"]);
  if (!company && !email && !phone) return null;

  const sentAtRaw =
    asString(record.sentAt || record["Sent At"] || record.timestamp) || "";
  const sentAt = toIsoTimestamp(sentAtRaw) ?? sentAtRaw;
  const daysFromPayload = asNumber(record.daysSinceSent ?? record.days_since_sent);
  const daysSinceSent =
    daysFromPayload ?? (sentAt ? daysSinceCet(sentAt) : 0);

  return {
    id: asString(record.id) || `${email || phone || company}-${index}`,
    company: company || "—",
    phone,
    email: email || "—",
    niche:
      asString(record.niche) ||
      asString(record.Niche) ||
      asString(record._niche) ||
      "Person Lead Found",
    city: asString(record.city || record.City || record.location),
    website: asString(record.website || record.Website || record.url),
    sentAt,
    daysSinceSent,
    followupStage: asString(
      record.followupStage || record.followUpStage || record.followup_stage,
    ),
    callStage: normalizeCallStage(
      record.callStage || record.call_stage,
      daysSinceSent,
    ),
  };
}

function normalizeCallList(value: unknown): CallListLead[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index) => normalizeCallLead(item, index))
    .filter((item): item is CallListLead => Boolean(item));
}

function looksLikeDashboard(record: Record<string, unknown>): boolean {
  return Boolean(
    record.kpis &&
      record.leads &&
      (record.accounts || record.dailySends || record.dailySeries),
  );
}

function generatedAtFrom(record: Record<string, unknown>): string {
  return (
    asString(record.generatedAt) ||
    asString(record.updatedAt) ||
    new Date().toISOString()
  );
}

function normalizeDailySeries(value: unknown): DashboardPayload["dailySends"] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const row = asRecord(item);
      if (!row) return null;
      const date = asString(row.date);
      const sent = asNumber(row.sent);
      if (!date || sent === null) return null;
      return { date, sent };
    })
    .filter((item): item is { date: string; sent: number } => Boolean(item))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function normalizeNiches(value: unknown): DashboardPayload["niches"] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const row = asRecord(item);
      if (!row) return null;
      const niche = asString(row.niche);
      if (!niche) return null;
      return {
        niche,
        sent: asNumber(row.sent) ?? 0,
        replied: asNumber(row.replied) ?? 0,
        queuedVerified:
          firstNumber(row, ["queuedVerified", "queued", "verifiedReadyQueue"]) ??
          0,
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

export function normalizeDashboardPayload(raw: unknown): DashboardPayload {
  const unwrapped = unwrapPayload(raw);
  const record = asRecord(unwrapped);

  if (record && looksLikeDashboard(record)) {
    const leads = Array.isArray(record.leads)
      ? record.leads
          .map((lead, index) => normalizeLead(lead, index))
          .filter((lead): lead is LeadRow => Boolean(lead))
      : [];
    const computed = computeDashboardFromLeads(leads, {
      generatedAt: generatedAtFrom(record),
      dataSource: "live",
    });

    const kpis = asRecord(record.kpis);
    if (kpis) {
      computed.kpis = {
        sentToday: firstNumber(kpis, ["sentToday"]) ?? computed.kpis.sentToday,
        sentLast7Days:
          firstNumber(kpis, ["sentLast7Days"]) ?? computed.kpis.sentLast7Days,
        sentTotal: firstNumber(kpis, ["sentTotal"]) ?? computed.kpis.sentTotal,
        replied:
          firstNumber(kpis, ["replied", "repliedTotal"]) ?? computed.kpis.replied,
        replyRate: firstNumber(kpis, ["replyRate"]) ?? computed.kpis.replyRate,
        verifiedQueued:
          firstNumber(kpis, ["verifiedQueued", "verifiedReadyQueue"]) ??
          computed.kpis.verifiedQueued,
        bounced:
          firstNumber(kpis, ["bounced", "bouncedTotal"]) ?? computed.kpis.bounced,
        doNotContact:
          firstNumber(kpis, ["doNotContact", "doNotContactTotal"]) ??
          computed.kpis.doNotContact,
        dailyGoal: firstNumber(kpis, ["dailyGoal"]) ?? computed.kpis.dailyGoal,
        callListCount: computed.kpis.callListCount,
      };
    }

    const callList = normalizeCallList(record.callList ?? record.call_list);
    computed.callList = callList;
    computed.kpis.callListCount =
      firstNumber(kpis, ["callListCount", "call_list_count"]) ?? callList.length;

    const dailySeries = normalizeDailySeries(
      record.dailySends ?? record.dailySeries,
    );
    if (dailySeries.length > 0) {
      computed.dailySends = dailySeries;
    }

    if (Array.isArray(record.accounts) && record.accounts.length > 0) {
      const incoming = record.accounts
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item));
      computed.accounts = SENDER_ACCOUNTS.map((fallback) => {
        const found = incoming.find((item) => {
          const id = asString(item.id) || asString(item.label);
          return id === fallback.id;
        });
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

    const niches = normalizeNiches(record.niches);
    if (niches.length > 0) {
      computed.niches = niches;
    }

    computed.generatedAt = generatedAtFrom(record);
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

  const payload = computeDashboardFromLeads(leads, {
    generatedAt: record ? generatedAtFrom(record) : new Date().toISOString(),
    dataSource: "live",
  });

  const callList = normalizeCallList(record?.callList ?? record?.call_list);
  payload.callList = callList;
  const kpis = asRecord(record?.kpis);
  payload.kpis.callListCount =
    firstNumber(kpis, ["callListCount", "call_list_count"]) ?? callList.length;
  return payload;
}
