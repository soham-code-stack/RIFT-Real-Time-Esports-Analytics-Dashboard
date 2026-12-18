import api from "../api/axios.js";

const RESULT_STYLES = {
  win: "text-win bg-win/10",
  loss: "text-loss bg-loss/10",
  draw: "text-draw bg-draw/10",
};

export default function MatchHistoryTable({ matches, onChanged }) {
  async function handleDelete(id) {
    await api.delete(`/matches/${id}`);
    onChanged?.();
  }

  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="font-display text-lg font-600 mb-3">Match History</h3>

      {matches.length === 0 ? (
        <p className="text-sm text-ink-muted">No matches logged yet — add your first one on the left.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-ink-muted border-b border-line">
                <th className="py-2 pr-3">Game</th>
                <th className="py-2 pr-3">Opponent</th>
                <th className="py-2 pr-3">Result</th>
                <th className="py-2 pr-3">K / D / A</th>
                <th className="py-2 pr-3">K/D</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3"></th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m._id} className="border-b border-line/60 last:border-0">
                  <td className="py-2 pr-3">{m.game}</td>
                  <td className="py-2 pr-3 text-ink-muted">{m.opponent || "—"}</td>
                  <td className="py-2 pr-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${RESULT_STYLES[m.result]}`}>
                      {m.result}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    {m.kills} / {m.deaths} / {m.assists}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-cyan">{m.kd}</td>
                  <td className="py-2 pr-3 text-ink-muted">{new Date(m.playedAt).toLocaleDateString()}</td>
                  <td className="py-2 pr-3">
                    <button
                      onClick={() => handleDelete(m._id)}
                      className="focus-ring text-xs text-ink-muted hover:text-loss transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
