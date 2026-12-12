// 2_정산서앱 휴대폰 보기 — 대표님 PC가 정산서앱 화면(SMCT현장정산앱.html)을 다시 읽을 때마다 여기로 올린다 (2026-12-07 박이사)
// 올리기: POST /api/settle/upload  (머리 x-sync-key = JS_SYNC_KEY, 본문 = HTML)  → R2 JSR2 'settle/latest.html'
// 보기: /ceo/settle (대표님 휴대폰 문자인증 기기만, functions/ceo/_middleware.js 가 막음)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
function same(a, b) { a = String(a || ""); b = String(b || ""); if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export async function onRequest({ request: req, env, params }) {
  const path = [].concat(params.route || []);
  if (path.length !== 1) return J({ ok: false, err: "없는 주소" }, 404);   // 박상무 검토: 뒤에 붙은 경로 허용 안 함
  if (!env.JSR2 || !env.JS_SYNC_KEY) return J({ ok: false, err: "서버 설정 없음" }, 503);
  if (!same(req.headers.get("x-sync-key"), env.JS_SYNC_KEY)) return J({ ok: false, err: "키가 맞지 않습니다" }, 403);
  // 2026-12-08: 휴대폰에서 누른 고치기·확인·결재 우체통(/ceo/settle-req) — PC가 가져가고(queue) 결과를 돌려준다(done)
  if (path[0] === "queue" && req.method === "GET") {
    const l = await env.JSR2.list({ prefix: "settle/req/", limit: 20 });
    const out = [];
    let size = 0;   // 올린 파일이 큰 요청은 한 번에 조금씩(작업 메모리 한도)
    for (const o of l.objects) { if (out.length && size + o.size > 15e6) break; const b = await env.JSR2.get(o.key); if (b) { out.push(await b.json()); size += o.size; } }
    return J({ ok: true, list: out });
  }
  if (path[0] === "done" && req.method === "POST") {
    const d = await req.json().catch(() => ({}));
    if (!/^[0-9a-z]{8,40}$/.test(d.id || "")) return J({ ok: false, err: "번호 오류" }, 400);
    const q0 = await env.JSR2.get(`settle/req/${d.id}.json`);
    const who = q0 ? ((await q0.json().catch(() => ({}))).who || "ceo") : (d.who === "acct" ? "acct" : "ceo");   // 2026-12-09: 결과는 요청한 쪽만 읽게
    await env.JSR2.put(`settle/res/${d.id}.json`, JSON.stringify({ who, code: d.code | 0, res: d.res || {}, at: new Date().toISOString() }), { httpMetadata: { contentType: "application/json" } });
    await env.JSR2.delete(`settle/req/${d.id}.json`);
    return J({ ok: true });
  }
  // 2026-12-09: 거래처 서류(사업자등록증·계약서) 보기용 — PC가 올리고 /ceo/settle-doc·/acct/settle-doc 에서만 보임. 통장사본은 PC가 안 올림
  if (path[0] === "doc" && req.method === "POST") {
    const id = req.headers.get("x-doc-id") || "";
    if (!/^[0-9a-f]{24}$/.test(id)) return J({ ok: false, err: "번호 오류" }, 400);
    const ct = req.headers.get("x-ctype") || "application/octet-stream";
    if (!/^(application\/pdf|image\/(jpeg|png|gif|webp|heic|tiff|bmp)|application\/octet-stream)$/.test(ct)) return J({ ok: false, err: "형식 오류" }, 400);
    const b = await req.arrayBuffer();
    if (b.byteLength < 10 || b.byteLength > 15e6) return J({ ok: false, err: "크기 오류" }, 400);
    await env.JSR2.put(`settle/docs/${id}`, b, { httpMetadata: { contentType: ct }, customMetadata: { name: (req.headers.get("x-name") || "").slice(0, 200) } });
    return J({ ok: true, id });
  }
  if (path[0] !== "upload" || req.method !== "POST") return J({ ok: false, err: "없는 주소" }, 404);
  // 2026-12-12 대표님 "바로 반응되게": PC가 압축(gzip)해서 올리면 7MB → 1MB 안팎이라 빨리 올라옴 — 여기서 풀어서 저장
  let html;
  try { html = req.headers.get("x-gz") === "1" ? await new Response(req.body.pipeThrough(new DecompressionStream("gzip"))).text() : await req.text(); }
  catch { return J({ ok: false, err: "압축 풀기 실패" }, 400); }
  if (html.length < 1000 || html.length > 20e6 || !/2_정산서앱/.test(html)) return J({ ok: false, err: "정산서앱 화면이 아닙니다" }, 400);
  const at = req.headers.get("x-built-at") || "";
  const view = req.headers.get("x-view") === "acct" ? "acct" : "latest";   // 2026-12-09: 경리 보기 화면은 따로
  await env.JSR2.put(`settle/${view}.html`, html, { httpMetadata: { contentType: "text/html; charset=utf-8" }, customMetadata: { builtAt: at, up: new Date().toISOString() } });
  return J({ ok: true, size: html.length, builtAt: at, view });
}
