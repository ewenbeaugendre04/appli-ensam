// Cache de l'application pour l'ouvrir même sans réseau (les données sont gardées par app.js)
const CACHE = "appli-ensam-v52";
const CACHE_CDN = "appli-ensam-cdn-1"; // Python, KaTeX : gardés entre les versions (gros fichiers)
const FICHIERS = ["./", "index.html", "style.css", "app.js", "ecarts.js", "ecarts-clic.js", "ecarts-choix.js", "ecarts-infos.js", "groupes.js", "revision.js", "python.js", "maths.js", "formule.js", "entreprise.js", "flash.js", "deck.js", "py-worker.js", "py/simu.py", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== CACHE_CDN).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // KaTeX et Python (Pyodide) : cache d'abord, pour marcher hors ligne
  if (url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const c = res.clone(); caches.open(CACHE_CDN).then((x) => x.put(e.request, c)); return res; })));
    return;
  }
  if (url.origin !== location.origin || url.pathname.includes("/cal/")) return;
  // Réseau d'abord (mises à jour immédiates), cache si hors ligne. « no-cache » : toujours revalider, sinon les 10 min
  // de cache de GitHub Pages mélangent anciens et nouveaux fichiers.
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache" }).then((r) => { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
