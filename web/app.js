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
  // ---------- Wikimedia-Commons-Bilder (Daten: web/data/images.json, nur status ok) ----------
  // Nur Thumbs von upload.wikimedia.org; alles andere wird nie geladen. Texte nur per textContent.
  var IMG_HOSTS = { 'upload.wikimedia.org': 1 };
  var IMG_TXT = {
    read: 'Auf Wikipedia lesen \u2197', note: 'Bildzuordnung automatisch \u2013 ',
    report: 'Fehler melden', open: 'Bild vergr\u00f6\u00dfern', close: 'Schlie\u00dfen',
    thx: 'Bilder aus Wikimedia Commons, Hintergrund aus Wikipedia. Danke an die Freiwilligen der Wikimedia-Projekte. Wikipedia unterst\u00fctzen: ',
    pre: 'Foto/Bild: ', prePd: 'Bild: '
  };
  var ISSUES_URL = 'https://github.com/Babybounce500/alexandria/issues';
  var DONATE_URL = 'https://donate.wikimedia.org';
  function loadImages() {
    if (!APP.imgP) APP.imgP = loadData('images').then(function (d) { return d && typeof d === 'object' ? d : {}; }).catch(function () { return {}; });
    return APP.imgP;
  }
  function safeThumb(u, px) {
    try {
      var x = new URL(String(u || '')); if (x.protocol !== 'https:') return '';
      if (x.hostname === 'thumb.wikimedia.org') x.hostname = 'upload.wikimedia.org';
      if (!IMG_HOSTS[x.hostname] || !/^\/wikipedia\/(commons|en)\//.test(x.pathname)) return '';
      x.search = ''; x.hash = '';
      if (px && /\/thumb\/.*\/960px-[^/]+$/.test(x.pathname)) x.pathname = x.pathname.replace(/\/960px-([^/]+)$/, '/' + px + 'px-$1');
      return x.href;
    } catch (e) { return ''; }
  }
  function safeLink(u, re) { try { var x = new URL(String(u || '')); if (x.protocol === 'http:' && /creativecommons\.org$/.test(x.hostname)) x.protocol = 'https:'; return x.protocol === 'https:' && re.test(x.hostname) ? x.href : ''; } catch (e) { return ''; } }
  function normImg(e) {
    if (!e || typeof e !== 'object' || (e.status && e.status !== 'ok')) return null;
    var w = +e.w, h = +e.h, th = safeThumb(e.thumb);
    if (!th || !(w >= 50 && w <= 6000 && h >= 50 && h <= 6000)) return null;
    return { thumb: th, raw: e.thumb, w: Math.round(w), h: Math.round(h), license: S_(e.license, 40), author: S_(e.author, 110), 
      licenseUrl: safeLink(e.licenseUrl, /(^|\.)creativecommons\.org$/),
      commonsUrl: safeLink(e.commonsUrl, /^commons\.wikimedia\.org$/), wikipediaUrl: safeLink(e.wikipediaUrl, /(^|\.)wikipedia\.org$/) };
  }
  function imgFor(id) {
    var d = APP.images && APP.images[id], im = normImg(d); if (!im) return null;
    im.more = arr(d.more, 4).map(normImg).filter(Boolean); return im;
  }
  function extA(href, text, cls) { return el('a', { href: href, class: cls, target: '_blank', rel: 'noopener noreferrer', text: text }); }
  // Urheber, Lizenz (verlinkt), Wikimedia Commons (verlinkt). sep: ', ' (Artikel) oder ' \u00b7 ' (Folien)
  function imgCaptionParts(im, slide) {
    var p = [], sep = slide ? ' \u00b7 ' : ', ';
    if (slide) { if (im.author) { p.push(document.createTextNode(im.author)); p.push(document.createTextNode(sep)); } }
    else p.push(document.createTextNode(im.author ? IMG_TXT.pre + im.author + ', ' : IMG_TXT.prePd));
    if (im.license) p.push(im.licenseUrl ? extA(im.licenseUrl, im.license, 'lic') : el('span', { class: 'lic', text: im.license }));
    p.push(document.createTextNode(slide ? sep : ', via ')); p.push(im.commonsUrl ? extA(im.commonsUrl, 'Wikimedia Commons', 'cm') : document.createTextNode('Wikimedia Commons'));
    return p;
  }
  function imgEl(im, title, cls, opts) {
    var n = el('img', { src: safeThumb(im.raw, opts && opts.px), alt: title, width: im.w, height: im.h, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer-when-downgrade', class: cls });
    return n;
  }
  function fitPx(im, maxW, maxH) { var s = Math.min(maxW / im.w, maxH / im.h, 1); return Math.max(60, Math.round(im.w * s)); }
  function wpButton(im, cls) { return im.wikipediaUrl ? extA(im.wikipediaUrl, IMG_TXT.read, cls || 'knopf knopf-zweit wpbtn') : null; }
  function thxLine(cls) {
    return el('p', { class: cls || 'aimg-thx' }, IMG_TXT.thx, extA(DONATE_URL, 'donate.wikimedia.org'));
  }
  var LB = null;
  function closeLightbox() {
    if (!LB) return; document.removeEventListener('keydown', LB.onkey, true);
    if (LB.root.parentNode) LB.root.parentNode.removeChild(LB.root); document.body.classList.remove('lb-on');
    var f = LB.from; LB = null; if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) { } }
  }
  function openLightbox(im, title, from) {
    closeLightbox();
    var img = imgEl(im, title, 'lb-img'); img.removeAttribute('loading');
    var cap = el('figcaption', { class: 'lb-cap' }, imgCaptionParts(im));
    var close = el('button', { type: 'button', class: 'icon lb-x', 'aria-label': IMG_TXT.close + ' (Esc)', onclick: closeLightbox }, svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'));
    var root = el('div', { class: 'lb', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Bild: ' + title, onclick: function (e) { if (e.target === root || e.target.classList.contains('lb-fig')) closeLightbox(); } },
      close, el('figure', { class: 'lb-fig' }, img, cap));
    img.addEventListener('error', function () { closeLightbox(); });
    LB = { root: root, from: from };
    LB.onkey = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLightbox(); } else if (e.key === 'Tab') { e.preventDefault(); close.focus(); } };
    document.addEventListener('keydown', LB.onkey, true);
    document.body.appendChild(root); document.body.classList.add('lb-on'); close.focus({ preventScroll: true });
  }
  // Artikelfigur: Bild, Caption, Wikipedia-Knopf, Hinweis
  function articleFigure(im, title) {
    var px = fitPx(im, 340, 380);
    var img = imgEl(im, title, 'aimg-i');
    var open = el('button', { type: 'button', class: 'aimg-open', 'aria-label': IMG_TXT.open + ': ' + title, title: IMG_TXT.open, onclick: function () { openLightbox(im, title, open); } }, img);
    var fig = el('figure', { class: 'aimg-fig' }, open, el('figcaption', null, imgCaptionParts(im)));
    var act = el('div', { class: 'aimg-act' }, wpButton(im), el('p', { class: 'aimg-note' }, IMG_TXT.note, extA(ISSUES_URL, IMG_TXT.report)));
    var box = el('aside', { class: 'aimg', 'aria-label': 'Bild zum Artikel', style: '--iw:' + px + 'px' }, fig, act);
    img.addEventListener('error', function () { fig.hidden = true; box.classList.add('noimg'); });
    return box;
  }
  // Folienfigur: kein Text ueber dem Bild (CC BY-SA), Caption darunter
  function slideFigure(im, title, small) {
    var img = imgEl(im, title, 'sl-img', small ? { px: 500 } : null);
    var fig = el('figure', { class: 'sl-fig' + (small ? ' sm' : '') }, img, el('figcaption', null, imgCaptionParts(im, true)));
    img.addEventListener('error', function () { fig.hidden = true; if (fig.parentNode) { fig.parentNode.classList.remove('has-img'); fig.parentNode.classList.remove('has-fig'); } });
    return fig;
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

  // ---------- design helpers (Kursstil) ----------
  var AIC = 'https://babybounce500.github.io/ai-course-en-preview/';
  var HUE = { 'artificial-intelligence': 172, 'antiquity': 38, 'middle-ages': 22, 'crafts-and-trades': 12, 'medieval-and-ancient-technology': 48, 'catholicism': 285, 'religions-and-philosophy': 265,
    'mathematics': 228, 'physics': 205, 'chemistry': 188, 'biology-and-nature': 138, 'earth-and-space': 215, 'medicine-and-health': 350, 'engineering-and-technology': 28, 'computing-and-programming': 155,
    'economics-finance-business': 95, 'law-and-politics': 250, 'languages-and-linguistics': 318, 'literature-and-arts': 300, 'music': 332, 'food-farming-and-home': 110, 'geography-and-cultures': 62,
    'modern-history': 8, 'psychology-society-education': 275, 'sports-and-games': 180, 'curiosities-and-legends': 330 };
  var ICON = {
    'artificial-intelligence': '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    'antiquity': '<path d="M3 21h18M5 10h14M4 8l8-5 8 5M7 10v11M12 10v11M17 10v11"/>',
    'middle-ages': '<path d="M4 21V7h3v3h2V7h6v3h2V7h3v14zM10 21v-4a2 2 0 014 0v4"/>',
    'crafts-and-trades': '<path d="M13 4l7 7M4 20l9-9"/><path d="M11 6l3-3 7 7-3 3z"/>',
    'medieval-and-ancient-technology': '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900L7 7M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100"/>',
    'catholicism': '<path d="M12 3v18M7 8h10"/>',
    'religions-and-philosophy': '<path d="M12 3l2.600 6.400L21 12l-6.400 2.600L12 21l-2.600-6.400L3 12l6.400-2.600z"/>',
    'mathematics': '<path d="M3 13h3l3 7 5-16h7"/>',
    'physics': '<circle cx="12" cy="12" r="1.600"/><ellipse cx="12" cy="12" rx="9" ry="3.600"/><ellipse cx="12" cy="12" rx="9" ry="3.600" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.600" transform="rotate(120 12 12)"/>',
    'chemistry': '<path d="M9 3h6M10 3v6l-5.500 9.500A1.500 1.500 0 005.800 21h12.400a1.500 1.500 0 001.300-2.500L14 9V3M7.500 15h9"/>',
    'biology-and-nature': '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19c3-5 6-8 10-10"/>',
    'earth-and-space': '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.200" transform="rotate(-20 12 12)"/>',
    'medicine-and-health': '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    'engineering-and-technology': '<path d="M14.700 6.300a4 4 0 00-5 5L3 18l3 3 6.700-6.700a4 4 0 005-5l-2.400 2.400-2.300-.7-.7-2.300z"/>',
    'computing-and-programming': '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    'economics-finance-business': '<path d="M3 20h18M6 16v-4M11 16V8M16 16v-6M5 8l5-4 4 3 6-4"/>',
    'law-and-politics': '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
    'languages-and-linguistics': '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    'literature-and-arts': '<path d="M5 4h13a1 1 0 011 1v14H7a2 2 0 00-2 2zM5 4v17M9 8h6"/>',
    'music': '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    'food-farming-and-home': '<path d="M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 14c0-3 2.500-5 7-5 0 3.500-3 5-7 5z"/>',
    'geography-and-cultures': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    'modern-history': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    'psychology-society-education': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 010 6M17 14c3 .5 4.500 2.500 4.500 6"/>',
    'sports-and-games': '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
    'curiosities-and-legends': '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 17l.7 1.800 1.800.7-1.800.7L19 22l-.7-1.800-1.800-.7 1.800-.7z"/>',
    '_': '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/>'
  };
  function icon(slug) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICON[slug] || ICON._;   // statische, vertrauenswürdige Konstanten
    return s;
  }
  function hue(slug) { return HUE[slug] === undefined ? 170 : HUE[slug]; }
  function readMin(w) { return Math.max(1, Math.round(w / 200)); }
  function domStyle(slug) { return '--dh:' + hue(slug); }
  function examples(slug) {
    var t = APP.domTree[slug], all = [];
    t.subs.forEach(function (g) { g.items.forEach(function (it) { if (!it.head) all.push(it); }); });
    all.sort(function (a, b) { return (b.q - a.q) || (b.w - a.w); });
    return all.slice(0, 3);
  }
  function subNames(slug) { return APP.domTree[slug].subs.map(function (g) { return g.name; }).filter(function (n) { return !/^Weitere Themen$/i.test(n); }); }
  function acard(it, extra) {
    var x = APP.byId[it.id] || it;
    return el('article', { class: 'acard' + (extra ? ' ' + extra : ''), style: domStyle(x.d) },
      el('span', { class: 'dom', text: x.dn }),
      el('h3', null, A('#/a/' + x.id, x.t, 'stretch')),
      x.sum ? el('p', { class: 'sum', text: x.sum }) : null,
      el('div', { class: 'afoot' }, miniBadges(x), el('span', { class: 'lz', text: readMin(x.w) + ' Min.' })));
  }
  function svgIcon(d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s;
  }

  // ---------- navigation tree ----------
  function closeNav() {
    document.body.classList.remove('navopen');
    var b = $('#burger'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Navigation öffnen');
  }
  function buildNav() {
    var nav = $('#nav'); clear(nav);
    nav.appendChild(el('div', { class: 'navtop' }, el('span', { class: 'navtitle', text: 'Navigation' }),
      el('button', { id: 'navclose', class: 'icon', type: 'button', 'aria-label': 'Navigation schließen', onclick: function () { closeNav(); $('#burger').focus(); } }, svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'))));
    nav.appendChild(el('div', { class: 'navhead' }, A('#/', 'Start', null, { 'data-nav': 'home' }), A('#/domains', 'Wissensgebiete', null, { 'data-nav': 'domains' }),
      A('#/stats', 'Statistik', null, { 'data-nav': 'stats' }), A('#/search?q=', 'Suche', null, { 'data-nav': 'search' }), A(AIC, 'AI Course ↗', null, { rel: 'noopener' })));
    nav.appendChild(el('h2', { class: 'navh', text: 'Wissensbaum' }));
    var ul = el('ul', { class: 'tree', role: 'tree', 'aria-label': 'Domänen' });
    APP.tree.forEach(function (d) {
      var sub = el('ul', { role: 'group', hidden: true });
      var li = el('li', { role: 'treeitem', 'aria-expanded': 'false', 'data-dom': d.slug, style: domStyle(d.slug) },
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
    nav.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) closeNav(); });
    $('#scrim').addEventListener('click', closeNav);
  }
  function toggle(li, force) {
    var open = force === undefined ? li.getAttribute('aria-expanded') !== 'true' : force;
    li.setAttribute('aria-expanded', open ? 'true' : 'false');
    var g = li.querySelector(':scope > ul'); if (g) g.hidden = !open;
    var t = li.querySelector(':scope > .row > .tog'); if (t) t.textContent = open ? '\u25BE' : '\u25B8';
  }
  function navSelect(dom, id) {
    var nav = $('#nav'), cur = nav.querySelector('.tree [aria-current]');
    if (cur) cur.removeAttribute('aria-current');
    nav.querySelectorAll('li[data-dom]').forEach(function (li) { if (li.dataset.dom === dom) toggle(li, true); });
    if (id) {
      var a = nav.querySelector('a[data-id="' + id + '"]');
      if (a) {
        a.setAttribute('aria-current', 'page');
        var p = a.parentNode; while (p && p !== nav) { if (p.tagName === 'LI' && p.hasAttribute('aria-expanded')) toggle(p, true); p = p.parentNode; }
        if (a.scrollIntoView && nav.offsetParent !== null) { var r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (r.top < nr.top || r.bottom > nr.bottom) nav.scrollTop += (r.top - nr.top) - nr.height / 2; }
      }
    } else {
      var d = nav.querySelector('li[data-dom="' + dom + '"] > .row > a'); if (d) d.setAttribute('aria-current', 'page');
    }
  }
  function markNav(section) {
    document.querySelectorAll('[data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === section) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  // ---------- routing ----------
  function route() {
    var h = location.hash.replace(/^#/, '') || '/', qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h, qs = new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : '');
    var main = $('#main'), m;
    closeNav();
    var sq = $('#sq'); if (path.indexOf('/search') !== 0) { $('#q').value = ''; }
    if (!/^\/a\/[^/]+\/slides/.test(path)) closeSlides();
    var out;
    try {
      if ((m = /^\/a\/([^/]+)\/slides(?:\/(\d+))?$/.exec(path))) out = viewSlides(decodeURIComponent(m[1]), parseInt(m[2] || '1', 10) || 1);
      else if ((m = /^\/a\/(.+)$/.exec(path))) { closeSlides(); out = viewArticle(decodeURIComponent(m[1])); }
      else if ((m = /^\/d\/(.+)$/.exec(path))) out = viewDomain(decodeURIComponent(m[1]));
      else if (path === '/search') out = viewSearch(qs);
      else if (path === '/stats') out = viewStats();
      else if (path === '/domains') out = viewDomains();
      else if (path === '/' || path === '') out = viewHome();
      else out = notFound();
    } catch (e) { out = Promise.resolve(); main.textContent = 'Fehler: ' + e.message; if (window.console) console.error(e); }
    return out;
  }
  function setPage(title, node, dom, id, keepScroll, section) {
    var main = $('#main'); clear(main);
    if (keepScroll) node.classList.add('still');
    main.appendChild(node);
    document.title = (title ? title + ' – ' : '') + 'Alexandria';
    document.body.classList.toggle('has-tree', !!dom);
    APP.art = null; $('#rprog').style.transform = 'scaleX(0)';
    if (!keepScroll) { window.scrollTo(0, 0); }
    navSelect(dom, id);
    markNav(section || (dom ? 'domains' : ''));
    scrollUI();
  }
  function notFound() { setPage('Nicht gefunden', el('div', { class: 'page' }, el('span', { class: 'augenbraue', text: 'Fehler 404' }), el('h1', { text: 'Nicht gefunden' }), el('p', null, 'Diese Seite gibt es nicht. ', A('#/', 'Zur Startseite'))), null, null); return Promise.resolve(); }
  function crumbs(list) {
    return el('nav', { class: 'crumbs', 'aria-label': 'Brotkrumen' }, el('ol', null, list.map(function (c, i) {
      return el('li', null, c[1] ? A(c[1], c[0]) : el('span', { 'aria-current': 'page', text: c[0] }));
    })));
  }
  function secHead(eyebrow, title, lead, right) {
    return el('div', { class: 'abschnitt-kopf' }, el('div', null, el('span', { class: 'augenbraue', text: eyebrow }), el('h2', { text: title }), lead ? el('p', { class: 'lead', text: lead }) : null), right || null);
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
  function domainCard(d) {
    var done = d.q[2] + d.q[3], ex = examples(d.slug), subs = subNames(d.slug);
    return el('article', { class: 'card', style: domStyle(d.slug), 'data-find': (d.name + ' ' + subs.join(' ')).toLowerCase() },
      el('div', { class: 'cbody' },
        el('div', { class: 'ctop' }, el('span', { class: 'glyph' }, icon(d.slug)), el('span', { class: 'cnum' }, el('strong', { text: String(d.total) }), 'Artikel')),
        el('h3', null, A('#/d/' + d.slug, d.name, 'stretch')),
        el('p', { class: 'desc', text: subs.slice(0, 4).join(' · ') }),
        el('div', { class: 'pbar' }, stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')),
          el('span', { text: pct(done, d.total) + ' % reviewt' })),
        d.sensitive ? el('div', { class: 'badges small' }, badge('Sensibel', 'warn', 'Sensibler Bereich: braucht menschliche Prüfung')) : null),
      el('ul', { class: 'ex' }, ex.map(function (it) { return el('li', null, A('#/a/' + it.id, it.t, null, { title: it.t })); })));
  }
  var POP = ['neural network', 'Roman Empire', 'Black Death', 'blacksmithing', 'Transformer', 'Vikings', 'RAG', 'history of mathematics'];
  function chipRow(label, list) {
    return el('div', { class: 'chips' }, label ? el('span', { class: 'chips-label', text: label }) : null,
      list.map(function (t) { return A('#/search?q=' + encodeURIComponent(t), t, 'chip'); }));
  }
  function randomCard() {
    var items = APP.index.items, it = items[Math.floor(Math.random() * items.length)];
    var box = el('div', { class: 'disc-main', style: domStyle(it.d) },
      el('span', { class: 'augenbraue', text: it.dn + (it.sub && it.sub !== it.t ? ' · ' + it.sub : '') }),
      el('h3', null, A('#/a/' + it.id, it.t)), it.sum ? el('p', { class: 'sum', text: it.sum }) : null,
      el('div', { class: 'afoot badges' }, miniBadges(it), badge(readMin(it.w) + ' Min. Lesezeit', 'plain')),
      el('div', { class: 'knopf-reihe' }, A('#/a/' + it.id, 'Artikel lesen', 'knopf'),
        el('button', { type: 'button', class: 'knopf knopf-zweit', text: 'Anderen zeigen', onclick: function () { var n = randomCard(); box.parentNode.replaceChild(n, box); } })));
    return box;
  }
  function viewHome() {
    var S = APP.stats, page = el('div', { class: 'page home' });
    var big = el('input', { type: 'search', id: 'bigq', class: 'bigq', placeholder: 'Wissen durchsuchen …', 'aria-label': 'Suche', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'bigsugg', 'aria-autocomplete': 'list' });
    var bs = el('ul', { id: 'bigsugg', class: 'sugg', role: 'listbox', hidden: true });
    var form = el('form', { class: 'hero-form', role: 'search' }, big, bs, el('button', { type: 'submit', class: 'btn', text: 'Suchen' }));
    page.appendChild(el('section', { class: 'hero', 'aria-labelledby': 'h-hero' },
      el('span', { class: 'augenbraue', text: 'KI-Enzyklopädie · ' + S.total + ' Werke · ' + S.domains.length + ' Wissensgebiete' }),
      el('h1', { id: 'h-hero' }, el('span', { class: 'glow', text: 'Alexandria' })),
      el('p', { class: 'lead', text: 'Eine von KI geschriebene Enzyklopädie. Jeder Text ist ein KI-Entwurf und noch nicht menschlich freigegeben, jede Seite zeigt offen, wie weit sie geprüft ist.' }),
      form, chipRow('Beliebt:', POP),
      el('div', { class: 'knopf-reihe' }, A('#/domains', 'Alle Wissensgebiete', 'knopf'), A('#/stats', 'Prüfstand ansehen', 'knopf knopf-zweit'))));
    initSearchBox(big, bs, form);
    var rev = S.q[2] + S.q[3];
    page.appendChild(el('ul', { class: 'kpis', 'aria-label': 'Kennzahlen' },
      kpi(S.total, 'Werke'), kpi(S.domains.length, 'Wissensgebiete'), kpi(nf(S.words), 'Wörter'),
      kpi(rev, 'KI-Review (' + pct(rev, S.total) + ' %)'), kpi(S.q[3], 'mit Faktencheck'), kpi(S.verify, 'offene [VERIFY]'), kpi(0, 'menschlich freigegeben', 'leer')));
    var sec = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-dom' });
    sec.appendChild(secHead('Übersicht', 'Wissensgebiete', 'Jedes Gebiet zeigt Artikelzahl, Prüfstand und drei Einstiege.'));
    sec.lastChild.querySelector('h2').id = 'h-dom';
    sec.appendChild(el('div', { class: 'legendrow' }, legend()));
    sec.appendChild(el('div', { class: 'raster' }, S.domains.map(domainCard)));
    page.appendChild(sec);
    var sec2 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-new' });
    sec2.appendChild(secHead('Frisch geprüft', 'Zuletzt verbessert', 'Artikel, die zuletzt Review, Faktencheck oder Korrekturen erhalten haben.'));
    sec2.lastChild.querySelector('h2').id = 'h-new';
    sec2.appendChild(el('div', { class: 'raster klein' }, S.recent.slice(0, 8).map(function (r) { return acard(r); })));
    page.appendChild(sec2);
    var sec3 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-disc' });
    sec3.appendChild(secHead('Stöbern', 'Entdecken', 'Ein zufälliger Artikel, dazu Einstiege über die Suche.'));
    sec3.lastChild.querySelector('h2').id = 'h-disc';
    sec3.appendChild(el('div', { class: 'discover' }, randomCard(), el('div', { class: 'panel' }, el('h2', { text: 'Beliebte Suchen' }), chipRow('', POP.concat(['Ägypten', 'maschinelles Lernen'])),
      el('p', { class: 'meta', style: 'margin-top:16px', text: 'Tipp: ' }, el('kbd', { text: '/' }), ' fokussiert die Suche. Tippfehler, Deutsch und Abkürzungen werden verstanden.'))));
    page.appendChild(sec3);
    var sec4 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-az' });
    sec4.appendChild(secHead('Verzeichnis', 'A–Z-Index'));
    sec4.lastChild.querySelector('h2').id = 'h-az';
    var letters = {};
    APP.index.items.slice().sort(function (a, b) { return a.t.localeCompare(b.t, 'en'); }).forEach(function (it) {
      var L = it.t.charAt(0).toUpperCase(); if (!/[A-Z]/.test(L)) L = '#'; (letters[L] = letters[L] || []).push(it);
    });
    var keys = Object.keys(letters).sort(), list = el('ul', { class: 'azlist' }), nav = el('div', { class: 'azn', role: 'group', 'aria-label': 'Buchstabe wählen' });
    function show(L) {
      clear(list);
      letters[L].forEach(function (it) { list.appendChild(el('li', null, A('#/a/' + it.id, it.t), el('span', { class: 'meta', text: it.dn }))); });
      nav.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === L ? 'true' : 'false'); });
    }
    keys.forEach(function (L) { nav.appendChild(el('button', { type: 'button', class: 'letter', 'aria-pressed': 'false', text: L, onclick: function () { show(L); } })); });
    sec4.appendChild(nav); sec4.appendChild(list); page.appendChild(sec4);
    show(keys[0]);
    setPage('', page, null, null, false, 'home');
    return Promise.resolve();
  }
  function kpi(v, l, cls) { return el('li', { class: cls }, el('strong', { text: String(v) }), el('span', { text: l })); }

  // ---------- domains overview ----------
  function viewDomains() {
    var S = APP.stats, page = el('div', { class: 'page' });
    page.appendChild(crumbs([['Start', '#/'], ['Wissensgebiete', null]]));
    var f = el('input', { type: 'search', id: 'dfilter', class: 'bigq', placeholder: 'Wissensgebiet filtern', 'aria-label': 'Wissensgebiete filtern', autocomplete: 'off' });
    var info = el('p', { class: 'meta', role: 'status' });
    page.appendChild(el('header', { class: 'shead' }, el('span', { class: 'augenbraue', text: 'Übersicht' }), el('h1', null, el('span', { class: 'glow', text: 'Wissensgebiete' })),
      el('p', { class: 'lead', text: S.domains.length + ' Gebiete mit ' + S.total + ' Artikeln. Jedes Gebiet gliedert sich in Unterthemen, jeder Artikel zeigt seinen Prüfstand.' })));
    page.appendChild(el('div', { class: 'dfwrap', style: 'max-width:520px;margin:18px 0' }, f));
    page.appendChild(el('div', { class: 'legendrow' }, legend()));
    var grid = el('div', { class: 'raster' }, S.domains.map(domainCard));
    page.appendChild(grid); page.appendChild(info);
    f.addEventListener('input', function () {
      var v = f.value.trim().toLowerCase(), n = 0;
      grid.querySelectorAll('.card').forEach(function (c) { var hit = !v || c.getAttribute('data-find').indexOf(v) >= 0; c.hidden = !hit; if (hit) n++; });
      info.textContent = v ? n + ' von ' + S.domains.length + ' Gebieten' : '';
    });
    setPage('Wissensgebiete', page, null, null, false, 'domains');
    return Promise.resolve();
  }

  // ---------- domain ----------
  function viewDomain(slug) {
    var d = APP.domTree[slug]; if (!d) return notFound();
    var st = APP.stats.domains.filter(function (x) { return x.slug === slug; })[0], done = st.q[2] + st.q[3];
    var page = el('div', { class: 'page', style: domStyle(slug) });
    page.appendChild(crumbs([['Start', '#/'], ['Wissensgebiete', '#/domains'], [d.name, null]]));
    var head = el('header', { class: 'dhead' }, el('span', { class: 'glyph' }, icon(slug)), el('span', { class: 'augenbraue', text: 'Wissensgebiet' }), el('h1', { text: d.name }),
      el('p', { class: 'lead', text: subNames(slug).slice(0, 6).join(' · ') + (st.sensitive ? '. Sensibler Bereich: menschliche Prüfung nötig.' : '') }),
      el('div', { class: 'dstats' }, [[st.total, 'Artikel'], [d.subs.length, 'Unterthemen'], [nf(st.words), 'Wörter'], [pct(done, st.total) + ' %', 'KI-Review'], [st.verify, 'offene [VERIFY]']].map(function (x) { return el('div', null, el('strong', { text: String(x[0]) }), el('span', { text: x[1] })); })),
      stackBar(st.q, st.total, d.name + ': ' + st.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')), legend());
    page.appendChild(head);
    if (d.overview) {
      var o = APP.byId[d.overview];
      page.appendChild(el('div', { class: 'overview', style: 'margin-top:22px' }, el('span', { class: 'augenbraue', text: 'Einstieg' }), acard(o, 'haupt')));
    }
    if (d.subs.length > 1) {
      var jump = el('nav', { class: 'chips jump', 'aria-label': 'Unterthemen' }, el('span', { class: 'chips-label', text: 'Springe zu:' }));
      d.subs.forEach(function (g, i) { jump.appendChild(el('button', { type: 'button', class: 'chip', text: g.name, onclick: function () { var n = document.getElementById('g' + i); if (n) { n.scrollIntoView({ behavior: 'smooth', block: 'start' }); n.focus({ preventScroll: true }); } } })); });
      page.appendChild(jump);
    }
    d.subs.forEach(function (g, i) {
      var sec = el('section', { class: 'group', id: 'g' + i, tabindex: '-1', 'aria-labelledby': 'gh' + i }, el('h2', { id: 'gh' + i }, g.name, el('span', { class: 'meta', text: g.count + ' Artikel' })));
      sec.appendChild(el('div', { class: 'raster klein' }, g.items.map(function (it) { return acard(it); })));
      page.appendChild(sec);
    });
    setPage(d.name, page, slug, null, false, 'domains');
    return Promise.resolve();
  }

  // ---------- article ----------
  function viewArticle(id) {
    var it = APP.byId[id]; if (!it) return notFound();
    navSelect(it.d, id);
    $('#main').setAttribute('aria-busy', 'true');
    return Promise.all([loadArticle(id), loadImages()]).then(function (res) {
      var a = res[0]; APP.images = res[1];
      $('#main').removeAttribute('aria-busy');
      var ctx = { linkTitle: linkTitleFor(a.d) };
      var r = renderMarkdown(a.md, ctx);
      var page = el('div', { class: 'page article', style: domStyle(a.d) });
      var cr = [['Start', '#/'], [a.dn, '#/d/' + a.d]];
      if (a.sub && a.sub !== a.t) cr.push([a.sub, null]);
      cr.push([a.t, null]);
      page.appendChild(crumbs(cr));
      var head = el('header', { class: 'ahead' });
      head.appendChild(el('span', { class: 'augenbraue', text: a.dn + (a.sub && a.sub !== a.t ? ' · ' + a.sub : '') }));
      head.appendChild(el('h1', { text: a.t }));
      head.appendChild(el('div', { class: 'ameta' }, el('span', { class: 'lz', text: readMin(a.w) + ' Min. Lesezeit' }), el('span', { text: nf(a.w) + ' Wörter' }), el('span', { text: 'Status: ' + (ST_LABEL[a.st] || a.st) })));
      var b = el('div', { class: 'badges', role: 'list', 'aria-label': 'Prüfstand dieses Artikels' });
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
      head.appendChild(b);
      head.appendChild(el('div', { class: 'notice', role: 'note' }, el('span', null, el('strong', { text: 'KI-generiert, nicht menschlich freigegeben. ' }),
        'Dieser Text wurde von einem Sprachmodell geschrieben und ist nicht von Menschen geprüft. Fehler sind möglich' + (a.s ? '; für medizinische, rechtliche, finanzielle oder religiöse Entscheidungen bitte nicht verwenden.' : '.'))));
      head.appendChild(el('div', { class: 'knopf-reihe slbtn' }, el('a', { class: 'knopf', id: 'slbtn', href: '#/a/' + id + '/slides/1', title: 'Artikel als Folien lesen (Taste S)' }, svgIcon('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8M12 18v3"/>'), 'Als Slides lesen ', el('kbd', { text: 'S' }))));
      page.appendChild(head);
      var layout = el('div', { class: 'alayout' });
      var body = el('div', { class: 'abody' });
      var aim = imgFor(id); if (aim) body.appendChild(articleFigure(aim, a.t));
      body.appendChild(r.node);
      var tocLinks = [];
      if (r.toc.length > 1) {
        var tocn = el('nav', { class: 'toc', 'aria-label': 'Inhaltsverzeichnis' }, el('h2', { text: 'Inhalt' }),
          el('ol', null, r.toc.map(function (t) {
            var link = el('a', { href: '#/a/' + id + '?s=' + t.id, text: t.text, 'data-sec': t.id, onclick: function (e) { e.preventDefault(); var n = document.getElementById(t.id); if (n) { n.scrollIntoView({ behavior: 'smooth', block: 'start' }); n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); } } });
            tocLinks.push(link);
            return el('li', { class: 'l' + t.level }, link);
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
      if (aim) page.appendChild(thxLine('aimg-thx'));
      // related
      if (a.rel && a.rel.length) {
        page.appendChild(el('section', { class: 'relsec', 'aria-labelledby': 'h-rel' }, secHead('Weiterlesen', 'Verwandte Artikel'),
          el('div', { class: 'raster klein rel-grid' }, a.rel.map(function (x) { var y = APP.byId[x.id]; return acard(y); }))));
        page.querySelector('.relsec h2').id = 'h-rel';
      }
      var pn = APP.order[id] || {};
      var nv = el('nav', { class: 'pn', 'aria-label': 'Vorheriger und nächster Artikel in ' + a.dn });
      if (pn.prev) nv.appendChild(el('a', { class: 'prev', href: '#/a/' + pn.prev }, el('small', { text: '\u2190 Vorheriger' }), el('span', { text: APP.byId[pn.prev].t })));
      if (pn.next) nv.appendChild(el('a', { class: 'next', href: '#/a/' + pn.next }, el('small', { text: 'Nächster \u2192' }), el('span', { text: APP.byId[pn.next].t })));
      page.appendChild(nv);
      if (a.partial) page.appendChild(el('p', { class: 'meta', text: 'Offline-Ansicht (file://): Review-Notizen und Quellen werden nur über einen Webserver geladen.' }));
      setPage(a.t, page, a.d, id, false, 'domains');
      var heads = tocLinks.map(function (l) { return document.getElementById(l.getAttribute('data-sec')); });
      APP.art = { body: body, links: tocLinks, heads: heads };
      scrollUI();
      $('#main').focus({ preventScroll: true });
    }).catch(function (e) { $('#main').removeAttribute('aria-busy'); if (window.console) console.error(e); notFound(); });
  }

  // ---------- slides reader (Lehr-Folien + Volltext-Folien) ----------
  var SL_SCALE_KEY = 'alex-sl-scale', SL_MODE_KEY = 'alex-sl-mode';
  var SL_TYPES = { keyfacts: 'Key Facts', timeline: 'Zeitstrahl', bullets: 'Kernpunkte', definition: 'Definition', compare: 'Vergleich', process: 'Ablauf', callout: 'Merksatz', list: 'Übersicht', quiz: 'Quiz', summary: 'Zusammenfassung' };
  var CALLOUT_LABEL = { didyouknow: 'Wusstest du?', remember: 'Merksatz', quote: 'Zitat' };
  function reduced() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function wc(t) { var m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; }

  // --- Volltext-Zerlegung (bisheriger Modus, bleibt als Rueckfall) ---
  function buildTextDeck(a) {
    var r = renderMarkdown(a.md, { linkTitle: linkTitleFor(a.d) });
    var kids = Array.prototype.slice.call(r.node.childNodes), secs = [], cur = { title: 'Einleitung', eyebrow: '', nodes: [] }, h2 = '';
    secs.push(cur);
    kids.forEach(function (n) {
      var tg = n.nodeName;
      if (/^H[2-4]$/.test(tg)) {
        var t = n.textContent; if (tg === 'H2') h2 = t;
        cur = { title: t, eyebrow: tg === 'H2' ? '' : h2, nodes: [], see: /^(see also|related( topics| concepts)?|siehe auch)$/i.test(t.trim()) };
        secs.push(cur); return;
      }
      if (tg === 'HR' || (tg === 'P' && n.className === 'related-line')) return;
      cur.nodes.push(n);
    });
    var slides = [{ kind: 'title' }], toc = [{ title: 'Titel', at: 0 }];
    secs.forEach(function (s) {
      if (s.see || !s.nodes.length) return;
      var first = slides.length, group = [], gw = 0, made = [];
      function flush() { if (group.length) { var o = { kind: 'content', title: s.title, eyebrow: s.eyebrow, nodes: group }; slides.push(o); made.push(o); group = []; gw = 0; } }
      s.nodes.forEach(function (n) {
        var tg = n.nodeName, w = wc(n.textContent);
        if (tg === 'P' || tg === 'BLOCKQUOTE') { if (group.length && gw + w > 90) flush(); group.push(n); gw += w; if (gw >= 60) flush(); }
        else if (group.length === 1 && gw <= 35 && /:\s*$/.test(group[0].textContent)) { group.push(n); flush(); }
        else { flush(); group.push(n); flush(); }
      });
      flush();
      made.forEach(function (o, i) { if (made.length > 1) o.part = (i + 1) + '/' + made.length; });
      if (made.length) toc.push({ title: s.title, at: first });
    });
    slides.push({ kind: 'end' }); toc.push({ title: 'Verwandte Artikel und Prüfhinweis', at: slides.length - 1 });
    return { slides: slides, toc: toc, mode: 'text' };
  }

  // --- Lehr-Folien: Schema pruefen/normalisieren (nie dem JSON trauen) ---
  function S_(v, n) { v = (v === null || v === undefined) ? '' : String(v).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); return v.length > (n || 300) ? v.slice(0, (n || 300) - 1) + '\u2026' : v; }
  function arr(v, n) { return Array.isArray(v) ? v.slice(0, n) : []; }
  function normSlide(s) {
    if (!s || typeof s !== 'object') return null;
    var t = String(s.type || ''), o = { type: t, title: S_(s.title, 90), src: S_(s.src, 90) };
    if (t === 'keyfacts') { o.facts = arr(s.facts, 6).map(function (f) { return f && { v: S_(f.value, 24), l: S_(f.label, 80) }; }).filter(function (f) { return f && f.v; }); if (o.facts.length < 2) return null; }
    else if (t === 'timeline') { o.ev = arr(s.events, 7).map(function (e) { return e && { w: S_(e.when, 24), t: S_(e.what, 160) }; }).filter(function (e) { return e && e.w && e.t; }); if (o.ev.length < 2) return null; }
    else if (t === 'bullets') { o.items = arr(s.bullets, 4).map(function (b) { return b && { term: S_(b.term, 40), text: S_(b.text, 200) }; }).filter(function (b) { return b && b.text; }); if (!o.items.length) return null; }
    else if (t === 'definition') { o.term = S_(s.term, 60); o.text = S_(s.text, 260); o.example = S_(s.example, 200); if (!o.term || !o.text) return null; }
    else if (t === 'compare') { o.cols = arr(s.columns, 3).map(function (c) { return c && { head: S_(c.head, 50), pts: arr(c.points, 4).map(function (p) { return S_(p, 120); }).filter(Boolean) }; }).filter(function (c) { return c && c.head && c.pts.length; }); if (o.cols.length < 2) return null; }
    else if (t === 'process') { o.steps = arr(s.steps, 7).map(function (p) { return p && { head: S_(p.head, 50), text: S_(p.text, 160) }; }).filter(function (p) { return p && (p.head || p.text); }); if (o.steps.length < 2) return null; }
    else if (t === 'callout') { o.variant = CALLOUT_LABEL[s.variant] ? s.variant : 'remember'; o.text = S_(s.text, 280); if (!o.text) return null; }
    else if (t === 'list') { o.items = arr(s.items, 8).map(function (b) { return b && { label: S_(b.label, 50), text: S_(b.text, 140) }; }).filter(function (b) { return b && b.label; }); if (o.items.length < 2) return null; }
    else if (t === 'quiz') { o.q = S_(s.question, 240); o.a = S_(s.answer, 300); o.choices = arr(s.choices, 4).map(function (c) { return S_(c, 120); }).filter(Boolean); if (!o.q || !o.a) return null; }
    else if (t === 'summary') { o.pts = arr(s.points, 5).map(function (p) { return S_(p, 200); }).filter(Boolean); if (o.pts.length < 2) return null; }
    else return null;
    return o;
  }

  // --- Auto-Rueckfall (deterministisch, ohne Modell): Spiegel von tools/alex_slides.py:auto_slides ---
  var YEAR_RE = /\b(\d{3,4})(?:\s?(BC|BCE|AD|CE))?\b/g;
  var NUM_RE = /\b\d{1,3}(?:,\d{3})+\b|\b\d+(?:\.\d+)?(?:\s?(?:%|percent|km|kilometres|kilometers|m|metres|meters|kg|tons|tonnes|miles|years|days|centuries|devices|soldiers|men|people))\b|\b\d{2,}\b/g;
  var NOTERM = /^(The|A|An|In|It|He|She|They|His|Her|This|These|Its|During|After|Before|By|As|For|With|At|On|Some|Many|Most|Although|While|However|Today|Later|Both|One|Two|Three|There|Their|Such|When|From|Over|Under|Despite|Unlike)$/;
  function sentencesOf(text) {
    var raw = String(text || '').match(/(?:[^.!?]|[.!?](?=\S))+(?:[.!?]+(?=\s|$))?/g) || [], out = [];
    raw.forEach(function (s) {
      s = s.trim(); if (!s) return;
      var p = out[out.length - 1];
      if (p && (/\b(c|ca|St|Dr|Mr|Mrs|vs|No|approx|Jr|Sr|al|fl|b|d|r|ed)\.$/.test(p) || /\b[A-Z]\.$/.test(p))) out[out.length - 1] = p + ' ' + s; else out.push(s);
    });
    return out;
  }
  function clipWords(s, n) {
    var w = s.split(/\s+/); if (w.length <= n) return s.replace(/[.\s]+$/, '');
    var c = w.slice(0, n).join(' '), k = Math.max(c.lastIndexOf(','), c.lastIndexOf(';'));
    if (k > c.length * 0.6) c = c.slice(0, k);
    return c.replace(/[,;:\s]+$/, '') + '\u2026';
  }
  function termOf(s) {
    var m, re = /\b[A-Z][\p{L}'\u2019-]+(?:\s+(?:of|the|de|al-|bin|ibn|and)?\s*[A-Z][\p{L}'\u2019-]+)*/gu;
    while ((m = re.exec(s))) { if (!NOTERM.test(m[0].split(' ')[0]) || (m[0].indexOf(' ') > 0 && m.index > 0)) return m[0].replace(/^(The|A|An)\s+/, ''); }
    var nm = s.match(NUM_RE); if (nm) return nm[0];
    var ws = s.split(/[^\p{L}'-]+/).filter(function (x) { return x.length >= 7; }).sort(function (a, b) { return b.length - a.length; });
    return ws[0] || '';
  }
  function windowAround(s, idx, len, before, after) {
    var pre = s.slice(0, idx).split(/\s+/).filter(Boolean).slice(-before), post = s.slice(idx + len).split(/\s+/).filter(Boolean).slice(0, after);
    return (pre.join(' ') + ' ' + post.join(' ')).replace(/[.,;:\s]+$/, '').replace(/^[,;:\s]+/, '').trim();
  }
  function autoSlides(a) {
    var md = String(a.md || '').replace(/\r\n?/g, '\n'), secs = [], cur = { title: '', paras: [] };
    md.split('\n').forEach(function (l) {
      var h = /^#{2,4}\s+(.*?)\s*#*\s*$/.exec(l);
      if (h) { if (cur.paras.length || cur.title) secs.push(cur); cur = { title: plainInline(h[1]), paras: [] }; return; }
      if (/^\s*Related:/i.test(l) || /^\s*(\||```|---|\*\*\*)/.test(l) || !l.trim()) return;
      cur.paras.push(plainInline(l.replace(/^\s*([-*+]|\d+\.)\s+/, '')).trim());
    });
    secs.push(cur);
    secs = secs.filter(function (s) { return !/^(see also|related|siehe auch)/i.test(s.title) && s.paras.length; });
    var all = []; secs.forEach(function (s, si) { sentencesOf(s.paras.join(' ')).forEach(function (t) { all.push({ t: t, sec: si, title: s.title }); }); });
    var slides = [], first = all[0] ? all[0].t : a.t, hook = clipWords(first, 30);
    var facts = [], seenV = {}, i;
    for (i = 0; i < all.length && facts.length < 5; i++) {
      var s = all[i].t, re = new RegExp(NUM_RE.source + '|' + YEAR_RE.source, 'g'), m = re.exec(s);
      if (m && !seenV[m[0]]) { seenV[m[0]] = 1; var lab = windowAround(s, m.index, m[0].length, 4, 5); if (lab) facts.push({ value: m[0].trim(), label: clipWords(lab, 9) }); }
    }
    if (facts.length < 3 && all.length) { var nm = termOf(all.slice(0, 3).map(function (x) { return x.t; }).join(' ')); if (nm && !seenV[nm]) facts.push({ value: nm, label: 'Zentraler Begriff im Text' }); }
    if (facts.length >= 3) slides.push({ type: 'keyfacts', title: 'Auf einen Blick', facts: facts.slice(0, 6) });
    if (all.length) slides.push({ type: 'definition', title: 'Worum geht es?', term: a.t, text: clipWords(first, 32), src: secs[0] && secs[0].title || '' });
    var ev = [], ys = {};
    all.forEach(function (x) {
      var m = /\b(\d{3,4})(\s?(?:BC|BCE|AD|CE))?\b/.exec(x.t); if (!m) return;
      var n = +m[1]; if (!m[2] && (n < 1000 || n > 2100)) return;
      if (ys[m[0]]) return; ys[m[0]] = 1;
      ev.push({ when: m[0].trim(), what: clipWords(x.t, 18) });
    });
    ev = ev.slice(0, 6); if (ev.length >= 3) slides.push({ type: 'timeline', title: 'Zeitstrahl', events: ev });
    secs.forEach(function (s) {
      var ss = sentencesOf(s.paras.join(' ')).filter(function (x) { return wc(x) >= 5; }); if (ss.length < 2) return;
      slides.push({ type: 'bullets', title: s.title || 'Einleitung', bullets: ss.slice(0, 4).map(function (x) { var t = clipWords(x, 22); return { term: termOf(t), text: t }; }), src: s.title });
    });
    for (var q = 0; q < all.length; q++) {
      var mq = /\b(\d{4})\b/.exec(all[q].t);
      if (mq && wc(all[q].t) <= 40 && all[q].sec > 0) { slides.push({ type: 'quiz', question: 'Ergänze die Lücke: ' + all[q].t.replace(mq[0], '____'), answer: mq[0] + ' – ' + clipWords(all[q].t, 30), src: all[q].title }); break; }
    }
    var sum = [], used = {};
    secs.forEach(function (s) { var ss = sentencesOf(s.paras.join(' ')); if (ss.length && sum.length < 3 && wc(ss[0]) >= 5 && !used[ss[0]]) { used[ss[0]] = 1; sum.push(clipWords(ss[0], 22)); } });
    if (sum.length >= 2) slides.push({ type: 'summary', title: 'Das solltest du mitnehmen', points: sum });
    return { hook: hook, slides: slides };
  }
  function loadSlides(id) {
    var key = 's:' + id; if (APP.cache[key]) return APP.cache[key];
    var p;
    if (FILE) p = loadScript(BASE + 'slides/' + id + '.js').then(function () { return (window.ALEX_SLIDES || {})[id] || null; }).catch(function () { return null; });
    else p = fetch(BASE + 'slides/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return null; });
    APP.cache[key] = p; return p;
  }
  function buildTeachDeck(a, sj) {
    var src = sj && Array.isArray(sj.slides) ? sj : null, slides = [], hook = '', gen = 'ai';
    if (src) { slides = src.slides.map(normSlide).filter(Boolean); hook = S_(src.hook, 220); }
    if (slides.length < 3) { src = autoSlides(a); slides = src.slides.map(normSlide).filter(Boolean); hook = src.hook; gen = 'auto'; }
    var out = [{ kind: 'title', hook: hook, gen: gen }], toc = [{ title: 'Titel', at: 0 }];
    slides.forEach(function (s) { out.push({ kind: 'teach', d: s }); toc.push({ title: s.title || (s.type === 'quiz' ? 'Quiz' : SL_TYPES[s.type]), at: out.length - 1 }); });
    var im = imgFor(a.id), el_ = out.filter(function (s) { return s.kind === 'teach' && /^(definition|bullets|process|list|callout)$/.test(s.d.type); });
    if (im && im.more.length && el_.length) im.more.forEach(function (m, k) { var x = el_[Math.min(el_.length - 1, Math.floor((k + 0.5) * el_.length / im.more.length))]; if (x && !x.fig) x.fig = k + 1; });
    out.push({ kind: 'end' }); toc.push({ title: 'Verwandte Artikel und Prüfhinweis', at: out.length - 1 });
    return { slides: out, toc: toc, mode: 'teach', gen: gen };
  }

  // --- Renderer ---
  function hl(text, term) {
    var f = document.createDocumentFragment(), k = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
    if (k < 0) { f.appendChild(document.createTextNode(text)); return f; }
    f.appendChild(document.createTextNode(text.slice(0, k))); f.appendChild(el('strong', { class: 'hl', text: text.slice(k, k + term.length) })); f.appendChild(document.createTextNode(text.slice(k + term.length)));
    return f;
  }
  function fr(cls) { return (cls ? cls + ' ' : '') + 'frag'; }
  function renderTeach(c, s, a) {
    var d = s.d, t = d.type, body;
    c.setAttribute('data-type', t);
    c.appendChild(el('span', { class: 'augenbraue', text: a.dn + ' · ' + SL_TYPES[t] }));
    if (t === 'callout') c.appendChild(el('h2', { class: 'sl-h', text: CALLOUT_LABEL[d.variant] }));
    else if (t === 'quiz') c.appendChild(el('h2', { class: 'sl-h', text: 'Teste dich' }));
    else c.appendChild(el('h2', { class: 'sl-h', text: d.title || SL_TYPES[t] }));
    if (t === 'keyfacts') {
      body = el('div', { class: 'sl-facts n' + d.facts.length });
      d.facts.forEach(function (f, i) { body.appendChild(el('div', { class: 'sl-fact', style: '--i:' + i }, el('div', { class: 'v', 'data-count': f.v, text: f.v }), el('div', { class: 'l', text: f.l }))); });
    } else if (t === 'timeline') {
      body = el('ol', { class: 'sl-tl n' + d.ev.length + (d.ev.length > 4 ? ' vert' : ''), style: '--n:' + d.ev.length });
      d.ev.forEach(function (e, i) { body.appendChild(el('li', { style: '--i:' + i }, el('b', { class: 'w', text: e.w }), el('span', { class: 'what', text: e.t }))); });
    } else if (t === 'bullets') {
      body = el('ul', { class: 'sl-bul' });
      d.items.forEach(function (b, i) { body.appendChild(el('li', { class: fr(), style: '--i:' + i }, el('span', { class: 'no', text: String(i + 1) }), el('span', { class: 'tx' }, hl(b.text, b.term)))); });
    } else if (t === 'definition') {
      body = el('div', { class: 'sl-def' }, el('div', { class: 'term', text: d.term }), el('p', { class: 'dtx', text: d.text }), d.example ? el('p', { class: 'ex' }, el('b', { text: 'Beispiel: ' }), d.example) : null);
    } else if (t === 'compare') {
      body = el('div', { class: 'sl-cmp n' + d.cols.length });
      d.cols.forEach(function (col, i) { body.appendChild(el('div', { class: 'col', style: '--i:' + i }, el('h3', { text: col.head }), el('ul', null, col.pts.map(function (p) { return el('li', { text: p }); })))); });
    } else if (t === 'process') {
      body = el('ol', { class: 'sl-proc' });
      d.steps.forEach(function (p, i) { body.appendChild(el('li', { class: fr(), style: '--i:' + i }, el('span', { class: 'no', text: String(i + 1) }), el('div', null, p.head ? el('b', { text: p.head }) : null, p.text ? el('span', { text: p.text }) : null))); });
    } else if (t === 'callout') {
      body = el('blockquote', { class: 'sl-call ' + d.variant }, el('p', { text: d.text }));
    } else if (t === 'list') {
      body = el('ul', { class: 'sl-list' });
      d.items.forEach(function (b, i) { body.appendChild(el('li', { style: '--i:' + i }, el('b', { text: b.label }), b.text ? el('span', { text: b.text }) : null)); });
    } else if (t === 'quiz') {
      body = el('div', { class: 'sl-quiz' }, el('p', { class: 'qq', text: d.q }),
        d.choices.length ? el('ol', { class: 'qc' }, d.choices.map(function (x) { return el('li', { text: x }); })) : null);
      var ans = el('div', { class: fr('qa'), role: 'region', 'aria-label': 'Antwort' }, el('b', { text: 'Antwort: ' }), d.a);
      var btn = el('button', { type: 'button', class: 'knopf knopf-zweit qbtn', 'aria-expanded': 'false', text: 'Antwort aufdecken', onclick: function () { slReveal(true); } });
      body.appendChild(btn); body.appendChild(ans);
    } else if (t === 'summary') {
      body = el('ol', { class: 'sl-sum' });
      d.pts.forEach(function (p, i) { body.appendChild(el('li', { class: fr(), style: '--i:' + i }, el('span', { class: 'no', text: String(i + 1) }), el('span', { text: p }))); });
    }
    var sfig = s.fig && APP.sl && APP.sl.im && APP.sl.im.more[s.fig - 1];
    if (sfig) { var row = el('div', { class: 'sl-row has-fig' }, el('div', { class: 'sl-rowmain' }, body), slideFigure(sfig, a.t, true)); c.appendChild(row); }
    else c.appendChild(body);
    if (d.src) c.appendChild(el('p', { class: 'sl-src', text: 'Im Artikel: ' + d.src }));
  }
  function slFillToc(S) {
    var tl = S.tocList; clear(tl);
    S.deck.toc.forEach(function (t) {
      tl.appendChild(el('li', null, el('button', { type: 'button', class: 'sl-tocb', 'data-at': t.at, onclick: function () { slToc(false); slGo(t.at); } }, el('span', { text: String(t.at + 1) }), t.title)));
    });
  }
  var RING_C = 2 * Math.PI * 9;
  function closeSlides() {
    var S = APP.sl; if (!S) return;
    document.removeEventListener('keydown', S.onkey, true);
    cancelAnimationFrame(S.raf);
    if (S.root.parentNode) S.root.parentNode.removeChild(S.root);
    document.body.classList.remove('slides-on');
    ['.shell', '.top', '.fuss'].forEach(function (q) { var n = $(q); if (n) n.removeAttribute('inert'); });
    if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e) { } }
    APP.sl = null;
  }
  function viewSlides(id, n) {
    var it = APP.byId[id]; if (!it) return notFound();
    if (APP.sl && APP.sl.id === id) { slShow(n - 1, true); return Promise.resolve(); }
    closeSlides();
    return Promise.all([loadArticle(id), loadSlides(id), loadImages()]).then(function (res) {
      var a = res[0], sj = res[1]; APP.images = res[2];
      if (!/^\/a\/[^/]+\/slides/.test(location.hash.replace(/^#/, ''))) return;
      var mode = 'teach'; try { if (localStorage.getItem(SL_MODE_KEY) === 'text') mode = 'text'; } catch (e) { }
      var S = { id: id, a: a, sj: sj, im: imgFor(id), decks: {}, i: -1, scale: 1, step: 0, frags: [], initial: true, mode: mode };
      S.decks[mode] = mode === 'text' ? buildTextDeck(a) : buildTeachDeck(a, sj);
      S.deck = S.decks[mode];
      try { var sv = parseFloat(localStorage.getItem(SL_SCALE_KEY)); if (sv >= 0.7 && sv <= 2) S.scale = sv; } catch (e) { }
      var card = el('div', { class: 'sl-card', tabindex: '-1' });
      var count = el('span', { class: 'sl-count', 'aria-live': 'polite' }), bar = el('i'), stepEl = el('span', { class: 'sl-step', hidden: true });
      var ringSvg = svgIcon('<circle class="bg" cx="12" cy="12" r="9"/><circle class="fg" cx="12" cy="12" r="9" transform="rotate(-90 12 12)"/>');
      ringSvg.setAttribute('class', 'sl-ring'); ringSvg.setAttribute('role', 'img'); ringSvg.removeAttribute('aria-hidden'); ringSvg.setAttribute('aria-label', 'Fortschrittsring');
      var ring = ringSvg.querySelector('.fg'); ring.setAttribute('stroke-dasharray', RING_C.toFixed(2)); ring.setAttribute('stroke-dashoffset', RING_C.toFixed(2));
      var tocList = el('ol', { class: 'sl-tocl' });
      var tocBox = el('div', { class: 'sl-toc', hidden: true, role: 'dialog', 'aria-label': 'Inhaltsverzeichnis der Folien' },
        el('div', { class: 'sl-tochead' }, el('strong', { text: 'Inhalt' }), el('button', { type: 'button', class: 'icon', 'aria-label': 'Inhaltsverzeichnis schließen', onclick: function () { slToc(false); } }, svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'))), tocList);
      S.tocList = tocList; slFillToc(S);
      function ib(label, path, fn, key, cls) { return el('button', { type: 'button', class: 'icon sl-b' + (cls ? ' ' + cls : ''), 'aria-label': label, title: label + (key ? ' (' + key + ')' : ''), onclick: fn }, svgIcon(path)); }
      var modeBtn = ib('Zwischen Lehr-Folien und Volltext-Folien wechseln', '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>', function () { slMode(); }, 'V', 'sl-mode');
      var root = el('div', { class: 'slv', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Folienansicht: ' + a.t, style: domStyle(a.d) },
        el('div', { class: 'sl-top' },
          ib('Zurück zum Artikel', '<path d="M15 5l-7 7 7 7"/>', function () { slExit(); }, 'Esc'),
          el('span', { class: 'sl-name', text: a.t }), stepEl, ringSvg, count,
          ib('Inhaltsverzeichnis', '<path d="M4 6h16M4 12h16M4 18h10"/>', function () { slToc(); }, 'G'),
          modeBtn,
          ib('Schrift kleiner', '<path d="M5 19l5-14 5 14M7 14h6M17 6h4"/>', function () { slScale(-0.1); }, '-'),
          ib('Schrift größer', '<path d="M5 19l5-14 5 14M7 14h6M18 3v6M15 6h6"/>', function () { slScale(0.1); }, '+'),
          ib('Vollbild', '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', function () { slFull(); }, 'F'),
          ib('Hell/Dunkel', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>', function () { $('#theme').click(); })),
        el('div', { class: 'sl-stage' },
          el('button', { type: 'button', class: 'sl-edge prev', 'aria-label': 'Vorherige Folie', onclick: function () { slPrev(); } }, svgIcon('<path d="M15 5l-7 7 7 7"/>')),
          card,
          el('button', { type: 'button', class: 'sl-edge next', 'aria-label': 'Nächster Schritt oder nächste Folie', onclick: function () { slNext(); } }, svgIcon('<path d="M9 5l7 7-7 7"/>'))),
        el('div', { class: 'sl-prog', role: 'progressbar', 'aria-label': 'Fortschritt', 'aria-valuemin': '1', 'aria-valuemax': String(S.deck.slides.length) }, bar),
        tocBox);
      S.root = root; S.card = card; S.count = count; S.bar = bar; S.tocBox = tocBox; S.ring = ring; S.stepEl = stepEl; S.modeBtn = modeBtn;
      S.onkey = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = e.key, tocOpen = !tocBox.hidden;
        if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (tocOpen) slToc(false); else slExit(); return; }
        if (k === 'g' || k === 'G' || k === 't' || k === 'T') { e.preventDefault(); slToc(); return; }
        if (tocOpen) return;
        var tg = e.target && e.target.nodeName, m = true;
        if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey && tg !== 'BUTTON')) slNext();
        else if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) slPrev();
        else if (k === 'Home') slGo(0);
        else if (k === 'End') slGo(S.deck.slides.length - 1);
        else if (k === 'a' || k === 'A') slReveal(true);
        else if (k === 'v' || k === 'V') slMode();
        else if (k === 'f' || k === 'F') slFull();
        else if (k === '+' || k === '=') slScale(0.1);
        else if (k === '-' || k === '_') slScale(-0.1);
        else if (k === 's' || k === 'S') slExit();
        else m = false;
        if (m) { e.preventDefault(); e.stopPropagation(); }
      };
      document.addEventListener('keydown', S.onkey, true);
      var sx = 0, sy = 0, st = 0, one = false;
      card.addEventListener('touchstart', function (e) { one = e.touches.length === 1; if (one) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); } }, { passive: true });
      card.addEventListener('touchend', function (e) {
        if (!one || !e.changedTouches.length) return; one = false;
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Date.now() - st < 800 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) slNext(); else slPrev(); }
      }, { passive: true });
      APP.sl = S;
      document.body.appendChild(root); document.body.classList.add('slides-on');
      ['.shell', '.top', '.fuss'].forEach(function (q) { var x = $(q); if (x) x.setAttribute('inert', ''); });
      slApplyScale(); slModeUi(); slShow(n - 1, true);
      document.title = a.t + ' – Folien – Alexandria';
      card.focus({ preventScroll: true });
    }).catch(function (e) { if (window.console) console.error(e); notFound(); });
  }
  function slModeUi() { var S = APP.sl; S.modeBtn.setAttribute('aria-pressed', S.mode === 'text' ? 'true' : 'false'); S.modeBtn.classList.toggle('on', S.mode === 'text'); }
  function slMode() {
    var S = APP.sl; if (!S) return;
    S.mode = S.mode === 'teach' ? 'text' : 'teach';
    if (!S.decks[S.mode]) S.decks[S.mode] = S.mode === 'text' ? buildTextDeck(S.a) : buildTeachDeck(S.a, S.sj);
    S.deck = S.decks[S.mode]; S.i = -1; S.initial = true;
    try { localStorage.setItem(SL_MODE_KEY, S.mode); } catch (e) { }
    slFillToc(S); slModeUi();
    S.root.querySelector('.sl-prog').setAttribute('aria-valuemax', String(S.deck.slides.length));
    if (location.hash !== slHash(0)) location.hash = slHash(0); else slShow(0, true);
  }
  function slHash(i) { return '#/a/' + APP.sl.id + '/slides/' + (i + 1); }
  function slGo(i) {
    var S = APP.sl; if (!S) return;
    i = Math.max(0, Math.min(S.deck.slides.length - 1, i)); if (i === S.i) return;
    location.hash = slHash(i);
  }
  function slNext() { var S = APP.sl; if (!S) return; if (S.step < S.frags.length) slReveal(false); else slGo(S.i + 1); }
  function slPrev() { var S = APP.sl; if (!S) return; slGo(S.i - 1); }
  function slReveal(all) {
    var S = APP.sl; if (!S) return;
    if (all) { while (S.step < S.frags.length) slReveal(false); return; }
    var f = S.frags[S.step]; if (!f) return;
    f.classList.remove('frag-off'); f.classList.add('frag-in'); f.removeAttribute('aria-hidden'); S.step++;
    if (f.classList.contains('qa')) { var b = S.card.querySelector('.qbtn'); if (b) { b.setAttribute('aria-expanded', 'true'); b.hidden = true; } }
    slStepUi();
  }
  function slStepUi() {
    var S = APP.sl, n = S.frags.length; S.stepEl.hidden = !n || S.step >= n;
    if (n) S.stepEl.textContent = S.step + '/' + n + ' \u2192';
  }
  function slExit() { var S = APP.sl; if (S) location.hash = '#/a/' + S.id; }
  function slToc(force) {
    var S = APP.sl; if (!S) return; var open = force === undefined ? S.tocBox.hidden : force;
    S.tocBox.hidden = !open;
    if (open) {
      var cur = 0; S.deck.toc.forEach(function (t) { if (t.at <= S.i) cur = t.at; });
      var b = S.tocBox.querySelector('.sl-tocb[data-at="' + cur + '"]') || S.tocBox.querySelector('.sl-tocb');
      S.tocBox.querySelectorAll('.sl-tocb').forEach(function (x) { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
      if (b) { b.focus(); if (b.scrollIntoView) b.scrollIntoView({ block: 'center' }); }
    } else S.card.focus({ preventScroll: true });
  }
  function slFull() {
    var S = APP.sl; if (!S) return;
    try { if (document.fullscreenElement) document.exitFullscreen(); else if (S.root.requestFullscreen) S.root.requestFullscreen(); } catch (e) { }
  }
  function slApplyScale() { var S = APP.sl; if (S) S.root.style.setProperty('--sl-scale', String(S.scale)); }
  function slScale(d) {
    var S = APP.sl; if (!S) return;
    S.scale = Math.max(0.7, Math.min(2, Math.round((S.scale + d) * 10) / 10)); slApplyScale();
    try { localStorage.setItem(SL_SCALE_KEY, String(S.scale)); } catch (e) { }
  }
  function countUp(S) {
    var nodes = S.card.querySelectorAll('.v[data-count]'); if (!nodes.length || reduced()) return;
    var t0 = null, dur = 900, items = [];
    nodes.forEach(function (n) {
      var v = n.getAttribute('data-count'), m = /^(\D*?)(\d{1,3}(?:,\d{3})+|\d+)(.*)$/.exec(v);
      if (!m) return; var num = parseInt(m[2].replace(/,/g, ''), 10), isYear = /^\d{4}$/.test(m[2]) && num >= 1000 && num <= 2100;
      if (isYear || !isFinite(num) || num > 1e9 || num < 10) return;
      items.push({ n: n, pre: m[1], num: num, comma: m[2].indexOf(',') >= 0, post: m[3], full: v });
    });
    if (!items.length) return;
    function fmt(x, it) { var s = String(Math.round(x)); if (it.comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return it.pre + s + it.post; }
    items.forEach(function (it) { it.n.textContent = fmt(0, it); });
    function step(ts) {
      if (APP.sl !== S) return; if (t0 === null) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      items.forEach(function (it) { it.n.textContent = p >= 1 ? it.full : fmt(it.num * e, it); });
      if (p < 1) S.raf = requestAnimationFrame(step);
    }
    S.raf = requestAnimationFrame(step);
  }
  function slShow(i, fromRoute) {
    var S = APP.sl; if (!S) return;
    var N = S.deck.slides.length; i = Math.max(0, Math.min(N - 1, i)); var prev = S.i; S.i = i;
    cancelAnimationFrame(S.raf);
    if (fromRoute && location.hash.replace(/^#/, '') !== slHash(i).slice(1)) history.replaceState(null, '', slHash(i));
    var s = S.deck.slides[i], a = S.a, c = S.card; clear(c);
    c.setAttribute('data-kind', s.kind); c.removeAttribute('data-type'); c.setAttribute('data-mode', S.deck.mode);
    c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter');
    if (s.kind === 'title') {
      c.appendChild(el('span', { class: 'augenbraue', text: a.dn + (a.sub && a.sub !== a.t ? ' · ' + a.sub : '') }));
      c.appendChild(el('h1', { class: 'sl-title', text: a.t }));
      if (s.hook) c.appendChild(el('p', { class: 'sl-hook', text: s.hook }));
      c.appendChild(el('div', { class: 'ameta' }, el('span', { class: 'lz', text: readMin(a.w) + ' Min. Lesezeit' }), el('span', { text: nf(a.w) + ' Wörter' }), el('span', { text: (N - 2) + ' Folien' }), qBadge(a.q),
        S.deck.mode === 'teach' ? badge(s.gen === 'ai' ? 'Lehr-Folien: KI-erstellt, gegen den Text geprüft' : 'Lehr-Folien: automatisch aus dem Text', 'plain', 'Lehr-Folien sind eine Kurzfassung; maßgeblich ist der Artikel') : badge('Volltext-Folien', 'plain'),
        a.s ? badge('Sensibel', 'warn', 'Sensibler Bereich: braucht menschliche Prüfung') : null, a.v ? badge(a.v + ' [VERIFY]', 'warn', 'Offene Faktenprüfungen') : null));
      c.appendChild(el('p', { class: 'sl-hint' }, el('kbd', { text: '\u2190' }), ' ', el('kbd', { text: '\u2192' }), ' blättern · ', el('kbd', { text: 'A' }), ' alles zeigen · ', el('kbd', { text: 'V' }), ' Volltext · ', el('kbd', { text: 'G' }), ' Inhalt · ', el('kbd', { text: 'F' }), ' Vollbild · ', el('kbd', { text: '+' }), ' ', el('kbd', { text: '-' }), ' Schrift · ', el('kbd', { text: 'Esc' }), ' zurück'));
      c.appendChild(el('div', { class: 'knopf-reihe' }, el('button', { type: 'button', class: 'knopf', text: 'Folien starten', onclick: function () { slGo(1); } })));
      if (S.im) { c.classList.add('has-img'); c.appendChild(slideFigure(S.im, a.t, false)); }
    } else if (s.kind === 'end') {
      c.appendChild(el('span', { class: 'augenbraue', text: 'Weiterlesen' }));
      c.appendChild(el('h2', { class: 'sl-h', text: 'Verwandte Artikel' }));
      if (a.rel && a.rel.length) c.appendChild(el('ul', { class: 'sl-rel' }, a.rel.map(function (x) { var y = APP.byId[x.id]; return y ? el('li', null, A('#/a/' + y.id, y.t), el('span', { class: 'meta', text: y.dn })) : null; })));
      c.appendChild(el('div', { class: 'notice', role: 'note' }, el('span', null, el('strong', { text: 'Prüfhinweis: KI-Entwurf, nicht menschlich freigegeben. ' }),
        'Prüfstand: ' + Q_LABEL[a.q] + '.' + (a.s ? ' Sensibler Bereich, bitte nicht für medizinische, rechtliche, finanzielle oder religiöse Entscheidungen verwenden.' : '') +
        (a.v ? ' ' + a.v + ' Aussage' + (a.v === 1 ? '' : 'n') + ' mit [VERIFY]: nicht bestätigt, bitte selbst prüfen.' : '') +
        (S.deck.mode === 'teach' ? ' Lehr-Folien sind eine gekürzte Fassung; im Zweifel gilt der Artikeltext.' : ''))));
      c.appendChild(el('div', { class: 'knopf-reihe' }, A('#/a/' + a.id, 'Zum ganzen Artikel', 'knopf'), el('button', { type: 'button', class: 'knopf knopf-zweit', text: 'Von vorn', onclick: function () { slGo(0); } }), S.im ? wpButton(S.im, 'knopf knopf-zweit wpbtn') : null));
      if (S.im) c.appendChild(el('p', { class: 'sl-thx' }, IMG_TXT.thx, extA(DONATE_URL, 'donate.wikimedia.org'), ' \u00b7 ', IMG_TXT.note, extA(ISSUES_URL, IMG_TXT.report)));
    } else if (s.kind === 'teach') {
      renderTeach(c, s, a);
    } else {
      if (s.eyebrow) c.appendChild(el('span', { class: 'augenbraue', text: s.eyebrow }));
      c.appendChild(el('h2', { class: 'sl-h' }, s.title, s.part ? el('small', { text: ' ' + s.part }) : null));
      var body = el('div', { class: 'sl-body' }); s.nodes.forEach(function (n) { body.appendChild(n.cloneNode(true)); });
      body.querySelectorAll('a[href^="#/"]').forEach(function (x) { x.setAttribute('tabindex', '0'); });
      c.appendChild(body);
    }
    S.frags = Array.prototype.slice.call(c.querySelectorAll('.frag')); S.step = 0;
    var showAll = reduced() || S.initial || i <= prev;
    S.frags.forEach(function (f) { f.classList.add('frag-off'); f.setAttribute('aria-hidden', 'true'); });
    if (showAll) slReveal(true);
    S.initial = false;
    S.count.textContent = (i + 1) + ' / ' + N;
    S.bar.style.transform = 'scaleX(' + ((i + 1) / N) + ')';
    S.ring.setAttribute('stroke-dashoffset', (RING_C * (1 - (i + 1) / N)).toFixed(2));
    S.root.querySelector('.sl-prog').setAttribute('aria-valuenow', String(i + 1));
    S.root.querySelector('.sl-edge.prev').disabled = i === 0; S.root.querySelector('.sl-edge.next').disabled = i === N - 1;
    c.scrollTop = 0; slStepUi(); countUp(S);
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
      if (e.key === 'ArrowDown') { if (!list.hidden) { e.preventDefault(); mark((sel + 1) % items.length); } else if (input.id === 'q' || input.id === 'bigq' || input.id === 'sq') { var f = $('.res a.rt'); if (f && /^\/search/.test(location.hash.slice(1))) { e.preventDefault(); f.focus(); } } }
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
  function searchField(q) {
    var inp = el('input', { type: 'search', id: 'sq', class: 'bigq', placeholder: 'Wissen durchsuchen', 'aria-label': 'Suche (mobil)', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'sqsugg', 'aria-autocomplete': 'list' });
    inp.value = q;
    var list = el('ul', { id: 'sqsugg', class: 'sugg', role: 'listbox', hidden: true });
    var form = el('form', { class: 'sq-wrap', role: 'search' }, inp, list);
    initSearchBox(inp, list, form);
    return form;
  }
  function viewSearch(qs) {
    var q = qs.get('q') || '';
    $('#q').value = q;
    var filters = { d: split(qs.get('d')), st: split(qs.get('st')), q: split(qs.get('ql')), len: split(qs.get('len')), s: qs.get('s') === '1', v: qs.get('v') === '1' };
    var sort = qs.get('sort') || 'rel';
    var page = el('div', { class: 'page search' });
    page.appendChild(el('header', { class: 'shead' }, el('span', { class: 'augenbraue', text: 'Intelligente Suche' }),
      el('h1', null, q ? 'Suche: ' + q : 'Suche')));
    if (!window.matchMedia || !matchMedia('(min-width:760px)').matches) page.appendChild(searchField(q));
    var box = el('div', { class: 'sbox' });
    page.appendChild(box);
    if (!q.trim()) {
      box.appendChild(chipRow('Probier es mit:', POP.concat(['Ägypten', 'maschinelles Lernen'])));
      box.appendChild(el('div', { class: 'help' }, el('p', { class: 'lead', text: 'Tippfehler, Präfixe, Deutsch und Englisch werden verstanden.' }),
        el('ul', null, el('li', null, el('code', { text: '"black death"' }), ' – exakte Phrase'), el('li', null, el('code', { text: 'pope -avignon' }), ' – Wort ausschließen'),
          el('li', null, el('code', { text: 'ML' }), ', ', el('code', { text: 'maschinelles Lernen' }), ' – Synonyme und Abkürzungen'), el('li', null, el('code', { text: 'neural netwrk' }), ' – Tippfehler'),
          el('li', null, el('kbd', { text: '/' }), ' Suche fokussieren · ', el('kbd', { text: '\u2193' }), ' ', el('kbd', { text: 'Enter' }), ' Trefferliste · ', el('kbd', { text: 'Esc' }), ' leeren'))));
      setPage('Suche', page, null, null, false, 'search');
      return Promise.resolve();
    }
    box.appendChild(el('p', { class: 'meta', role: 'status', text: 'Suche läuft …' }));
    setPage('Suche: ' + q, page, null, null, true, 'search');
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
          ol.appendChild(el('li', { class: 'hit', style: domStyle(it.d) },
            el('div', { class: 'path', text: it.dn + (it.sub && it.sub !== it.t ? ' › ' + it.sub : '') }),
            el('h3', null, el('a', { class: 'rt', href: '#/a/' + it.id }, parts(E.highlight(it.t, R.terms)))),
            el('p', { class: 'snip' }, parts(E.snippet(r, R))),
            el('div', { class: 'badges small' }, miniBadges(it), badge(readMin(it.w) + ' Min. · ' + nf(it.w) + ' Wörter', 'plain'))));
        });
        shown = Math.min(R.results.length, shown + 25);
        more.hidden = shown >= R.results.length;
      }
      more.addEventListener('click', renderMore);
      renderMore();
      if (!R.total) res.insertBefore(el('div', { class: 'empty' }, el('p', { text: 'Keine Treffer.' }), el('p', { class: 'meta', text: 'Versuche weniger Wörter, entferne Filter oder prüfe die Schreibweise.' }), chipRow('Vorschläge:', POP.slice(0, 6))), ol);
      res.appendChild(more);
      ol.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        var links = Array.prototype.slice.call(ol.querySelectorAll('a.rt')), i = links.indexOf(document.activeElement);
        if (i < 0) return; e.preventDefault();
        if (e.key === 'ArrowDown') { if (i + 1 >= links.length && shown < R.results.length) { renderMore(); links = Array.prototype.slice.call(ol.querySelectorAll('a.rt')); } if (links[i + 1]) links[i + 1].focus(); }
        else if (i === 0) searchInput().focus(); else links[i - 1].focus();
      });
      layout.appendChild(res); box.appendChild(layout);
    });
  }
  function searchInput() { var s = $('#sq'); return s && s.offsetParent !== null ? s : $('#q'); }
  function split(s) { return s ? s.split(',').filter(Boolean) : []; }
  function setParam(qs, k, v) {
    if (v === '' || v === null || v === undefined || v === false) qs.delete(k); else qs.set(k, v);
    location.hash = '#/search?' + qs.toString();
  }
  function facetPanel(R, filters, qs) {
    var active = filters.d.length + filters.q.length + filters.st.length + filters.len.length + (filters.s ? 1 : 0) + (filters.v ? 1 : 0);
    var wide = window.matchMedia && matchMedia('(min-width:1100px)').matches;
    var p = el('details', { class: 'facets', 'aria-label': 'Filter', open: wide || active > 0 }, el('summary', { class: 'fsum', text: 'Filter' + (active ? ' (' + active + ' aktiv)' : '') }));
    function group(title, key, counts, labelOf, qkey, order) {
      var keys = (order || Object.keys(counts)).filter(function (k) { return counts[k] || (filters[key] && filters[key].indexOf(k) >= 0); });
      if (!keys.length) return;
      if (!order) keys.sort(function (a, b) { return counts[b] - counts[a]; });
      var f = el('fieldset', null, el('legend', { text: title })), g = el('div', { class: 'fgroup' });
      keys.forEach(function (k) {
        var id = 'f-' + qkey + '-' + k, on = filters[key].indexOf(k) >= 0;
        g.appendChild(el('label', { class: 'fl', for: id }, el('input', { type: 'checkbox', id: id, checked: on, onchange: function () {
          var cur = filters[key].slice(), ix = cur.indexOf(k); if (ix >= 0) cur.splice(ix, 1); else cur.push(k); setParam(qs, qkey, cur.join(','));
        } }), el('span', { text: labelOf(k) }), el('span', { class: 'cnt', text: String(counts[k] || 0) })));
      });
      f.appendChild(g); p.appendChild(f);
    }
    group('Wissensgebiet', 'd', R.facets.d, function (k) { return APP.domName[k] || k; }, 'd');
    group('Qualität', 'q', R.facets.q, function (k) { return Q_LABEL[k]; }, 'ql', ['0', '1', '2', '3']);
    group('Status', 'st', R.facets.st, function (k) { return ST_LABEL[k] || k; }, 'st');
    group('Länge', 'len', R.facets.len, function (k) { return LEN_LABEL[k]; }, 'len', ['short', 'medium', 'long']);
    var f = el('fieldset', null, el('legend', { text: 'Weitere' })), g2 = el('div', { class: 'fgroup' });
    [['s', 'Nur sensible Artikel', R.facets.s.ja], ['v', 'Mit offenen [VERIFY]', R.facets.v.ja]].forEach(function (o) {
      g2.appendChild(el('label', { class: 'fl' }, el('input', { type: 'checkbox', checked: filters[o[0]], onchange: function (e) { setParam(qs, o[0], e.target.checked ? '1' : ''); } }), el('span', { text: o[1] }), el('span', { class: 'cnt', text: String(o[2] || 0) })));
    });
    f.appendChild(g2); p.appendChild(f);
    if (active) {
      p.appendChild(el('button', { type: 'button', class: 'btn ghost', text: 'Filter zurücksetzen', onclick: function () { location.hash = '#/search?q=' + encodeURIComponent(qs.get('q') || ''); } }));
    }
    return p;
  }

  // ---------- stats ----------
  function donut(S) {
    var NS = 'http://www.w3.org/2000/svg', C = 2 * Math.PI * 70, svg = document.createElementNS(NS, 'svg'), off = 0;
    svg.setAttribute('viewBox', '0 0 190 190'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Qualitätsstufen: ' + S.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '));
    function circ(cls, len, o) {
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', '95'); c.setAttribute('cy', '95'); c.setAttribute('r', '70'); c.setAttribute('class', cls);
      if (len !== null) { c.setAttribute('stroke-dasharray', Math.max(len - 2, 0.1) + ' ' + (C - Math.max(len - 2, 0.1))); c.setAttribute('stroke-dashoffset', String(-o)); }
      svg.appendChild(c);
    }
    circ('trk', null, 0);
    S.q.forEach(function (n, i) { var len = C * n / S.total; if (n) circ('q' + i, len, off); off += len; });
    return el('div', { class: 'donut' }, svg, el('div', { class: 'mid' }, el('strong', { text: String(S.total) }), el('span', { text: 'Werke' })), legend());
  }
  function viewStats() {
    var S = APP.stats, page = el('div', { class: 'page stats' });
    page.appendChild(crumbs([['Start', '#/'], ['Statistik', null]]));
    page.appendChild(el('header', { class: 'shead' }, el('span', { class: 'augenbraue', text: 'Prüfstand' }), el('h1', { text: 'Fortschritt und Prüfstand' }),
      el('p', { class: 'lead', text: 'Stand: ' + S.built + '. Keiner der ' + S.total + ' Artikel ist menschlich freigegeben.' })));
    page.appendChild(el('ul', { class: 'kpis' }, kpi(S.total, 'Werke'), kpi(nf(S.words), 'Wörter'), kpi(S.q[2] + S.q[3], 'KI-Review'), kpi(S.q[3], 'Faktencheck'), kpi(S.verify, 'offene [VERIFY]'), kpi(S.domains.reduce(function (a, d) { return a + d.sens_open; }, 0), 'sensibel ohne Review')));
    var qrows = el('div', { class: 'qrows' }, S.q.map(function (n, i) {
      return el('div', { class: 'qrow' }, el('span', null, el('span', { class: 'sw q' + i }), Q_LABEL[i]),
        el('div', { class: 'track', role: 'img', 'aria-label': Q_LABEL[i] + ': ' + n }, el('i', { class: 'seg q' + i, style: 'width:' + pct(n, S.total) + '%' })), el('b', { text: String(n) }));
    }));
    page.appendChild(el('div', { class: 'charts' },
      el('section', { class: 'panel' }, el('h2', { text: 'Qualitätsstufen' }), donut(S)),
      el('section', { class: 'panel' }, el('h2', { text: 'Verteilung nach Stufe' }), qrows,
        el('h2', { style: 'margin-top:26px', text: 'Status laut catalog.json' }),
        el('ul', { class: 'inlinekv' }, Object.keys(S.status).map(function (k) { return el('li', { text: (ST_LABEL[k] || k) + ': ' + S.status[k] }); })))));
    var sec = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-fd' });
    sec.appendChild(secHead('Wissensgebiete', 'Fortschritt je Wissensgebiet', 'Balkenlänge = Artikelzahl, Farben = Qualitätsstufen.'));
    sec.lastChild.querySelector('h2').id = 'h-fd';
    var max = Math.max.apply(null, S.domains.map(function (d) { return d.total; }));
    var bars = el('div', { class: 'panel dbars' }, S.domains.slice().sort(function (a, b) { return b.total - a.total; }).map(function (d) {
      var b = stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '));
      b.style.width = (100 * d.total / max) + '%';
      return el('a', { class: 'dbar', href: '#/d/' + d.slug, style: domStyle(d.slug) }, el('span', { text: d.name }), el('div', { style: 'min-width:0' }, b), el('b', { text: String(d.total) }));
    }));
    sec.appendChild(bars); sec.appendChild(el('div', { class: 'legendrow', style: 'margin-top:14px' }, legend()));
    page.appendChild(sec);
    var sec2 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-dt' });
    sec2.appendChild(secHead('Details', 'Tabelle je Wissensgebiet'));
    sec2.lastChild.querySelector('h2').id = 'h-dt';
    var rows = S.domains.map(function (d) {
      return el('tr', null, el('th', { scope: 'row' }, A('#/d/' + d.slug, d.name)), el('td', { text: String(d.total) }),
        el('td', { class: 'barcell' }, stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '))),
        el('td', { text: d.q.join(' / ') }), el('td', { text: nf(d.words) }), el('td', { text: String(d.verify) }), el('td', { text: String(d.sensitive) }), el('td', { text: String(d.sens_open) }));
    });
    sec2.appendChild(el('div', { class: 'tablewrap' }, el('table', { class: 'dt' },
      el('caption', { class: 'sr', text: 'Fortschritt je Domäne' }),
      el('thead', null, el('tr', null, ['Wissensgebiet', 'Werke', 'Qualität', 'Entwurf / Bereinigt / Review / Faktencheck', 'Wörter', 'VERIFY', 'Sensibel', 'Sensibel ohne Review'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
      el('tbody', null, rows))));
    page.appendChild(sec2);
    var sec3 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-vf' });
    sec3.appendChild(secHead('Offene Punkte', 'Offene [VERIFY] (' + S.verify_list.length + ' Artikel)', 'Aussagen, die der Faktencheck nicht bestätigen konnte.'));
    sec3.lastChild.querySelector('h2').id = 'h-vf';
    sec3.appendChild(el('div', { class: 'box', style: 'max-width:none;margin-top:0' }, el('ul', { class: 'artlist' }, S.verify_list.map(function (v) {
      return el('li', null, el('div', { class: 'at' }, A('#/a/' + v.id, v.t), el('span', { class: 'meta', text: v.dn + ' · ' + v.n + '×' })), v.ctx.length ? el('p', { class: 'sum', text: '\u201E' + v.ctx[0] + '\u201C' }) : null);
    }))));
    page.appendChild(sec3);
    var sec4 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-sn' });
    sec4.appendChild(secHead('Menschliche Prüfung', 'Sensible Artikel ohne Review (' + S.sens_list.length + ')', 'Religion, Recht, Medizin, Finanzen: vor einer Freigabe 100 % menschliche Prüfung.'));
    sec4.lastChild.querySelector('h2').id = 'h-sn';
    var byDom = {};
    S.sens_list.forEach(function (x) { (byDom[x.dn] = byDom[x.dn] || []).push(x); });
    Object.keys(byDom).forEach(function (dn) {
      sec4.appendChild(el('details', { class: 'box', style: 'max-width:none;margin-top:12px' }, el('summary', { text: dn + ' (' + byDom[dn].length + ')' }),
        el('ul', null, byDom[dn].map(function (x) { return el('li', null, A('#/a/' + x.id, x.t), ' ', qBadge(x.q)); }))));
    });
    page.appendChild(sec4);
    setPage('Statistik', page, null, null, false, 'stats');
    return Promise.resolve();
  }

  // ---------- global UI ----------
  var lastY = 0;
  function scrollUI() {
    var y = window.pageYOffset || 0;
    $('#totop').classList.toggle('show', y > 700);
    var art = APP.art;
    if (art && art.body.isConnected) {
      var r = art.body.getBoundingClientRect(), total = Math.max(r.height - window.innerHeight * 0.5, 1);
      $('#rprog').style.transform = 'scaleX(' + Math.min(1, Math.max(0, -r.top / total)) + ')';
      var cur = -1;
      for (var i = 0; i < art.heads.length; i++) { if (art.heads[i] && art.heads[i].getBoundingClientRect().top < 140) cur = i; else break; }
      if (art.cur !== cur) {
        art.cur = cur;
        art.links.forEach(function (l, i) { if (i === cur) { l.classList.add('on'); l.setAttribute('aria-current', 'location'); } else { l.classList.remove('on'); l.removeAttribute('aria-current'); } });
      }
    }
  }
  function initUI() {
    var burger = $('#burger'), root = document.documentElement, ticking = false;
    burger.addEventListener('click', function () {
      var o = document.body.classList.toggle('navopen');
      burger.setAttribute('aria-expanded', o ? 'true' : 'false'); burger.setAttribute('aria-label', o ? 'Navigation schließen' : 'Navigation öffnen');
      if (o) { var c = $('#navclose'); if (c) c.focus(); }
    });
    function setTheme(t) {
      root.setAttribute('data-theme', t); try { localStorage.setItem('alex-theme', t); } catch (e) { }
      var th = $('#theme'); th.setAttribute('aria-label', t === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'); th.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#ffffff' : '#0a121c');
    }
    setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    $('#theme').addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
    $('#totop').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); var m = $('#main'); m.focus({ preventScroll: true }); });
    window.addEventListener('scroll', function () { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; scrollUI(); }); }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('navopen')) { closeNav(); burger.focus(); return; }
      var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.key === 's' || e.key === 'S') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !APP.sl && /^#\/a\/[^/?]+$/.test(location.hash) && $('#slbtn')) { e.preventDefault(); location.hash = $('#slbtn').getAttribute('href'); return; }
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        var cand = [$('#bigq'), $('#sq'), $('#q')].filter(function (n) { return n && n.offsetParent !== null; })[0] || $('#q');
        cand.focus(); cand.select();
      }
    });
  }
  initUI();
  boot();
})();
