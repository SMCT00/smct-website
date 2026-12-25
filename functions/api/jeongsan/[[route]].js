// SMCT 현장경비 앱(휴대폰) 서버 — Rev05 (2026-12-07: 대표님 답 "둘 다" — 현장과 무관한 경비 = ①주소가 어느 현장 근처(기본 10km)도 아닌 대표 경비 ②직원·대표가 '영업'으로 직접 표시한 경비) · Rev04 (2026-12-06: 가장 가까운 현장 자동 배정·거리 표시·고치기, 미분류, 대표 영업비=현장과 무관한 경비만 — 대표님 답 반영) — 홈페이지(Cloudflare Pages) 안에서 돈다
// 필요한 연결(Pages 설정 → Functions → Bindings):
//   JSDB  : D1 데이터베이스 (직원·경비기록·변경기록)
//   JSR2  : R2 버킷 (영수증 사진·카드내역 파일)
//   JS_SECRET   : 로그인 토큰 서명용 비밀값(아무 긴 글자)
//   JS_SYNC_KEY : 대표님 PC 동기화 프로그램 전용 키
//   (Rev02 선택) AI : Workers AI 연결 — 있으면 영수증 사진에서 날짜·금액·주소 자동 읽기
//   (Rev02 선택) KAKAO_REST_KEY : 카카오 지도 키 — 있으면 주소를 번지 단위로 정확히 찾음(없으면 시·군·구 대략)
// 원칙: 직원은 자기 기록만, 전권(대표·이민준부장·박다람부장·임지수과장)은 전체. 손익·접대비 숫자는 여기 없다.

