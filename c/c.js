// 휴대폰 근로계약서 — 근로자 화면 (2026-12-25, 휴일·전자문서로 받기 동의 추가) · 작업팀 약정서(팀장 서명, 2026-12-26)
const Q = new URLSearchParams(location.search), T = Q.get("t") || "", V = Q.get("v") || "", M = document.getElementById("m");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = (n) => Number(n || 0).toLocaleString("ko-KR") + "원";
let D = null, inked = false;
const TEAM = () => !!D && D.body.kind === "team", DOC = () => (TEAM() ? "작업팀 약정서" : "근로계약서");
async function api(p, body) { const r = await fetch("/api/contract/" + p + "?t=" + encodeURIComponent(T) + (V ? "&v=" + encodeURIComponent(V) : ""), body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}); const j = await r.json().catch(() => ({ ok: false, err: "연결이 고르지 않습니다. 다시 눌러 주세요" })); if (!j.ok) throw new Error(j.err || "오류"); return j; }
function terms(b, wage) { if (TEAM()) return `<div class="card"><h2>약정 내용</h2><table>
<tr><td>회사</td><td>${esc(b.co.name)} (대표 ${esc(b.co.ceo)})<br><span class="mut">${esc(b.co.addr)} · ${esc(b.co.tel)}</span></td></tr>
<tr><td>작업팀</td><td>${esc(b.team || "")} <span class="mut">(팀장 ${esc(b.name)})</span></td></tr><tr><td>현장</td><td>${esc(b.site)}</td></tr><tr><td>맡은 일</td><td>${esc(b.job)}</td></tr>
<tr><td>기간</td><td>${esc(b.from)} ~ ${esc(b.to || "공사(공정) 끝나는 날")}</td></tr>${b.unit ? `<tr><td>물량 · 단가</td><td>${esc(b.unit)}</td></tr>` : ""}
<tr><td>약정 금액</td><td><b>${wage ? won(wage) : b.unit ? "물량 · 단가에 따름" : "아래에 적어 주세요"}</b>${wage && D.status !== "ok" && D.status !== "signed" ? ` <span class="mut">(회사가 적은 금액)</span>` : ""}</td></tr>
<tr><td>임금 지급</td><td>${esc(b.payday)}<br><span class="mut">팀장 · 팀원 각자 근로계약서에 따라 본인 계좌로 지급</span></td></tr>${(b.members || []).length ? `<tr><td>팀원</td><td>${esc(b.members.join(", "))}</td></tr>` : ""}${b.date ? `<tr><td>작성일</td><td>${esc(b.date)}</td></tr>` : ""}</table></div>
<div class="card"><h2>약정 조항</h2><ol>${(b.terms || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`;
  return `<div class="card"><h2>근로 조건</h2><table>
<tr><td>사업주</td><td>${esc(b.co.name)} (대표 ${esc(b.co.ceo)})<br><span class="mut">${esc(b.co.addr)} · ${esc(b.co.tel)}</span></td></tr>
<tr><td>근무 장소</td><td>${esc(b.site)}</td></tr><tr><td>하는 일</td><td>${esc(b.job)}</td></tr>${b.team ? `<tr><td>작업팀</td><td>${esc(b.team)}</td></tr>` : ""}
<tr><td>계약 기간</td><td>${esc(b.from)} ~ ${esc(b.to || "공사(공정) 끝나는 날")}</td></tr>
<tr><td>근로 시간</td><td>${esc(b.hours)}</td></tr>${b.holiday ? `<tr><td>휴일</td><td>${esc(b.holiday)}</td></tr>` : ""}
<tr><td>일당</td><td><b>${wage ? won(wage) : "아래에 적어 주세요"}</b>${wage && D.status !== "ok" && D.status !== "signed" ? ` <span class="mut">(회사가 적은 금액)</span>` : ""}</td></tr>
<tr><td>임금 지급</td><td>${esc(b.payday)}</td></tr>${b.date ? `<tr><td>작성일</td><td>${esc(b.date)}</td></tr>` : ""}</table></div>
<div class="card"><h2>계약 내용</h2><ol>${(b.terms || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`; }
function show() { const b = D.body, s = D.sign, tm = TEAM();
  document.title = DOC() + " | SMCT건설"; const hd = document.querySelector("header"); if (hd && hd.firstChild) hd.firstChild.textContent = DOC();
  if (D.status === "ok" || D.status === "signed") {
    M.innerHTML = `<div class="card"><div class="msg ${D.status === "ok" ? "ok" : "wait"}">${D.status === "ok" ? (tm ? "작업팀 약정이 확정되었습니다. 이 화면이 약정서입니다. 아래 단추로 저장해 두세요." : "근로계약이 확정되었습니다. 이 화면이 계약서입니다. 아래 단추로 저장해 두세요.") : "서명해 보냈습니다. 회사가 확인하면 문자로 알려 드립니다."}</div></div>${terms(b, D.status === "ok" ? b.wage : s.wage)}
    <div class="card"><h2>${tm ? "팀장" : "근로자"}</h2><table><tr><td>이름</td><td>${esc(s.name)}</td></tr><tr><td>생년월일</td><td>${esc(s.birth)}</td></tr>${s.addr ? `<tr><td>주소</td><td>${esc(s.addr)}</td></tr>` : ""}<tr><td>서명한 때</td><td>${esc(s.at)}</td></tr><tr><td>서명</td><td><img class="sig" src="${s.sig}" alt="서명"></td></tr></table>
    ${D.status === "ok" ? `<button class="ln noprint" onclick="print()">저장 · 인쇄</button>` : ""}</div>`; return; }
  M.innerHTML = `${D.status === "back" ? `<div class="card"><div class="msg bad">회사에서 다시 확인을 요청했습니다${D.note ? ": " + esc(D.note) : ""}</div></div>` : ""}${terms(b, b.wage)}
  <div class="card"><h2>내 정보 · 서명</h2>
  <label>${tm ? "팀장 이름" : "이름"}</label><input type="text" id="nm" value="${esc(b.name || "")}" autocomplete="name">
  <label>생년월일 6자리 <span class="mut">(예: 750312 — 주민번호 뒷자리는 적지 않습니다)</span></label><input type="tel" id="bd" maxlength="6" inputmode="numeric">
  <label>주소 <span class="mut">(시·군·구까지만 적어도 됩니다)</span></label><input type="text" id="ad">
  <label>${tm ? "약정 금액 (원)" : "일당 (원)"} <span class="mut">${b.wage ? "회사가 적은 금액입니다. 다르면 고쳐 주세요 — 회사가 확인합니다" : tm && b.unit ? "물량 · 단가로만 정했으면 비워 두세요" : (tm ? "약정한 금액을 적어 주세요 — 회사가 확인합니다" : "받기로 한 금액을 적어 주세요 — 회사가 확인합니다")}</span></label><input type="tel" id="wg" inputmode="numeric" value="${b.wage ? Number(b.wage).toLocaleString("ko-KR") : ""}">
  <div class="chk"><input type="checkbox" id="a1"><label for="a1" style="margin:0;font-weight:500">${tm ? "위 약정 내용과 조항을 읽었고 동의합니다." : "위 근로 조건과 계약 내용을 읽었고 동의합니다."}</label></div>
  <div class="chk"><input type="checkbox" id="a2"><label for="a2" style="margin:0;font-weight:500">${tm ? "작업팀 약정과 임금 지급·보험 신고를 위해" : "근로계약과 임금 지급·보험 신고를 위해"} 이름·생년월일·주소·연락처를 회사가 보관하는 데 동의합니다.</label></div>
  <div class="chk"><input type="checkbox" id="a3"><label for="a3" style="margin:0;font-weight:500">확정된 ${DOC()}를 종이 대신 문자 주소(전자문서)로 받는 데 동의합니다. 그 주소에서 언제든 다시 보고 저장·인쇄할 수 있습니다.</label></div>
  <label>서명 <span class="mut">(손가락으로 이름을 써 주세요)</span></label><canvas id="cv"></canvas><button class="ln" onclick="clr()">서명 지우기</button>
  <div id="er" class="msg bad" style="display:none;margin-top:12px"></div>
  <button class="go" id="go" onclick="send()">서명하고 보내기</button></div>`;
  const cv = document.getElementById("cv"), r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); cv.width = r.width * k; cv.height = r.height * k;
  const x = cv.getContext("2d"); x.scale(k, k); x.lineWidth = 2.4; x.lineCap = "round"; x.strokeStyle = "#12203C"; let on = false;
  const pt = (e) => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  cv.onpointerdown = (e) => { on = true; cv.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pt(e)); e.preventDefault(); };
  cv.onpointermove = (e) => { if (!on) return; x.lineTo(...pt(e)); x.stroke(); inked = true; e.preventDefault(); };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
  document.getElementById("wg").oninput = (e) => { const n = e.target.value.replace(/\D/g, ""); e.target.value = n ? Number(n).toLocaleString("ko-KR") : ""; };
}
function clr() { const cv = document.getElementById("cv"); cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); inked = false; }
async function send() { const g = (i) => document.getElementById(i), er = g("er"), fail = (m) => { er.textContent = m; er.style.display = "block"; er.scrollIntoView({ block: "center" }); };
  if (!inked) return fail("서명란에 손가락으로 서명해 주세요");
  const cv = g("cv"), sm = document.createElement("canvas"); sm.width = 440; sm.height = Math.round(440 * cv.height / cv.width); sm.getContext("2d").drawImage(cv, 0, 0, sm.width, sm.height);
  g("go").disabled = true;
  try { await api("sign", { name: g("nm").value, birth: g("bd").value, addr: g("ad").value, wage: g("wg").value, a1: g("a1").checked, a2: g("a2").checked, a3: g("a3").checked, sig: sm.toDataURL("image/png") }); D = await api("view"); show(); scrollTo(0, 0); }
  catch (e) { g("go").disabled = false; fail(e.message); } }
(async () => { try { D = await api("view"); show(); } catch (e) { M.innerHTML = `<div class="card"><div class="msg bad">${esc(e.message)}</div></div>`; } })();
