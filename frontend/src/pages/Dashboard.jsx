import { useCallback, useEffect, useState } from "react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import LiveTicker from "../components/LiveTicker.jsx";
import StatSummary from "../components/StatSummary.jsx";
import { KDTrendChart, WinRateDonut } from "../components/StatsCharts.jsx";
import MatchLogForm from "../components/MatchLogForm.jsx";
import MatchHistoryTable from "../components/MatchHistoryTable.jsx";
import TrendingGames from "../components/TrendingGames.jsx";
import InsightsPanel from "../components/InsightsPanel.jsx";
import AutoInsights from "../components/AutoInsights.jsx";
import WhatIfSimulator from "../components/WhatIfSimulator.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [matches, setMatches] = useState([]);
  const [insights, setInsights] = useState(null);
  const [autoInsights, setAutoInsights] = useState(null);
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setLoadError("");
      const [statsRes, matchesRes, insightsRes, autoInsightsRes] = await Promise.all([
        api.get("/matches/stats"),
        api.get("/matches"),
        api.get("/matches/insights"),
        api.get("/matches/auto-insights"),
      ]);
      setStats(statsRes.data);
      setMatches(matchesRes.data);
      setInsights(insightsRes.data);
      setAutoInsights(autoInsightsRes.data);
    } catch (err) {
      setLoadError(err?.response?.data?.message || "Could not load your dashboard data right now.");
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-700">
          Welcome back, <span className="text-cyan">{user?.gamerTag || user?.username}</span>
        </h1>
        <p className="text-ink-muted text-sm mt-1">Here's what's live right now — and how you've been performing.</p>
      </div>

      {loadError && (
        <p className="text-sm text-loss bg-loss/10 border border-loss/30 rounded-md px-3 py-2">{loadError}</p>
      )}

      <LiveTicker />

      <StatSummary stats={stats} />

      {/* Bento grid: charts + insights laid out with varied spans instead of
          a uniform row of equal-size cards. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <KDTrendChart timeline={stats?.timeline || []} />
        <WinRateDonut wins={stats?.wins || 0} losses={stats?.losses || 0} draws={stats?.draws || 0} />
      </div>

      {insights && <InsightsPanel insights={insights} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AutoInsights autoInsights={autoInsights} />
        <WhatIfSimulator />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <MatchLogForm onLogged={refresh} />
        <div className="lg:col-span-2">
          <MatchHistoryTable matches={matches} onChanged={refresh} />
        </div>
      </div>

      <TrendingGames />
    </div>
  );
}
