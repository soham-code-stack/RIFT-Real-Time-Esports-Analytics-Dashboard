const express = require("express");
const Parser = require("rss-parser");

const router = express.Router();

// Free public RSS feeds from esports/gaming outlets — no API key or signup
// needed. If one feed is down or blocks us, the others still load.
// Override with a comma-separated NEWS_FEEDS env var if you want different sources.
const DEFAULT_FEEDS = [
  { source: "Dot Esports", url: "https://dotesports.com/feed" },
  { source: "ESTNN", url: "https://estnn.com/feed" },
  { source: "Esports Insider", url: "https://esportsinsider.com/feed" },
  { source: "Traxion", url: "https://traxion.gg/feed" },
];

function getFeeds() {
  if (!process.env.NEWS_FEEDS) return DEFAULT_FEEDS;
  return process.env.NEWS_FEEDS.split(",")
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url) => ({ source: new URL(url).hostname.replace(/^www\./, ""), url }));
}

const parser = new Parser({
  timeout: 8000,
  headers: { "User-Agent": "Mozilla/5.0 (compatible; RIFT-Dashboard/1.0)" },
});

// 15-minute cache so we don't hit the feeds on every dashboard load.
let cache = { data: null, expiresAt: 0 };
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_ITEMS = 12;

async function fetchAllFeeds(feeds) {
  const results = await Promise.allSettled(
    feeds.map(async ({ source, url }) => {
      const feed = await parser.parseURL(url);
      return feed.items.slice(0, 8).map((item) => ({
        title: (item.title || "").trim(),
        link: item.link,
        source,
        publishedAt: item.isoDate || item.pubDate || null,
      }));
    })
  );

  return results
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value)
    .filter((item) => item.title && /^https?:\/\//.test(item.link || ""))
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
    .slice(0, MAX_ITEMS);
}

// GET /api/news — latest esports/gaming headlines from the feeds above.
router.get("/", async (req, res) => {
  if (cache.data && Date.now() < cache.expiresAt) return res.json(cache.data);

  try {
    const items = await fetchAllFeeds(getFeeds());
    if (items.length === 0) {
      return res.status(502).json({ message: "News sources are unavailable right now. Try again in a few minutes." });
    }
    cache = { data: items, expiresAt: Date.now() + CACHE_TTL_MS };
    res.json(items);
  } catch (err) {
    res.status(502).json({ message: "Could not load news right now." });
  }
});

module.exports = router;
module.exports.fetchAllFeeds = fetchAllFeeds;
