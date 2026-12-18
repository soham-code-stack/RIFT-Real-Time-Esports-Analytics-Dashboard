import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ emailOrUsername: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form.emailOrUsername, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not log in. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] grid place-items-center px-4">
      <form onSubmit={handleSubmit} className="glass rounded-2xl p-8 w-full max-w-sm space-y-5">
        <div>
          <h1 className="font-display text-3xl font-semibold">Welcome back</h1>
          <p className="text-ink-muted text-sm mt-1">Log in to see your live stats.</p>
        </div>

        {error && (
          <p className="text-sm text-loss bg-loss/10 border border-loss/30 rounded-md px-3 py-2">{error}</p>
        )}

        <div className="space-y-1">
          <label className="text-xs uppercase tracking-wide text-ink-muted">Email or username</label>
          <input
            className="focus-ring w-full bg-surface border border-line rounded-md px-3 py-2 text-sm"
            value={form.emailOrUsername}
            onChange={(e) => setForm({ ...form, emailOrUsername: e.target.value })}
            placeholder="demoPlayer"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs uppercase tracking-wide text-ink-muted">Password</label>
          <input
            type="password"
            className="focus-ring w-full bg-surface border border-line rounded-md px-3 py-2 text-sm"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
            required
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="focus-ring w-full py-2.5 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition disabled:opacity-60"
        >
          {busy ? "Logging in..." : "Log in"}
        </button>

        <p className="text-sm text-ink-muted text-center">
          New here?{" "}
          <Link to="/register" className="text-cyan hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