const enc = new TextEncoder();
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const ERR = (m, s = 400) => J({ ok: false, err: m }, s);
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const kst = () => new Date(Date.now() + 9 * 3600e3);
const today = () => kst().toISOString().slice(0, 10);
const nowStr = () => kst().toISOString().slice(0, 19).replace("T", " ");
const CATS = ["식대", "유류", "자재", "장비", "인건비", "잡비·경비", "숙박", "교통·통행료", "접대", "기타"];

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS staff(no TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'staff', pin_salt TEXT, pin_hash TEXT, active INTEGER NOT NULL DEFAULT 1, created TEXT, fails INTEGER NOT NULL DEFAULT 0, lock_until TEXT)`,
  `CREATE TABLE IF NOT EXISTS recs(id TEXT PRIMARY KEY, no TEXT NOT NULL, name TEXT, kind TEXT NOT NULL, ym TEXT NOT NULL, date TEXT, site TEXT, site_no TEXT, cat TEXT, amount INTEGER DEFAULT 0, pay TEXT, memo TEXT, file_key TEXT, file_name TEXT, file_type TEXT, created TEXT, deleted INTEGER NOT NULL DEFAULT 0, synced INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS recs_ym ON recs(ym, no)`,
  `CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, day TEXT, who TEXT, act TEXT, detail TEXT)`,
  `CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)`,
];
// Rev02: 위치(주소·GPS)로 현장 자동 정리용 칸 — 이미 있는 DB에도 덧붙인다
const ADD_COLS = ["lat REAL", "lng REAL", "addr TEXT", "store TEXT", "auto TEXT", "km REAL", "how TEXT", "phone TEXT", "rq TEXT", "rqs TEXT", "rqnote TEXT"]; // 2026-12-09 지품 요청(kind=req): phone 받는 곳 전화, rq 요청 내용 JSON(when 환급/지급, what), rqs 상태(대기/승인/반려/지품기입), rqnote 과장님 메모 // Rev03: km(배정 거리), how(auto=자동배정 / pick=직접 / unsorted=미분류 / ceo=대표영업비 / fix=나중에 고침)
let ready = false;
async function init(db) {
  if (ready) return;
  for (const s of SCHEMA) await db.prepare(s).run();
  for (const c of ADD_COLS) { try { await db.prepare(`ALTER TABLE recs ADD COLUMN ${c}`).run(); } catch (e) { /* 이미 있음 */ } }
  for (const c of ["phone TEXT", "title TEXT"]) { try { await db.prepare(`ALTER TABLE staff ADD COLUMN ${c}`).run(); } catch (e) { /* 이미 있음 */ } } // Rev05: 직함
  ready = true;
}

// ───── 위치 → 가장 가까운 현장 (Rev02 → Rev03 규칙 변경, 대표님 지시 2026-12-06)
// Rev03: 거리 기준(10km) 없앰 — 영수증 주소가 읽히면 항상 '거리상 가장 가까운 현장'으로 자동 배정하고 거리를 남긴다(직원이 고칠 수 있음).
//        주소를 못 읽으면 '미분류'로 두고 직원이 고른다(휴대폰 위치는 참고 추천만, 자동 배정에 안 씀).
//        대표 계정 경비는 영업비(범위는 설정 ceoSales: all=전부 영업비 / pick=대표가 현장을 고른 건만 그 현장).
const SALES = "영업비";
const UNSORTED = "미분류";
const isCeo = (s) => !!s && /대표/.test(s.name || "");
const DEF_RULE = { ceoSales: "pick", ceoKm: 10, staffSales: true, scope: "active", maxKm: 0 }; // Rev06 대표님 결정(2026-12-07 10:33) "Rev04 방식": 기본 = 대표님이 현장 안 고른 것 + 누구나 '영업' 표시한 것만 영업비(pick + staffSales). both(10km)는 설정에서 고를 수 있게 남김 // Rev05 대표님 답(2026-12-07) "둘 다": ceoSales both=대표 경비는 현장 근처(ceoKm 안)면 그 현장 자동, 멀면 영업비 + 누구나 '영업' 직접 표시 가능(staffSales) // Rev04 대표님 답(2026-12-06): ① 영업비는 현장과 무관한 경비만(pick) ② 무조건 가장 가까운 현장(maxKm 0) · scope: active=진행 현장만 / all=33곳 전체(완료 포함)
async function getRule(db) { return Object.assign({}, DEF_RULE, (await meta(db, "rule")) || {}); }
// 시·군·구 대표 좌표(관청 위치 근사, 박대리 검산 2026-12-06). "A|B" = A와 B가 주소에 모두 있어야 맞음. 긴 것(구체적)이 이긴다.
const REGIONS = `광주|동구 35.146 126.923;광주|서구 35.152 126.881;광주|남구 35.133 126.902;광주|북구 35.174 126.912;광산구 35.140 126.794;광주광역시 35.160 126.851;광주 35.160 126.851;
치평동 35.152 126.851;상무중앙로 35.151 126.849;상무대로 35.147 126.858;
목포시 34.812 126.392;여수시 34.760 127.662;순천시 34.951 127.487;나주시 35.016 126.711;광양시 34.940 127.696;광양읍 34.975 127.587;담양군 35.321 126.988;곡성군 35.282 127.292;구례군 35.202 127.463;고흥군 34.611 127.285;보성군 34.771 127.080;화순군 35.064 126.987;장흥군 34.681 126.907;강진군 34.642 126.767;해남군 34.573 126.599;영암군 34.800 126.697;무안군 34.990 126.482;함평군 35.066 126.517;영광군 35.277 126.512;대마면 35.302 126.602;장성군 35.302 126.785;완도군 34.311 126.755;군외면 34.372 126.703;진도군 34.487 126.263;신안군 34.866 126.300;자은면 34.887 126.022;
전주시 35.824 127.148;군산시 35.968 126.737;익산시 35.948 126.958;정읍시 35.570 126.856;남원시 35.416 127.390;김제시 35.804 126.881;완주군 35.905 127.162;진안군 35.792 127.425;무주군 36.007 127.661;장수군 35.647 127.521;임실군 35.618 127.289;순창군 35.374 127.137;고창군 35.436 126.702;부안군 35.732 126.733;
천안시 36.815 127.114;공주시 36.447 127.119;보령시 36.333 126.613;아산시 36.790 127.002;인주면 36.866 126.857;음봉면 36.836 127.040;서산시 36.785 126.450;논산시 36.187 127.099;계룡시 36.274 127.249;당진시 36.890 126.628;금산군 36.109 127.488;부여군 36.276 126.910;서천군 36.080 126.692;청양군 36.459 126.802;홍성군 36.601 126.660;예산군 36.683 126.845;태안군 36.746 126.298;
서울 37.566 126.978;양천구 37.517 126.866;신월동 37.525 126.836;강서구|서울 37.551 126.850;부산 35.180 129.076;대구 35.871 128.602;인천 37.456 126.705;대전 36.351 127.385;울산 35.539 129.311;세종 36.480 127.289;
수원시 37.263 127.029;성남시 37.420 127.127;평택시 36.992 127.113;화성시 37.200 126.831;용인시 37.241 127.178;안산시 37.322 126.831;부천시 37.503 126.766;김포시 37.615 126.716;고양시 37.658 126.832;시흥시 37.380 126.803;오산시 37.150 127.077;안성시 37.008 127.280;경기|광주시 37.429 127.255;
청주시 36.642 127.489;충주시 36.991 127.926;창원시 35.228 128.681;진주시 35.180 128.108;사천시 35.003 128.064;하동군 35.067 127.751;통영시 34.854 128.433;김해시 35.229 128.889;포항시 36.019 129.343;구미시 36.120 128.344;제주시 33.499 126.531;서귀포시 33.254 126.560;
전남 34.816 126.463;전라남도 34.816 126.463;전북 35.820 127.109;전라북도 35.820 127.109;충남 36.659 126.673;충청남도 36.659 126.673;경기 37.275 127.009`
  .split(";").map((x) => x.trim()).filter(Boolean).map((x) => { const [k, a, b] = x.split(/\s+/); return { parts: k.split("|"), lat: +a, lng: +b }; });
function geoTable(addr) {
  const t = String(addr || "").replace(/\s+/g, "");
  if (!t) return null;
  let best = null, bs = 0;
  for (const r of REGIONS) {
    if (!r.parts.every((p) => t.includes(p))) continue;
    const sc = r.parts.join("").length + (r.parts.length - 1) * 2;
    if (sc > bs) { bs = sc; best = r; }
  }
  return best ? { lat: best.lat, lng: best.lng, src: "주소(시군구 대략)", hit: best.parts.join(" ") } : null;
}
async function geocode(env, addr) {
  addr = String(addr || "").trim();
  if (!addr) return null;
  if (env.KAKAO_REST_KEY) { // 카카오 키가 있으면 번지 단위로 정확히
    for (const kind of ["address", "keyword"]) {
      try {
        const r = await fetch(`https://dapi.kakao.com/v2/local/search/${kind}.json?query=${encodeURIComponent(addr)}&size=1`, { headers: { authorization: "KakaoAK " + env.KAKAO_REST_KEY } });
        const d = await r.json(); const x = d.documents && d.documents[0];
        if (x) return { lat: +x.y, lng: +x.x, src: "주소(카카오)", hit: x.address_name || x.place_name || addr };
      } catch (e) {}
    }
  }
  return geoTable(addr);
}
function km(a, b) {
  const R = 6371, d2r = Math.PI / 180, dLa = (b.lat - a.lat) * d2r, dLo = (b.lng - a.lng) * d2r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * d2r) * Math.cos(b.lat * d2r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
async function sitesWithLoc(db) {
  const sites = (await meta(db, "sites")) || { list: [] };
  const loc = (await meta(db, "siteloc")) || {};
  return { at: sites.at, list: sites.list.map((s) => Object.assign({}, s, loc[s.no] ? { lat: loc[s.no].lat, lng: loc[s.no].lng, addr: loc[s.no].addr || "", locSrc: loc[s.no].src || "" } : {})) };
}
// 영수증 주소 → 거리상 가장 가까운 현장 (Rev03)
//  반환: site(배정 현장 / 영업비 / ""=미분류), km, rule(화면·기록에 남는 근거), top(가까운 3곳), hint(GPS 참고 추천)
async function suggest(db, env, q, ceo) {
  const rule = await getRule(db);
  let pt = null;
  if (q.addr) pt = await geocode(env, q.addr);
  const all = (await sitesWithLoc(db)).list.filter((s) => typeof s.lat === "number" && typeof s.lng === "number");
  const pool = rule.scope === "all" ? all : all.filter((s) => s.status !== "완료");
  const rank = (p) => pool.map((s) => ({ no: s.no, name: s.name, done: s.status === "완료", km: Math.round(km(p, s) * 10) / 10 })).sort((a, b) => a.km - b.km);
  // 대표 계정: 영업비 (all = 전부). 주소로 가장 가까운 현장도 참고로 같이 보여 준다
  if (ceo && rule.ceoSales === "all") {
    const n = pt && pool.length ? rank(pt)[0] : null;
    return { ok: true, site: SALES, site_no: "", km: n ? n.km : null, rule: "대표님 계정 → 영업비" + (n ? ` (참고: 가장 가까운 현장 ${n.name} ${n.km}km)` : ""), pt, top: pt ? rank(pt).slice(0, 3) : [] };
  }
  const lat = Number(q.lat), lng = Number(q.lng);
  const gps = q.lat != null && q.lng != null && isFinite(lat) && isFinite(lng) && lat && lng ? { lat, lng } : null;
  if (!pt) {
    // 주소를 못 읽음 → 미분류. 휴대폰 위치가 있으면 '참고 추천'만 (자동 배정 안 함)
    const h = gps && pool.length ? rank(gps)[0] : null;
    if (ceo) return { ok: true, site: SALES, site_no: "", km: null, rule: rule.ceoSales === "both" ? "대표님 계정 · 주소 못 읽음 → 영업비 (현장 경비면 현장을 고르세요)" : "대표님 계정 · 현장 안 고름 → 영업비", pt: null, top: [] };
    return { ok: true, site: "", unsorted: true, why: (q.addr ? "주소에서 지역을 못 찾았습니다" : "영수증 주소를 못 읽었습니다") + " → 미분류 (현장을 직접 골라 주세요)", hint: h ? { site: h.name, site_no: h.no, km: h.km, src: "휴대폰 위치 참고" } : null };
  }
  if (!pool.length) return { ok: true, site: "", unsorted: true, pt, why: "현장 위치가 아직 등록되지 않아 미분류 (관리 → 현장 위치)" };
  const near = rank(pt), n = near[0];
  if (ceo && rule.ceoSales === "both") { // Rev05: 대표 경비 — 현장 근처면 그 현장(자동), 어느 현장 근처도 아니면 영업비
    const ck = Number(rule.ceoKm) > 0 ? Number(rule.ceoKm) : 10;
    if (n.km <= ck) return { ok: true, site: n.name, site_no: n.no, km: n.km, auto: true, rule: `자동 배정 · 대표님 · 현장 근처(${ck}km 안) · 거리 ${n.km}km${n.done ? " · 완료 현장" : ""}`, pt, top: near.slice(0, 3) };
    return { ok: true, site: SALES, site_no: "", km: n.km, rule: `대표님 계정 · 현장 근처 아님(가장 가까운 ${n.name} ${n.km}km > ${ck}km) → 영업비`, pt, top: near.slice(0, 3) };
  }
  if (ceo) return { ok: true, site: SALES, site_no: "", km: n.km, rule: "대표님 계정 · 현장 안 고름 → 영업비", pt, top: near.slice(0, 3) };
  const mk = Number(rule.maxKm) || 0;
  if (mk > 0 && n.km > mk) return { ok: true, site: "", unsorted: true, pt, km: n.km, top: near.slice(0, 3), why: `가장 가까운 현장(${n.name})도 ${n.km}km — 기준 ${mk}km 넘어 미분류 (현장을 직접 골라 주세요)`, hint: { site: n.name, site_no: n.no, km: n.km, src: "가장 가까운 현장" } };
  return { ok: true, site: n.name, site_no: n.no, km: n.km, auto: true, rule: `자동 배정 · 가장 가까운 현장 · 거리 ${n.km}km${n.done ? " · 완료 현장" : ""}`, pt, top: near.slice(0, 3) };
}
// 영수증 사진에서 날짜·금액·가게·주소 읽기 (Cloudflare Workers AI — 연결 'AI'가 있을 때만)
async function readReceipt(env, file) {
  if (!env.AI) return { ok: true, ai: false };
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  const url = `data:${file.type || "image/jpeg"};base64,${btoa(bin)}`;
  const model = env.JS_OCR_MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct";
  const ask = "이 한국 영수증(카드전표) 사진에서 값을 읽어 JSON 한 줄로만 답하라. 키: date(YYYY-MM-DD), amount(합계 금액 숫자만), store(가맹점 상호), addr(가맹점 주소 전체). 안 보이면 빈 문자열.";
  const out = await env.AI.run(model, { messages: [{ role: "user", content: [{ type: "text", text: ask }, { type: "image_url", image_url: { url } }] }], max_tokens: 300 });
  const raw = typeof out?.response === "string" ? out.response : JSON.stringify(out?.response || out || "");
  const mm = raw.match(/\{[\s\S]*\}/);
  let o = {}; try { o = mm ? JSON.parse(mm[0]) : {}; } catch (e) {}
  const amt = Math.round(Number(String(o.amount || "").replace(/[^\d.]/g, "")) || 0);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || "")) ? o.date : "";
  return { ok: true, ai: true, date, amount: amt || "", store: String(o.store || "").slice(0, 60), addr: String(o.addr || "").slice(0, 160) };
}

