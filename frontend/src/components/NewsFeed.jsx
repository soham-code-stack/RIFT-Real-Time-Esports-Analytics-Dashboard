import { useEffect, useState } from "react";
import { Newspaper, ExternalLink } from "lucide-react";
import api from "../api/axios.js";

function timeAgo(dateString) {
  if (!dateString) return "";
  const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function NewsFeed() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [wakingUp, setWakingUp] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Free hosting puts the backend to sleep when idle; if this request is slow, say why.
    const wakeTimer = setTimeout(() => {
      if (!cancelled) setWakingUp(true);
    }, 4000);
    api
      .get("/news")
      .then(({ data }) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.response?.data?.message || "Could not load news right now.");
      })
      .finally(() => {
        clearTimeout(wakeTimer);
        if (!cancelled) {
          setLoading(false);
          setWakingUp(false);
        }
      });
    return () => {
      cancelled = true;
      clearTimeout(wakeTimer);
    };
  }, []);

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <Newspaper size={18} className="text-cyan" />
        <h3 className="font-display text-lg font-600">Esports &amp; Gaming News</h3>
      </div>
      <p className="text-xs text-ink-muted mt-0.5">
        Real headlines from esports outlets — updated every 15 minutes. Click one to read it on the source site.
      </p>

      {loading && <p className="text-sm text-ink-muted mt-4">Loading headlines...</p>}
      {wakingUp && (
        <p className="mt-3 text-xs bg-draw/10 border border-draw/30 text-draw rounded-md px-3 py-2">
          The backend runs on a free hosting tier that sleeps when idle, so the first visit after a quiet
          period can take up to a minute to wake up. Everything loads normally after that.
        </p>
      )}
      {error && <p className="text-sm text-ink-muted mt-4">{error}</p>}

      {!loading && !error && (
        <ul className="mt-3 divide-y divide-line max-h-80 overflow-y-auto pr-1">
          {items.map((item) => (
            <li key={item.link}>
              <a
                href={item.link}
                target="_blank"
                rel="noreferrer"
                className="group flex items-start justify-between gap-3 py-2.5"
              >
                <span className="text-sm group-hover:text-cyan transition-colors">{item.title}</span>
                <span className="shrink-0 flex items-center gap-1.5 text-xs text-ink-muted">
                  {item.source} · {timeAgo(item.publishedAt)}
                  <ExternalLink size={12} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
