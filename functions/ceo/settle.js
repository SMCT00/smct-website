// /ceo/settle — 2_정산서앱 휴대폰 보기 (읽기 전용). 입장은 _middleware.js(대표님 휴대폰 문자인증)가 먼저 막는다.
// 2026-12-09: 경리 보기(/acct/settle)도 같은 함수를 쓴다 — who="acct"면 경리판 화면 파일·경리 우체통·역할 고정
export async function settleView(env, who) {
  const acct = who === "acct" || who === "mgr", mgr = who === "mgr";
  const o = env.JSR2 ? await env.JSR2.get(acct && !mgr ? "settle/acct.html" : "settle/latest.html") : null;
  if (!o) return new Response("<meta charset=utf-8><p style='font:16px sans-serif;padding:24px'>아직 대표님 PC에서 정산서가 올라오지 않았습니다. 사무실 PC의 2_정산서앱이 켜져 있으면 몇 분 안에 올라옵니다.</p>", { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  let html = await o.text();
  const at = (o.customMetadata || {}).builtAt || "";
  // 휴대폰 보기는 읽기 전용: PC 서버 기능(새로고침·지품 올리기·적용 버튼)을 끈다
  html = html.replace("const SRV=location.protocol.startsWith('http');", "const SRV=false;window.__REMOTE=1;")
    .replace("if(!SRV){SE.err=", "if(!SRV&&window.__SE){SE.d=window.__SE;SE.err='';return}if(!SRV){SE.err=")
    .replace("if(!SRV){VN.err=", "if(!SRV&&window.__VN){VN.d=window.__VN;VN.err='';return}if(!SRV){VN.err=")
    // 2026-12-08 휴대폰 홈 화면에 앱으로 설치: PC용 manifest·아이콘 주소를 휴대폰용으로 바꾼다 (서비스 워커 없음)
    .replace('href="/app.webmanifest"', acct ? 'href="/icons/settle/acct.webmanifest"' : 'href="/icons/settle/ceo.webmanifest"')
    .replace('href="/app-icon-192.png"', 'href="/icons/settle/apple-touch-icon.png"')
    .replace('</head>', '<link rel="icon" href="/icons/settle/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="/icons/settle/apple-touch-icon.png"><meta name="theme-color" content="#0b132b"></head>');
  const bar = acct
    ? `<div class="noprint" style="position:sticky;top:0;z-index:99;background:#2F6B4F;color:#fff;font:700 13px sans-serif;padding:6px 12px;text-align:center">${mgr ? "이민준 부장 보기" : "임지수 과장 보기"} · PC 기준 ${at.replace(/[<>"]/g, "")} · 고치기·확인·결재·지품 저장은 사무실 PC로 전달돼 1~2분 뒤 반영 (정산앱을 켠 PC가 켜져 있고 인터넷에 붙어 있어야 함)</div>`
    : `<div class="noprint" style="position:sticky;top:0;z-index:99;background:#C9A44C;color:#0E1B33;font:700 13px sans-serif;padding:6px 12px;text-align:center">휴대폰 보기 · PC 기준 ${at.replace(/[<>"]/g, "")} · 고치기·확인·결재는 사무실 PC로 전달돼 1~2분 뒤 반영 · <a href="/ceo/" style="color:#0E1B33">← 슈퍼앱 입구</a></div>`;
  html = html.replace(/<body([^>]*)>/i, (m) => m + bar);
  // 경리 보기: 화면이 저장값(역할)을 읽기 전에 역할·우체통을 정해 둔다 — <head> 맨 앞
  if (acct) html = html.replace(/<head([^>]*)>/i, (m) => m + `<script>window.__ROLE='${mgr ? "mgr" : "acct"}';window.__RQ='/acct/settle-req';</script>`);
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" } });
}
export const onRequestGet = ({ env }) => settleView(env, "ceo");
