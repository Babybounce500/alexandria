/* Browser-only flashcards with a five-box Leitner system. */
(function () {
  'use strict';
  var T = {
    all: 'All domains', dueOnly: 'Due only', show: 'Show answer', again: 'Again', good: 'Good',
    empty: 'No cards match this filter.', error: 'Could not load flashcards.',
    readArticle: 'Read article', source: 'Source', box: 'Box', dueNow: 'Due now', due: 'Due',
    correct: 'correct', wrong: 'again', keyfacts: 'Key facts', glossary: 'Glossary'
  };
  var INTERVALS = [1, 2, 4, 8, 16], DAY = 86400000, STORAGE = 'alex-leitner-v1';
  var FILE = location.protocol === 'file:';
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; })();
  var data = { items: [] }, state = loadState(), domain = '', dueOnly = false, current = null, answerVisible = false;

  function el(tag, props) {
    var n = document.createElement(tag), i, c;
    if (props) for (var k in props) {
      var v = props[k]; if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i]; if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) { c.forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); }
      else n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function loadState() {
    try { var x = JSON.parse(localStorage.getItem(STORAGE) || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
    catch (e) { return {}; }
  }
  function saveState() { try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch (e) {} }
  function stateFor(id) {
    var s = state[id];
    if (!s || typeof s !== 'object') s = { box: 0, due: 0, correct: 0, wrong: 0 };
    s.box = Number.isInteger(s.box) ? Math.max(0, Math.min(4, s.box)) : 0;
    s.due = Number.isFinite(s.due) ? s.due : 0;
    s.correct = Number.isFinite(s.correct) ? s.correct : 0; s.wrong = Number.isFinite(s.wrong) ? s.wrong : 0;
    state[id] = s; return s;
  }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error('load ' + src)); }; document.head.appendChild(s);
    });
  }
  function loadData() {
    if (FILE) return loadScript(BASE + 'data/cards.js').then(function () { return window.ALEX && window.ALEX.cards; });
    return fetch(BASE + 'data/cards.json').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(function () { return loadScript(BASE + 'data/cards.js').then(function () { return window.ALEX && window.ALEX.cards; }); });
  }
  function isDue(card) { var s = state[card.id]; return !s || !Number.isFinite(s.due) || s.due <= Date.now(); }
  function visible() {
    return data.items.filter(function (c) {
      return c && c.id && c.question && c.answer !== undefined && (!domain || c.domain_slug === domain) && (!dueOnly || isDue(c));
    }).sort(function (a, b) {
      var ad = isDue(a) ? 0 : 1, bd = isDue(b) ? 0 : 1;
      return ad - bd || String(a.domain).localeCompare(String(b.domain)) || String(a.question).localeCompare(String(b.question));
    });
  }
  function formatDue(value) { return !value || value <= Date.now() ? T.dueNow : T.due + ' ' + new Date(value).toLocaleDateString('en-US'); }
  function renderDomainOptions() {
    var select = document.getElementById('card-domain'); clear(select);
    select.appendChild(el('option', { value: '', text: T.all }));
    var domains = {};
    data.items.forEach(function (c) { if (c && c.domain_slug) domains[c.domain_slug] = c.domain || c.domain_slug; });
    Object.keys(domains).sort(function (a, b) { return domains[a].localeCompare(domains[b]); }).forEach(function (slug) {
      select.appendChild(el('option', { value: slug, text: domains[slug] }));
    });
    select.value = domain;
  }
  function renderCard() {
    var root = document.getElementById('card-view'); clear(root);
    var list = visible();
    if (current && !list.some(function (c) { return c.id === current.id; })) current = null;
    if (!current) current = list[0] || null;
    if (!current) { root.appendChild(el('p', { class: 'meta', text: T.empty })); return; }
    var c = current, s = stateFor(c.id);
    root.setAttribute('data-card-id', c.id);
    root.appendChild(el('p', { 'class': 'augenbraue', text: c.domain + ' · ' + (c.kind === 'glossary' ? T.glossary : T.keyfacts) }));
    root.appendChild(el('h2', { 'class': 'card-question', text: c.question }));
    var answer = el('div', { 'class': 'card-answer', hidden: !answerVisible }, el('p', { text: c.answer }));
    if (c.article) answer.appendChild(el('a', { href: '../index.html#/a/' + encodeURIComponent(c.article), text: T.readArticle }));
    else if (/^https?:\/\//i.test(c.source || '')) answer.appendChild(el('a', { href: c.source, rel: 'noopener noreferrer nofollow', target: '_blank', text: T.source }));
    root.appendChild(answer);
    var controls = el('div', { 'class': 'card-controls' });
    if (!answerVisible) {
      var show = el('button', { type: 'button', 'class': 'knopf', text: T.show });
      show.addEventListener('click', function () { answerVisible = true; renderCard(); }); controls.appendChild(show);
    } else {
      var again = el('button', { type: 'button', 'class': 'knopf knopf-zweit', text: T.again });
      again.addEventListener('click', function () { grade(false); }); controls.appendChild(again);
      var good = el('button', { type: 'button', 'class': 'knopf', text: T.good });
      good.addEventListener('click', function () { grade(true); }); controls.appendChild(good);
    }
    root.appendChild(controls);
    root.appendChild(el('p', { 'class': 'meta card-state', text: T.box + ' ' + (s.box + 1) + '/5 · ' + formatDue(s.due) + ' · ' + s.correct + ' ' + T.correct + ' / ' + s.wrong + ' ' + T.wrong }));
  }
  function grade(correct) {
    if (!current) return;
    var s = stateFor(current.id);
    if (correct) { s.due = Date.now() + INTERVALS[s.box] * DAY; s.box = Math.min(4, s.box + 1); s.correct++; }
    else { s.box = 0; s.due = Date.now() + INTERVALS[0] * DAY; s.wrong++; }
    saveState(); current = null; answerVisible = false;
    document.getElementById('cards-status').textContent = correct ? T.good : T.again;
    render();
  }
  function render() {
    var list = visible(), due = list.filter(isDue).length;
    document.getElementById('cards-stats').textContent = list.length + ' cards · ' + due + ' due';
    renderCard();
  }
  function theme() {
    var b = document.getElementById('theme');
    function sync() { var dark = document.documentElement.getAttribute('data-theme') !== 'light'; b.setAttribute('aria-pressed', dark ? 'false' : 'true'); b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
    b.addEventListener('click', function () { var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; document.documentElement.setAttribute('data-theme', next); try { localStorage.setItem('alex-theme', next); } catch (e) {} sync(); }); sync();
  }
  theme();
  document.getElementById('card-domain').addEventListener('change', function () { domain = this.value; current = null; answerVisible = false; render(); });
  document.getElementById('card-due').addEventListener('change', function () { dueOnly = this.checked; current = null; answerVisible = false; render(); });
  loadData().then(function (d) {
    data = d && Array.isArray(d.items) ? d : { items: [] };
    document.getElementById('cards-notice').textContent = data.notice || 'AI-written cards; not human-verified. Progress stays in this browser.';
    renderDomainOptions(); render();
  }).catch(function () {
    document.getElementById('cards-notice').textContent = T.error; render();
  });
})();
