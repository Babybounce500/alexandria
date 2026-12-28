/* Static, English-only changelog. All strings are rendered with textContent. */
(function () {
  'use strict';
  var T = {
    title: 'Changelog',
    empty: 'No dated changes are available yet.',
    error: 'Could not load the changelog.',
    draft: 'Draft created',
    review: 'AI review',
    fix: 'Mechanical corrections',
    factcheck: 'Fact check',
    status: {
      planned: 'Planned', drafted: 'Drafted', gate_failed: 'Check failed',
      reviewed: 'Reviewed', approved: 'Approved', published: 'Published'
    }
  };
  var FILE = location.protocol === 'file:';
  var BASE = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^/]*$/, '') : '';
  })();

  function el(tag, props, text) {
    var n = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'class') n.className = props[k];
      else if (k === 'text') n.textContent = props[k];
      else n.setAttribute(k, props[k]);
    });
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = src;
      s.onload = resolve; s.onerror = function () { reject(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadData() {
    if (FILE) return loadScript(BASE + 'data/changelog.js').then(function () { return window.ALEX && window.ALEX.changelog; });
    return fetch(BASE + 'data/changelog.json').then(function (r) {
      if (!r.ok) throw new Error(String(r.status)); return r.json();
    }).catch(function () {
      return loadScript(BASE + 'data/changelog.js').then(function () { return window.ALEX && window.ALEX.changelog; });
    });
  }
  function kindLabel(kind) { return T[kind] || T.review; }
  function statusLabel(status) { return T.status[status] || status || T.draft; }
  function render(data) {
    var list = document.getElementById('changelog-list');
    var items = data && Array.isArray(data.items) ? data.items : [];
    while (list.firstChild) list.removeChild(list.firstChild);
    items.forEach(function (e) {
      if (!e || !e.id || !e.t || !e.date) return;
      var item = el('li', { 'class': 'changelog-item' });
      var time = el('time', { datetime: String(e.at || e.date).replace(' ', 'T'), 'class': 'changelog-date' }, e.date);
      var link = el('a', { href: '../index.html#/a/' + encodeURIComponent(e.id), 'class': 'changelog-title' }, e.t);
      var meta = el('span', { 'class': 'meta' }, e.dn + ' · ' + kindLabel(e.kind) + ' · ' + statusLabel(e.status));
      item.appendChild(time); item.appendChild(link); item.appendChild(meta); list.appendChild(item);
    });
    document.getElementById('changelog-count').textContent = items.length ? items.length + ' recent changes' : T.empty;
    if (data && data.built) document.getElementById('changelog-built').textContent = 'Site data built: ' + data.built;
  }
  function theme() {
    var b = document.getElementById('theme');
    function sync() {
      var dark = document.documentElement.getAttribute('data-theme') !== 'light';
      b.setAttribute('aria-pressed', dark ? 'false' : 'true');
      b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    b.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('alex-theme', next); } catch (e) {}
      sync();
    });
    sync();
  }
  theme();
  loadData().then(render).catch(function () {
    document.getElementById('changelog-error').hidden = false;
    document.getElementById('changelog-count').textContent = T.error;
  });
})();
