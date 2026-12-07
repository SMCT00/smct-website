// SMCT 앱 입장 문자인증(Rev02, 2026-12-06) — 홈페이지(Cloudflare Pages) 안에서 돈다
// 흐름: 휴대폰 번호 입력 → 대표님 휴대폰으로 6자리 코드 문자 → 대표님께 코드를 받아 입력 → 그 휴대폰만 입장(180일)
// 대상: 3_현장경비앱(현장경비앱 /jeongsan/·/api/jeongsan/) · 1_슈퍼앱(/ceo/·/api/ceo/, 대표님 번호만 + 대표 비번)
// Rev02 바뀐 점(대표님 답 2026-12-06):
//   ① 정산앱은 문자코드만으로 입장 — 직원번호+비번 화면 없음. 인증한 휴대폰 번호 = 등록된 직원 계정으로 자동 로그인
//   ② 정산앱 허용 번호 = 경비앱 직원명단(staff)에 휴대폰 번호가 등록된 직원만(전권 4명 + 직원). 대표님 번호는 CEO_STAFF_NO(기본 1001)
//      명단에 없는 번호는 문자를 보내지 않고 막는다(문자비 낭비·모르는 사람 차단)
//   ③ 문자 발송 기본값 = 시험 모드(실제 발송 안 함, 화면에 '시험 코드' 표시). 문자업체 가입 후 GATE_SMS_LIVE=1 을 넣어야 실제 발송
//   ④ 코드는 대표님 휴대폰 한 곳(CEO_PHONE)으로만 간다
// 필요한 설정(Pages → 설정 → 변수 및 비밀, 모두 "암호화"):
//   GATE_SECRET  : 입장표 서명용 비밀값(아무 긴 글자 40자 이상)
//   CEO_PHONE    : 대표님 휴대폰 번호(코드 문자를 받는 번호, 예 01012345678)
//   SOLAPI_KEY · SOLAPI_SECRET : 문자 발송 업체(솔라피) API 키
//   SMS_FROM     : 문자 보내는 번호(솔라피에 사전 등록한 회사 번호)
//   JSDB         : D1 연결(현장경비 앱과 같은 것) — 인증코드·승인 기기 기록
//   JS_SECRET    : 경비앱 로그인 토큰 서명값(경비앱과 같은 값) — 문자인증 뒤 자동 로그인에 씀
//   (선택) CEO_STAFF_NO : 대표님 경비앱 직원번호(기본 1001)
//   GATE_SMS_LIVE=1 : 실제 문자 발송. 없으면 시험 모드(gate_outbox 표에만 적고 화면에 시험 코드 표시) ← 지금은 이 상태
// 원칙: 코드는 대표님 휴대폰으로만 간다. 코드 10분, 5번 틀리면 무효, 번호당 30분에 3번까지 요청.

const enc = new TextEncoder();
const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const kstStr = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 19).replace("T", " ");

export const APPS = {
  jeongsan: { name: "현장경비앱", short: "현장경비앱", home: "/jeongsan/install.html", prefix: ["/jeongsan/"] },
  ceo: { name: "슈퍼앱(대표 전용)", short: "슈퍼앱", home: "/ceo/", prefix: ["/ceo/"], ceoOnly: true },
};
const CODE_MIN = 10, MAX_TRY = 5, DAYS = 180;
const PHONE_LIMIT = 3, PHONE_WIN = 30;   // 같은 번호: 30분에 3번
const IP_LIMIT = 6, IP_WIN = 30;         // 같은 인터넷 주소: 30분에 6번
const ALL_LIMIT = 30;                    // 전체: 1시간에 30통(문자비 폭탄 방지)

export const normPhone = (p) => String(p || "").replace(/[^0-9]/g, "");
const okPhone = (p) => /^01[016789][0-9]{7,8}$/.test(p);
const showPhone = (p) => p.length === 11 ? `${p.slice(0, 3)}-${p.slice(3, 7)}-${p.slice(7)}` : p;

