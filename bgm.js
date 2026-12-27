/* SMCT건설 홈페이지 — 메뉴를 넘어가도 이어지는 배경 음악 (2026-12-27)
 *
 * 첫 화면 창(공지 + 홍보 영상)을 닫은 뒤 이어지는 음악을 모든 쪽에서 맡는다. 「음악 끄기/켜기」 단추도 여기서 만든다.
 *
 * 이어 듣는 방법 두 가지
 *  1) 음악 틀 — 음악이 나는 중에 사이트 안 다른 쪽으로 가면, 지금 쪽이 음악을 쥔 채 화면 가득한 틀(iframe#bgmFrame)에
 *     다음 쪽을 연다. 그 뒤로는 틀 안에서만 쪽이 바뀌므로 음악이 끊기지 않는다. 주소 줄과 제목은 틀 안 쪽에 맞춘다.
 *     틀에 넣는 쪽은 SHELL_PAGES 에 적은 쪽뿐이다(문의·견적 도구처럼 입력이 많은 쪽은 넣지 않는다).
 *  2) 이어 틀기 — 새로 고침, 틀에 넣지 않는 쪽으로 가기처럼 쪽이 통째로 바뀔 때는 탭 기억(sessionStorage smct_bgm)에
 *     적어 둔 자리부터 다시 튼다. 브라우저가 소리를 막으면 화면을 처음 누를 때 이어진다.
 *
 * 다른 스크립트가 쓰는 것: SMCT_BGM.start(play, t) · stop() · toggle() · isOn() · go(url)
 * 켜고 끄기: SHELL_ON(음악 틀) · LANDING_PILL(홈을 거치지 않고 들어온 쪽에도 「음악 켜기」 단추를 보일지)
 * 고칠 때: 쪽을 새로 만들면 </head> 앞에 이 파일을 넣고, 틀에 넣어도 되는 쪽이면 SHELL_PAGES 에 이름을 적는다.
 */
