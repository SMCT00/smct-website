// SMCT 현장경비 앱(휴대폰) 서버 — Rev05 (2026-12-07: 대표님 답 "둘 다" — 현장과 무관한 경비 = ①주소가 어느 현장 근처(기본 10km)도 아닌 대표 경비 ②직원·대표가 '영업'으로 직접 표시한 경비) · Rev04 (2026-12-06: 가장 가까운 현장 자동 배정·거리 표시·고치기, 미분류, 대표 영업비=현장과 무관한 경비만 — 대표님 답 반영) — 홈페이지(Cloudflare Pages) 안에서 돈다
// 필요한 연결(Pages 설정 → Functions → Bindings):
//   JSDB  : D1 데이터베이스 (직원·경비기록·변경기록)
//   JSR2  : R2 버킷 (영수증 사진·카드내역 파일)
//   JS_SECRET   : 로그인 토큰 서명용 비밀값(아무 긴 글자)
//   JS_SYNC_KEY : 대표님 PC 동기화 프로그램 전용 키
//   (Rev02 선택) AI : Workers AI 연결 — 있으면 영수증 사진에서 날짜·금액·주소 자동 읽기
//   (Rev02 선택) KAKAO_REST_KEY : 카카오 지도 키 — 있으면 주소를 번지 단위로 정확히 찾음(없으면 시·군·구 대략)
// 원칙: 직원은 자기 기록만, 전권(대표·이민준부장·박다람부장·임지수과장)은 전체. 손익·접대비 숫자는 여기 없다.

