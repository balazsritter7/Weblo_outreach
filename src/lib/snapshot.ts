import { DAILY_GOAL, NICHES, SENDER_ACCOUNTS } from "./constants";
import { cetDateKey, lastNDaysKeys, todayCetKey } from "./time";
import type {
  CallListLead,
  CallStage,
  DashboardPayload,
  LeadRow,
  LeadStatus,
  LeadType,
  NicheStats,
  SenderAccountId,
  SenderAccountStats,
} from "./types";

const SNAPSHOT_DAYS = [
  { date: "2026-12-21", sent: 38 },
  { date: "2026-12-22", sent: 60 },
  { date: "2026-12-23", sent: 31 },
  { date: "2026-12-24", sent: 14 },
] as const;

const CITIES = [
  "Dallas, TX",
  "Austin, TX",
  "Houston, TX",
  "Fort Worth, TX",
  "Phoenix, AZ",
  "Denver, CO",
  "Atlanta, GA",
  "Charlotte, NC",
  "Nashville, TN",
  "Columbus, OH",
  "Tampa, FL",
  "Orlando, FL",
  "Raleigh, NC",
  "Kansas City, MO",
  "Oklahoma City, OK",
  "San Antonio, TX",
];

const COMPANY_STEMS = [
  "Summit",
  "Northstar",
  "Blue Oak",
  "Ironwood",
  "Lakeside",
  "Red Mesa",
  "Harbor",
  "Prairie",
  "Cedar Ridge",
  "Silverline",
  "Oak & Pine",
  "BrightPath",
  "Stonegate",
  "Westbrook",
  "Maple Street",
  "TrueNorth",
  "Golden Hour",
  "Riverbend",
  "Copperfield",
  "Highland",
];

const NICHE_NOUNS: Record<string, string[]> = {
  "Person Lead Found": ["Salon", "Studio", "Beauty Bar", "Hair Co."],
  "Beauty Salons": ["Salon", "Studio", "Beauty Lounge"],
  Roofing: ["Roofing", "Roof Co.", "Exteriors"],
  "Landscaping & Lawn Care": ["Landscaping", "Lawn Care", "Yards"],
  Plumbing: ["Plumbing", "Pipeworks", "Drain Co."],
  HVAC: ["HVAC", "Air", "Climate"],
  Electrical: ["Electric", "Electrical", "Power"],
  Painting: ["Painting", "Painters", "Coatings"],
  "Concrete & Masonry": ["Concrete", "Masonry", "Stoneworks"],
  "Home Remodeling": ["Remodeling", "Homes", "Renovation"],
  "Auto Detailing & Repair": ["Detailing", "Auto Care", "Motors"],
  "Tree Service & Removal": ["Tree Service", "Arbor Care", "Timber"],
  "Fencing Contractors": ["Fence Co.", "Fencing", "Perimeter"],
  "Pressure Washing": ["Wash Co.", "Soft Wash", "Exterior Clean"],
  "Pest Control": ["Pest Control", "Exterminating", "Shield"],
  "Pool Service & Repair": ["Pools", "Pool Care", "Aqua"],
  "Garage Door Repair": ["Garage Doors", "Door Co.", "Overhead"],
  "Flooring Installation": ["Flooring", "Floors", "Hardwood"],
  "Window & Door Installation": ["Windows", "Doors", "Glass"],
  "Deck & Patio Builders": ["Decks", "Patio Co.", "Outdoor Living"],
  "Moving & Junk Removal": ["Moving", "Hauling", "Junk Removal"],
};

const ICEBREAKERS = [
  "Noticed the Google listing is strong, but the site still looks like a template from a few years ago.",
  "Saw recent reviews praising the crew — a faster mobile site would help those visitors book the same day.",
  "The service area is clear, though the homepage never actually asks for a quote.",
  "Photos of finished jobs are excellent; they are just hard to find on a phone.",
  "Competitors nearby already show instant booking, which this listing currently lacks.",
  "The brand feels local and trusted; the website does not yet match that impression.",
];

function mulberry32(seed: number) {
  return function next() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)] as T;
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 18);
}

