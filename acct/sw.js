// 2026-12-10 대표님 "휴대폰에 앱으로 저장": 설치 앱용 서비스 워커. 자료는 휴대폰에 저장하지 않는다(정산·경비 자료 보안).
// 인터넷이 끊겼을 때만 '연결 없음' 첫 화면을 보여 준다. 그 밖에는 손대지 않는다.
const OFF = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SMCT</title>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b132b;color:#fff;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;text-align:center">
<div style="padding:28px"><div style="font-size:44px">📶</div><h2 style="margin:10px 0 6px">인터넷 연결이 없습니다</h2>
<p style="color:#E6CD8A;margin:0 0 20px">와이파이·데이터를 켠 뒤 다시 열어 주세요.<br>자료는 휴대폰에 저장하지 않습니다.</p>
<button onclick="location.reload()" style="padding:14px 26px;border:0;border-radius:12px;background:#C9A44C;color:#0b132b;font-size:16px;font-weight:800">다시 열기</button></div></body></html>`;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFF, { headers: { "content-type": "text/html; charset=utf-8" } })));
});
