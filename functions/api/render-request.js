/* SMCT건설 외벽 색상 시뮬레이터 — AI 렌더링 요청 접수 (Cloudflare Pages Function, /api/render-request)
   고객이 동의하고 보낸 사진·칠할 영역·연락처를 메이크 웹훅으로 넘긴다 (메이크가 드롭박스에 저장하고 웍스에 알림).
   필요한 설정: Pages 프로젝트 > 설정 > 변수 및 비밀 > RENDER_HOOK (메이크 웹훅 주소, '비밀'로 저장)
   설정이 없으면 { ok:false, reason:'setup' } 을 돌려주고, 화면은 견적 문의 안내로 바뀐다. */

const PER_IP_HOUR = 3;   // 한 사람이 1시간에 보낼 수 있는 요청 수
const PER_IP_DAY = 5;    // 한 사람이 하루에 보낼 수 있는 요청 수
const ALL_DAY = 5;       // 하루 전체 요청 수 (시범 운영 · 메이크 사용량 보호). 메이크 쪽에도 하루 5건 한도가 따로 있음
const MAX_BODY = 4500000, MAX_IMG = 2000000, MAX_MASK = 600000;

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

// 운영 홈페이지에서 온 요청만 받음 (브라우저 밖 요청은 막지 못하므로 아래 횟수 제한과 메이크 쪽 한도로 함께 지킴)
const ORIGINS = ['https://smct00.co.kr', 'https://www.smct00.co.kr'];
const okOrigin = request => ORIGINS.includes(request.headers.get('Origin') || '');

/* 사용량 제한 — 엣지 캐시에 횟수를 적어 둔다 (지역 서버 단위, 대략적인 보호용) */
async function bump(key, ttl, limit) {
  try {
    const cache = caches.default, req = new Request('https://smct-render-limit.invalid/' + key);
    const hit = await cache.match(req);
    const n = hit ? (parseInt(await hit.text(), 10) || 0) : 0;
    if (n >= limit) return false;
    await cache.put(req, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=' + ttl } }));
    return true;
  } catch (e) { return false; } // 집계가 안 되면 막는다 (사용량 보호 우선)
}

const text = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
function okContact(c) {
  const digits = c.replace(/[^0-9]/g, '');
  return (/^[0-9+\-\s().]{9,20}$/.test(c) && digits.length >= 9) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);
}
// data:image/...;base64, 형식 + 실제 파일 머리(JPEG FF D8 FF / PNG 89 50 4E 47) + 크기 확인
const MAGIC = { jpeg: '/9j/', png: 'iVBORw0KGgo' };
function b64(s, type, max) {
  const pre = 'data:image/' + type + ';base64,';
  if (typeof s !== 'string' || !s.startsWith(pre) || s.length > max) return null;
  const d = s.slice(pre.length);
  return d.startsWith(MAGIC[type]) && /^[A-Za-z0-9+/]+={0,2}$/.test(d) ? d : null;
}
// PNG 머리에서 가로·세로 읽기 (칠할 영역 지도는 사진 크기 2000px 이하여야 함)
function pngSize(d) {
  try {
    const bin = atob(d.slice(0, 32));
    if (bin.slice(12, 16) !== 'IHDR') return [0, 0]; // 첫 청크가 IHDR 이어야 정상 PNG
    const n = i => ((bin.charCodeAt(i) << 24) | (bin.charCodeAt(i + 1) << 16) | (bin.charCodeAt(i + 2) << 8) | bin.charCodeAt(i + 3)) >>> 0;
    return [n(16), n(20)];
  } catch (e) { return [0, 0]; }
}
// 본문을 정해진 크기까지만 읽음 (Content-Length 가 없어도 넘치면 중단)
async function readLimited(request, max) {
  if (!request.body) return '';
  const reader = request.body.getReader(), chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) { try { await reader.cancel(); } catch (e) {} return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(total); let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.byteLength; }
  return new TextDecoder().decode(all);
}

