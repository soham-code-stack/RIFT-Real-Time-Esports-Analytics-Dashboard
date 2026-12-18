import { Swords, Percent, Crosshair } from "lucide-react";

const CARDS = [
  { key: "totalMatches", label: "Matches Logged", icon: Swords },
  { key: "winRate", label: "Win Rate", suffix: "%", icon: Percent },
  { key: "overallKD", label: "Overall K/D", icon: Crosshair },
];

export default function StatSummary({ stats }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      {CARDS.map((c) => (
        <div key={c.key} className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-ink-muted">{c.label}</p>
            <c.icon size={16} className="text-cyan/70" />
          </div>
          <p className="font-display text-4xl font-700 text-ink mt-1">
            {stats ? stats[c.key] : "–"}
            {stats && c.suffix ? c.suffix : ""}
          </p>
        </div>
      ))}
    </div>
  );
}
