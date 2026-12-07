// SMCT 현장경비 — 화면만 저장해 두고(빨리 열기), 숫자·사진은 항상 서버에서 새로 받는다
const V = "smct-gyeongbi-rev06-gate3-logo";
const SHELL = ["/jeongsan/", "/jeongsan/index.html", "/jeongsan/install.html","/jeongsan/manifest.webmanifest", "/jeongsan/icon-192.png", "/jeongsan/icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("smct-gyeongbi") && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/")) return; // 서버 자료는 저장하지 않음
  if (!u.pathname.startsWith("/jeongsan/")) return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(V).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match("/jeongsan/"))));
});
