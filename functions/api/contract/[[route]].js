// /api/contract/* — 휴대폰 근로계약서 (2026-12-25)
// · 근로자는 문자로 받은 주소(토큰)로만 들어온다. 로그인 없음 — 토큰이 열쇠(32자 무작위, 30일 뒤 지움)
// · 만들기·승인·반려·가져가기는 대표님 PC 정산앱만(x-sync-key). 주민등록번호는 받지 않는다(생년월일만)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const ERR = (m, s = 400) => J({ ok: false, err: m }, s);
const kst = () => new Date(Date.now() + 9 * 3600e3);
const nowStr = () => kst().toISOString().slice(0, 19).replace("T", " ");
const txt = (v, n) => String(v == null ? "" : v).replace(/[\r\n\t<>]+/g, " ").trim().slice(0, n);
const KEEP_DAYS = 30;
async function init(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS contracts(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, phone TEXT, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'sent', sign TEXT, note TEXT, created TEXT, created_ms INTEGER, signed_at TEXT, synced INTEGER NOT NULL DEFAULT 1, tries INTEGER NOT NULL DEFAULT 0)").run();
}
async function sms(db, phone, text) { // 대표님 PC 문자중계 대기열(입장 인증과 같은 길)
  try { await db.prepare("INSERT INTO gate_relay(created,to_phone,text) VALUES(?,?,?)").bind(Date.now(), phone, text).run(); return true; } catch (e) { return false; }
}
export async function onRequest({ request: req, env, params }) {
  const db = env.JSDB; if (!db) return ERR("저장소 설정 전입니다", 503);
  const p = params.route || [], r0 = p[0] || "", r1 = p[1] || "", m = req.method, url = new URL(req.url);
  try {
    await init(db);
    if (r0 === "sync") {
      if (!env.JS_SYNC_KEY || req.headers.get("x-sync-key") !== env.JS_SYNC_KEY) return ERR("권한 없음", 403);
      await db.prepare("DELETE FROM contracts WHERE created_ms<?").bind(Date.now() - KEEP_DAYS * 86400e3).run();
      if (r1 === "new" && m === "PUT") { // {id, token, phone, body, resend?}
        const b = await req.json(); const id = txt(b.id, 40), token = txt(b.token, 64), phone = String(b.phone || "").replace(/\D/g, "");
        if (!id || !/^[a-f0-9]{32}$/.test(token) || !/^01\d{8,9}$/.test(phone) || !b.body) return ERR("보낼 내용이 모자랍니다");
        const body = JSON.stringify(b.body); if (body.length > 20000) return ERR("계약 내용이 너무 깁니다");
        await db.prepare("INSERT INTO contracts(id,token,phone,body,status,created,created_ms) VALUES(?,?,?,?,'sent',?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body, phone=excluded.phone, status=CASE WHEN contracts.status='ok' THEN 'ok' ELSE 'sent' END, note=NULL")
          .bind(id, token, phone, body, nowStr(), Date.now()).run();
        const ok = await sms(db, phone, `[SMCT건설] 근로계약서를 확인하고 서명해 주세요. ${url.origin}/c/?t=${token}`);
        return J({ ok: true, sms: ok });
      }
      if (r1 === "pending" && m === "GET") { const rs = await db.prepare("SELECT id,status,sign,signed_at FROM contracts WHERE synced=0 LIMIT 50").all(); return J({ ok: true, list: rs.results }); }
      if (r1 === "ack" && m === "POST") { const b = await req.json(); for (const id of (b.ids || []).slice(0, 50)) await db.prepare("UPDATE contracts SET synced=1 WHERE id=?").bind(String(id)).run(); return J({ ok: true }); }
      if (r1 === "state" && m === "PUT") { // {id, state:'ok'|'back'|'cancel', note, wage?}
        const b = await req.json(); const c = await db.prepare("SELECT token,phone,body FROM contracts WHERE id=?").bind(txt(b.id, 40)).first();
        if (!c) return ERR("그 계약서를 찾지 못했습니다", 404);
        if (!["ok", "back", "cancel"].includes(b.state)) return ERR("상태가 이상합니다");
        let body = c.body; if (b.state === "ok" && b.wage) { try { const o = JSON.parse(body); o.wage = Math.round(Number(b.wage)) || o.wage; body = JSON.stringify(o); } catch (e) {} }
        await db.prepare("UPDATE contracts SET status=?, note=?, body=? WHERE id=?").bind(b.state, txt(b.note, 200), body, txt(b.id, 40)).run();
        let s = false;
        if (b.state === "back") s = await sms(db, c.phone, `[SMCT건설] 근로계약서를 다시 확인해 주세요(${txt(b.note, 30) || "금액 확인"}). ${url.origin}/c/?t=${c.token}`);
        if (b.state === "ok") s = await sms(db, c.phone, `[SMCT건설] 근로계약이 확정되었습니다. 계약서 보기: ${url.origin}/c/?t=${c.token}`);
        return J({ ok: true, sms: s });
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
      return J({ ok: true, status: c.status, note: c.note || "", body: JSON.parse(c.body), sign, signedAt: c.signed_at || "" });
    }
    if (r0 === "sign" && m === "POST") {
      if (c.status === "ok") return ERR("이미 확정된 계약서입니다");
      if (c.status === "signed") return ERR("이미 서명해 보냈습니다. 회사 확인을 기다려 주세요");
      if (c.tries >= 20) return ERR("너무 여러 번 시도했습니다. 회사에 연락해 주세요", 429);
      await db.prepare("UPDATE contracts SET tries=tries+1 WHERE id=?").bind(c.id).run();
      const b = await req.json(); const name = txt(b.name, 20).replace(/\s+/g, ""), birth = String(b.birth || "").replace(/\D/g, ""), addr = txt(b.addr, 100);
      const wage = Math.round(Number(String(b.wage || "").replace(/[^\d]/g, "")));
      if (!/^[가-힣A-Za-z]{2,20}$/.test(name)) return ERR("이름을 적어 주세요");
      if (!/^\d{6}$/.test(birth) || +birth.slice(2, 4) < 1 || +birth.slice(2, 4) > 12 || +birth.slice(4) < 1 || +birth.slice(4) > 31) return ERR("생년월일 6자리를 적어 주세요 (예: 750312)");
      if (!(wage >= 10000 && wage <= 2000000)) return ERR("일당을 숫자로 적어 주세요");
      if (!b.a1 || !b.a2) return ERR("확인란 두 곳에 모두 표시해 주세요");
      const sig = String(b.sig || ""); if (!/^data:image\/png;base64,[A-Za-z0-9+/=]{200,80000}$/.test(sig)) return ERR("서명란에 손가락으로 서명해 주세요");
      const sign = { name, birth, addr, wage, sig, at: nowStr(), ua: txt(req.headers.get("user-agent"), 120), ip: txt(req.headers.get("cf-connecting-ip"), 45) };
      await db.prepare("UPDATE contracts SET status='signed', sign=?, signed_at=?, synced=0, note=NULL WHERE id=?").bind(JSON.stringify(sign), sign.at, c.id).run();
      return J({ ok: true });
    }
    return ERR("없는 주소", 404);
  } catch (e) { return ERR("처리 중 오류: " + String(e && e.message || e).slice(0, 120), 500); }
}
