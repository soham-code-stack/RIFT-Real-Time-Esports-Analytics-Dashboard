import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function TrendingGames() {
  const [games, setGames] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/games/trending")
      .then(({ data }) => {
        if (!cancelled) setGames(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.response?.data?.message || "Could not load trending games.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="font-display text-lg font-600 mb-3">Trending Games</h3>

      {loading && <p className="text-sm text-ink-muted">Loading...</p>}
      {error && <p className="text-sm text-ink-muted">{error}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {games.map((g) => (
            <a
              key={g.id}
              href={`https://www.igdb.com/games/${g.slug}`}
              target="_blank"
              rel="noreferrer"
              className="group rounded-lg overflow-hidden border border-line hover:border-cyan/50 transition-colors"
            >
              <div
                className="h-24 bg-cover bg-center"
                style={{ backgroundImage: g.background ? `url(${g.background})` : undefined }}
              />
              <div className="p-2">
                <p className="text-sm font-medium truncate group-hover:text-cyan transition-colors">{g.name}</p>
                <p className="text-xs text-ink-muted">{g.rating ? `★ ${g.rating}` : "No rating yet"}</p>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
