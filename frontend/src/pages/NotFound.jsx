import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-64px)] grid place-items-center px-4 text-center relative overflow-hidden">
      <div className="orb bg-orb-primary w-[420px] h-[420px] -top-32 -left-32" />
      <div className="orb bg-orb-secondary w-[360px] h-[360px] bottom-0 right-0" />

      <div className="relative z-10 glass rounded-2xl p-10 max-w-md">
        <Compass className="mx-auto mb-4 text-cyan" size={40} strokeWidth={1.5} />
        <p className="font-display text-6xl font-700 text-cyan">404</p>
        <h1 className="font-display text-xl font-600 mt-2">This page doesn't exist</h1>
        <p className="text-ink-muted text-sm mt-2">
          The link might be broken, or the page may have moved — let's get you back on track.
        </p>
        <Link
          to="/"
          className="focus-ring inline-block mt-6 px-5 py-2.5 rounded-md bg-cyan text-void font-semibold hover:brightness-110 transition"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