export async function onRequestPost({ request, env }) {
  if (!okOrigin(request)) return json({ ok: false, reason: 'origin' }, 403);
  if ((parseInt(request.headers.get('Content-Length') || '0', 10) || 0) > MAX_BODY) return json({ ok: false, reason: 'size' }, 413);
  let b;
  try {
    const raw = await readLimited(request, MAX_BODY);
    if (raw === null) return json({ ok: false, reason: 'size' }, 413);
    b = JSON.parse(raw);
  } catch (e) { return json({ ok: false, reason: 'bad' }, 400); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return json({ ok: false, reason: 'bad' }, 400);

  const name = text(b.name, 20), contact = text(b.contact, 60), memo = text(b.memo, 300), colors = text(b.colors, 1500);
  const photo = b64(b.photo, 'jpeg', MAX_IMG), result = b64(b.result, 'jpeg', MAX_IMG), mask = b64(b.mask, 'png', MAX_MASK);
  if (!name || !okContact(contact) || b.consent !== true || !photo || !result || !mask) return json({ ok: false, reason: 'bad' }, 400);
  const [mw, mh] = pngSize(mask);
  if (!mw || !mh || mw > 2000 || mh > 2000) return json({ ok: false, reason: 'bad' }, 400);
  if (!env.RENDER_HOOK) return json({ ok: false, reason: 'setup' });

  const kst = new Date(Date.now() + 9 * 3600 * 1000).toISOString();          // 2026-11-30T16:55:12.345Z (한국 시각)
  const day = kst.slice(0, 10), hour = kst.slice(0, 13);
  const ip = request.headers.get('CF-Connecting-IP') || '0';
  if (!await bump('ip/' + ip + '/' + hour, 3600, PER_IP_HOUR) || !await bump('ipd/' + ip + '/' + day, 86400, PER_IP_DAY) || !await bump('all/' + day, 86400, ALL_DAY)) {
    return json({ ok: false, reason: 'limit' }, 429);
  }

  const rand = Array.from(crypto.getRandomValues(new Uint8Array(2)), x => x.toString(16).padStart(2, '0')).join('');
  const rid = kst.slice(0, 10).replace(/-/g, '') + '_' + kst.slice(11, 19).replace(/:/g, '') + '_' + rand;
  const folder = rid + '_' + (name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 10) || '고객');
  const at = kst.slice(0, 16).replace('T', ' ');
  const finish = b.finish === true ? '켬' : '끔';
  const size = text(b.size, 20);
  const info = [
    '외벽 색상 시뮬레이터 — AI 렌더링 요청',
    '접수번호: ' + rid,
    '접수 시각: ' + at + ' (한국 시각)',
    '성함: ' + name,
    '연락처: ' + contact,
    '요청 사항: ' + (memo || '(없음)'),
    '사진 보정: ' + finish + ' / 사진 크기: ' + size,
    '',
    '[고른 색]',
    colors || '(없음)',
    '',
    '[동의] 개인정보 수집·이용, 처리 위탁·국외 이전 동의함 (동의 문구 ' + text(b.consentVer, 20) + '판)',
    '- 보유 기간: 접수한 날부터 1년 (' + (Number(kst.slice(0, 4)) + 1) + kst.slice(4, 10) + ' 까지), 삭제 요청 시 바로 삭제',
    '- 경로: Make(Celonis, 아일랜드 서버) → Dropbox(미국) 보관, 네이버웍스 알림은 접수번호·성함 일부만',
    '- 렌더링 제작 시 OpenAI(미국)에는 사진과 칠할 영역·색만 보내고 성함·연락처는 보내지 않음',
    '',
    '[파일] 1_원본사진.jpg / 2_시뮬레이션결과.jpg / 3_선택영역.png (영역 1 = 회색 28, 영역 2 = 56 …)'
  ].join('\n');
  const masked = name.length <= 1 ? '*' : name.length === 2 ? name[0] + '*' : name[0] + '*'.repeat(name.length - 2) + name[name.length - 1];
  const notice = [ // 웍스 알림에는 연락처·요청 사항을 넣지 않음 (드롭박스 0_요청내용.txt 에만 보관)
    '접수번호: ' + rid + ' (' + at + ')',
    '성함: ' + masked + ' / 칠할 영역 ' + (colors ? colors.split('\n').length : 0) + '곳',
    '→ 박이사에게 "렌더링 요청 ' + rid + ' 처리"라고 지시하면 렌더를 만들어 검수본을 올립니다.'
  ].join('\n');

  try {
    const r = await fetch(env.RENDER_HOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rid, folder, name, contact, memo, colors, info, notice, photo, result, mask })
    });
    if (r.status === 429) return json({ ok: false, reason: 'limit' }, 429);
    if (!r.ok) return json({ ok: false, reason: 'relay' }, 502);
    // 메이크가 저장을 마치고 {"ok":true} 로 답한 경우만 접수 성공 (대기열 'Accepted' 등은 실패로 봄)
    let done = false;
    try { done = JSON.parse(await r.text()).ok === true; } catch (e) {}
    if (!done) return json({ ok: false, reason: 'relay' }, 502);
  } catch (e) { return json({ ok: false, reason: 'relay' }, 502); }
  return json({ ok: true, rid });
}

export async function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  return json({ ok: false, reason: 'method' }, 405);
}
