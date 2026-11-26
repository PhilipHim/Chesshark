// Offline support. Pages are network-first so deploys show up right away;
// hashed build files, the engine and puzzle data are cache-first.
const VERSION = "chesshark-v1";
const PRECACHE = [
  "/",
  "/play",
  "/puzzles",
  "/learn",
  "/engine/stockfish-19-lite-single.js",
  "/engine/stockfish-19-lite-single.wasm",
  "/puzzles/index.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const cacheFirst = async (req) => {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) (await caches.open(VERSION)).put(req, res.clone());
  return res;
};

const networkFirst = async (req) => {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(VERSION)).put(req, res.clone());
    return res;
  } catch {
    const cached = (await caches.match(req)) || (req.mode === "navigate" ? await caches.match("/") : undefined);
    if (cached) return cached;
    throw new Error("offline");
  }
};

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/engine/") ||
    url.pathname.startsWith("/puzzles/")
  ) {
    event.respondWith(cacheFirst(req));
    return;
  }
  event.respondWith(networkFirst(req));
});