function isoAt(dateKey: string, hour: number, minute: number): string {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${dateKey}T${hh}:${mm}:00+01:00`;
}

function nicheForIndex(index: number): string {
  if (index < 90) return "Person Lead Found";
  const remaining = NICHES.filter((niche) => niche !== "Person Lead Found");
  return remaining[(index - 90) % remaining.length] as string;
}

function senderForIndex(index: number): SenderAccountId {
  if (index < 93) return "balazsritter6";
  if (index < 113) return "Blaze_email";
  if (index < 129) return "balazs_webloteam";
  return "szendevideosemail";
}

function buildLead(options: {
  index: number;
  niche: string;
  status: LeadStatus;
  senderAccount: SenderAccountId | "";
  sentAt: string | null;
  rng: () => number;
}): LeadRow {
  const city = pick(options.rng, CITIES);
  const stem = pick(options.rng, COMPANY_STEMS);
  const noun = pick(options.rng, NICHE_NOUNS[options.niche] ?? ["Services"]);
  const company = `${stem} ${noun} ${options.index + 1}`;
  const leadType: LeadType =
    options.rng() > 0.42 ? "gyenge_weboldal" : "nincs_weboldal";
  const email = `hello@${slug(stem)}${slug(noun)}${options.index}.example`;
  return {
    id: `snap-${options.status}-${options.index}`,
    company: `${company} · ${city.split(",")[0]}`,
    email,
    niche: options.niche,
    leadType,
    status: options.status,
    senderAccount: options.senderAccount,
    sentAt: options.sentAt,
    icebreaker:
      options.status === "queued" ? "" : pick(options.rng, ICEBREAKERS),
  };
}

function isCountedSend(status: LeadStatus): boolean {
  return status === "sent" || status === "replied";
}

export function computeDashboardFromLeads(
  leads: LeadRow[],
  extras?: Partial<Pick<DashboardPayload, "generatedAt" | "dataSource" | "liveError">>,
): DashboardPayload {
  const today = todayCetKey();
  const dailyMap = new Map<string, number>();
  const accountToday = new Map<SenderAccountId, number>();
  const accountTotal = new Map<SenderAccountId, number>();
  const nicheMap = new Map<string, NicheStats>();

  for (const niche of NICHES) {
    nicheMap.set(niche, {
      niche,
      sent: 0,
      replied: 0,
      queuedVerified: 0,
    });
  }

  let sentToday = 0;
  let sentLast7Days = 0;
  let sentTotal = 0;
  let replied = 0;
  let verifiedQueued = 0;
  let bounced = 0;
  let doNotContact = 0;

  const weekKeys = new Set(lastNDaysKeys(7, today));

  for (const lead of leads) {
    const nicheStats = nicheMap.get(lead.niche) ?? {
      niche: lead.niche,
      sent: 0,
      replied: 0,
      queuedVerified: 0,
    };

    if (lead.status === "queued") {
      verifiedQueued += 1;
      nicheStats.queuedVerified += 1;
    } else if (lead.status === "bounced") {
      bounced += 1;
    } else if (lead.status === "do_not_contact") {
      doNotContact += 1;
    }

    if (isCountedSend(lead.status) && lead.sentAt) {
      const day = cetDateKey(lead.sentAt);
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);
      sentTotal += 1;
      nicheStats.sent += 1;
      if (day === today) sentToday += 1;
      if (weekKeys.has(day)) sentLast7Days += 1;
      if (lead.senderAccount) {
        accountTotal.set(
          lead.senderAccount,
          (accountTotal.get(lead.senderAccount) ?? 0) + 1,
        );
        if (day === today) {
          accountToday.set(
            lead.senderAccount,
            (accountToday.get(lead.senderAccount) ?? 0) + 1,
          );
        }
      }
    }

    if (lead.status === "replied") {
      replied += 1;
      nicheStats.replied += 1;
    }

    nicheMap.set(lead.niche, nicheStats);
  }

  const dailySends = [...dailyMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, sent]) => ({ date, sent }));

  const accounts: SenderAccountStats[] = SENDER_ACCOUNTS.map((account) => ({
    ...account,
    sentToday: accountToday.get(account.id) ?? 0,
    sentTotal: accountTotal.get(account.id) ?? 0,
  }));

  const niches = [...nicheMap.values()].sort((a, b) => b.sent - a.sent);

  return {
    generatedAt: extras?.generatedAt ?? new Date().toISOString(),
    timezone: "Europe/Budapest",
    dataSource: extras?.dataSource ?? "snapshot",
    liveError: extras?.liveError,
    kpis: {
      sentToday,
      sentLast7Days,
      sentTotal,
      replied,
      replyRate: sentTotal === 0 ? 0 : (replied / sentTotal) * 100,
      verifiedQueued,
      bounced,
      doNotContact,
      dailyGoal: DAILY_GOAL,
      callListCount: 0,
    },
    dailySends,
    accounts,
    niches,
    leads: [...leads].sort((a, b) => {
      const aTime = a.sentAt ?? "";
      const bTime = b.sentAt ?? "";
      return bTime.localeCompare(aTime);
    }),
    callList: [],
  };
}

function callStageForDays(daysSinceSent: number): CallStage {
  if (daysSinceSent >= 15) return "Nurture";
  if (daysSinceSent >= 12) return "Call #3";
  if (daysSinceSent >= 10) return "Call #2";
  return "Call #1";
}

function snapshotPhone(index: number): string {
  const area = ["214", "512", "713", "602", "303", "404"][index % 6];
  const line = String(1000 + ((index * 37) % 9000)).padStart(4, "0");
  return `+1${area}555${line}`;
}

function buildSnapshotCallList(leads: LeadRow[]): CallListLead[] {
  const stageDays = [8, 9, 10, 11, 13, 14, 16, 18];
  return leads
    .filter((lead) => lead.status === "sent" && lead.sentAt)
    .filter((_, index) => index % 11 === 0)
    .slice(0, 8)
    .map((lead, index) => {
      const daysSinceSent = stageDays[index] ?? 8;
      const cityMatch = lead.company.split(" · ")[1] ?? "";
      const callStage = callStageForDays(daysSinceSent);
      return {
        id: `call-${lead.id}`,
        company: lead.company.split(" · ")[0] ?? lead.company,
        phone: snapshotPhone(index),
        email: lead.email,
        niche: lead.niche,
        city: cityMatch,
        website: `https://${lead.email.split("@")[1] ?? "example.com"}`,
        sentAt: lead.sentAt as string,
        daysSinceSent,
        followupStage:
          callStage === "Nurture" ? "Nurture sor" : "Follow-up #3 elküldve",
        callStage,
      };
    });
}

