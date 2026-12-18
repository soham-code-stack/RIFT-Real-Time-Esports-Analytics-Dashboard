import Pusher from "pusher-js";

const PUSHER_KEY = import.meta.env.VITE_PUSHER_KEY;
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER;

// Pusher's client "key" (not the secret) is meant to be public — it only
// allows subscribing/receiving, not broadcasting, so it's safe to ship in
// the frontend bundle same as any other public API key.
export const pusherClient =
  PUSHER_KEY && PUSHER_CLUSTER
    ? new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER })
    : null;

export const TICKER_CHANNEL = "ticker-channel";
