"use client";

import { formatEUR } from "@/lib/money";
import type { MonthStats } from "@/lib/stats";

const MONTHS_FR = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS_FR[m - 1]} ${String(y).slice(2)}`;
}

/**
 * Single-series vertical bar chart (one hue, no legend: the title names the series).
 * Thin bars, rounded top, recessive baseline, value on hover/focus, the max value labelled directly.
 */
export function BarChart({
  title,
  data,
  value,
  format = (v) => String(v),
}: {
  title: string;
  data: MonthStats[];
  value: (m: MonthStats) => number;
  format?: (v: number) => string;
}) {
  const values = data.map(value);
  const max = Math.max(...values, 0);
  const maxIndex = max > 0 ? values.lastIndexOf(max) : -1;

  return (
    <figure className="rounded-3xl border border-copper/20 bg-card p-5">
      <figcaption className="font-serif text-lg">{title}</figcaption>
      <div className="mt-6 flex h-40 items-end gap-3 border-b border-brown/20 px-1" role="img" aria-label={`${title} : ${data.map((d, i) => `${monthLabel(d.month)} ${format(values[i])}`).join(", ")}`}>
        {data.map((d, i) => {
          const v = values[i];
          const h = max > 0 ? Math.max(v > 0 ? 4 : 0, (v / max) * 100) : 0;
          return (
            <div key={d.month} className="group relative flex h-full flex-1 flex-col justify-end">
              {i === maxIndex && (
                <span className="mb-1 text-center text-[11px] font-semibold text-brown">{format(v)}</span>
              )}
              <div
                tabIndex={0}
                className="mx-auto w-full max-w-10 rounded-t-[4px] bg-terracotta outline-none transition-opacity hover:opacity-80 focus:opacity-80"
                style={{ height: `${h}%`, minHeight: v > 0 ? 4 : 0 }}
                aria-label={`${monthLabel(d.month)} : ${format(v)}`}
              />
              {/* tooltip */}
              <span className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-brown px-2 py-1 text-xs text-ivory shadow group-hover:block group-focus-within:block">
                {monthLabel(d.month)} · {format(v)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3 px-1 text-center text-[11px] text-brown/60">
        {data.map((d) => (
          <span key={d.month} className="flex-1">{monthLabel(d.month)}</span>
        ))}
      </div>
    </figure>
  );
}

/** Same data as a table (accessible alternative to the charts). */
export function HistoryTable({ data }: { data: MonthStats[] }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-copper/20 bg-card">
      <table className="w-full min-w-[520px] text-sm">
        <caption className="p-4 text-left font-serif text-lg">Historique mensuel</caption>
        <thead>
          <tr className="border-b border-copper/20 text-left text-xs uppercase tracking-wider text-brown/60">
            <th scope="col" className="px-4 py-2">Mois</th>
            <th scope="col" className="px-4 py-2 text-right">Chiffre d&apos;affaires</th>
            <th scope="col" className="px-4 py-2 text-right">Commandes</th>
            <th scope="col" className="px-4 py-2 text-right">Devis reçus</th>
            <th scope="col" className="px-4 py-2 text-right">Devis acceptés</th>
          </tr>
        </thead>
        <tbody>
          {[...data].reverse().map((d) => (
            <tr key={d.month} className="border-b border-copper/10 last:border-0">
              <th scope="row" className="px-4 py-2 text-left font-normal">{monthLabel(d.month)}</th>
              <td className="px-4 py-2 text-right tabular-nums">{formatEUR(d.revenueCents)}</td>
              <td className="px-4 py-2 text-right tabular-nums">{d.orders}</td>
              <td className="px-4 py-2 text-right tabular-nums">{d.quotes}</td>
              <td className="px-4 py-2 text-right tabular-nums">{d.acceptedQuotes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
