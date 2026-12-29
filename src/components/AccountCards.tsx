import type { SenderAccountStats } from "@/lib/types";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("hu-HU").format(value);
}

export function AccountCards({ accounts }: { accounts: SenderAccountStats[] }) {
  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold">Négy Gmail / Workspace fiók napi kerete</h2>
        <p className="mt-1 text-sm muted">
          Mai küldés, napi keret és összesített kiküldés fiókonként
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {accounts.map((account) => {
          const progress =
            account.dailyCap === 0
              ? 0
              : (account.sentToday / account.dailyCap) * 100;
          return (
            <article
              key={account.id}
              className="rounded-xl border border-[var(--card-border)] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{account.label}</h3>
                  <p className="mt-1 text-sm muted">{account.email}</p>
                </div>
                <p className="tabular text-sm muted">{account.dailyCap}/nap</p>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <p className="tabular text-2xl font-semibold">
                  {formatNumber(account.sentToday)}
                  <span className="ml-1 text-sm font-normal muted">
                    / {account.dailyCap} ma
                  </span>
                </p>
                <p className="tabular text-sm muted">
                  Összesen {formatNumber(account.sentTotal)}
                </p>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/8">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
