// 2_정산서앱 휴대폰 보기 — 대표님 PC가 정산서앱 화면(SMCT현장정산앱.html)을 다시 읽을 때마다 여기로 올린다 (2026-12-07 박이사)
// 올리기: POST /api/settle/upload  (머리 x-sync-key = JS_SYNC_KEY, 본문 = HTML)  → R2 JSR2 'settle/latest.html'
// 보기: /ceo/settle (대표님 휴대폰 문자인증 기기만, functions/ceo/_middleware.js 가 막음)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
function same(a, b) { a = String(a || ""); b = String(b || ""); if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export async function onRequest({ request: req, env, params }) {
  const path = [].concat(params.route || []);
  if (path[0] !== "upload" || req.method !== "POST") return J({ ok: false, err: "없는 주소" }, 404);
  if (!env.JSR2 || !env.JS_SYNC_KEY) return J({ ok: false, err: "서버 설정 없음" }, 503);
  if (!same(req.headers.get("x-sync-key"), env.JS_SYNC_KEY)) return J({ ok: false, err: "키가 맞지 않습니다" }, 403);
  const html = await req.text();
  if (html.length < 1000 || html.length > 20e6 || !/2_정산서앱/.test(html)) return J({ ok: false, err: "정산서앱 화면이 아닙니다" }, 400);
  const at = req.headers.get("x-built-at") || "";
  await env.JSR2.put("settle/latest.html", html, { httpMetadata: { contentType: "text/html; charset=utf-8" }, customMetadata: { builtAt: at, up: new Date().toISOString() } });
  return J({ ok: true, size: html.length, builtAt: at });
}