export function buildSnapshotPayload(liveError?: string): DashboardPayload {
  const rng = mulberry32(20261224);
  const leads: LeadRow[] = [];
  let sendIndex = 0;

  for (const day of SNAPSHOT_DAYS) {
    for (let i = 0; i < day.sent; i += 1) {
      const hour = 10 + Math.floor(rng() * 12);
      const minute = Math.floor(rng() * 60);
      const status: LeadStatus = sendIndex === 17 ? "replied" : "sent";
      leads.push(
        buildLead({
          index: sendIndex,
          niche: nicheForIndex(sendIndex),
          status,
          senderAccount: senderForIndex(sendIndex),
          sentAt: isoAt(day.date, hour, minute),
          rng,
        }),
      );
      sendIndex += 1;
    }
  }

  const queuedNiches = [
    "Beauty Salons",
    "Beauty Salons",
    "Roofing",
    "Auto Detailing & Repair",
    "Tree Service & Removal",
    "Tree Service & Removal",
    "Painting",
  ];
  queuedNiches.forEach((niche, index) => {
    leads.push(
      buildLead({
        index: 200 + index,
        niche,
        status: "queued",
        senderAccount: "",
        sentAt: null,
        rng,
      }),
    );
  });

  for (let i = 0; i < 6; i += 1) {
    leads.push(
      buildLead({
        index: 300 + i,
        niche: nicheForIndex(10 + i),
        status: "bounced",
        senderAccount: senderForIndex(10 + i),
        sentAt: isoAt("2026-12-22", 16, 10 + i),
        rng,
      }),
    );
  }

  for (let i = 0; i < 2; i += 1) {
    leads.push(
      buildLead({
        index: 400 + i,
        niche: i === 0 ? "Person Lead Found" : "Roofing",
        status: "do_not_contact",
        senderAccount: "balazsritter6",
        sentAt: isoAt("2026-12-23", 18, 5 + i),
        rng,
      }),
    );
  }

  const payload = computeDashboardFromLeads(leads, {
    generatedAt: "2026-12-24T18:00:00+01:00",
    dataSource: "snapshot",
    liveError,
  });
  payload.callList = buildSnapshotCallList(leads);
  payload.kpis.callListCount = payload.callList.length;
  return payload;
}
