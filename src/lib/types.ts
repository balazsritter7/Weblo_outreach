export type LeadStatus =
  | "sent"
  | "replied"
  | "queued"
  | "bounced"
  | "do_not_contact";

export type LeadType = "nincs_weboldal" | "gyenge_weboldal" | "jo_weboldal" | "";

export type DataSource = "live" | "snapshot";

export type CallStage = "Call #1" | "Call #2" | "Call #3" | "Nurture";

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

export interface CallListLead {
  id: string;
  company: string;
  phone: string;
  email: string;
  niche: string;
  city: string;
  website: string;
  sentAt: string;
  daysSinceSent: number;
  followupStage: string;
  callStage: CallStage;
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
  callListCount: number;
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
  callList: CallListLead[];
}

export interface DashboardApiResponse extends DashboardPayload {
  fetchedAt: string;
}
