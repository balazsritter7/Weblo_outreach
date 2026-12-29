"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { NicheStats } from "@/lib/types";

export function NicheBreakdown({ niches }: { niches: NicheStats[] }) {
  const person = niches.find((item) => item.niche === "Person Lead Found");
  const chartData = niches
    .filter((item) => item.niche !== "Person Lead Found")
    .sort((a, b) => b.sent - a.sent || a.niche.localeCompare(b.niche, "hu"));
  const tableData = [...niches].sort(
    (a, b) => b.sent - a.sent || a.niche.localeCompare(b.niche, "hu"),
  );

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold">Niche bontás</h2>
        <p className="mt-1 text-sm muted">
          20 niche + Person Lead Found: kiküldve, válasz és várólistás ellenőrzött lead
        </p>
      </div>

      {person ? (
        <div className="mb-4 grid gap-3 rounded-xl border border-[var(--card-border)] p-4 sm:grid-cols-4">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] muted">Person Lead Found</p>
            <p className="mt-1 text-sm">Külön forráslista a 20 niche mellett</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.12em] muted">Kiküldve</p>
            <p className="tabular mt-1 text-2xl font-semibold">{person.sent}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.12em] muted">Válaszolt</p>
            <p className="tabular mt-1 text-2xl font-semibold">{person.replied}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.12em] muted">Várólistán</p>
            <p className="tabular mt-1 text-2xl font-semibold">{person.queuedVerified}</p>
          </div>
        </div>
      ) : null}

      <div className="h-[560px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
          >
            <CartesianGrid stroke="var(--card-border)" horizontal={false} />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="niche"
              width={148}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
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
            />
            <Legend />
            <Bar dataKey="sent" name="Kiküldve" fill="var(--chart)" radius={4} barSize={7} />
            <Bar dataKey="replied" name="Válaszolt" fill="var(--chart-2)" radius={4} barSize={7} />
            <Bar
              dataKey="queuedVerified"
              name="Várólistán"
              fill="var(--chart-3)"
              radius={4}
              barSize={7}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 text-xs muted sm:hidden">A táblázat oldalra görgethető.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="min-w-[520px] w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.12em] muted">
            <tr>
              <th className="sticky left-0 bg-[var(--card)] px-2 py-2 font-medium">Niche</th>
              <th className="px-2 py-2 font-medium">Kiküldve</th>
              <th className="px-2 py-2 font-medium">Válaszolt</th>
              <th className="px-2 py-2 font-medium">Várólistán</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((niche) => (
              <tr key={niche.niche} className="border-t border-[var(--card-border)]">
                <td className="sticky left-0 bg-[var(--card)] px-2 py-2">{niche.niche}</td>
                <td className="tabular px-2 py-2">{niche.sent}</td>
                <td className="tabular px-2 py-2">{niche.replied}</td>
                <td className="tabular px-2 py-2">{niche.queuedVerified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
