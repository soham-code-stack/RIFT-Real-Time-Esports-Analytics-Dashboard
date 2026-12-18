const TREND_LABEL = {
  up: { text: "Trending up", color: "text-win" },
  down: { text: "Trending down", color: "text-loss" },
  flat: { text: "Steady", color: "text-ink-muted" },
};

export default function InsightsPanel({ insights }) {
  if (!insights) return null;

  const { formIndex, tiltDetection } = insights;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <FormIndexCard formIndex={formIndex} />
      <TiltDetectionCard tiltDetection={tiltDetection} />
    </div>
  );
}

function FormIndexCard({ formIndex }) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="font-display text-lg font-600">Form Index</h3>
      <p className="text-xs text-ink-muted mt-0.5">
        A single 0-100 score blending your recent win rate and K/D, weighted so your most recent
        matches count more — a quick read on whether you're hot or cold right now.
      </p>

      {!formIndex.available ? (
        <p className="text-sm text-ink-muted mt-4">{formIndex.reason}</p>
      ) : (
        <div className="mt-4 flex items-end gap-4">
          <span className="font-display text-5xl font-700 text-cyan">{formIndex.score}</span>
          <div className="pb-1.5">
            <p className={`text-sm font-semibold ${TREND_LABEL[formIndex.trend].color}`}>
              {TREND_LABEL[formIndex.trend].text}
            </p>
            <p className="text-xs text-ink-muted">Based on your last {formIndex.matchesConsidered} matches</p>
          </div>
        </div>
      )}
    </div>
  );
}

function TiltDetectionCard({ tiltDetection }) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="font-display text-lg font-600">Tilt Detection</h3>
      <p className="text-xs text-ink-muted mt-0.5">
        Compares how you play right after a 2-loss streak against your normal baseline.
      </p>

      {!tiltDetection.available ? (
        <p className="text-sm text-ink-muted mt-4">{tiltDetection.reason}</p>
      ) : (
        <div className="mt-4 space-y-3">
          <p className={`text-sm font-semibold ${tiltDetection.isTilting ? "text-loss" : "text-win"}`}>
            {tiltDetection.isTilting
              ? "You tend to play worse right after a losing streak."
              : "No significant tilt pattern detected — you hold steady after losses."}
          </p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <Stat label="K/D after 2 losses" value={tiltDetection.afterLossesKD} delta={`${tiltDetection.kdDeltaPct > 0 ? "+" : ""}${tiltDetection.kdDeltaPct}%`} bad={tiltDetection.kdDeltaPct < 0} />
            <Stat label="Baseline K/D" value={tiltDetection.baselineKD} />
            <Stat
              label="Win rate after 2 losses"
              value={`${tiltDetection.afterLossesWinRate}%`}
              delta={`${tiltDetection.winRateDeltaPts > 0 ? "+" : ""}${tiltDetection.winRateDeltaPts}pt`}
              bad={tiltDetection.winRateDeltaPts < 0}
            />
            <Stat label="Baseline win rate" value={`${tiltDetection.baselineWinRate}%`} />
          </div>

          <p className="text-xs text-ink-muted">Based on {tiltDetection.sampleSize} post-losing-streak matches.</p>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, delta, bad }) {
  return (
    <div className="rounded-lg border border-line px-3 py-2">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="font-display text-lg font-600">
        {value}
        {delta && <span className={`text-xs ml-1.5 font-normal ${bad ? "text-loss" : "text-win"}`}>{delta}</span>}
      </p>
    </div>
  );
}
