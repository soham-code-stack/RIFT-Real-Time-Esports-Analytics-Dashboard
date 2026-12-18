import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const initialForm = { username: "", email: "", password: "", gamerTag: "", mainGame: "" };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not create your account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] grid place-items-center px-4 py-8">
      <form onSubmit={handleSubmit} className="glass rounded-2xl p-8 w-full max-w-sm space-y-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Create your profile</h1>
          <p className="text-ink-muted text-sm mt-1">Track your stats across every match.</p>
        </div>

        {error && (
          <p className="text-sm text-loss bg-loss/10 border border-loss/30 rounded-md px-3 py-2">{error}</p>
        )}

        <Field label="Username" value={form.username} onChange={update("username")} required />
        <Field label="Email" type="email" value={form.email} onChange={update("email")} required />
        <Field
          label="Password"
          type="password"
          value={form.password}
          onChange={update("password")}
          required
          placeholder="At least 6 characters"
        />
        <Field
          label="Gamer tag (optional)"
          value={form.gamerTag}
          onChange={update("gamerTag")}
          placeholder="Shadow#1234"
        />
        <Field
          label="Main game (optional)"
          value={form.mainGame}
          onChange={update("mainGame")}
          placeholder="Valorant"
        />

        <button
          type="submit"
          disabled={busy}
          className="focus-ring w-full py-2.5 rounded-md bg-violet text-white font-semibold hover:brightness-110 transition disabled:opacity-60"
        >
          {busy ? "Creating account..." : "Create account"}
        </button>

        <p className="text-sm text-ink-muted text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-cyan hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

function Field({ label, ...inputProps }) {
  return (
    <div className="space-y-1">
      <label className="text-xs uppercase tracking-wide text-ink-muted">{label}</label>
      <input
        className="focus-ring w-full bg-surface border border-line rounded-md px-3 py-2 text-sm"
        {...inputProps}
      />
    </div>
  );
}
