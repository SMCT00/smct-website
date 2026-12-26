// SMCT 현장경비 — 화면은 휴대폰에 저장해 두고 누르는 즉시 연다(새 화면은 뒤에서 받아 둠). 숫자·사진은 항상 서버에서 받는다
const V = "smct-gyeongbi-app-261226a";
const HOME = "/jeongsan/";
const FIXED = ["/gate/smct-logo.png", "/icons/expense/icon-192.png", "/icons/expense/favicon-32.png"]; // 바뀌지 않는 그림
// 인증 전에는 /jeongsan/ 이 인증 화면으로 넘어간다 → 넘어간 응답은 저장하지 않는다
const good = (r) => r && r.ok && !r.redirected && r.type === "basic";
async function refresh() {
  const r = await fetch(HOME, { credentials: "same-origin", cache: "no-cache", redirect: "manual" });
  if (!good(r)) return;
  const c = await caches.open(V), old = await c.match(HOME);
  const a = old ? await old.text() : "", b = await r.clone().text();
  await c.put(HOME, r);
  if (a && a !== b) (await self.clients.matchAll({ type: "window" })).forEach((w) => w.postMessage("new-screen"));
}
self.addEventListener("install", (e) => { e.waitUntil((async () => {
  const c = await caches.open(V);
  await Promise.all(FIXED.map((u) => c.add(u).catch(() => {})));
  await refresh().catch(() => {});
  await self.skipWaiting();
})()); });
self.addEventListener("activate", (e) => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("smct-gyeongbi") && k !== V) await caches.delete(k);
  await self.clients.claim();
})()); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate" && (u.pathname === HOME || u.pathname === HOME + "index.html")) {
    e.respondWith((async () => {
      const hit = await caches.match(HOME, { cacheName: V });
      if (hit) { e.waitUntil(refresh().catch(() => {})); return hit; }
      const r = await fetch(e.request);
      if (good(r)) { const k = r.clone(); e.waitUntil(caches.open(V).then((c) => c.put(HOME, k))); }
      return r;
    })());
    return;
  }
  if (FIXED.includes(u.pathname)) e.respondWith(caches.match(u.pathname, { cacheName: V }).then((r) => r || fetch(e.request)));
});