// 2026-12-09 지품 요청 캡처(견적서·카톡·문자·영수증) 읽기 — 계좌번호는 읽지 않는다(과장님이 사진·계좌번호 시트로 확인)
async function readRequest(env, file) {
  if (!env.AI) return { ok: true, ai: false };
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  const url = `data:${file.type || "image/jpeg"};base64,${btoa(bin)}`;
  const model = env.JS_OCR_MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct";
  const ask = "이 한국어 캡처(견적서·거래명세서·카톡·문자·영수증)에서 돈을 받을 곳과 금액을 읽어 JSON 한 줄로만 답하라. 키: vendor(받을 업체나 사람 이름), phone(전화번호), amount(지급할 합계 금액 숫자만), date(YYYY-MM-DD, 사용일이나 지급일), what(무엇에 대한 돈인지 20자 안). 계좌번호는 적지 마라. 안 보이면 빈 문자열.";
  const out = await env.AI.run(model, { messages: [{ role: "user", content: [{ type: "text", text: ask }, { type: "image_url", image_url: { url } }] }], max_tokens: 300 });
  const raw = typeof out?.response === "string" ? out.response : JSON.stringify(out?.response || out || "");
  const mm = raw.match(/\{[\s\S]*\}/);
  let o = {}; try { o = mm ? JSON.parse(mm[0]) : {}; } catch (e) {}
  const amt = Math.round(Number(String(o.amount || "").replace(/[^\d.]/g, "")) || 0);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || "")) ? o.date : "";
  const phone = (String(o.phone || "").match(/0\d{1,2}-?\d{3,4}-?\d{4}/) || [""])[0];
  return { ok: true, ai: true, vendor: String(o.vendor || "").slice(0, 40), phone, amount: amt || "", date, what: String(o.what || "").slice(0, 40) };
}