async function hmacRaw(secret, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(data));
}
const hmac = async (secret, data) => b64u(await hmacRaw(secret, data));
function sameStr(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

let ready = false;
async function init(db) {
  if (ready) return;
  for (const q of [
    `CREATE TABLE IF NOT EXISTS gate_codes(id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL, app TEXT NOT NULL, name TEXT, code_hash TEXT NOT NULL, exp INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, ip TEXT, created INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS gate_codes_p ON gate_codes(phone, app, created)`,
    `CREATE TABLE IF NOT EXISTS gate_devices(id TEXT PRIMARY KEY, phone TEXT NOT NULL, name TEXT, app TEXT NOT NULL, created TEXT, last_seen TEXT, revoked INTEGER NOT NULL DEFAULT 0, ua TEXT)`,
    `CREATE TABLE IF NOT EXISTS gate_outbox(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, to_phone TEXT, text TEXT, via TEXT, ok INTEGER)`,
    // Rev04: 대표님 PC 문자중계 대기열(솔라피 문자 키는 고정 IP에서만 쓸 수 있어 Cloudflare가 직접 못 보냄)
    `CREATE TABLE IF NOT EXISTS gate_relay(id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER NOT NULL, to_phone TEXT, text TEXT, status TEXT NOT NULL DEFAULT 'wait', tries INTEGER NOT NULL DEFAULT 0, done_at TEXT, err TEXT)`,
    `CREATE TABLE IF NOT EXISTS gate_meta(k TEXT PRIMARY KEY, v TEXT)`,
    // 경비앱과 같은 직원표(없을 때만 만듦 — 경비앱 서버와 같은 정의)
    `CREATE TABLE IF NOT EXISTS staff(no TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'staff', pin_salt TEXT, pin_hash TEXT, active INTEGER NOT NULL DEFAULT 1, created TEXT, fails INTEGER NOT NULL DEFAULT 0, lock_until TEXT)`,
  ]) await db.prepare(q).run();
  // Rev02: 직원 휴대폰 번호 칸, 기기 ↔ 직원번호 칸 (이미 있으면 건너뜀)
  for (const q of ["ALTER TABLE staff ADD COLUMN phone TEXT", "ALTER TABLE staff ADD COLUMN title TEXT", "ALTER TABLE gate_devices ADD COLUMN staff_no TEXT"]) { try { await db.prepare(q).run(); } catch {} }
  ready = true;
}
async function logChange(db, who, act, detail) { // 현장경비 앱의 변경기록(매일 드롭박스 저장)에 같이 남긴다 — 표가 없으면 건너뜀
  try { await db.prepare("INSERT INTO logs(at,day,who,act,detail) VALUES(?,?,?,?,?)").bind(kstStr(), kstStr().slice(0, 10), who, act, detail).run(); } catch {}
}

// ───── 문자 보내기(솔라피). 실패해도 코드는 저장되지 않게 호출한 쪽에서 처리
export const smsRelay = (env) => String(env.GATE_SMS_RELAY || "") === "1"; // Rev04: 대표님 PC가 솔라피로 대신 보냄
export const smsLive = (env) => String(env.GATE_SMS_LIVE || "") === "1" || smsRelay(env);
const RELAY_DEAD_SEC = 120; // PC가 2분 넘게 안 오면 꺼진 것으로 본다
async function sendSMS(env, db, text) {
  const to = normPhone(env.CEO_PHONE);
  if (!smsLive(env)) { // 시험 모드(기본) — 실제 문자는 안 보낸다
    await db.prepare("INSERT INTO gate_outbox(at,to_phone,text,via,ok) VALUES(?,?,?,?,1)").bind(kstStr(), to, text.replace(/\d{6}/, "******"), "시험(발송 안 함)").run();
    return { ok: true, test: true };
  }
  if (smsRelay(env)) { // Rev04: 대기열에 넣으면 대표님 PC(문자중계)가 몇 초 안에 가져가 보낸다
    const last = await db.prepare("SELECT v FROM gate_meta WHERE k='relay_seen'").first();
    if (!last || Date.now() - Number(last.v) > RELAY_DEAD_SEC * 1000) {
      await db.prepare("INSERT INTO gate_outbox(at,to_phone,text,via,ok) VALUES(?,?,?,?,0)").bind(kstStr(), to, text.replace(/\d{6}/, "******"), "PC중계 꺼짐").run();
      return { ok: false, err: "문자중계 PC가 꺼져 있습니다" };
    }
    await db.prepare("INSERT INTO gate_relay(created,to_phone,text) VALUES(?,?,?)").bind(Date.now(), to, text).run();
    await db.prepare("INSERT INTO gate_outbox(at,to_phone,text,via,ok) VALUES(?,?,?,?,1)").bind(kstStr(), to, text.replace(/\d{6}/, "******"), "PC중계(대기열)").run();
    return { ok: true };
  }
  if (!env.SOLAPI_KEY || !env.SOLAPI_SECRET || !env.SMS_FROM) return { ok: false, err: "문자 발송 설정(SOLAPI_KEY·SOLAPI_SECRET·SMS_FROM)이 없습니다" };
  const date = new Date().toISOString();
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const sig = hex(await hmacRaw(env.SOLAPI_SECRET, date + salt));
  let ok = false, err = "";
  try {
    const r = await fetch("https://api.solapi.com/messages/v4/send", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `HMAC-SHA256 apiKey=${env.SOLAPI_KEY}, date=${date}, salt=${salt}, signature=${sig}` },
      body: JSON.stringify({ message: { to, from: normPhone(env.SMS_FROM), text } }),
    });
    ok = r.ok; if (!ok) err = `문자 업체 응답 ${r.status}`;
  } catch (e) { err = "문자 업체 연결 실패"; }
  await db.prepare("INSERT INTO gate_outbox(at,to_phone,text,via,ok) VALUES(?,?,?,?,?)").bind(kstStr(), to, text.replace(/\d{6}/, "******"), "솔라피", ok ? 1 : 0).run();
  return ok ? { ok } : { ok, err };
}

