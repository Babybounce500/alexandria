/* Static learning paths with browser-local reading progress. */
(function () {
  'use strict';
  var T = {
    choose: 'Choose a path', empty: 'No learning paths are available yet.',
    unreviewed: 'Machine-generated · human review required', reviewed: 'Reviewed path',
    steps: ' steps', read: 'read', markRead: 'Mark as read', markUnread: 'Mark as unread',
    next: 'Next in path', restart: 'Restart path', progress: 'Reading progress',
    error: 'Could not load learning paths.', current: 'Current step'
  };
  var FILE = location.protocol === 'file:';
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; })();
  var data = { items: [] }, selected = null, progress = loadProgress();

  function el(tag, props) {
    var n = document.createElement(tag), i, c;
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'class') n.className = props[k];
      else if (k === 'text') n.textContent = props[k];
      else n.setAttribute(k, props[k]);
    });
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) { c.forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); }
      else n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function loadProgress() {
    try { var x = JSON.parse(localStorage.getItem('alex-path-progress') || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
    catch (e) { return {}; }
  }
  function saveProgress() { try { localStorage.setItem('alex-path-progress', JSON.stringify(progress)); } catch (e) {} }
  function stateFor(id) {
    var s = progress[id];
    if (!s || typeof s !== 'object' || !Array.isArray(s.read)) s = { read: [], current: 0 };
    s.current = Number.isInteger(s.current) && s.current >= 0 ? s.current : 0;
    progress[id] = s; return s;
  }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error('load ' + src)); }; document.head.appendChild(s);
    });
  }
  function loadData() {
    if (FILE) return loadScript(BASE + 'data/paths.js').then(function () { return window.ALEX && window.ALEX.paths; });
    return fetch(BASE + 'data/paths.json').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(function () { return loadScript(BASE + 'data/paths.js').then(function () { return window.ALEX && window.ALEX.paths; }); });
  }
  function pathById(id) { return data.items.find(function (p) { return p.id === id; }); }
  function renderList() {
    var list = document.getElementById('path-list'); clear(list);
    data.items.forEach(function (p) {
      var state = stateFor(p.id), item = el('li');
      var button = el('button', { type: 'button', 'class': 'path-card' + (selected === p.id ? ' selected' : ''), 'aria-pressed': selected === p.id ? 'true' : 'false' });
      button.appendChild(el('span', { 'class': 'path-card-title', text: p.title }));
      button.appendChild(el('span', { 'class': 'meta', text: p.steps.length + T.steps + ' · ' + state.read.length + '/' + p.steps.length + ' ' + T.read }));
      button.appendChild(el('span', { 'class': 'path-review ' + (p.reviewed ? 'yes' : 'no'), text: p.reviewed ? T.reviewed : T.unreviewed }));
      button.addEventListener('click', function () { selected = p.id; state.current = 0; saveProgress(); renderList(); renderDetail(); });
      item.appendChild(button); list.appendChild(item);
    });
    if (!data.items.length) list.appendChild(el('li', { class: 'meta', text: T.empty }));
  }
  function nextStep(p, state) {
    var i;
    for (i = state.current; i < p.steps.length; i++) if (state.read.indexOf(p.steps[i].id) < 0) return p.steps[i];
    for (i = 0; i < p.steps.length; i++) if (state.read.indexOf(p.steps[i].id) < 0) return p.steps[i];
    return p.steps[0];
  }
  function renderDetail() {
    var root = document.getElementById('path-detail'); clear(root);
    var p = pathById(selected);
    if (!p) { root.appendChild(el('h2', { id: 'path-detail-title', text: T.choose })); root.appendChild(el('p', { class: 'meta', text: T.empty })); return; }
    var state = stateFor(p.id);
    state.read = state.read.filter(function (id) { return p.articles.indexOf(id) >= 0; });
    root.appendChild(el('p', { 'class': 'augenbraue', text: p.reviewed ? T.reviewed : T.unreviewed }));
    root.appendChild(el('h2', { id: 'path-detail-title', text: p.title }));
    root.appendChild(el('p', { text: p.description }));
    var bar = el('progress', { max: p.steps.length, value: state.read.length, 'aria-label': T.progress });
    root.appendChild(el('div', { 'class': 'path-progress' }, bar, el('span', { class: 'meta', text: state.read.length + '/' + p.steps.length + ' ' + T.read })));
    var list = el('ol', { 'class': 'path-steps' });
    p.steps.forEach(function (s, i) {
      var isRead = state.read.indexOf(s.id) >= 0, item = el('li', { 'class': 'path-step' + (isRead ? ' read' : '') + (i === state.current ? ' current' : '') });
      item.appendChild(el('span', { 'class': 'path-step-number', text: String(i + 1) }));
      var link = el('a', { href: '../index.html#/a/' + encodeURIComponent(s.id), text: s.title });
      link.addEventListener('click', function () { state.current = i; saveProgress(); });
      item.appendChild(link); item.appendChild(el('span', { class: 'meta', text: s.domain }));
      var toggle = el('button', { type: 'button', 'class': 'path-read', text: isRead ? T.markUnread : T.markRead });
      toggle.addEventListener('click', function () {
        var at = state.read.indexOf(s.id);
        if (at >= 0) state.read.splice(at, 1); else state.read.push(s.id);
        state.current = Math.min(i + 1, p.steps.length - 1); saveProgress(); renderList(); renderDetail();
        document.getElementById('paths-status').textContent = s.title + ': ' + (state.read.indexOf(s.id) >= 0 ? T.read : T.markUnread);
      });
      item.appendChild(toggle); list.appendChild(item);
    });
    root.appendChild(list);
    var next = nextStep(p, state), allRead = state.read.length === p.steps.length;
    var nextButton = el('button', { type: 'button', 'class': 'knopf', text: allRead ? T.restart : T.next + ': ' + next.title });
    nextButton.addEventListener('click', function () { state.current = p.steps.indexOf(next); saveProgress(); location.href = '../index.html#/a/' + encodeURIComponent(next.id); });
    root.appendChild(nextButton);
  }
  function theme() {
    var b = document.getElementById('theme');
    function sync() { var dark = document.documentElement.getAttribute('data-theme') !== 'light'; b.setAttribute('aria-pressed', dark ? 'false' : 'true'); b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
    b.addEventListener('click', function () { var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; document.documentElement.setAttribute('data-theme', next); try { localStorage.setItem('alex-theme', next); } catch (e) {} sync(); }); sync();
  }
  theme();
  loadData().then(function (d) {
    data = d && Array.isArray(d.items) ? d : { items: [] };
    document.getElementById('paths-notice').textContent = data.notice || 'Machine-generated paths; human review required.';
    if (data.items.length) selected = data.items[0].id;
    renderList(); renderDetail();
  }).catch(function () {
    document.getElementById('paths-notice').textContent = T.error;
    renderList(); renderDetail();
  });
})();
