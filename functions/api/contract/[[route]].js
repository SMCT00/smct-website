// /api/contract/* — 휴대폰 근로계약서 (2026-12-25, 같은 날 교부·문구 보완) · 작업팀 약정서와 현장앱 요청(2026-12-26)
// · 근로자는 문자로 받은 주소(토큰)로만 들어온다. 로그인 없음 — 토큰이 열쇠(32자 무작위)
// · 만들기·승인·반려·가져가기는 대표님 PC 정산앱만(x-sync-key). 주민등록번호는 받지 않는다(생년월일만)
// · 확정된 계약서는 근로자가 문자 주소로 언제든 다시 볼 수 있게 3년(근로기준법 제42조 보존 기간) 둔다. 확정 전 것은 30일 뒤 지운다
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const ERR = (m, s = 400) => J({ ok: false, err: m }, s);
const kst = () => new Date(Date.now() + 9 * 3600e3);
const nowStr = () => kst().toISOString().slice(0, 19).replace("T", " ");
const txt = (v, n) => String(v == null ? "" : v).replace(/[\r\n\t<>]+/g, " ").trim().slice(0, n);
const KEEP_DAYS = 30, KEEP_OK_DAYS = 1100, SMS_WAIT_DAYS = 3, REQ_DAYS = 90;
const DOC = (o) => (o && o.kind === "team" ? "작업팀 약정서" : "근로계약서"); // 2026-12-26 body.kind: day(근로계약서) · team(작업팀 약정서 — 팀장 서명, 팀원은 각자 근로계약서)
export const REQ_DDL = "CREATE TABLE IF NOT EXISTS ct_req(id TEXT PRIMARY KEY, no TEXT, who TEXT, site TEXT, site_no TEXT, kind TEXT, data TEXT, status TEXT NOT NULL DEFAULT 'wait', note TEXT, created TEXT, created_ms INTEGER)"; // 현장앱에서 넣은 계약 요청(사무실 PC가 가져가 문자를 보냄)
export const CT_DDL = "CREATE TABLE IF NOT EXISTS contracts(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, phone TEXT, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'sent', sign TEXT, note TEXT, created TEXT, created_ms INTEGER, signed_at TEXT, synced INTEGER NOT NULL DEFAULT 1, tries INTEGER NOT NULL DEFAULT 0)";
let ready = false;
async function init(db) {
  if (ready) return;
  await db.prepare(CT_DDL).run(); await db.prepare(REQ_DDL).run();
  for (const c of ["sms_id INTEGER", "seen_at TEXT"]) { try { await db.prepare(`ALTER TABLE contracts ADD COLUMN ${c}`).run(); } catch (e) {} }
  // 문자 대기열(입장 인증과 같은 표 — 이미 있으면 그대로)
  await db.prepare("CREATE TABLE IF NOT EXISTS gate_relay(id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER NOT NULL, to_phone TEXT, text TEXT, status TEXT NOT NULL DEFAULT 'wait', tries INTEGER NOT NULL DEFAULT 0, done_at TEXT, err TEXT)").run();
  ready = true;
}
// 대표님 PC 문자중계 대기열에 넣는다. 인증 문자는 10분 지나면 버리지만, 계약 문자는 PC가 꺼져 있어도 3일은 기다리게 created 를 3일 뒤로 적는다 → 대기열 번호(없으면 null)
async function sms(db, phone, text) {
  try { const r = await db.prepare("INSERT INTO gate_relay(created,to_phone,text) VALUES(?,?,?) RETURNING id").bind(Date.now() + SMS_WAIT_DAYS * 86400e3, phone, text).first(); return r ? r.id : null; } catch (e) { return null; }
}
export async function onRequest({ request: req, env, params }) {
  const db = env.JSDB; if (!db) return ERR("저장소 설정 전입니다", 503);
  const p = params.route || [], r0 = p[0] || "", r1 = p[1] || "", m = req.method, url = new URL(req.url);
  try {
    await init(db);
    if (r0 === "sync") {
      if (!env.JS_SYNC_KEY || req.headers.get("x-sync-key") !== env.JS_SYNC_KEY) return ERR("권한 없음", 403);
      await db.prepare("DELETE FROM contracts WHERE (status<>'ok' AND created_ms<?) OR created_ms<?").bind(Date.now() - KEEP_DAYS * 86400e3, Date.now() - KEEP_OK_DAYS * 86400e3).run();
      if (r1 === "new" && m === "PUT") { // {id, token, phone, body}
        const b = await req.json(); const id = txt(b.id, 40), token = txt(b.token, 64), phone = String(b.phone || "").replace(/\D/g, "");
        if (!id || !/^[a-f0-9]{32}$/.test(token) || !/^01\d{8,9}$/.test(phone) || !b.body) return ERR("보낼 내용이 모자랍니다");
        const body = JSON.stringify(b.body); if (body.length > 20000) return ERR("계약 내용이 너무 깁니다");
        await db.prepare("INSERT INTO contracts(id,token,phone,body,status,created,created_ms) VALUES(?,?,?,?,'sent',?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body, phone=excluded.phone, status=CASE WHEN contracts.status='ok' THEN 'ok' ELSE 'sent' END, note=NULL")
          .bind(id, token, phone, body, nowStr(), Date.now()).run();
        const sid = await sms(db, phone, `[SMCT건설] ${DOC(b.body)}를 확인하고 서명해 주세요. ${url.origin}/c/?t=${token}`);
        await db.prepare("UPDATE contracts SET sms_id=? WHERE id=?").bind(sid, id).run();
        return J({ ok: true, sms: sid != null });
      }
      if (r1 === "pending" && m === "GET") { // 서명·열람이 새로 생긴 것 + 최근 2주 문자 상태(wait 대기 · sent 나감 · fail/expired 실패)
        const rs = await db.prepare("SELECT id,status,sign,signed_at,seen_at FROM contracts WHERE synced=0 LIMIT 50").all();
        const sm = await db.prepare("SELECT c.id id, g.status st, g.err err FROM contracts c JOIN gate_relay g ON g.id=c.sms_id WHERE c.created_ms>? LIMIT 300").bind(Date.now() - 14 * 86400e3).all();
        return J({ ok: true, list: rs.results, sms: sm.results });
      }
      if (r1 === "ack" && m === "POST") { const b = await req.json(); for (const id of (b.ids || []).slice(0, 50)) await db.prepare("UPDATE contracts SET synced=1 WHERE id=?").bind(String(id)).run(); return J({ ok: true }); }
      if (r1 === "state" && m === "PUT") { // {id, state:'ok'|'back'|'cancel', note, wage?}
        const b = await req.json(); const c = await db.prepare("SELECT token,phone,body,status FROM contracts WHERE id=?").bind(txt(b.id, 40)).first();
        if (!c) return ERR("그 계약서를 찾지 못했습니다", 404);
        if (!["ok", "back", "cancel"].includes(b.state)) return ERR("상태가 이상합니다");
        let body = c.body, o = {}; try { o = JSON.parse(body); } catch (e) {}
        if (b.state === "ok" && b.wage) { o.wage = Math.round(Number(b.wage)) || o.wage; body = JSON.stringify(o); }
        // 같은 상태로 다시 부르면(확정 문자 다시 보내기) 근로자가 연 기록은 그대로 둔다
        await db.prepare("UPDATE contracts SET status=?, note=?, body=?, seen_at=CASE WHEN ?=1 THEN seen_at ELSE NULL END WHERE id=?").bind(b.state, txt(b.note, 200), body, c.status === b.state ? 1 : 0, txt(b.id, 40)).run();
        let sid = null; const link = `${url.origin}/c/?t=${c.token}`;
        if (b.state === "back") sid = await sms(db, c.phone, `[SMCT건설] ${DOC(o)}를 다시 확인해 주세요(${txt(b.note, 30) || "금액 확인"}). ${link}`);
        // 확정 문자에는 근로조건 요지를 같이 적어 근로자 휴대폰에 남게 한다(전자문서 교부)
        if (b.state === "ok" && o.kind === "team") sid = await sms(db, c.phone, `[SMCT건설] 작업팀 약정이 확정되었습니다.\n현장: ${txt(o.site, 60)}\n맡은 일: ${txt(o.job, 30)}\n기간: ${txt(o.from, 10)}~${txt(o.to, 10) || "공사(공정) 끝나는 날"}\n${o.unit ? "물량·단가: " + txt(o.unit, 80) + "\n" : ""}${Number(o.wage) ? "약정 금액: " + Number(o.wage).toLocaleString("ko-KR") + "원\n" : ""}약정서(언제든 다시 볼 수 있습니다): ${link}`);
        else if (b.state === "ok") sid = await sms(db, c.phone, `[SMCT건설] 근로계약이 확정되었습니다.\n현장: ${txt(o.site, 60)}\n하는 일: ${txt(o.job, 30)}\n기간: ${txt(o.from, 10)}~${txt(o.to, 10) || "공사(공정) 끝나는 날"}\n일당: ${Number(o.wage || 0).toLocaleString("ko-KR")}원\n계약서(언제든 다시 볼 수 있습니다): ${link}`);
        if (b.state !== "cancel") await db.prepare("UPDATE contracts SET sms_id=? WHERE id=?").bind(sid, txt(b.id, 40)).run();
        return J({ ok: true, sms: sid != null });
      }
      if (r1 === "req" && m === "GET") {
        await db.prepare("DELETE FROM ct_req WHERE created_ms<?").bind(Date.now() - REQ_DAYS * 86400e3).run();
        const rs = await db.prepare("SELECT id,no,who,site,site_no,kind,data,created FROM ct_req WHERE status='wait' ORDER BY created_ms LIMIT 30").all();
        return J({ ok: true, list: rs.results });
      }
      if (r1 === "reqdone" && m === "PUT") { // {id, ok, note}
        const b = await req.json(); const q = await db.prepare("SELECT data FROM ct_req WHERE id=? AND status='wait'").bind(txt(b.id, 40)).first();
        if (!q) return J({ ok: true, n: 0 });
        let d = {}; try { d = JSON.parse(q.data || "{}"); } catch (e) {}
        const hide = (v) => String(v || "").replace(/^(\d{3})\d+(\d{4})$/, "$1-****-$2"); // 문자를 보낸 뒤에는 번호를 남기지 않는다
        if (d.phone) d.phone = hide(d.phone);
        for (const x of Array.isArray(d.members) ? d.members : []) if (x && x.phone) x.phone = hide(x.phone);
        await db.prepare("UPDATE ct_req SET status=?, note=?, data=? WHERE id=?").bind(b.ok ? "done" : "fail", txt(b.note, 120), JSON.stringify(d), txt(b.id, 40)).run();
        return J({ ok: true, n: 1 });
      }
      return ERR("없는 주소", 404);
    }
    // ───── 근로자(토큰)
    const t = String(url.searchParams.get("t") || "");
    if (!/^[a-f0-9]{32}$/.test(t)) return ERR("주소가 잘못되었습니다. 문자로 받은 주소를 다시 눌러 주세요", 404);
    const c = await db.prepare("SELECT * FROM contracts WHERE token=?").bind(t).first();
    if (!c || c.status === "cancel") return ERR("없거나 기한이 지난 계약서입니다. 회사에 다시 보내 달라고 해 주세요", 404);
    if (r0 === "view" && m === "GET") {
      let sign = null; try { sign = c.sign ? JSON.parse(c.sign) : null; } catch (e) {}
      // 확정된 계약서를 근로자가 처음 연 때를 남긴다(교부 확인). 사무실에서 여는 것(v=office)은 세지 않는다
      if (c.status === "ok" && !c.seen_at && url.searchParams.get("v") !== "office") await db.prepare("UPDATE contracts SET seen_at=?, synced=0 WHERE id=?").bind(nowStr(), c.id).run();
      const { no: _n, req: _q, ...pub } = JSON.parse(c.body); // no(현장 번호)·req(요청한 직원)는 현장앱 목록용
      return J({ ok: true, status: c.status, note: c.note || "", body: pub, sign, signedAt: c.signed_at || "" });
    }
    if (r0 === "sign" && m === "POST") {
      if (c.status === "ok") return ERR("이미 확정된 계약서입니다");
      if (c.status === "signed") return ERR("이미 서명해 보냈습니다. 회사 확인을 기다려 주세요");
      if (c.tries >= 20) return ERR("너무 여러 번 시도했습니다. 회사에 연락해 주세요", 429);
      await db.prepare("UPDATE contracts SET tries=tries+1 WHERE id=?").bind(c.id).run();
      const b = await req.json(); const name = txt(b.name, 20).replace(/\s+/g, ""), birth = String(b.birth || "").replace(/\D/g, ""), addr = txt(b.addr, 100);
      const wage = Math.round(Number(String(b.wage || "").replace(/[^\d]/g, ""))) || 0;
      let o = {}; try { o = JSON.parse(c.body); } catch (e) {}
      const team = o.kind === "team"; // 작업팀 약정서: 금액은 약정 금액(물량·단가만 정했으면 비워도 됨)
      if (!/^[가-힣A-Za-z]{2,20}$/.test(name)) return ERR("이름을 적어 주세요");
      if (!/^\d{6}$/.test(birth) || +birth.slice(2, 4) < 1 || +birth.slice(2, 4) > 12 || +birth.slice(4) < 1 || +birth.slice(4) > 31) return ERR("생년월일 6자리를 적어 주세요 (예: 750312)");
      if (team) { if (!(wage >= 100000 && wage <= 2e10) && !(wage === 0 && o.unit)) return ERR("약정 금액을 숫자로 적어 주세요"); }
      else if (!(wage >= 10000 && wage <= 2000000)) return ERR("일당을 숫자로 적어 주세요");
      if (!b.a1 || !b.a2 || !b.a3) return ERR("확인란 세 곳에 모두 표시해 주세요");
      const sig = String(b.sig || ""); if (!/^data:image\/png;base64,[A-Za-z0-9+/=]{200,80000}$/.test(sig)) return ERR("서명란에 손가락으로 서명해 주세요");
      const sign = { name, birth, addr, wage, sig, at: nowStr(), agree: (team ? "약정 내용" : "근로조건") + " · 개인정보 보관 · 전자문서로 받기", ua: txt(req.headers.get("user-agent"), 120), ip: txt(req.headers.get("cf-connecting-ip"), 45) };
      await db.prepare("UPDATE contracts SET status='signed', sign=?, signed_at=?, synced=0, note=NULL WHERE id=?").bind(JSON.stringify(sign), sign.at, c.id).run();
      return J({ ok: true });
    }
    return ERR("없는 주소", 404);
  } catch (e) { return ERR("처리 중 오류: " + String(e && e.message || e).slice(0, 120), 500); }
}