// ───── 입장표(쿠키)
const cookieName = (app) => "smct_gate_" + app;
const setCookie = (app, v, age) => `${cookieName(app)}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
async function makePass(env, app, dev) {
  const p = b64u(enc.encode(JSON.stringify({ d: dev, a: app, exp: Date.now() + DAYS * 86400e3 })));
  return p + "." + (await hmac(env.GATE_SECRET, "gate:" + p));
}
// ───── 정산앱 직원 찾기·경비앱 토큰(경비앱 서버와 같은 형식: {no,exp} + HMAC(JS_SECRET), 30일)
const ceoStaffNo = (env) => String(env.CEO_STAFF_NO || "1001");
export async function staffByPhone(env, db, phone) {
  if (!phone) return null;
  let s = await db.prepare("SELECT * FROM staff WHERE phone=? AND active=1 ORDER BY no LIMIT 1").bind(phone).first();
  if (!s && phone === normPhone(env.CEO_PHONE)) s = await db.prepare("SELECT * FROM staff WHERE no=? AND active=1").bind(ceoStaffNo(env)).first();
  return s || null;
}
async function appToken(env, no) {
  const p = b64u(enc.encode(JSON.stringify({ no, exp: Date.now() + 30 * 86400e3 })));
  return p + "." + (await hmac(env.JS_SECRET, p));
}
const pubStaff = (s) => ({ no: s.no, name: s.name, role: s.role, active: !!s.active });
function tokenNo(req) { // 경비앱 토큰의 직원번호(서명 확인은 경비앱 서버가 한다 — 여기선 기기 주인과 같은지만 본다)
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || new URL(req.url).searchParams.get("t") || "";
  const p = t.split(".")[0]; if (!p) return null;
  try { return String(JSON.parse(new TextDecoder().decode(fromB64u(p))).no || ""); } catch { return ""; }
}

// 이 요청이 해당 앱에 입장 승인된 휴대폰인지 — 승인 기기 정보 또는 null
export async function checkPass(env, req, app, touch = false) {
  if (!env.GATE_SECRET || !env.JSDB) return null;
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + cookieName(app) + "=([^;]+)"));
  if (!m) return null;
  const [p, s] = m[1].split(".");
  if (!p || !s || !sameStr(await hmac(env.GATE_SECRET, "gate:" + p), s)) return null;
  let o; try { o = JSON.parse(new TextDecoder().decode(fromB64u(p))); } catch { return null; }
  if (o.a !== app || !(o.exp > Date.now())) return null;
  await init(env.JSDB);
  const d = await env.JSDB.prepare("SELECT * FROM gate_devices WHERE id=?").bind(o.d).first();
  if (!d || d.revoked || d.app !== app) return null;
  if (APPS[app].ceoOnly && d.phone !== normPhone(env.CEO_PHONE)) return null; // 대표님 번호가 바뀌면 자동 무효
  if (app === "jeongsan") { // Rev02: 직원이 삭제(비활성)되거나 번호가 바뀌면 그 휴대폰은 자동 무효
    const s = await staffByPhone(env, env.JSDB, d.phone);
    if (!s || (d.staff_no && s.no !== d.staff_no)) return null;
    d.staff = s;
  }
  if (touch && (d.last_seen || "").slice(0, 10) !== kstStr().slice(0, 10)) await env.JSDB.prepare("UPDATE gate_devices SET last_seen=? WHERE id=?").bind(kstStr(), d.id).run();
  return d;
}
export const gateReady = (env) => !!(env.GATE_SECRET && env.JSDB && env.CEO_PHONE && env.JS_SECRET);

// ───── 앱 앞문(미들웨어)에서 쓰는 공통 처리
const OPEN_FILES = /\.(png|jpg|svg|ico|webmanifest)$|\/sw\.js$/i; // 설치 아이콘·매니페스트는 쿠키 없이 받아 가므로 열어 둔다(내용 없음)
export function gateFor(app, { api = false, skip = [], block = [], ownToken = false } = {}) {
  return async (ctx) => {
    const { request: req, env } = ctx;
    const u = new URL(req.url);
    if (!api && OPEN_FILES.test(u.pathname)) return ctx.next();
    if (skip.some((s) => u.pathname.startsWith(s))) return ctx.next();
    if (!gateReady(env)) {
      if (api) return J({ ok: false, gate: true, err: "입장 인증 설정 전입니다(관리자 확인 필요)" }, 503);
      return new Response(PAGE_503, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }
    const d = await checkPass(env, req, app, !api);
    if (d) {
      if (block.some((s) => u.pathname.startsWith(s))) return J({ ok: false, err: "정산앱은 휴대폰 문자인증으로 자동 로그인됩니다(직원번호·비번 없음)" }, 403);
      if (ownToken && d.staff) { // 이 휴대폰 주인의 계정으로만 쓸 수 있다(남의 토큰 사용 차단)
        const no = tokenNo(req);
        if (no !== null && no !== d.staff.no) return J({ ok: false, err: "이 휴대폰에 등록된 직원 계정이 아닙니다. 앱을 다시 열어 주세요" }, 401);
      }
      return ctx.next();
    }
    if (api) return J({ ok: false, gate: true, err: "휴대폰 입장 인증이 필요합니다. 앱을 다시 열어 주세요" }, 401);
    const next = u.pathname + u.search;
    return new Response(null, { status: 302, headers: { location: `/gate/?app=${app}&next=${encodeURIComponent(next)}`, "cache-control": "no-store" } });
  };
}
const PAGE_503 = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SMCT</title><body style="font-family:sans-serif;background:#0d1b3d;color:#fff;text-align:center;padding:60px 20px"><h2 style="color:#c9a961">SMCT</h2><p>앱 입장 인증 준비 중입니다.<br>대표님께 문의하세요.</p></body>`;

