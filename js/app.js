(function () {
'use strict';

/* ---------- config ---------- */
var CUTOFF = 111, TOTAL = 150, DUR = 120 * 60, NEG = 0.25;
var SECS = ['English', 'Gujarati', 'GA & Current Affairs', 'Quantitative', 'Reasoning'];
var SECS_SHORT = ['English', 'Gujarati', 'GA & CA', 'Quant', 'Reasoning'];
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

var ICO = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z"/><path d="M4 19a2 2 0 012-2h13"/><path d="M9 8l2 2 4-4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="#15a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cross: '<svg viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>'
};

/* ---------- helpers ---------- */
var $ = function (s, r) { return (r || document).querySelector(s); };
var app = $('#app');
var store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
};
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function fmtDate(d) {
  var p = d.split('-'); var dt = new Date(Date.UTC(+p[2], +p[1] - 1, +p[0]));
  return { short: +p[0] + ' ' + MONTHS[+p[1] - 1], long: DAYS[dt.getUTCDay()] + ', ' + +p[0] + ' ' + MONTHS[+p[1] - 1] + ' ' + p[2] };
}
function fmtTime(t) { var p = t.split(':'); var h = +p[0]; var ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + p[1] + ' ' + ap; }
function mmss(s) { s = Math.max(0, Math.round(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
function clockFmt(s) { s = Math.max(0, Math.ceil(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; }
function num(x) { return (Math.round(x * 100) / 100).toString(); }
function paper(id) { for (var i = 0; i < INDEX.length; i++) if (INDEX[i].id === id) return INDEX[i]; return null; }
function title(p) { return 'Day ' + p.day + ' · Shift ' + p.shift; }
function toast(msg) {
  var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, 2200);
}
function loadPaper(id) {
  return new Promise(function (res, rej) {
    window.PAPERS = window.PAPERS || {};
    if (window.PAPERS[id]) return res(window.PAPERS[id]);
    var s = document.createElement('script'); s.src = 'data/' + id + '.js';
    s.onload = function () { res(window.PAPERS[id]); };
    s.onerror = function () { rej(new Error('load')); };
    document.head.appendChild(s);
  });
}
function accepted(q, i) { return q.a.indexOf(i) > -1; }
function ansLabel(q) { return q.a.map(function (i) { return i + 1; }).join(' / '); }

/* theme */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'dark' ? '#0c0f1d' : '#4f46e5');
}
var theme = store.get('gsssb.theme', null) || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(theme);
function themeBtn() { return '<button class="icon-btn" data-act="theme" aria-label="Toggle theme">' + (theme === 'dark' ? ICO.sun : ICO.moon) + '</button>'; }

/* ---------- grading ---------- */
function grade(qs, ans, times) {
  var r = { score: 0, correct: 0, wrong: 0, skip: 0, secs: [] }, i;
  for (i = 0; i < SECS.length; i++) r.secs.push({ total: 0, att: 0, correct: 0, wrong: 0, score: 0, time: 0 });
  qs.forEach(function (q) {
    var s = r.secs[q.s]; s.total++; s.time += (times && times[q.n]) || 0;
    var a = ans[q.n];
    if (a === undefined || a === null) { r.skip++; return; }
    s.att++;
    if (accepted(q, a)) { r.correct++; s.correct++; s.score += 1; r.score += 1; }
    else { r.wrong++; s.wrong++; s.score -= NEG; r.score -= NEG; }
  });
  r.score = Math.round(r.score * 100) / 100;
  r.secs.forEach(function (s) { s.score = Math.round(s.score * 100) / 100; });
  return r;
}

/* ---------- router ---------- */
var cleanup = null, routeToken = 0;
function route() {
  routeToken++;
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  var h = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  var r = h[0], id = h[1];
  if (r === 'practice' && paper(id)) return viewQuiz(id, 'practice');
  if (r === 'mock' && paper(id)) return viewMock(id);
  if (r === 'result' && paper(id)) return viewResult(id, h[2]);
  viewHome();
}
window.addEventListener('hashchange', route);
function go(h) { if (location.hash === h) route(); else location.hash = h; }

/* ======================================================
   HOME
   ====================================================== */
var homeFilter = 'all';
function viewHome() {
  var days = {}; INDEX.forEach(function (p) { (days[p.day] = days[p.day] || []).push(p); });
  var dayKeys = Object.keys(days).map(Number).sort(function (a, b) { return b - a; });
  var latest = dayKeys[0];
  var hist = store.get('gsssb.hist', []);
  var h = '<header class="top"><div class="wrap"><div class="brand"><div class="logo">' + ICO.logo + '</div>GSSSB CCE <span style="color:var(--pri)">Test Hub</span></div><div class="grow"></div>' + themeBtn() + '</div></header>';
  h += '<div class="wrap"><section class="hero"><span class="eyebrow">Advt 378 · CCE 2026 · Gujarati</span>' +
    '<h1>Latest Papers<br>Practice &amp; Mock Tests</h1>' +
    '<p>Every shift of the official paper with the answer key built in. Practise at your pace or sit a full timed mock and see if you clear the cutoff.</p>' +
    '<div class="stats"><div class="stat"><b>' + INDEX.length + '</b><span>Shifts</span></div><div class="stat"><b>' + (INDEX.length * 150).toLocaleString('en-IN') + '</b><span>Questions</span></div><div class="stat"><b>120</b><span>Minutes</span></div><div class="stat"><b>−¼</b><span>Negative</span></div></div></section>';
  h += '<div class="sec-h"><h2>Latest papers</h2><span class="pill">Shift-wise</span></div>';
  h += '<div class="chips"><button class="chip ' + (homeFilter === 'all' ? 'on' : '') + '" data-filter="all">All days</button>';
  dayKeys.forEach(function (d) { h += '<button class="chip ' + (homeFilter == d ? 'on' : '') + '" data-filter="' + d + '">Day ' + d + ' · ' + fmtDate(days[d][0].date).short + '</button>'; });
  h += '</div><div style="height:12px"></div>';
  dayKeys.forEach(function (d) {
    if (homeFilter !== 'all' && homeFilter != d) return;
    var ps = days[d].slice().sort(function (a, b) { return a.shift - b.shift; });
    h += '<div class="day"><div class="day-h"><b>Day ' + d + '</b><span>' + fmtDate(ps[0].date).long + '</span>' + (d === latest ? '<span class="pill new">LATEST</span>' : '') + '</div><div class="shifts">';
    ps.forEach(function (p) {
      var pr = store.get('gsssb.p.' + p.id, null);
      var done = pr ? Object.keys(pr.a || {}).length : 0;
      var best = null; hist.forEach(function (a) { if (a.id === p.id && (best === null || a.score > best)) best = a.score; });
      var mk = store.get('gsssb.m.' + p.id, null);
      h += '<button class="shift s' + p.shift + '" data-open="' + p.id + '"><div class="row"><div class="sbadge">' + p.shift + '</div><div><h3>Shift ' + p.shift + '</h3><div class="time">' + fmtTime(p.start) + ' – ' + fmtTime(p.end) + '</div></div><div class="go">' + ICO.chev + '</div></div>' +
        '<div class="meta"><span class="pill">' + p.count + ' Qs</span><span class="pill">120 min</span>' +
        (best !== null ? '<span class="pill ' + (best >= CUTOFF ? 'ok' : 'bad') + '">Best ' + num(best) + '</span>' : '') +
        (mk && !mk.done ? '<span class="pill new">Mock in progress</span>' : '') + '</div>' +
        (done ? '<div class="bar"><i style="width:' + Math.round(done / p.count * 100) + '%"></i></div>' : '') + '</button>';
    });
    h += '</div></div>';
  });
  h += '</div><div class="foot">Answer keys are taken from the official response sheets.<br>Marking: +1 correct · −0.25 wrong · Cutoff ' + CUTOFF + ' / ' + TOTAL + '</div><div id="ov"></div>';
  app.innerHTML = h;
}

function openSheet(id) {
  var p = paper(id), d = fmtDate(p.date);
  var hist = store.get('gsssb.hist', []).filter(function (a) { return a.id === id; }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 3);
  var mk = store.get('gsssb.m.' + id, null);
  var pr = store.get('gsssb.p.' + id, null);
  var pc = pr ? Object.keys(pr.a || {}).length : 0;
  var resume = mk && !mk.done && mk.end > Date.now();
  var h = '<div class="overlay" data-close="1"><div class="sheet" role="dialog"><div class="grab"></div>' +
    '<h2>Day ' + p.day + ' · Shift ' + p.shift + '</h2><div class="sub">' + d.long + ' · ' + fmtTime(p.start) + ' – ' + fmtTime(p.end) + '</div><div class="modes">' +
    '<button class="mode p" data-go="#/practice/' + id + '"><div class="mi">' + ICO.book + '</div><div><h3>Practice mode</h3><p>No timer. Tap an option and instantly see the correct answer' + (pc ? ' — ' + pc + ' / ' + p.count + ' done' : '') + '.</p><ul><li>No time limit</li><li>Instant answer</li><li>Section-wise</li></ul></div></button>' +
    '<button class="mode m" data-go="#/mock/' + id + '"><div class="mi">' + ICO.clock + '</div><div><h3>' + (resume ? 'Resume mock test' : 'Mock test') + '</h3><p>' + (resume ? 'Time left: <b>' + mmss((mk.end - Date.now()) / 1000) + '</b>. Pick up exactly where you left.' : 'Real exam feel: 120-minute timer, 1/4 negative marking and a detailed analysis at the end.') + '</p><ul><li>120 min</li><li>−0.25 per wrong</li><li>Cutoff ' + CUTOFF + '</li></ul></div></button></div>';
  if (hist.length) {
    h += '<div class="hist"><h4>Your recent mocks</h4>';
    hist.forEach(function (a) {
      var dt = new Date(a.ts);
      h += '<div class="hrow"><b>' + num(a.score) + ' / ' + TOTAL + '</b><span class="pill ' + (a.score >= CUTOFF ? 'ok' : 'bad') + '">' + (a.score >= CUTOFF ? 'Cleared' : 'Not cleared') + '</span><span style="color:var(--muted);font-size:12.5px">' + dt.getDate() + ' ' + MONTHS[dt.getMonth()] + '</span><a class="link" style="margin-left:auto" href="#/result/' + id + '/' + a.ts + '">Analysis</a></div>';
    });
    h += '</div>';
  }
  h += '</div></div>';
  $('#ov').innerHTML = h;
}

/* ======================================================
   QUIZ (practice + shared helpers)
   ====================================================== */
function optHTML(q, i, st) {
  var cls = 'opt';
  if (st.reveal) {
    cls += ' lock';
    if (accepted(q, i)) cls += ' correct'; else if (st.chosen === i) cls += ' wrong'; else cls += ' dim';
  } else if (st.chosen === i) cls += ' sel';
  var ic = st.reveal && accepted(q, i) ? ICO.tick : (st.reveal && st.chosen === i ? ICO.cross : '');
  return '<button class="' + cls + '" data-opt="' + i + '"><span class="n">' + (i + 1) + '</span><span class="t">' + q.o[i] + '</span><span class="ic">' + ic + '</span></button>';
}
function paletteHTML(qs, st, cur) {
  var h = '', sec = -1;
  qs.forEach(function (q, idx) {
    if (q.s !== sec) { if (sec !== -1) h += '</div>'; sec = q.s; h += '<div class="pal-sec">' + SECS[sec] + '</div><div class="grid">'; }
    h += '<button class="pq ' + st(q) + (idx === cur ? ' cur' : '') + '" data-jump="' + idx + '">' + q.n + '</button>';
  });
  return h + '</div>';
}
function tabsHTML(qs, cur) {
  var counts = {}; qs.forEach(function (q) { counts[q.s] = (counts[q.s] || 0) + 1; });
  var h = '<div class="tabs">';
  Object.keys(counts).forEach(function (s) { h += '<button class="tab ' + (qs[cur].s == s ? 'on' : '') + '" data-sec="' + s + '">' + SECS[s] + '<small>' + counts[s] + '</small></button>'; });
  return h + '</div>';
}

function tabsScroll() { var on = $('.tab.on'); if (on && on.parentNode) on.parentNode.scrollLeft = Math.max(0, on.offsetLeft - 16); }
function viewQuiz(id, mode) {
  var p = paper(id);
  app.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  var tk = routeToken;
  loadPaper(id).then(function (qs) {
    if (tk !== routeToken) return;
    var saved = store.get('gsssb.p.' + id, { a: {}, r: {}, cur: 0 });
    var S = { qs: qs, a: saved.a || {}, r: saved.r || {}, cur: Math.min(saved.cur || 0, qs.length - 1) };
    function save() { store.set('gsssb.p.' + id, { a: S.a, r: S.r, cur: S.cur }); }
    function stats() { var c = 0, w = 0; qs.forEach(function (q) { var a = S.a[q.n]; if (a !== undefined) { if (accepted(q, a)) c++; else w++; } }); return { c: c, w: w }; }
    function paint() {
      var q = qs[S.cur], a = S.a[q.n], peek = S.r[q.n], reveal = a !== undefined || peek;
      var st = stats(), done = st.c + st.w;
      var h = '<header class="top qtop"><div class="wrap"><button class="icon-btn" data-go="#/">' + ICO.back + '</button><div class="qtitle"><b>' + title(p) + '</b><span>Practice mode · no timer</span></div><div class="grow"></div><div class="live"><span class="g">✓ ' + st.c + '</span><span class="r">✗ ' + st.w + '</span></div><button class="icon-btn only-m" data-act="pal" aria-label="Question palette">' + ICO.grid + '</button></div></header>';
      h += '<div class="wrap">' + tabsHTML(qs, S.cur) + '<div class="qlayout"><div><div class="card" id="qcard">';
      h += '<div class="qhead"><span class="qno">Q.' + q.n + '</span><span class="qsec">' + SECS[q.s] + '</span></div><div class="qstem">' + q.q + '</div><div class="opts">';
      for (var i = 0; i < 4; i++) h += optHTML(q, i, { chosen: a, reveal: reveal });
      h += '</div>';
      if (q.a.length > 1) h += '<div class="accept"><b>Note:</b> the official key found ambiguity in this question — options <b>' + ansLabel(q) + '</b> are all accepted for full marks.</div>';
      if (reveal) {
        var ok = a !== undefined && accepted(q, a);
        var cls = a === undefined ? 'peek' : (ok ? 'ok' : 'bad');
        h += '<div class="reveal ' + cls + '"><h4>' + (a === undefined ? '👀 Answer revealed' : (ok ? '✅ Correct! +1' : '❌ Incorrect · −' + NEG)) + '</h4><div class="ans">Correct answer: Option ' + ansLabel(q) + (q.a.length === 1 ? ' — <span class="t">' + q.o[q.a[0]] + '</span>' : '') + '</div>';
        var sol = window.SOLUTIONS && window.SOLUTIONS[id + ':' + q.n];
        if (sol) h += '<div class="sol"><b>Solution</b>' + sol + '</div>';
        h += '</div>';
      } else {
        h += '<div style="margin-top:14px"><button class="btn sm ghost" data-act="peek">👀 Show answer</button></div>';
      }
      h += '</div></div><aside class="palette-side"><div class="card"><div class="pal-h"><h3>Question palette</h3><span class="pill">' + done + ' / ' + qs.length + '</span></div>' + paletteHTML(qs, function (x) { var v = S.a[x.n]; return v === undefined ? '' : (accepted(x, v) ? 'good' : 'badq'); }, S.cur) +
        '<div class="legend"><span><i style="background:var(--okBg);border:1px solid var(--okLine)"></i>Correct</span><span><i style="background:var(--badBg);border:1px solid var(--badLine)"></i>Wrong</span><span><i style="background:var(--bg);border:1px solid var(--line)"></i>Not done</span></div>' +
        '<div style="margin-top:14px"><button class="btn sm block ghost" data-act="reset">Reset this practice</button></div></div></aside></div></div>';
      h += '<div class="abar"><div class="wrap"><button class="btn" data-act="prev"' + (S.cur === 0 ? ' disabled' : '') + '>' + ICO.back + ' Prev</button><div class="grow" style="text-align:center;font-size:13px;color:var(--muted);font-weight:600">' + (S.cur + 1) + ' / ' + qs.length + '</div><button class="btn pri" data-act="next"' + (S.cur === qs.length - 1 ? ' disabled' : '') + '>Next ' + ICO.chev + '</button></div></div><div id="ov"></div>';
      var y = window.scrollY; app.innerHTML = h; window.scrollTo(0, y); tabsScroll();
    }
    function move(d) { S.cur = Math.max(0, Math.min(qs.length - 1, S.cur + d)); save(); paint(); window.scrollTo(0, 0); }
    S.paint = paint; S.save = save; S.move = move;
    app._quiz = S;
    function key(e) {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1);
      else if (/^[1-4]$/.test(e.key)) pick(+e.key - 1);
    }
    function pick(i) {
      var q = qs[S.cur]; if (S.a[q.n] !== undefined) return;
      S.a[q.n] = i; save(); paint();
      var r = $('.reveal'); if (r) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    S.pick = pick;
    document.addEventListener('keydown', key);
    cleanup = function () { document.removeEventListener('keydown', key); app._quiz = null; };
    paint();
  }).catch(function () { app.innerHTML = '<div class="loading">Could not load this paper. Please refresh.</div>'; });
}

/* ======================================================
   MOCK
   ====================================================== */
function viewMock(id) {
  var p = paper(id);
  app.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  var tk = routeToken;
  loadPaper(id).then(function (qs) {
    if (tk !== routeToken) return;
    var M = store.get('gsssb.m.' + id, null);
    if (M && !M.done && M.end <= Date.now()) { finish(M, true); return; }
    if (M && !M.done && M.end > Date.now()) { runMock(qs, M); return; }
    instructions(qs);
  }).catch(function () { app.innerHTML = '<div class="loading">Could not load this paper. Please refresh.</div>'; });

  function instructions(qs) {
    var d = fmtDate(p.date);
    app.innerHTML = '<header class="top"><div class="wrap"><button class="icon-btn" data-go="#/">' + ICO.back + '</button><div class="qtitle"><b>' + title(p) + '</b><span>Mock test</span></div><div class="grow"></div>' + themeBtn() + '</div></header>' +
      '<div class="wrap"><div class="instr"><span class="pill new" style="margin-bottom:10px">MOCK TEST</span><h1>Before you begin</h1><p style="color:var(--muted);margin-top:6px">' + d.long + ' · ' + fmtTime(p.start) + ' shift</p>' +
      '<ul class="rules">' +
      '<li><div class="ri">⏱</div><div><b>120 minutes</b><span>The timer starts the moment you tap Start and keeps running even if you leave the page. The test auto-submits at 0:00.</span></div></li>' +
      '<li><div class="ri">150</div><div><b>150 questions · 150 marks</b><span>English 15 · Gujarati 15 · GA &amp; CA 30 · Quant 30 · Reasoning 60. Move between sections freely.</span></div></li>' +
      '<li><div class="ri">±</div><div><b>+1 correct · −¼ wrong</b><span>Each wrong answer costs 0.25 marks. Unattempted questions carry no penalty.</span></div></li>' +
      '<li><div class="ri">🎯</div><div><b>Cutoff: ' + CUTOFF + ' marks</b><span>Score ' + CUTOFF + ' or more to qualify and become eligible for Mains.</span></div></li>' +
      '</ul><button class="btn pri block" data-act="start" style="padding:15px;font-size:16px">Start mock test</button><div style="height:10px"></div><button class="btn block ghost" data-go="#/">Not now</button></div></div>';
    app._start = function () {
      var M = { id: id, start: Date.now(), end: Date.now() + DUR * 1000, a: {}, mk: {}, vis: {}, t: {}, cur: 0, done: false };
      M.vis[qs[0].n] = 1; store.set('gsssb.m.' + id, M); runMock(qs, M);
    };
  }

  function runMock(qs, M) {
    var lastTick = Date.now(), timerEl, saveAt = 0, finished = false;
    function save() { store.set('gsssb.m.' + id, M); }
    function tick() {
      var now = Date.now(), dt = Math.min(5, (now - lastTick) / 1000); lastTick = now;
      var q = qs[M.cur]; M.t[q.n] = (M.t[q.n] || 0) + dt;
      var left = (M.end - now) / 1000;
      timerEl = timerEl && document.body.contains(timerEl) ? timerEl : $('#tmr');
      if (timerEl) { timerEl.querySelector('span').textContent = clockFmt(left); timerEl.classList.toggle('low', left < 600); }
      if (now - saveAt > 4000) { saveAt = now; save(); }
      if (left <= 0 && !finished) { finished = true; toast('Time is up — submitting your test'); finish(M, false, qs); }
    }
    var iv = setInterval(tick, 500);
    function key(e) {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1);
      else if (/^[1-4]$/.test(e.key)) choose(+e.key - 1);
    }
    document.addEventListener('keydown', key);
    var onHide = function () { save(); }; window.addEventListener('pagehide', onHide);
    cleanup = function () { clearInterval(iv); document.removeEventListener('keydown', key); window.removeEventListener('pagehide', onHide); save(); app._mock = null; };

    function pstate(q) { var a = M.a[q.n] !== undefined, m = M.mk[q.n]; if (m) return 'mk' + (a ? ' ans' : ''); if (a) return 'ans'; return M.vis[q.n] ? 'na' : ''; }
    function counts() {
      var c = { ans: 0, na: 0, mk: 0, nv: 0 };
      qs.forEach(function (q) { if (M.a[q.n] !== undefined) c.ans++; else if (M.vis[q.n]) c.na++; else c.nv++; if (M.mk[q.n]) c.mk++; });
      return c;
    }
    function palBlock() {
      var c = counts();
      return '<div class="pal-h"><h3>Question palette</h3><span class="pill">' + c.ans + ' / ' + qs.length + '</span></div>' + paletteHTML(qs, pstate, M.cur) +
        '<div class="legend"><span><i style="background:var(--ok)"></i>Answered ' + c.ans + '</span><span><i style="background:var(--badBg);border:1px solid var(--badLine)"></i>Not answered ' + c.na + '</span><span><i style="background:var(--mark)"></i>Marked ' + c.mk + '</span><span><i style="background:var(--bg);border:1px solid var(--line)"></i>Not visited ' + c.nv + '</span></div>' +
        '<div style="margin-top:14px"><button class="btn danger block" data-act="submit">Submit test</button></div>';
    }
    function paint() {
      var q = qs[M.cur]; M.vis[q.n] = 1;
      var a = M.a[q.n], left = (M.end - Date.now()) / 1000;
      var h = '<header class="top qtop mockbar"><div class="wrap"><button class="icon-btn" data-act="leave">' + ICO.back + '</button><div class="qtitle"><b>' + title(p) + '</b><span>Mock · +1 / −¼</span></div><div class="grow"></div><div class="timer ' + (left < 600 ? 'low' : '') + '" id="tmr">' + ICO.clock + '<span>' + clockFmt(left) + '</span></div><button class="btn sm danger" data-act="submit">Submit</button><button class="icon-btn only-m" data-act="pal" aria-label="Question palette">' + ICO.grid + '</button></div></header>';
      h += '<div class="wrap">' + tabsHTML(qs, M.cur) + '<div class="qlayout"><div><div class="card"><div class="qhead"><span class="qno">Q.' + q.n + '</span><span class="qsec">' + SECS[q.s] + '</span>' + (M.mk[q.n] ? '<span class="pill" style="background:var(--mark);color:#fff;margin-left:auto">' + ICO.flag + ' Marked</span>' : '') + '</div><div class="qstem">' + q.q + '</div><div class="opts">';
      for (var i = 0; i < 4; i++) h += optHTML(q, i, { chosen: a, reveal: false });
      h += '</div></div></div><aside class="palette-side"><div class="card" id="palside">' + palBlock() + '</div></aside></div></div>';
      h += '<div class="abar"><div class="wrap"><button class="btn" data-act="prev" ' + (M.cur === 0 ? 'disabled' : '') + ' aria-label="Previous">' + ICO.back + '</button><button class="btn" data-act="mark">' + ICO.flag + ' ' + (M.mk[q.n] ? 'Unmark' : 'Mark') + '</button><button class="btn ghost" data-act="clear"' + (a === undefined ? ' disabled' : '') + '>Clear</button><div class="grow"></div><button class="btn pri" data-act="next">' + (M.cur === qs.length - 1 ? 'Save' : 'Save &amp; Next') + ' ' + ICO.chev + '</button></div></div><div id="ov"></div>';
      var y = window.scrollY; app.innerHTML = h; window.scrollTo(0, y); timerEl = null; tabsScroll(); save();
    }
    function nav(d) { M.cur = Math.max(0, Math.min(qs.length - 1, M.cur + d)); paint(); window.scrollTo(0, 0); }
    function choose(i) { var q = qs[M.cur]; M.a[q.n] = i; paint(); }
    function confirmSubmit() {
      var c = counts();
      $('#ov').innerHTML = '<div class="overlay c" data-close="1"><div class="modal"><h3>Submit your test?</h3><p style="color:var(--muted);font-size:14px;margin-top:4px">Time left: <b>' + mmss((M.end - Date.now()) / 1000) + '</b>. You cannot change answers after submitting.</p><div class="sumg"><div><b>' + c.ans + '</b>Answered</div><div><b>' + (c.na + c.nv) + '</b>Not answered</div><div><b>' + c.mk + '</b>Marked for review</div><div><b>' + c.nv + '</b>Not visited</div></div><div class="row"><button class="btn" data-close="1">Keep going</button><button class="btn danger" data-act="confirm">Submit</button></div></div></div>';
    }
    app._mock = {
      nav: nav, choose: choose, jump: function (i) { M.cur = i; paint(); window.scrollTo(0, 0); },
      sec: function (s) { for (var i = 0; i < qs.length; i++) if (qs[i].s == s) { M.cur = i; break; } paint(); window.scrollTo(0, 0); },
      mark: function () { var q = qs[M.cur]; M.mk[q.n] = !M.mk[q.n]; if (!M.mk[q.n]) delete M.mk[q.n]; paint(); },
      clear: function () { delete M.a[qs[M.cur].n]; paint(); },
      next: function () { nav(1); },
      submit: confirmSubmit,
      confirm: function () { if (finished) return; finished = true; finish(M, false, qs); },
      palette: function () { $('#ov').innerHTML = '<div class="overlay pal-sheet" data-close="1"><div class="sheet"><div class="grab"></div><div id="palmob">' + palBlock() + '</div></div></div>'; },
      leave: function () { if (confirm('Leave the test? Your timer keeps running — you can resume from the paper page.')) { save(); go('#/'); } }
    };
    paint();
  }

  function finish(M, expired, qs) {
    var run = function (qs) {
      var r = grade(qs, M.a, M.t);
      var used = Math.min(DUR, Math.round((Math.min(Date.now(), M.end) - M.start) / 1000));
      var att = { id: id, ts: Date.now(), score: r.score, correct: r.correct, wrong: r.wrong, skip: r.skip, used: used, ans: M.a, t: M.t, mk: M.mk };
      var hist = store.get('gsssb.hist', []); hist.push(att); store.set('gsssb.hist', hist);
      M.done = true;
      if (cleanup) { cleanup(); cleanup = null; }
      store.del('gsssb.m.' + id);
      history.replaceState(null, '', '#/result/' + id + '/' + att.ts); route();
    };
    if (qs) run(qs); else loadPaper(id).then(run);
  }
}

/* ======================================================
   RESULT
   ====================================================== */
function viewResult(id, ts) {
  var p = paper(id);
  var hist = store.get('gsssb.hist', []).filter(function (a) { return a.id === id; });
  var att = null; hist.forEach(function (a) { if (ts ? String(a.ts) === ts : true) att = a; });
  if (!att) { go('#/'); return; }
  app.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  var tk = routeToken;
  loadPaper(id).then(function (qs) {
    if (tk !== routeToken) return;
    var r = grade(qs, att.ans, att.t), pass = r.score >= CUTOFF;
    var attempted = r.correct + r.wrong, acc = attempted ? r.correct / attempted * 100 : 0;
    var negs = r.wrong * NEG, gap = Math.abs(CUTOFF - r.score);
    var circ = 2 * Math.PI * 70, pctScore = Math.max(0, Math.min(1, r.score / TOTAL));
    var h = '<header class="top"><div class="wrap"><button class="icon-btn" data-go="#/">' + ICO.back + '</button><div class="qtitle"><b>' + title(p) + ' · Result</b><span>' + fmtDate(p.date).long + '</span></div><div class="grow"></div>' + themeBtn() + '</div></header><div class="wrap"><div class="res">';
    h += '<div class="verdict ' + (pass ? 'pass' : 'fail') + '"><div class="em">' + (pass ? '🎉' : '💪') + '</div><h1>' + (pass ? 'Congratulations! You cleared the cutoff' : 'Better luck next time') + '</h1><p>' +
      (pass ? 'You scored ' + num(r.score) + ' — ' + num(gap) + ' marks above the cutoff of ' + CUTOFF + '. You are <b>eligible for Mains</b>. Keep this momentum going!' : 'You scored ' + num(r.score) + ', which is ' + num(gap) + ' marks short of the ' + CUTOFF + ' cutoff. Review your mistakes below and come back stronger.') + '</p>' +
      '<div class="ring"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="12"/><circle cx="80" cy="80" r="70" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (circ * pctScore).toFixed(1) + ' ' + circ.toFixed(1) + '"/></svg><div class="c"><div><b>' + num(r.score) + '</b><span>out of ' + TOTAL + '</span></div></div></div>' +
      '<div class="cut"><div class="cutbar"><i style="width:' + (pctScore * 100).toFixed(1) + '%"></i><u style="left:' + (CUTOFF / TOTAL * 100).toFixed(1) + '%"></u></div><div class="cutlab"><span>0</span><span>Cutoff ' + CUTOFF + '</span><span>' + TOTAL + '</span></div></div></div>';
    h += '<div class="kpis">' +
      '<div class="kpi g"><span>✅ Correct</span><b>' + r.correct + '</b><small>+' + r.correct + ' marks</small></div>' +
      '<div class="kpi r"><span>❌ Wrong</span><b>' + r.wrong + '</b><small>−' + num(negs) + ' marks</small></div>' +
      '<div class="kpi y"><span>⏭ Unattempted</span><b>' + r.skip + '</b><small>no penalty</small></div>' +
      '<div class="kpi"><span>🎯 Accuracy</span><b>' + acc.toFixed(1) + '%</b><small>' + attempted + ' attempted</small></div>' +
      '<div class="kpi"><span>⏱ Time used</span><b>' + mmss(att.used) + '</b><small>of 120:00</small></div>' +
      '<div class="kpi"><span>⚡ Avg / question</span><b>' + (attempted ? Math.round(att.used / Math.max(1, attempted)) : 0) + 's</b><small>per attempted</small></div>' +
      '<div class="kpi"><span>📈 Attempt rate</span><b>' + (attempted / TOTAL * 100).toFixed(0) + '%</b><small>' + attempted + ' / ' + TOTAL + '</small></div>' +
      '<div class="kpi"><span>📉 Marks lost</span><b>' + num(r.wrong + negs) + '</b><small>wrong + penalty</small></div></div>';
    /* sections */
    h += '<div class="h2">Section-wise analysis</div><div class="card" style="padding:6px 18px">';
    r.secs.forEach(function (s, i) {
      var a = s.att ? s.correct / s.att * 100 : 0;
      h += '<div class="secrow"><div class="h"><b>' + SECS[i] + '</b><span class="sc" style="color:' + (s.score >= 0 ? 'var(--text)' : 'var(--bad)') + '">' + num(s.score) + ' <span>/ ' + s.total + '</span></span></div>' +
        '<div class="stack"><i class="sg" style="width:' + s.correct / s.total * 100 + '%"></i><i class="sr" style="width:' + s.wrong / s.total * 100 + '%"></i><i class="sy" style="width:' + (s.total - s.att) / s.total * 100 + '%"></i></div>' +
        '<div class="meta"><span>✅ <b>' + s.correct + '</b></span><span>❌ <b>' + s.wrong + '</b></span><span>⏭ <b>' + (s.total - s.att) + '</b></span><span>Accuracy <b>' + a.toFixed(0) + '%</b></span><span>Time <b>' + mmss(s.time) + '</b></span></div></div>';
    });
    h += '</div>';
    h += '<div class="h2">Score table</div><div class="card scroll-x" style="padding:8px 14px"><table class="tbl"><tr><th>Section</th><th>Qs</th><th>Att</th><th>✓</th><th>✗</th><th>Marks</th><th>Acc</th><th>Time</th></tr>';
    r.secs.forEach(function (s, i) { h += '<tr><td>' + SECS_SHORT[i] + '</td><td>' + s.total + '</td><td>' + s.att + '</td><td>' + s.correct + '</td><td>' + s.wrong + '</td><td>' + num(s.score) + '</td><td>' + (s.att ? Math.round(s.correct / s.att * 100) : 0) + '%</td><td>' + mmss(s.time) + '</td></tr>'; });
    h += '<tr class="tot"><td>Total</td><td>' + TOTAL + '</td><td>' + attempted + '</td><td>' + r.correct + '</td><td>' + r.wrong + '</td><td>' + num(r.score) + '</td><td>' + Math.round(acc) + '%</td><td>' + mmss(att.used) + '</td></tr></table></div>';
    /* insights */
    var best = 0, worst = 0; r.secs.forEach(function (s, i) { var f = s.score / s.total, b = r.secs[best].score / r.secs[best].total, w = r.secs[worst].score / r.secs[worst].total; if (f > b) best = i; if (f < w) worst = i; });
    var ins = [];
    ins.push(['🏆', 'Strongest section: <b>' + SECS[best] + '</b> (' + num(r.secs[best].score) + ' / ' + r.secs[best].total + ').']);
    ins.push(['🎯', 'Needs most work: <b>' + SECS[worst] + '</b> (' + num(r.secs[worst].score) + ' / ' + r.secs[worst].total + ').']);
    if (r.wrong) ins.push(['📉', 'Negative marking cost you <b>' + num(negs) + ' marks</b> from ' + r.wrong + ' wrong answers. Skip a question when you are below 25% sure.']);
    if (r.skip > 20) ins.push(['⏭', 'You left <b>' + r.skip + ' questions</b> unattempted. Attempting the ones you can narrow to two options pays off over time.']);
    if (!pass) ins.push(['🚀', 'You need <b>' + num(gap) + ' more marks</b> to reach ' + CUTOFF + '. Fixing your wrong answers alone would add about <b>' + num(negs) + '</b> back.']);
    var slow = qs.map(function (q) { return { n: q.n, t: (att.t && att.t[q.n]) || 0 }; }).sort(function (a, b) { return b.t - a.t; }).slice(0, 3);
    if (slow[0] && slow[0].t > 0) ins.push(['⏱', 'Longest on: ' + slow.map(function (x) { return '<b>Q.' + x.n + '</b> (' + mmss(x.t) + ')'; }).join(', ') + '.']);
    h += '<div class="h2">Insights</div><div class="insights">' + ins.map(function (i) { return '<div class="ins"><div class="e">' + i[0] + '</div><div>' + i[1] + '</div></div>'; }).join('') + '</div>';
    /* review */
    h += '<div class="h2">Question review</div><div class="rfilters" id="rf">' + ['all', 'wrong', 'skip', 'correct'].map(function (k) { return '<button class="chip ' + (k === 'all' ? 'on' : '') + '" data-rf="' + k + '">' + { all: 'All 150', wrong: 'Wrong ' + r.wrong, skip: 'Unattempted ' + r.skip, correct: 'Correct ' + r.correct }[k] + '</button>'; }).join('') + '</div><div id="rlist"></div>';
    h += '<div class="actions"><button class="btn pri" data-go="#/mock/' + id + '">Retake mock</button><button class="btn" data-go="#/practice/' + id + '">Practice this paper</button><button class="btn ghost" data-go="#/">All papers</button></div>';
    h += '</div></div><div id="ov"></div>';
    app.innerHTML = h;
    var shown = 25, filt = 'all';
    function list() {
      var arr = qs.filter(function (q) { var a = att.ans[q.n]; if (filt === 'all') return true; if (filt === 'skip') return a === undefined; if (filt === 'correct') return a !== undefined && accepted(q, a); return a !== undefined && !accepted(q, a); });
      var out = '';
      arr.slice(0, shown).forEach(function (q) {
        var a = att.ans[q.n], tg = a === undefined ? '<span class="tag s">Unattempted</span>' : (accepted(q, a) ? '<span class="tag c">Correct +1</span>' : '<span class="tag w">Wrong −' + NEG + '</span>');
        out += '<div class="card rq"><div class="qhead"><span class="qno">Q.' + q.n + '</span><span class="qsec">' + SECS[q.s] + '</span>' + tg + '<span class="tm">' + mmss((att.t && att.t[q.n]) || 0) + '</span></div><div class="qstem">' + q.q + '</div><div class="opts">';
        for (var i = 0; i < 4; i++) {
          var cls = 'opt lock'; if (accepted(q, i)) cls += ' correct'; else if (a === i) cls += ' wrong'; else cls += ' dim';
          out += '<div class="' + cls + '"><span class="n">' + (i + 1) + '</span><span class="t">' + q.o[i] + '</span><span class="ic">' + (accepted(q, i) ? ICO.tick : (a === i ? ICO.cross : '')) + '</span></div>';
        }
        out += '</div>' + (a === undefined ? '' : '<div style="margin-top:8px;font-size:13px;color:var(--muted)">Your answer: <b>' + (a + 1) + '</b> · Correct: <b>' + ansLabel(q) + '</b></div>') + '</div>';
      });
      if (!arr.length) out = '<div class="empty">Nothing here — great job! 🎯</div>';
      if (arr.length > shown) out += '<button class="btn block" data-act="more">Show more (' + (arr.length - shown) + ' left)</button>';
      $('#rlist').innerHTML = out;
    }
    list();
    app._res = { filter: function (k) { filt = k; shown = 25; list(); document.querySelectorAll('#rf .chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-rf') === k); }); }, more: function () { shown += 25; list(); } };
    if (pass) setTimeout(confetti, 300);
  });
}
function confetti() {
  var c = document.createElement('div'); c.className = 'confetti'; var cols = ['#22c55e', '#f59e0b', '#6366f1', '#ec4899', '#0ea5e9', '#facc15'];
  for (var i = 0; i < 60; i++) { var e = document.createElement('i'); e.style.left = Math.random() * 100 + '%'; e.style.background = cols[i % cols.length]; e.style.animationDuration = (2.4 + Math.random() * 2.4) + 's'; e.style.animationDelay = Math.random() * .8 + 's'; e.style.transform = 'rotate(' + Math.random() * 360 + 'deg)'; c.appendChild(e); }
  document.body.appendChild(c); setTimeout(function () { c.remove(); }, 6500);
}

