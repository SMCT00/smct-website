// /ceo/settle-req — 휴대폰 보기에서 누른 '고치기·확인·결재'를 사무실 PC 2_정산서앱으로 넘기는 우체통 (2026-12-08 박이사)
// 입장은 _middleware.js(대표님 휴대폰 문자인증)가 먼저 막는다. 돈을 옮기는 기능은 없다 — PC 앱의 수정 기록 API로만 간다.
// POST {path, body}  → R2 settle/req/<id>.json 에 넣음 → PC 문자중계 프로그램이 가져가 처리 → settle/res/<id>.json
// GET ?id=<id>       → 처리 결과 {done, code, res}
// GET ?ver=1         → 지금 올라와 있는 화면의 올린 시각(새 화면이 왔는지 확인용)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const PATHS = new Set(["/api/day", "/api/jipum/works", "/api/jreq/set", "/api/fix", "/api/fix/undo", "/api/fix/repin", "/api/works/ack", "/api/works/alert", "/api/approve", "/api/refresh", "/api/vendor/meta", "/api/upload", "/api/card/site", "/api/card/vat", "/api/vendor/req", "/api/payfix", "/api/fix/review", "/api/equip/ack", "/api/close/run", "/api/draft", "/api/jipum/sheet", "/api/close/approve", "/api/mark"]);   // 2026-12-27 확인 표시·신고 달력 표시(PC 문자중계는 이미 받음)
const ID = /^[0-9a-z]{8,40}$/;

export async function reqGet(req, env, who) {
  if (!env.JSR2) return J({ ok: false, err: "서버 설정 없음" }, 503);
  const u = new URL(req.url);
  if (u.searchParams.get("ver")) {
    const h = await env.JSR2.head(who === "acct" ? "settle/acct.html" : "settle/latest.html");
    return J({ ok: true, up: h ? (h.customMetadata || {}).up || "" : "", builtAt: h ? (h.customMetadata || {}).builtAt || "" : "" });
  }
  const id = u.searchParams.get("id") || "";
  if (!ID.test(id)) return J({ ok: false, err: "번호 오류" }, 400);
  const o = await env.JSR2.get(`settle/res/${id}.json`);
  if (!o) return J({ ok: true, done: false });
  const r = await o.json();
  if ((r.who || "ceo") !== who) return J({ ok: false, err: "번호 오류" }, 404);   // 2026-12-09: 경리 보기는 대표님 요청 결과를 못 읽음
  return J(Object.assign({ ok: true, done: true }, r));
}

export async function reqPost(req, env, who, name = "") {
  if (!env.JSR2) return J({ ok: false, err: "서버 설정 없음" }, 503);
  const org = req.headers.get("origin");
  if (org && org !== new URL(req.url).origin) return J({ ok: false, err: "이 화면에서만" }, 403);
  if (!(req.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) return J({ ok: false, err: "JSON 요청만" }, 415);
  const t = await req.text();
  if (t.length > 14e6) return J({ ok: false, err: "파일이 너무 큽니다(10MB까지)" }, 413);
  let d; try { d = JSON.parse(t); } catch { return J({ ok: false, err: "형식 오류" }, 400); }
  if (t.length > 200000 && d && d.path !== "/api/upload") return J({ ok: false, err: "요청이 너무 큽니다" }, 413);
  if (!d || !PATHS.has(d.path) || typeof d.body !== "object" || !d.body) return J({ ok: false, err: "휴대폰에서 할 수 없는 기능입니다" }, 400);
  const id = Date.now().toString(36) + crypto.getRandomValues(new Uint32Array(2)).reduce((a, x) => a + x.toString(36), "");
  await env.JSR2.put(`settle/req/${id}.json`, JSON.stringify({ id, who, name, path: d.path, body: d.body, at: new Date().toISOString() }), { httpMetadata: { contentType: "application/json" } });
  return J({ ok: true, id });
}
export const onRequestGet = ({ request, env }) => reqGet(request, env, "ceo");
export const onRequestPost = ({ request, env }) => reqPost(request, env, "ceo");
