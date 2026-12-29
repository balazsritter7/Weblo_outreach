export type LeadStatus =
  | "sent"
  | "replied"
  | "queued"
  | "bounced"
  | "do_not_contact";

export type LeadType = "nincs_weboldal" | "gyenge_weboldal" | "jo_weboldal" | "";

export type DataSource = "live" | "snapshot";

export type SenderAccountId =
  | "balazsritter6"
  | "Blaze_email"
  | "balazs_webloteam"
  | "szendevideosemail";

export interface DailySend {
  date: string;
  sent: number;
}

export interface SenderAccountStats {
  id: SenderAccountId;
  label: string;
  email: string;
  dailyCap: number;
  sentToday: number;
  sentTotal: number;
}

export interface NicheStats {
  niche: string;
  sent: number;
  replied: number;
  queuedVerified: number;
}

export interface LeadRow {
  id: string;
  company: string;
  email: string;
  niche: string;
  leadType: LeadType;
  status: LeadStatus;
  senderAccount: SenderAccountId | "";
  sentAt: string | null;
  icebreaker: string;
}

export interface DashboardKpis {
  sentToday: number;
  sentLast7Days: number;
  sentTotal: number;
  replied: number;
  replyRate: number;
  verifiedQueued: number;
  bounced: number;
  doNotContact: number;
  dailyGoal: number;
}

export interface DashboardPayload {
  generatedAt: string;
  timezone: "Europe/Budapest";
  dataSource: DataSource;
  liveError?: string;
  kpis: DashboardKpis;
  dailySends: DailySend[];
  accounts: SenderAccountStats[];
  niches: NicheStats[];
  leads: LeadRow[];
}

export interface DashboardApiResponse extends DashboardPayload {
  fetchedAt: string;
}
