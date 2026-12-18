const express = require("express");
const axios = require("axios");

const router = express.Router();

// --- Twitch OAuth token (IGDB authenticates through Twitch) ---
// Cached in memory and refreshed only once it's about to expire, so we're
// not hitting the token endpoint on every request.
let tokenCache = { accessToken: null, expiresAt: 0 };

async function getAccessToken() {
  if (tokenCache.accessToken && Date.now() < tokenCache.expiresAt) {
    return tokenCache.accessToken;
  }

  const { data } = await axios.post("https://id.twitch.tv/oauth2/token", null, {
    params: {
      client_id: process.env.TWITCH_CLIENT_ID,
      client_secret: process.env.TWITCH_CLIENT_SECRET,
      grant_type: "client_credentials",
    },
    timeout: 8000,
  });

  tokenCache = {
    accessToken: data.access_token,
    // refresh 5 minutes before it actually expires, to be safe
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  };

  return tokenCache.accessToken;
}

// --- Trending games cache (10 minutes) ---
let cache = { data: null, expiresAt: 0 };
const CACHE_TTL_MS = 10 * 60 * 1000;

function toCoverUrl(covers) {
  const url = covers?.[0]?.url;
  if (!url) return null;
  // IGDB returns protocol-relative, thumbnail-sized URLs by default —
  // upgrade to a bigger size and add the scheme.
  return `https:${url.replace("t_thumb", "t_cover_big")}`;
}

// GET /api/games/trending — most-talked-about games released this year,
// used to populate the "Trending Games" section of the dashboard.
router.get("/trending", async (req, res) => {
  const { TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET } = process.env;

  if (
    !TWITCH_CLIENT_ID ||
    !TWITCH_CLIENT_SECRET ||
    TWITCH_CLIENT_ID === "your_twitch_client_id_here"
  ) {
    return res.status(503).json({
      message:
        "TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET are not set in backend/.env. Create a free app at https://dev.twitch.tv/console/apps to get these (IGDB authenticates through Twitch), then restart the server.",
    });
  }

  if (cache.data && Date.now() < cache.expiresAt) {
    return res.json(cache.data);
  }

  try {
    const accessToken = await getAccessToken();

    const now = Math.floor(Date.now() / 1000);
    const yearAgo = now - 365 * 24 * 60 * 60;

    // Apicalypse query: games released in the last year, with a cover,
    // ordered by how much attention they've gotten.
    const query = `
      fields name, slug, first_release_date, rating, aggregated_rating, cover.url, genres.name, platforms.name;
      where first_release_date >= ${yearAgo} & first_release_date <= ${now} & cover != null;
      sort total_rating_count desc;
      limit 12;
    `;

    const response = await axios.post("https://api.igdb.com/v4/games", query, {
      headers: {
        "Client-ID": TWITCH_CLIENT_ID,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "text/plain",
      },
      timeout: 8000,
    });

    const games = response.data.map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
      released: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString().slice(0, 10) : null,
      rating: g.rating ? Number((g.rating / 20).toFixed(1)) : null, // IGDB is 0-100, scale to 0-5 like before
      metacritic: g.aggregated_rating ? Math.round(g.aggregated_rating) : null,
      background: toCoverUrl(g.cover ? [g.cover] : null),
      genres: (g.genres || []).map((genre) => genre.name),
      platforms: (g.platforms || []).map((p) => p.name),
    }));

    cache = { data: games, expiresAt: Date.now() + CACHE_TTL_MS };
    res.json(games);
  } catch (err) {
    res.status(502).json({
      message: "Could not fetch trending games from IGDB right now.",
      error: err.response?.data || err.message,
    });
  }
});

module.exports = router;
