// SMCT 수퍼앱(대표 전용) 로그인 서버 — 홈페이지(Cloudflare Pages) 안에서 돈다
// 필요한 설정(Pages → 설정 → 변수 및 비밀, 모두 "암호화(Secret)"로):
//   CEO_PASS      : 대표님 비밀번호 (대표님이 직접 입력 · 8자 이상 권장)
//   CEO_SECRET    : 로그인 표 서명용 비밀값 (아무 긴 글자 40자 이상)
//   SUPER_APP_URL : 수퍼앱 주소 (예: claude.ai 아티팩트 주소) — 공개 파일에는 이 주소가 없다
// 선택: JSDB(D1, 현장경비 앱과 같은 것) 연결 시 5회 틀리면 15분 잠금이 서버에 기록된다.
// 원칙: 비번이 맞아야만 수퍼앱 주소를 알려 준다. 쿠키는 HttpOnly·Secure, 30일.

const enc = new TextEncoder();
const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const DAYS = 30, MAXFAIL = 5, LOCKMIN = 15;
const memFail = { n: 0, until: 0 }; // D1 없을 때 임시(서버 인스턴스별)

async function hmac(secret, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}
async function sameText(a, b, secret) { // 길이·시간 차이로 비번이 새지 않도록 HMAC끼리 비교
  const [x, y] = [await hmac(secret, "p:" + a), await hmac(secret, "p:" + b)];
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0 && x.length === y.length;
}
async function makeToken(env) {
  const p = b64u(enc.encode(JSON.stringify({ who: "ceo", exp: Date.now() + DAYS * 86400e3, v: await verOf(env) })));
  return p + "." + (await hmac(env.CEO_SECRET, p));
}
async function verOf(env) { return (await hmac(env.CEO_SECRET, "ver:" + env.CEO_PASS)).slice(0, 10); } // 비번을 바꾸면 기존 로그인 모두 풀림
async function readToken(env, req) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)smct_ceo=([^;]+)/);
  if (!m) return false;
  const [p, s] = m[1].split(".");
  if (!p || !s || (await hmac(env.CEO_SECRET, p)) !== s) return false;
  try { const o = JSON.parse(new TextDecoder().decode(fromB64u(p))); return o.who === "ceo" && o.exp > Date.now() && o.v === (await verOf(env)); } catch { return false; }
}
const cookie = (v, age) => `smct_ceo=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;

async function failState(env) {
  if (!env.JSDB) return memFail;
  await env.JSDB.prepare("CREATE TABLE IF NOT EXISTS ceo_guard(k TEXT PRIMARY KEY, n INTEGER, until INTEGER)").run();
  const r = await env.JSDB.prepare("SELECT n, until FROM ceo_guard WHERE k='login'").first();
  return r ? { n: r.n, until: r.until } : { n: 0, until: 0 };
}
async function saveFail(env, st) {
  if (!env.JSDB) { memFail.n = st.n; memFail.until = st.until; return; }
  await env.JSDB.prepare("INSERT INTO ceo_guard(k,n,until) VALUES('login',?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until").bind(st.n, st.until).run();
}

export async function onRequest(ctx) {
  const { request: req, env, params } = ctx;
  const r0 = (Array.isArray(params.route) ? params.route : [params.route || ""]).filter(Boolean)[0] || "";
  if (!env.CEO_PASS || !env.CEO_SECRET || !env.SUPER_APP_URL) return J({ ok: false, err: "서버 설정(CEO_PASS·CEO_SECRET·SUPER_APP_URL)이 아직 없습니다" }, 503);
  const m = req.method;

  // 로그인
  if (r0 === "login" && m === "POST") {
    const st = await failState(env);
    if (st.until > Date.now()) return J({ ok: false, err: `비밀번호를 ${MAXFAIL}번 틀려 잠겼습니다. ${Math.ceil((st.until - Date.now()) / 60000)}분 뒤 다시 하세요` }, 429);
    let pw = "";
    try { pw = String((await req.json()).pw || ""); } catch {}
    if (pw && (await sameText(pw, env.CEO_PASS, env.CEO_SECRET))) {
      await saveFail(env, { n: 0, until: 0 });
      return J({ ok: true }, 200, { "set-cookie": cookie(await makeToken(env), DAYS * 86400) });
    }
    st.n += 1; if (st.n >= MAXFAIL) { st.until = Date.now() + LOCKMIN * 60000; st.n = 0; }
    await saveFail(env, st);
    await new Promise((r) => setTimeout(r, 800));
    return J({ ok: false, err: st.until > Date.now() ? `${MAXFAIL}번 틀려 ${LOCKMIN}분 잠겼습니다` : `비밀번호가 맞지 않습니다 (남은 기회 ${MAXFAIL - st.n}번)` }, 401);
  }
  // 로그인 상태
  if (r0 === "me" && m === "GET") return J({ ok: await readToken(env, req) });
  // 로그아웃
  if (r0 === "logout" && m === "POST") return J({ ok: true }, 200, { "set-cookie": cookie("x", 0) });
  // 수퍼앱 열기 — 로그인한 경우에만 실제 주소로 보낸다
  if (r0 === "go" && m === "GET") {
    if (!(await readToken(env, req))) return Response.redirect(new URL("/ceo/", req.url).toString(), 302);
    return new Response(null, { status: 302, headers: { location: env.SUPER_APP_URL, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  }
  return J({ ok: false, err: "없는 주소" }, 404);
}