async function pinHash(pin, saltB64) {
  const salt = saltB64 ? fromB64u(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return { salt: b64u(salt), hash: b64u(bits) };
}
async function hmac(secret, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}
async function makeToken(env, no) {
  const p = b64u(enc.encode(JSON.stringify({ no, exp: Date.now() + 30 * 86400e3 })));
  return p + "." + (await hmac(env.JS_SECRET, p));
}
async function readToken(env, req) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || new URL(req.url).searchParams.get("t") || "";
  const [p, s] = t.split(".");
  if (!p || !s || (await hmac(env.JS_SECRET, p)) !== s) return null;
  const o = JSON.parse(new TextDecoder().decode(fromB64u(p)));
  return o.exp > Date.now() ? o.no : null;
}
async function log(db, who, act, detail) {
  await db.prepare("INSERT INTO logs(at,day,who,act,detail) VALUES(?,?,?,?,?)").bind(nowStr(), today(), who, act, typeof detail === "string" ? detail : JSON.stringify(detail)).run();
}
async function meta(db, k, v) {
  if (v === undefined) { const r = await db.prepare("SELECT v FROM meta WHERE k=?").bind(k).first(); return r ? JSON.parse(r.v) : null; }
  await db.prepare("INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, JSON.stringify(v)).run();
}
const pubStaff = (s) => ({ no: s.no, name: s.name, role: s.role, active: !!s.active, phone: s.phone || "", title: s.title || "", ceo: isCeo(s) });
const normTitle = (t) => String(t || "").replace(/[<>"]/g, "").trim().slice(0, 20);
// 2026-12-07: 직원 휴대폰(입장 문자인증용) — 직원 추가 화면에서 바로 등록
const normPh = (p) => String(p || "").replace(/[^0-9]/g, "");
const okPh = (p) => /^01[016789][0-9]{7,8}$/.test(p);

export async function onRequest(ctx) {
  const { request: req, env, params } = ctx;
  if (!env.JSDB || !env.JSR2 || !env.JS_SECRET) return ERR("서버 연결(JSDB·JSR2·JS_SECRET)이 아직 설정되지 않았습니다", 503);
  const db = env.JSDB;
  await init(db);
  const path = (Array.isArray(params.route) ? params.route : [params.route || ""]).filter(Boolean);
  const r0 = path[0] || "", m = req.method;
  try {
    // ───── PC 동기화(대표님 PC 전용 키)
    if (r0 === "sync") {
      if (!env.JS_SYNC_KEY || req.headers.get("x-sync-key") !== env.JS_SYNC_KEY) return ERR("동기화 키가 맞지 않습니다", 403);
      const r1 = path[1];
      if (r1 === "cats" && m === "PUT") { const b = await req.json(); await meta(db, "pcats", { at: nowStr(), list: (b.list || []).slice(0, 300) }); return J({ ok: true, n: (b.list || []).length }); } // 2026-12-25 견적의뢰 폴더 품목 분류(이름·업체만)
      if (r1 === "sites" && m === "PUT") { const b = await req.json(); await meta(db, "sites", { at: nowStr(), list: b.list || [] }); return J({ ok: true, n: (b.list || []).length }); }
      if (r1 === "siteloc" && m === "PUT") {
        // PC 현장위치.json → 앱. 앱에서 전권 직원이 직접 맞춘 위치(src=앱…)는 덮지 않는다(force일 때만)
        const b = await req.json(); const loc = (await meta(db, "siteloc")) || {}; let n = 0;
        for (const x of b.list || []) {
          if (!x.no || x.lat == null || x.lng == null || !isFinite(+x.lat) || !isFinite(+x.lng) || !+x.lat) continue;
          if (loc[x.no] && String(loc[x.no].src || "").startsWith("앱") && !b.force) continue;
          loc[x.no] = { lat: +x.lat, lng: +x.lng, addr: String(x.addr || ""), src: "PC " + String(x.src || "현장위치.json"), at: nowStr() }; n++;
        }
        await meta(db, "siteloc", loc);
        return J({ ok: true, n });
      }
      if (r1 === "staff" && m === "PUT") {
        // 처음 한 번 직원 명단 넣기. 이미 있는 직원의 비번은 건드리지 않는다(reset:true일 때만)
        const b = await req.json(); let add = 0;
        for (const s of b.list || []) {
          const old = await db.prepare("SELECT no FROM staff WHERE no=?").bind(s.no).first();
          if (old && !s.reset) { await db.prepare("UPDATE staff SET name=?, role=? WHERE no=?").bind(s.name, s.role, s.no).run(); continue; }
          const h = await pinHash(s.pin);
          await db.prepare("INSERT INTO staff(no,name,role,pin_salt,pin_hash,active,created) VALUES(?,?,?,?,?,1,?) ON CONFLICT(no) DO UPDATE SET name=excluded.name, role=excluded.role, pin_salt=excluded.pin_salt, pin_hash=excluded.pin_hash, active=1, fails=0, lock_until=NULL")
            .bind(s.no, s.name, s.role, h.salt, h.hash, nowStr()).run();
          add++; await log(db, "PC동기화", old ? "비번초기화" : "직원추가", `${s.no} ${s.name} (${s.role === "full" ? "전권" : "일반"})`);
        }
        return J({ ok: true, add });
      }
      if (r1 === "pending" && m === "GET") {
        const rs = await db.prepare("SELECT * FROM recs WHERE synced=0 ORDER BY created LIMIT 200").all();
        return J({ ok: true, list: rs.results });
      }
      if (r1 === "file" && m === "GET") {
        if (path.slice(2).join("/").startsWith("room/")) return ERR("파일 없음", 404);
        const o = await env.JSR2.get(path.slice(2).join("/"));
        if (!o) return ERR("파일 없음", 404);
        return new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "application/octet-stream" } });
      }
      if (r1 === "ack" && m === "POST") {
        const b = await req.json();
        for (const id of b.ids || []) await db.prepare("UPDATE recs SET synced=1 WHERE id=?").bind(id).run();
        return J({ ok: true });
      }
      if (r1 === "reqstate" && m === "PUT") { // 2026-12-09 PC 정산앱에서 과장님이 승인·반려한 지품 요청 상태 → 직원 휴대폰 내역에 표시
        const b = await req.json(); let n = 0;
        for (const x of b.list || []) {
          if (!x.id || !["대기", "승인", "반려", "지품기입", "접수", "발주함", "견적받음", "완료", "소진"].includes(x.state)) continue;
          const r = await db.prepare("UPDATE recs SET rqs=?, rqnote=? WHERE id=? AND kind IN ('req','order','rfq','take','left')").bind(x.state, String(x.note || "").slice(0, 200), x.id).run();
          n += (r.meta && r.meta.changes) || 0;
        }
        return J({ ok: true, n });
      }
      if (r1 === "logs" && m === "GET") {
        const day = new URL(req.url).searchParams.get("day") || today();
        const rs = await db.prepare("SELECT at,who,act,detail FROM logs WHERE day=? ORDER BY id").bind(day).all();
        return J({ ok: true, day, list: rs.results });
      }
      if (r1 === "report" && m === "GET") return J(await report(db, new URL(req.url).searchParams.get("ym"), null));
      return ERR("없는 동기화 명령", 404);
    }

    // ───── 로그인
    if (r0 === "login" && m === "POST") {
      const b = await req.json();
      const s = await db.prepare("SELECT * FROM staff WHERE no=?").bind(String(b.no || "").trim()).first();
      if (!s || !s.active) return ERR("직원번호 또는 비번이 맞지 않습니다", 401);
      if (s.lock_until && s.lock_until > nowStr()) return ERR("비번을 5번 틀려 10분 잠겼습니다", 429);
      const h = await pinHash(String(b.pin || ""), s.pin_salt);
      if (h.hash !== s.pin_hash) {
        const f = (s.fails || 0) + 1;
        const lock = f >= 5 ? new Date(kst().getTime() + 600e3).toISOString().slice(0, 19).replace("T", " ") : null;
        await db.prepare("UPDATE staff SET fails=?, lock_until=? WHERE no=?").bind(f >= 5 ? 0 : f, lock, s.no).run();
        if (lock) await log(db, s.no + " " + s.name, "로그인잠김", "비번 5회 틀림");
        return ERR("직원번호 또는 비번이 맞지 않습니다", 401);
      }
      await db.prepare("UPDATE staff SET fails=0, lock_until=NULL WHERE no=?").bind(s.no).run();
      return J({ ok: true, token: await makeToken(env, s.no), me: pubStaff(s) });
    }

    // ───── 여기부터 로그인 필요
    const myNo = await readToken(env, req);
    const me = myNo ? await db.prepare("SELECT * FROM staff WHERE no=? AND active=1").bind(myNo).first() : null;
    if (!me) return ERR("다시 로그인해 주세요", 401);
    const full = me.role === "full";
    const who = `${me.no} ${me.name}`;

    if (r0 === "me") {
      const sites = await sitesWithLoc(db);
      const closed = (await meta(db, "closed")) || {};
      return J({ ok: true, me: Object.assign(pubStaff(me), { ceo: isCeo(me) }), sites: sites.list, sitesAt: sites.at, cats: CATS, closed, rule: await getRule(db), ai: !!env.AI, unsorted: (await db.prepare("SELECT COUNT(*) n FROM recs WHERE deleted=0 AND site=? AND no=?").bind(UNSORTED, me.no).first()).n });
    }
    // 주소·GPS → 가장 가까운 현장 추천
    if (r0 === "where" && m === "POST") return J(await suggest(db, env, await req.json(), isCeo(me)));
    // 영수증 사진 글자 읽기
    if (r0 === "read" && m === "POST") {
      const f = await req.formData(); const file = f.get("file");
      if (!file || typeof file !== "object" || !file.size) return ERR("사진이 없습니다");
      if (file.size > 8 * 1024 * 1024) return J({ ok: true, ai: false, why: "사진이 커서 자동 읽기 생략" });
      try { return J(await readReceipt(env, file)); } catch (e) { return J({ ok: true, ai: false, why: "자동 읽기 실패: " + (e && e.message) }); }
    }
    if (r0 === "readreq" && m === "POST") {
      const f = await req.formData(); const file = f.get("file");
      if (!file || typeof file !== "object" || !file.size) return ERR("사진이 없습니다");
      if (file.size > 8 * 1024 * 1024) return J({ ok: true, ai: false, why: "사진이 커서 자동 읽기 생략" });
      try { return J(await readRequest(env, file)); } catch (e) { return J({ ok: true, ai: false, why: "자동 읽기 실패: " + (e && e.message) }); }
    }
    if (r0 === "pin" && m === "POST") {
      const b = await req.json();
      const h0 = await pinHash(String(b.old || ""), me.pin_salt);
      if (h0.hash !== me.pin_hash) return ERR("지금 비번이 맞지 않습니다");
      if (!/^\d{4,6}$/.test(String(b.pin || ""))) return ERR("새 비번은 숫자 4~6자리");
      const h = await pinHash(b.pin);
      await db.prepare("UPDATE staff SET pin_salt=?, pin_hash=? WHERE no=?").bind(h.salt, h.hash, me.no).run();
      await log(db, who, "비번변경", "본인");
      return J({ ok: true });
    }

    // 경비 올리기 (사진·카드내역 파일 + 내용)
    if (r0 === "upload" && m === "POST") {
      const f = await req.formData();
      const date = String(f.get("date") || today()).slice(0, 10);
      const ym = date.slice(0, 7);
      const closed = (await meta(db, "closed")) || {};
      if (closed[ym]) return ERR(`${ym}월은 마감되었습니다. 전권 직원에게 말씀하세요`);
      const kind = f.get("kind") === "card" ? "card" : f.get("kind") === "req" ? "req" : "receipt";
      const id = crypto.randomUUID().slice(0, 13).replace(/-/g, "") + Date.now().toString(36).slice(-4);
      let fileKey = null, fileName = null, fileType = null;
      const file = f.get("file");
      if (file && typeof file === "object" && file.size) {
        if (file.size > 15 * 1024 * 1024) return ERR("파일이 15MB를 넘습니다");
        fileName = String(file.name || "file").replace(/[\\/:*?"<>|]/g, "_").slice(-80);
        fileType = file.type || "application/octet-stream";
        const ext = (fileName.match(/\.[A-Za-z0-9]{1,5}$/) || [""])[0].toLowerCase();
        fileKey = `jeongsan/${ym}/${me.no}/${id}${ext}`;
        await env.JSR2.put(fileKey, file.stream(), { httpMetadata: { contentType: fileType } });
      }
      if (!fileKey && kind === "card") return ERR("카드내역 파일을 골라 주세요");
      if (kind === "req") { // 2026-12-09 지품 요청 — 현장 자동 배정·영업비 규칙 없이 그대로 저장, 과장님이 PC 정산앱에서 승인
        const amt = Math.round(Number(String(f.get("amount") || "0").replace(/[^\d.-]/g, "")) || 0);
        const vendor = String(f.get("store") || "").trim().slice(0, 60), phone = String(f.get("phone") || "").replace(/[^\d-]/g, "").slice(0, 20);
        if (!amt) return ERR("금액을 넣어 주세요");
        if (!vendor && !phone && !fileKey) return ERR("받는 곳(이름)이나 전화번호, 또는 캡처를 넣어 주세요");
        const when = f.get("when") === "환급" ? "환급" : "지급";
        const rq = JSON.stringify({ when, what: String(f.get("what") || "").slice(0, 80), due: String(f.get("due") || "").slice(0, 10) });
        let site = String(f.get("site") || "").slice(0, 120); if (!site || site === "__auto") site = UNSORTED;
        const cat = CATS.includes(f.get("cat")) ? f.get("cat") : "기타";
        await db.prepare("INSERT INTO recs(id,no,name,kind,ym,date,site,site_no,cat,amount,pay,memo,file_key,file_name,file_type,created,store,phone,rq,rqs,how) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
          .bind(id, me.no, me.name, "req", ym, date, site, String(f.get("site_no") || ""), cat, amt, when === "환급" ? "직원 먼저 냄" : "지급 요청",
            String(f.get("memo") || "").slice(0, 300), fileKey, fileName, fileType, nowStr(), vendor, phone, rq, "대기", "pick").run();
        await log(db, who, "지품요청", `${date} ${amt}원 ${vendor || phone} → ${site} (${when})`);
        return J({ ok: true, id, site, req: true });
      }
      const amount = Math.round(Number(String(f.get("amount") || "0").replace(/[^\d.-]/g, "")) || 0);
      const cat = CATS.includes(f.get("cat")) ? f.get("cat") : kind === "card" ? "카드내역" : "기타";
      // Rev02: 주소·GPS
      const addr = String(f.get("addr") || "").slice(0, 160), store = String(f.get("store") || "").slice(0, 60);
      const num = (k) => { const v = f.get(k); return v === null || v === "" || !isFinite(+v) ? null : +v; };
      const lat = num("lat"), lng = num("lng");
      let site = String(f.get("site") || "").slice(0, 120), siteNo = String(f.get("site_no") || ""), auto = String(f.get("auto") || "").slice(0, 160);
      let kmv = null, how = "pick";
      const ceo = isCeo(me), rule = await getRule(db);
      if (site === SALES && !ceo && !rule.staffSales) return ERR("영업비는 대표님만 고를 수 있습니다");
      if (site === UNSORTED || site === "__auto") site = "";
      if (ceo && rule.ceoSales === "all") { // 대표님 계정 = 전부 영업비 (현장을 골라도)
        const s = await suggest(db, env, { addr, lat, lng }, true);
        if (site && site !== SALES) auto = "대표님 계정 → 영업비 (고른 현장: " + site + ")"; else auto = s.rule;
        site = SALES; siteNo = ""; kmv = s.km; how = "ceo";
      } else if (!site || site === "__auto") { // 현장을 안 골랐으면 영수증 주소로 자동 배정
        const s = await suggest(db, env, { addr, lat, lng }, ceo);
        if (s.site) { site = s.site; siteNo = s.site_no || ""; auto = s.rule; kmv = s.km; how = s.site === SALES ? "ceo" : "auto"; }
        else { site = UNSORTED; siteNo = ""; auto = s.why || "미분류"; how = "unsorted"; }
      } else if (/^자동 배정/.test(auto)) { // 화면에서 자동 추천을 그대로 받아들인 경우
        how = "auto"; const m = auto.match(/거리 ([0-9.]+)km/); kmv = m ? +m[1] : null;
      } else if (site === SALES) { // Rev05: '영업'으로 직접 표시(현장과 무관한 경비)
        how = "sales"; auto = `영업 직접 표시 (${me.name})`;
      }
      await db.prepare("INSERT INTO recs(id,no,name,kind,ym,date,site,site_no,cat,amount,pay,memo,file_key,file_name,file_type,created,lat,lng,addr,store,auto,km,how) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id, me.no, me.name, kind, ym, date, site, siteNo, cat, amount,
          String(f.get("pay") || "").slice(0, 20), String(f.get("memo") || "").slice(0, 300), fileKey, fileName, fileType, nowStr(), lat, lng, addr, store, auto, kmv, how).run();
      if (how === "auto" || how === "unsorted") await log(db, who, how === "auto" ? "현장자동배정" : "미분류", `${date} ${amount}원 → ${site} (${auto})`);
      if (how === "sales" || (how === "ceo" && /현장 근처 아님/.test(auto))) await log(db, who, how === "sales" ? "영업표시" : "영업비(현장 멂)", `${date} ${amount}원 → 영업비 (${auto})`);
      return J({ ok: true, id, site, auto, km: kmv, how });
    }

    // ───── 2026-12-25 현장 입력: 오늘 투입(crew)·입고 확인(recv)·남은 자재(left) — 돈 기록이 아님(amount 0). PC 정산앱이 동기화로 받아 감
    if (r0 === "field" && m === "GET") {
      const q = new URL(req.url).searchParams, sn = String(q.get("site_no") || "").slice(0, 8), day = String(q.get("date") || today()).slice(0, 10);
      const ago = (n) => new Date(kst().getTime() - n * 86400e3).toISOString().slice(0, 10);
      const rs = sn ? await db.prepare("SELECT date,rq FROM recs WHERE kind='crew' AND deleted=0 AND site_no=? AND date>=? ORDER BY date DESC, created DESC LIMIT 150").bind(sn, ago(60)).all() : { results: [] };
      const cnt = {}, ven = {}, eqp = {}; let last = null, cur = null;
      for (const r of rs.results) {
        let d; try { d = JSON.parse(r.rq || "{}"); } catch (e) { continue; }
        if (!cur && r.date === day) cur = d;
        if (!last && r.date < day && !d.nowork) last = d;
        for (const p of d.direct || []) cnt[p.name] = (cnt[p.name] || 0) + 1;
        for (const s of d.sub || []) ven[s.vendor] = (ven[s.vendor] || 0) + 1;
        for (const e of d.equip || []) eqp[e.name] = (eqp[e.name] || 0) + 1;
      }
      const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 40).map((x) => x[0]);
      const mine = await db.prepare("SELECT id,kind,date,site,site_no,rq,rqs,rqnote,memo,file_key,created,name,no FROM recs WHERE kind IN ('crew','recv','left','order','rfq','take') AND deleted=0 AND date>=? AND (no=? OR ?=1) ORDER BY date DESC, created DESC LIMIT 120").bind(ago(30), me.no, full ? 1 : 0).all();
      const yard = await db.prepare("SELECT id,date,site,site_no,rq,memo,file_key,name FROM recs WHERE kind='left' AND deleted=0 AND rq LIKE '%\"to\":\"자재마당\"%' AND (rqs IS NULL OR rqs<>'소진') ORDER BY date DESC LIMIT 200").all();
      const pc = (await meta(db, "pcats")) || { list: [] };
      return J({ ok: true, roster: top(cnt), vendors: top(ven), equips: top(eqp), last, cur, mine: mine.results, yard: yard.results, pcats: pc.list });
    }
    if (r0 === "field" && m === "POST") {
      const f = await req.formData();
      const type = ["crew", "recv", "left", "order", "rfq", "take"].includes(f.get("type")) ? f.get("type") : "";
      if (!type) return ERR("무엇을 적는지 알 수 없습니다");
      const date = String(f.get("date") || today()).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today()) return ERR("날짜를 확인해 주세요 (내일 것은 적을 수 없습니다)");
      const site = String(f.get("site") || "").slice(0, 120), siteNo = String(f.get("site_no") || "").slice(0, 8);
      if (!site || !siteNo) return ERR("현장을 골라 주세요");
      let d; try { d = JSON.parse(String(f.get("data") || "{}")); } catch (e) { return ERR("내용을 읽지 못했습니다"); }
      const txt = (v, n) => String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").trim().slice(0, n);
      const num = (v, lo, hi) => { const x = Number(String(v == null ? "" : v).replace(/[^\d.]/g, "")); return isFinite(x) && x >= lo && x <= hi ? x : null; };
      let rq, line;
      if (type === "crew") {
        const direct = [], sub = [], equip = [];
        for (const p of (Array.isArray(d.direct) ? d.direct : []).slice(0, 80)) {
          const name = txt(p && p.name, 12).replace(/\s+/g, ""), g = num(p && p.g, 0.25, 3);
          if (/^[가-힣A-Za-z]{2,12}$/.test(name) && g && !direct.some((x) => x.name === name)) direct.push({ name, g });
        }
        for (const s of (Array.isArray(d.sub) ? d.sub : []).slice(0, 20)) { const vendor = txt(s && s.vendor, 20), n = num(s && s.n, 1, 300); if (vendor && n) sub.push({ vendor, n: Math.round(n) }); }
        for (const e of (Array.isArray(d.equip) ? d.equip : []).slice(0, 20)) { const name = txt(e && e.name, 20), n = num(e && e.n, 1, 50); if (name && n) equip.push({ name, n: Math.round(n) }); }
        const nowork = !!d.nowork && !direct.length && !sub.length;
        if (!nowork && !direct.length && !sub.length && !equip.length) return ERR("이름이나 업체를 하나 이상 넣어 주세요. 작업이 없으면 '미투입'을 눌러 주세요");
        rq = { direct, sub, equip, nowork };
        line = nowork ? "미투입" : `직영 ${direct.length}명 · 도급 ${sub.reduce((a, s) => a + s.n, 0)}명 · 장비 ${equip.reduce((a, e) => a + e.n, 0)}대`;
        await db.prepare("UPDATE recs SET deleted=1, synced=0 WHERE kind='crew' AND site_no=? AND date=? AND no=? AND deleted=0").bind(siteNo, date, me.no).run(); // 같은 날 다시 적으면 나중 것만
      } else if (type === "recv") {
        const item = txt(d.item, 80); if (!item) return ERR("무엇이 들어왔는지 적어 주세요");
        rq = { vendor: txt(d.vendor, 40), item, qty: txt(d.qty, 30), state: ["맞음", "부족", "다름·불량"].includes(d.state) ? d.state : "맞음" };
        line = `${rq.vendor} ${item} ${rq.qty} (${rq.state})`;
      } else if (type === "order" || type === "rfq") { // 발주 요청·견적 요청 — 품목별(견적의뢰 폴더 분류)
        const items = [];
        for (const it of (Array.isArray(d.items) ? d.items : []).slice(0, 30)) { const name = txt(it && it.name, 60); if (name) items.push({ name, spec: txt(it.spec, 60), qty: txt(it.qty, 30) }); }
        if (!items.length) return ERR("품목을 하나 이상 적어 주세요");
        rq = { cat: txt(d.cat, 60), vendor: txt(d.vendor, 40), items, need: /^\d{4}-\d{2}-\d{2}$/.test(d.need || "") ? d.need : "" };
        line = `${type === "order" ? "발주" : "견적"} ${rq.cat} ${items[0].name}${items.length > 1 ? " 외 " + (items.length - 1) + "건" : ""}`;
      } else if (type === "take") { // 자재마당에서 가져가기
        const src = await db.prepare("SELECT site,site_no,rq FROM recs WHERE id=? AND kind='left' AND deleted=0").bind(txt(d.ref, 40)).first();
        let sd = {}; try { sd = JSON.parse((src && src.rq) || "{}"); } catch (e) {}
        if (!src || sd.to !== "자재마당") return ERR("자재마당에서 그 자재를 찾지 못했습니다");
        if (src.site_no === siteNo) return ERR("같은 현장으로는 가져갈 수 없습니다");
        rq = { ref: txt(d.ref, 40), item: sd.item || "", qty: txt(d.qty, 30) || sd.qty || "", from: src.site, fromNo: src.site_no };
        line = `자재마당 ${rq.item} ${rq.qty} ← ${src.site}`;
      } else {
        const item = txt(d.item, 80); if (!item) return ERR("남은 자재가 무엇인지 적어 주세요");
        if (d.to === "창고") d.to = "자재마당";
        const to = ["다른 현장", "자재마당", "반품", "폐기"].includes(d.to) ? d.to : "자재마당";
        if (to === "다른 현장" && !txt(d.toNo, 8)) return ERR("보낼 현장을 골라 주세요");
        rq = { item, qty: txt(d.qty, 30), amt: Math.round(num(d.amt, 0, 1e10) || 0), to, toSite: to === "다른 현장" ? txt(d.toSite, 120) : "", toNo: to === "다른 현장" ? txt(d.toNo, 8) : "" };
        line = `${item} ${rq.qty} → ${to}${rq.toSite ? " " + rq.toSite : ""}`;
      }
      const id = crypto.randomUUID().slice(0, 13).replace(/-/g, "") + Date.now().toString(36).slice(-4), ym = date.slice(0, 7);
      let fileKey = null, fileName = null, fileType = null; const file = f.get("file");
      if (type !== "crew" && file && typeof file === "object" && file.size) {
        if (file.size > 15 * 1024 * 1024) return ERR("파일이 15MB를 넘습니다");
        fileName = String(file.name || "file").replace(/[\\/:*?"<>|]/g, "_").slice(-80); fileType = file.type || "application/octet-stream";
        fileKey = `jeongsan/${ym}/${me.no}/${id}${(fileName.match(/\.[A-Za-z0-9]{1,5}$/) || [""])[0].toLowerCase()}`;
        await env.JSR2.put(fileKey, file.stream(), { httpMetadata: { contentType: fileType } });
      }
      await db.prepare("INSERT INTO recs(id,no,name,kind,ym,date,site,site_no,cat,amount,pay,memo,file_key,file_name,file_type,created,rq,how,rqs) VALUES(?,?,?,?,?,?,?,?,?,0,'',?,?,?,?,?,?,'pick',?)")
        .bind(id, me.no, me.name, type, ym, date, site, siteNo, "현장입력", txt(f.get("memo"), 300), fileKey, fileName, fileType, nowStr(), JSON.stringify(rq), ["order", "rfq", "take"].includes(type) ? "대기" : null).run();
      await log(db, who, { crew: "오늘투입", recv: "입고확인", left: "남은자재", order: "발주요청", rfq: "견적요청", take: "자재마당가져감" }[type], `${date} ${site} — ${line}`.slice(0, 300));
      return J({ ok: true, id, line });
    }

    // 내 기록(전권은 ?all=1 로 전체)
    if (r0 === "recs" && m === "GET") {
      const q = new URL(req.url).searchParams;
      const ym = q.get("ym") || today().slice(0, 7);
      const all = full && q.get("all") === "1";
      const rs = all
        ? await db.prepare("SELECT * FROM recs WHERE ym=? AND deleted=0 AND kind NOT IN ('crew','recv','left','order','rfq','take') ORDER BY date DESC, created DESC").bind(ym).all()
        : await db.prepare("SELECT * FROM recs WHERE ym=? AND no=? AND deleted=0 AND kind NOT IN ('crew','recv','left','order','rfq','take') ORDER BY date DESC, created DESC").bind(ym, me.no).all();
      return J({ ok: true, ym, list: rs.results.map(({ synced, ...x }) => x) });
    }
    if (r0 === "recs" && m === "DELETE" && path[1]) {
      const r = await db.prepare("SELECT * FROM recs WHERE id=?").bind(path[1]).first();
      if (!r || r.deleted) return ERR("없는 기록", 404);
      if (r.no !== me.no && !full) return ERR("내 기록만 지울 수 있습니다", 403);
      const closed = (await meta(db, "closed")) || {};
      if (closed[r.ym]) return ERR("마감된 달은 지울 수 없습니다");
      await db.prepare("UPDATE recs SET deleted=1, synced=0 WHERE id=?").bind(r.id).run();
      await log(db, who, "경비삭제", `${r.date} ${r.site} ${r.cat} ${r.amount}원 (올린 사람 ${r.no} ${r.name})`);
      return J({ ok: true });
    }
    // Rev03: 자동 배정·미분류 현장 고치기 (본인 기록 또는 전권, 마감 전)
    if (r0 === "recs" && m === "PATCH" && path[1]) {
      const r = await db.prepare("SELECT * FROM recs WHERE id=?").bind(path[1]).first();
      if (!r || r.deleted) return ERR("없는 기록", 404);
      if (r.no !== me.no && !full) return ERR("내 기록만 고칠 수 있습니다", 403);
      const closed = (await meta(db, "closed")) || {};
      if (closed[r.ym]) return ERR("마감된 달은 고칠 수 없습니다");
      const b = await req.json(); const site = String(b.site || "").slice(0, 120);
      const owner = await db.prepare("SELECT * FROM staff WHERE no=?").bind(r.no).first();
      const rule = await getRule(db);
      if (!site || site === UNSORTED) return ERR("현장을 골라 주세요");
      if (site === SALES && !isCeo(me) && !rule.staffSales) return ERR("영업비는 대표님만 고를 수 있습니다");
      if (isCeo(owner) && rule.ceoSales === "all" && site !== SALES) return ERR("대표님 계정 경비는 영업비로 정리됩니다(설정: 전부 영업비)");
      const sites = (await sitesWithLoc(db)).list;
      const hit = sites.find((s) => s.name === site);
      if (!hit && !["본사·공통", SALES].includes(site)) return ERR("없는 현장입니다");
      const auto = `고침: ${r.site} → ${site} (${who}, ${nowStr().slice(5, 16)})`;
      await db.prepare("UPDATE recs SET site=?, site_no=?, auto=?, how='fix', synced=0 WHERE id=?").bind(site, hit ? hit.no : "", auto, r.id).run();
      await log(db, who, "현장변경", `${r.date} ${r.amount}원 ${r.site} → ${site} (올린 사람 ${r.no} ${r.name})`);
      return J({ ok: true, site, auto });
    }
    if (r0 === "file" && m === "GET" && path[1]) {
      const r = await db.prepare("SELECT * FROM recs WHERE id=?").bind(path[1]).first();
      if (!r || !r.file_key || (r.no !== me.no && !full)) return ERR("볼 수 없습니다", 403);
      if (r.file_key.startsWith("room/")) return ERR("볼 수 없습니다", 403);
      const o = await env.JSR2.get(r.file_key);
      if (!o) return ERR("파일 없음", 404);
      return new Response(o.body, { headers: { "content-type": r.file_type || "application/octet-stream", "cache-control": "private, max-age=3600" } });
    }

    // 월 보고: 직원별 · 현장별 · 구분별
    if (r0 === "report" && m === "GET") return J(await report(db, new URL(req.url).searchParams.get("ym"), full ? null : me.no));

    // ───── 전권 전용
    if (!full) return ERR("전권 직원만 쓸 수 있습니다", 403);
    if (r0 === "close" && m === "POST") {
      const b = await req.json(); const ym = String(b.ym || "").slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) return ERR("월(YYYY-MM)을 주세요");
      const closed = (await meta(db, "closed")) || {};
      if (b.open) delete closed[ym]; else closed[ym] = { at: nowStr(), by: who };
      await meta(db, "closed", closed);
      await log(db, who, b.open ? "월마감해제" : "월마감", ym);
      return J({ ok: true, closed });
    }
    // 현장 위치 등록: 지금 휴대폰 위치(현장에 서서 누름) 또는 주소
    if (r0 === "siteloc" && m === "POST") {
      const b = await req.json(); const no = String(b.no || "");
      const site = (await sitesWithLoc(db)).list.find((s) => s.no === no);
      if (!site) return ERR("없는 현장");
      let p = null;
      if (b.addr) { const g = await geocode(env, b.addr); if (!g) return ERR("주소에서 지역을 못 찾았습니다(시·군·구까지 넣어 주세요)"); p = { lat: g.lat, lng: g.lng, addr: String(b.addr).slice(0, 160), src: "앱 주소 · " + g.src }; }
      else if (isFinite(+b.lat) && isFinite(+b.lng) && +b.lat) p = { lat: +b.lat, lng: +b.lng, addr: "", src: "앱 현장에서 위치 저장" };
      else return ERR("위치 또는 주소를 주세요");
      const loc = (await meta(db, "siteloc")) || {}; loc[no] = Object.assign(p, { at: nowStr(), by: who }); await meta(db, "siteloc", loc);
      await log(db, who, "현장위치", `${no} ${site.name} ← ${p.src} ${p.addr || p.lat.toFixed(4) + "," + p.lng.toFixed(4)}`);
      return J({ ok: true, loc: loc[no] });
    }
    // Rev03: 분류 규칙 설정 — 대표님만 (대표 영업비 범위 · 비교 현장 범위)
    if (r0 === "rule" && m === "POST") {
      if (!isCeo(me)) return ERR("분류 규칙은 대표님만 바꿀 수 있습니다", 403);
      const b = await req.json(); const r = await getRule(db);
      if (["all", "pick", "both"].includes(b.ceoSales)) r.ceoSales = b.ceoSales;
      if (b.ceoKm !== undefined) { const v = Number(b.ceoKm); if (!isFinite(v) || v < 1 || v > 200) return ERR("현장 근처 기준은 1~200km"); r.ceoKm = Math.round(v); }
      if (b.staffSales !== undefined) r.staffSales = !!b.staffSales;
      if (["active", "all"].includes(b.scope)) r.scope = b.scope;
      if (b.maxKm !== undefined) { const v = Number(b.maxKm); if (!isFinite(v) || v < 0 || v > 1000) return ERR("거리 기준은 0~1000km"); r.maxKm = Math.round(v); }
      await meta(db, "rule", r);
      await log(db, who, "분류규칙", `대표 영업비=${r.ceoSales === "all" ? "전부" : r.ceoSales === "both" ? "현장 " + r.ceoKm + "km 밖이거나 영업 표시" : "현장 안 고른 것만"} · 직원 영업 표시=${r.staffSales ? "허용" : "안 됨"} · 비교 현장=${r.scope === "all" ? "33곳 전체" : "진행 현장만"} · 먼 현장=${r.maxKm > 0 ? r.maxKm + "km 넘으면 미분류" : "거리 무관 자동 배정"}`);
      return J({ ok: true, rule: r });
    }
    if (r0 === "staff" && m === "GET") {
      const rs = await db.prepare("SELECT * FROM staff ORDER BY no").all();
      return J({ ok: true, list: rs.results.map(pubStaff) });
    }
    if (r0 === "staff" && m === "POST") {
      const b = await req.json();
      const no = String(b.no || "").trim(), name = String(b.name || "").trim();
      if (!/^\d{3,6}$/.test(no) || !name) return ERR("직원번호(숫자 3~6자리)와 이름을 넣어 주세요");
      if (!/^\d{4,6}$/.test(String(b.pin || ""))) return ERR("비번은 숫자 4~6자리");
      const old = await db.prepare("SELECT * FROM staff WHERE no=?").bind(no).first();
      if (old && old.active && !b.reset) return ERR("이미 쓰는 번호입니다");
      if (old && isCeo(old) && !isCeo(me)) return ERR("대표님 계정은 여기서 바꿀 수 없습니다");
      if (/대표/.test(name) && !isCeo(me) && !(old && isCeo(old))) return ERR("이름에 '대표'는 대표님 계정만 쓸 수 있습니다");
      const ph = normPh(b.phone);
      if (ph && !okPh(ph)) return ERR("휴대폰 번호 형식이 맞지 않습니다 (예: 010-1234-5678)");
      if (ph) { const dup = await db.prepare("SELECT no,name FROM staff WHERE phone=? AND no<>? AND active=1").bind(ph, no).first(); if (dup) return ERR(`이미 ${dup.no} ${dup.name}에게 등록된 휴대폰입니다`); }
      const h = await pinHash(b.pin), role = b.role === "full" ? "full" : "staff";
      await db.prepare("INSERT INTO staff(no,name,role,pin_salt,pin_hash,active,created) VALUES(?,?,?,?,?,1,?) ON CONFLICT(no) DO UPDATE SET name=excluded.name, role=excluded.role, pin_salt=excluded.pin_salt, pin_hash=excluded.pin_hash, active=1, fails=0, lock_until=NULL")
        .bind(no, name, role, h.salt, h.hash, nowStr()).run();
      if (ph) await db.prepare("UPDATE staff SET phone=? WHERE no=?").bind(ph, no).run();
      if (normTitle(b.title)) await db.prepare("UPDATE staff SET title=? WHERE no=?").bind(normTitle(b.title), no).run();
      await log(db, who, old ? (b.reset ? "비번초기화" : "직원재등록") : "직원추가", `${no} ${name} (${role === "full" ? "전권" : "일반"})${ph ? " 휴대폰 등록" : ""}`);
      return J({ ok: true });
    }
    if (r0 === "staff" && m === "PATCH" && path[1]) { // 직함·휴대폰·권한 바꾸기 (보낸 칸만 바꿈, 휴대폰 빈칸=지움)
      const s = await db.prepare("SELECT * FROM staff WHERE no=? AND active=1").bind(path[1]).first();
      if (!s) return ERR("없는 직원", 404);
      const b = await req.json(); const sets = [], vals = [], notes = [];
      if (b.phone != null) {
        const ph = normPh(b.phone);
        if (ph && !okPh(ph)) return ERR("휴대폰 번호 형식이 맞지 않습니다 (예: 010-1234-5678)");
        if (ph) { const dup = await db.prepare("SELECT no,name FROM staff WHERE phone=? AND no<>? AND active=1").bind(ph, s.no).first(); if (dup) return ERR(`이미 ${dup.no} ${dup.name}에게 등록된 휴대폰입니다`); }
        if (ph !== (s.phone || "")) { sets.push("phone=?"); vals.push(ph || null); notes.push("휴대폰 " + (ph ? ph.slice(0, 3) + "-****-" + ph.slice(-4) : "(지움)")); }
      }
      if (b.title != null) {
        const t = normTitle(b.title);
        if (t !== (s.title || "")) { sets.push("title=?"); vals.push(t || null); notes.push("직함 " + (t || "(지움)")); }
      }
      if (b.role != null) {
        if (!["full", "staff"].includes(b.role)) return ERR("권한 값이 잘못됐습니다");
        const role = b.role;
        if (role !== s.role) {
          if (s.no === me.no) return ERR("본인 권한은 바꿀 수 없습니다");
          if (isCeo(s)) return ERR("대표님 계정 권한은 바꿀 수 없습니다");
          if (role === "staff") { const c = await db.prepare("SELECT COUNT(*) n FROM staff WHERE role='full' AND active=1 AND no<>?").bind(s.no).first(); if (!c || !c.n) return ERR("전권 직원이 한 명은 남아야 합니다"); }
          sets.push("role=?"); vals.push(role); notes.push("권한 " + (role === "full" ? "전권" : "일반"));
        }
      }
      if (!sets.length) return J({ ok: true, same: true });
      await db.prepare(`UPDATE staff SET ${sets.join(",")} WHERE no=?`).bind(...vals, s.no).run();
      await log(db, who, "직원수정", `${s.no} ${s.name} · ${notes.join(" · ")}`);
      return J({ ok: true });
    }
    if (r0 === "staff" && m === "DELETE" && path[1]) {
      if (path[1] === me.no) return ERR("본인은 지울 수 없습니다");
      const s = await db.prepare("SELECT * FROM staff WHERE no=?").bind(path[1]).first();
      if (!s) return ERR("없는 직원", 404);
      if (isCeo(s)) return ERR("대표님 계정은 지울 수 없습니다");
      await db.prepare("UPDATE staff SET active=0 WHERE no=?").bind(s.no).run(); // 기록 보존 위해 비활성만
      await log(db, who, "직원삭제", `${s.no} ${s.name}`);
      return J({ ok: true });
    }
    if (r0 === "logs" && m === "GET") {
      const rs = await db.prepare("SELECT at,who,act,detail FROM logs ORDER BY id DESC LIMIT 200").all();
      return J({ ok: true, list: rs.results });
    }
    return ERR("없는 주소", 404);
  } catch (e) {
    return ERR("서버 오류: " + (e && e.message), 500);
  }
}

async function report(db, ym, onlyNo) {
  ym = /^\d{4}-\d{2}$/.test(ym || "") ? ym : today().slice(0, 7);
  const rs = onlyNo
    ? await db.prepare("SELECT no,name,site,cat,kind,SUM(amount) amt,COUNT(*) n FROM recs WHERE ym=? AND deleted=0 AND kind NOT IN ('req','crew','recv','left','order','rfq','take') AND no=? GROUP BY no,name,site,cat,kind ORDER BY no,site,cat").bind(ym, onlyNo).all()
    : await db.prepare("SELECT no,name,site,cat,kind,SUM(amount) amt,COUNT(*) n FROM recs WHERE ym=? AND deleted=0 AND kind NOT IN ('req','crew','recv','left','order','rfq','take') GROUP BY no,name,site,cat,kind ORDER BY no,site,cat").bind(ym).all();
  const closed = (await meta(db, "closed")) || {};
  return { ok: true, ym, closed: closed[ym] || null, rows: rs.results };
}
