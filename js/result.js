(function () {
'use strict';

var K = null;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var C = { c: '#34d399', w: '#fb7185', s: '#64748b', cy: '#22d3ee', vio: '#a78bfa', amb: '#fbbf24' };
var SECCOL = ['#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#34d399'];
var SEC_TIPS = [
  'Revise vocabulary, idioms and tenses daily. 20 minutes of one-word substitutions and error spotting pays off fast.',
  'Practise grammar, sandhi, samas and proverbs. Read short Gujarati passages to speed up comprehension.',
  'Build a daily current-affairs habit (15 min) and revise static GK: Gujarat, Constitution, economy and science basics.',
  'Drill percentages, ratio, profit-loss, time-work and DI. Memorise squares, cubes and fractions to save seconds.',
  'Timed sets of series, coding-decoding, blood relations and syllogisms. Aim for under 45 seconds per question.'
];

function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function rnd(x, d) { var m = Math.pow(10, d || 0); return Math.round(x * m) / m; }
function pct(a, b) { return b ? a / b * 100 : 0; }

/* ---------------- analysis ---------------- */
function analyze(qs, att) {
  var ans = att.ans || {}, tm = att.t || {};
  var rows = qs.map(function (q) {
    var a = ans[q.n];
    var st = a === undefined ? 's' : (K.accepted(q, a) ? 'c' : 'w');
    return { q: q, n: q.n, s: q.s, a: a, st: st, t: Math.round(tm[q.n] || 0), mk: !!(att.mk && att.mk[q.n]) };
  });
  var r = K.grade(qs, ans, tm);
  var A = { rows: rows, r: r, score: r.score, c: r.correct, w: r.wrong, sk: r.skip, secs: r.secs };
  A.att = A.c + A.w; A.acc = pct(A.c, A.att); A.negs = A.w * K.NEG;
  A.pass = A.score >= K.CUTOFF; A.gap = Math.abs(K.CUTOFF - A.score);
  A.used = att.used || 0;
  A.hasTime = rows.some(function (x) { return x.t > 0; });
  A.avgT = A.att ? rnd(A.used / A.att) : 0;
  A.lost = K.TOTAL - A.score;
  A.frac = A.score / K.TOTAL;
  var g = A.frac >= 0.9 ? ['S', 'Outstanding', '#fbbf24'] : A.frac >= 0.8 ? ['A+', 'Excellent', '#34d399'] : A.score >= K.CUTOFF ? ['A', 'Qualified', '#22d3ee'] : A.frac >= 0.65 ? ['B', 'Close', '#a78bfa'] : A.frac >= 0.5 ? ['C', 'Needs work', '#fb923c'] : ['D', 'Keep practising', '#fb7185'];
  A.grade = g;
  /* time buckets */
  var B = [{ l: '< 30s', lo: 0, hi: 30 }, { l: '30–60s', lo: 30, hi: 60 }, { l: '1–2 min', lo: 60, hi: 120 }, { l: '2 min +', lo: 120, hi: 1e9 }];
  B.forEach(function (b) { b.c = 0; b.w = 0; b.s = 0; });
  rows.forEach(function (x) { B.forEach(function (b) { if (x.t >= b.lo && x.t < b.hi) b[x.st]++; }); });
  A.buckets = B;
  A.fastWrong = rows.filter(function (x) { return x.st === 'w' && x.t > 0 && x.t < 25; });
  A.slowRows = rows.filter(function (x) { return x.t >= 90; });
  A.sinks = rows.slice().sort(function (a, b) { return b.t - a.t; }).slice(0, 5).filter(function (x) { return x.t > 0; });
  A.timeWrong = rows.filter(function (x) { return x.st === 'w'; }).reduce(function (a, x) { return a + x.t; }, 0);
  A.timeSkip = rows.filter(function (x) { return x.st === 's'; }).reduce(function (a, x) { return a + x.t; }, 0);
  /* section extras */
  A.secs.forEach(function (s, i) {
    s.i = i; s.acc = pct(s.correct, s.att); s.skip = s.total - s.att;
    s.target = rnd(s.total * K.CUTOFF / K.TOTAL, 1); s.lost = s.total - s.score;
    s.avg = s.att ? rnd(s.time / s.att) : 0; s.eff = Math.max(0, s.score) / s.total;
  });
  return A;
}

/* ---------------- svg helpers ---------------- */
function donut(parts, size, centerTop, centerBot) {
  var r = 52, circ = 2 * Math.PI * r, off = 0, tot = parts.reduce(function (a, p) { return a + p.v; }, 0) || 1;
  var h = '<svg viewBox="0 0 140 140" width="' + size + '" height="' + size + '"><circle cx="70" cy="70" r="' + r + '" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="16"/>';
  parts.forEach(function (p) {
    var len = p.v / tot * circ;
    if (len > 0) h += '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + p.c + '" stroke-width="16" stroke-dasharray="0 ' + circ.toFixed(2) + '" data-dash="' + Math.max(0, len - 2).toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 70 70)" style="transition:stroke-dasharray 1s cubic-bezier(.2,.8,.2,1)"/>';
    off += len;
  });
  h += '<text x="70" y="70" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">' + centerTop + '</text><text x="70" y="85" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="600">' + centerBot + '</text></svg>';
  return h;
}
function radar(series, labels, size) {
  var n = labels.length, cx = size / 2, cy = size / 2 + 2, R = size * 0.34, h = '<svg viewBox="0 0 ' + size + ' ' + size + '" class="rx-radar">';
  function pt(i, v) { var a = (-90 + 360 * i / n) * Math.PI / 180; return [cx + R * v * Math.cos(a), cy + R * v * Math.sin(a)]; }
  [0.25, 0.5, 0.75, 1].forEach(function (g) { h += '<polygon points="' + labels.map(function (_, i) { return pt(i, g).join(','); }).join(' ') + '" fill="none" stroke="rgba(255,255,255,' + (g === 1 ? .16 : .08) + ')"/>'; });
  labels.forEach(function (l, i) {
    var e = pt(i, 1), t = pt(i, 1.2);
    h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="rgba(255,255,255,.08)"/><text x="' + t[0] + '" y="' + (t[1] + 3) + '" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-weight="600">' + esc(l) + '</text>';
  });
  series.forEach(function (s) {
    var pts = s.v.map(function (v, i) { return pt(i, Math.max(0, Math.min(1, v))).join(','); }).join(' ');
    h += '<polygon points="' + pts + '" fill="' + (s.fill || 'none') + '" stroke="' + s.c + '" stroke-width="2" ' + (s.dash ? 'stroke-dasharray="4 4"' : '') + ' stroke-linejoin="round"/>';
    if (!s.dash) s.v.forEach(function (v, i) { var p = pt(i, Math.max(0, Math.min(1, v))); h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.2" fill="' + s.c + '"/>'; });
  });
  return h + '</svg>';
}
function lineChart(pts, curIdx) {
  var W = 600, H = 230, L = 34, Rr = 14, T = 16, Bm = 30;
  var ys = pts.map(function (p) { return p.y; }).concat([K.CUTOFF]);
  var lo = Math.max(0, Math.floor((Math.min.apply(null, ys) - 15) / 10) * 10), hi = K.TOTAL;
  function X(i) { return L + (pts.length === 1 ? (W - L - Rr) / 2 : i * (W - L - Rr) / (pts.length - 1)); }
  function Y(v) { return T + (hi - v) / (hi - lo) * (H - T - Bm); }
  var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rx-line"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs>';
  var step = (hi - lo) > 100 ? 30 : 20;
  for (var v = lo; v <= hi; v += step) h += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="rgba(255,255,255,.07)"/><text x="' + (L - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end" fill="#64748b" font-size="10">' + v + '</text>';
  h += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(K.CUTOFF) + '" y2="' + Y(K.CUTOFF) + '" stroke="#fbbf24" stroke-dasharray="5 5"/><text x="' + (W - Rr) + '" y="' + (Y(K.CUTOFF) - 5) + '" text-anchor="end" fill="#fbbf24" font-size="10.5" font-weight="700">Cutoff ' + K.CUTOFF + '</text>';
  var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ');
  if (pts.length > 1) h += '<path d="' + line + ' L' + X(pts.length - 1) + ' ' + (H - Bm) + ' L' + X(0) + ' ' + (H - Bm) + ' Z" fill="url(#lg)"/>';
  h += '<path d="' + line + '" fill="none" stroke="#22d3ee" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
  pts.forEach(function (p, i) {
    var ok = p.y >= K.CUTOFF;
    h += '<circle cx="' + X(i) + '" cy="' + Y(p.y) + '" r="' + (i === curIdx ? 7 : 4.5) + '" fill="' + (ok ? C.c : C.w) + '" stroke="' + (i === curIdx ? '#fff' : '#0b1020') + '" stroke-width="2"/>';
    if (pts.length <= 10 || i === curIdx) h += '<text x="' + X(i) + '" y="' + (Y(p.y) - 11) + '" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-weight="700">' + K.num(p.y) + '</text>';
    if (pts.length <= 12) h += '<text x="' + X(i) + '" y="' + (H - 10) + '" text-anchor="middle" fill="#64748b" font-size="9.5">' + esc(p.x) + '</text>';
  });
  return h + '</svg>';
}
function timeBars(A) {
  var W = 600, H = 170, base = 140, maxT = 180, n = A.rows.length, bw = W / n;
  var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rx-tb">';
  [0, 60, 120, 180].forEach(function (v) { var y = base - v / maxT * 120; h += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="rgba(255,255,255,.07)"/><text x="2" y="' + (y - 3) + '" fill="#64748b" font-size="11">' + (v === 180 ? '3m+' : v === 0 ? '' : (v / 60) + 'm') + '</text>'; });
  var prev = -1;
  A.rows.forEach(function (x, i) {
    var hh = Math.max(x.t > 0 ? 2 : 0, Math.min(x.t, maxT) / maxT * 120);
    h += '<rect class="tbar" x="' + (i * bw + .6).toFixed(2) + '" y="' + (base - hh).toFixed(1) + '" width="' + Math.max(1, bw - 1.2).toFixed(2) + '" height="' + hh.toFixed(1) + '" rx="1.2" fill="' + C[x.st] + '" opacity="' + (x.st === 's' ? .55 : .95) + '" style="transform-box:fill-box;transform-origin:50% 100%;animation-delay:' + (i * 6) + 'ms"><title>Q.' + x.n + ' · ' + K.mmss(x.t) + '</title></rect>';
    if (x.s !== prev) {
      prev = x.s; h += '<line x1="' + i * bw + '" x2="' + i * bw + '" y1="14" y2="' + (base + 6) + '" stroke="rgba(255,255,255,.22)" stroke-dasharray="2 3"/><text x="' + (i * bw + 3) + '" y="' + (base + 20) + '" fill="' + SECCOL[x.s] + '" font-size="11.5" font-weight="700">' + esc(K.SECS_SHORT[x.s]) + '</text>';
    }
  });
  if (A.avgT) { var y = base - Math.min(A.avgT, maxT) / maxT * 120; h += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#fbbf24" stroke-dasharray="5 4"/><text x="' + (W - 2) + '" y="' + (y - 4) + '" text-anchor="end" fill="#fbbf24" font-size="11" font-weight="700">avg ' + A.avgT + 's</text>'; }
  return h + '</svg>';
}

/* ---------------- insights ---------------- */
function buildInsights(A) {
  var L = [], CUT = K.CUTOFF;
  var needA = Math.ceil(A.gap / 1.25), needB = Math.ceil(A.gap);
  if (A.pass) {
    var margin = Math.floor((A.score - CUT) / 1.25);
    L.push({ k: 'good', i: '🏆', t: 'Cutoff cleared with room to spare', x: 'You beat ' + CUT + ' by ' + K.num(A.gap) + ' marks. You could drop about ' + margin + ' more answers (right → wrong) and still qualify.' });
  } else {
    L.push({ k: 'bad', i: '🎯', t: K.num(A.gap) + ' marks to the cutoff', x: 'Turning ' + (needA <= A.w ? needA + ' wrong answers into correct ones' : 'your wrong answers into correct ones') + ' (+1.25 each)' + (A.sk ? ', or converting ' + Math.min(needB, A.sk) + ' skipped questions to correct (+1 each),' : '') + ' would take you over the line.' });
  }
  if (A.att) {
    if (A.acc >= 90) L.push({ k: 'good', i: '🎯', t: 'Razor-sharp accuracy', x: A.acc.toFixed(1) + '% of attempted questions were right. Now push the attempt count up.' });
    else if (A.acc >= 75) L.push({ k: 'info', i: '📈', t: 'Solid accuracy: ' + A.acc.toFixed(1) + '%', x: 'Break-even accuracy under ¼ negative marking is just 20%, so you can afford to attempt more informed guesses.' });
    else L.push({ k: 'warn', i: '⚠️', t: 'Accuracy is ' + A.acc.toFixed(1) + '%', x: 'Each wrong answer costs 0.25 and also loses the 1 mark you could have earned. Attempt only when you can eliminate at least one option.' });
  }
  if (A.w) L.push({ k: 'warn', i: '📉', t: K.num(A.negs) + ' marks lost to negatives', x: A.w + ' wrong answers. Skipping them would have lifted your score to ' + K.num(A.score + A.negs) + '.' });
  if (A.sk >= 5 && A.acc >= 50) {
    var ev = A.sk * (A.acc / 100 - K.NEG * (1 - A.acc / 100));
    L.push({ k: 'info', i: '💡', t: A.sk + ' questions left blank', x: 'At your accuracy, attempting them would add about +' + K.num(rnd(ev, 1)) + ' marks on average. A two-option guess is worth +0.375 per question.' });
  }
  if (A.hasTime) {
    var left = K.DUR - A.used;
    if (left > 600) L.push({ k: 'info', i: '⏳', t: 'Finished ' + Math.round(left / 60) + ' minutes early', x: 'Use spare time to revisit marked and skipped questions before you submit.' });
    else L.push({ k: 'info', i: '⏱', t: 'You used the full time', x: 'Practise sectional timing: about 36 seconds per Reasoning question and 55 per Quant question.' });
    if (A.fastWrong.length >= 3) L.push({ k: 'warn', i: '⚡', t: A.fastWrong.length + ' answers were wrong in under 25 seconds', x: 'These look rushed. Take 5 more seconds to re-read the stem and options on easy-looking questions.' });
    if (A.slowRows.length) { var st = A.slowRows.reduce(function (a, x) { return a + x.t; }, 0); L.push({ k: 'warn', i: '🐌', t: A.slowRows.length + ' questions took 90s or more', x: 'Together they used ' + K.mmss(st) + ' (' + Math.round(st / Math.max(1, A.used) * 100) + '% of your time). Mark and move on, then return if time allows.' }); }
  }
  var byAcc = A.secs.filter(function (s) { return s.att >= 3; }).slice().sort(function (a, b) { return b.acc - a.acc; });
  if (byAcc.length > 1) {
    L.push({ k: 'good', i: '💪', t: 'Best section: ' + K.SECS[byAcc[0].i], x: K.num(byAcc[0].score) + ' / ' + byAcc[0].total + ' marks at ' + Math.round(byAcc[0].acc) + '% accuracy.' });
    var wk = A.secs.slice().sort(function (a, b) { return b.lost - a.lost; })[0];
    L.push({ k: 'bad', i: '🚧', t: 'Biggest leak: ' + K.SECS[wk.i], x: K.num(wk.lost) + ' marks lost here (' + wk.wrong + ' wrong, ' + wk.skip + ' unattempted).' });
  }
  var below = A.secs.filter(function (s) { return s.score < s.target; }).length;
  if (below) L.push({ k: 'info', i: '🧭', t: below + ' of 5 sections below the cutoff pace', x: 'Cutoff pace means ' + Math.round(CUT / K.TOTAL * 100) + '% of marks in every section. Check the Sections tab for each target.' });
  return L;
}

/* ---------------- render ---------------- */
function render(ctx) {
  K = ctx.core;
  var app = ctx.app, id = ctx.id, p = ctx.p, att = ctx.att, qs = ctx.qs;
  var A = analyze(qs, att);
  var mine = ctx.all.filter(function (a) { return a.id === id; }).sort(function (a, b) { return a.ts - b.ts; });
  var myIdx = 0; mine.forEach(function (a, i) { if (a.ts === att.ts) myIdx = i; });
  var prevAtt = myIdx > 0 ? mine[myIdx - 1] : null;
  var prevA = prevAtt ? analyze(qs, prevAtt) : null;
  var d = K.fmtDate(p.date);
  var CUT = K.CUTOFF, TOT = K.TOTAL;
  document.body.classList.add('rx-body');
  var metaTC = document.querySelector('meta[name=theme-color]'); if (metaTC) metaTC.setAttribute('content', '#070b1a');
  K.onLeave(function () { document.body.classList.remove('rx-body'); var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', document.documentElement.getAttribute('data-theme') === 'dark' ? '#0c0f1d' : '#4f46e5'); });

  var RING = 2 * Math.PI * 88, pctScore = Math.max(0, Math.min(1, A.frac));
  var needA = Math.ceil(A.gap / 1.25);
  var verdictSub = A.pass
    ? 'You scored <b>' + K.num(A.score) + '</b>, which is <b>' + K.num(A.gap) + ' marks above</b> the ' + CUT + ' cutoff. You are <b>eligible for Mains</b>.'
    : 'You scored <b>' + K.num(A.score) + '</b>, which is <b>' + K.num(A.gap) + ' marks short</b> of the ' + CUT + ' cutoff.' + (needA <= A.w ? ' Fixing just <b>' + needA + '</b> wrong answers would have cleared it.' : '');

  var h = '<div class="rx" id="rx"><div class="rx-aurora"></div>';
  h += '<header class="rx-top"><div class="rx-wrap rx-toprow"><button class="rx-ic" data-go="#/" aria-label="Back">' + K.ICO.back + '</button><div class="rx-ttl"><b>' + esc(K.title(p)) + ' · Analysis</b><span>' + d.long + ' · ' + K.fmtTime(p.start) + ' shift</span></div><div style="flex:1"></div><button class="rx-ic" data-rshare="card" aria-label="Share card" title="Download share card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 21h14"/></svg></button><button class="rx-ic" data-rshare="print" aria-label="Print report" title="Print / Save PDF"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/></svg></button></div></header>';
  h += '<main class="rx-wrap">';

  /* HERO */
  h += '<section class="rx-hero ' + (A.pass ? 'pass' : 'fail') + '"><div class="rx-hero-l"><span class="rx-badge ' + (A.pass ? 'g' : 'o') + '">' + (A.pass ? '✔ QUALIFIED' : '✖ NOT QUALIFIED') + '</span>' +
    '<h1>' + (A.pass ? 'Congratulations! You cleared the cutoff' : 'Better luck next time') + '</h1><p>' + verdictSub + '</p>' +
    '<div class="rx-chips"><span class="rx-chip"><i style="background:' + C.c + '"></i>' + A.c + ' correct</span><span class="rx-chip"><i style="background:' + C.w + '"></i>' + A.w + ' wrong</span><span class="rx-chip"><i style="background:' + C.s + '"></i>' + A.sk + ' skipped</span><span class="rx-chip"><i style="background:' + C.cy + '"></i>' + A.acc.toFixed(1) + '% accuracy</span></div>' +
    (prevA ? '<div class="rx-delta ' + (A.score >= prevA.score ? 'up' : 'dn') + '">' + (A.score >= prevA.score ? '▲' : '▼') + ' ' + K.num(Math.abs(rnd(A.score - prevA.score, 2))) + ' vs your previous attempt (' + K.num(prevA.score) + ')</div>' : '<div class="rx-delta nu">First attempt on this paper. Retake later to track progress.</div>') +
    '</div><div class="rx-hero-r"><div class="rx-gauge"><svg viewBox="0 0 220 220"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + (A.pass ? '#34d399' : '#fb923c') + '"/><stop offset="1" stop-color="' + (A.pass ? '#22d3ee' : '#f43f5e') + '"/></linearGradient></defs><circle cx="110" cy="110" r="88" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="16"/><circle cx="110" cy="110" r="88" fill="none" stroke="url(#gg)" stroke-width="16" stroke-linecap="round" transform="rotate(-90 110 110)" stroke-dasharray="0 ' + RING.toFixed(1) + '" data-dash="' + (RING * pctScore).toFixed(1) + ' ' + RING.toFixed(1) + '" style="transition:stroke-dasharray 1.4s cubic-bezier(.2,.8,.2,1)"/>' +
    '<g transform="rotate(' + (CUT / TOT * 360).toFixed(1) + ' 110 110)"><line x1="110" y1="6" x2="110" y2="30" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/></g></svg>' +
    '<div class="rx-gc"><span>YOUR SCORE</span><b data-count="' + A.score + '" data-dec="' + (Math.round(A.score) === A.score ? 0 : 2) + '">0</b><em>out of ' + TOT + '</em></div></div>' +
    '<div class="rx-grade" style="--gc:' + A.grade[2] + '"><b>' + A.grade[0] + '</b><span>' + A.grade[1] + '</span></div></div>' +
    '<div class="rx-cutbar"><div class="rx-cutrow"><span>0</span><span style="color:#fbbf24">▼ Cutoff ' + CUT + '</span><span>' + TOT + '</span></div><div class="rx-cuttrack"><i data-w="' + (pctScore * 100).toFixed(1) + '"></i><u style="left:' + (CUT / TOT * 100).toFixed(2) + '%"></u></div></div></section>';

  /* TABS */
  var tabs = [['overview', 'Overview', '📊'], ['sections', 'Sections', '🧩'], ['time', 'Time', '⏱'], ['whatif', 'What-if', '🧪'], ['review', 'Review', '📝'], ['history', 'History', '📈']];
  h += '<nav class="rx-tabs" id="rxtabs">' + tabs.map(function (t, i) { return '<button class="rx-tab' + (i ? '' : ' on') + '" data-rtab="' + t[0] + '"><span>' + t[2] + '</span>' + t[1] + '</button>'; }).join('') + '</nav>';

  /* ===== OVERVIEW ===== */
  h += '<section class="rx-panel on" data-p="overview">';
  var kp = [
    ['✅', 'Correct', A.c, 0, '+' + A.c + ' marks', 'c'], ['❌', 'Wrong', A.w, 0, '−' + K.num(A.negs) + ' marks', 'w'], ['⏭', 'Unattempted', A.sk, 0, 'no penalty', 's'],
    ['🎯', 'Accuracy', A.acc, 1, A.att + ' attempted', 'cy'], ['📈', 'Attempt rate', pct(A.att, TOT), 0, A.att + ' of ' + TOT, 'v'], ['⏱', 'Time used', null, 0, 'of 120:00', 'a', K.mmss(A.used)],
    ['⚡', 'Avg per question', A.avgT, 0, 'seconds attempted', 'a'], ['📉', 'Marks lost', A.lost, 1, 'vs full ' + TOT, 'w']
  ];
  h += '<div class="rx-kpis">' + kp.map(function (k, i) {
    return '<div class="rx-kpi k-' + k[5] + '" style="animation-delay:' + i * 50 + 'ms"><span>' + k[0] + ' ' + k[1] + '</span><b' + (k[2] !== null ? ' data-count="' + rnd(k[2], 2) + '" data-dec="' + (rnd(k[2], 1) % 1 ? k[3] : 0) + '"' : '') + '>' + (k[2] === null ? k[6] : '0') + (k[1] === 'Accuracy' || k[1] === 'Attempt rate' ? '<small>%</small>' : '') + '</b><em>' + k[4] + '</em></div>';
  }).join('') + '</div>';

  h += '<div class="rx-grid2"><div class="rx-card"><h3>Answer split</h3><div class="rx-donutwrap">' + donut([{ v: A.c, c: C.c }, { v: A.w, c: C.w }, { v: A.sk, c: C.s }], 168, A.att + '/' + TOT, 'attempted') +
    '<ul class="rx-leg"><li><i style="background:' + C.c + '"></i>Correct<b>' + A.c + '</b></li><li><i style="background:' + C.w + '"></i>Wrong<b>' + A.w + '</b></li><li><i style="background:' + C.s + '"></i>Unattempted<b>' + A.sk + '</b></li></ul></div></div>';
  /* waterfall */
  var maxv = TOT, wy = function (v) { return 120 - v / maxv * 110; };
  h += '<div class="rx-card"><h3>Marks breakdown</h3><svg viewBox="0 0 320 150" class="rx-wf">' +
    '<line x1="10" x2="310" y1="' + wy(CUT) + '" y2="' + wy(CUT) + '" stroke="#fbbf24" stroke-dasharray="5 4"/>' +
    '<rect x="26" y="' + wy(A.c) + '" width="62" height="' + (120 - wy(A.c)) + '" rx="8" fill="' + C.c + '" class="tbar" style="transform-box:fill-box;transform-origin:50% 100%"/>' +
    '<rect x="129" y="' + wy(A.c) + '" width="62" height="' + Math.max(2, wy(A.c - A.negs) - wy(A.c)) + '" rx="8" fill="' + C.w + '" class="tbar" style="transform-box:fill-box;transform-origin:50% 0%"/>' +
    '<rect x="232" y="' + wy(Math.max(0, A.score)) + '" width="62" height="' + (120 - wy(Math.max(0, A.score))) + '" rx="8" fill="' + (A.pass ? C.cy : C.amb) + '" class="tbar" style="transform-box:fill-box;transform-origin:50% 100%"/>' +
    '<g font-size="11" font-weight="800" fill="#fff" text-anchor="middle"><text x="57" y="' + (wy(A.c) - 5) + '">+' + A.c + '</text><text x="160" y="' + (wy(A.c) - 5) + '" fill="' + C.w + '">−' + K.num(A.negs) + '</text><text x="263" y="' + (wy(Math.max(0, A.score)) - 5) + '">' + K.num(A.score) + '</text></g>' +
    '<g font-size="10" fill="#94a3b8" text-anchor="middle"><text x="57" y="138">Gross marks</text><text x="160" y="138">Negative</text><text x="263" y="138">Net score</text></g></svg><div class="rx-legrow"><span><i style="background:#fbbf24"></i>Dashed line = cutoff ' + CUT + '</span></div></div></div>';

  /* radar */
  var accV = A.secs.map(function (s) { return s.acc / 100; }), effV = A.secs.map(function (s) { return s.eff; });
  h += '<div class="rx-grid2"><div class="rx-card"><h3>Skill radar</h3><div class="rx-radarwrap">' + radar([
    { v: A.secs.map(function () { return CUT / TOT; }), c: '#fbbf24', dash: true },
    { v: accV, c: C.vio, fill: 'rgba(167,139,250,.12)' },
    { v: effV, c: C.cy, fill: 'rgba(34,211,238,.22)' }
  ], K.SECS_SHORT, 300) + '</div><div class="rx-legrow"><span><i style="background:' + C.cy + '"></i>Marks scored %</span><span><i style="background:' + C.vio + '"></i>Accuracy %</span><span><i style="background:#fbbf24"></i>Cutoff pace ' + Math.round(CUT / TOT * 100) + '%</span></div></div>';
  /* section mini bars */
  h += '<div class="rx-card"><h3>Section snapshot</h3>' + A.secs.map(function (s, i) {
    return '<div class="rx-mini"><div class="rx-minih"><b style="color:' + SECCOL[i] + '">' + K.SECS_SHORT[i] + '</b><span>' + K.num(s.score) + ' / ' + s.total + '</span></div><div class="rx-track"><i style="background:' + SECCOL[i] + '" data-w="' + (Math.max(0, s.score) / s.total * 100).toFixed(1) + '"></i><u style="left:' + (CUT / TOT * 100).toFixed(1) + '%"></u></div></div>';
  }).join('') + '<p class="rx-note">The white tick marks the cutoff pace (' + Math.round(CUT / TOT * 100) + '% of each section).</p></div></div>';

  /* heatmap */
  h += '<div class="rx-card"><h3>Question heatmap <small>tap any tile to review</small></h3>';
  var cs = -1;
  A.rows.forEach(function (x) {
    if (x.s !== cs) { if (cs !== -1) h += '</div>'; cs = x.s; h += '<div class="rx-hmh" style="color:' + SECCOL[cs] + '">' + K.SECS[cs] + '</div><div class="rx-hm">'; }
    h += '<button class="hm ' + x.st + (x.mk ? ' mk' : '') + '" data-rjump="' + x.n + '" title="Q.' + x.n + (x.t ? ' · ' + K.mmss(x.t) : '') + '">' + x.n + '</button>';
  });
  h += '</div><div class="rx-legrow" style="margin-top:12px"><span><i style="background:' + C.c + '"></i>Correct</span><span><i style="background:' + C.w + '"></i>Wrong</span><span><i style="background:#334155"></i>Skipped</span><span><i class="dot"></i>Marked</span></div></div>';

  /* insights */
  var ins = buildInsights(A);
  h += '<h2 class="rx-h2">Smart insights</h2><div class="rx-ins">' + ins.map(function (x, i) { return '<div class="rx-in ' + x.k + '" style="animation-delay:' + i * 60 + 'ms"><div class="e">' + x.i + '</div><div><b>' + x.t + '</b><p>' + x.x + '</p></div></div>'; }).join('') + '</div>';
  /* action plan */
  var plan = A.secs.slice().sort(function (a, b) { return b.lost - a.lost; }).slice(0, 3);
  h += '<h2 class="rx-h2">Your action plan</h2><div class="rx-plan">' + plan.map(function (s, i) {
    return '<div class="rx-step"><div class="no" style="background:' + SECCOL[s.i] + '">' + (i + 1) + '</div><div><b>' + K.SECS[s.i] + ' <span>recover up to ' + K.num(s.lost) + ' marks</span></b><p>' + SEC_TIPS[s.i] + '</p><div class="rx-pills"><span>' + s.wrong + ' wrong</span><span>' + s.skip + ' skipped</span>' + (A.hasTime ? '<span>' + s.avg + 's avg</span>' : '') + '</div></div></div>';
  }).join('') + '</div></section>';

  /* ===== SECTIONS ===== */
  h += '<section class="rx-panel" data-p="sections">';
  A.secs.forEach(function (s, i) {
    var ps = prevA ? prevA.secs[i] : null, diff = ps ? rnd(s.score - ps.score, 2) : null;
    var ring = 2 * Math.PI * 30, f = Math.max(0, s.score) / s.total;
    h += '<div class="rx-card rx-sec"><div class="rx-sech"><div class="rx-mring"><svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="30" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="7"/><circle cx="36" cy="36" r="30" fill="none" stroke="' + SECCOL[i] + '" stroke-width="7" stroke-linecap="round" transform="rotate(-90 36 36)" stroke-dasharray="0 ' + ring.toFixed(1) + '" data-dash="' + (ring * f).toFixed(1) + ' ' + ring.toFixed(1) + '" style="transition:stroke-dasharray 1.1s cubic-bezier(.2,.8,.2,1)"/></svg><b>' + Math.round(f * 100) + '%</b></div>' +
      '<div class="rx-secm"><h3>' + K.SECS[i] + '</h3><span>' + s.total + ' questions</span></div><div class="rx-secs"><b>' + K.num(s.score) + '</b><span>/ ' + s.total + '</span>' + (diff !== null ? '<em class="' + (diff >= 0 ? 'up' : 'dn') + '">' + (diff >= 0 ? '▲' : '▼') + K.num(Math.abs(diff)) + '</em>' : '') + '</div></div>' +
      '<div class="rx-stack"><i class="c" data-w="' + pct(s.correct, s.total).toFixed(1) + '"></i><i class="w" data-w="' + pct(s.wrong, s.total).toFixed(1) + '"></i><i class="s" data-w="' + pct(s.skip, s.total).toFixed(1) + '"></i></div>' +
      '<div class="rx-statrow"><div><b style="color:' + C.c + '">' + s.correct + '</b><span>Correct</span></div><div><b style="color:' + C.w + '">' + s.wrong + '</b><span>Wrong</span></div><div><b style="color:#94a3b8">' + s.skip + '</b><span>Skipped</span></div><div><b>' + Math.round(s.acc) + '%</b><span>Accuracy</span></div>' + (A.hasTime ? '<div><b>' + K.mmss(s.time) + '</b><span>Time</span></div>' : '') + '</div>' +
      '<div class="rx-target"><div class="tl"><span>Target for cutoff pace: <b>' + s.target + '</b></span><span class="' + (s.score >= s.target ? 'ok' : 'no') + '">' + (s.score >= s.target ? '+' + K.num(rnd(s.score - s.target, 1)) + ' ahead' : K.num(rnd(s.target - s.score, 1)) + ' behind') + '</span></div><div class="rx-track"><i style="background:' + SECCOL[i] + '" data-w="' + (Math.max(0, s.score) / s.total * 100).toFixed(1) + '"></i><u style="left:' + (CUT / TOT * 100).toFixed(1) + '%"></u></div></div>' +
      '<div class="rx-lostrow"><span>Marks lost: <b>' + K.num(s.lost) + '</b></span><span>Negative: <b style="color:' + C.w + '">−' + K.num(s.wrong * K.NEG) + '</b></span><span>Missed: <b>' + s.skip + '</b></span></div></div>';
  });
  h += '<div class="rx-card"><h3>Score table</h3><div class="rx-scroll"><table class="rx-tbl"><tr><th>Section</th><th>Qs</th><th>Att</th><th>✓</th><th>✗</th><th>Marks</th><th>Acc</th>' + (A.hasTime ? '<th>Time</th>' : '') + '</tr>' + A.secs.map(function (s, i) { return '<tr><td><i style="background:' + SECCOL[i] + '"></i>' + K.SECS_SHORT[i] + '</td><td>' + s.total + '</td><td>' + s.att + '</td><td>' + s.correct + '</td><td>' + s.wrong + '</td><td>' + K.num(s.score) + '</td><td>' + Math.round(s.acc) + '%</td>' + (A.hasTime ? '<td>' + K.mmss(s.time) + '</td>' : '') + '</tr>'; }).join('') +
    '<tr class="tot"><td>Total</td><td>' + TOT + '</td><td>' + A.att + '</td><td>' + A.c + '</td><td>' + A.w + '</td><td>' + K.num(A.score) + '</td><td>' + Math.round(A.acc) + '%</td>' + (A.hasTime ? '<td>' + K.mmss(A.used) + '</td>' : '') + '</tr></table></div></div></section>';

  /* ===== TIME ===== */
  h += '<section class="rx-panel" data-p="time">';
  if (!A.hasTime) h += '<div class="rx-card"><p class="rx-note">Per-question timing was not recorded for this attempt.</p></div>';
  else {
    var wasted = A.timeWrong + A.timeSkip;
    h += '<div class="rx-kpis four"><div class="rx-kpi k-a"><span>⏱ Total time</span><b>' + K.mmss(A.used) + '</b><em>of 120:00</em></div><div class="rx-kpi k-cy"><span>⚡ Avg / attempted</span><b>' + A.avgT + 's</b><em>per question</em></div><div class="rx-kpi k-w"><span>🕳 Time on wrong</span><b>' + K.mmss(A.timeWrong) + '</b><em>' + Math.round(pct(A.timeWrong, A.used)) + '% of total</em></div><div class="rx-kpi k-s"><span>⏭ Time on skipped</span><b>' + K.mmss(A.timeSkip) + '</b><em>looked at, then left</em></div></div>';
    h += '<div class="rx-card"><h3>Time per question <small>bar height = seconds spent</small></h3>' + timeBars(A) + '<div class="rx-legrow"><span><i style="background:' + C.c + '"></i>Correct</span><span><i style="background:' + C.w + '"></i>Wrong</span><span><i style="background:' + C.s + '"></i>Skipped</span></div></div>';
    var tot = A.secs.reduce(function (a, s) { return a + s.time; }, 0) || 1;
    h += '<div class="rx-grid2"><div class="rx-card"><h3>Where your time went</h3><div class="rx-timestack">' + A.secs.map(function (s, i) { return '<i style="background:' + SECCOL[i] + '" data-w="' + (s.time / tot * 100).toFixed(1) + '" title="' + K.SECS[i] + '"></i>'; }).join('') + '</div>' +
      A.secs.map(function (s, i) { return '<div class="rx-trow"><span><i style="background:' + SECCOL[i] + '"></i>' + K.SECS_SHORT[i] + '</span><b>' + K.mmss(s.time) + '</b><em>' + Math.round(s.time / tot * 100) + '% · ' + s.avg + 's/q</em></div>'; }).join('') + '</div>';
    var mxb = Math.max.apply(null, A.buckets.map(function (b) { return b.c + b.w + b.s; })) || 1;
    h += '<div class="rx-card"><h3>Does more time help?</h3><div class="rx-hist">' + A.buckets.map(function (b) {
      var tt = b.c + b.w + b.s, a = pct(b.c, b.c + b.w);
      return '<div class="hc"><div class="hbar" style="height:' + (tt / mxb * 100).toFixed(0) + '%"><i class="c" style="flex:' + b.c + '"></i><i class="w" style="flex:' + b.w + '"></i><i class="s" style="flex:' + b.s + '"></i></div><b>' + tt + '</b><span>' + b.l + '</span><em>' + ((b.c + b.w) ? Math.round(a) + '% acc' : '–') + '</em></div>';
    }).join('') + '</div></div></div>';
    h += '<div class="rx-card"><h3>Top time sinks</h3>' + (A.sinks.length ? A.sinks.map(function (x) { return '<button class="rx-sink" data-rjump="' + x.n + '"><b>Q.' + x.n + '</b><span style="color:' + SECCOL[x.s] + '">' + K.SECS_SHORT[x.s] + '</span><em>' + K.mmss(x.t) + '</em><u class="tg ' + x.st + '">' + { c: 'Correct', w: 'Wrong', s: 'Skipped' }[x.st] + '</u></button>'; }).join('') : '<p class="rx-note">No data.</p>') + '</div>';
    h += '<div class="rx-card"><h3>Pace check</h3><div class="rx-pace">' +
      '<div><b>' + A.fastWrong.length + '</b><span>wrong in under 25s<br><em>possible rushing</em></span></div><div><b>' + A.slowRows.length + '</b><span>took 90s or more<br><em>time sinks</em></span></div><div><b>' + Math.max(0, Math.round((K.DUR - A.used) / 60)) + 'm</b><span>time left at submit<br><em>' + ((K.DUR - A.used) > 600 ? 'use it to double-check' : 'well paced') + '</em></span></div></div></div>';
  }
  h += '</section>';

  /* ===== WHAT-IF ===== */
  h += '<section class="rx-panel" data-p="whatif"><div class="rx-card rx-wi"><h3>Score simulator</h3><p class="rx-note" style="margin:-4px 0 14px">Drag the sliders to see how small changes would have shifted your result. Wrong → correct is worth +1.25, wrong → skipped +0.25, skipped → correct +1.</p>' +
    '<div class="rx-sim"><div class="rx-simout"><span>Projected score</span><b id="siScore">' + K.num(A.score) + '</b><em id="siVerdict"></em><div class="rx-cuttrack"><i id="siBar"></i><u style="left:' + (CUT / TOT * 100).toFixed(2) + '%"></u></div></div>' +
    '<label class="rx-sl"><div><span>Wrong → Correct</span><b id="siXv">0</b></div><input type="range" id="siX" min="0" max="' + A.w + '" value="0" ' + (A.w ? '' : 'disabled') + '></label>' +
    '<label class="rx-sl"><div><span>Wrong → Skipped</span><b id="siYv">0</b></div><input type="range" id="siY" min="0" max="' + A.w + '" value="0" ' + (A.w ? '' : 'disabled') + '></label>' +
    '<label class="rx-sl"><div><span>Skipped → Correct</span><b id="siZv">0</b></div><input type="range" id="siZ" min="0" max="' + A.sk + '" value="0" ' + (A.sk ? '' : 'disabled') + '></label>' +
    '<div class="rx-presets"><button data-rpre="skipw">Skip all wrong</button><button data-rpre="half">Fix half the wrong</button><button data-rpre="guess">Attempt skipped @ my accuracy</button><button data-rpre="reset" class="gh">Reset</button></div></div></div>';
  var mg = A.pass ? Math.floor((A.score - CUT) / 1.25) : 0;
  h += '<div class="rx-grid2"><div class="rx-card"><h3>' + (A.pass ? 'Your safety margin' : 'Shortest path to ' + CUT) + '</h3>';
  if (A.pass) h += '<div class="rx-bignum"><b>' + mg + '</b><span>answers could have flipped from right to wrong<br>and you would still qualify</span></div>';
  else h += '<div class="rx-paths"><div><b>' + (needA <= A.w ? needA : '–') + '</b><span>wrong → correct<br><em>+1.25 each</em></span></div><div><b>' + (Math.ceil(A.gap) <= A.sk ? Math.ceil(A.gap) : '–') + '</b><span>skipped → correct<br><em>+1 each</em></span></div><div><b>' + K.num(rnd(A.gap, 2)) + '</b><span>marks needed in total</span></div></div>';
  h += '</div><div class="rx-card"><h3>Guessing maths</h3><ul class="rx-math"><li><span>Correct</span><b>+1</b></li><li><span>Wrong</span><b>−0.25</b></li><li><span>Break-even accuracy</span><b>20%</b></li><li><span>2-option guess (50%)</span><b>+0.375</b></li><li><span>3-option guess (33%)</span><b>+0.083</b></li><li><span>Pure 4-way guess (25%)</span><b>+0.0625</b></li></ul></div></div></section>';

  /* ===== REVIEW ===== */
  h += '<section class="rx-panel" data-p="review"><div id="rvbar"></div><div id="rvlist"></div></section>';

  /* ===== HISTORY ===== */
  h += '<section class="rx-panel" data-p="history"><div id="hs"></div></section>';

  h += '<div class="rx-actions"><button class="rx-btn pri" data-go="#/mock/' + id + '">↻ Retake mock</button><button class="rx-btn" data-go="#/practice/' + id + '">Practice this paper</button><button class="rx-btn gh" data-go="#/">All papers</button></div><div class="rx-foot">Grade is a relative guide based on your score versus the ' + CUT + ' cutoff, not an official rank.</div></main></div>';
  app.innerHTML = h;

  /* ---------- behaviours ---------- */
  var root = $('#rx');
  function animate(scope) {
    $$('[data-dash]', scope).forEach(function (el) { el.setAttribute('stroke-dasharray', '0 9999'); void el.getBoundingClientRect(); setTimeout(function () { el.setAttribute('stroke-dasharray', el.getAttribute('data-dash')); }, 40); });
    $$('[data-w]', scope).forEach(function (el) { el.style.width = '0%'; setTimeout(function () { el.style.width = el.getAttribute('data-w') + '%'; }, 60); });
    $$('[data-count]', scope).forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-count')), dec = +el.getAttribute('data-dec') || 0, t0 = performance.now(), small = el.querySelector('small');
      var suffix = small ? small.outerHTML : '';
      (function step(t) { var k = Math.min(1, (t - t0) / 1000), e = 1 - Math.pow(1 - k, 3); el.innerHTML = (to * e).toFixed(dec) + suffix; if (k < 1) requestAnimationFrame(step); })(t0);
    });
  }
  /* what-if */
  var SI = { x: 0, y: 0, z: 0 };
  function simUpdate(src) {
    var X = $('#siX'), Y = $('#siY'), Z = $('#siZ'); if (!X) return;
    SI.x = +X.value; SI.y = +Y.value; SI.z = +Z.value;
    if (SI.x + SI.y > A.w) { if (src === 'x') SI.y = A.w - SI.x; else SI.x = A.w - SI.y; X.value = SI.x; Y.value = SI.y; }
    var sc = rnd(A.score + 1.25 * SI.x + 0.25 * SI.y + SI.z, 2);
    $('#siScore').textContent = K.num(sc); $('#siXv').textContent = SI.x; $('#siYv').textContent = SI.y; $('#siZv').textContent = SI.z;
    var ok = sc >= CUT, v = $('#siVerdict'); v.className = ok ? 'ok' : 'no';
    v.textContent = ok ? '✔ Qualifies (+' + K.num(rnd(sc - CUT, 2)) + ' above cutoff)' : '✖ ' + K.num(rnd(CUT - sc, 2)) + ' marks short of cutoff';
    $('#siBar').style.width = Math.max(0, Math.min(100, sc / TOT * 100)) + '%'; $('#siBar').className = ok ? 'ok' : '';
  }
  function setSim(x, y, z) { $('#siX').value = x; $('#siY').value = y; $('#siZ').value = z; simUpdate('x'); }
  /* review */
  var RV = { st: 'all', sec: 'all', sort: 'no', shown: 20, focus: null };
  function rvFiltered() {
    var a = A.rows.filter(function (x) {
      if (RV.sec !== 'all' && x.s !== +RV.sec) return false;
      if (RV.st === 'mk') return x.mk;
      return RV.st === 'all' || x.st === RV.st;
    });
    if (RV.sort === 'time') a = a.slice().sort(function (p1, p2) { return p2.t - p1.t; });
    return a;
  }
  function rvDraw() {
    var cnt = { all: A.rows.length, c: A.c, w: A.w, s: A.sk, mk: A.rows.filter(function (x) { return x.mk; }).length };
    var b = '<div class="rx-chiprow">' + [['all', 'All'], ['w', 'Wrong'], ['s', 'Skipped'], ['c', 'Correct'], ['mk', 'Marked']].map(function (f) { return '<button class="rx-fc ' + f[0] + (RV.st === f[0] ? ' on' : '') + '" data-rst="' + f[0] + '">' + f[1] + ' <small>' + cnt[f[0]] + '</small></button>'; }).join('') + '</div>' +
      '<div class="rx-chiprow"><button class="rx-fc' + (RV.sec === 'all' ? ' on' : '') + '" data-rsec="all">All sections</button>' + K.SECS_SHORT.map(function (s, i) { return '<button class="rx-fc' + (RV.sec == i ? ' on' : '') + '" data-rsec="' + i + '" style="--sc:' + SECCOL[i] + '"><i style="background:' + SECCOL[i] + '"></i>' + s + '</button>'; }).join('') + '</div>' +
      (A.hasTime ? '<div class="rx-chiprow"><span class="rx-sortl">Sort:</span><button class="rx-fc' + (RV.sort === 'no' ? ' on' : '') + '" data-rsort="no">Question no.</button><button class="rx-fc' + (RV.sort === 'time' ? ' on' : '') + '" data-rsort="time">Slowest first</button></div>' : '');
    $('#rvbar').innerHTML = b;
    var arr = rvFiltered(), out = '';
    if (RV.focus) { var ix = arr.findIndex(function (x) { return x.n === RV.focus; }); if (ix >= RV.shown) RV.shown = ix + 5; }
    var secAvg = A.secs.map(function (s) { return s.avg || 0; });
    arr.slice(0, RV.shown).forEach(function (x) {
      var q = x.q, tg = { c: '<span class="tg c">Correct +1</span>', w: '<span class="tg w">Wrong −' + K.NEG + '</span>', s: '<span class="tg s">Skipped</span>' }[x.st];
      var spd = '';
      if (x.t > 0 && secAvg[x.s]) spd = x.t < secAvg[x.s] * 0.5 ? '<span class="tg f">Fast</span>' : (x.t > secAvg[x.s] * 2 ? '<span class="tg sl">Slow</span>' : '');
      out += '<article class="rx-q ' + x.st + '" id="rq-' + x.n + '"><div class="rx-qh"><span class="qn">Q.' + x.n + '</span><span class="qs" style="color:' + SECCOL[x.s] + '">' + K.SECS_SHORT[x.s] + '</span>' + tg + spd + (x.mk ? '<span class="tg m">⚑ Marked</span>' : '') + (A.hasTime ? '<span class="qt">⏱ ' + K.mmss(x.t) + '</span>' : '') + '</div><div class="rx-qs">' + q.q + '</div><div class="rx-qo">';
      for (var i = 0; i < 4; i++) {
        var cl = 'o'; if (K.accepted(q, i)) cl += ' good'; else if (x.a === i) cl += ' bad';
        out += '<div class="' + cl + '"><span class="n">' + (i + 1) + '</span><span class="t">' + q.o[i] + '</span><span class="m">' + (K.accepted(q, i) ? (x.a === i ? 'Your answer ✔' : 'Correct answer') : (x.a === i ? 'Your answer ✖' : '')) + '</span></div>';
      }
      out += '</div>' + (q.a.length > 1 ? '<div class="rx-acc">Official key accepts options ' + K.ansLabel(q) + ' for this question.</div>' : '') + '</article>';
    });
    if (!arr.length) out = '<div class="rx-empty">Nothing matches this filter 🎯</div>';
    if (arr.length > RV.shown) out += '<button class="rx-btn block" data-rmore="1">Show more (' + (arr.length - RV.shown) + ' left)</button>';
    $('#rvlist').innerHTML = out;
    if (RV.focus) { var el = $('#rq-' + RV.focus); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); } RV.focus = null; }
  }
  /* history */
  var HS = { all: false };
  function hsDraw() {
    var src = HS.all ? ctx.all.slice() : mine.slice();
    src.sort(function (a, b) { return a.ts - b.ts; });
    var last = src.slice(-12);
    var pts = last.map(function (a) { var dt = new Date(a.ts); var pp = K.paper(a.id); return { y: a.score, x: HS.all ? (pp.name ? '16 Dec' : 'D' + pp.day + 'S' + pp.shift) : dt.getDate() + ' ' + K.MONTHS[dt.getMonth()] }; });
    var ci = last.findIndex(function (a) { return a.ts === att.ts; });
    var scs = src.map(function (a) { return a.score; });
    var best = Math.max.apply(null, scs), avg = scs.reduce(function (a, b) { return a + b; }, 0) / scs.length, imp = src.length > 1 ? src[src.length - 1].score - src[0].score : 0;
    var cleared = src.filter(function (a) { return a.score >= CUT; }).length;
    var o = '<div class="rx-chiprow"><button class="rx-fc' + (HS.all ? '' : ' on') + '" data-rhs="0">This paper</button><button class="rx-fc' + (HS.all ? ' on' : '') + '" data-rhs="1">All papers</button></div>';
    o += '<div class="rx-kpis four"><div class="rx-kpi k-cy"><span>🧾 Attempts</span><b>' + src.length + '</b><em>' + cleared + ' cleared cutoff</em></div><div class="rx-kpi k-c"><span>🏅 Best score</span><b>' + K.num(best) + '</b><em>of ' + TOT + '</em></div><div class="rx-kpi k-v"><span>📊 Average</span><b>' + K.num(rnd(avg, 1)) + '</b><em>across attempts</em></div><div class="rx-kpi ' + (imp >= 0 ? 'k-c' : 'k-w') + '"><span>🚀 Improvement</span><b>' + (imp >= 0 ? '+' : '−') + K.num(Math.abs(rnd(imp, 1))) + '</b><em>first → latest</em></div></div>';
    o += '<div class="rx-card"><h3>Score trend <small>last ' + last.length + ' attempts</small></h3>' + lineChart(pts, ci) + '</div>';
    if (prevA && !HS.all) {
      o += '<div class="rx-card"><h3>This attempt vs previous</h3>' + A.secs.map(function (s, i) {
        var ps = prevA.secs[i], df = rnd(s.score - ps.score, 2);
        return '<div class="rx-cmp"><div class="cl"><b style="color:' + SECCOL[i] + '">' + K.SECS_SHORT[i] + '</b><span class="' + (df >= 0 ? 'up' : 'dn') + '">' + (df >= 0 ? '▲ +' : '▼ −') + K.num(Math.abs(df)) + '</span></div><div class="rx-track thin"><i style="background:' + SECCOL[i] + '" data-w="' + (Math.max(0, s.score) / s.total * 100).toFixed(1) + '"></i></div><div class="rx-track thin ghost"><i data-w="' + (Math.max(0, ps.score) / ps.total * 100).toFixed(1) + '"></i></div></div>';
      }).join('') + '<div class="rx-legrow"><span><i style="background:#38bdf8"></i>This attempt</span><span><i style="background:#475569"></i>Previous</span></div></div>';
    }
    o += '<div class="rx-card"><h3>All attempts</h3>' + src.slice().reverse().map(function (a, i, arr2) {
      var dt = new Date(a.ts), pp = K.paper(a.id), prv = arr2[i + 1], dd = prv ? rnd(a.score - prv.score, 2) : null;
      return '<a class="rx-att' + (a.ts === att.ts ? ' cur' : '') + '" href="#/result/' + a.id + '/' + a.ts + '"><div class="dt"><b>' + dt.getDate() + ' ' + K.MONTHS[dt.getMonth()] + '</b><span>' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0') + '</span></div><div class="pp">' + esc(K.title(pp)) + '</div><div class="sc"><b>' + K.num(a.score) + '</b>' + (dd !== null ? '<em class="' + (dd >= 0 ? 'up' : 'dn') + '">' + (dd >= 0 ? '+' : '−') + K.num(Math.abs(dd)) + '</em>' : '') + '</div><span class="tg ' + (a.score >= CUT ? 'c' : 'w') + '">' + (a.score >= CUT ? 'Cleared' : 'Not cleared') + '</span></a>';
    }).join('') + '</div>';
    $('#hs').innerHTML = o; animate($('#hs'));
  }

  function show(name) {
    $$('.rx-tab', root).forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-rtab') === name); });
    $$('.rx-panel', root).forEach(function (pn) { var on = pn.getAttribute('data-p') === name; pn.classList.toggle('on', on); if (on) { if (name === 'review') rvDraw(); if (name === 'history') hsDraw(); animate(pn); } });
    var tb = $('#rxtabs'), act = $('.rx-tab.on', tb); if (act) tb.scrollLeft = Math.max(0, act.offsetLeft - 20);
    var top = tb.getBoundingClientRect().top + window.scrollY - 62; if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
  }

  root.addEventListener('click', function (e) {
    var t = e.target, el;
    if ((el = t.closest('[data-rtab]'))) return show(el.getAttribute('data-rtab'));
    if ((el = t.closest('[data-rjump]'))) { RV.st = 'all'; RV.sec = 'all'; RV.sort = 'no'; RV.focus = +el.getAttribute('data-rjump'); show('review'); return; }
    if ((el = t.closest('[data-rst]'))) { RV.st = el.getAttribute('data-rst'); RV.shown = 20; return rvDraw(); }
    if ((el = t.closest('[data-rsec]'))) { RV.sec = el.getAttribute('data-rsec'); RV.shown = 20; return rvDraw(); }
    if ((el = t.closest('[data-rsort]'))) { RV.sort = el.getAttribute('data-rsort'); RV.shown = 20; return rvDraw(); }
    if (t.closest('[data-rmore]')) { RV.shown += 20; return rvDraw(); }
    if ((el = t.closest('[data-rhs]'))) { HS.all = el.getAttribute('data-rhs') === '1'; return hsDraw(); }
    if ((el = t.closest('[data-rpre]'))) {
      var k = el.getAttribute('data-rpre');
      if (k === 'skipw') setSim(0, A.w, 0); else if (k === 'half') setSim(Math.floor(A.w / 2), 0, 0);
      else if (k === 'guess') setSim(0, 0, Math.round(A.sk * A.acc / 100)); else setSim(0, 0, 0);
      return;
    }
    if ((el = t.closest('[data-rshare]'))) {
      var m = el.getAttribute('data-rshare');
      if (m === 'print') { $$('.rx-panel', root).forEach(function (pn) { if (pn.getAttribute('data-p') === 'review') { RV.shown = 9999; rvDraw(); } if (pn.getAttribute('data-p') === 'history') hsDraw(); }); setTimeout(function () { window.print(); }, 250); }
      else shareCard();
    }
  });
  root.addEventListener('input', function (e) { var id2 = e.target.id; if (id2 === 'siX') simUpdate('x'); else if (id2 === 'siY') simUpdate('y'); else if (id2 === 'siZ') simUpdate('z'); });

  /* share card (canvas) */
  function shareCard() {
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b1020'); bg.addColorStop(1, A.pass ? '#053b2e' : '#3b1a08'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var rg = g.createRadialGradient(W * .8, 160, 10, W * .8, 160, 520); rg.addColorStop(0, A.pass ? 'rgba(52,211,153,.35)' : 'rgba(251,146,60,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e2e8f0'; g.font = '700 38px system-ui,sans-serif'; g.fillText('GSSSB CCE 2026 · Mock Analysis', 70, 120);
    g.fillStyle = '#94a3b8'; g.font = '500 30px system-ui,sans-serif'; g.fillText(K.title(p) + ' · ' + d.long, 70, 170);
    var cx = W / 2, cy = 520, R = 230;
    g.lineWidth = 36; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    var gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(0, A.pass ? '#34d399' : '#fb923c'); gr.addColorStop(1, A.pass ? '#22d3ee' : '#f43f5e'); g.strokeStyle = gr;
    g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.005, pctScore)); g.stroke();
    var ca = -Math.PI / 2 + Math.PI * 2 * CUT / TOT; g.strokeStyle = '#fbbf24'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx + (R - 34) * Math.cos(ca), cy + (R - 34) * Math.sin(ca)); g.lineTo(cx + (R + 34) * Math.cos(ca), cy + (R + 34) * Math.sin(ca)); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 150px system-ui,sans-serif'; g.fillText(K.num(A.score), cx, cy + 40);
    g.fillStyle = '#94a3b8'; g.font = '600 36px system-ui,sans-serif'; g.fillText('out of ' + TOT + '   ·   cutoff ' + CUT, cx, cy + 110);
    g.fillStyle = A.pass ? '#34d399' : '#fb923c'; g.font = '800 58px system-ui,sans-serif'; g.fillText(A.pass ? 'Cleared the cutoff! 🎉' : 'Better luck next time 💪', cx, 880);
    g.fillStyle = '#cbd5e1'; g.font = '500 34px system-ui,sans-serif'; g.fillText(A.pass ? 'Eligible for Mains' : K.num(A.gap) + ' marks short of the cutoff', cx, 935);
    var stats = [['Correct', A.c, C.c], ['Wrong', A.w, C.w], ['Skipped', A.sk, '#94a3b8'], ['Accuracy', A.acc.toFixed(0) + '%', C.cy]];
    stats.forEach(function (s, i) { var x = 70 + i * 235; g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.roundRect ? g.roundRect(x, 990, 215, 130, 24) : g.rect(x, 990, 215, 130); g.fill(); g.textAlign = 'center'; g.fillStyle = s[2]; g.font = '800 52px system-ui,sans-serif'; g.fillText(String(s[1]), x + 107, 1060); g.fillStyle = '#94a3b8'; g.font = '600 26px system-ui,sans-serif'; g.fillText(s[0], x + 107, 1098); });
    A.secs.forEach(function (s, i) { var y = 1170 + i * 34, w = 700; g.textAlign = 'left'; g.fillStyle = '#cbd5e1'; g.font = '600 22px system-ui,sans-serif'; g.fillText(K.SECS_SHORT[i], 70, y + 16); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(230, y, w, 18); g.fillStyle = SECCOL[i]; g.fillRect(230, y, w * Math.max(0, s.score) / s.total, 18); g.fillStyle = '#e2e8f0'; g.textAlign = 'right'; g.fillText(K.num(s.score) + '/' + s.total, W - 70, y + 16); });
    cv.toBlob(function (blob) {
      var file = null; try { file = new File([blob], 'cce-result.png', { type: 'image/png' }); } catch (x) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'My GSSSB CCE mock result' }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cce-result-' + id + '.png'; document.body.appendChild(a); a.click(); a.remove();
    });
  }

  simUpdate('x');
  animate($('.rx-hero', root)); animate($('.rx-panel.on', root));
  if (A.pass) setTimeout(K.confetti, 400);
}

window.GResult = { render: render };
})();
