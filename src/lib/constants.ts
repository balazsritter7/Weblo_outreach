import type { SenderAccountId } from "./types";

export const TIMEZONE = "Europe/Budapest" as const;
export const DAILY_GOAL = 100;
export const PAGE_SIZE = 25;

export const SENDER_ACCOUNTS: {
  id: SenderAccountId;
  label: string;
  email: string;
  dailyCap: number;
}[] = [
  {
    id: "balazsritter6",
    label: "balazsritter6",
    email: "balazsritter6",
    dailyCap: 50,
  },
  {
    id: "Blaze_email",
    label: "Blaze_email",
    email: "blaze@webloteam.com",
    dailyCap: 17,
  },
  {
    id: "balazs_webloteam",
    label: "balazs_webloteam",
    email: "balazs@webloteam.com",
    dailyCap: 17,
  },
  {
    id: "szendevideosemail",
    label: "szendevideosemail",
    email: "peter@webloteam.com",
    dailyCap: 16,
  },
];

export const NICHES = [
  "Person Lead Found",
  "Beauty Salons",
  "Roofing",
  "Landscaping & Lawn Care",
  "Plumbing",
  "HVAC",
  "Electrical",
  "Painting",
  "Concrete & Masonry",
  "Home Remodeling",
  "Auto Detailing & Repair",
  "Tree Service & Removal",
  "Fencing Contractors",
  "Pressure Washing",
  "Pest Control",
  "Pool Service & Repair",
  "Garage Door Repair",
  "Flooring Installation",
  "Window & Door Installation",
  "Deck & Patio Builders",
  "Moving & Junk Removal",
] as const;

export const STATUS_LABELS: Record<string, string> = {
  sent: "Kiküldve",
  replied: "Válaszolt",
  queued: "Várólistán",
  bounced: "Visszapattant",
  do_not_contact: "Tiltva",
};

export const LEAD_TYPE_LABELS: Record<string, string> = {
  nincs_weboldal: "Nincs weboldal",
  gyenge_weboldal: "Gyenge weboldal",
  jo_weboldal: "Jó weboldal",
  "": "—",
};

export const CALL_LIST_STORAGE_KEY = "weblo-called-leads";

export const CALL_STAGE_LABELS: Record<
  "Call #1" | "Call #2" | "Call #3" | "Nurture",
  string
> = {
  "Call #1": "Call #1 (7–9. nap)",
  "Call #2": "Call #2 (10–11. nap)",
  "Call #3": "Call #3 (12–14. nap)",
  Nurture: "Nurture (15+ nap)",
};
