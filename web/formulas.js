/* Alexandria: formula library. KaTeX is vendored locally (vendor/katex), SVG diagrams go through a DOM whitelist sanitizer,
   all texts are set with textContent; no HTML string is ever assigned. */
(function () {
  'use strict';
  var FILE = location.protocol === 'file:';
  var T = {
    toDark: 'Switch to dark theme', toLight: 'Switch to light theme',
    openNav: 'Open navigation', closeNav: 'Close navigation',
    all: 'All', allDiff: 'All levels', easy: 'Easy', medium: 'Medium', hard: 'Hard',
    count: function (n, t) { return n === t ? n + ' formulas' : n + ' of ' + t + ' formulas'; },
    back: '\u2190 All formulas', prev: 'Previous', next: 'Next',
    copy: 'Copy LaTeX', copyText: 'Copy formula', copied: 'Copied', copyFail: 'Copy failed',
    fav: 'Add to favorites', unfav: 'Remove from favorites',
    variables: 'Variables', symbol: 'Symbol', meaning: 'Meaning', unit: 'Unit',
    explanation: 'Explanation', worked: 'Worked example', diagram: 'Diagram', test: 'Test yourself', related: 'Related formulas',
    correct: 'Correct', wrong: 'Not quite', solution: 'Solution', retry: 'Try again',
    status: { checked: 'checked', fixed: 'fixed', unsure: 'unsure' },
    statusTip: {
      checked: 'Checked: formula, explanation and examples were reviewed for correctness.',
      fixed: 'Fixed: an error in the original was found and corrected during review.',
      unsure: 'Unsure: this card could not be fully verified. Please double-check before relying on it.'
    },
    score: function (c, n) { return 'Quiz ' + c + '/' + n; },
    notFound: 'This formula does not exist.', loadFail: 'The formula data could not be loaded.',
    noFormula: 'No formula text available for this card.'
  };
  var REPO_ISSUES = 'https://github.com/babybounce500/alexandria/issues/new';
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function say(t) { var s = $('fl-live'); if (s) s.textContent = t; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  // ---------- Theme ----------
  (function () {
    var t = store('alex-theme');
    if (t !== 'light' && t !== 'dark') t = 'dark';
    function set(t) {
      root.setAttribute('data-theme', t); store('alex-theme', t);
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#ffffff' : '#0a121c');
      var b = $('theme'); if (b) { b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false'); b.setAttribute('aria-label', t === 'light' ? T.toDark : T.toLight); }
    }
    root.setAttribute('data-theme', t);
    document.addEventListener('DOMContentLoaded', function () { $('theme').addEventListener('click', function () { set(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }); set(t); });
  })();

  // ---------- Burger ----------
  document.addEventListener('DOMContentLoaded', function () {
    var b = $('fl-burger'), nav = $('fl-nav');
    function setOpen(o) { document.body.classList.toggle('fl-navopen', o); b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.setAttribute('aria-label', o ? T.closeNav : T.openNav); }
    b.addEventListener('click', function () { setOpen(!document.body.classList.contains('fl-navopen')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('fl-navopen')) { setOpen(false); b.focus(); } });
    document.addEventListener('click', function (e) { if (document.body.classList.contains('fl-navopen') && !e.target.closest('.top')) setOpen(false); });
  });

  // ---------- SVG sanitizer (DOM whitelist) ----------
  var NS = 'http://www.w3.org/2000/svg';
  var SVG_EL = { svg: 1, g: 1, rect: 1, circle: 1, ellipse: 1, line: 1, polyline: 1, polygon: 1, path: 1, text: 1, tspan: 1, defs: 1, lineargradient: 1, stop: 1, marker: 1 };
  var SVG_ATTR = { x: 1, y: 1, x1: 1, y1: 1, x2: 1, y2: 1, cx: 1, cy: 1, r: 1, rx: 1, ry: 1, dx: 1, dy: 1, width: 1, height: 1, d: 1, points: 1, viewbox: 1, transform: 1,
    fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-dasharray': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-opacity': 1, 'stroke-opacity': 1, opacity: 1,
    'font-size': 1, 'font-weight': 1, 'font-style': 1, 'font-family': 1, 'text-anchor': 1, 'dominant-baseline': 1, 'letter-spacing': 1,
    id: 1, offset: 1, 'stop-color': 1, 'stop-opacity': 1, gradientunits: 1, markerwidth: 1, markerheight: 1, refx: 1, refy: 1, orient: 1, markerunits: 1,
    'marker-end': 1, 'marker-start': 1, 'marker-mid': 1, preserveaspectratio: 1 };
  var VAL_OK = /^[\w\s#.,%()+\-:'"\u00B0\u2212]*$/;   // letters, digits, space, # . , % ( ) + - : quotes
  function safeValue(name, v) {
    if (v.length > 2000) return false;
    var l = v.toLowerCase();
    if (/javascript|data:|expression|@import|<|>|&|\\|\bon\w+\s*=/.test(l)) return false;
    if (l.indexOf('url(') >= 0) {
      return /^url\(\s*#[\w-]+\s*\)$/.test(l) && (name === 'fill' || name === 'stroke' || /^marker-/.test(name));
    }
    if (name === 'd' || name === 'points' || name === 'transform' || name === 'stroke-dasharray' || name === 'viewbox') return /^[\w\s.,+\-()]*$/.test(v);
    if (name === 'id') return /^[\w-]{1,40}$/.test(v);
    if (name === 'font-family') return /^[\w\s,'"-]*$/.test(v);
    return VAL_OK.test(v);
  }
  function sanitizeSvgNode(src, depth, budget) {
    if (depth > 12 || budget.n-- <= 0) return null;
    var name = (src.localName || '').toLowerCase();
    if (!SVG_EL[name]) return null;
    var out = document.createElementNS(NS, name === 'lineargradient' ? 'linearGradient' : name);
    for (var i = 0; i < src.attributes.length; i++) {
      var a = src.attributes[i], an = a.name.toLowerCase();
      if (a.namespaceURI && a.namespaceURI !== 'http://www.w3.org/2000/svg' && an.indexOf('xmlns') !== 0) continue;
      if (an.indexOf('xmlns') === 0 || /^on/.test(an) || /href/.test(an) || an === 'style' || an === 'class') continue;
      if (!SVG_ATTR[an]) continue;
      if (!safeValue(an, a.value)) continue;
      out.setAttribute(an === 'viewbox' ? 'viewBox' : an === 'markerwidth' ? 'markerWidth' : an === 'markerheight' ? 'markerHeight' : an === 'refx' ? 'refX' : an === 'refy' ? 'refY' : an === 'markerunits' ? 'markerUnits' : an === 'gradientunits' ? 'gradientUnits' : an === 'preserveaspectratio' ? 'preserveAspectRatio' : an, a.value);
    }
    for (var n = src.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { if (name === 'text' || name === 'tspan') out.appendChild(document.createTextNode(n.nodeValue)); }
      else if (n.nodeType === 1) { var c = sanitizeSvgNode(n, depth + 1, budget); if (c) out.appendChild(c); }
    }
    return out;
  }
  // returns a fresh <svg> element (never inserted markup) or null
  function sanitizeSvg(str) {
    if (!str || typeof str !== 'string' || str.length > 200000) return null;
    var doc;
    try { doc = new DOMParser().parseFromString(str, 'image/svg+xml'); } catch (e) { return null; }
    var r = doc.documentElement;
    if (!r || doc.getElementsByTagName('parsererror').length || (r.localName || '').toLowerCase() !== 'svg') return null;
    var out = sanitizeSvgNode(r, 0, { n: 3000 });
    if (!out) return null;
    if (!out.getAttribute('viewBox')) {
      var w = parseFloat(r.getAttribute('width')), h = parseFloat(r.getAttribute('height'));
      if (w > 0 && h > 0) out.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    }
    out.removeAttribute('width'); out.removeAttribute('height');
    out.setAttribute('role', 'img'); out.setAttribute('focusable', 'false');
    return out;
  }

  // ---------- KaTeX ----------
  function renderTex(target, tex, display) {
    clear(target);
    if (!window.katex) { target.textContent = tex; return false; }
    try {
      window.katex.render(tex, target, { displayMode: !!display, throwOnError: false, trust: false, strict: 'ignore', maxSize: 30, maxExpand: 200, errorColor: 'var(--fehler)' });
      return !!target.querySelector('.katex');
    } catch (e) { clear(target); target.textContent = tex; return false; }
  }
  function fmEl(f, display, cls) {
    var d = el('div', { class: 'fm ' + (cls || '') });
    if (f.tex) { var s = el('span', { class: 'fm-in' }); d.appendChild(s); renderTex(s, f.t, display); }
    else { d.classList.add('fm-plain'); d.appendChild(el('span', { class: 'fm-in', text: f.t })); }
    return d;
  }

  // ---------- Data ----------
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load')); }; document.head.appendChild(s); }); }
  function loadData() {
    if (FILE) return loadScript('data/formulas.js').then(function () { return window.ALEX.formulas; });
    return fetch('data/formulas.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return loadScript('data/formulas.js').then(function () { return window.ALEX.formulas; }); });
  }
  var D, cards = [], byId = {}, subjects = [], searchText = {};
  function str(x) { return String(x); }
  function prepare(d) {
    D = d; cards = d.cards; subjects = d.subjects;
    cards.forEach(function (c) {
      byId[str(c.id)] = c;
      searchText[str(c.id)] = [c.title, c.category, c.subject_label, (c.tags || []).join(' '), c.summary || '', c.formulas.map(function (f) { return f.t; }).join(' ')].join(' \n ').toLowerCase();
    });
  }

  // ---------- State ----------
  var S = { q: '', d: '', s: '', fav: false, view: store('alex-formulas-view') === 'list' ? 'list' : 'cards' };
  var favs = {};
  try { (JSON.parse(store('alex-formulas-fav') || '[]') || []).forEach(function (i) { favs[str(i)] = 1; }); } catch (e) { }
  function saveFavs() { store('alex-formulas-fav', JSON.stringify(Object.keys(favs))); }
  var quiz = {};   // 'cardId:testIdx' -> chosen option index (session)
  try { quiz = JSON.parse(sessionStorage.getItem('alex-formulas-quiz') || '{}') || {}; } catch (e) { quiz = {}; }
  function saveQuiz() { try { sessionStorage.setItem('alex-formulas-quiz', JSON.stringify(quiz)); } catch (e) { } }
  function updateScore() {
    var a = 0, c = 0;
    Object.keys(quiz).forEach(function (k) {
      var p = k.split(':'), card = byId[p[0]]; if (!card || !card.tests[+p[1]]) return;
      a++; if (card.tests[+p[1]].answer === quiz[k]) c++;
    });
    var s = $('fl-score'); s.hidden = a === 0; s.textContent = T.score(c, a);
    return { answered: a, correct: c };
  }

  function matches(c, skip) {
    if (skip !== 's' && S.s && c.subject !== S.s) return false;
    if (skip !== 'd' && S.d && c.difficulty !== S.d) return false;
    if (S.fav && !favs[str(c.id)]) return false;
    if (S.q) { var hay = searchText[str(c.id)]; var toks = S.q.toLowerCase().split(/\s+/).filter(Boolean); for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) < 0) return false; }
    return true;
  }
  function filtered() {
    var r = cards.filter(function (c) { return matches(c); });
    if (S.q) {
      var q = S.q.toLowerCase();
      r = r.map(function (c) { var t = c.title.toLowerCase(); return [t === q ? 0 : t.indexOf(q) === 0 ? 1 : t.indexOf(q) >= 0 ? 2 : 3, c]; })
        .sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
    }
    return r;
  }
  function syncUrl() {
    var p = [];
    if (S.q) p.push('q=' + encodeURIComponent(S.q)); if (S.s) p.push('s=' + encodeURIComponent(S.s)); if (S.d) p.push('d=' + S.d); if (S.fav) p.push('fav=1');
    try { history.replaceState(null, '', '#/' + (p.length ? '?' + p.join('&') : '')); } catch (e) { }
  }

  // ---------- Status / badges ----------
  function diffBadge(d) { return el('span', { class: 'fl-badge d-' + d, text: T[d] || d }); }
  function statusEl(c) {
    if (!c.status) return null;
    return el('span', { class: 'fl-status st-' + c.status, title: T.statusTip[c.status], tabindex: '0', 'aria-label': T.statusTip[c.status], text: '\u25CF ' + T.status[c.status] });
  }
  function favBtn(c) {
    var on = !!favs[str(c.id)];
    var b = el('button', { type: 'button', class: 'fl-fav', 'aria-pressed': on ? 'true' : 'false', 'aria-label': (on ? T.unfav : T.fav) + ': ' + c.title, title: on ? T.unfav : T.fav, text: on ? '\u2605' : '\u2606' });
    b.addEventListener('click', function (e) {
      e.stopPropagation(); toggleFav(c);
    });
    return b;
  }
  function toggleFav(c) {
    var k = str(c.id); if (favs[k]) delete favs[k]; else favs[k] = 1; saveFavs();
    $('fl-favn').textContent = Object.keys(favs).length;
    if (!$('fl-detailview').hidden) renderDetail(c.id, true); else renderList();
    say((favs[k] ? 'Added to favorites: ' : 'Removed from favorites: ') + c.title);
  }

  // ---------- List view ----------
  function renderChips() {
    var box = $('fl-subjects'); clear(box);
    var tot = cards.filter(function (c) { return matches(c, 's'); }).length;
    function chip(id, label, n) {
      var b = el('button', { type: 'button', class: 'fl-chip', 'data-s': id, 'aria-pressed': S.s === id ? 'true' : 'false' }, [el('span', { text: label }), el('b', { text: str(n) })]);
      b.addEventListener('click', function () { S.s = id; refresh(true); });
      if (n === 0 && S.s !== id) b.classList.add('zero');
      box.appendChild(b);
    }
    chip('', T.all, tot);
    subjects.forEach(function (s) { chip(s.id, s.label, cards.filter(function (c) { return c.subject === s.id && matches(c, 's'); }).length); });
  }
  function renderDiff() {
    var box = $('fl-diff'); clear(box);
    [['', T.allDiff], ['easy', T.easy], ['medium', T.medium], ['hard', T.hard]].forEach(function (x) {
      var b = el('button', { type: 'button', class: 'nz-btn', 'data-d': x[0], 'aria-pressed': S.d === x[0] ? 'true' : 'false', text: x[1] });
      b.addEventListener('click', function () { S.d = x[0]; refresh(true); });
      box.appendChild(b);
    });
  }
  var shown = [];
  function renderList() {
    shown = filtered();
    var ul = $('fl-results'); clear(ul);
    ul.className = 'fl-results ' + (S.view === 'list' ? 'as-list' : 'as-cards');
    var frag = document.createDocumentFragment();
    shown.forEach(function (c) {
      var li = el('li', { class: 'fl-tile', 'data-id': str(c.id) });
      var a = el('a', { class: 'fl-tlink', href: '#/f/' + encodeURIComponent(c.id) }, [el('span', { class: 'fl-ttitle', text: c.title })]);
      var meta = el('div', { class: 'fl-tmeta' }, [el('span', { class: 'fl-subj', text: c.subject_label + ' \u00B7 ' + c.category }), diffBadge(c.difficulty)]);
      var st = statusEl(c);
      var head = el('div', { class: 'fl-thead' }, [a, favBtn(c)]);
      li.appendChild(head); li.appendChild(meta);
      if (c.formulas[0]) li.appendChild(fmEl(c.formulas[0], true, 'fm-tile'));
      if (S.view !== 'list' && c.summary) li.appendChild(el('p', { class: 'fl-tsum', text: c.summary }));
      if (st) li.querySelector('.fl-tmeta').appendChild(st);
      frag.appendChild(li);
    });
    ul.appendChild(frag);
    $('fl-empty').hidden = shown.length > 0;
    $('fl-count').textContent = T.count(shown.length, cards.length);
    $('fl-favn').textContent = Object.keys(favs).length;
    $('fl-favbtn').setAttribute('aria-pressed', S.fav ? 'true' : 'false');
    $('fl-vcards').setAttribute('aria-pressed', S.view === 'cards' ? 'true' : 'false');
    $('fl-vlist').setAttribute('aria-pressed', S.view === 'list' ? 'true' : 'false');
  }
  function refresh(sync) { renderChips(); renderDiff(); renderList(); if (sync) syncUrl(); }

  // ---------- Detail view ----------
  var lastScroll = 0;
  function copyText(text, btn, label) {
    function done(ok) { var o = btn.textContent; btn.textContent = ok ? T.copied : T.copyFail; setTimeout(function () { btn.textContent = label; }, 1400); say(ok ? T.copied : T.copyFail); }
    function fallback() {
      try { var ta = el('textarea', { 'aria-hidden': 'true', class: 'vh' }); ta.value = text; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta); done(ok); } catch (e) { done(false); }
    }
    try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback); else fallback(); } catch (e) { fallback(); }
  }
  function sec(title, cls) { var s = el('section', { class: 'fl-sec ' + (cls || '') }); s.appendChild(el('h3', { text: title })); return s; }
  function relatedOf(c) {
    var ids = (c.related || []).map(str).filter(function (i) { return byId[i]; });
    if (!ids.length) {
      cards.filter(function (x) { return x !== c && x.subject === c.subject && x.category === c.category; }).concat(cards.filter(function (x) { return x !== c && x.subject === c.subject && x.category !== c.category; })).slice(0, 4).forEach(function (x) { ids.push(str(x.id)); });
    }
    return ids.map(function (i) { return byId[i]; });
  }
  function renderQuiz(c, wrap) {
    c.tests.forEach(function (t, ti) {
      var key = str(c.id) + ':' + ti;
      var box = el('div', { class: 'fl-q' });
      var qid = 'q-' + c.id + '-' + ti;
      box.appendChild(el('p', { class: 'fl-qq', id: qid }, [el('b', { text: (ti + 1) + '. ' }), document.createTextNode(t.q)]));
      var ol = el('div', { class: 'fl-opts', role: 'group', 'aria-labelledby': qid });
      var res = el('div', { class: 'fl-res', role: 'status', 'aria-live': 'polite' });
      var btns = [];
      function paint() {
        var chosen = quiz[key];
        btns.forEach(function (b, i) {
          b.classList.remove('ok', 'bad', 'dim'); b.disabled = chosen !== undefined;
          if (chosen !== undefined) { if (i === t.answer) b.classList.add('ok'); else if (i === chosen) b.classList.add('bad'); else b.classList.add('dim'); }
          b.setAttribute('aria-pressed', chosen === i ? 'true' : 'false');
        });
        clear(res);
        if (chosen !== undefined) {
          var good = chosen === t.answer;
          res.className = 'fl-res ' + (good ? 'good' : 'nope');
          res.appendChild(el('strong', { text: (good ? '\u2713 ' + T.correct : '\u2717 ' + T.wrong) + (good ? '' : ' \u2013 ' + String.fromCharCode(65 + t.answer) + ') ' + t.options[t.answer]) }));
          if (t.solution) { res.appendChild(el('p', { class: 'fl-sol-h', text: T.solution })); res.appendChild(el('pre', { class: 'fl-sol', text: t.solution })); }
          var rb = el('button', { type: 'button', class: 'nz-btn fl-retry', text: T.retry });
          rb.addEventListener('click', function () { delete quiz[key]; saveQuiz(); updateScore(); paint(); btns[0].focus(); });
          res.appendChild(rb);
        } else res.className = 'fl-res';
      }
      t.options.forEach(function (o, i) {
        var b = el('button', { type: 'button', class: 'fl-opt', 'data-i': str(i) }, [el('span', { class: 'fl-ol', text: String.fromCharCode(65 + i) }), el('span', { class: 'fl-ot', text: o })]);
        b.addEventListener('click', function () { if (quiz[key] !== undefined) return; quiz[key] = i; saveQuiz(); var s = updateScore(); paint(); say((i === t.answer ? T.correct : T.wrong) + '. ' + T.score(s.correct, s.answered)); });
        btns.push(b); ol.appendChild(b);
      });
      box.appendChild(ol); box.appendChild(res); wrap.appendChild(box); paint();
    });
  }
  function renderDetail(id, keepScroll) {
    var c = byId[str(id)], v = $('fl-detailview'); clear(v);
    if (!c) { v.appendChild(el('p', { class: 'fl-empty', text: T.notFound })); v.appendChild(el('a', { class: 'nz-btn', href: '#/', text: T.back })); return; }
    var list = (shown.length && shown.some(function (x) { return x === c; })) ? shown : cards;
    var pos = list.indexOf(c);
    var bar = el('div', { class: 'fl-dbar' });
    bar.appendChild(el('a', { class: 'nz-btn', href: '#/', id: 'fl-back', text: T.back }));
    var nav = el('span', { class: 'fl-dnav' });
    var pv = el('a', { class: 'nz-btn', 'aria-label': T.prev, title: T.prev + ' (\u2190)', href: pos > 0 ? '#/f/' + encodeURIComponent(list[pos - 1].id) : null, 'aria-disabled': pos > 0 ? null : 'true', text: '\u2039' });
    var nx = el('a', { class: 'nz-btn', 'aria-label': T.next, title: T.next + ' (\u2192)', href: pos < list.length - 1 ? '#/f/' + encodeURIComponent(list[pos + 1].id) : null, 'aria-disabled': pos < list.length - 1 ? null : 'true', text: '\u203A' });
    nav.appendChild(pv); nav.appendChild(el('span', { class: 'fl-pos', text: (pos + 1) + ' / ' + list.length })); nav.appendChild(nx);
    bar.appendChild(nav);
    v.appendChild(bar);

    var art = el('article', { class: 'fl-card', 'aria-labelledby': 'fl-ct' });
    var head = el('header', { class: 'fl-chead' });
    head.appendChild(el('p', { class: 'augenbraue', text: c.subject_label + ' \u00B7 ' + c.category }));
    var h = el('h2', { id: 'fl-ct', class: 'fl-ctitle', text: c.title });
    head.appendChild(h);
    var metas = el('div', { class: 'fl-cmeta' }, [diffBadge(c.difficulty)]);
    var st = statusEl(c); if (st) metas.appendChild(st);
    metas.appendChild(favBtn(c));
    head.appendChild(metas);
    art.appendChild(head);

    // formulas
    var fw = el('div', { class: 'fl-formulas' });
    if (!c.formulas.length) fw.appendChild(el('p', { class: 'fl-muted', text: T.noFormula }));
    c.formulas.forEach(function (f, i) {
      var row = el('div', { class: 'fl-frow' });
      row.appendChild(fmEl(f, true, 'fm-big'));
      var cb = el('button', { type: 'button', class: 'nz-btn fl-copy', text: f.tex ? T.copy : T.copyText });
      var lbl = cb.textContent; cb.addEventListener('click', function () { copyText(f.t, cb, lbl); });
      row.appendChild(cb); fw.appendChild(row);
    });
    art.appendChild(fw);
    if (c.summary) art.appendChild(el('p', { class: 'fl-summary', text: c.summary }));

    if (c.variables && c.variables.length) {
      var s = sec(T.variables, 'fl-vars');
      var tw = el('div', { class: 'fl-tw' });
      var tb = el('table', { class: 'fl-vt' });
      tb.appendChild(el('thead', null, el('tr', null, [el('th', { scope: 'col', text: T.symbol }), el('th', { scope: 'col', text: T.meaning }), el('th', { scope: 'col', text: T.unit })])));
      var body = el('tbody');
      c.variables.forEach(function (vv) {
        var td = el('td', { class: 'fl-vs' }); var sp = el('span'); td.appendChild(sp); renderTex(sp, vv.symbol, false);
        body.appendChild(el('tr', null, [td, el('td', { text: vv.meaning }), el('td', { text: vv.unit || '\u2013' })]));
      });
      tb.appendChild(body); tw.appendChild(tb); s.appendChild(tw); art.appendChild(s);
    }
    if (c.explanation) { var se = sec(T.explanation); se.appendChild(el('p', { class: 'fl-expl', text: c.explanation })); art.appendChild(se); }
    if (c.svg) {
      var svg = sanitizeSvg(c.svg);
      if (svg) { var sd = sec(T.diagram, 'fl-diag'); var fig = el('figure', { class: 'fl-fig' }); fig.appendChild(svg); fig.appendChild(el('figcaption', { class: 'vh', text: c.title + ' diagram' })); svg.setAttribute('aria-label', c.title + ' diagram'); sd.appendChild(fig); art.appendChild(sd); }
    }
    if (c.examples && c.examples.length) {
      var sx = sec(T.worked, 'fl-ex');
      c.examples.forEach(function (e, i) {
        var d = el('details', { class: 'fl-det' });
        d.appendChild(el('summary', { text: e.title || (T.worked + ' ' + (i + 1)) }));
        if (e.text) d.appendChild(el('p', { text: e.text }));
        if (e.calc) d.appendChild(el('pre', { class: 'fl-calc', text: e.calc }));
        sx.appendChild(d);
      });
      art.appendChild(sx);
    }
    if (c.tests && c.tests.length) { var sq = sec(T.test, 'fl-quiz'); renderQuiz(c, sq); art.appendChild(sq); }
    var rel = relatedOf(c);
    if (rel.length) {
      var sr = sec(T.related, 'fl-rel'); var ul = el('ul', { class: 'fl-rlist' });
      rel.forEach(function (r) { ul.appendChild(el('li', null, el('a', { class: 'fl-rchip', href: '#/f/' + encodeURIComponent(r.id) }, [el('span', { text: r.title }), el('small', { text: r.subject_label })]))); });
      sr.appendChild(ul); art.appendChild(sr);
    }
    if (c.tags && c.tags.length) { var tg = el('p', { class: 'fl-tags' }); c.tags.forEach(function (t) { tg.appendChild(el('span', { class: 'nz-pill', text: '#' + t })); }); art.appendChild(tg); }
    var rep = el('p', { class: 'fl-muted fl-rep' }, [document.createTextNode('Found a mistake? '), el('a', { href: REPO_ISSUES + '?title=' + encodeURIComponent('Formula error: ' + c.title + ' (#' + c.id + ')'), target: '_blank', rel: 'noopener noreferrer', text: 'Report it on GitHub' })]);
    art.appendChild(rep);
    v.appendChild(art);
    document.title = c.title + ' \u00B7 Formula library \u00B7 Alexandria';
    if (!keepScroll) { window.scrollTo(0, 0); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  // ---------- Routing ----------
  function route() {
    var h = location.hash || '#/';
    var m = /^#\/f\/([^/?]+)/.exec(h);
    var lv = $('fl-listview'), dv = $('fl-detailview');
    if (m) {
      var wasList = !lv.hidden; if (wasList) lastScroll = window.scrollY;
      lv.hidden = true; dv.hidden = false; renderDetail(decodeURIComponent(m[1]));
    } else {
      var q = /^#\/\?(.*)$/.exec(h);
      if (q) {
        var P = {}; q[1].split('&').forEach(function (kv) { var p = kv.split('='); P[p[0]] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
        S.q = P.q || ''; S.s = P.s || ''; S.d = DIFFS.indexOf(P.d) >= 0 ? P.d : ''; S.fav = P.fav === '1'; $('fl-q').value = S.q;
        if (S.s && !subjects.some(function (s) { return s.id === S.s; })) S.s = '';
      }
      var was = dv.hidden; dv.hidden = true; lv.hidden = false; document.title = 'Formula library \u00B7 Alexandria';
      refresh(false);
      if (!was) { window.scrollTo(0, lastScroll); var t = document.querySelector('.fl-tile[data-id="' + (lastId || '') + '"] .fl-tlink'); if (t) t.focus({ preventScroll: true }); }
    }
  }
  var DIFFS = ['easy', 'medium', 'hard'], lastId = '';
  window.addEventListener('hashchange', function () { var m = /^#\/f\/([^/?]+)/.exec(location.hash); if (m) lastId = decodeURIComponent(m[1]); route(); });

  // ---------- Events ----------
  function wire() {
    var q = $('fl-q'), tm;
    q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { S.q = q.value.trim(); refresh(true); }, 120); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; S.q = ''; refresh(true); } else if (e.key === 'ArrowDown') { var f = document.querySelector('.fl-tlink'); if (f) { e.preventDefault(); f.focus(); } } });
    $('fl-favbtn').addEventListener('click', function () { S.fav = !S.fav; refresh(true); });
    $('fl-vcards').addEventListener('click', function () { S.view = 'cards'; store('alex-formulas-view', 'cards'); renderList(); });
    $('fl-vlist').addEventListener('click', function () { S.view = 'list'; store('alex-formulas-view', 'list'); renderList(); });
    $('fl-reset').addEventListener('click', function () { S.q = ''; S.s = ''; S.d = ''; S.fav = false; q.value = ''; refresh(true); });
    var rep = $('fl-report'); rep.setAttribute('href', REPO_ISSUES);
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/' && !typing) { e.preventDefault(); if ($('fl-listview').hidden) location.hash = '#/'; setTimeout(function () { q.focus(); q.select(); }, 0); return; }
      if (typing) return;
      var inDetail = !$('fl-detailview').hidden;
      if (inDetail) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          if (e.target.closest && e.target.closest('details,pre')) { /* still navigate */ }
          var a = document.querySelector('.fl-dnav a[aria-label="' + (e.key === 'ArrowRight' ? T.next : T.prev) + '"]');
          if (a && a.getAttribute('href')) { e.preventDefault(); location.hash = a.getAttribute('href'); }
        } else if (e.key === 'Escape') { location.hash = '#/'; }
        else if (e.key === 'f' || e.key === 'F') { var m = /^#\/f\/([^/?]+)/.exec(location.hash); if (m && byId[decodeURIComponent(m[1])]) toggleFav(byId[decodeURIComponent(m[1])]); }
        return;
      }
      if (/^Arrow(Right|Left|Down|Up)$/.test(e.key)) {
        var links = [].slice.call(document.querySelectorAll('.fl-tlink')); if (!links.length) return;
        var i = links.indexOf(document.activeElement.closest ? document.activeElement : null);
        var cur = links.indexOf(document.activeElement);
        var cols = S.view === 'list' ? 1 : Math.max(1, Math.round($('fl-results').clientWidth / (links[0].closest('.fl-tile').offsetWidth || 1)));
        var step = (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? cols : -cols);
        var ni = cur < 0 ? 0 : Math.max(0, Math.min(links.length - 1, cur + step));
        e.preventDefault(); links[ni].focus();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wire();
    loadData().then(function (d) {
      prepare(d);
      var m = /^#\/f\/([^/?]+)/.exec(location.hash); if (m) lastId = decodeURIComponent(m[1]);
      route(); updateScore();
      window.__fl = { ready: true, n: cards.length, sanitizeSvg: sanitizeSvg, state: S, shown: function () { return shown.length; }, favs: function () { return Object.keys(favs); } };
      document.body.setAttribute('data-ready', '1');
    }).catch(function () { $('fl-count').textContent = T.loadFail; window.__fl = { ready: false, error: true }; });
  });
})();
