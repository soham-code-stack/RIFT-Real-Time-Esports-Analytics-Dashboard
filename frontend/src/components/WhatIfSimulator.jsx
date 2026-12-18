import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import api from "../api/axios.js";

export default function WhatIfSimulator() {
  const [stopAfter, setStopAfter] = useState(2);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get(`/matches/what-if?stopAfter=${stopAfter}`)
      .then(({ data }) => {
        if (!cancelled) setResult(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stopAfter]);

  const improved = result?.available && result.simulatedWinRate > result.actualWinRate;
  const worse = result?.available && result.simulatedWinRate < result.actualWinRate;

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <FlaskConical size={18} className="text-violet" />
        <h3 className="font-display text-lg font-600">What-If Simulator</h3>
      </div>
      <p className="text-xs text-ink-muted mt-0.5">
        Replays your match history under one rule: stop playing for the day after a losing streak.
      </p>

      <div className="mt-4 flex items-center gap-2 text-sm">
        <span className="text-ink-muted">Stop after</span>
        <select
          value={stopAfter}
          onChange={(e) => setStopAfter(Number(e.target.value))}
          className="focus-ring bg-surface border border-line rounded-md px-2 py-1 text-sm"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n} loss{n > 1 ? "es" : ""}
            </option>
          ))}
        </select>
        <span className="text-ink-muted">in a row</span>
      </div>

      {loading ? (
        <p className="text-sm text-ink-muted mt-4">Calculating...</p>
      ) : !result?.available ? (
        <p className="text-sm text-ink-muted mt-4">{result?.reason}</p>
      ) : (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-line px-3 py-3">
              <p className="text-xs text-ink-muted">Your actual win rate</p>
              <p className="font-display text-2xl font-700 mt-1">{result.actualWinRate}%</p>
            </div>
            <div className="rounded-lg border border-line px-3 py-3">
              <p className="text-xs text-ink-muted">Simulated win rate</p>
              <p
                className={`font-display text-2xl font-700 mt-1 ${
                  improved ? "text-win" : worse ? "text-loss" : "text-ink"
                }`}
              >
                {result.simulatedWinRate}%
              </p>
            </div>
          </div>
          <p className="text-xs text-ink-muted mt-3">
            {result.matchesSkipped === 0
              ? "You never hit that losing streak in your logged history, so nothing changes."
              : `This rule would have skipped ${result.matchesSkipped} match${result.matchesSkipped === 1 ? "" : "es"} out of ${result.matchesConsidered} logged.`}
          </p>
        </div>
      )}
    </div>
  );
}
