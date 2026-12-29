import { STATUS_LABELS } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

const STYLES: Record<LeadStatus, string> = {
  sent: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  replied: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  queued: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  bounced: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  do_not_contact: "bg-zinc-500/12 text-zinc-700 dark:text-zinc-300",
};

export function StatusPill({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
