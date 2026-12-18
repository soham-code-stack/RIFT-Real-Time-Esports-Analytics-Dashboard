import { Link } from "react-router-dom";
import {
  LineChart,
  Radio,
  Gamepad2,
  Gauge,
  FlaskConical,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const FEATURES = [
  {
    icon: Gauge,
    title: "Form Index",
    description:
      "A single 0-100 score blending your recency-weighted win rate and K/D — see whether you're hot or cold right now, at a glance.",
    span: "lg:col-span-2",
  },
  {
    icon: FlaskConical,
    title: "Tilt Detection",
    description: "Compares how you play right after a losing streak against your normal baseline.",
    span: "",
  },
  {
    icon: Sparkles,
    title: "Auto Insights",
    description: "Plain-language patterns mined from your matches — late-night win rate, best game, streaks, and more.",
    span: "",
  },
  {
    icon: LineChart,
    title: "What-If Simulator",
    description: "\"If I stopped after 2 losses, my win rate would be X instead of Y\" — replayed from your real history.",
    span: "lg:col-span-2",
  },
  {
    icon: Radio,
    title: "Live Tournament Feed",
    description: "A running scoreboard and play-by-play ticker, streamed in real time.",
    span: "",
  },
  {
    icon: Gamepad2,
    title: "Trending Games",
    description: "Real, current game data pulled from a live third-party gaming API.",
    span: "",
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="relative overflow-hidden">
      {/* Ambient radial orbs */}
      <div className="orb bg-orb-primary w-[500px] h-[500px] -top-40 -left-40" />
      <div className="orb bg-orb-secondary w-[420px] h-[420px] top-20 -right-32" />

      {/* Hero */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wide text-cyan bg-cyan-soft border border-cyan/20 rounded-full px-3 py-1">
          <Sparkles size={12} /> Real-time esports analytics
        </span>

        <h1 className="font-display text-5xl sm:text-6xl font-700 mt-6 leading-tight">
          Know your game — not just your stats.
        </h1>

        <p className="text-ink-muted text-lg mt-5 max-w-2xl mx-auto">
          RIFT tracks your matches and turns them into insight — a Form Index that reads your
          current momentum, Tilt Detection that catches when a losing streak is costing you more
          than the loss itself, and a live tournament feed running in the background.
        </p>

        <div className="flex items-center justify-center gap-3 mt-8">
          {user ? (
            <Link
              to="/dashboard"
              className="focus-ring inline-flex items-center gap-2 px-6 py-3 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition"
            >
              Go to your dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                className="focus-ring inline-flex items-center gap-2 px-6 py-3 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition"
              >
                Get started free <ArrowRight size={16} />
              </Link>
              <Link
                to="/login"
                className="focus-ring px-6 py-3 rounded-md border border-line hover:border-cyan/50 transition-colors"
              >
                Log in
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Bento feature grid */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pb-24">
        <h2 className="font-display text-2xl font-600 text-center mb-8">
          Everything on one dashboard — no tab-switching between trackers.
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className={`glass rounded-2xl p-6 hover:border-cyan/30 transition-colors ${feature.span}`}
            >
              <feature.icon size={22} className="text-cyan" strokeWidth={1.75} />
              <h3 className="font-display text-lg font-600 mt-3">{feature.title}</h3>
              <p className="text-sm text-ink-muted mt-1.5">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      {!user && (
        <section className="relative z-10 max-w-3xl mx-auto px-6 pb-24 text-center">
          <div className="glass rounded-2xl p-8">
            <h2 className="font-display text-2xl font-600">Ready to see your Form Index?</h2>
            <p className="text-ink-muted text-sm mt-2">
              Free account, takes under a minute — no game connection required to start logging matches.
            </p>
            <Link
              to="/register"
              className="focus-ring inline-flex items-center gap-2 mt-5 px-6 py-3 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition"
            >
              Create your account <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
