"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { enumerateDates, formatHuDate, lastNDaysKeys, todayCetKey } from "@/lib/time";
import type { DailySend } from "@/lib/types";

type RangeKey = "7" | "30" | "all";

function fillSeries(dailySends: DailySend[], range: RangeKey) {
  const map = new Map(dailySends.map((item) => [item.date, item.sent]));
  const today = todayCetKey();
  let dates: string[] = [];

  if (range === "7") dates = lastNDaysKeys(7, today);
  else if (range === "30") dates = lastNDaysKeys(30, today);
  else if (dailySends.length === 0) dates = lastNDaysKeys(7, today);
  else {
    const start = dailySends[0]?.date ?? today;
    const end = dailySends[dailySends.length - 1]?.date ?? today;
    dates = enumerateDates(start, end < today ? today : end);
  }

  return dates.map((date) => ({
    date,
    label: formatHuDate(date),
    sent: map.get(date) ?? 0,
  }));
}

export function DailyChart({ dailySends }: { dailySends: DailySend[] }) {
  const [range, setRange] = useState<RangeKey>("7");
  const data = useMemo(() => fillSeries(dailySends, range), [dailySends, range]);

  return (
    <section className="card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Napi kiküldési grafikon</h2>
          <p className="mt-1 text-sm muted">CET napok, kiküldött e-mailek száma</p>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--card-border)] p-1">
          {(
            [
              ["7", "7 nap"],
              ["30", "30 nap"],
              ["all", "Összes"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                range === key
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--card-border)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--accent-soft)" }}
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--card-border)",
                borderRadius: 12,
                color: "var(--foreground)",
              }}
              formatter={(value) => [`${value ?? 0} e-mail`, "Kiküldve"]}
              labelFormatter={(_, payload) =>
                payload?.[0]?.payload?.date
                  ? `${payload[0].payload.date} (CET)`
                  : ""
              }
            />
            <Bar dataKey="sent" fill="var(--chart)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
