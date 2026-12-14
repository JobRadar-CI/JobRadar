// JobRadar service worker (CLAUDE.md §14), written by hand: no build step.
// - Static files (scripts, styles, fonts, icons): cache first, they never change.
// - Pages: network first; without network, the offline page (/hors-ligne) is shown.
//   It reads the saved offers and the last CV from IndexedDB on the phone.
// - Web Push: shows the notification and opens the right screen when it is touched.
// No signed-in page is ever stored here: personal data lives only in IndexedDB,
// which is cleared at sign-out.

const VERSION = "v3";
const STATIC_CACHE = `jobradar-static-${VERSION}`;
const OFFLINE_URL = "/hors-ligne";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/manifest.webmanifest"];

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/brand/") ||
  /\.(?:woff2?|png|svg|ico|webp|avif)$/.test(url.pathname);

/** Stores the offline page and every script/style it needs. */
async function cacheOfflinePage() {
  const cache = await caches.open(STATIC_CACHE);
  const response = await fetch(OFFLINE_URL, { cache: "no-store" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(OFFLINE_URL, response);
  const assets = new Set(
    [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(
      (m) => m[1],
    ),
  );
  await Promise.all(
    [...assets].map((asset) =>
      cache
        .match(asset)
        .then((hit) => hit || cache.add(asset).catch(() => undefined)),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE.filter((u) => u !== OFFLINE_URL));
      await cacheOfflinePage().catch(() => undefined);
      // First install: start at once. Updates wait for « Mettre à jour » (M14),
      // so a page never switches version in the middle of an action.
      if (!self.registration.active) await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith("jobradar-") && n !== STATIC_CACHE)
          .map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

// The app asks for a refresh of the offline page after each deployment.
self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") {
    self.skipWaiting();
    return;
  }
  if (event.data === "refresh-offline")
    event.waitUntil(cacheOfflinePage().catch(() => undefined));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match(OFFLINE_URL)) || Response.error();
      }),
    );
    return;
  }

  if (isStatic(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" ? data.title : "JobRadar";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-monochrome-512.png",
      tag: typeof data.tag === "string" ? data.tag : undefined,
      lang: "fr",
      data: { url: typeof data.url === "string" ? data.url : "/accueil" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Only screens of JobRadar itself can be opened from a notification.
  const raw = event.notification.data && event.notification.data.url;
  const target = new URL(
    typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//")
      ? raw
      : "/accueil",
    self.location.origin,
  );
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windows) {
        if (new URL(client.url).origin === target.origin && "focus" in client) {
          await client.focus();
          return client.navigate(target.href);
        }
      }
      return self.clients.openWindow(target.href);
    })(),
  );
});