import { REQ_DDL, CT_DDL } from "../contract/[[route]].js"; // 2026-12-26 현장앱 「계약서」 — 요청은 계약서 전용 표에 두고 사무실 PC가 1분마다 가져간다(전화번호가 드롭박스로 내려가지 않게)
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
  CT_DDL, REQ_DDL,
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
// ───── 2026-12-25 현장앱: 출퇴근(att)·보드판 사진(photo)·작업일보(ilbo)
const ATT_M = 300; // 현장 위치에서 이 거리(m) 안이면 현장으로 본다(+GPS 오차). 현장에 서서 저장한 위치일 때만 판정한다
// 기상청 '도시별 현재날씨' 관측 지점의 위치(가장 가까운 지점을 고르는 데만 쓰는 어림값)
const KMA = { 속초: [38.25, 128.56], 북춘천: [37.95, 127.75], 철원: [38.15, 127.3], 동두천: [37.9, 127.06], 파주: [37.89, 126.77], 대관령: [37.68, 128.72], 춘천: [37.9, 127.74], 백령도: [37.97, 124.71], 북강릉: [37.8, 128.86], 강릉: [37.75, 128.89], 동해: [37.51, 129.12], 서울: [37.57, 126.97], 인천: [37.48, 126.62], 원주: [37.34, 127.95], 울릉도: [37.48, 130.9], 수원: [37.26, 126.98], 영월: [37.18, 128.46], 충주: [36.97, 127.95], 서산: [36.78, 126.49], 울진: [36.99, 129.41], 청주: [36.64, 127.44], 대전: [36.37, 127.37], 추풍령: [36.22, 127.99], 안동: [36.57, 128.71], 상주: [36.41, 128.16], 포항: [36.03, 129.38], 군산: [36.01, 126.76], 대구: [35.88, 128.65], 전주: [35.84, 127.12], 울산: [35.58, 129.33], 창원: [35.17, 128.57], 광주: [35.17, 126.89], 부산: [35.1, 129.03], 통영: [34.85, 128.44], 목포: [34.82, 126.38], 여수: [34.74, 127.74], 흑산도: [34.69, 125.45], 완도: [34.4, 126.7], 고창: [35.35, 126.6], 순천: [35.02, 127.37], 홍성: [36.66, 126.69], 서청주: [36.64, 127.38], 제주: [33.51, 126.53], 고산: [33.29, 126.16], 성산: [33.39, 126.88], 서귀포: [33.25, 126.57], 진주: [35.16, 128.04], 강화: [37.71, 126.45], 양평: [37.49, 127.49], 이천: [37.26, 127.48], 인제: [38.06, 128.17], 홍천: [37.68, 127.88], 태백: [37.17, 128.99], 정선군: [37.38, 128.65], 제천: [37.16, 128.19], 보은: [36.49, 127.73], 천안: [36.76, 127.29], 보령: [36.33, 126.56], 부여: [36.27, 126.92], 금산: [36.11, 127.48], 세종: [36.49, 127.24], 부안: [35.73, 126.72], 임실: [35.61, 127.29], 정읍: [35.56, 126.84], 남원: [35.42, 127.4], 장수: [35.66, 127.52], 고창군: [35.43, 126.7], 영광군: [35.28, 126.48], 김해시: [35.23, 128.89], 순창군: [35.37, 127.13], 북창원: [35.23, 128.67], 양산시: [35.31, 129.02], 보성군: [34.76, 127.21], 강진군: [34.63, 126.77], 장흥: [34.69, 126.92], 해남: [34.55, 126.57], 고흥: [34.62, 127.28], 의령군: [35.32, 128.29], 함양군: [35.51, 127.75], 광양시: [34.94, 127.69], 진도군: [34.47, 126.26], 봉화: [36.94, 128.91], 영주: [36.87, 128.52], 문경: [36.63, 128.15], 청송군: [36.44, 129.04], 영덕: [36.53, 129.41], 의성: [36.36, 128.69], 구미: [36.13, 128.32], 영천: [35.98, 128.95], 경주시: [35.82, 129.2], 거창: [35.67, 127.91], 합천: [35.57, 128.17], 밀양: [35.49, 128.74], 산청: [35.41, 127.88], 거제: [34.89, 128.6], 남해: [34.82, 127.93], 북부산: [35.22, 128.96] };
// 기상청 관측표를 30분에 한 번만 읽어 둔다. 못 읽으면(4초 넘으면 포기) 앞서 읽은 것을 쓰고 10분 뒤 다시 읽는다
async function kmaNow(db, force) {
  const c = (await meta(db, "wx")) || null;
  if (!force && c && Date.now() - c.at < 30 * 60e3) return c;
  try {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 4000);
    const r = await fetch("https://www.weather.go.kr/w/weather/land/city-obs.do", { headers: { "user-agent": "Mozilla/5.0" }, signal: ac.signal });
    clearTimeout(tm);
    if (!r.ok) throw new Error("기상청 " + r.status);
    const h = await r.text(), st = {}, re = /<tr>\s*<td><a href="city-obs\.do\?[^"]*stn=(\d+)">([^<]+)<\/a><\/td>([\s\S]*?)<\/tr>/g; let m;
    while ((m = re.exec(h))) {
      const td = [...m[3].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => x[1].replace(/<[^>]+>|&nbsp;/g, "").trim());
      st[m[2].trim()] = [td[0] || "", td[2] || "", td[4] || "", td[7] || "", td[8] || ""]; // 현재일기 · 운량 · 기온 · 일강수 · 적설
    }
    if (Object.keys(st).length < 30) throw new Error("관측표를 읽지 못함");
    const ob = h.match(/(\d{4})\.(\d{2})\.(\d{2})\.(\d{2}):(\d{2})/);
    const v = { at: Date.now(), obs: ob ? `${ob[2]}/${ob[3]} ${ob[4]}:${ob[5]}` : "", st };
    await meta(db, "wx", v); return v;
  } catch (e) {
    const v = { at: Date.now() - 20 * 60e3, obs: c ? c.obs : "", st: c ? c.st : {}, stale: true, why: String(e && e.message || e).slice(0, 80) };
    await meta(db, "wx", v); return v;
  }
}
// 현장 위치에서 가장 가까운 관측 지점의 기온·강수, 하늘 상태는 그것을 관측하는 가장 가까운 지점(60km 안) 것
function wxAt(w, pt) {
  if (!w || !w.st || !pt) return null;
  const near = (pred) => { let b = null; for (const [n, v] of Object.entries(w.st)) { const p = KMA[n]; if (!p || !pred(v)) continue; const d = km(pt, { lat: p[0], lng: p[1] }); if (!b || d < b.d) b = { n, v, d }; } return b; };
  const a = near((v) => v[2] !== ""); if (!a) return null;
  const s = near((v) => v[0] !== "" || v[1] !== ""), rain = parseFloat(a.v[3]);
  let sky = "", src = a.n;
  if (s && s.d <= 60) {
    const t = s.v[0], c = parseFloat(s.v[1]);
    sky = /눈|진눈/.test(t) ? "눈" : /비|소나기|뇌우/.test(t) ? "비" : /맑음|구름조금/.test(t) ? "맑음" : /구름많음/.test(t) ? "구름 많음" : /흐림/.test(t) ? "흐림" : isFinite(c) ? (c <= 5 ? "맑음" : c <= 8 ? "구름 많음" : "흐림") : "";
    if (sky && s.n !== a.n) src += " · 하늘 " + s.n;
  }
  if (!sky && rain > 0) sky = "비";
  return { name: a.n, km: Math.round(a.d), temp: a.v[2], rain: isFinite(rain) && rain > 0 ? String(rain) : "", sky, obs: w.obs, src, stale: !!w.stale };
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
      if (r1 === "wx" && m === "GET") { const w = await kmaNow(db, true); return J({ ok: !!(w && !w.stale), n: Object.keys((w && w.st) || {}).length, obs: (w && w.obs) || "", why: (w && w.why) || "", sample: w && w.st ? { 목포: w.st["목포"] || null, 광주: w.st["광주"] || null } : null }); } // 2026-12-25 기상청 관측표가 읽히는지 확인(PC에서)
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
        if (Array.isArray(b.rows)) for (const x of b.rows) await db.prepare("UPDATE recs SET synced=1 WHERE id=? AND deleted=? AND created IS ? AND rq IS ? AND site IS ? AND memo IS ?").bind(x.id, x.deleted || 0, x.created ?? null, x.rq ?? null, x.site ?? null, x.memo ?? null).run(); // 2027-01-02 PC가 받은 내용 그대로일 때만 — 받는 사이 고친 것은 다음에 다시 내려간다
        else for (const id of b.ids || []) await db.prepare("UPDATE recs SET synced=1 WHERE id=?").bind(id).run();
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
    // 2026-12-26 계약서 — 일용 근로계약서·작업팀 약정서. 현장 직원은 이름·하는 일·상태만 본다(일당·전화번호·서명은 사무실 정산앱에만)
    if (r0 === "ct" && m === "GET") {
      const sn = String(new URL(req.url).searchParams.get("site_no") || "").slice(0, 8); if (!sn) return J({ ok: true, list: [] });
      const rq = await db.prepare("SELECT id,kind,who,data,status,note,created FROM ct_req WHERE site_no=? AND (status='wait' OR (status='fail' AND created_ms>?)) ORDER BY created_ms DESC LIMIT 40").bind(sn, Date.now() - 7 * 86400e3).all();
      const cs = await db.prepare("SELECT id,body,status,created FROM contracts WHERE json_extract(body,'$.no')=? ORDER BY created_ms DESC LIMIT 80").bind(sn).all();
      const list = [];
      for (const r of rq.results) { let d = {}; try { d = JSON.parse(r.data || "{}"); } catch (e) {} list.push({ id: r.id, kind: r.kind, name: d.name || "", job: d.job || "", team: d.team || "", st: r.status, note: r.status === "fail" ? r.note || "" : "", who: String(r.who || "").replace(/^\d+\s*/, ""), created: r.created }); }
      for (const c of cs.results) { let o = {}; try { o = JSON.parse(c.body); } catch (e) {} list.push({ id: c.id, kind: o.kind === "team" ? "team" : "day", name: o.name || "", job: o.job || "", team: o.team || "", st: c.status, note: "", who: o.req || "", created: c.created }); }
      return J({ ok: true, list });
    }
    if (r0 === "ct" && m === "POST") {
      const b = await req.json(), t = (v, n) => String(v == null ? "" : v).replace(/[\r\n\t<>]+/g, " ").trim().slice(0, n), num = (v) => { const s = String(v == null ? "" : v).replace(/[,\s원]/g, ""), q = /^(\d+(?:\.\d+)?)만$/.exec(s); return q ? Math.round(q[1] * 10000) : Math.round(Number(s.replace(/[^\d]/g, ""))) || 0; }; // "18만"도 받는다
      const kind = b.kind === "team" ? "team" : "day", name = t(b.name, 20).replace(/\s+/g, ""), phone = String(b.phone || "").replace(/\D/g, ""), sn = t(b.site_no, 8), site = t(b.site, 80), job = t(b.job, 40);
      if (!sn || !site) return ERR("현장을 골라 주세요");
      if (!/^[가-힣A-Za-z]{2,20}$/.test(name)) return ERR(kind === "team" ? "팀장 이름을 적어 주세요" : "이름을 적어 주세요");
      if (!/^01\d{8,9}$/.test(phone)) return ERR("휴대폰 번호를 확인해 주세요 (010으로 시작)");
      if (!job) return ERR(kind === "team" ? "맡은 일을 적어 주세요" : "하는 일을 적어 주세요");
      const from = t(b.from, 10), to = t(b.to, 10), DT = /^\d{4}-\d{2}-\d{2}$/;
      if (!DT.test(from) || (to && (!DT.test(to) || to < from))) return ERR("기간을 확인해 주세요");
      const wage = num(b.wage), [lo, hi] = kind === "team" ? [100000, 2e10] : [10000, 2000000];
      if (wage && !(wage >= lo && wage <= hi)) return ERR(kind === "team" ? "약정 금액을 확인해 주세요" : "일당을 확인해 주세요 (1만 원에서 200만 원)");
      const members = kind === "team" ? (Array.isArray(b.members) ? b.members : []).slice(0, 40).map((x) => ({ name: t(x && x.name, 20).replace(/\s+/g, ""), phone: String((x && x.phone) || "").replace(/\D/g, ""), wage: num(x && x.wage) })).filter((x) => /^[가-힣A-Za-z]{2,20}$/.test(x.name)) : [];
      for (const x of members) { if (x.phone && !/^01\d{8,9}$/.test(x.phone)) return ERR(`${x.name}: 휴대폰 번호를 확인해 주세요`); if (x.wage && !(x.wage >= 10000 && x.wage <= 2000000)) return ERR(`${x.name}: 일당을 확인해 주세요`); }
      if ((await db.prepare("SELECT COUNT(*) n FROM ct_req WHERE no=? AND created_ms>?").bind(me.no, Date.now() - 86400e3).first()).n >= 40) return ERR("하루에 보낼 수 있는 계약서 요청 수를 넘었습니다. 사무실에 알려 주세요", 429);
      if (await db.prepare("SELECT id FROM ct_req WHERE site_no=? AND kind=? AND json_extract(data,'$.name')=? AND created_ms>? AND status<>'fail' LIMIT 1").bind(sn, kind, name, Date.now() - 600e3).first()) return ERR("방금 같은 사람에게 요청했습니다. 아래 목록에서 상태를 확인해 주세요");
      const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
      await db.prepare("INSERT INTO ct_req(id,no,who,site,site_no,kind,data,status,created,created_ms) VALUES(?,?,?,?,?,?,?,'wait',?,?)")
        .bind(id, me.no, who, site, sn, kind, JSON.stringify({ name, phone, job, from, to, wage, team: t(b.team, 20), unit: kind === "team" ? t(b.unit, 120) : "", members }), nowStr(), Date.now()).run();
      await log(db, who, "계약서요청", `${site} · ${kind === "team" ? "작업팀 약정서" : "근로계약서"} · ${name}${members.length ? " 외 팀원 " + members.length + "명" : ""}`);
      return J({ ok: true, id });
    }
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
      const mine = await db.prepare("SELECT id,kind,date,site,site_no,rq,rqs,rqnote,memo,file_key,created,name,no FROM recs WHERE kind IN ('crew','recv','left','order','rfq','take','att','ilbo') AND deleted=0 AND date>=? AND (no=? OR ?=1) ORDER BY date DESC, created DESC LIMIT 160").bind(ago(30), me.no, full ? 1 : 0).all();
      const out = {};
      const typ = String(q.get("t") || ""), here = sn && ["att", "ilbo"].includes(typ) ? (await sitesWithLoc(db)).list.find((s) => s.no === sn) : null, hasLoc = !!here && typeof here.lat === "number" && typeof here.lng === "number";
      if (sn && ["order", "rfq", "recv"].includes(typ)) { // 2026-12-26 이 현장의 지난 발주·견적(다시 쓰기) + 발주마다 들어온 품목(입고 확인에서 고르기)
        const so = (await db.prepare("SELECT id,kind,date,rq,rqs,name FROM recs WHERE kind IN ('order','rfq') AND deleted=0 AND site_no=? AND date>=? ORDER BY date DESC, created DESC LIMIT 60").bind(sn, ago(90)).all()).results, got = {};
        if (typ === "recv") for (const r of (await db.prepare("SELECT rq FROM recs WHERE kind='recv' AND deleted=0 AND site_no=? AND date>=? AND rq LIKE '%\"ref\":%' ORDER BY created").bind(sn, ago(120)).all()).results) {
          let d; try { d = JSON.parse(r.rq || "{}"); } catch (e) { continue; }
          if (!d.ref) continue; const k = Number.isInteger(d.ri) && d.ri >= 0 ? d.ri : -1; // 나중에 적은 상태가 앞선 것을 덮는다. -1(전부)은 품목별 표시를 지우고 새로 시작
          if (k < 0) got[d.ref] = { [-1]: d.state || "맞음" }; else (got[d.ref] || (got[d.ref] = {}))[k] = d.state || "맞음";
        }
        out.sord = so.map((r) => { let d = {}; try { d = JSON.parse(r.rq || "{}"); } catch (e) {} return { id: r.id, kind: r.kind, date: r.date, st: r.rqs || "대기", name: r.name, cat: d.cat || "", vendor: d.vendor || "", items: Array.isArray(d.items) ? d.items : [], got: got[r.id] || {} }; });
      }
      if (typ === "photo") out.photos = (await db.prepare("SELECT id,date,site,site_no,rq,name,no,created FROM recs WHERE kind='photo' AND deleted=0 AND date>=? AND (no=? OR ?=1) ORDER BY date DESC, created DESC LIMIT 60").bind(ago(14), me.no, full ? 1 : 0).all()).results;
      if (typ === "ilbo" && sn) { // 그날 내가 쓴 일보(고쳐 쓰기) + 그날 적힌 입고·사진 건수 + 오늘이면 기상청 날씨
        const il = await db.prepare("SELECT rq FROM recs WHERE kind='ilbo' AND deleted=0 AND site_no=? AND date=? AND no=? ORDER BY created DESC LIMIT 1").bind(sn, day, me.no).first();
        try { out.ilbo = il ? JSON.parse(il.rq || "{}") : null; } catch (e) { out.ilbo = null; }
        out.day = Object.fromEntries((await db.prepare("SELECT kind, COUNT(*) n FROM recs WHERE deleted=0 AND site_no=? AND date=? AND kind IN ('photo','recv') GROUP BY kind").bind(sn, day).all()).results.map((x) => [x.kind, x.n]));
        if (day === today()) { if (hasLoc) { out.wx = wxAt(await kmaNow(db), here); if (!out.wx) out.wxWhy = "기상청 날씨를 지금 읽지 못했습니다. 날씨를 골라 주세요."; } else out.wxWhy = "현장 위치가 등록되지 않아 날씨를 자동으로 넣지 못했습니다. 날씨를 골라 주세요."; }
      }
      const yard = await db.prepare("SELECT id,date,site,site_no,rq,memo,file_key,name FROM recs WHERE kind='left' AND deleted=0 AND rq LIKE '%\"to\":\"자재마당\"%' AND (rqs IS NULL OR rqs<>'소진') ORDER BY date DESC LIMIT 200").all();
      const pc = (await meta(db, "pcats")) || { list: [] };
      return J(Object.assign({ ok: true, roster: top(cnt), vendors: top(ven), equips: top(eqp), last, cur, mine: mine.results, yard: yard.results, pcats: pc.list }, out));
    }
    if (r0 === "field" && m === "POST") {
      const f = await req.formData();
      const type = ["crew", "recv", "left", "order", "rfq", "take", "att", "photo", "ilbo"].includes(f.get("type")) ? f.get("type") : "";
      if (!type) return ERR("무엇을 적는지 알 수 없습니다");
      const date = String(f.get("date") || today()).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today()) return ERR("날짜를 확인해 주세요 (내일 것은 적을 수 없습니다)");
      const site = String(f.get("site") || "").slice(0, 120), siteNo = String(f.get("site_no") || "").slice(0, 8);
      if (!site || !siteNo) return ERR("현장을 골라 주세요");
      let d; try { d = JSON.parse(String(f.get("data") || "{}")); } catch (e) { return ERR("내용을 읽지 못했습니다"); }
      const txt = (v, n) => String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").trim().slice(0, n);
      const num = (v, lo, hi) => { const x = Number(String(v == null ? "" : v).replace(/[^\d.]/g, "")); return isFinite(x) && x >= lo && x <= hi ? x : null; };
      let rq, line, cat = "현장입력", reuse = null; // reuse: 고쳐 적는 기록(지우고 새로 넣지 않고 그 기록을 바꾼다)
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
      } else if (type === "att") { // 출근·퇴근 — 누른 순간의 위치를 한 번 받아 현장까지의 거리만 남긴다(위치 자체는 저장하지 않음)
        if (date !== today()) return ERR("출근·퇴근은 오늘 것만 누를 수 있습니다");
        const act = d.act === "out" ? "out" : "in", lat = Number(d.lat), lng = Number(d.lng), acc = Math.round(num(d.acc, 0, 100000) || 0);
        if (!(lat > 32 && lat < 40 && lng > 123 && lng < 133)) return ERR("위치를 읽지 못했습니다. 휴대폰 위치(GPS)를 켜고 다시 눌러 주세요");
        const st = (await sitesWithLoc(db)).list.find((s) => s.no === siteNo);
        const has = !!st && typeof st.lat === "number" && typeof st.lng === "number", est = has && !String(st.locSrc || "").startsWith("앱 현장");
        const dist = has ? Math.round(km({ lat, lng }, st) * 1000) : null, t = nowStr().slice(11, 16);
        const prev = (await db.prepare("SELECT id,rq FROM recs WHERE kind='att' AND deleted=0 AND no=? AND site_no=? AND date=?").bind(me.no, siteNo, date).all()).results
          .filter((r) => { try { return JSON.parse(r.rq || "{}").act === act; } catch (e) { return false; } });
        if (act === "in" && prev.length) { let p = {}; try { p = JSON.parse(prev[0].rq || "{}"); } catch (e) {} return ERR(`오늘 ${p.t || ""} 출근이 이미 있습니다`); }
        if (prev.length) reuse = prev[0].id; // 퇴근을 다시 누르면 나중 시각으로 바꾼다
        for (const r of prev.slice(1)) await db.prepare("UPDATE recs SET deleted=1, synced=0 WHERE id=?").bind(r.id).run();
        rq = { act, t, m: dist, acc, est, ok: dist == null || est ? null : dist <= ATT_M + Math.min(acc, 200) };
        line = `${act === "in" ? "출근" : "퇴근"} ${t}` + (dist == null ? " · 이 현장은 위치가 등록되지 않아 거리는 남지 않습니다" : ` · 현장에서 ${dist >= 1000 ? (dist / 1000).toFixed(1) + "km" : dist + "m"}${est ? " (현장 위치가 어림값)" : ""}`);
      } else if (type === "photo") { // 보드판 사진 — 사진 한 장에 기록 하나(보드판은 휴대폰에서 사진에 그려 넣어 올린다)
        const work = txt(d.work, 40), place = txt(d.place, 40), text = txt(d.text, 80), pf = f.get("file");
        if (!work && !text) return ERR("공종이나 내용을 적어 주세요");
        if (!pf || typeof pf !== "object" || !pf.size || !String(pf.type || "").startsWith("image/")) return ERR("사진을 골라 주세요");
        rq = { work, place, text }; line = `사진 ${[work, place, text].filter(Boolean).join(" · ")}`; cat = "보드판";
      } else if (type === "ilbo") { // 작업일보 — 한 사람이 현장·날짜마다 한 장(다시 적으면 나중 것만). 인원·장비·입고·사진은 PC 정산앱이 그날 적은 것에서 붙인다
        const para = (v, n) => String(v == null ? "" : v).replace(/\r/g, "").split("\n").map((x) => x.replace(/[\t ]+/g, " ").replace(/^[-·•]\s*/, "").trim()).filter(Boolean).slice(0, 30).join("\n").slice(0, n);
        const work = para(d.work, 800); if (!work) return ERR("오늘 한 작업을 적어 주세요");
        const deg = (v) => { const x = String(v == null ? "" : v).replace(/[^\d.\-]/g, ""); return x && isFinite(Number(x)) && Math.abs(Number(x)) < 400 ? String(Number(x)) : ""; };
        rq = { wx: ["맑음", "구름 많음", "흐림", "비", "눈"].includes(d.wx) ? d.wx : "", temp: deg(d.temp), rain: deg(d.rain), wsrc: txt(d.wsrc, 40), work, next: para(d.next, 500), note: para(d.note, 500), mgr: txt(d.mgr, 20) };
        line = `작업일보 ${rq.wx}${rq.temp ? " " + rq.temp + "℃" : ""} — ${work.split("\n")[0].slice(0, 40)}`;
        const old = await db.prepare("SELECT id FROM recs WHERE kind='ilbo' AND site_no=? AND date=? AND no=? AND deleted=0 ORDER BY created DESC LIMIT 1").bind(siteNo, date, me.no).first();
        if (old) reuse = old.id;
      } else if (type === "recv") {
        const item = txt(d.item, 80); if (!item) return ERR("무엇이 들어왔는지 적어 주세요");
        rq = { vendor: txt(d.vendor, 40), item, qty: txt(d.qty, 30), state: ["맞음", "부족", "다름·불량"].includes(d.state) ? d.state : "맞음" };
        const ref = txt(d.ref, 40); // 2026-12-26 발주한 것에서 고른 입고 — 같은 현장의 발주일 때만 잇는다(ri: 품목 차례, -1은 전부)
        if (ref) { const o = await db.prepare("SELECT rq FROM recs WHERE id=? AND kind='order' AND deleted=0 AND site_no=?").bind(ref, siteNo).first();
          if (o) { let od = {}; try { od = JSON.parse(o.rq || "{}"); } catch (e) {} const n = (od.items || []).length, ri = Number(d.ri); rq.ref = ref; rq.ri = Number.isInteger(ri) && ri >= 0 && ri < n ? ri : -1; } }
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
      // 2026-12-29 같은 요청 번호(rid)가 다시 오면 새로 만들지 않는다(두 번 누름·답을 못 받고 다시 보냄)
      const rid = /^c[a-z0-9]{12,24}$/.test(String(f.get("rid") || "")) ? String(f.get("rid")) : "";
      if (rid && !reuse && (await db.prepare("SELECT id FROM recs WHERE id=? AND no=?").bind(rid, me.no).first())) return J({ ok: true, id: rid, line, dup: true });
      const id = rid || crypto.randomUUID().slice(0, 13).replace(/-/g, "") + Date.now().toString(36).slice(-4), ym = date.slice(0, 7);
      let fileKey = null, fileName = null, fileType = null; const file = f.get("file");
      if (!["crew", "att", "ilbo"].includes(type) && file && typeof file === "object" && file.size) {
        if (file.size > 15 * 1024 * 1024) return ERR("파일이 15MB를 넘습니다");
        fileName = String(file.name || "file").replace(/[\\/:*?"<>|]/g, "_").slice(-80); fileType = file.type || "application/octet-stream";
        fileKey = `jeongsan/${ym}/${me.no}/${id}${(fileName.match(/\.[A-Za-z0-9]{1,5}$/) || [""])[0].toLowerCase()}`;
        await env.JSR2.put(fileKey, file.stream(), { httpMetadata: { contentType: fileType } });
      }
      if (reuse) await db.prepare("UPDATE recs SET rq=?, memo=?, created=?, name=?, site=?, synced=0 WHERE id=?").bind(JSON.stringify(rq), txt(f.get("memo"), 300), nowStr(), me.name, site, reuse).run();
      else { const ins = await db.prepare("INSERT OR IGNORE INTO recs(id,no,name,kind,ym,date,site,site_no,cat,amount,pay,memo,file_key,file_name,file_type,created,rq,how,rqs) VALUES(?,?,?,?,?,?,?,?,?,0,'',?,?,?,?,?,?,'pick',?)")
        .bind(id, me.no, me.name, type, ym, date, site, siteNo, cat, txt(f.get("memo"), 300), fileKey, fileName, fileType, nowStr(), JSON.stringify(rq), ["order", "rfq", "take"].includes(type) ? "대기" : null).run(); if (!ins.meta.changes) return J({ ok: true, id, line, dup: true }); }
      await log(db, who, { crew: "오늘투입", recv: "입고확인", left: "남은자재", order: "발주요청", rfq: "견적요청", take: "자재마당가져감", att: "출퇴근", photo: "보드판사진", ilbo: "작업일보" }[type], `${date} ${site} — ${line}`.slice(0, 300));
      return J({ ok: true, id: reuse || id, line });
    }

    // 내 기록(전권은 ?all=1 로 전체)
    if (r0 === "recs" && m === "GET") {
      const q = new URL(req.url).searchParams;
      const ym = q.get("ym") || today().slice(0, 7);
      const all = full && q.get("all") === "1";
      const rs = all
        ? await db.prepare("SELECT * FROM recs WHERE ym=? AND deleted=0 AND kind NOT IN ('crew','recv','left','order','rfq','take','att','photo','ilbo') ORDER BY date DESC, created DESC").bind(ym).all()
        : await db.prepare("SELECT * FROM recs WHERE ym=? AND no=? AND deleted=0 AND kind NOT IN ('crew','recv','left','order','rfq','take','att','photo','ilbo') ORDER BY date DESC, created DESC").bind(ym, me.no).all();
      return J({ ok: true, ym, list: rs.results.map(({ synced, ...x }) => x) });
    }
    if (r0 === "recs" && m === "DELETE" && path[1]) {
      const r = await db.prepare("SELECT * FROM recs WHERE id=?").bind(path[1]).first();
      if (!r || r.deleted) return ERR("없는 기록", 404);
      if (r.no !== me.no && !full) return ERR("내 기록만 지울 수 있습니다", 403);
      if (r.kind === "att" && !full) return ERR("출근·퇴근 기록은 지울 수 없습니다. 잘못 눌렀으면 과장님께 알려 주세요", 403);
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
    ? await db.prepare("SELECT no,name,site,cat,kind,SUM(amount) amt,COUNT(*) n FROM recs WHERE ym=? AND deleted=0 AND kind NOT IN ('req','crew','recv','left','order','rfq','take','att','photo','ilbo') AND no=? GROUP BY no,name,site,cat,kind ORDER BY no,site,cat").bind(ym, onlyNo).all()
    : await db.prepare("SELECT no,name,site,cat,kind,SUM(amount) amt,COUNT(*) n FROM recs WHERE ym=? AND deleted=0 AND kind NOT IN ('req','crew','recv','left','order','rfq','take','att','photo','ilbo') GROUP BY no,name,site,cat,kind ORDER BY no,site,cat").bind(ym).all();
  const closed = (await meta(db, "closed")) || {};
  return { ok: true, ym, closed: closed[ym] || null, rows: rs.results };
}
