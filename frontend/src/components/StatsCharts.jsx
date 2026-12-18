import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const GRID_COLOR = "rgba(255,255,255,0.08)";
const TEXT_COLOR = "#8A93A6";

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <div className={`glass rounded-2xl p-5 ${className}`}>
      <h3 className="font-display text-lg font-600 text-ink">{title}</h3>
      {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
      <div className="mt-3 h-64">{children}</div>
    </div>
  );
}

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg px-3 py-2 text-xs">
      <p className="text-ink-muted mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <span className="font-semibold">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

// Kills vs deaths over the player's match timeline.
export function KDTrendChart({ timeline }) {
  const data = timeline.map((m, i) => ({
    match: `#${i + 1}`,
    Kills: m.kills,
    Deaths: m.deaths,
  }));

  return (
    <ChartCard title="Kills vs Deaths" subtitle="Across your logged match history" className="lg:col-span-2">
      {data.length === 0 ? (
        <EmptyState />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="match" stroke={TEXT_COLOR} fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke={TEXT_COLOR} fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={<TooltipCard />} />
            <Legend wrapperStyle={{ fontSize: 12, color: TEXT_COLOR }} />
            <Line type="monotone" dataKey="Kills" stroke="#7B7FFF" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Deaths" stroke="#F2555A" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

// Win / loss / draw breakdown as a donut.
export function WinRateDonut({ wins, losses, draws }) {
  const data = [
    { name: "Wins", value: wins, color: "#3DD68C" },
    { name: "Losses", value: losses, color: "#F2555A" },
    { name: "Draws", value: draws, color: "#F2B807" },
  ].filter((d) => d.value > 0);

  return (
    <ChartCard title="Match Outcomes" subtitle="Win / loss / draw split">
      {data.length === 0 ? (
        <EmptyState />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={3}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} stroke="none" />
              ))}
            </Pie>
            <Tooltip content={<TooltipCard />} />
            <Legend wrapperStyle={{ fontSize: 12, color: TEXT_COLOR }} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

function EmptyState() {
  return (
    <div className="h-full grid place-items-center text-sm text-ink-muted text-center px-4">
      Log a few matches below and this chart fills in automatically.
    </div>
  );
}
