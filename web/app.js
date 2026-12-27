/* Alexandria front end. Vanilla JS, no external resources. All DOM is built with
 * createElement/textContent; the Markdown renderer only emits whitelisted elements. */
(function () {
  'use strict';
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : 'web/'; })();
  var FILE = location.protocol === 'file:';
  var Q_LABEL = ['KI-Entwurf', 'Mechanisch bereinigt', 'KI-Review (Sonnet)', 'Review + Faktencheck'];
  var Q_SHORT = ['Entwurf', 'Bereinigt', 'Review', 'Faktencheck'];
  var ST_LABEL = { planned: 'Geplant', drafted: 'Entworfen', gate_failed: 'Prüfung fehlgeschlagen', reviewed: 'Reviewt', approved: 'Freigegeben', published: 'Veröffentlicht' };
  var LEN_LABEL = { short: 'Kurz (< 720 Wörter)', medium: 'Mittel (720–860)', long: 'Lang (> 860)' };
  var APP = { cache: {}, engine: null, enginePromise: null };

  // ---------- helpers ----------
  function el(tag, props) {
    var n = document.createElement(tag), i, c;
    if (props) for (var k in props) {
      var v = props[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) { c.forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); }
      else n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function $(s, r) { return (r || document).querySelector(s); }
  function parts(list) { return list.map(function (p) { return p.m ? el('mark', { text: p.t }) : document.createTextNode(p.t); }); }
  function nf(n) { return Number(n).toLocaleString('de-DE'); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function A(href, text, cls, extra) { var o = { href: href, text: text, class: cls }; if (extra) for (var k in extra) o[k] = extra[k]; return el('a', o); }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadData(name) {
    if (APP.cache[name]) return APP.cache[name];
    var p;
    if (FILE) {
      p = loadScript(BASE + 'data/' + name + '.js').then(function () { return window.ALEX[name]; });
    } else {
      p = fetch(BASE + 'data/' + name + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { return loadScript(BASE + 'data/' + name + '.js').then(function () { return window.ALEX[name]; }); });
    }
    APP.cache[name] = p; return p;
  }
  function loadArticle(id) {
    var key = 'a:' + id;
    if (APP.cache[key]) return APP.cache[key];
    var p;
    function fallback() {
      return Promise.all([loadData('corpus'), loadData('related')]).then(function (r) {
        var it = APP.byId[id]; if (!it) throw new Error('not found');
        return { id: id, t: it.t, d: it.d, dn: it.dn, sub: it.sub, md: r[0][id], w: it.w, st: it.st, s: it.s, q: it.q, stg: it.stg, v: it.v, rn: [], fn: [], gate: [], fc: null, urls: [], fcs: [],
          rel: (r[1][id] || []).map(function (x) { return { id: x[0], t: APP.byId[x[0]].t, sc: x[1], ex: x[2] }; }), partial: true };
      });
    }
    if (FILE) p = fallback();
    else p = fetch(BASE + 'a/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(fallback);
    APP.cache[key] = p; return p;
  }
  function getEngine() {
    if (APP.engine) return Promise.resolve(APP.engine);
    if (!APP.enginePromise) APP.enginePromise = Promise.all([loadData('index'), loadData('corpus')]).then(function (r) {
      APP.engine = window.AlexSearch.create(r[0], r[1]); return APP.engine;
    });
    return APP.enginePromise;
  }

  // ---------- markdown ----------
  var SAFE_URL = /^(https?:\/\/|mailto:)/i;
  function inline(str, ctx) {
    var out = [], re = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|((?<![\w])_[^_\n]+_(?![\w]))|(\[[^\]\n]+\]\([^)\s]+\))|(\[VERIFY\])/g, last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push(str.slice(last, m.index));
      var t = m[0];
      if (m[1]) out.push(el('code', { text: t.slice(1, -1) }));
      else if (m[2]) out.push(el('strong', null, inline(t.slice(2, -2), ctx)));
      else if (m[3]) out.push(el('em', null, inline(t.slice(1, -1), ctx)));
      else if (m[4]) out.push(el('em', null, inline(t.slice(1, -1), ctx)));
      else if (m[5]) {
        var mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
        if (SAFE_URL.test(mm[2])) out.push(el('a', { href: mm[2], rel: 'noopener noreferrer nofollow', target: '_blank' }, inline(mm[1], ctx)));
        else out.push(mm[1]);
      } else if (m[6]) out.push(el('mark', { class: 'verify', title: 'Offene Faktenprüfung', text: '[VERIFY]' }));
      last = m.index + t.length;
    }
    if (last < str.length) out.push(str.slice(last));
    return out;
  }
  function slugify(s) { return window.AlexSearch.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'abschnitt'; }
  function plainInline(s) { return s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, ''); }

  function renderMarkdown(md, ctx) {
    var lines = md.replace(/\r\n?/g, '\n').split('\n'), root = document.createDocumentFragment(), toc = [], used = {};
    var i = 0, inSee = false;
    function isBlockStart(l) { return /^(#{1,6}\s|```|>\s?|\s*([-*+]|\d+\.)\s+|\s*(-{3,}|\*{3,})\s*$|\|)/.test(l); }
    function linkTitle(text) {
      var id = ctx && ctx.linkTitle ? ctx.linkTitle(plainInline(text).trim()) : null;
      return id ? el('a', { href: '#/a/' + id, text: plainInline(text).trim() }) : null;
    }
    while (i < lines.length) {
      var l = lines[i], m;
      if (!l.trim()) { i++; continue; }
      if ((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))) {
        var lvl = Math.min(m[1].length, 4), txt = plainInline(m[2]);
        var rel = /^Related:\s*(.+)$/i.exec(txt);
        if (rel) {
          var p = el('p', { class: 'related-line' }, el('strong', { text: 'Verwandt: ' }));
          rel[1].split('|').forEach(function (x, ix) { if (ix) p.appendChild(document.createTextNode(' · ')); var a = linkTitle(x); p.appendChild(a || document.createTextNode(x.trim())); });
          root.appendChild(p); inSee = false; i++; continue;
        }
        var id = slugify(txt); if (used[id]) { used[id]++; id += '-' + used[id]; } else used[id] = 1;
        inSee = /^(see also|related( topics| concepts)?|siehe auch)$/i.test(txt.trim());
        var tag = 'h' + Math.max(lvl, 2);
        root.appendChild(el(tag, { id: 'sec-' + id }, inline(m[2], ctx)));
        if (lvl <= 3) toc.push({ level: Math.max(lvl, 2), text: txt, id: 'sec-' + id });
        i++; continue;
      }
      if (/^```/.test(l)) {
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++; root.appendChild(el('pre', null, el('code', { text: code.join('\n') }))); continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { root.appendChild(el('hr')); i++; continue; }
      if (/^\|/.test(l) && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1])) {
        var rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        var cells = function (r) { return r.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); }); };
        var head = cells(rows[0]), body = rows.slice(2);
        root.appendChild(el('div', { class: 'tablewrap' }, el('table', null,
          el('thead', null, el('tr', null, head.map(function (c) { return el('th', { scope: 'col' }, inline(c, ctx)); }))),
          el('tbody', null, body.map(function (r) { return el('tr', null, cells(r).map(function (c) { return el('td', null, inline(c, ctx)); })); })))));
        continue;
      }
      if (/^>\s?/.test(l)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        root.appendChild(el('blockquote', null, el('p', null, inline(q.join(' '), ctx)))); continue;
      }
      if (/^\s*([-*+]|\d+\.)\s+/.test(l)) {
        var stack = [], top = null;
        while (i < lines.length && lines[i].trim() && (/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
          var lm = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i]);
          if (!lm) { if (top) { var last = top.list.lastChild; if (last) last.appendChild(document.createTextNode(' ' + lines[i].trim())); } i++; continue; }
          var depth = Math.floor(lm[1].length / 2), ordered = /\d/.test(lm[2]);
          while (stack.length && stack[stack.length - 1].depth > depth) stack.pop();
          if (!stack.length || stack[stack.length - 1].depth < depth) {
            var ul = el(ordered ? 'ol' : 'ul');
            if (stack.length) { var par = stack[stack.length - 1].list.lastChild; (par || stack[stack.length - 1].list).appendChild(ul); } else root.appendChild(ul);
            stack.push({ depth: depth, list: ul });
          }
          top = stack[stack.length - 1];
          var li = el('li'), linked = inSee ? linkTitle(lm[3]) : null;
          if (linked) li.appendChild(linked); else inline(lm[3], ctx).forEach(function (x) { li.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
          top.list.appendChild(li); i++;
        }
        continue;
      }
      var para = [l]; i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) para.push(lines[i++]);
      root.appendChild(el('p', null, inline(para.join(' '), ctx)));
    }
    return { node: root, toc: toc };
  }

  // ---------- badges ----------
  function badge(text, cls, title) { return el('span', { class: 'badge ' + (cls || ''), title: title }, text); }
  function qBadge(q) { return badge(['KI-Entwurf', 'Mechanisch bereinigt', 'KI-Review', 'Review + Faktencheck'][q], 'q' + q, Q_LABEL[q]); }
  function miniBadges(it) {
    var b = [qBadge(it.q)];
    if (it.s) b.push(badge('Sensibel', 'warn', 'Sensibler Bereich: braucht menschliche Prüfung'));
    if (it.v) b.push(badge(it.v + ' [VERIFY]', 'warn', 'Offene Faktenprüfungen'));
    return b;
  }

  // ---------- state ----------
  function boot() {
    Promise.all([loadData('index'), loadData('tree'), loadData('stats')]).then(function (r) {
      APP.index = r[0]; APP.tree = r[1]; APP.stats = r[2];
      APP.byId = {}; APP.titleMap = {};
      r[0].items.forEach(function (it) {
        APP.byId[it.id] = it;
        var k = window.AlexSearch.norm(it.t); (APP.titleMap[k] = APP.titleMap[k] || []).push(it);
      });
      APP.domName = {}; APP.domTree = {};
      r[1].forEach(function (d) { APP.domName[d.slug] = d.name; APP.domTree[d.slug] = d; });
      APP.order = {};
      r[1].forEach(function (d) {
        var o = []; if (d.overview) o.push(d.overview);
        d.subs.forEach(function (g) { g.items.forEach(function (it) { o.push(it.id); }); });
        o.forEach(function (id, n) { APP.order[id] = { prev: o[n - 1] || null, next: o[n + 1] || null }; });
      });
      buildNav(); initSearchBox($('#q'), $('#sugg'), $('#sform'));
      window.addEventListener('hashchange', route);
      route();
    }).catch(function (e) {
      $('#main').appendChild(el('p', { class: 'err', role: 'alert', text: 'Daten konnten nicht geladen werden: ' + e.message + '. Bitte tools/alex_site.py ausführen.' }));
    });
  }

  function linkTitleFor(dom) {
    return function (text) {
      var l = APP.titleMap[window.AlexSearch.norm(text)];
      if (!l) return null;
      for (var i = 0; i < l.length; i++) if (l[i].d === dom) return l[i].id;
      return l[0].id;
    };
  }

  // ---------- navigation tree ----------
  function buildNav() {
    var nav = $('#nav'); clear(nav);
    nav.appendChild(el('div', { class: 'navhead' }, A('#/', 'Startseite'), A('#/stats', 'Statistik'), A('#/search?q=', 'Suche')));
    var ul = el('ul', { class: 'tree', role: 'tree', 'aria-label': 'Domänen' });
    APP.tree.forEach(function (d) {
      var sub = el('ul', { role: 'group', hidden: true });
      var li = el('li', { role: 'treeitem', 'aria-expanded': 'false', 'data-dom': d.slug },
        el('div', { class: 'row' },
          el('button', { class: 'tog', type: 'button', 'aria-label': d.name + ' ein-/ausklappen', onclick: function () { toggle(li); } }, '\u25B8'),
          A('#/d/' + d.slug, d.name, 'dl'), el('span', { class: 'cnt', text: String(d.count) })), sub);
      if (d.overview) sub.appendChild(el('li', { role: 'none' }, A('#/a/' + d.overview, 'Überblick', 'al', { 'data-id': d.overview, role: 'treeitem' })));
      d.subs.forEach(function (g) {
        var items = el('ul', { role: 'group', hidden: true });
        var sli = el('li', { role: 'treeitem', 'aria-expanded': 'false', 'data-sub': g.name },
          el('div', { class: 'row' }, el('button', { class: 'tog', type: 'button', 'aria-label': g.name + ' ein-/ausklappen', onclick: function () { toggle(sli); } }, '\u25B8'),
            el('span', { class: 'sl', text: g.name, onclick: function () { toggle(sli); } }), el('span', { class: 'cnt', text: String(g.count) })), items);
        g.items.forEach(function (it) { items.appendChild(el('li', { role: 'none' }, A('#/a/' + it.id, it.t, 'al' + (it.head ? ' head' : ''), { 'data-id': it.id, role: 'treeitem' }))); });
        sub.appendChild(sli);
      });
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') document.body.classList.remove('navopen'); $('#burger').setAttribute('aria-expanded', 'false'); });
  }
  function toggle(li, force) {
    var open = force === undefined ? li.getAttribute('aria-expanded') !== 'true' : force;
    li.setAttribute('aria-expanded', open ? 'true' : 'false');
    var g = li.querySelector(':scope > ul'); if (g) g.hidden = !open;
    var t = li.querySelector(':scope > .row > .tog'); if (t) t.textContent = open ? '\u25BE' : '\u25B8';
  }
  function navSelect(dom, id) {
    var nav = $('#nav'), cur = nav.querySelector('[aria-current]');
    if (cur) cur.removeAttribute('aria-current');
    nav.querySelectorAll('li[data-dom]').forEach(function (li) { if (li.dataset.dom === dom) toggle(li, true); });
    if (id) {
      var a = nav.querySelector('a[data-id="' + id + '"]');
      if (a) {
        a.setAttribute('aria-current', 'page');
        var p = a.parentNode; while (p && p !== nav) { if (p.tagName === 'LI' && p.hasAttribute('aria-expanded')) toggle(p, true); p = p.parentNode; }
        if (a.scrollIntoView) { var r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (r.top < nr.top || r.bottom > nr.bottom) a.scrollIntoView({ block: 'center' }); }
      }
    } else {
      var d = nav.querySelector('li[data-dom="' + dom + '"] > .row > a'); if (d) d.setAttribute('aria-current', 'page');
    }
  }

  // ---------- routing ----------
  function route() {
    var h = location.hash.replace(/^#/, '') || '/', qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h, qs = new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : '');
    var main = $('#main'), m;
    document.body.classList.remove('navopen');
    if (path.indexOf('/search') !== 0) $('#q').value = '';
    var out;
    try {
      if ((m = /^\/a\/(.+)$/.exec(path))) out = viewArticle(decodeURIComponent(m[1]));
      else if ((m = /^\/d\/(.+)$/.exec(path))) out = viewDomain(decodeURIComponent(m[1]));
      else if (path === '/search') out = viewSearch(qs);
      else if (path === '/stats') out = viewStats();
      else if (path === '/' || path === '') out = viewHome();
      else out = notFound();
    } catch (e) { out = Promise.resolve(); main.textContent = 'Fehler: ' + e.message; if (window.console) console.error(e); }
    return out;
  }
  function setPage(title, node, dom, id, keepScroll) {
    var main = $('#main'); clear(main); main.appendChild(node);
    document.title = (title ? title + ' – ' : '') + 'Alexandria';
    if (!keepScroll) { window.scrollTo(0, 0); }
    navSelect(dom, id);
  }
  function notFound() { setPage('Nicht gefunden', el('div', { class: 'page' }, el('h1', { text: 'Nicht gefunden' }), el('p', null, 'Diese Seite gibt es nicht. ', A('#/', 'Zur Startseite'))), null, null); return Promise.resolve(); }
  function crumbs(list) {
    return el('nav', { class: 'crumbs', 'aria-label': 'Brotkrumen' }, el('ol', null, list.map(function (c, i) {
      return el('li', null, c[1] ? A(c[1], c[0]) : el('span', { 'aria-current': 'page', text: c[0] }));
    })));
  }

  // ---------- home ----------
  function stackBar(q, total, label) {
    var bar = el('div', { class: 'bar', role: 'img', 'aria-label': label });
    q.forEach(function (n, i) { if (n) bar.appendChild(el('span', { class: 'seg q' + i, style: 'width:' + (100 * n / total) + '%', title: Q_LABEL[i] + ': ' + n })); });
    return bar;
  }
  function legend() {
    return el('ul', { class: 'legend' }, [0, 1, 2, 3].map(function (i) { return el('li', null, el('span', { class: 'sw q' + i }), Q_LABEL[i]); }));
  }
  function viewHome() {
    var S = APP.stats, page = el('div', { class: 'page home' });
    var big = el('input', { type: 'search', id: 'bigq', class: 'bigq', placeholder: 'Wissen durchsuchen, z. B. neural network', 'aria-label': 'Suche', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'bigsugg', 'aria-autocomplete': 'list' });
    var bs = el('ul', { id: 'bigsugg', class: 'sugg', role: 'listbox', hidden: true });
    var form = el('form', { class: 'hero-form', role: 'search' }, big, bs, el('button', { type: 'submit', class: 'btn', text: 'Suchen' }));
    page.appendChild(el('section', { class: 'hero' }, el('h1', { text: 'Alexandria' }),
      el('p', { class: 'lead', text: 'Eine von KI geschriebene Enzyklopädie: ' + S.total + ' Werke in ' + S.domains.length + ' Wissensgebieten. Jeder Text ist ein KI-Entwurf und noch nicht menschlich freigegeben.' }), form));
    initSearchBox(big, bs, form);
    var rev = S.q[2] + S.q[3];
    page.appendChild(el('ul', { class: 'kpis', 'aria-label': 'Kennzahlen' },
      kpi(S.total, 'Werke'), kpi(S.domains.length, 'Wissensgebiete'), kpi(nf(S.words), 'Wörter'),
      kpi(rev, 'KI-Review (' + pct(rev, S.total) + ' %)'), kpi(S.q[3], 'mit Faktencheck'), kpi(S.verify, 'offene [VERIFY]'), kpi(0, 'menschlich freigegeben')));
    page.appendChild(el('h2', { text: 'Wissensgebiete' }));
    page.appendChild(el('div', { class: 'legendrow' }, legend()));
    page.appendChild(el('div', { class: 'cards' }, S.domains.map(function (d) {
      var done = d.q[2] + d.q[3];
      return el('a', { class: 'card', href: '#/d/' + d.slug },
        el('h3', { text: d.name }),
        el('p', { class: 'meta', text: d.total + ' Artikel · ' + pct(done, d.total) + ' % reviewt' + (d.sensitive ? ' · sensibel' : '') }),
        stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')));
    })));
    page.appendChild(el('h2', { text: 'Zuletzt verbessert' }));
    page.appendChild(el('ul', { class: 'recent' }, S.recent.map(function (r) {
      return el('li', null, A('#/a/' + r.id, r.t), el('span', { class: 'meta', text: ' ' + r.dn + ' · ' + r.d + ' · ' }), qBadge(r.q));
    })));
    page.appendChild(el('h2', { text: 'A–Z-Index' }));
    var az = el('div', { class: 'az' }), letters = {};
    APP.index.items.slice().sort(function (a, b) { return a.t.localeCompare(b.t, 'en'); }).forEach(function (it) {
      var L = it.t.charAt(0).toUpperCase(); if (!/[A-Z]/.test(L)) L = '#'; (letters[L] = letters[L] || []).push(it);
    });
    var keys = Object.keys(letters).sort(), list = el('ul', { class: 'azlist' }), nav = el('div', { class: 'azn', role: 'group', 'aria-label': 'Buchstabe wählen' });
    function show(L) {
      clear(list);
      letters[L].forEach(function (it) { list.appendChild(el('li', null, A('#/a/' + it.id, it.t), el('span', { class: 'meta', text: ' ' + it.dn }))); });
      nav.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === L ? 'true' : 'false'); });
    }
    keys.forEach(function (L) { nav.appendChild(el('button', { type: 'button', class: 'letter', 'aria-pressed': 'false', text: L, onclick: function () { show(L); } })); });
    az.appendChild(nav); az.appendChild(list); page.appendChild(az);
    show(keys[0]);
    setPage('', page, null, null);
    return Promise.resolve();
  }
  function kpi(v, l) { return el('li', null, el('strong', { text: String(v) }), el('span', { text: l })); }

  // ---------- domain ----------
  function viewDomain(slug) {
    var d = APP.domTree[slug]; if (!d) return notFound();
    var st = APP.stats.domains.filter(function (x) { return x.slug === slug; })[0];
    var page = el('div', { class: 'page' });
    page.appendChild(crumbs([['Start', '#/'], [d.name, null]]));
    page.appendChild(el('h1', { text: d.name }));
    page.appendChild(el('p', { class: 'lead', text: st.total + ' Artikel in ' + d.subs.length + ' Unterthemen · ' + nf(st.words) + ' Wörter' + (st.sensitive ? ' · ' + st.sensitive + ' sensibel (menschliche Prüfung nötig)' : '') + (st.verify ? ' · ' + st.verify + ' offene [VERIFY]' : '') }));
    page.appendChild(stackBar(st.q, st.total, d.name + ': ' + st.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')));
    page.appendChild(legend());
    if (d.overview) {
      var o = APP.byId[d.overview];
      page.appendChild(el('p', { class: 'overview' }, A('#/a/' + o.id, 'Überblicksartikel: ' + o.t), ' ', miniBadges(o)));
    }
    d.subs.forEach(function (g) {
      var sec = el('section', { class: 'group' }, el('h2', null, g.name, el('span', { class: 'meta', text: ' ' + g.count })));
      var ul = el('ul', { class: 'artlist' });
      g.items.forEach(function (it) {
        var x = APP.byId[it.id];
        ul.appendChild(el('li', null, el('div', { class: 'at' }, A('#/a/' + x.id, x.t), ' ', miniBadges(x)), el('p', { class: 'sum', text: x.sum })));
      });
      sec.appendChild(ul); page.appendChild(sec);
    });
    setPage(d.name, page, slug, null);
    return Promise.resolve();
  }

  // ---------- article ----------
  function viewArticle(id) {
    var it = APP.byId[id]; if (!it) return notFound();
    navSelect(it.d, id);
    $('#main').setAttribute('aria-busy', 'true');
    return loadArticle(id).then(function (a) {
      $('#main').removeAttribute('aria-busy');
      var ctx = { linkTitle: linkTitleFor(a.d) };
      var r = renderMarkdown(a.md, ctx);
      var page = el('div', { class: 'page article' });
      var cr = [['Start', '#/'], [a.dn, '#/d/' + a.d]];
      if (a.sub && a.sub !== a.t) cr.push([a.sub, null]);
      cr.push([a.t, null]);
      page.appendChild(crumbs(cr));
      page.appendChild(el('h1', { text: a.t }));
      var b = el('div', { class: 'badges', role: 'list', 'aria-label': 'Status dieses Artikels' });
      function add(x) { x.setAttribute('role', 'listitem'); b.appendChild(x); }
      add(badge('KI-Entwurf', 'q0', 'Erster Text von einem Sprachmodell (NVIDIA Nemotron)'));
      if (a.stg.indexOf('fixed') >= 0) add(badge('Mechanisch bereinigt', 'q1', 'Formale Gate-Prüfung und automatische Korrekturen'));
      if (a.stg.indexOf('review') >= 0) add(badge('KI-Review (Sonnet)', 'q2', 'Von Claude Sonnet überarbeitet' + (a.rq ? ' · Einschätzung: ' + a.rq : '')));
      if (a.stg.indexOf('factcheck') >= 0) {
        var c = a.fc && a.fc.counts || {};
        add(badge('Faktencheck' + (a.fc ? ': ' + (c.CONFIRMED || 0) + ' bestätigt, ' + (c.PARTLY || 0) + ' teils, ' + (c.CONTRADICTED || 0) + ' widerlegt' : ''), c.CONTRADICTED ? 'bad' : 'q3', 'Automatischer Abgleich mit Websuche (KI-gestützt)'));
      }
      if (a.stg.indexOf('factfix') >= 0) add(badge('Fakten korrigiert', 'q3', 'Nach dem Faktencheck wurden Aussagen korrigiert'));
      if (a.s) add(badge('Sensibel', 'warn', 'Religion, Recht, Medizin oder Finanzen: 100 % menschliche Prüfung vorgesehen'));
      if (a.v) add(badge(a.v + ' offene [VERIFY]', 'warn', 'Markierte Aussagen konnten nicht bestätigt werden'));
      add(badge(nf(a.w) + ' Wörter', 'plain'));
      add(badge('Status: ' + (ST_LABEL[a.st] || a.st), 'plain'));
      page.appendChild(b);
      page.appendChild(el('div', { class: 'notice', role: 'note' }, el('strong', { text: 'KI-generiert, nicht menschlich freigegeben. ' }),
        'Dieser Text wurde von einem Sprachmodell geschrieben und ist nicht von Menschen geprüft. Fehler sind möglich' + (a.s ? '; für medizinische, rechtliche, finanzielle oder religiöse Entscheidungen bitte nicht verwenden.' : '.')));
      var layout = el('div', { class: 'alayout' });
      var body = el('div', { class: 'abody' }); body.appendChild(r.node);
      if (r.toc.length > 1) {
        var tocn = el('nav', { class: 'toc', 'aria-label': 'Inhaltsverzeichnis' }, el('h2', { text: 'Inhalt' }),
          el('ol', null, r.toc.map(function (t) {
            return el('li', { class: 'l' + t.level }, el('a', { href: '#/a/' + id + '?s=' + t.id, text: t.text, onclick: function (e) { e.preventDefault(); var n = document.getElementById(t.id); if (n) { n.scrollIntoView({ behavior: 'smooth', block: 'start' }); n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); } } }));
          })));
        layout.appendChild(tocn);
      }
      layout.appendChild(body);
      page.appendChild(layout);
      // review info
      if ((a.rn && a.rn.length) || (a.fn && a.fn.length)) {
        var det = el('details', { class: 'box' }, el('summary', { text: 'Review- und Korrekturnotizen' }));
        if (a.rn && a.rn.length) { det.appendChild(el('h3', { text: 'Review (Sonnet)' })); det.appendChild(el('ul', null, a.rn.map(function (x) { return el('li', { text: String(x) }); }))); }
        if (a.fn && a.fn.length) { det.appendChild(el('h3', { text: 'Mechanische Korrekturen' })); det.appendChild(el('ul', null, a.fn.map(function (x) { return el('li', { text: String(x) }); }))); }
        page.appendChild(det);
      }
      // sources
      var src = el('section', { class: 'box' }, el('h2', { text: 'Quellen' }));
      var has = false;
      if (a.urls && a.urls.length) { has = true; src.appendChild(el('ul', null, a.urls.map(function (u) { return el('li', null, SAFE_URL.test(u) ? el('a', { href: u, rel: 'noopener noreferrer nofollow', target: '_blank', text: u }) : u); }))); }
      if (a.fcs && a.fcs.length) {
        has = true; src.appendChild(el('p', { class: 'meta', text: 'Beim Faktencheck herangezogene Websites (' + (a.fc ? a.fc.n : '') + ' geprüfte Aussagen):' }));
        src.appendChild(el('ul', { class: 'inline' }, a.fcs.map(function (s) { return el('li', null, SAFE_URL.test(s.u || '') ? el('a', { href: s.u, rel: 'noopener noreferrer nofollow', target: '_blank', text: s.t }) : s.t); })));
      }
      if (!has) src.appendChild(el('p', { class: 'meta', text: 'Keine Quellen im Text. Belege fehlen noch und müssen vor einer Freigabe ergänzt werden.' }));
      page.appendChild(src);
      // related
      if (a.rel && a.rel.length) {
        page.appendChild(el('section', { class: 'box' }, el('h2', { text: 'Verwandte Artikel' }), el('ul', { class: 'artlist compact' }, a.rel.map(function (x) {
          var y = APP.byId[x.id];
          return el('li', null, el('div', { class: 'at' }, A('#/a/' + y.id, y.t), el('span', { class: 'meta', text: ' ' + y.dn + (x.ex ? ' · verlinkt' : '') })), el('p', { class: 'sum', text: y.sum }));
        }))));
      }
      var pn = APP.order[id] || {};
      var nv = el('nav', { class: 'pn', 'aria-label': 'Vorheriger und nächster Artikel in ' + a.dn });
      nv.appendChild(pn.prev ? el('a', { class: 'prev', href: '#/a/' + pn.prev }, el('small', { text: '\u2190 Vorheriger' }), el('span', { text: APP.byId[pn.prev].t })) : el('span'));
      nv.appendChild(pn.next ? el('a', { class: 'next', href: '#/a/' + pn.next }, el('small', { text: 'Nächster \u2192' }), el('span', { text: APP.byId[pn.next].t })) : el('span'));
      page.appendChild(nv);
      if (a.partial) page.appendChild(el('p', { class: 'meta', text: 'Offline-Ansicht (file://): Review-Notizen und Quellen werden nur über einen Webserver geladen.' }));
      setPage(a.t, page, a.d, id);
      $('#main').focus({ preventScroll: true });
    }).catch(function (e) { $('#main').removeAttribute('aria-busy'); if (window.console) console.error(e); notFound(); });
  }

  // ---------- search box + suggestions ----------
  function initSearchBox(input, list, form) {
    if (!input || input.__init) return; input.__init = true;
    var items = [], sel = -1, timer = null;
    function hide() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); sel = -1; }
    function paint() {
      clear(list); sel = -1;
      if (!items.length) return hide();
      items.forEach(function (s, i) {
        list.appendChild(el('li', { id: list.id + '-' + i, role: 'option', 'aria-selected': 'false', onmousedown: function (e) { e.preventDefault(); pick(i); } },
          el('span', { class: 'stype', text: s.type === 'title' ? 'Artikel' : 'Begriff' }), ' ', s.text));
      });
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    function mark(i) {
      var lis = list.children; for (var k = 0; k < lis.length; k++) lis[k].setAttribute('aria-selected', k === i ? 'true' : 'false');
      sel = i; if (i >= 0) input.setAttribute('aria-activedescendant', list.id + '-' + i); else input.removeAttribute('aria-activedescendant');
    }
    function pick(i) {
      var s = items[i]; hide();
      if (s.type === 'title') { location.hash = '#/a/' + s.id; input.blur(); } else { input.value = s.text; go(s.text); }
    }
    function go(q) { hide(); location.hash = '#/search?q=' + encodeURIComponent(q); }
    function update() {
      var v = input.value.trim(); if (!v) return hide();
      getEngine().then(function (e) { if (input.value.trim() !== v) return; items = e.suggest(v, 8); paint(); });
    }
    input.addEventListener('focus', function () { getEngine(); });
    input.addEventListener('input', function () {
      clearTimeout(timer); timer = setTimeout(update, 90);
      if (/^\/search/.test(location.hash.slice(1)) && input.id === 'q') { clearTimeout(APP.liveT); APP.liveT = setTimeout(function () { liveSearch(input.value); }, 280); }
    });
    input.addEventListener('blur', function () { setTimeout(hide, 120); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { if (!list.hidden) { e.preventDefault(); mark((sel + 1) % items.length); } else if (input.id === 'q' || input.id === 'bigq') { var f = $('.res a.rt'); if (f && /^\/search/.test(location.hash.slice(1))) { e.preventDefault(); f.focus(); } } }
      else if (e.key === 'ArrowUp' && !list.hidden) { e.preventDefault(); mark((sel - 1 + items.length) % items.length); }
      else if (e.key === 'Enter') { e.preventDefault(); if (sel >= 0 && !list.hidden) pick(sel); else go(input.value.trim()); }
      else if (e.key === 'Escape') { if (!list.hidden) hide(); else { input.value = ''; if (/^\/search/.test(location.hash.slice(1))) liveSearch(''); } }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (sel >= 0 && !list.hidden) pick(sel); else go(input.value.trim()); });
  }
  function liveSearch(q) {
    var cur = new URLSearchParams(location.hash.replace(/^#\/search\??/, ''));
    cur.set('q', q);
    history.replaceState(null, '', '#/search?' + cur.toString());
    route();
  }

  // ---------- search page ----------
  function viewSearch(qs) {
    var q = qs.get('q') || '';
    $('#q').value = q;
    var filters = { d: split(qs.get('d')), st: split(qs.get('st')), q: split(qs.get('ql')), len: split(qs.get('len')), s: qs.get('s') === '1', v: qs.get('v') === '1' };
    var sort = qs.get('sort') || 'rel';
    var page = el('div', { class: 'page search' });
    page.appendChild(el('h1', { text: q ? 'Suche: ' + q : 'Suche' }));
    var box = el('div', { class: 'sbox' });
    page.appendChild(box);
    if (!q.trim()) {
      box.appendChild(el('div', { class: 'help' }, el('p', { text: 'Tippfehler, Präfixe, Deutsch und Englisch werden verstanden.' }),
        el('ul', null, el('li', null, el('code', { text: '"black death"' }), ' – exakte Phrase'), el('li', null, el('code', { text: 'pope -avignon' }), ' – Wort ausschließen'),
          el('li', null, el('code', { text: 'ML' }), ', ', el('code', { text: 'maschinelles Lernen' }), ' – Synonyme und Abkürzungen'), el('li', null, el('code', { text: 'neural netwrk' }), ' – Tippfehler'),
          el('li', null, el('kbd', { text: '/' }), ' Suche fokussieren · ', el('kbd', { text: '\u2193' }), ' ', el('kbd', { text: 'Enter' }), ' Trefferliste · ', el('kbd', { text: 'Esc' }), ' leeren'))));
      setPage('Suche', page, null, null);
      return Promise.resolve();
    }
    box.appendChild(el('p', { class: 'meta', role: 'status', text: 'Suche läuft …' }));
    setPage('Suche: ' + q, page, null, null, true);
    return getEngine().then(function (E) {
      if (location.hash.replace(/^#/, '').indexOf('/search') !== 0) return;
      var t0 = (window.performance || Date).now();
      var R = E.search(q, { filters: filters, sort: sort });
      var ms = Math.round((window.performance || Date).now() - t0);
      clear(box);
      var layout = el('div', { class: 'slayout' });
      layout.appendChild(facetPanel(R, filters, qs));
      var res = el('div', { class: 'res', 'aria-live': 'polite' });
      var head = el('div', { class: 'reshead' },
        el('p', { class: 'meta', role: 'status', text: R.total + ' Treffer' + (R.total !== R.all ? ' von ' + R.all : '') + ' · ' + ms + ' ms' }));
      var sel = el('select', { id: 'sortsel', 'aria-label': 'Sortierung', onchange: function () { setParam(qs, 'sort', sel.value === 'rel' ? '' : sel.value); } },
        [['rel', 'Relevanz'], ['az', 'A–Z'], ['len', 'Länge'], ['status', 'Qualität/Status']].map(function (o) { return el('option', { value: o[0], selected: o[0] === sort, text: o[1] }); }));
      head.appendChild(el('label', { class: 'sortl' }, 'Sortieren: ', sel));
      res.appendChild(head);
      if (R.suggestion && R.suggestion.toLowerCase() !== q.toLowerCase()) {
        res.appendChild(el('p', { class: 'dym' }, 'Meintest du: ', el('a', { href: '#/search?q=' + encodeURIComponent(R.suggestion), text: R.suggestion }), ' ?'));
      }
      var ol = el('ol', { class: 'results' }); res.appendChild(ol);
      var shown = 0, more = el('button', { type: 'button', class: 'btn more', text: 'Mehr anzeigen' });
      function renderMore() {
        R.results.slice(shown, shown + 25).forEach(function (r) {
          var it = r.it;
          ol.appendChild(el('li', { class: 'hit' },
            el('h3', null, el('a', { class: 'rt', href: '#/a/' + it.id }, parts(E.highlight(it.t, R.terms)))),
            el('div', { class: 'path', text: it.dn + (it.sub ? ' › ' + it.sub : '') }),
            el('p', { class: 'snip' }, parts(E.snippet(r, R))),
            el('div', { class: 'badges small' }, miniBadges(it), badge(nf(it.w) + ' Wörter', 'plain'))));
        });
        shown = Math.min(R.results.length, shown + 25);
        more.hidden = shown >= R.results.length;
      }
      more.addEventListener('click', renderMore);
      renderMore();
      if (!R.total) res.insertBefore(el('div', { class: 'empty' }, el('p', { text: 'Keine Treffer.' }), el('p', { class: 'meta', text: 'Versuche weniger Wörter, entferne Filter oder prüfe die Schreibweise.' })), ol);
      res.appendChild(more);
      ol.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        var links = Array.prototype.slice.call(ol.querySelectorAll('a.rt')), i = links.indexOf(document.activeElement);
        if (i < 0) return; e.preventDefault();
        if (e.key === 'ArrowDown') { if (i + 1 >= links.length && shown < R.results.length) { renderMore(); links = Array.prototype.slice.call(ol.querySelectorAll('a.rt')); } if (links[i + 1]) links[i + 1].focus(); }
        else if (i === 0) $('#q').focus(); else links[i - 1].focus();
      });
      layout.appendChild(res); box.appendChild(layout);
    });
  }
  function split(s) { return s ? s.split(',').filter(Boolean) : []; }
  function setParam(qs, k, v) {
    if (v === '' || v === null || v === undefined || v === false) qs.delete(k); else qs.set(k, v);
    location.hash = '#/search?' + qs.toString();
  }
  function facetPanel(R, filters, qs) {
    var p = el('aside', { class: 'facets', 'aria-label': 'Filter' }, el('h2', { text: 'Filter' }));
    function group(title, key, counts, labelOf, qkey, order) {
      var keys = (order || Object.keys(counts)).filter(function (k) { return counts[k] || (filters[key] && filters[key].indexOf(k) >= 0); });
      if (!keys.length) return;
      if (!order) keys.sort(function (a, b) { return counts[b] - counts[a]; });
      var f = el('fieldset', null, el('legend', { text: title }));
      keys.forEach(function (k) {
        var id = 'f-' + qkey + '-' + k, on = filters[key].indexOf(k) >= 0;
        f.appendChild(el('label', { class: 'fl', for: id }, el('input', { type: 'checkbox', id: id, checked: on, onchange: function () {
          var cur = filters[key].slice(), ix = cur.indexOf(k); if (ix >= 0) cur.splice(ix, 1); else cur.push(k); setParam(qs, qkey, cur.join(','));
        } }), ' ' + labelOf(k) + ' ', el('span', { class: 'cnt', text: String(counts[k] || 0) })));
      });
      p.appendChild(f);
    }
    group('Domäne', 'd', R.facets.d, function (k) { return APP.domName[k] || k; }, 'd');
    group('Qualität', 'q', R.facets.q, function (k) { return Q_LABEL[k]; }, 'ql', ['0', '1', '2', '3']);
    group('Status', 'st', R.facets.st, function (k) { return ST_LABEL[k] || k; }, 'st');
    group('Länge', 'len', R.facets.len, function (k) { return LEN_LABEL[k]; }, 'len', ['short', 'medium', 'long']);
    var f = el('fieldset', null, el('legend', { text: 'Weitere' }));
    [['s', 'Nur sensible Artikel', R.facets.s.ja], ['v', 'Mit offenen [VERIFY]', R.facets.v.ja]].forEach(function (o) {
      f.appendChild(el('label', { class: 'fl' }, el('input', { type: 'checkbox', checked: filters[o[0]], onchange: function (e) { setParam(qs, o[0], e.target.checked ? '1' : ''); } }), ' ' + o[1] + ' ', el('span', { class: 'cnt', text: String(o[2] || 0) })));
    });
    p.appendChild(f);
    if (filters.d.length || filters.q.length || filters.st.length || filters.len.length || filters.s || filters.v) {
      p.appendChild(el('button', { type: 'button', class: 'btn ghost', text: 'Filter zurücksetzen', onclick: function () { location.hash = '#/search?q=' + encodeURIComponent(qs.get('q') || ''); } }));
    }
    return p;
  }

  // ---------- stats ----------
  function viewStats() {
    var S = APP.stats, page = el('div', { class: 'page stats' });
    page.appendChild(crumbs([['Start', '#/'], ['Statistik', null]]));
    page.appendChild(el('h1', { text: 'Fortschritt und Prüfstand' }));
    page.appendChild(el('p', { class: 'lead', text: 'Stand: ' + S.built + '. Keiner der ' + S.total + ' Artikel ist menschlich freigegeben.' }));
    page.appendChild(el('ul', { class: 'kpis' }, kpi(S.total, 'Werke'), kpi(nf(S.words), 'Wörter'), kpi(S.q[2] + S.q[3], 'KI-Review'), kpi(S.q[3], 'Faktencheck'), kpi(S.verify, 'offene [VERIFY]'), kpi(S.domains.reduce(function (a, d) { return a + d.sens_open; }, 0), 'sensibel ohne Review')));
    page.appendChild(el('h2', { text: 'Status laut catalog.json' }));
    page.appendChild(el('ul', { class: 'inlinekv' }, Object.keys(S.status).map(function (k) { return el('li', { text: (ST_LABEL[k] || k) + ': ' + S.status[k] }); })));
    page.appendChild(el('h2', { text: 'Qualitätsstufen' }));
    page.appendChild(stackBar(S.q, S.total, S.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')));
    page.appendChild(legend());
    page.appendChild(el('ul', { class: 'inlinekv' }, S.q.map(function (n, i) { return el('li', { text: Q_LABEL[i] + ': ' + n }); })));
    page.appendChild(el('h2', { text: 'Fortschritt je Domäne' }));
    var rows = S.domains.map(function (d) {
      return el('tr', null, el('th', { scope: 'row' }, A('#/d/' + d.slug, d.name)), el('td', { text: String(d.total) }),
        el('td', { class: 'barcell' }, stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '))),
        el('td', { text: d.q.join(' / ') }), el('td', { text: nf(d.words) }), el('td', { text: String(d.verify) }), el('td', { text: String(d.sensitive) }), el('td', { text: String(d.sens_open) }));
    });
    page.appendChild(el('div', { class: 'tablewrap' }, el('table', { class: 'dt' },
      el('caption', { class: 'sr', text: 'Fortschritt je Domäne' }),
      el('thead', null, el('tr', null, ['Domäne', 'Werke', 'Qualität', 'Entwurf / Bereinigt / Review / Faktencheck', 'Wörter', 'VERIFY', 'Sensibel', 'Sensibel ohne Review'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
      el('tbody', null, rows))));
    page.appendChild(legend());
    page.appendChild(el('h2', null, 'Offene [VERIFY] (' + S.verify_list.length + ' Artikel)'));
    page.appendChild(el('ul', { class: 'artlist compact' }, S.verify_list.map(function (v) {
      return el('li', null, el('div', { class: 'at' }, A('#/a/' + v.id, v.t), el('span', { class: 'meta', text: ' ' + v.dn + ' · ' + v.n + '×' })), v.ctx.length ? el('p', { class: 'sum', text: '\u201E' + v.ctx[0] + '\u201C' }) : null);
    })));
    page.appendChild(el('h2', null, 'Sensible Artikel ohne Review (' + S.sens_list.length + ')'));
    page.appendChild(el('p', { class: 'meta', text: 'Religion, Recht, Medizin, Finanzen: vor einer Freigabe 100 % menschliche Prüfung.' }));
    var byDom = {};
    S.sens_list.forEach(function (x) { (byDom[x.dn] = byDom[x.dn] || []).push(x); });
    Object.keys(byDom).forEach(function (dn) {
      page.appendChild(el('details', { class: 'box' }, el('summary', { text: dn + ' (' + byDom[dn].length + ')' }),
        el('ul', null, byDom[dn].map(function (x) { return el('li', null, A('#/a/' + x.id, x.t), ' ', qBadge(x.q)); }))));
    });
    setPage('Statistik', page, null, null);
    return Promise.resolve();
  }

  // ---------- global UI ----------
  function initUI() {
    var burger = $('#burger');
    burger.addEventListener('click', function () { var o = document.body.classList.toggle('navopen'); burger.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    var root = document.documentElement;
    function setTheme(t) { root.setAttribute('data-theme', t); try { localStorage.setItem('alex-theme', t); } catch (e) { } $('#theme').setAttribute('aria-label', t === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'); $('#theme').textContent = t === 'dark' ? 'Hell' : 'Dunkel'; }
    var cur = 'light';
    try { cur = localStorage.getItem('alex-theme') || ''; } catch (e) { }
    if (!cur) cur = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    setTheme(cur);
    $('#theme').addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
    document.addEventListener('keydown', function (e) {
      var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); var big = $('#bigq'); (big || $('#q')).focus(); (big || $('#q')).select(); }
    });
  }
  initUI();
  boot();
})();
