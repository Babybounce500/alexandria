/* Alexandria: knowledge network between the articles.
   Canvas ohne externe Bibliothek, Kraeftelayout mit Gitter-Naeherung, nur textContent/DOM-Methoden. */
(function () {
  'use strict';
  var FILE = location.protocol === 'file:';
  // ---------- UI strings (English core) ----------
  // All user-visible text lives here. Later translations: see docs/I18N.md. (ET = edge-type bit masks.)
  var T = {
    tMention: "Mention",
    tSimilar: "Similar",
    tSameDomain: "Same domain",
    tNeighbor: "Neighboring domain",
    tYearPlace: "Year/place",
    toDark: "Switch to dark theme",
    toLight: "Switch to light theme",
    layoutDone: "Layout complete",
    connSfx: " connections",
    bm: "Ment.",
    bs: "Sim.",
    by: "Year/place",
    bn: "Nbr.",
    bd: "Area",
    egoNet: "Ego network",
    fullNet: "Full network",
    pickNode: "Pick a node to see its edges, backlinks and jump targets.",
    clickNode: "Click a node or search for an article. The node brightens and its neighbors light up.",
    articlesSfx: " articles",
    domainsSfx: " domains",
    mostConnected: "Most connected",
    minRead: " min read",
    readArticle: "Read article",
    slides: "Slides",
    showEgo: "Show ego network",
    edgeTypes: "Edge types",
    neighbors: "Neighbors",
    isolatedNote: "No content connections. This article is isolated.",
    mentionedIn: "Mentioned in",
    noMention: "No other article mentions this title.",
    center: "Center",
    hop1: "1 hop (",
    hop2: "2 hops (",
    byDegree: "Articles by connectivity (",
    of: " of ",
    pageName: "Knowledge network",
    egoOf: "Ego network of ",
    articlesIn: " articles within ",
    hop: " hop",
    hops: " hops",
    surprise: "Surprise: ",
    farFrom: ") is far from ",
    noMatch: "No match",
    paths: "Learning paths",
    pathsLead: "Computed automatically from the network. Topic paths walk through the core articles of one domain, starting at its hub; bridges connect two domains. Each step leads to the article and its slides. Your progress is stored only in this browser.",
    noPaths: "No paths computed yet.",
    steps: " steps",
    back: "Back",
    next: "Next",
    stepWord: "Step ",
    of2: " of ",
    article: "Article",
    pathSay: "Learning path: ",
    netQuality: "Network quality",
    isoLead: " articles have at most one content connection (degree 0–1). They lack links or neighboring topics.",
    weakDomains: "Domains with little connectivity",
    thDomain: "Domain",
    thArt: "Art.",
    thDeg: "Ø degree",
    thIso: "isol.",
    isoArticles: "Isolated articles",
    asOf: "as of ",
    loadErr: "Could not load the network data. Please generate data/graph.json (tools/alex_graph.py)."
  };
  var ET = { m: 1, s: 2, d: 4, n: 8, y: 16 };
  var TNAME = { m: T.tMention, s: T.tSimilar, d: T.tSameDomain, n: T.tNeighbor, y: T.tYearPlace };
  var CONTENT = ET.m | ET.s | ET.y;
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  try { if (window.matchMedia) matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function (e) { reduce = e.matches; if (reduce) { pulses = []; } dirty(); }); } catch (e) { }

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v);
    }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }

  // ---------- Theme ----------
  (function () {
    var t = null; try { t = localStorage.getItem('alex-theme'); } catch (e) { }
    if (t !== 'light' && t !== 'dark') t = 'dark';
    function set(t) {
      root.setAttribute('data-theme', t); try { localStorage.setItem('alex-theme', t); } catch (e) { }
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#ffffff' : '#0a121c');
      var b = $('theme'); if (b) { b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false'); b.setAttribute('aria-label', t === 'light' ? T.toDark : T.toLight); }
      readColors(); dirty();
    }
    root.setAttribute('data-theme', t);
    document.addEventListener('DOMContentLoaded', function () { $('theme').addEventListener('click', function () { set(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }); set(t); });
  })();
  var COL = {};
  function readColors() {
    var cs = getComputedStyle(root), g = function (n, d) { return (cs.getPropertyValue(n) || d).trim() || d; };
    COL.bg = g('--bg', '#0b1320'); COL.text = g('--text', '#dfeaff'); COL.mut = g('--gedaempft', '#a3bbd9'); COL.acc = g('--akzent', '#4fe3d0');
    COL.nv = g('--nv', '#8be04e'); COL.a2 = g('--akzent2', '#8fa8ff'); COL.warn = g('--warn', '#ffd83d');
    COL.ds = parseFloat(g('--ds', '80%')); COL.dl = parseFloat(g('--dl', '64%')); COL.light = root.getAttribute('data-theme') === 'light';
  }

  // ---------- Daten ----------
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load')); }; document.head.appendChild(s); }); }
  var level = 'full';   // islands (Gesamtansicht) | domain (Teilansicht) | full (alter Vollgraph, nur file://)
  var curDom = -1, loadTok = 0;
  function loadJson(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadGraph() {
    if (FILE) return loadScript('data/graph.js').then(function () { return window.ALEX.graph; });
    return loadJson('data/net/islands.json').then(function (g) { level = 'islands'; return g; })
      .catch(function () { return loadScript('data/graph.js').then(function () { return window.ALEX.graph; }); });
  }
  var G, n, nid = [], ntitle = [], ndom = [], ndeg = [], idIdx = {}, adj = [], doms = [], nEdges;
  var X, Y, gview;  // globales Layout
  function build(g) {
    G = g; n = g.nodes.length; doms = g.domains || doms;
    nid = []; ntitle = []; ndom = []; ndeg = []; idIdx = {}; adj = [];
    g.nodes.forEach(function (r, i) { nid[i] = r[0]; ntitle[i] = r[1]; ndom[i] = r[2]; ndeg[i] = r[3]; idIdx[r[0]] = i; adj[i] = []; });
    g.edges.forEach(function (e) { adj[e[0]].push([e[1], e[2], e[3]]); adj[e[1]].push([e[0], e[2], e[3]]); });
    nEdges = g.edges.length;
  }
  function prim(mask) { return mask & ET.m ? 'm' : mask & ET.s ? 's' : mask & ET.y ? 'y' : mask & ET.n ? 'n' : 'd'; }
  function hue(i) { return doms[ndom[i]].h; }
  function nodeColor(i, a) { return 'hsla(' + hue(i) + ',' + COL.ds + '%,' + COL.dl + '%,' + (a === undefined ? 1 : a) + ')'; }
  var HREF_A = function (id) { return '../index.html#/a/' + encodeURIComponent(id); };
  var HREF_S = function (id) { return '../index.html#/a/' + encodeURIComponent(id) + '/slides/1'; };
  function say(t) { var s = $('nz-status'); if (s) s.textContent = t; }

  // ---------- Zufall + Layout ----------
  var seed = 12345;
  function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  // Sim: {n,x,y,vx,vy,fixed,cx,cy,edges:[a,b,len,k],rep,rk,gk}
  function newSim(m, rep, rk) { return { n: m, x: new Float32Array(m), y: new Float32Array(m), vx: new Float32Array(m), vy: new Float32Array(m), fx: new Float32Array(m), fy: new Float32Array(m), fixed: new Uint8Array(m), cx: new Float32Array(m), cy: new Float32Array(m), gk: 0, g0: 0.002, edges: [], rep: rep, rk: rk, alpha: 1, it: 0 }; }
  function stepSim(S, alpha) {
    var m = S.n, x = S.x, y = S.y, vx = S.vx, vy = S.vy, fx = S.fx, fy = S.fy, R = S.rep, i, j, k;
    fx.fill(0); fy.fill(0);
    var grid = new Map(), keys = new Int32Array(m);
    for (i = 0; i < m; i++) {
      var key = (Math.floor(x[i] / R) + 4096) * 8192 + (Math.floor(y[i] / R) + 4096); keys[i] = key;
      var l = grid.get(key); if (l) l.push(i); else grid.set(key, [i]);
    }
    var rk = S.rk * alpha;
    for (i = 0; i < m; i++) {
      var kk = keys[i];
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
        var lst = grid.get(kk + dx * 8192 + dy); if (!lst) continue;
        for (k = 0; k < lst.length; k++) {
          j = lst[k]; if (j <= i) continue;
          var ddx = x[i] - x[j], ddy = y[i] - y[j], d2 = ddx * ddx + ddy * ddy;
          if (d2 >= R * R) continue;
          if (d2 < 0.01) { ddx = rnd() - .5; ddy = rnd() - .5; d2 = ddx * ddx + ddy * ddy + .01; }
          var d = Math.sqrt(d2), f = (R - d) / d * rk;
          fx[i] += ddx * f; fy[i] += ddy * f; fx[j] -= ddx * f; fy[j] -= ddy * f;
        }
      }
    }
    var E = S.edges;
    for (k = 0; k < E.length; k += 4) {
      var a = E[k], b = E[k + 1], ex = x[b] - x[a], ey = y[b] - y[a], dd = Math.sqrt(ex * ex + ey * ey) || 0.01;
      var ff = (dd - E[k + 2]) / dd * E[k + 3] * alpha;
      fx[a] += ex * ff; fy[a] += ey * ff; fx[b] -= ex * ff; fy[b] -= ey * ff;
    }
    var gk = S.gk * alpha, g0 = S.g0;
    for (i = 0; i < m; i++) {
      if (S.fixed[i]) { vx[i] = vy[i] = 0; continue; }
      if (gk) { fx[i] += (S.cx[i] - x[i]) * gk; fy[i] += (S.cy[i] - y[i]) * gk; }
      fx[i] -= x[i] * g0 * alpha; fy[i] -= y[i] * g0 * alpha;
      var nvx = (vx[i] + fx[i]) * 0.78, nvy = (vy[i] + fy[i]) * 0.78, sp = Math.sqrt(nvx * nvx + nvy * nvy);
      if (sp > 18) { nvx *= 18 / sp; nvy *= 18 / sp; }
      vx[i] = nvx; vy[i] = nvy; x[i] += nvx; y[i] += nvy;
    }
    S.it++;
  }

  var GS = null;  // globale Sim
  function initGlobal() {
    var order = doms.map(function (d, i) { return i; }).sort(function (a, b) { return doms[b].c - doms[a].c; });
    var cnt = doms.length, cxs = new Float32Array(cnt), cys = new Float32Array(cnt), acc = 0, ga = 2.39996323;
    order.forEach(function (di, k) {
      var area = Math.max(doms[di].c, 4) * 3200; acc += area / 2;
      var r = Math.sqrt(acc / Math.PI) * 1.05; acc += area / 2;
      cxs[di] = Math.cos(k * ga) * r; cys[di] = Math.sin(k * ga) * r;
    });
    GS = newSim(n, 30, 5); GS.gk = 0.09; GS.g0 = 0.0003;
    for (var i = 0; i < n; i++) {
      var di = ndom[i], rr = 14 * Math.sqrt(doms[di].c) * Math.sqrt(rnd()), an = rnd() * 6.2832;
      GS.cx[i] = cxs[di]; GS.cy[i] = cys[di]; GS.x[i] = cxs[di] + Math.cos(an) * rr; GS.y[i] = cys[di] + Math.sin(an) * rr;
    }
    G.edges.forEach(function (e) {
      if (!(e[2] & CONTENT)) return;
      var cross = ndom[e[0]] !== ndom[e[1]];
      GS.edges.push(e[0], e[1], cross ? 60 : 22 + (1 - e[3] / 100) * 40, (0.05 + e[3] / 100 * 0.12) * (cross ? 0.10 : 1));
    });
    X = GS.x; Y = GS.y;
  }

  // ---------- Zustand ----------
  var mode = 'global';      // global | ego
  var ego = null;           // {c, idx[], pos map, S, edges:[a,b,mask,w] (lokal)}
  var view = { s: 1, tx: 0, ty: 0 };
  var etOn = { m: 1, s: 1, y: 1, n: 1, d: 1 };   // aktive Kantenarten (Filter)
  var sel = -1, hov = -1, domFilter = -1, pathSet = null, pathArr = null, pathNo = -1, pathStep = -1;
  var hops = 2, listMode = false;
  var act = null, pulses = [], running = false, needDraw = true, layoutLeft = 0, raf = 0;
  var cv, ctx, W = 0, Hh = 0, dpr = 1;

  function dirty() { needDraw = true; kick(); }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  // lokale Sicht: Positionen/Knoten des aktuellen Modus
  function curN() { return mode === 'ego' ? ego.idx.length : n; }
  function gi(l) { return mode === 'ego' ? ego.idx[l] : l; }          // lokal -> global
  function li(g) { return mode === 'ego' ? (ego.pos[g] === undefined ? -1 : ego.pos[g]) : g; }
  function px() { return mode === 'ego' ? ego.S.x : X; }
  function py() { return mode === 'ego' ? ego.S.y : Y; }

  // ---------- Ego-Netz ----------
  function buildEgo(c, hp) {
    var inc = [c], pos = {}, hopOf = {}; pos[c] = 0; hopOf[c] = 0;
    function nbrs(i, cap) {
      return adj[i].filter(function (e) { return (e[1] & (CONTENT | ET.n)) || (e[1] & ET.d && (i === c || e[0] === c)); })
        .sort(function (a, b) { return ((b[1] & CONTENT) ? 100 : 0) + b[2] - (((a[1] & CONTENT) ? 100 : 0) + a[2]); }).slice(0, cap);
    }
    var ring1 = [];
    nbrs(c, 24).forEach(function (e) { if (pos[e[0]] === undefined) { pos[e[0]] = inc.length; inc.push(e[0]); hopOf[e[0]] = 1; ring1.push(e[0]); } });
    if (hp >= 2) ring1.forEach(function (a) {
      nbrs(a, 3).forEach(function (e) { if (pos[e[0]] === undefined && inc.length < 110 && (e[1] & CONTENT)) { pos[e[0]] = inc.length; inc.push(e[0]); hopOf[e[0]] = 2; } });
    });
    var S = newSim(inc.length, 54, 6); S.g0 = 0.004;
    var par = {}; ring1.forEach(function (a, k) { par[a] = k; });
    var edges = [];
    inc.forEach(function (a, ia) {
      adj[a].forEach(function (e) {
        var ib = pos[e[0]]; if (ib === undefined || ib <= ia) return;
        if (!((e[1] & (CONTENT | ET.n)) || ((e[1] & ET.d) && (a === c || e[0] === c)))) return;
        edges.push([ia, ib, e[1], e[2]]);
        S.edges.push(ia, ib, 60 + (1 - e[2] / 100) * 70 + ((e[1] & CONTENT) ? 0 : 40), (e[1] & CONTENT ? 0.06 : 0.015) + e[2] / 100 * 0.05);
      });
    });
    ring1.sort(function (a, b) { return ndom[a] - ndom[b]; });
    ring1.forEach(function (a, k) { par[a] = k; var an = k / ring1.length * 6.2832, ia = pos[a]; S.x[ia] = Math.cos(an) * 170; S.y[ia] = Math.sin(an) * 170; });
    inc.forEach(function (a, ia) {
      if (hopOf[a] === 2) {
        var pa = adj[a].filter(function (e) { return hopOf[e[0]] === 1; })[0];
        var an = (pa ? par[pa[0]] : 0) / Math.max(1, ring1.length) * 6.2832 + (rnd() - .5) * .4;
        S.x[ia] = Math.cos(an) * (300 + rnd() * 50); S.y[ia] = Math.sin(an) * (300 + rnd() * 50);
      }
    });
    S.x[0] = 0; S.y[0] = 0; S.fixed[0] = 1;
    ego = { c: c, idx: inc, pos: pos, hop: hopOf, S: S, edges: edges, n: inc.length };
    for (var i = 0; i < 300; i++) stepSim(S, Math.max(0.05, 1 - i / 300));
    for (i = 0; i < inc.length; i++) { S.fixed[i] = 0; }
    S.fixed[0] = 1;
  }

  // ---------- Ansicht ----------
  function fitTo(list) {
    var xs = px(), ys = py(), c = 0, i, ax = [], ay = [];
    if (list) list.forEach(function (l) { if (l >= 0) { ax.push(xs[l]); ay.push(ys[l]); } });
    else for (i = 0; i < curN(); i++) { ax.push(xs[i]); ay.push(ys[i]); }
    if (!ax.length) return;
    ax.sort(function (a, b) { return a - b; }); ay.sort(function (a, b) { return a - b; });
    var q = (!list && mode === 'global' && ax.length > 50) ? Math.floor(ax.length * 0.03) : 0;   // Ausreisser ignorieren
    var x0 = ax[q], x1 = ax[ax.length - 1 - q], y0 = ay[q], y1 = ay[ay.length - 1 - q];
    var pw = Math.max(40, x1 - x0), ph = Math.max(40, y1 - y0), pad = mode === 'ego' ? 70 : 30;
    var s = Math.min((W - 2 * pad) / pw, (Hh - 2 * pad) / ph, 6);
    view.s = s; view.tx = W / 2 - (x0 + x1) / 2 * s; view.ty = Hh / 2 - (y0 + y1) / 2 * s; dirty();
  }
  function centerOn(l) { var s = Math.max(view.s, 1.2); view.s = s; view.tx = W / 2 - px()[l] * s; view.ty = Hh / 2 - py()[l] * s; dirty(); }
  function zoomAt(f, sx, sy) {
    var ns = Math.max(0.05, Math.min(14, view.s * f)); f = ns / view.s;
    view.tx = sx - (sx - view.tx) * f; view.ty = sy - (sy - view.ty) * f; view.s = ns; dirty();
  }
  function resize() {
    if (!cv) return; var r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(100, Math.round(r.width)), hh = Math.max(100, Math.round(r.height));
    if (w !== W || hh !== Hh) { var first = !W; W = w; Hh = hh; cv.width = W * dpr; cv.height = Hh * dpr; if (GS && (first || !userMoved)) fitTo(); dirty(); }
  }

  // ---------- Zeichnen ----------
  function nodeR(l) {
    var g = gi(l), k = mode === 'ego' ? 2.2 : 1;
    var rs = Math.max(0.55, Math.min(3, Math.pow(view.s, mode === 'ego' ? 0.35 : 0.5)));
    if (mode === 'ego' && l === 0) return 14;
    if (level === 'islands') return 3.5 + 0.9 * Math.sqrt(ndeg[g]);   // Inseln: feste Größe, sonst bei Herauszoomen unsichtbar
    return (1.7 + 0.7 * Math.sqrt(ndeg[g])) * rs * k;
  }
  var EDGE_STYLE = { m: ['nv', 0.55, 1.1], s: ['acc', 0.34, 0.9], y: ['warn', 0.5, 1], n: ['a2', 0.4, 1], d: ['mut', 0.18, 0.8] };
  function inFilter(g) { return domFilter < 0 || ndom[g] === domFilter; }
  function draw() {
    needDraw = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Hh);
    var xs = px(), ys = py(), m = curN(), s = view.s, tx = view.tx, ty = view.ty, i, e, k;
    var focus = hov >= 0 ? hov : sel >= 0 ? sel : -1;           // lokale Indizes
    var fset = null;
    if (focus >= 0) { fset = {}; fset[focus] = 1; edgesOf(focus).forEach(function (e) { fset[e[0] === focus ? e[1] : e[0]] = 1; }); }
    var dim = focus >= 0 ? 0.22 : 1;
    // Kanten gruppiert nach Typ
    var groups = { d: [], n: [], y: [], s: [], m: [] };
    var EL = mode === 'ego' ? ego.edges : G.edges;
    for (k = 0; k < EL.length; k++) {
      e = EL[k]; var t = prim(e[2]);
      if (mode === 'global' && t === 'd') continue;
      if (!etOn[t]) continue;
      groups[t].push(e);
    }
    ['d', 'n', 'y', 's', 'm'].forEach(function (t) {
      var L = groups[t]; if (!L.length) return;
      var st = EDGE_STYLE[t]; ctx.strokeStyle = COL[st[0]];
      var hi = [], lo = [], xo = [];
      L.forEach(function (e) {
        var a = e[0], b = e[1];
        if (mode === 'global' && domFilter >= 0 && !(inFilter(a) && inFilter(b))) { lo.push(e); return; }
        if (fset && (a === focus || b === focus)) hi.push(e); else if (mode === 'global' && ndom[a] !== ndom[b]) xo.push(e); else lo.push(e);
      });
      var base = st[1] * (COL.light ? 1.2 : 1) * (mode === 'ego' ? 1.3 : (s < 0.4 ? 0.7 : 1));
      function stroke(arr, alpha, wd) {
        if (!arr.length) return; ctx.globalAlpha = Math.min(1, alpha); ctx.lineWidth = wd; ctx.beginPath();
        for (var q = 0; q < arr.length; q++) { var a = arr[q][0], b = arr[q][1]; ctx.moveTo(xs[a] * s + tx, ys[a] * s + ty); ctx.lineTo(xs[b] * s + tx, ys[b] * s + ty); }
        ctx.stroke();
      }
      var dimmedLo = (fset || (mode === 'global' && domFilter >= 0)) ? dim * 0.5 : 1;
      stroke(xo, base * dimmedLo * (fset ? 0.5 : 0.3), st[2]);
      stroke(lo, base * dimmedLo, st[2] * (mode === 'ego' ? 1.4 : 1));
      stroke(hi, Math.min(1, base + 0.4), st[2] * 2);
    });
    // Lernpfad
    if (pathArr) {
      ctx.globalAlpha = 0.95; ctx.strokeStyle = COL.warn; ctx.lineWidth = 3; ctx.beginPath();
      pathArr.forEach(function (g, q) { var l = li(g); if (l < 0) return; if (q === 0) ctx.moveTo(xs[l] * s + tx, ys[l] * s + ty); else ctx.lineTo(xs[l] * s + tx, ys[l] * s + ty); });
      ctx.stroke();
    }
    // Pulse
    if (pulses.length) {
      ctx.fillStyle = COL.acc; ctx.shadowColor = COL.acc; ctx.shadowBlur = 12;
      pulses.forEach(function (p) {
        var a = p.a, b = p.b, u = Math.min(1, p.t), px_ = (xs[a] + (xs[b] - xs[a]) * u) * s + tx, py_ = (ys[a] + (ys[b] - ys[a]) * u) * s + ty;
        ctx.globalAlpha = p.hop === 1 ? 1 : 0.7; ctx.beginPath(); ctx.arc(px_, py_, p.hop === 1 ? 3.4 : 2.4, 0, 6.2832); ctx.fill();
      });
      ctx.shadowBlur = 0;
    }
    // Knoten
    var labels = [], bigs = [];
    for (i = 0; i < m; i++) {
      var g = gi(i), x = xs[i] * s + tx, y = ys[i] * s + ty;
      if (x < -20 || y < -20 || x > W + 20 || y > Hh + 20) continue;
      var r = nodeR(i), a = 1;
      if (mode === 'global' && domFilter >= 0 && !inFilter(g)) a = 0.1;
      else if (fset && !fset[i]) a = dim;
      var actv = act && act[i] > 0 ? act[i] : 0;
      if (pathSet && pathSet[g]) a = 1;
      if (r > 3 || actv) { ctx.globalAlpha = a * (0.16 + actv * 0.35); ctx.fillStyle = nodeColor(g); ctx.beginPath(); ctx.arc(x, y, r * ((mode === 'ego' && i === 0 ? 1.35 : 1.9) + actv * 1.2), 0, 6.2832); ctx.fill(); }
      ctx.globalAlpha = a; ctx.fillStyle = nodeColor(g);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      if (r > 3.5) { ctx.globalAlpha = a * 0.9; ctx.fillStyle = COL.light ? '#ffffff' : 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .25, r * .32, 0, 6.2832); ctx.fill(); }
      if (i === sel || i === hov) { ctx.globalAlpha = 1; ctx.lineWidth = 2.5; ctx.strokeStyle = i === sel ? COL.warn : COL.acc; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 6.2832); ctx.stroke(); }
      if (mode === 'ego' || (fset && fset[i]) || (pathSet && pathSet[g]) || i === sel || i === hov) labels.push([i, x, y, r, (i === sel || i === hov) ? 2 : 1]);
      else if (s > 0.9 && ndeg[g] >= Math.max(6, 28 / s)) labels.push([i, x, y, r, 0]);
    }
    // Domaenen-Inseln beschriften (nur globale Ansicht, herausgezoomt)
    if (mode === 'global' && s < 1.6) {
      var sx = new Float32Array(doms.length), sy = new Float32Array(doms.length), sc = new Uint16Array(doms.length), dl = [];
      for (i = 0; i < n; i++) { var dd_ = ndom[i]; sx[dd_] += X[i]; sy[dd_] += Y[i]; sc[dd_]++; }
      for (i = 0; i < doms.length; i++) if (sc[i] >= 3 && (domFilter < 0 || i === domFilter)) dl.push([i, sx[i] / sc[i] * s + tx, sy[i] / sc[i] * s + ty, doms[i].c]);
      dl.sort(function (a, b) { return b[3] - a[3]; });
      ctx.font = '600 ' + Math.round(11 + Math.min(4, s * 2)) + 'px system-ui,Segoe UI,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var docc = [];
      for (i = 0; i < dl.length && i < 36; i++) {
        var D_ = dl[i], nm = doms[D_[0]].n.toUpperCase(); if (nm.length > 30) nm = nm.slice(0, 29) + '\u2026';
        var dw = ctx.measureText(nm).width; if (D_[1] < -dw || D_[2] < 0 || D_[1] > W + dw || D_[2] > Hh) continue;
        var dh = false; for (k = 0; k < docc.length; k++) { var q = docc[k]; if (D_[1] - dw / 2 < q[2] && D_[1] + dw / 2 > q[0] && D_[2] - 10 < q[3] && D_[2] + 10 > q[1]) { dh = true; break; } }
        if (dh) continue; docc.push([D_[1] - dw / 2, D_[2] - 8, D_[1] + dw / 2, D_[2] + 8]);
        ctx.lineWidth = 4; ctx.strokeStyle = COL.bg; ctx.globalAlpha = .8; ctx.strokeText(nm, D_[1], D_[2]);
        ctx.globalAlpha = .7; ctx.fillStyle = COL.text; ctx.fillText(nm, D_[1], D_[2]);
      }
      ctx.textAlign = 'start';
    }
    // Beschriftung (einfache Kollisionsvermeidung)
    ctx.globalAlpha = 1; ctx.font = (mode === 'ego' ? '12px ' : '11px ') + 'system-ui,Segoe UI,sans-serif'; ctx.textBaseline = 'middle';
    labels.sort(function (a, b) { return b[4] - a[4] || ndeg[gi(b[0])] - ndeg[gi(a[0])]; });
    var occ = [], mx = mode === 'ego' ? 34 : 26;
    for (i = 0; i < labels.length && i < 220; i++) {
      var L = labels[i], t = ntitle[gi(L[0])]; if (t.length > mx) t = t.slice(0, mx - 1) + '\u2026';
      var wd = ctx.measureText(t).width, lx = L[1] + L[3] + 5, ly = L[2], hit = false;
      if (lx + wd > W - 2) lx = L[1] - L[3] - 5 - wd;
      for (k = 0; k < occ.length; k++) { var o = occ[k]; if (lx < o[2] && lx + wd > o[0] && ly - 7 < o[3] && ly + 7 > o[1]) { hit = true; break; } }
      if (hit && !(L[0] === sel || L[0] === hov)) continue;
      occ.push([lx, ly - 7, lx + wd, ly + 7]);
      ctx.lineWidth = 3; ctx.strokeStyle = COL.bg; ctx.globalAlpha = .85; ctx.strokeText(t, lx, ly);
      ctx.globalAlpha = 1; ctx.fillStyle = COL.text; ctx.fillText(t, lx, ly);
    }
    ctx.globalAlpha = 1;
  }
  function edgesOf(l) {   // [a,b,mask,w] lokal
    var out = [], g = gi(l);
    adj[g].forEach(function (e) {
      if (mode === 'global') { if (e[1] & CONTENT) out.push([g, e[0], e[1], e[2]]); }
      else { var lj = ego.pos[e[0]]; if (lj !== undefined && ((e[1] & (CONTENT | ET.n)) || ((e[1] & ET.d) && (g === ego.c || e[0] === ego.c)))) out.push([l, lj, e[1], e[2]]); }
    });
    return out;
  }

  // ---------- Animation ----------
  function activate(l) {
    if (l < 0) return;
    act = new Float32Array(curN()); pulses = [];
    var ed = edgesOf(l).sort(function (a, b) { return b[3] - a[3]; }).slice(0, 14);
    if (reduce) { act[l] = 1; ed.forEach(function (e) { act[e[0] === l ? e[1] : e[0]] = 0.8; }); return; }
    act[l] = 1;
    ed.forEach(function (e, k) { pulses.push({ a: l, b: e[0] === l ? e[1] : e[0], t: -k * 0.04, hop: 1 }); });
  }
  var lastT = 0;
  function tick(ts) {
    raf = 0; if (!ctx || !G) return; var dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016); lastT = ts; var more = false;
    // Layout (global, zeitscheibenweise)
    if (mode === 'global' && layoutLeft > 0) {
      var t0 = performance.now(), cnt = 0;
      while (layoutLeft > 0 && performance.now() - t0 < 9) { GS.alpha = Math.max(0.03, layoutLeft / 260); stepSim(GS, GS.alpha); layoutLeft--; cnt++; }
      needDraw = true; more = layoutLeft > 0; if (layoutLeft === 0) { if (!viewSet) { fitTo(); viewSet = true; } say(T.layoutDone); }
      if (!viewSet && layoutLeft % 40 === 0) fitTo();
    }
    if (mode === 'ego' && !reduce) { /* ruhiges Nachschwingen */ }
    if (pulses.length) {
      var np = [];
      pulses.forEach(function (p) {
        p.t += dt * 2.2;
        if (p.t >= 1) {
          if (act) act[p.b] = Math.max(act[p.b], p.hop === 1 ? 1 : 0.6);
          if (p.hop === 1 && p.spawn !== false && mode === 'ego') {
            edgesOf(p.b).filter(function (e) { var o = e[0] === p.b ? e[1] : e[0]; return o !== p.a; }).sort(function (a, b) { return b[3] - a[3]; }).slice(0, 2)
              .forEach(function (e) { np.push({ a: p.b, b: e[0] === p.b ? e[1] : e[0], t: 0, hop: 2 }); });
          }
        } else np.push(p);
      });
      pulses = np; needDraw = true; more = more || pulses.length > 0;
    }
    if (act) {
      var any = false; for (var i = 0; i < act.length; i++) if (act[i] > 0) { if (i === sel || i === hov) { act[i] = Math.max(act[i], 0.5); } else { act[i] = Math.max(0, act[i] - dt * 0.9); any = any || act[i] > 0; } }
      if (any && !reduce) { needDraw = true; more = true; }
    }
    if (needDraw) draw();
    if (more) kick();
  }
  var viewSet = false, userMoved = false;

  // ---------- Eingabe ----------
  var ptrs = {}, drag = null, pinch = null;
  function pick(sx, sy) {
    var xs = px(), ys = py(), m = curN(), best = -1, bd = 1e9;
    for (var i = 0; i < m; i++) {
      var g = gi(i); if (mode === 'global' && domFilter >= 0 && !inFilter(g)) continue;
      var dx = xs[i] * view.s + view.tx - sx, dy = ys[i] * view.s + view.ty - sy, d = dx * dx + dy * dy, lim = Math.max(10, nodeR(i) + 5);
      if (d < lim * lim && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function setHover(l, sx, sy) {
    var tip = $('nz-tip');
    if (l !== hov) { hov = l; if (l >= 0) activate(l); else if (sel >= 0) activate(sel); else { act = null; pulses = []; } dirty(); }
    cv.classList.toggle('hov', l >= 0);
    if (l >= 0) { tip.textContent = ntitle[gi(l)] + ' \u00b7 ' + doms[ndom[gi(l)]].n; tip.hidden = false; var w = tip.offsetWidth; tip.style.left = Math.max(4, Math.min(W - w - 4, sx + 14)) + 'px'; tip.style.top = Math.max(4, sy - 34) + 'px'; }
    else tip.hidden = true;
  }
  function bindCanvas() {
    cv.addEventListener('pointerdown', function (e) {
      viewSet = true; userMoved = true;
      cv.setPointerCapture(e.pointerId); var r = cv.getBoundingClientRect();
      ptrs[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
      var ids = Object.keys(ptrs);
      if (ids.length === 1) drag = { x: ptrs[e.pointerId].x, y: ptrs[e.pointerId].y, tx: view.tx, ty: view.ty, moved: false };
      else if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s, tx: view.tx, ty: view.ty, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; drag = null; }
    });
    cv.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (ptrs[e.pointerId]) { ptrs[e.pointerId].x = x; ptrs[e.pointerId].y = y; }
      var ids = Object.keys(ptrs);
      if (pinch && ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, f = d / pinch.d, ns = Math.max(0.05, Math.min(14, pinch.s * f)), ff = ns / pinch.s;
        view.s = ns; view.tx = pinch.cx - (pinch.cx - pinch.tx) * ff + ((a.x + b.x) / 2 - pinch.cx); view.ty = pinch.cy - (pinch.cy - pinch.ty) * ff + ((a.y + b.y) / 2 - pinch.cy); dirty(); return;
      }
      if (drag) {
        var dx = x - drag.x, dy = y - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 5) { drag.moved = true; cv.classList.add('drag'); setHover(-1); }
        if (drag.moved) { view.tx = drag.tx + dx; view.ty = drag.ty + dy; dirty(); }
        return;
      }
      if (e.pointerType !== 'touch') setHover(pick(x, y), x, y);
    });
    function up(e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var was = drag; delete ptrs[e.pointerId]; if (Object.keys(ptrs).length < 2) pinch = null;
      cv.classList.remove('drag');
      if (was && !was.moved && e.type === 'pointerup') { var l = pick(x, y); if (l >= 0) selectLocal(l, true); else if (sel >= 0) { /* Klick ins Leere: Auswahl behalten */ } }
      if (!Object.keys(ptrs).length) drag = null; else if (was) drag = null;
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { if (!drag) setHover(-1); });
    cv.addEventListener('wheel', function (e) { viewSet = true; userMoved = true; e.preventDefault(); var r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      var k = e.key, st = 48, handled = true; userMoved = true;
      if (k === 'ArrowLeft') { view.tx += st; } else if (k === 'ArrowRight') { view.tx -= st; } else if (k === 'ArrowUp') { view.ty += st; } else if (k === 'ArrowDown') { view.ty -= st; }
      else if (k === '+' || k === '=') zoomAt(1.25, W / 2, Hh / 2); else if (k === '-' || k === '_') zoomAt(0.8, W / 2, Hh / 2);
      else if (k === '0') fitTo();
      else if (k === 'n' || k === 'N' || k === 'p' || k === 'P') stepNeighbor(k === 'n' || k === 'N' ? 1 : -1);
      else if (k === 'Enter') { if (sel < 0) { var c = nearestCenter(); if (c >= 0) selectLocal(c, true); } var a = document.querySelector('#pan-d .nz-read'); if (a) a.focus(); }
      else if (k === 'Escape') { sel = -1; act = null; pulses = []; renderDetail(); }
      else handled = false;
      if (handled) { e.preventDefault(); dirty(); }
    });
  }
  function nearestCenter() { var best = -1, bd = 1e12; for (var i = 0; i < curN(); i++) { var dx = px()[i] * view.s + view.tx - W / 2, dy = py()[i] * view.s + view.ty - Hh / 2, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; }
  function neighborsSorted(g) {
    return adj[g].filter(function (e) { return e[1] & CONTENT; }).sort(function (a, b) { return b[2] - a[2]; });
  }
  function stepNeighbor(dir) {
    if (sel < 0) { var c = nearestCenter(); if (c >= 0) selectLocal(c, false); return; }
    var nb = neighborsSorted(gi(sel)).filter(function (e) { return li(e[0]) >= 0; }); if (!nb.length) return;
    nk = ((nk + dir) % nb.length + nb.length) % nb.length; selectLocal(li(nb[nk][0]), false, true);
  }
  var nk = -1;

  // ---------- Auswahl / Details ----------
  function selectLocal(l, center, keepNk) {
    if (level === 'islands' && mode === 'global') { loadDomain(ndom[gi(l)]); return; }   // Insel anklicken -> Teilansicht laden
    sel = l; if (!keepNk) nk = -1;
    activate(l); if (center && view.s < 1 && mode === 'global') centerOn(l);
    if (!center && !inView(l)) centerOn(l);
    setTab('d'); renderDetail(); dirty(); say(ntitle[gi(l)] + ', ' + doms[ndom[gi(l)]].n + ', ' + ndeg[gi(l)] + T.connSfx);
    if (listMode) renderList();
  }
  function inView(l) { var x = px()[l] * view.s + view.tx, y = py()[l] * view.s + view.ty; return x > 20 && y > 20 && x < W - 20 && y < Hh - 20; }
  function selectGlobal(g, center) {
    if (mode === 'ego' && li(g) < 0) { openEgo(nid[g]); return; }
    var l = li(g); if (l < 0) return;
    if (mode === 'global' && domFilter >= 0 && !inFilter(g)) { $('nz-dom').value = ''; setDomain(-1); }
    selectLocal(l, center); if (center) centerOn(l);
  }
  function dotEl(g) { var d = h('span', { class: 'dot', 'aria-hidden': 'true' }); d.style.setProperty('--dh', hue(g)); return d; }
  function typeBadges(mask) { var b = h('span', { class: 'nz-b' }); ['m', 's', 'y', 'n', 'd'].forEach(function (t) { if (mask & ET[t]) b.appendChild(h('b', { class: 't-' + t, text: T['b' + t], title: TNAME[t] })); }); return b; }
  function rowBtn(g, mask, extra) {
    var b = h('button', { type: 'button', 'data-id': nid[g] }, [dotEl(g), h('span', { class: 'nz-t', text: ntitle[g] }), mask ? typeBadges(mask) : null]);
    b.addEventListener('click', function () { selectGlobal(g, true); });
    return h('li', null, b);
  }
  function renderDetail() {
    var p = $('pan-d'); clear(p);
    if (sel < 0) {
      p.appendChild(h('h2', { text: mode === 'ego' ? T.egoNet : T.fullNet }));
      p.appendChild(h('p', { text: mode === 'ego' ? T.pickNode : T.clickNode }));
      var st = h('div', { class: 'nz-stats' }, [h('span', { class: 'nz-pill', text: (level === 'islands' ? G.articles : n) + T.articlesSfx }), h('span', { class: 'nz-pill', text: nEdges + T.connSfx }), h('span', { class: 'nz-pill', text: doms.length + T.domainsSfx })]);
      p.appendChild(st);
      var top = []; for (var i = 0; i < n; i++) top.push(i); top.sort(function (a, b) { return ndeg[b] - ndeg[a]; });
      p.appendChild(h('h3', { text: T.mostConnected }));
      p.appendChild(h('ul', null, top.slice(0, 8).map(function (g) { return rowBtn(g, 0); })));
      return;
    }
    var g = gi(sel), id = nid[g];
    p.appendChild(h('h2', { text: ntitle[g] }));
    var chip = h('span', { class: 'nz-pill' }, [dotEl(g), doms[ndom[g]].n]);
    p.appendChild(h('div', { class: 'nz-stats' }, [chip, h('span', { class: 'nz-pill', text: ndeg[g] + T.connSfx }), h('span', { class: 'nz-pill', text: '~' + Math.max(1, Math.round(G.nodes[g][4] / 200)) + T.minRead })]));
    var acts = h('div', { class: 'nz-acts' }, [
      h('a', { class: 'nz-btn nz-hot nz-read', href: HREF_A(id), text: T.readArticle }),
      h('a', { class: 'nz-btn nz-slides', href: HREF_S(id), text: T.slides })
    ]);
    if (!(mode === 'ego' && ego.c === g)) { var eb = h('button', { type: 'button', class: 'nz-btn nz-egob', text: T.showEgo }); eb.addEventListener('click', function () { openEgo(id); }); acts.appendChild(eb); }
    p.appendChild(acts);
    // Kantentypen
    var cnt = { m: 0, s: 0, y: 0, n: 0, d: 0 }; adj[g].forEach(function (e) { ['m', 's', 'y', 'n', 'd'].forEach(function (t) { if (e[1] & ET[t]) cnt[t]++; }); });
    p.appendChild(h('h3', { text: T.edgeTypes }));
    var tl = h('ul', { class: 'nz-types' });
    ['m', 's', 'y', 'n', 'd'].forEach(function (t) { if (cnt[t]) tl.appendChild(h('li', null, h('span', { class: 'nz-pill' }, [h('span', { class: 'nz-b' }, h('b', { class: 't-' + t, text: cnt[t] })), TNAME[t]]))); });
    p.appendChild(tl);
    p.appendChild(h('h3', { text: T.neighbors }));
    var nb = neighborsSorted(g).slice(0, 14);
    if (!nb.length) p.appendChild(h('p', { text: T.isolatedNote }));
    else p.appendChild(h('ul', { class: 'nz-nb' }, nb.map(function (e) { return rowBtn(e[0], e[1]); })));
    var back = G.back[id] || [];
    p.appendChild(h('h3', { text: T.mentionedIn + (back.length ? ' (' + back.length + ')' : '') }));
    if (!back.length) p.appendChild(h('p', { text: T.noMention }));
    else p.appendChild(h('ul', { class: 'nz-back' }, back.slice(0, 12).map(function (b) { return idIdx[b] === undefined ? null : rowBtn(idIdx[b], 0); })));
  }

  // ---------- Listenansicht (Alternative zur Canvas) ----------
  function renderList() {
    var L = $('nz-list'); clear(L);
    function sect(title, arr, mapMask) {
      L.appendChild(h('h2', { text: title }));
      L.appendChild(h('ul', null, arr.map(function (g) {
        var b = h('button', { type: 'button', 'data-id': nid[g], 'aria-current': (sel >= 0 && gi(sel) === g) ? 'true' : null }, [dotEl(g), h('span', { class: 'nz-t', text: ntitle[g] }), h('span', { class: 'nz-b' }, h('b', { text: String(ndeg[g]) }))]);
        b.addEventListener('click', function () { selectGlobal(g, true); });
        return h('li', null, b);
      })));
    }
    if (mode === 'ego') {
      var c = ego.c; sect(T.center, [c]);
      var one = ego.idx.filter(function (g) { return ego.hop[g] === 1; }), two = ego.idx.filter(function (g) { return ego.hop[g] === 2; });
      sect(T.hop1 + one.length + ')', one); if (two.length) sect(T.hop2 + two.length + ')', two);
    } else {
      var a = []; for (var i = 0; i < n; i++) if (inFilter(i)) a.push(i);
      a.sort(function (x, y) { return ndeg[y] - ndeg[x]; });
      sect(T.byDegree + Math.min(a.length, 150) + T.of + a.length + ')', a.slice(0, 150));
    }
  }
  function setList(on) {
    listMode = on; $('nz-list').hidden = !on; $('nz-listbtn').setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) renderList(); else dirty();
  }

  // ---------- Modi ----------
  function urlState(push) {
    var q = [];
    if (mode === 'ego') { q.push('id=' + encodeURIComponent(nid[ego.c])); if (hops !== 2) q.push('hops=' + hops); }
    var tab = curTab(); if (tab !== 'd') q.push('tab=' + tab);
    var u = location.pathname.split('/').pop() + (q.length ? '?' + q.join('&') : '');
    try { (push ? history.pushState : history.replaceState).call(history, null, '', u); } catch (e) { }
  }
  function openEgo(id, noPush) {
    var c = idIdx[id]; if (c === undefined) return;
    pathArr = null; pathSet = null;
    mode = 'ego'; buildEgo(c, hops); sel = 0; hov = -1; nk = -1;
    $('nz-hops').hidden = false; $('nz-global').hidden = false; $('nz-dom').disabled = true;
    document.title = ntitle[c] + ' · ' + T.pageName + ' · Alexandria';
    fitTo(); activate(0); renderDetail(); if (listMode) renderList(); dirty();
    say(T.egoOf + ntitle[c] + ': ' + (ego.idx.length - 1) + T.articlesIn + hops + (hops === 1 ? T.hop : T.hops));
    if (!noPush) urlState(true);
  }
  function openGlobal(noPush) {
    if (level === 'domain') { loadIslands(noPush); return; }
    mode = 'global'; ego = null; sel = -1; hov = -1; act = null; pulses = [];
    $('nz-hops').hidden = true; $('nz-dom').disabled = false; document.title = T.pageName + ' · Alexandria';
    fitTo(); renderDetail(); if (listMode) renderList(); dirty(); say(T.fullNet);
    if (!noPush) urlState(true);
  }
  function setDomain(di) {
    if (level !== 'full') {
      if (di >= 0) { if (level !== 'domain' || di !== curDom) loadDomain(di); }
      else if (level === 'domain') loadIslands();
      return;
    }
    domFilter = di; hov = -1; sel = -1; act = null; pulses = [];
    if (mode === 'global') { if (di >= 0) { var l = []; for (var i = 0; i < n; i++) if (ndom[i] === di) l.push(i); fitTo(l); say(doms[di].n + ': ' + l.length + T.articlesSfx); } else fitTo(); }
    renderDetail(); if (listMode) renderList(); dirty();
  }
  function surprise() {
    if (level === 'islands') { loadDomain(ndom[Math.floor(rnd() * n)]); return; }
    var base = sel >= 0 ? gi(sel) : (mode === 'ego' ? ego.c : -1);
    if (base < 0) { var tries = 0; do { base = Math.floor(rnd() * n); tries++; } while (ndeg[base] < 2 && tries < 50); }
    var bd = ndom[base], near = {}; near[bd] = 1; doms[bd].nb.forEach(function (x) { near[x] = 1; }); doms.forEach(function (d, i) { if (d.nb.indexOf(bd) >= 0) near[i] = 1; });
    var cand = neighborsSorted(base).filter(function (e) { return !near[ndom[e[0]]]; });
    if (!cand.length) cand = neighborsSorted(base).filter(function (e) { return ndom[e[0]] !== bd; });
    if (!cand.length) {   // zweiter Hop
      neighborsSorted(base).slice(0, 8).forEach(function (e) { neighborsSorted(e[0]).forEach(function (f) { if (!near[ndom[f[0]]] && f[0] !== base) cand.push(f); }); });
    }
    var pick_;
    if (cand.length) pick_ = cand[Math.floor(rnd() * Math.min(cand.length, 6))][0];
    else { do { pick_ = Math.floor(rnd() * n); } while (pick_ === base || ndom[pick_] === bd); }
    say(T.surprise + ntitle[pick_] + ' (' + doms[ndom[pick_]].n + T.farFrom + doms[bd].n + '.');
    openEgo(nid[pick_]);
  }

  // ---------- Suche ----------
  function bindSearch() {
    var q = $('nz-q'), box = $('nz-sr');
    function close() { box.hidden = true; q.setAttribute('aria-expanded', 'false'); }
    function run() {
      var v = q.value.trim().toLowerCase(); clear(box); if (v.length < 2) { close(); return; }
      var hits = [];
      for (var i = 0; i < n; i++) { var t = ntitle[i].toLowerCase(), p = t.indexOf(v); if (p >= 0) hits.push([p === 0 ? 0 : (t.indexOf(' ' + v) >= 0 ? 1 : 2), -ndeg[i], i]); }
      hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      hits.slice(0, 8).forEach(function (hh) {
        var g = hh[2], b = h('button', { type: 'button', role: 'option', 'data-id': nid[g] }, [dotEl(g), h('span', { class: 'nz-t', text: ntitle[g] })]);
        b.addEventListener('click', function () { close(); q.value = ''; selectGlobal(g, true); });
        box.appendChild(h('li', { role: 'none' }, b));
      });
      if (!hits.length) box.appendChild(h('li', { role: 'none' }, h('button', { type: 'button', disabled: true, text: T.noMatch })));
      box.hidden = false; q.setAttribute('aria-expanded', 'true');
    }
    q.addEventListener('input', run);
    q.addEventListener('keydown', function (e) {
      var bs = box.querySelectorAll('button:not([disabled])');
      if (e.key === 'ArrowDown' && bs.length) { e.preventDefault(); bs[0].focus(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (bs.length) bs[0].click(); }
      else if (e.key === 'Escape') { close(); }
    });
    box.addEventListener('keydown', function (e) {
      var bs = [].slice.call(box.querySelectorAll('button:not([disabled])')), i = bs.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (bs[i + 1] || bs[0]).focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) q.focus(); else bs[i - 1].focus(); } else if (e.key === 'Escape') { close(); q.focus(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.nz-search')) close(); });
  }

  // ---------- Tabs ----------
  function curTab() { var t = document.querySelector('.nz-tabs [aria-selected=true]'); return t ? t.getAttribute('data-tab') : 'd'; }
  function setTab(t, push) {
    document.querySelectorAll('.nz-tabs button').forEach(function (b) { var on = b.getAttribute('data-tab') === t; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $('pan-' + b.getAttribute('data-tab')).hidden = !on; });
    if (push) urlState(false);
  }
  function bindTabs() {
    var bs = [].slice.call(document.querySelectorAll('.nz-tabs button'));
    bs.forEach(function (b, i) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab'), true); });
      b.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : -1;
        if (j < 0) return; e.preventDefault(); j = (j + bs.length) % bs.length; bs[j].focus(); setTab(bs[j].getAttribute('data-tab'), true);
      });
    });
  }

  // ---------- Lernpfade ----------
  var pathQ = '', pathKind = '', PKEY = 'alex-netz-paths-v1';
  function pgLoad() { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } }
  function pgSave(o) { try { localStorage.setItem(PKEY, JSON.stringify(o)); } catch (e) { } }
  function pgDone(pt) { var o = pgLoad()[pt.id] || {}; var c = 0; pt.steps.forEach(function (id) { if (o[id]) c++; }); return c; }
  function pgMark(pt, id) { var o = pgLoad(); o[pt.id] = o[pt.id] || {}; o[pt.id][id] = 1; pgSave(o); }
  function pathUrl(pt, i) { return location.origin + location.pathname + '?path=' + encodeURIComponent(pt.id) + (i > 0 ? '&step=' + (i + 1) : ''); }
  function copyText(t, ok) { try { navigator.clipboard.writeText(t).then(function () { say(ok); }, function () { say(t); }); } catch (e) { say(t); } }
  function fillPathList() {
    var ul = $('nz-plistwrap'); if (!ul) return; clear(ul);
    var q = pathQ.trim().toLowerCase(), shown = 0, doneAll = pgLoad();
    G.paths.forEach(function (pt, k) {
      if (pathKind && (pt.k || 'b') !== pathKind) return;
      if (q && pt.t.toLowerCase().indexOf(q) < 0) return;
      shown++;
      var dn_ = pgDone(pt), tot = pt.steps.length;
      var meta = [h('b', { text: tot + T.steps })];
      if (pt.m) meta.push(document.createTextNode(' · ' + pt.m + ' min'));
      if (dn_) meta.push(document.createTextNode(' · ' + dn_ + '/' + tot + ' done'));
      var b = h('button', { type: 'button', 'data-path': pt.id, 'aria-current': k === pathNo ? 'true' : null }, [h('span', { class: 'nz-t', text: pt.t }), h('span', { class: 'nz-b' }, meta)]);
      b.addEventListener('click', function () { openPath(k); });
      ul.appendChild(h('li', null, b));
    });
    if (!shown) ul.appendChild(h('li', { class: 'nz-t', text: T.noMatch }));
  }
  function renderPaths() {
    var p = $('pan-p'); clear(p);
    p.appendChild(h('h2', { text: T.paths }));
    p.appendChild(h('p', { text: T.pathsLead }));
    if (!G.paths.length) { p.appendChild(h('p', { text: T.noPaths })); return; }
    var bar = h('div', { class: 'nz-acts' });
    var qi = h('input', { type: 'search', class: 'nz-pq', placeholder: 'Filter paths…', 'aria-label': 'Filter learning paths', value: pathQ });
    qi.addEventListener('input', function () { pathQ = qi.value; fillPathList(); });
    var sel_ = h('select', { class: 'nz-pk', 'aria-label': 'Path type' }, [h('option', { value: '', text: 'All paths' }), h('option', { value: 'd', text: 'Topic paths (per domain)' }), h('option', { value: 'b', text: 'Bridges between domains' })]);
    sel_.value = pathKind; sel_.addEventListener('change', function () { pathKind = sel_.value; fillPathList(); });
    bar.appendChild(qi); bar.appendChild(sel_); p.appendChild(bar);
    p.appendChild(h('ul', { class: 'nz-plist', id: 'nz-plistwrap' }));
    fillPathList();
    if (pathNo >= 0) {
      var pt = G.paths[pathNo], done = pgLoad()[pt.id] || {}, dc = pgDone(pt);
      p.appendChild(h('h3', { text: pt.t }));
      p.appendChild(h('p', { class: 'nz-t', text: pt.steps.length + T.steps + (pt.m ? ' · about ' + pt.m + ' min reading' : '') + ' · ' + dc + ' of ' + pt.steps.length + ' visited' }));
      p.appendChild(h('progress', { max: String(pt.steps.length), value: String(dc), 'aria-label': 'Path progress' }));
      var nav = h('div', { class: 'nz-acts' });
      var bp = h('button', { type: 'button', class: 'nz-btn nz-pprev', text: T.back }), bn = h('button', { type: 'button', class: 'nz-btn nz-hot nz-pnext', text: T.next });
      bp.addEventListener('click', function () { goStep(pathStep - 1); }); bn.addEventListener('click', function () { goStep(pathStep + 1); });
      nav.appendChild(bp); nav.appendChild(h('span', { class: 'nz-pill nz-pcount', text: T.stepWord + (pathStep + 1) + T.of2 + pt.steps.length })); nav.appendChild(bn); p.appendChild(nav);
      var ac = h('div', { class: 'nz-acts' });
      var bs = h('button', { type: 'button', class: 'nz-btn', text: 'Copy link' }), bl = h('button', { type: 'button', class: 'nz-btn', text: 'Copy as list' }), br = h('button', { type: 'button', class: 'nz-btn', text: 'Reset progress' });
      bs.addEventListener('click', function () { copyText(pathUrl(pt, pathStep), 'Link copied'); });
      bl.addEventListener('click', function () {
        var base = location.origin + location.pathname.replace(/[^\/]*$/, '');
        copyText(pt.t + '\n' + pt.steps.map(function (id, i) { var g = idIdx[id]; return (i + 1) + '. ' + (g === undefined ? id : ntitle[g]) + ' - ' + base + HREF_A(id); }).join('\n') + '\nAlexandria Knowledge network (as of ' + (G.built || '') + '), text CC BY-SA 4.0', 'List copied');
      });
      br.addEventListener('click', function () { var o = pgLoad(); delete o[pt.id]; pgSave(o); renderPaths(); });
      ac.appendChild(bs); ac.appendChild(bl); ac.appendChild(br); p.appendChild(ac);
      var ol = h('ol', { class: 'nz-psteps' });
      pt.steps.forEach(function (id, i) {
        var g = idIdx[id]; if (g === undefined) return;
        var b = h('button', { type: 'button', 'data-id': id, 'aria-current': i === pathStep ? 'true' : null }, [dotEl(g), h('span', { class: 'nz-t', text: (done[id] ? '\u2713 ' : '') + ntitle[g] })]);
        b.addEventListener('click', function () { goStep(i); });
        ol.appendChild(h('li', { class: 'nz-step' + (i === pathStep ? ' on' : '') }, [h('span', { class: 'n', text: String(i + 1) }), b,
          h('span', { class: 'lnk' }, [h('a', { href: HREF_A(id), text: T.article }), h('a', { href: HREF_S(id), text: T.slides }), h('span', { class: 'nz-t', text: doms[ndom[g]].n })])]));
      });
      p.appendChild(ol);
    }
  }
  function openPath(k, step) {
    pathNo = k; var pt = G.paths[k];
    if (mode === 'ego') { mode = 'global'; ego = null; $('nz-hops').hidden = true; $('nz-dom').disabled = false; }
    $('nz-dom').value = ''; domFilter = -1;
    pathArr = pt.steps.map(function (id) { return idIdx[id]; }).filter(function (x) { return x !== undefined; });
    pathSet = {}; pathArr.forEach(function (g) { pathSet[g] = 1; });
    fitTo(pathArr); view.s = Math.min(view.s, 3);
    var first = step !== undefined ? step : Math.max(0, pt.steps.findIndex(function (id) { return !((pgLoad()[pt.id] || {})[id]); }));
    goStep(first < 0 ? 0 : first); say(T.pathSay + pt.t);
  }
  function goStep(i) {
    if (pathNo < 0) return; var pt = G.paths[pathNo], m = pt.steps.length; i = Math.max(0, Math.min(m - 1, i)); pathStep = i;
    var g = idIdx[pt.steps[i]]; sel = g; activate(g); pgMark(pt, pt.steps[i]);
    renderDetail(); renderPaths(); if (!inView(g)) centerOn(g); dirty(); say(T.stepWord + (i + 1) + T.of2 + m + ': ' + ntitle[g]);
    if (listMode) renderList();
  }

  // ---------- Qualitaet ----------
  function renderQuality() {
    var p = $('pan-q'); clear(p);
    p.appendChild(h('h2', { text: T.netQuality }));
    var iso = G.isolated;
    p.appendChild(h('p', { text: iso.length + T.isoLead }));
    p.appendChild(h('h3', { text: T.weakDomains }));
    var tb = h('table', { class: 'nz-tab' }), th = h('thead', null, h('tr', null, [h('th', { text: T.thDomain }), h('th', { text: T.thArt }), h('th', { text: T.thDeg }), h('th', { text: T.thIso })]));
    var body = h('tbody');
    G.domstat.slice(0, 15).forEach(function (r) {
      var b = h('button', { type: 'button', text: doms[r[0]].n }); b.addEventListener('click', function () { $('nz-dom').value = String(r[0]); if (mode === 'ego') openGlobal(); setDomain(r[0]); setTab('d'); });
      body.appendChild(h('tr', null, [h('td', null, b), h('td', { text: String(r[1]) }), h('td', { text: r[2].toFixed(1) }), h('td', { text: String(r[3]) })]));
    });
    tb.appendChild(th); tb.appendChild(body); p.appendChild(tb);
    p.appendChild(h('h3', { text: T.isoArticles + ' (' + Math.min(iso.length, 80) + T.of + iso.length + ')' }));
    p.appendChild(h('ul', { class: 'nz-iso' }, iso.slice(0, 80).map(function (id) { var g = idIdx[id]; return g === undefined ? null : rowBtn(g, 0); })));
  }

  // ---------- Start ----------
  function applyUrl() {
    var q = new URLSearchParams(location.search), id = q.get('id'), tab = q.get('tab');
    var kq = q.get('k'); etOn = { m: 1, s: 1, y: 1, n: 1, d: 1 }; if (kq) { etOn = { m: 0, s: 0, y: 0, n: 0, d: 0 }; kq.split(',').forEach(function (c) { if (c in etOn) etOn[c] = 1; }); }
    document.querySelectorAll('[data-et]').forEach(function (b) { b.checked = !!etOn[b.getAttribute('data-et')]; });
    hops = q.get('hops') === '1' ? 1 : 2; $('nz-hops').textContent = hops + (hops === 1 ? T.hop : T.hops); $('nz-hops').setAttribute('aria-pressed', hops === 2 ? 'true' : 'false');
    if (id && idIdx[id] !== undefined) openEgo(id, true); else openGlobal(true);
    setTab(tab === 'p' || tab === 'q' ? tab : 'd');
    var dq = q.get('dom'); if (dq && mode === 'global') { var di = -1; doms.forEach(function (d, i) { if (d.s === dq) di = i; }); if (di >= 0) { $('nz-dom').value = String(di); setDomain(di); } }
    var pq_ = q.get('path'); if (pq_) { var pk = -1; G.paths.forEach(function (x, ii) { if (x.id === pq_) pk = ii; }); if (pk >= 0) { var st = parseInt(q.get('step'), 10); setTab('p'); openPath(pk, st > 0 ? st - 1 : undefined); } }
  }
  // Vorlauf der Layout-Simulation (begrenzt synchron, Rest läuft in Zeitscheiben via tick)
  function startLayout() {
    initGlobal();
    var t0 = performance.now(); layoutLeft = 260;
    while (layoutLeft > 130 && performance.now() - t0 < 250) { GS.alpha = layoutLeft / 260; stepSim(GS, GS.alpha); layoutLeft--; }
  }
  function setMeta() {
    $('nz-meta').textContent = level === 'islands'
      ? '(' + G.articles + T.articlesSfx + ', ' + n + ' islands, ' + T.asOf + G.built + ')'
      : '(' + n + T.articlesSfx + ', ' + nEdges + T.connSfx + ', ' + T.asOf + G.built + ')';
  }
  // Ebene wechseln: Zustand zurücksetzen, neuen (Teil-)Graphen aufbauen und layouten
  function swapGraph(g, lvl, di) {
    sel = -1; hov = -1; act = null; pulses = []; ego = null; mode = 'global';
    pathArr = null; pathSet = null; pathNo = -1; pathStep = -1; nk = -1;
    level = lvl; curDom = di;
    build(g);
    domFilter = lvl === 'domain' ? di : -1;
    viewSet = false; userMoved = false;
    startLayout();
    resize();
    setMeta(); renderPaths(); renderQuality();
    if (listMode) renderList();
    fitTo(); renderDetail(); dirty();
  }
  function loadIslands(noPush) {
    var t = ++loadTok; say('Loading islands…');
    return loadJson('data/net/islands.json').then(function (g) {
      if (t !== loadTok) return;
      swapGraph(g, 'islands', -1);
      $('nz-dom').value = ''; $('nz-dom').disabled = false; $('nz-global').hidden = true; $('nz-hops').hidden = true;
      say(n + ' domain islands · ' + G.articles + T.articlesSfx + ' · click an island to open its partial view');
      if (!noPush) urlState(true);
    });
  }
  function loadDomain(di, noPush) {
    var t = ++loadTok; say('Loading ' + doms[di].n + '…');
    return loadJson('data/net/d' + di + '.json').then(function (g) {
      if (t !== loadTok) return;
      swapGraph(g, 'domain', di);
      $('nz-dom').value = String(di); $('nz-dom').disabled = false; $('nz-global').hidden = false; $('nz-hops').hidden = true;
      say(doms[di].n + ': ' + n + T.articlesSfx + ' · ' + nEdges + T.connSfx + ' · partial view, other domains via overview');
      if (!noPush) urlState(true);
    });
  }

  function init(g) {
    build(g); readColors();
    setMeta();
    var sel_ = $('nz-dom'); doms.map(function (d, i) { return [d.n, i, d.c]; }).sort(function (a, b) { return a[0].localeCompare(b[0]); }).forEach(function (r) { sel_.appendChild(h('option', { value: String(r[1]), text: r[0] + ' (' + r[2] + ')' })); });
    cv = $('nz-cv'); ctx = cv.getContext('2d'); bindCanvas(); bindSearch(); bindTabs();
    startLayout();
    resize(); if (window.ResizeObserver) new ResizeObserver(resize).observe(cv); else window.addEventListener('resize', resize);
    renderPaths(); renderQuality();
    applyUrl(); if (mode === 'global') { fitTo(); }
    viewSet = false; if (mode === 'ego') viewSet = true;
    dirty(); seed = (Date.now() ^ 0x5bd1e995) | 0;
    $('nz-surprise').addEventListener('click', surprise);
    $('nz-global').addEventListener('click', function () { pathArr = null; pathSet = null; pathNo = -1; renderPaths(); openGlobal(); });
    $('nz-hops').addEventListener('click', function () { hops = hops === 2 ? 1 : 2; this.textContent = hops + (hops === 1 ? T.hop : T.hops); this.setAttribute('aria-pressed', hops === 2 ? 'true' : 'false'); openEgo(nid[ego.c]); });
    $('nz-listbtn').addEventListener('click', function () { setList(!listMode); });
    $('nz-dom').addEventListener('change', function () { setDomain(this.value === '' ? -1 : +this.value); });
    document.querySelectorAll('[data-et]').forEach(function (b) { b.addEventListener('change', function () { etOn[b.getAttribute('data-et')] = b.checked ? 1 : 0; dirty(); }); });
    $('nz-zin').addEventListener('click', function () { zoomAt(1.3, W / 2, Hh / 2); });
    $('nz-zout').addEventListener('click', function () { zoomAt(1 / 1.3, W / 2, Hh / 2); });
    $('nz-zfit').addEventListener('click', function () { fitTo(); });
    window.addEventListener('popstate', function () { applyUrl(); });
    window.__netz = { ready: true, n: n,
      data: function () { return { G: G, n: n, nid: nid, ntitle: ntitle, ndom: ndom, ndeg: ndeg, doms: doms, X: px(), Y: py(), view: view, W: W, Hh: Hh, mode: mode, ego: ego, selId: sel >= 0 ? nid[gi(sel)] : null, domFilter: domFilter, pathArr: pathArr, etOn: etOn, hops: hops, cv: cv, COL: COL, gi: gi, li: li, curN: curN, nodeColor: nodeColor }; },
      share: function () { var q = new URLSearchParams(); if (mode === 'ego' && ego) q.set('id', nid[gi(0)]); if (mode === 'ego') q.set('hops', String(hops)); if (domFilter >= 0) q.set('dom', doms[domFilter].s); var k = Object.keys(etOn).filter(function (c) { return etOn[c]; }); if (k.length && k.length < 5) q.set('k', k.join(',')); var qs = q.toString(); return location.origin + location.pathname + (qs ? '?' + qs : ''); }, mode: function () { return mode; }, sel: function () { return sel >= 0 ? nid[gi(sel)] : null; },
      screen: function (id) { var l = li(idIdx[id]); if (l < 0) return null; var r = cv.getBoundingClientRect(); return { x: r.left + px()[l] * view.s + view.tx, y: r.top + py()[l] * view.s + view.ty }; },
      top: function () { var b = 0; for (var i = 1; i < n; i++) if (ndeg[i] > ndeg[b]) b = i; return nid[b]; } };
  }
  document.addEventListener('DOMContentLoaded', function () {
    loadGraph().then(init).catch(function (e) {
      var m = $('main'); m.appendChild(h('p', { class: 'nz-err', role: 'alert', text: T.loadErr }));
      window.__netz = { ready: false, error: String(e) };
    });
  });
})();
