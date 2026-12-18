import { useEffect, useRef, useState } from "react";
import { Radio } from "lucide-react";
import api from "../api/axios.js";
import { pusherClient, TICKER_CHANNEL } from "../api/pusher.js";

// How long the initial snapshot request has to take before we assume the
// backend is asleep (free-tier hosting) and warming up, rather than just
// being slow on a normal request.
const WAKE_UP_THRESHOLD_MS = 4000;

export default function LiveTicker() {
  const [matches, setMatches] = useState([]);
  const [events, setEvents] = useState([]);
  const [wakingUp, setWakingUp] = useState(false);
  const [loadError, setLoadError] = useState("");
  const wakeTimerRef = useRef(null);

  // 1. Fetch the current snapshot once on load (this is what wakes a
  //    sleeping backend, if it's asleep). Show a disclaimer if it's taking
  //    a while.
  useEffect(() => {
    let cancelled = false;

    wakeTimerRef.current = setTimeout(() => {
      if (!cancelled) setWakingUp(true);
    }, WAKE_UP_THRESHOLD_MS);

    api
      .get("/ticker/snapshot")
      .then(({ data }) => {
        if (!cancelled) setMatches(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Could not reach the live ticker right now.");
      })
      .finally(() => {
        if (!cancelled) {
          clearTimeout(wakeTimerRef.current);
          setWakingUp(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(wakeTimerRef.current);
    };
  }, []);

  // 2. Subscribe to Pusher for live updates after that.
  useEffect(() => {
    if (!pusherClient) return;

    const channel = pusherClient.subscribe(TICKER_CHANNEL);

    channel.bind("snapshot", (snapshot) => setMatches(snapshot));
    channel.bind("match_update", ({ match, event }) => {
      setMatches((prev) => prev.map((m) => (m.id === match.id ? match : m)));
      setEvents((prev) => [{ ...event, id: `${event.matchId}-${event.timestamp}` }, ...prev].slice(0, 8));
    });

    return () => {
      channel.unbind_all();
      pusherClient.unsubscribe(TICKER_CHANNEL);
    };
  }, []);

  const connected = Boolean(pusherClient);
  const doubledMatches = [...matches, ...matches]; // duplicate for seamless marquee loop

  return (
    <div className="glass rounded-2xl overflow-hidden">
      {wakingUp && (
        <div className="px-4 py-2 text-xs bg-draw/10 border-b border-draw/30 text-draw">
          The backend runs on a free hosting tier that goes to sleep when idle — it can take up to
          a minute to wake up on the first visit after a quiet period. Live scores will start
          streaming in as soon as it's ready.
        </div>
      )}

      {!connected && !wakingUp && (
        <div className="px-4 py-2 text-xs bg-loss/10 border-b border-loss/30 text-loss">
          Live ticker isn't configured yet — add your Pusher keys to a frontend .env file (see
          README-SETUP.md).
        </div>
      )}

      <div className="flex items-center justify-between px-4 pt-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-ink-muted">
          <Radio size={14} className={connected ? "text-cyan" : "text-loss"} />
          <span
            className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-win" : "bg-loss"}`}
            aria-hidden="true"
          />
          {connected ? "Live tournament feed" : "Ticker offline"}
        </div>
      </div>

      <div className="relative py-3 mt-2 border-y border-line overflow-hidden">
        {loadError && <p className="text-center text-sm text-loss py-2">{loadError}</p>}
        {!loadError && matches.length === 0 ? (
          <p className="text-center text-sm text-ink-muted py-2">Waiting for live matches...</p>
        ) : (
          <div className="flex w-max ticker-track">
            {doubledMatches.map((m, i) => (
              <div
                key={`${m.id}-${i}`}
                className="flex items-center gap-3 px-6 border-r border-line whitespace-nowrap"
              >
                <span className="text-xs px-2 py-0.5 rounded bg-violet-soft text-violet font-medium">
                  {m.game}
                </span>
                <span className="font-display font-600">{m.teamA}</span>
                <span className="text-cyan font-display text-lg font-700">{m.scoreA}</span>
                <span className="text-ink-muted">-</span>
                <span className="text-cyan font-display text-lg font-700">{m.scoreB}</span>
                <span className="font-display font-600">{m.teamB}</span>
                {m.status === "finished" && (
                  <span className="text-xs text-ink-muted uppercase">Final</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ul className="px-4 py-3 space-y-2 max-h-40 overflow-y-auto">
        {events.length === 0 && <li className="text-sm text-ink-muted">Events will appear here as they happen.</li>}
        {events.map((e) => (
          <li key={e.id} className="text-sm flex items-baseline gap-2">
            <span className="text-ink-muted text-xs shrink-0">
              {new Date(e.timestamp).toLocaleTimeString()}
            </span>
            <span>
              <span className="font-semibold text-cyan">{e.team}</span> {e.description}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
