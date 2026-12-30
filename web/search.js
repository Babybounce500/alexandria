/* Alexandria search engine (runs in browser and in Node). No dependencies.
 * BM25F (title > tags > headings > text), prefix + typo tolerance, synonyms,
 * "phrases", -exclusions, did-you-mean, facets, snippets. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AlexSearch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STOP = new Set(('a an and are as at be been but by for from has have he her his i if in into is it its of on or she so such than that the their them then there these they this to was were which while will with would not no can may also more most other some any all each both between over under about after before during one two three first used use using often many much very within without per via who whom whose what when where how why do does did our we you your s t ' +
    'der die das den dem des ein eine einer eines einem einen und oder aber nicht mit von zu im am auf aus bei nach vor fuer ist sind war waren wird werden wurde wurden hat haben als auch wie wenn dass sich es sie er wir ihr').split(' '));

  // German <-> English concept pairs (articles are English; users may ask in German)
  var DE_SYN = [
    ['ki', 'artificial intelligence'], ['kuenstliche intelligenz', 'artificial intelligence'],
    ['maschinelles lernen', 'machine learning'], ['tiefes lernen', 'deep learning'],
    ['neuronales netz', 'neural network'], ['neuronale netze', 'neural network'], ['neuronales netzwerk', 'neural network'],
    ['sprachmodell', 'language model'], ['grosses sprachmodell', 'large language model'],
    ['bestaerkendes lernen', 'reinforcement learning'], ['mittelalter', 'middle ages'], ['antike', 'antiquity'],
    ['papst', 'pope'], ['kirche', 'church'], ['heilige', 'saints'], ['geschichte', 'history'], ['mathematik', 'mathematics'],
    ['physik', 'physics'], ['chemie', 'chemistry'], ['musik', 'music'], ['medizin', 'medicine'], ['recht', 'law'],
    ['wirtschaft', 'economics'], ['philosophie', 'philosophy'], ['sprache', 'language'], ['sprachen', 'languages'],
    ['handwerk', 'crafts'], ['schmied', 'blacksmith'], ['schmieden', 'blacksmithing'], ['tischler', 'carpentry'],
    ['aegypten', 'egypt'], ['aegypten', 'ancient egypt'], ['griechenland', 'greece'], ['roemisches reich', 'roman empire'], ['kreuzzuege', 'crusades'],
    ['pest', 'black death'], ['wikinger', 'vikings'], ['wikinger', 'vikings and norse culture'], ['ethik', 'ethics'], ['sicherheit', 'safety'], ['datenschutz', 'privacy'],
    ['urheberrecht', 'copyright'], ['robotik', 'robotics'], ['gehirn', 'brain'], ['krebs', 'cancer'], ['herz', 'heart'],
    ['weltraum', 'space'], ['sonne', 'sun'], ['erde', 'earth'], ['wahrscheinlichkeit', 'probability'], ['gleichung', 'equation'],
    ['bruchrechnung', 'fractions'], ['algorithmus', 'algorithm'], ['programmierung', 'programming'], ['datenbank', 'database'],
    ['landwirtschaft', 'agriculture'], ['ernaehrung', 'nutrition'], ['gesundheit', 'health'], ['klima', 'climate'],
    ['energie', 'energy'], ['bruecke', 'bridge'], ['burg', 'castle'], ['buchdruck', 'printing press']
  ];

  function norm(s) {
    // German umlauts become ae/oe/ue/ss (ASCII forms used in DE_SYN), other diacritics are dropped
    return String(s).toLowerCase().replace(/\u00e4/g, 'ae').replace(/\u00f6/g, 'oe').replace(/\u00fc/g, 'ue').replace(/\u00df/g, 'ss')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function words(s) { return norm(s).match(/[a-z0-9]+/g) || []; }
  var SUF = [['ies', 'y'], ['ing', ''], ['ed', ''], ['es', ''], ['s', ''], ['ly', ''], ['en', ''], ['er', ''], ['e', '']];
  function stem(w) {
    if (w.length <= 4) return w;
    for (var i = 0; i < SUF.length; i++) {
      var suf = SUF[i][0];
      if (w.length - suf.length >= 4 && w.slice(-suf.length) === suf) return w.slice(0, w.length - suf.length) + SUF[i][1];
    }
    return w;
  }
  function stemsOf(ws) { var o = []; for (var i = 0; i < ws.length; i++) if (!STOP.has(ws[i]) && ws[i].length > 1) o.push(stem(ws[i])); return o; }
  function toks(s) { return stemsOf(words(s)); }

  function plainText(md) {
    return md.replace(/```[\s\S]*?```/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+\s*/gm, '')
      .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '').replace(/[*_`>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Optimal string alignment distance with cutoff
  function osa(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var p2 = null, p1 = [], i, j;
    for (j = 0; j <= lb; j++) p1[j] = j;
    for (i = 1; i <= la; i++) {
      var cur = [i], best = i;
      for (j = 1; j <= lb; j++) {
        var c = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + c);
        if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
        cur[j] = v; if (v < best) best = v;
      }
      if (best > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }
  function maxDist(len) { return len <= 3 ? 0 : (len <= 7 ? 1 : 2); }

  function create(index, corpus) {
    var items = index.items, N = items.length;
    var docs = [];
    var post = new Map();       // term -> [[k, wtf], ...]
    var raw = new Map();        // normalized raw word -> count
    var avg = 0, i, k;
    var texts = new Array(N), nts = new Array(N), tlen = new Array(N);
    for (k = 0; k < N; k++) {
      var md = corpus[items[k].id] || '';
      texts[k] = plainText(md);
      var ws = words(texts[k]);
      nts[k] = ' ' + ws.join(' ') + ' ';
      tlen[k] = ws.length; avg += ws.length;
    }
    avg /= N || 1;
    for (k = 0; k < N; k++) {
      var it = items[k];
      var tf = new Map();
      function add(list, w) { for (var x = 0; x < list.length; x++) tf.set(list[x], (tf.get(list[x]) || 0) + w); }
      add(toks(it.t), 5);
      add(toks((it.tags || []).join(' ')), 3);
      add(toks((it.h || []).join(' ')), 2);
      var tw = words(texts[k]);
      var norm_ = 1 - 0.75 + 0.75 * (tw.length / avg);
      var tt = new Map();
      for (i = 0; i < tw.length; i++) {
        raw.set(tw[i], (raw.get(tw[i]) || 0) + 1);
        if (!STOP.has(tw[i]) && tw[i].length > 1) { var s = stem(tw[i]); tt.set(s, (tt.get(s) || 0) + 1); }
      }
      tt.forEach(function (v, t) { tf.set(t, (tf.get(t) || 0) + v / norm_); });
      tf.forEach(function (v, t) { var a = post.get(t); if (!a) post.set(t, a = []); a.push([k, v]); });
      docs.push({ k: k, it: it, tnorm: norm(it.t), tkey: toks(it.t).join(' ') });
    }
    var vocab = Array.from(post.keys()).sort();
    var rawWords = Array.from(raw.keys()).filter(function (w) { return w.length > 2 && !/^\d+$/.test(w); });
    var idf = new Map();
    post.forEach(function (a, t) { idf.set(t, Math.log(1 + (N - a.length + 0.5) / (a.length + 0.5))); });

    // synonyms
    var synMap = new Map();
    function keyOf(ws) { return ws.map(stem).join(' '); }
    function addSyn(a, b) {
      var wa = words(a), wb = words(b); if (!wa.length || !wb.length) return;
      var ka = keyOf(wa), kb = keyOf(wb); if (ka === kb) return;
      if (!synMap.has(ka)) synMap.set(ka, new Map());
      if (!synMap.has(kb)) synMap.set(kb, new Map());
      synMap.get(ka).set(kb, wb); synMap.get(kb).set(ka, wa);
    }
    (index.syn || []).forEach(function (p) { addSyn(p[0], p[1]); });
    DE_SYN.forEach(function (p) { addSyn(p[0], p[1]); });

    var titleIdx = new Map();
    docs.forEach(function (d) { titleIdx.set(keyOf(words(d.it.t)), d); });

    function bm(t, wtf) { return (idf.get(t) || 0) * (wtf * 2.2) / (wtf + 1.2); }

    function prefixTerms(w, limit) {
      var lo = 0, hi = vocab.length, mid;
      while (lo < hi) { mid = (lo + hi) >> 1; if (vocab[mid] < w) lo = mid + 1; else hi = mid; }
      var out = [];
      for (var j = lo; j < vocab.length && vocab[j].indexOf(w) === 0 && out.length < limit; j++) if (vocab[j] !== w) out.push(vocab[j]);
      return out;
    }
    function fuzzyTerms(w, st) {
      var m = maxDist(w.length); if (!m) return [];
      var out = [];
      for (var j = 0; j < vocab.length; j++) {
        var v = vocab[j];
        if (Math.abs(v.length - st.length) > m + 1) continue;
        var d = Math.min(osa(w, v, m), osa(st, v, m));
        if (d <= m) out.push([v, d]);
      }
      out.sort(function (a, b) { return a[1] - b[1] || post.get(b[0]).length - post.get(a[0]).length; });
      return out.slice(0, 8);
    }

    function parse(q) {
      var res = { must: [], plain: [], excl: [], exclP: [], phrases: [], rawWords: [] };
      var re = /(-?)"([^"]+)"|(-?)([^\s"]+)/g, m;
      var plainWords = [];
      while ((m = re.exec(q))) {
        if (m[2] !== undefined) {
          var ws = words(m[2]);
          if (!ws.length) continue;
          if (m[1]) res.exclP.push(ws.join(' ')); else res.phrases.push(ws);
        } else {
          var w = words(m[4]);
          if (m[3]) { w.forEach(function (x) { res.excl.push(stem(x)); }); }
          else { plainWords = plainWords.concat(w); }
        }
      }
      res.rawWords = plainWords;
      // clauses with synonym detection
      var clauses = [], n = plainWords.length, p = 0;
      while (p < n) {
        var matched = false;
        for (var len = Math.min(5, n - p); len >= 1 && !matched; len--) {
          var seg = plainWords.slice(p, p + len), key = keyOf(seg);
          var sy = synMap.get(key);
          if (sy && !(len === 1 && STOP.has(seg[0]))) {
            var c = { text: seg.join(' '), words: seg, alts: [] };
            c.syn = Array.from(sy.values());
            clauses.push(c); p += len; matched = true;
          }
        }
        if (!matched) {
          var wd = plainWords[p];
          if (!STOP.has(wd) && wd.length > 1) clauses.push({ text: wd, words: [wd], alts: [], syn: [] });
          p++;
        }
      }
      if (!clauses.length && plainWords.length) plainWords.forEach(function (wd) { clauses.push({ text: wd, words: [wd], alts: [], syn: [] }); });
      res.clauses = clauses;
      return res;
    }

    function expand(c, single) {
      var ts = stemsOf(c.words); if (!ts.length) ts = c.words.map(stem);
      c.known = false; c.prefixHit = false; c.fuzzyFrom = null;
      if (ts.length === 1) {
        var t = ts[0], w = c.words.filter(function (x) { return !STOP.has(x); })[0] || c.words[0];
        if (post.has(t)) { c.alts.push({ terms: [t], w: 1 }); c.known = true; }
        if (w.length >= 3 && !(w.length <= 3 && c.syn.length)) {
          var pf = prefixTerms(w, 40);
          if (t !== w) pf = pf.concat(prefixTerms(t, 40).filter(function (x) { return pf.indexOf(x) < 0; }));
          pf.forEach(function (x) { if (x !== t) c.alts.push({ terms: [x], w: 0.5 }); });
          if (pf.length) c.prefixHit = true;
        }
        if (!c.known && !c.prefixHit && !c.syn.length) {
          fuzzyTerms(w, t).forEach(function (f, ix) { c.alts.push({ terms: [f[0]], w: ix < 2 ? 0.9 - 0.25 * (f[1] - 1) : 0.4 }); if (ix === 0) c.corr = f[0]; });
        }
      } else {
        var all = ts.every(function (x) { return post.has(x); });
        c.alts.push({ terms: ts, w: 1 }); c.known = all;
      }
      c.syn.forEach(function (ws) { var st = stemsOf(ws); if (st.length) c.alts.push({ terms: st, w: 0.75 }); });
      if (single) {
        var d = titleIdx.get(keyOf(c.words));
        if (!d) { var sy = null; c.syn.forEach(function (ws) { if (!d && titleIdx.get(keyOf(ws))) d = titleIdx.get(keyOf(ws)); }); }
        if (d) {
          (d.it.tags || []).slice(0, 6).forEach(function (tg) { var st = toks(tg); if (st.length && st.every(function (x) { return post.has(x); })) c.alts.push({ terms: st, w: 0.22 }); });
          c.alts.push({ terms: toks(d.it.t), w: 0.9, boostDoc: d.k });
        }
      }
    }

    function clauseScores(c) {
      var map = new Map();
      c.alts.forEach(function (alt) {
        var lists = alt.terms.map(function (t) { return post.get(t); });
        if (lists.some(function (l) { return !l; })) return;
        lists.sort(function (a, b) { return a.length - b.length; });
        var base = new Map();
        lists[0].forEach(function (e) { base.set(e[0], 0); });
        var local = new Map();
        alt.terms.forEach(function (t) {
          var l = post.get(t);
          l.forEach(function (e) { if (base.has(e[0])) local.set(e[0], (local.get(e[0]) || 0) + bm(t, e[1])); });
        });
        var cnt = new Map();
        alt.terms.forEach(function (t) { post.get(t).forEach(function (e) { if (base.has(e[0])) cnt.set(e[0], (cnt.get(e[0]) || 0) + 1); }); });
        local.forEach(function (v, kk) {
          if (cnt.get(kk) !== alt.terms.length) return;
          var s = v * alt.w * (alt.terms.length > 1 ? 1.1 : 1);
          if (!map.has(kk) || map.get(kk) < s) map.set(kk, s);
        });
      });
      return map;
    }

    var LEN_S = 720, LEN_L = 860;
    function lenBin(w) { return w < LEN_S ? 'short' : (w <= LEN_L ? 'medium' : 'long'); }
    function passes(it, f, skip) {
      if (skip !== 'd' && f.d && f.d.length && f.d.indexOf(it.d) < 0) return false;
      if (skip !== 'st' && f.st && f.st.length && f.st.indexOf(it.st) < 0) return false;
      if (skip !== 'q' && f.q && f.q.length && f.q.indexOf(String(it.q)) < 0) return false;
      if (skip !== 's' && f.s && it.s !== 1) return false;
      if (skip !== 'v' && f.v && !(it.v > 0)) return false;
      if (skip !== 'len' && f.len && f.len.length && f.len.indexOf(lenBin(it.w)) < 0) return false;
      return true;
    }

    function search(q, opts) {
      opts = opts || {};
      var f = opts.filters || {}, sort = opts.sort || 'rel';
      var P = parse(q || '');
      var single = P.clauses.length === 1 && !P.phrases.length;
      P.clauses.forEach(function (c) { expand(c, single); });
      var n = P.clauses.length;
      var scores = new Map();     // k -> {s, m}
      var cmaps = P.clauses.map(clauseScores);
      var matchedTerms = new Set();
      P.clauses.forEach(function (c) { c.alts.forEach(function (a) { a.terms.forEach(function (t) { matchedTerms.add(t); }); }); });
      var phraseHit = null;
      if (P.phrases.length) {
        phraseHit = new Map();
        P.phrases.forEach(function (ph) {
          var needle = ' ' + ph.join(' ') + ' ';
          ph.forEach(function (w) { if (!STOP.has(w)) matchedTerms.add(stem(w)); });
          var st = stemsOf(ph);
          var cur = new Map();
          for (var kk = 0; kk < N; kk++) {
            if (nts[kk].indexOf(needle) >= 0) {
              var s = 2 + (norm(items[kk].t).indexOf(ph.join(' ')) >= 0 ? 4 : 0);
              st.forEach(function (t) { var l = post.get(t); if (l) for (var z = 0; z < l.length; z++) if (l[z][0] === kk) { s += bm(t, l[z][1]) * 1.2; break; } });
              cur.set(kk, s);
            }
          }
          if (phraseHit.size === 0 && P.phrases.indexOf(ph) === 0) phraseHit = cur;
          else { var nx = new Map(); cur.forEach(function (v, kk) { if (phraseHit.has(kk)) nx.set(kk, v + phraseHit.get(kk)); }); phraseHit = nx; }
        });
      }
      var pool = new Set();
      if (n) cmaps.forEach(function (m) { m.forEach(function (v, kk) { pool.add(kk); }); });
      else if (phraseHit) phraseHit.forEach(function (v, kk) { pool.add(kk); });
      var tmp = [];
      pool.forEach(function (kk) {
        var s = 0, m = 0;
        for (var ci = 0; ci < n; ci++) { var v = cmaps[ci].get(kk); if (v) { s += v; m++; } }
        if (phraseHit) { if (!phraseHit.has(kk)) return; s += phraseHit.get(kk); }
        tmp.push([kk, s, m]);
      });
      var full = tmp.some(function (x) { return x[2] === n; });
      var need = n >= 2 ? (full ? n : Math.ceil(n / 2)) : (n ? 1 : 0);
      var qkeys = [[P.clauses.map(function (c) { return c.corr || stemsOf(c.words).join(' '); }).join(' '), 1]];
      if (P.clauses.length === 1) P.clauses[0].syn.forEach(function (ws) { qkeys.push([stemsOf(ws).join(' '), 0.85]); });
      var results = [];
      var exclStem = new Set(P.excl);
      tmp.forEach(function (x) {
        if (x[2] < need) return;
        var kk = x[0], d = docs[kk], s = x[1] * (n ? Math.pow(x[2] / n, 2) : 1);
        qkeys.forEach(function (qk) {
          var q1 = qk[0]; if (!q1) return;
          if (d.tkey === q1) s += (qk[1] < 1 ? 30 : 12) * qk[1];
          else if (d.tkey.indexOf(q1 + ' ') === 0) s += 4 * qk[1];
          else if ((' ' + d.tkey + ' ').indexOf(' ' + q1 + ' ') >= 0) s += 2 * qk[1];
          else if (q1.length >= 3 && q1.indexOf(' ') < 0 && d.tkey.split(' ').some(function (w) { return w.indexOf(q1) === 0; })) s += 4 * qk[1];
        });
        if (d.it.q >= 2) s *= 1.04;
        for (var e = 0; e < P.excl.length; e++) { var l = post.get(P.excl[e]); if (l && l.some(function (z) { return z[0] === kk; })) return; }
        for (e = 0; e < P.exclP.length; e++) if (nts[kk].indexOf(' ' + P.exclP[e] + ' ') >= 0) return;
        results.push({ k: kk, id: d.it.id, it: d.it, score: s, m: x[2] });
      });
      // facets
      var facets = { d: {}, st: {}, q: {}, s: {}, v: {}, len: {} };
      ['d', 'st', 'q', 's', 'v', 'len'].forEach(function (fk) {
        results.forEach(function (r) {
          if (!passes(r.it, f, fk)) return;
          var key = fk === 'd' ? r.it.d : fk === 'st' ? r.it.st : fk === 'q' ? String(r.it.q) : fk === 's' ? (r.it.s ? 'ja' : 'nein') : fk === 'v' ? (r.it.v > 0 ? 'ja' : 'nein') : lenBin(r.it.w);
          facets[fk][key] = (facets[fk][key] || 0) + 1;
        });
      });
      var filtered = results.filter(function (r) { return passes(r.it, f, null); });
      filtered.sort(function (a, b) {
        if (sort === 'az') return a.it.t.localeCompare(b.it.t);
        if (sort === 'len') return b.it.w - a.it.w || b.score - a.score;
        if (sort === 'status') return b.it.q - a.it.q || b.score - a.score;
        return b.score - a.score || a.it.t.localeCompare(b.it.t);
      });
      // did you mean
      var sugg = null;
      if (P.rawWords.length || !filtered.length) {
        var changed = false, outw = [], repl = {};
        P.clauses.forEach(function (c) {
          c.words.forEach(function (w) {
            if (STOP.has(w) || w.length < 4) { outw.push(w); return; }
            var st = stem(w);
            if (post.has(st) || c.prefixHit || synMap.has(keyOf([w]))) { outw.push(w); return; }
            var md = maxDist(w.length), best = null, bd = 9, bc = 0;
            for (var j = 0; j < rawWords.length; j++) {
              var rw = rawWords[j]; if (Math.abs(rw.length - w.length) > md) continue;
              var dd = osa(w, rw, md);
              if (dd <= md) { var cn = raw.get(rw); if (dd < bd || (dd === bd && cn > bc)) { best = rw; bd = dd; bc = cn; } }
            }
            if (best) { outw.push(best); repl[w] = best; changed = true; } else outw.push(w);
          });
        });
        if (changed) sugg = (q || '').replace(/[\p{L}\p{N}]+/gu, function (mm) { return repl[norm(mm)] || mm; });
      }
      return { results: filtered, total: filtered.length, all: results.length, facets: facets, suggestion: sugg, parsed: P, terms: matchedTerms };
    }

    function snippet(r, res, maxLen) {
      maxLen = maxLen || 230;
      var text = texts[r.k], terms = res.terms;
      if (!terms.size) return [{ t: r.it.sum, m: false }];
      var sents = text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [text];
      var best = null, bs = 0;
      sents.forEach(function (s) {
        var ws = words(s), seen = new Set(), sc = 0;
        ws.forEach(function (w) { var st = stem(w); if (terms.has(st) && !seen.has(st)) { seen.add(st); sc++; } });
        if (sc > bs) { bs = sc; best = s; }
      });
      if (!best) return [{ t: r.it.sum, m: false }];
      best = best.trim();
      if (best.length > maxLen) {
        var re = /[\p{L}\p{N}]+/gu, m, pos = 0;
        while ((m = re.exec(best))) { if (terms.has(stem(norm(m[0])))) { pos = m.index; break; } }
        var st0 = Math.max(0, pos - 70); var sp = best.indexOf(' ', st0); if (st0 > 0 && sp >= 0 && sp < pos) st0 = sp + 1;
        best = (st0 > 0 ? '\u2026' : '') + best.slice(st0, st0 + maxLen) + '\u2026';
      }
      return highlight(best, terms);
    }
    function highlight(str, terms) {
      var parts = [], re = /[\p{L}\p{N}]+/gu, m, last = 0;
      while ((m = re.exec(str))) {
        var w = norm(m[0]);
        if (!STOP.has(w) && terms.has(stem(w))) {
          if (m.index > last) parts.push({ t: str.slice(last, m.index), m: false });
          parts.push({ t: m[0], m: true }); last = m.index + m[0].length;
        }
      }
      if (last < str.length) parts.push({ t: str.slice(last), m: false });
      return parts;
    }

    function suggest(pref, limit) {
      limit = limit || 8;
      var p = words(pref).join(' '); if (p.length < 1) return [];
      var out = [], seen = new Set();
      function push(o) { var kx = o.type + o.text; if (!seen.has(kx) && out.length < limit) { seen.add(kx); out.push(o); } }
      var sy = synMap.get(keyOf(words(pref)));
      if (sy) sy.forEach(function (ws, kk) { var d = titleIdx.get(kk); if (d) push({ type: 'title', text: d.it.t, id: d.it.id }); });
      docs.forEach(function (d) { if (d.tnorm.indexOf(p) === 0) push({ type: 'title', text: d.it.t, id: d.it.id }); });
      docs.forEach(function (d) { if (d.tnorm.indexOf(' ' + p) > 0) push({ type: 'title', text: d.it.t, id: d.it.id }); });
      var tagc = new Map();
      docs.forEach(function (d) { (d.it.tags || []).forEach(function (t) { var tn = norm(t); if (tn.indexOf(p) === 0 && tn.length > 2) tagc.set(t, (tagc.get(t) || 0) + 1); }); });
      Array.from(tagc.entries()).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (e) { push({ type: 'tag', text: e[0] }); });
      return out;
    }

    return { search: search, suggest: suggest, snippet: snippet, highlight: highlight, docs: docs, lenBin: lenBin, N: N, vocabSize: vocab.length };
  }

  return { create: create, norm: norm, stem: stem, words: words, plainText: plainText };
});
