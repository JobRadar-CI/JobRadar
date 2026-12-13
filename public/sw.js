// JobRadar service worker (Lot 1): makes the app installable.
// Offline caching of saved jobs and the latest CV comes in Lot 9.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