// ───── /api/gate/*
export async function onRequest(ctx) {
  const { request: req, env, params } = ctx;
  const path = (Array.isArray(params.route) ? params.route : [params.route || ""]).filter(Boolean);
  const r0 = path[0] || "", m = req.method;
  if (!gateReady(env)) return J({ ok: false, err: "입장 인증 설정(GATE_SECRET·CEO_PHONE·JSDB)이 아직 없습니다" }, 503);
  const db = env.JSDB;
  await init(db);
  let b = {};
  if (m === "POST") { try { b = await req.json(); } catch {} }
  const app = String(b.app || new URL(req.url).searchParams.get("app") || "");
  const A = APPS[app];
  const ceoPhone = normPhone(env.CEO_PHONE);
  const ip = req.headers.get("cf-connecting-ip") || "";

  // Rev04: 대표님 PC 문자중계 — x-sync-key(JS_SYNC_KEY)로만. GET=보낼 것 가져가기, POST=결과 알리기
  if (r0 === "relay") {
    if (!env.JS_SYNC_KEY || !sameStr(req.headers.get("x-sync-key") || "", env.JS_SYNC_KEY)) return J({ ok: false, err: "동기화 키가 맞지 않습니다" }, 403);
    await db.prepare("INSERT INTO gate_meta(k,v) VALUES('relay_seen',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(Date.now())).run();
    if (m === "GET") {
      await db.prepare("UPDATE gate_relay SET status='expired', text=NULL WHERE status='wait' AND created<?").bind(Date.now() - CODE_MIN * 60e3).run();
      const rs = await db.prepare("SELECT id,to_phone,text FROM gate_relay WHERE status='wait' AND tries<3 ORDER BY id LIMIT 10").all();
      return J({ ok: true, list: rs.results });
    }
    if (m === "POST") {
      const id = Number(b.id) || 0;
      if (b.ok) await db.prepare("UPDATE gate_relay SET status='sent', text=NULL, done_at=? WHERE id=?").bind(kstStr(), id).run();
      else await db.prepare("UPDATE gate_relay SET tries=tries+1, err=?, status=CASE WHEN tries+1>=3 THEN 'fail' ELSE status END WHERE id=?").bind(String(b.err || "").slice(0, 200), id).run();
      if (!b.ok) await logChange(db, "문자중계PC", "문자실패", String(b.err || "").slice(0, 120));
      return J({ ok: true });
    }
    return J({ ok: false, err: "없는 주소" }, 404);
  }

  // 이미 입장된 휴대폰인지
  if (r0 === "status" && m === "GET") {
    if (!A) return J({ ok: false, err: "앱 이름이 없습니다" }, 400);
    const d = await checkPass(env, req, app);
    return J({ ok: true, pass: !!d, name: d ? d.name : null, home: A.home, appName: A.name, ceoOnly: !!A.ceoOnly, smsTest: !smsLive(env) });
  }

  // 1단계: 코드 요청 → 대표님께 문자
  if (r0 === "request" && m === "POST") {
    if (!A) return J({ ok: false, err: "앱 이름이 없습니다" }, 400);
    const phone = normPhone(b.phone);
    if (!okPhone(phone)) return J({ ok: false, err: "휴대폰 번호를 정확히 넣어 주세요 (예: 010-1234-5678)" }, 400);
    if (A.ceoOnly && phone !== ceoPhone) {
      await new Promise((r) => setTimeout(r, 600));
      return J({ ok: false, err: "슈퍼앱은 대표 전용입니다" }, 403);
    }
    let staff = null;
    if (app === "jeongsan") { // Rev02: 등록된 직원 번호만(문자 안 보냄)
      staff = await staffByPhone(env, db, phone);
      if (!staff) {
        await new Promise((r) => setTimeout(r, 600));
        await logChange(db, "미등록번호", "입장거절", `${A.name} ${showPhone(phone)}`);
        return J({ ok: false, err: "등록되지 않은 휴대폰 번호입니다. 대표님께 번호 등록을 요청해 주세요" }, 403);
      }
    }
    const now = Date.now();
    const c1 = await db.prepare("SELECT COUNT(*) n FROM gate_codes WHERE phone=? AND created>?").bind(phone, now - PHONE_WIN * 60e3).first();
    if (c1.n >= PHONE_LIMIT) return J({ ok: false, err: `요청이 너무 많습니다. ${PHONE_WIN}분 뒤 다시 해 주세요` }, 429);
    if (ip) { const c2 = await db.prepare("SELECT COUNT(*) n FROM gate_codes WHERE ip=? AND created>?").bind(ip, now - IP_WIN * 60e3).first(); if (c2.n >= IP_LIMIT) return J({ ok: false, err: "요청이 너무 많습니다. 잠시 뒤 다시 해 주세요" }, 429); }
    const c3 = await db.prepare("SELECT COUNT(*) n FROM gate_codes WHERE created>?").bind(now - 3600e3).first();
    if (c3.n >= ALL_LIMIT) return J({ ok: false, err: "지금은 요청이 몰렸습니다. 대표님께 직접 연락해 주세요" }, 429);
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    const who = A.ceoOnly ? "대표님" : staff.name;
    const text = `[SMCT]${A.short} ${who} ${showPhone(phone)} 입장코드 ${code} (${CODE_MIN}분)`;
    const sent = await sendSMS(env, db, text);
    if (!sent.ok) return J({ ok: false, err: "문자를 보내지 못했습니다. 대표님께 직접 연락해 주세요" + (sent.err ? ` (${sent.err})` : "") }, 502);
    // 새 코드를 만들면 그 번호의 이전 코드는 무효
    await db.prepare("UPDATE gate_codes SET used=1 WHERE phone=? AND app=? AND used=0").bind(phone, app).run();
    await db.prepare("INSERT INTO gate_codes(phone,app,name,code_hash,exp,ip,created) VALUES(?,?,?,?,?,?,?)")
      .bind(phone, app, who, await hmac(env.GATE_SECRET, `code:${phone}:${app}:${code}`), now + CODE_MIN * 60e3, ip, now).run();
    await logChange(db, who, "입장코드요청", `${A.name} ${showPhone(phone)}${sent.test ? " (시험 모드)" : ""}`);
    // 시험 모드에서만 코드를 화면에 돌려준다(실제 발송 모드에서는 절대 안 줌)
    return J(sent.test ? { ok: true, min: CODE_MIN, test: true, testCode: code } : { ok: true, min: CODE_MIN });
  }

  // 2단계: 코드 확인 → 입장표(쿠키) 발급
  if (r0 === "verify" && m === "POST") {
    if (!A) return J({ ok: false, err: "앱 이름이 없습니다" }, 400);
    const phone = normPhone(b.phone), code = String(b.code || "").replace(/[^0-9]/g, "");
    const row = await db.prepare("SELECT * FROM gate_codes WHERE phone=? AND app=? AND used=0 ORDER BY id DESC LIMIT 1").bind(phone, app).first();
    if (!row || row.exp < Date.now()) return J({ ok: false, err: "코드가 없거나 시간이 지났습니다. 코드를 다시 요청해 주세요" }, 400);
    const good = code.length === 6 && sameStr(await hmac(env.GATE_SECRET, `code:${phone}:${app}:${code}`), row.code_hash);
    if (!good) {
      const tries = row.tries + 1;
      await db.prepare("UPDATE gate_codes SET tries=?, used=? WHERE id=?").bind(tries, tries >= MAX_TRY ? 1 : 0, row.id).run();
      await new Promise((r) => setTimeout(r, 700));
      return J({ ok: false, err: tries >= MAX_TRY ? `${MAX_TRY}번 틀려 코드가 무효가 됐습니다. 다시 요청해 주세요` : `코드가 맞지 않습니다 (남은 기회 ${MAX_TRY - tries}번)` }, 401);
    }
    await db.prepare("UPDATE gate_codes SET used=1 WHERE id=?").bind(row.id).run();
    let staff = null;
    if (app === "jeongsan") { staff = await staffByPhone(env, db, phone); if (!staff) return J({ ok: false, err: "등록되지 않은 휴대폰 번호입니다" }, 403); }
    const dev = b64u(crypto.getRandomValues(new Uint8Array(12)));
    await db.prepare("INSERT INTO gate_devices(id,phone,name,app,created,last_seen,revoked,ua,staff_no) VALUES(?,?,?,?,?,?,0,?,?)")
      .bind(dev, phone, staff ? staff.name : row.name, app, kstStr(), kstStr(), (req.headers.get("user-agent") || "").slice(0, 160), staff ? staff.no : null).run();
    await logChange(db, staff ? `${staff.no} ${staff.name}` : row.name || "", "입장승인", `${A.name} ${showPhone(phone)} (기기 ${dev.slice(0, 6)})`);
    const out = { ok: true, home: A.home };
    if (staff) { out.token = await appToken(env, staff.no); out.me = pubStaff(staff); } // 정산앱 자동 로그인(직원번호·비번 없음)
    return J(out, 200, { "set-cookie": setCookie(app, await makePass(env, app, dev), DAYS * 86400) });
  }

  // Rev02: 정산앱 토큰 다시 받기(30일 지나거나 앱 저장이 지워졌을 때) — 입장 인증된 휴대폰이면 그 직원 계정으로
  if (r0 === "apptoken" && m === "GET") {
    const d = await checkPass(env, req, "jeongsan");
    if (!d || !d.staff) return J({ ok: false, gate: true, err: "휴대폰 입장 인증이 필요합니다" }, 401);
    return J({ ok: true, token: await appToken(env, d.staff.no), me: pubStaff(d.staff) });
  }

  // 이 휴대폰에서 나가기(입장표 지우기)
  if (r0 === "leave" && m === "POST") {
    if (!A) return J({ ok: false, err: "앱 이름이 없습니다" }, 400);
    const d = await checkPass(env, req, app);
    if (d) await db.prepare("UPDATE gate_devices SET revoked=1 WHERE id=?").bind(d.id).run();
    return J({ ok: true }, 200, { "set-cookie": setCookie(app, "x", 0) });
  }

  // 관리(대표님 휴대폰만): 승인된 휴대폰 목록·차단
  if (r0 === "admin") {
    const me = await checkPass(env, req, "ceo");
    if (!me) return J({ ok: false, err: "대표님 휴대폰에서만 볼 수 있습니다" }, 403);
    if (path[1] === "list" && m === "GET") {
      const rs = await db.prepare("SELECT id,phone,name,app,created,last_seen,revoked FROM gate_devices ORDER BY revoked, created DESC LIMIT 300").all();
      const out = await db.prepare("SELECT at,to_phone,text,via,ok FROM gate_outbox ORDER BY id DESC LIMIT 30").all();
      return J({ ok: true, list: rs.results.map((r) => ({ ...r, phone: showPhone(r.phone), appName: (APPS[r.app] || {}).name || r.app })), sent: out.results.map((r) => ({ ...r, text: r.text.replace(/\d{6}/, "******") })) });
    }
    if (path[1] === "staff" && m === "GET") { // Rev02: 정산앱 허용 번호(직원명단 + 휴대폰)
      const rs = await db.prepare("SELECT no,name,role,phone,title FROM staff WHERE active=1 ORDER BY no").all();
      return J({ ok: true, ceoNo: ceoStaffNo(env), list: rs.results.map((r) => ({ ...r, phone: r.phone ? showPhone(r.phone) : "" })) });
    }
    if (path[1] === "phone" && m === "POST") { // Rev02: 직원 휴대폰 번호 등록·변경·지우기(빈칸)
      const no = String(b.no || ""), ph = normPhone(b.phone);
      const s = await db.prepare("SELECT * FROM staff WHERE no=? AND active=1").bind(no).first();
      if (!s) return J({ ok: false, err: "없는 직원번호" }, 404);
      if (ph && !okPhone(ph)) return J({ ok: false, err: "휴대폰 번호 형식이 맞지 않습니다" }, 400);
      if (ph) { const dup = await db.prepare("SELECT no,name FROM staff WHERE phone=? AND no<>? AND active=1").bind(ph, no).first(); if (dup) return J({ ok: false, err: `이미 ${dup.no} ${dup.name}에게 등록된 번호입니다` }, 409); }
      const sets = [], vals = [], notes = [];
      if (ph !== (s.phone || "")) { sets.push("phone=?"); vals.push(ph || null); notes.push(ph ? showPhone(ph) : "휴대폰(지움)"); }
      if (b.title != null) { const t = String(b.title).replace(/[<>"]/g, "").trim().slice(0, 20); if (t !== (s.title || "")) { sets.push("title=?"); vals.push(t || null); notes.push("직함 " + (t || "(지움)")); } }
      if (b.role != null && b.role !== s.role) {
        if (!["full", "staff"].includes(b.role)) return J({ ok: false, err: "권한 값이 잘못됐습니다" }, 400);
        if (s.no === ceoStaffNo(env) || /대표/.test(s.name || "")) return J({ ok: false, err: "대표님 계정 권한은 바꿀 수 없습니다" }, 400);
        if (b.role === "staff") { const c = await db.prepare("SELECT COUNT(*) n FROM staff WHERE role='full' AND active=1 AND no<>?").bind(no).first(); if (!c || !c.n) return J({ ok: false, err: "전권 직원이 한 명은 남아야 합니다" }, 400); }
        sets.push("role=?"); vals.push(b.role); notes.push("권한 " + (b.role === "full" ? "전권" : "일반"));
      }
      if (!sets.length) return J({ ok: true, same: true });
      await db.prepare(`UPDATE staff SET ${sets.join(",")} WHERE no=?`).bind(...vals, no).run();
      await logChange(db, "대표", "직원수정", `${s.no} ${s.name} · ${notes.join(" · ")}`);
      return J({ ok: true });
    }
    if (path[1] === "add" && m === "POST") { // 2026-12-07: 입장관리에서 바로 직원 추가 (직함·권한·휴대폰)
      const no = String(b.no || "").trim(), name = String(b.name || "").replace(/[<>"]/g, "").trim().slice(0, 20), ph = normPhone(b.phone);
      const title = String(b.title || "").replace(/[<>"]/g, "").trim().slice(0, 20), role = b.role === "full" ? "full" : "staff";
      if (!/^\d{3,6}$/.test(no) || !name) return J({ ok: false, err: "직원번호(숫자 3~6자리)와 이름을 넣어 주세요" }, 400);
      if (/대표/.test(name) && no !== ceoStaffNo(env)) return J({ ok: false, err: "이름에 '대표'는 대표님 계정만 쓸 수 있습니다" }, 400);
      if (ph && !okPhone(ph)) return J({ ok: false, err: "휴대폰 번호 형식이 맞지 않습니다" }, 400);
      const old = await db.prepare("SELECT * FROM staff WHERE no=?").bind(no).first();
      if (old && old.active) return J({ ok: false, err: "이미 쓰는 직원번호입니다" }, 409);
      if (ph) { const dup = await db.prepare("SELECT no,name FROM staff WHERE phone=? AND active=1").bind(ph).first(); if (dup) return J({ ok: false, err: `이미 ${dup.no} ${dup.name}에게 등록된 번호입니다` }, 409); }
      await db.prepare("INSERT INTO staff(no,name,role,active,created,phone,title) VALUES(?,?,?,1,datetime('now','+9 hours'),?,?) ON CONFLICT(no) DO UPDATE SET name=excluded.name, role=excluded.role, active=1, phone=excluded.phone, title=excluded.title, pin_salt=NULL, pin_hash=NULL, fails=0, lock_until=NULL")
        .bind(no, name, role, ph || null, title || null).run();
      await logChange(db, "대표", old ? "직원재등록" : "직원추가", `${no} ${name}${title ? " " + title : ""} (${role === "full" ? "전권" : "일반"})${ph ? " " + showPhone(ph) : ""}`);
      return J({ ok: true });
    }
    if (path[1] === "revoke" && m === "POST") {
      const id = String(b.id || "");
      const d = await db.prepare("SELECT * FROM gate_devices WHERE id=?").bind(id).first();
      if (!d) return J({ ok: false, err: "없는 기기" }, 404);
      await db.prepare("UPDATE gate_devices SET revoked=1 WHERE id=?").bind(id).run();
      await logChange(db, "대표", "입장차단", `${(APPS[d.app] || {}).name || d.app} ${d.name || ""} ${showPhone(d.phone)}`);
      return J({ ok: true });
    }
    return J({ ok: false, err: "없는 주소" }, 404);
  }
  return J({ ok: false, err: "없는 주소" }, 404);
}