/* ======================================================
   Global events
   ====================================================== */
document.addEventListener('click', function (e) {
  var t = e.target, el;
  if ((el = t.closest('[data-close]'))) { if (el === t || el.classList.contains('btn')) { var ov = $('#ov'); if (ov) ov.innerHTML = ''; return; } }
  if ((el = t.closest('[data-go]'))) { var ov2 = $('#ov'); if (ov2) ov2.innerHTML = ''; go(el.getAttribute('data-go')); return; }
  if ((el = t.closest('[data-open]'))) { openSheet(el.getAttribute('data-open')); return; }
  if ((el = t.closest('[data-filter]'))) { homeFilter = el.getAttribute('data-filter'); viewHome(); return; }
  if ((el = t.closest('[data-rf]'))) { app._res && app._res.filter(el.getAttribute('data-rf')); return; }
  var Q = app._quiz, Mk = app._mock;
  if ((el = t.closest('[data-opt]'))) {
    var i = +el.getAttribute('data-opt');
    if (Q) Q.pick(i); else if (Mk) { var cur = null; Mk.choose(i); }
    return;
  }
  if ((el = t.closest('[data-jump]'))) {
    var j = +el.getAttribute('data-jump'); var ov3 = $('#ov'); if (ov3) ov3.innerHTML = '';
    if (Q) { Q.cur = j; Q.save(); Q.paint(); window.scrollTo(0, 0); } else if (Mk) Mk.jump(j);
    return;
  }
  if ((el = t.closest('[data-sec]'))) {
    var s = +el.getAttribute('data-sec');
    if (Q) { for (var k = 0; k < Q.qs.length; k++) if (Q.qs[k].s === s) { Q.cur = k; break; } Q.save(); Q.paint(); window.scrollTo(0, 0); }
    else if (Mk) Mk.sec(s);
    return;
  }
  if ((el = t.closest('[data-act]'))) {
    var a = el.getAttribute('data-act');
    if (a === 'theme') { theme = theme === 'dark' ? 'light' : 'dark'; store.set('gsssb.theme', theme); applyTheme(theme); el.innerHTML = theme === 'dark' ? ICO.sun : ICO.moon; return; }
    if (a === 'start' && app._start) { app._start(); return; }
    if (a === 'more') { app._res && app._res.more(); return; }
    if (Q) {
      if (a === 'next') Q.move(1); else if (a === 'prev') Q.move(-1);
      else if (a === 'peek') { Q.r[Q.qs[Q.cur].n] = 1; Q.save(); Q.paint(); }
      else if (a === 'pal') { $('#ov').innerHTML = '<div class="overlay pal-sheet" data-close="1"><div class="sheet"><div class="grab"></div><div class="pal-h"><h3>Question palette</h3></div>' + paletteHTML(Q.qs, function (x) { var v = Q.a[x.n]; return v === undefined ? '' : (accepted(x, v) ? 'good' : 'badq'); }, Q.cur) + '<div class="legend"><span><i style="background:var(--okBg);border:1px solid var(--okLine)"></i>Correct</span><span><i style="background:var(--badBg);border:1px solid var(--badLine)"></i>Wrong</span></div><div style="margin-top:14px"><button class="btn sm block ghost" data-act="reset">Reset this practice</button></div></div></div>'; }
      else if (a === 'reset') { if (confirm('Clear all your practice answers for this paper?')) { Q.a = {}; Q.r = {}; Q.cur = 0; Q.save(); var o = $('#ov'); if (o) o.innerHTML = ''; Q.paint(); } }
      return;
    }
    if (Mk) {
      if (a === 'next') Mk.next(); else if (a === 'prev') Mk.nav(-1); else if (a === 'mark') Mk.mark(); else if (a === 'clear') Mk.clear();
      else if (a === 'submit') Mk.submit(); else if (a === 'confirm') Mk.confirm(); else if (a === 'pal') Mk.palette(); else if (a === 'leave') Mk.leave();
      return;
    }
  }
});

/* PWA */
if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) { window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }

route();
})();