(function () {
  'use strict';
  if (window.SMCT_BGM) return;

  var SRC = '/images/promo/smct-eras-music.mp4?v=20261227', VOL = 0.6;
  var KEY = 'smct_bgm';                 // 탭 기억: {on:1|0, t:초, at:적은 시각}
  var STALE = 30 * 60 * 1000;           // 이만큼 지난 '켜짐'은 다시 틀지 않는다(단추만 남긴다)
  var SHELL_ON = true, LANDING_PILL = true;
  var SHELL_PAGES = ['', 'index', 'about', 'services', 'portfolio', 'records', 'materials-story', 'certifications', 'notice'];
  var SIMPLE = /^\s*(?:window\.)?location\.href\s*=\s*(['"])[^'"]*\1\s*;?\s*return\s+false\s*;?\s*$/;   // 윗메뉴 링크의 onclick(그냥 옮겨 가기)
  var EMBED = /youtube|youtu\.be|vimeo\.com|tv\.naver|kakao/i;

  var win = window, doc = document;
  var PUSH = win.History && History.prototype.pushState, REPL = win.History && History.prototype.replaceState;   // 방문 통계가 덧씌우기 전의 원래 것
  function nop() {}
  function pageKey(u) { return u.pathname.replace(/\/+$/, '').replace(/\.html?$/i, '').replace(/^\/+/, '').toLowerCase(); }
  function shellOk(u) { return u.origin === location.origin && SHELL_PAGES.indexOf(pageKey(u)) >= 0; }
  function toUrl(s) { try { return new URL(s, location.href); } catch (e) { return null; } }
  function stopEv(e) { e.preventDefault(); e.stopImmediatePropagation(); }

  // ── 이 창이 맡는 일: 맨 위 창(음악을 쥔다) / 음악 틀 안의 쪽(바깥 창에 맡긴다) / 그 밖의 틀 안(아무것도 안 한다) ──
  var par = null, inFrame = false;
  try { inFrame = win.top !== win; } catch (e) { inFrame = true; }
  if (inFrame) {
    try { if (win.frameElement && win.frameElement.id === 'bgmFrame' && win.parent.SMCT_BGM && win.parent.SMCT_BGM.host) par = win.parent.SMCT_BGM; } catch (e) {}
    if (par && !shellOk(location)) {   // 틀에 넣지 않는 쪽이 틀 안에 열렸다 → 틀 밖에서 통째로 다시 연다
      try { win.top.location.replace(location.href); } catch (e) {}
      par = null;
    }
    if (!par) { win.SMCT_BGM = { start: nop, stop: nop, toggle: nop, isOn: function () { return false; }, go: function (u) { location.href = u; } }; return; }
  }

  var audio = null, want = false, held = false, avail = false, keep = false, armed = false, pend = null, lastSave = 0, frozen = false;
  var btn = null, txt = null, cssDone = false;
  var frame = null, shown = false, wasShell = false, title0 = '', watchT = 0, t0 = 0, bar = null;

  // ── 탭 기억 ──
  function load() { try { var s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return s && typeof s === 'object' ? s : null; } catch (e) { return null; } }
  function curT() { var t = 0; try { t = audio ? audio.currentTime || 0 : 0; } catch (e) {} return pend != null && pend > t ? pend : t; }
  function save() { if (!keep || frozen) return; try { sessionStorage.setItem(KEY, JSON.stringify({ on: want ? 1 : 0, t: Math.round(curT() * 100) / 100, at: Date.now() })); } catch (e) {} }
  function tick(force) { var n = Date.now(); if (!force && n - lastSave < 900) return; lastSave = n; save(); }
  function hid24() { try { var c = localStorage.getItem('smct_promo_closed'); return !!(c && Date.now() - parseInt(c, 10) < 864e5); } catch (e) { return false; } }

  // ── 소리 ──
  function mk() {
    if (audio || !win.Audio) return audio;
    audio = new Audio(); audio.preload = 'none'; audio.loop = true; audio.src = SRC;
    var a = audio;
    a.addEventListener('playing', function () { if (a !== audio) return; pend = null; unarm(); ui(); tick(true); });
    a.addEventListener('pause', function () { if (a !== audio) return; ui(); tick(true); });
    a.addEventListener('error', function () { if (a !== audio) return; ui(); });
    a.addEventListener('timeupdate', function () { if (a !== audio) return; tick(false); });
    win.promoBgm = audio;   // 예전 이름(시험 도구가 이 이름으로 상태를 읽는다)
    return audio;
  }
  function isPlaying() { return !!(audio && !audio.paused); }
  function seek(t) {
    if (!(t > 0)) return;
    pend = t;
    var fix = function () { try { var d = audio.duration; if (d > 0 && t >= d - 1) { pend = null; return; } if (Math.abs(audio.currentTime - t) > 0.25) audio.currentTime = t; } catch (e) {} };
    try { audio.currentTime = t; } catch (e) {}   // 아직 읽기 전이면 '시작할 자리'로 기억된다
    if (audio.readyState < 1) audio.addEventListener('loadedmetadata', fix, { once: true }); else fix();
  }
  function tryPlay() {
    if (!audio) return;
    try { audio.volume = VOL; } catch (e) {}
    var p; try { p = audio.play(); } catch (e) { arm(); return; }
    if (p && p.then) p.then(null, function (err) { if (want && !held && audio && audio.paused && (!err || err.name === 'NotAllowedError')) arm(); ui(); });   // 브라우저가 막았으면 화면을 처음 누를 때 다시 튼다
  }
  function playNow(t, polite) {   // polite: 쪽 안의 영상이 소리를 내고 있으면 끝날 때까지 기다린다
    if (!mk()) return;
    want = true; held = false; avail = true; keep = true;
    if (audio.error) { try { audio.load(); } catch (e) {} }
    if (t != null) seek(t);
    if (audio.paused) { if (polite && otherSound()) held = true; else tryPlay(); }
    ui(); save();
  }
  var GEST = ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'];
  function arm() { if (armed) return; armed = true; for (var i = 0; i < GEST.length; i++) win.addEventListener(GEST[i], onGest, true); }
  function unarm() { if (!armed) return; armed = false; for (var i = 0; i < GEST.length; i++) win.removeEventListener(GEST[i], onGest, true); }
  function onGest(e) {
    if (!want || held || !audio || !audio.paused) { unarm(); return; }
    if (btn && e.target && btn.contains(e.target)) return;   // 단추를 누른 것은 단추가 알아서 한다
    tryPlay();
  }

  // ── 쪽 안의 다른 소리(영상 등)와 겹치지 않게 ──
  function otherSound() {
    var m = doc.querySelectorAll('video,audio');
    for (var i = 0; i < m.length; i++) { var x = m[i]; try { if (!x.paused && !x.ended && !x.muted && x.volume > 0) return true; } catch (e) {} }
    return false;
  }
  function setHold(b) {
    if (par) { try { par._hold(b); } catch (e) {} return; }
    if (b) { if (want && isPlaying()) { held = true; audio.pause(); ui(); } }
    else if (held) { held = false; if (want) tryPlay(); ui(); }
  }
  function turnOff() {
    if (par) { try { par._off(); } catch (e) {} return; }
    if (!want && !isPlaying()) return;
    want = false; held = false; unarm(); if (audio && !audio.paused) audio.pause(); ui(); save();
  }
  function onMedia(e) { var x = e.target; if (!x || x === audio || !x.tagName || !/^(VIDEO|AUDIO)$/.test(x.tagName)) return; setHold(otherSound()); }
  ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied'].forEach(function (n) { doc.addEventListener(n, onMedia, true); });
  win.addEventListener('blur', function () {   // 유튜브처럼 틀 안에서 도는 영상을 눌렀을 때: 음악을 끈다(다시 켜려면 단추)
    setTimeout(function () { var el = doc.activeElement; if (el && el.tagName === 'IFRAME' && el.id !== 'bgmFrame' && EMBED.test(el.getAttribute('src') || '')) turnOff(); }, 0);
  });

  // ── 단추 ──
  function css() {
    if (cssDone) return; cssDone = true;
    var s = doc.createElement('style'); s.id = 'bgmCss';
    s.textContent =
      '.vpop-bgm[hidden]{display:none !important}' +
      '.vpop-bgm{position:fixed;right:16px;top:84px;z-index:90;display:flex;align-items:center;gap:8px;width:auto;height:40px;margin:0;padding:0 16px 0 12px;box-sizing:border-box;border-radius:20px;background:rgba(22,21,20,.92);border:1px solid rgba(217,183,104,.7);color:#F2EEE6;font:500 13px \'Noto Sans KR\',sans-serif;letter-spacing:normal;text-transform:none;white-space:nowrap;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.35);transition:background-color .15s}' +
      '.vpop-bgm.low{left:16px;right:auto;top:auto;bottom:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px))}' +   // 홈이 아닌 쪽: 왼쪽 아래(윗메뉴 밑은 제목·관리자 단추가 있는 자리)
      '.vpop-bgm:hover{background:#161514}' +
      '.vpop-bgm.off{border-color:rgba(245,241,232,.24);color:rgba(242,238,230,.75)}' +
      '.vpop-bgm svg{width:18px;height:18px;flex:none;fill:none;stroke:#D9B768;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}' +
      '.vpop-bgm.off svg{stroke:rgba(242,238,230,.6)}' +
      '.vpop-bgm:focus-visible{outline:2px solid #D9B768;outline-offset:2px}' +
      '@media(max-width:600px){.vpop-bgm{height:28px;min-height:0 !important;padding:0 12px 0 9px;gap:6px;font-size:12px}.vpop-bgm::after{content:"";position:absolute;left:-6px;right:-6px;top:-8px;bottom:-8px}.vpop-bgm svg{width:16px;height:16px}}' +
      '@media print{.vpop-bgm{display:none !important}}' +
      /* 음악 틀 */
      '#bgmFrame{position:fixed;left:0;top:0;right:0;bottom:0;width:100%;height:100%;border:0;margin:0;padding:0;z-index:2147483647;opacity:0;pointer-events:none;background:transparent}' +
      '#bgmFrame.on{opacity:1;pointer-events:auto;background:#fff}' +
      'html.bgm-shell,html.bgm-shell body{overflow:hidden !important}' +
      'html.bgm-shell body>*:not(#bgmFrame):not(#bgmBar){visibility:hidden !important}' +
      '#bgmBar{position:fixed;left:0;top:0;height:2px;width:0;z-index:2147483647;background:#D9B768;pointer-events:none;opacity:0;transition:width 1.8s cubic-bezier(.1,.7,.2,1),opacity .2s}' +
      '#bgmBar.on{opacity:1;width:84%}';
    (doc.head || doc.documentElement).appendChild(s);
  }
  function build() {
    if (btn || !doc.body) return;
    css();
    btn = doc.getElementById('promoBgm');
    if (!btn) {
      btn = doc.createElement('button'); btn.className = 'vpop-bgm off'; btn.id = 'promoBgm'; btn.type = 'button'; btn.hidden = true; btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M7 13.5V4l7.5-1.5V12"/><circle cx="5" cy="13.5" r="2"/><circle cx="12.5" cy="12" r="2"/></svg><span id="promoBgmTxt">음악 켜기</span>';
      doc.body.appendChild(btn);
    }
    txt = doc.getElementById('promoBgmTxt');
    btn.addEventListener('click', function (e) { e.preventDefault(); api.toggle(); });
    place();
  }
  function place() {   // 홈: 윗메뉴 바로 아래 오른쪽 · 나머지 쪽: 왼쪽 아래
    if (!btn) return;
    if (['', 'index'].indexOf(pageKey(location)) < 0) { btn.classList.add('low'); return; }
    try { var nav = doc.getElementById('navbar') || doc.querySelector('nav'); if (nav) btn.style.top = Math.round(Math.max(0, nav.getBoundingClientRect().bottom) + (win.innerWidth <= 600 ? 2 : 12)) + 'px'; } catch (e) {}
  }
  function info() { return par ? par._info() : { avail: avail, on: isPlaying() }; }
  function ui() {
    if (btn) {
      var i; try { i = info(); } catch (e) { i = { avail: false, on: false }; }
      if (btn.hidden === i.avail) { btn.hidden = !i.avail; if (i.avail) place(); }
      btn.classList.toggle('off', !i.on); btn.setAttribute('aria-pressed', i.on ? 'true' : 'false');
      if (txt) txt.textContent = i.on ? '음악 끄기' : '음악 켜기';
    }
    if (frame) { try { var k = frame.contentWindow.SMCT_BGM; if (k && k._ui) k._ui(); } catch (e) {} }   // 틀 안 쪽의 단추도 맞춘다
  }

  // ── 음악 틀 ──
  function canShell(u) { return !!(SHELL_ON && !par && !frame && want && isPlaying() && PUSH && doc.body && u && shellOk(u)); }
  function barOn() {
    if (!bar) { bar = doc.createElement('div'); bar.id = 'bgmBar'; doc.body.appendChild(bar); }
    bar.className = ''; void bar.offsetWidth; bar.className = 'on';
  }
  function barOff() { if (bar) bar.className = ''; }
  function enter(url, push) {
    if (frame) return;
    if (push) { try { PUSH.call(history, { bgmShell: 1 }, '', url); } catch (e) { location.href = url; return; } }
    if (!wasShell) { wasShell = true; title0 = doc.title; }
    css(); shown = false; t0 = Date.now();
    var f = doc.createElement('iframe');
    f.id = 'bgmFrame'; f.title = 'SMCT건설'; f.setAttribute('allowfullscreen', ''); f.setAttribute('allow', 'autoplay; fullscreen; clipboard-write; web-share');
    f.addEventListener('load', watch);
    f.src = url; doc.body.appendChild(f); frame = f;
    barOn();
    clearInterval(watchT); watchT = setInterval(watch, 50);
  }
  function reveal() {
    if (!frame || shown) return; shown = true;
    frame.className = 'on'; doc.documentElement.classList.add('bgm-shell'); barOff();
    try { frame.contentWindow.focus(); } catch (e) {}
    clearInterval(watchT); watchT = setInterval(watch, 400);
  }
  function watch() {   // 틀 안 쪽이 바뀌는 것을 지켜본다: 보여 주기 · 주소 줄과 제목 맞추기 · 틀에 넣지 않는 쪽이면 밖에서 열기
    if (!frame) return;
    var w, href, d;
    try { w = frame.contentWindow; href = w.location.href; d = w.document; } catch (e) { if (!shown) reveal(); return; }   // 다른 사이트가 틀 안에 열렸다(드문 경우)
    if (!href || href.indexOf('about:') === 0) { if (!shown && Date.now() - t0 > 8000) { clearInterval(watchT); location.reload(); } return; }   // 너무 오래 안 열리면 보통 방식으로 연다
    var u = toUrl(href); if (!u) return;
    if (!shellOk(u)) { clearInterval(watchT); location.replace(href); return; }
    if (!shown && d && d.body && (d.readyState !== 'loading' || d.body.children.length > 1)) reveal();
    if (href !== location.href) { try { REPL.call(history, { bgmShell: 1 }, '', href); } catch (e) {} }
    if (shown && d && d.title && doc.title !== d.title) doc.title = d.title;
  }
  function leave() {   // 뒤로 가기로 음악을 쥔 쪽까지 돌아왔다
    if (!frame) return;
    clearInterval(watchT); barOff();
    try { frame.parentNode.removeChild(frame); } catch (e) {}
    frame = null; shown = false;
    doc.documentElement.classList.remove('bgm-shell');
    if (title0) doc.title = title0;
    if (held) { held = false; if (want) tryPlay(); }
    ui();
  }
  function topGo(href) { try { win.top.location.href = href; } catch (e) { location.href = href; } }
  function go(u) {   // 스크립트로 옮겨 갈 때(휴대폰 메뉴 단추 등)
    var url = toUrl(u); if (!url) { location.href = u; return; }
    if (par) { if (shellOk(url)) location.href = url.href; else topGo(url.href); return; }
    if (canShell(url)) enter(url.href, true); else location.href = url.href;
  }
  function onClick(e, first) {   // 링크를 눌렀을 때. first: 쪽의 다른 처리보다 먼저 보는 차례
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || typeof a.href !== 'string' || a.hasAttribute('download')) return;
    var tg = (a.getAttribute('target') || '').toLowerCase(); if (tg && tg !== '_self') return;
    var oc = a.getAttribute('onclick'), simple = !!(oc && SIMPLE.test(oc));
    if (oc && !simple) return;                      // 따로 하는 일이 있는 링크는 건드리지 않는다
    if (first !== simple) return;                   // 그냥 옮겨 가기만 하는 onclick(윗메뉴)은 그 onclick 보다 먼저, 나머지는 쪽의 다른 처리가 끝난 뒤에
    if (!first && e.defaultPrevented) return;       // 쪽이 따로 처리한 누름(사진 크게 보기 등)
    var raw = a.getAttribute('href') || ''; if (!raw || raw.charAt(0) === '#') return;
    var u = toUrl(a.href); if (!u || (u.protocol !== 'http:' && u.protocol !== 'https:')) return;
    if (u.origin === location.origin && u.pathname === location.pathname && u.search === location.search && u.hash) return;   // 같은 쪽 안에서 자리만 옮기는 링크
    if (par) { if (shellOk(u)) return; stopEv(e); topGo(u.href); return; }   // 틀 안: 틀에 넣지 않는 쪽·다른 사이트는 틀 밖에서 연다
    if (frame) return;
    if (!canShell(u)) return;
    stopEv(e); enter(u.href, true);
  }
  win.addEventListener('click', function (e) { onClick(e, true); }, true);
  win.addEventListener('click', function (e) { onClick(e, false); }, false);

  // ── 밖에서 쓰는 것 ──
  var api;
  if (par) {
    api = {
      start: function (p, t) { try { par.start(p, t); } catch (e) {} },
      stop: function () { try { par.stop(); } catch (e) {} },
      toggle: function () { try { par.toggle(); } catch (e) {} },
      isOn: function () { try { return par.isOn(); } catch (e) { return false; } },
      go: go, _ui: ui
    };
  } else {
    api = {
      host: true,
      start: function (play, t) {   // 첫 화면 창을 닫을 때: play 면 t초부터 이어 틀고, 아니면 켜는 단추만 남긴다
        avail = true; keep = true; mk();
        if (play) playNow(t, true); else { ui(); save(); }
      },
      stop: function () {   // 24시간 동안 보지 않기: 멈추고 단추도 없앤다
        want = false; held = false; avail = false; keep = false; pend = null; unarm();
        if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {} }
        audio = null; win.promoBgm = null;
        try { sessionStorage.removeItem(KEY); } catch (e) {}
        ui();
      },
      toggle: function () {
        if (!mk()) return;
        avail = true; keep = true;
        if (!audio.paused) { want = false; held = false; unarm(); audio.pause(); ui(); save(); return; }
        playNow(null, false);
      },
      isOn: function () { return want; },
      go: go,
      _info: function () { return { avail: avail, on: isPlaying() }; },
      _hold: setHold, _off: turnOff,
      _hello: function () { watch(); ui(); }
    };
  }
  win.SMCT_BGM = api;
  if (!audio) win.promoBgm = null;   // 같은 이름의 단추(#promoBgm)가 대신 잡히지 않게

  // ── 쪽이 열릴 때 ──
  function resume(first) {
    var s = load();
    if (!s) {
      if (!first && keep) { want = false; held = false; keep = false; avail = false; unarm(); if (audio && !audio.paused) audio.pause(); }   // 다른 쪽에서 「24시간 동안 보지 않기」를 눌렀다
      return;
    }
    avail = true; keep = true;
    if (s.on && Date.now() - (s.at || 0) <= STALE) { playNow(s.t || 0, true); return; }
    want = false; held = false; unarm();
    if (mk()) { if (!audio.paused) audio.pause(); seek(s.t || 0); }
  }
  function dom() {
    build();
    if (par) { try { par._hello(); } catch (e) {} ui(); return; }
    if (!avail && LANDING_PILL && !hid24() && doc.getElementById('navbar') && ['', 'index'].indexOf(pageKey(location)) < 0) avail = true;   // 홈을 거치지 않고 들어온 쪽: 「음악 켜기」 단추만(누르기 전에는 기억에 적지 않는다)
    ui();
  }
  if (par) {
    try { par._hello(); } catch (e) {}
    win.addEventListener('hashchange', function () { try { par._hello(); } catch (e) {} });
    win.addEventListener('pagehide', function () { try { par._hold(false); } catch (e) {} });
  } else {
    try { if (history.state && history.state.bgmShell && REPL) REPL.call(history, null, '', location.href); } catch (e) {}   // 새로 고침으로 틀 없이 다시 열린 쪽
    resume(true);
    win.addEventListener('pagehide', function () { tick(true); frozen = true; });   // 떠난 뒤에는 적지 않는다(되살아날 때 옛 자리로 덮어쓰지 않게)
    win.addEventListener('pageshow', function (e) { frozen = false; if (e.persisted) { resume(false); ui(); } });
    win.addEventListener('popstate', function () {
      var sh = false; try { sh = !!(history.state && history.state.bgmShell); } catch (e) {}
      if (frame && !sh) leave();
      else if (!frame && sh && wasShell) { if (isPlaying()) enter(location.href, false); else location.reload(); }
    });
  }
  win.addEventListener('resize', place);
  win.addEventListener('load', place);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', dom); else dom();
})();
