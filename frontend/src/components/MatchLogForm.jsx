import { useState } from "react";
import api from "../api/axios.js";

const initialForm = {
  game: "",
  opponent: "",
  result: "win",
  kills: "",
  deaths: "",
  assists: "",
  resourceFarm: "",
};

export default function MatchLogForm({ onLogged }) {
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.post("/matches", {
        ...form,
        kills: Number(form.kills),
        deaths: Number(form.deaths),
        assists: Number(form.assists) || 0,
        resourceFarm: Number(form.resourceFarm) || 0,
      });
      setForm(initialForm);
      onLogged?.();
    } catch (err) {
      setError(err?.response?.data?.message || "Could not save that match.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-5 space-y-4">
      <h3 className="font-display text-lg font-600">Log a match</h3>

      {error && <p className="text-sm text-loss">{error}</p>}

      <div className="grid grid-cols-2 gap-3">
        <TextInput label="Game" value={form.game} onChange={update("game")} required placeholder="Valorant" />
        <TextInput label="Opponent" value={form.opponent} onChange={update("opponent")} placeholder="Rival Team" />

        <div className="space-y-1">
          <label className="text-xs uppercase tracking-wide text-ink-muted">Result</label>
          <select
            className="focus-ring w-full bg-surface border border-line rounded-md px-3 py-2 text-sm"
            value={form.result}
            onChange={update("result")}
          >
            <option value="win">Win</option>
            <option value="loss">Loss</option>
            <option value="draw">Draw</option>
          </select>
        </div>

        <TextInput label="Kills" type="number" min="0" value={form.kills} onChange={update("kills")} required />
        <TextInput label="Deaths" type="number" min="0" value={form.deaths} onChange={update("deaths")} required />
        <TextInput label="Assists" type="number" min="0" value={form.assists} onChange={update("assists")} />
        <TextInput
          label="Farm / Economy"
          type="number"
          min="0"
          value={form.resourceFarm}
          onChange={update("resourceFarm")}
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="focus-ring w-full py-2.5 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save match"}
      </button>
    </form>
  );
}

function TextInput({ label, ...props }) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase tracking-wide text-ink-muted">{label}</label>
      <input className="focus-ring w-full bg-surface border border-line rounded-md px-3 py-2 text-sm" {...props} />
    </div>
  );
}
