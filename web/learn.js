/* Alexandria Learn: structured lessons with practice, quizzes and flashcards. Progress stays in this browser. */
(function () {
  'use strict';
  var STORAGE = 'alex-learn-v1', FILE = location.protocol === 'file:';
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; })();
  var data = { courses: [] }, state = load(), root = document.getElementById('learn-root'), status = document.getElementById('learn-status');

  function el(tag, props) {
    var n = document.createElement(tag), i, c;
    if (props) for (var k in props) {
      var v = props[k]; if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else n.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i]; if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function load() { try { var x = JSON.parse(localStorage.getItem(STORAGE) || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch (e) {} }
  function isDone(id) { return !!(state[id] && state[id].done); }
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function getData() {
    if (FILE) return loadScript(BASE + 'data/learn.js').then(function () { return window.ALEX && window.ALEX.learn; });
    return fetch(BASE + 'data/learn.json').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(function () { return loadScript(BASE + 'data/learn.js').then(function () { return window.ALEX && window.ALEX.learn; }); });
  }

  // ---- inline markdown: **bold**, `code`, x^2 (superscript). Text only, no HTML. ----
  function inline(text, into) {
    var re = /(\*\*[^*]+\*\*|`[^`]+`|[A-Za-z0-9)\]]\^-?[A-Za-z0-9]+)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) into.appendChild(document.createTextNode(text.slice(last, m.index)));
      var t = m[0];
      if (t.charAt(0) === '*') into.appendChild(el('strong', { text: t.slice(2, -2) }));
      else if (t.charAt(0) === '`') into.appendChild(el('code', { text: t.slice(1, -1) }));
      else { var p = t.indexOf('^'); into.appendChild(document.createTextNode(t.slice(0, p))); into.appendChild(el('sup', { text: t.slice(p + 1) })); }
      last = m.index + t.length;
    }
    if (last < text.length) into.appendChild(document.createTextNode(text.slice(last)));
    return into;
  }
  function render(md) {
    var box = el('div', { class: 'lesson-body' }), lines = md.split('\n'), i = 0, m;
    while (i < lines.length) {
      var l = lines[i];
      if (!l.trim()) { i++; continue; }
      if ((m = /^(#{2,4})\s+(.*)$/.exec(l))) { box.appendChild(inline(m[2], el('h' + m[1].length))); i++; continue; }
      if (/^```/.test(l)) { var code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; box.appendChild(el('pre', null, el('code', { text: code.join('\n') }))); continue; }
      if (/^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) {
        var ord = /^\s*\d+\./.test(l), ul = el(ord ? 'ol' : 'ul');
        while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]))) { ul.appendChild(inline(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''), el('li'))); i++; }
        box.appendChild(ul); continue;
      }
      if (/^\|/.test(l)) {
        var rows = []; while (i < lines.length && /^\|/.test(lines[i])) { if (!/^\|[\s:|-]+\|?$/.test(lines[i])) rows.push(lines[i].replace(/^\||\|$/g, '').split('|').map(function (x) { return x.trim(); })); i++; }
        var tb = el('table'); rows.forEach(function (r, k) { var tr = el('tr'); r.forEach(function (c) { tr.appendChild(inline(c, el(k ? 'td' : 'th'))); }); tb.appendChild(tr); }); box.appendChild(tb); continue;
      }
      var para = []; while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|```|\s*[-*]\s|\s*\d+\.\s|\|)/.test(lines[i])) para.push(lines[i++]);
      box.appendChild(inline(para.join(' '), el('p')));
    }
    return box;
  }

  // ---- views ----
  function crumb(parts) { return el('p', { class: 'learn-crumb' }, parts); }
  function findCourse(id) { return data.courses.filter(function (c) { return c.id === id; })[0]; }
  function viewHome() {
    clear(root); document.title = 'Learn · Alexandria';
    root.appendChild(el('div', null, el('p', { class: 'augenbraue', text: 'Structured learning' }), el('h1', { text: 'Learn' }),
      el('p', { class: 'lead', text: 'Courses in a fixed order. Each lesson lists what you should know first, explains the idea, shows worked examples and gives you practice, a quiz and flashcards. Your progress is stored only in this browser.' }),
      el('p', { class: 'notice', role: 'note', text: 'AI-written lessons, not yet human-verified. Check important facts against your textbook or teacher.' })));
    var g = el('div', { class: 'learn-courses' });
    data.courses.forEach(function (c) {
      var done = c.lessons.filter(function (x) { return isDone(x.id); }).length, pct = Math.round(100 * done / c.lessons.length);
      var bar = el('div', { class: 'learn-bar', role: 'img', 'aria-label': pct + ' percent done' }); var fill = el('i'); fill.style.width = pct + '%'; bar.appendChild(fill);
      g.appendChild(el('section', { class: 'learn-course' }, el('h2', { text: c.title }), el('p', { text: c.blurb }), el('p', { class: 'meta', text: c.lessons.length + ' lessons' }), bar,
        el('p', { class: 'meta', text: done + ' of ' + c.lessons.length + ' done' }), el('a', { class: 'knopf', href: '#/c/' + c.id, text: done ? 'Continue' : 'Start course' })));
    });
    root.appendChild(g);
  }
  function viewCourse(id) {
    var c = findCourse(id); if (!c) return viewHome();
    clear(root); document.title = c.title + ' · Learn · Alexandria';
    root.appendChild(crumb([el('a', { href: '#/', text: 'Learn' }), ' / ' + c.title]));
    root.appendChild(el('h1', { text: c.title })); root.appendChild(el('p', { class: 'lead', text: c.blurb }));
    var lvl = null, ul = null;
    c.lessons.forEach(function (x) {
      if (x.level !== lvl) { lvl = x.level; root.appendChild(el('h2', { class: 'learn-level', text: lvl })); ul = el('ul', { class: 'learn-list' }); root.appendChild(ul); }
      ul.appendChild(el('li', null, el('a', { href: '#/c/' + c.id + '/' + x.id }, el('span', { class: 'n', text: x.order }), el('span', { text: x.title }), isDone(x.id) ? el('span', { class: 'done', text: 'Done' }) : null)));
    });
  }
  function norm(s) { return String(s).toLowerCase().replace(/[−–]/g, '-').replace(/[^0-9a-z./-]/g, ''); }
  function numval(s) { s = String(s).trim().replace(/,/g, '').replace(/[−–]/g, '-'); var m = /^(-?\d+)\s*\/\s*(\d+)$/.exec(s); if (m) return Number(m[1]) / Number(m[2]); var d = /-?\d+(?:\.\d+)?/.exec(s); return d ? Number(d[0]) : NaN; }
  function mcOptions(e) {   // correct answer + 3 plausible wrong ones, shuffled deterministically per question
    var ans = String(e.answer).trim(), seed = 7; for (var i = 0; i < e.q.length; i++) seed = (seed * 31 + e.q.charCodeAt(i)) >>> 0;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    var bad = [], m = /^(-?\d+)\s*\/\s*(\d+)$/.exec(ans);
    if (m) { var n = +m[1], d = +m[2]; bad = [d + '/' + n, (n + 1) + '/' + d, n + '/' + (d + 1), (n * 2) + '/' + d, (n - 1) + '/' + d]; }
    else {
      var t = /-?\d+(?:\.\d+)?/.exec(ans);
      if (t) {
        var v = Number(t[0]), dec = (t[0].split('.')[1] || '').length, whole = Number.isInteger(v);
        [v + 1, v - 1, v * 2, v / 2, v + 2, v - 2, v + 10, v - 10, v * 10, -v].forEach(function (c) {
          if (!isFinite(c) || c === v || (whole && !Number.isInteger(c))) return;
          bad.push(ans.replace(t[0], String(+c.toFixed(Math.max(dec, 2)))));
        });
      }
    }
    var seen = {}; seen[ans] = 1; bad = bad.filter(function (b) { if (seen[b]) return false; seen[b] = 1; return true; });
    for (var k = bad.length - 1; k > 0; k--) { var r = Math.floor(rnd() * (k + 1)), tmp = bad[k]; bad[k] = bad[r]; bad[r] = tmp; }
    var all = [ans].concat(bad.slice(0, 3));
    for (var q = all.length - 1; q > 0; q--) { var w = Math.floor(rnd() * (q + 1)), x = all[q]; all[q] = all[w]; all[w] = x; }
    return all;
  }
  function exercise(e, k) {
    var sol = el('div', { class: 'sol', hidden: true }, el('p', null, el('strong', { text: 'Answer: ' }), e.answer), el('p', { text: e.steps })), fb = el('span', { class: 'fb', role: 'status' });
    var row = el('div', { class: 'row' });
    if (e.num) {   // numeric exercise -> multiple choice (clear which form of the answer is wanted); wrong options are derived from the answer
      var opts = el('div', { class: 'opts' }), done = false;
      mcOptions(e).forEach(function (ch) {
        var b = el('button', { class: 'knopf opt', type: 'button', text: ch });
        b.onclick = function () {
          if (done) return; done = true;
          var ok = ch === String(e.answer); b.className += ok ? ' ok' : ' no';
          fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.textContent = ok ? 'Correct.' : 'Not quite. The answer is: ' + e.answer;
        };
        opts.appendChild(b);
      });
      row.appendChild(opts);
    }
    var show = el('button', { class: 'knopf', type: 'button', text: 'Show solution' }); show.onclick = function () { sol.hidden = !sol.hidden; show.textContent = sol.hidden ? 'Show solution' : 'Hide solution'; };
    row.appendChild(show); row.appendChild(fb);
    return el('div', { class: 'ex' }, inline(k + '. ' + e.q, el('p', { class: 'q' })), row, sol);
  }
  function quiz(items) {
    var wrap = el('div'), score = el('p', { class: 'meta', role: 'status' }), right = 0, answered = 0;
    items.forEach(function (it, k) {
      var opts = el('div', { class: 'opts' }), fb = el('p', { class: 'meta', role: 'status' }), done = false;
      it.choices.forEach(function (ch) {
        var b = el('button', { class: 'knopf opt', type: 'button', text: ch });
        b.onclick = function () {
          if (done) return; done = true; answered++;
          var ok = ch === it.answer; if (ok) right++;
          b.className += ok ? ' ok' : ' no'; fb.textContent = ok ? 'Correct.' : 'Not quite. The answer is: ' + it.answer;
          score.textContent = 'Score: ' + right + ' of ' + answered + ' answered (' + items.length + ' questions)';
        };
        opts.appendChild(b);
      });
      wrap.appendChild(el('div', { class: 'qz' }, inline((k + 1) + '. ' + it.q, el('p', { class: 'q' })), opts, fb));
    });
    wrap.appendChild(score); return wrap;
  }
  function flash(cards) {
    var g = el('div', { class: 'fc' });
    cards.forEach(function (c) { var b = el('button', { type: 'button', 'aria-label': 'Flashcard, press to flip', text: c.front }), side = 0; b.onclick = function () { side = 1 - side; b.textContent = side ? c.back : c.front; }; g.appendChild(b); });
    return g;
  }
  function viewLesson(cid, lid) {
    var c = findCourse(cid), x = c && c.lessons.filter(function (l) { return l.id === lid; })[0]; if (!x) return viewCourse(cid);
    clear(root); document.title = x.title + ' · ' + c.title + ' · Alexandria Learn'; var idx = c.lessons.indexOf(x);
    root.appendChild(crumb([el('a', { href: '#/', text: 'Learn' }), ' / ', el('a', { href: '#/c/' + c.id, text: c.title }), ' / Lesson ' + x.order]));
    root.appendChild(el('p', { class: 'augenbraue', text: x.level })); root.appendChild(el('h1', { text: x.title }));
    root.appendChild(el('div', { class: 'learn-box' }, el('h2', { text: 'After this lesson you can' }), el('ul', null, x.objectives.map(function (o) { return inline(o.replace(/^You can\s*/i, ''), el('li')); }))));
    if (x.prereq.length) {
      var pr = x.prereq.map(function (p) { var l = c.lessons.filter(function (z) { return z.id === p; })[0]; return l ? el('a', { href: '#/c/' + c.id + '/' + l.id, text: 'Lesson ' + l.order + ': ' + l.title }) : null; }).filter(Boolean);
      if (pr.length) root.appendChild(el('p', { class: 'meta' }, ['Previous lesson: ', pr[0]]));
    }
    root.appendChild(render(x.md));
    root.appendChild(el('h2', { text: 'Practice' })); x.exercises.forEach(function (e, k) { root.appendChild(exercise(e, k + 1)); });
    root.appendChild(el('h2', { text: 'Quick quiz' })); root.appendChild(quiz(x.quiz));
    root.appendChild(el('h2', { text: 'Flashcards' })); root.appendChild(flash(x.cards));
    root.appendChild(el('div', { class: 'learn-box' }, el('h2', { text: 'Glossary' }), el('ul', null, x.glossary.map(function (t) { return el('li', null, el('strong', { text: t.term + ': ' }), t.def); }))));
    var mark = el('button', { class: 'knopf', type: 'button', text: isDone(x.id) ? 'Mark as not done' : 'Mark lesson as done' });
    mark.onclick = function () { state[x.id] = { done: !isDone(x.id) }; save(); viewLesson(cid, lid); status.textContent = 'Progress saved in this browser.'; };
    var prev = c.lessons[idx - 1], next = c.lessons[idx + 1];
    root.appendChild(el('div', { class: 'learn-nav' }, prev ? el('a', { class: 'knopf', href: '#/c/' + c.id + '/' + prev.id, text: 'Previous: ' + prev.title }) : el('span'), mark,
      next ? el('a', { class: 'knopf', href: '#/c/' + c.id + '/' + next.id, text: 'Next: ' + next.title }) : el('span')));
    window.scrollTo(0, 0);
  }
  function route() {
    var h = decodeURIComponent((location.hash || '#/').slice(1)), m;
    if ((m = /^\/c\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(h))) viewLesson(m[1], m[2]);
    else if ((m = /^\/c\/([a-z0-9-]+)$/.exec(h))) viewCourse(m[1]);
    else viewHome();
  }
  getData().then(function (d) { data = d || { courses: [] }; window.addEventListener('hashchange', route); route(); })
    .catch(function () { clear(root); root.appendChild(el('p', { class: 'notice', text: 'Could not load the lessons.' })); });
  // theme toggle (same behaviour as the other pages)
  var tb = document.getElementById('theme');
  if (tb) tb.onclick = function () { var t = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('alex-theme', t); } catch (e) {} tb.setAttribute('aria-pressed', String(t === 'light')); };
})();
