#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Alexandria: Wissensgraph ("Neuronales Netz") aus den Artikeldaten.

Reines Python (nur Standardbibliothek), keine Modell- und keine Netzaufrufe.
Liest web/a/*.json, web/data/tree.json (und optional web/app.js nur fuer die Domaenenfarben)
und schreibt web/data/graph.json + web/data/graph.js (file://-Fallback).

Kantentypen (Bitmaske in graph.json):
  1  m  woertliche Erwähnung (Titel im Text, Artikel-Links, See-also)
  2  s  semantische Aehnlichkeit (TF-IDF / Kosinus, Top-k je Knoten)
  4  d  gleiche Domaene / Unterthema (Kante zum Hub-Artikel)
  8  n  Nachbardomaene (Hub zu Hub, aus der Vernetzung berechnet)
 16  y  gemeinsame Jahre / Orte
Aufruf:  py -3 tools/alex_graph.py [--k 7] [--paths 20]
"""
import argparse, datetime, glob, heapq, json, math, os, re, sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WEB = os.path.join(ROOT, 'web')
ADIR = os.path.join(WEB, 'a')
DATA = os.path.join(WEB, 'data')

M, S, D, N, Y = 1, 2, 4, 8, 16
STOP = set('''a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just may me might more most my no nor not now of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up us very was we were what when where which while who whom why will with would you your
one two three four five first second also many much known called often however within among later early late made make used use using including include includes included became become between during since around across several part parts well new old'''.split())
PLACE_STOP = set('''The This That These Those It He She They We In On At A An As By For Of To And But Or If When While After Before During Since Its His Her Their Our See First Second Later Early Many Some Most Both Each Other One Two Three His January February March April May June July August September October November December Monday Tuesday Wednesday Thursday Friday Saturday Sunday English French German Latin Greek Roman Christian Catholic Jewish Islamic Arabic Chinese Japanese American British European Western Eastern Northern Southern'''.split())
TOK = re.compile(r"[a-z][a-z'\-]{2,}")
YEAR = re.compile(r'\b(1[0-9]{3}|20[0-2][0-9]|[5-9][0-9]{2})\b')
PLACE = re.compile(r'\b(?:in|at|near|from|to|of) ((?:[A-Z][a-z]{3,})(?: [A-Z][a-z]{3,})?)')


def stem(w):
    w = w.strip("'-")
    if len(w) > 5 and w.endswith('ies'): return w[:-3] + 'y'
    if len(w) > 4 and w.endswith('s') and not w.endswith('ss') and not w.endswith('us'): return w[:-1]
    return w


def toks(text):
    return [stem(t) for t in TOK.findall(text.lower()) if t not in STOP]


def norm_title(t):
    t = re.sub(r'\s*\([^)]*\)', '', t).lower()
    return ' '.join(re.findall(r"[a-z0-9][a-z0-9'\-]*", t))


def load():
    arts = []
    for p in sorted(glob.glob(os.path.join(ADIR, '*.json'))):
        a = json.load(open(p, encoding='utf8'))
        arts.append({'id': a['id'], 't': a['t'], 'd': a['d'], 'dn': a.get('dn', a['d']), 'sub': a.get('sub', ''), 'md': a.get('md', ''),
                     'links': list((a.get('links') or {}).values()), 'rel': a.get('rel') or [], 'w': int(a.get('w') or 0)})
    tree = json.load(open(os.path.join(DATA, 'tree.json'), encoding='utf8'))
    return arts, tree


def domain_hues(doms):
    hue = {}
    try:
        src = open(os.path.join(WEB, 'app.js'), encoding='utf8').read()
        blk = re.search(r'var HUE = \{(.*?)\};', src, re.S)
        for k, v in re.findall(r"'([a-z0-9\-]+)':\s*(\d+)", blk.group(1)):
            hue[k] = int(v)
    except Exception:
        pass
    used = list(hue.values())
    i = 0
    for d in doms:
        if d not in hue:
            h = int((i * 137.508 + 20) % 360)
            # nicht zu nah an schon vergebenen Farbtonen: bis 12 Versuche weiterdrehen
            for _ in range(12):
                if all(min(abs(h - u), 360 - abs(h - u)) > 7 for u in used): break
                h = (h + 11) % 360
            hue[d] = h; used.append(h); i += 1
    return hue


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--k', type=int, default=7)
    ap.add_argument('--paths', type=int, default=20)
    ap.add_argument('--minsim', type=float, default=0.12)
    args = ap.parse_args()
    arts, tree = load()
    n = len(arts)
    idx = {a['id']: i for i, a in enumerate(arts)}
    print('Artikel:', n)

    E = {}  # (a,b) a<b -> [mask, {type: weight}]

    def add(a, b, typ, w):
        if a == b or a is None or b is None: return
        k = (a, b) if a < b else (b, a)
        e = E.setdefault(k, [0, {}])
        e[0] |= typ
        e[1][typ] = max(e[1].get(typ, 0), w)

    # ---- (a) explizite Erwähnungen ----
    mention_from = defaultdict(set)  # target -> sources
    # Titelsuche: Token-Folgen
    tt = {}
    for i, a in enumerate(arts):
        nt = norm_title(a['t']).split()
        if not nt: continue
        if len(nt) == 1 and (len(nt[0]) < 9 or nt[0] in STOP): continue
        tt.setdefault(tuple(nt), []).append(i)
    by_first = defaultdict(list)
    for t_, ids in tt.items():
        by_first[t_[0]].append(t_)
    words_of = []
    cnt_title = Counter()
    found = []
    for i, a in enumerate(arts):
        words = re.findall(r"[a-z0-9][a-z0-9'\-]*", a['md'].lower())
        words_of.append(words)
        fset = Counter()
        for p, w in enumerate(words):
            for t_ in by_first.get(w, ()):
                L = len(t_)
                if tuple(words[p:p + L]) == t_:
                    for j in tt[t_]:
                        if j != i: fset[j] += 1
        found.append(fset)
        for j in fset: cnt_title[j] += 1
    for i, a in enumerate(arts):
        cand = []
        for j, c in found[i].items():
            if cnt_title[j] > max(8, 0.08 * n): continue  # zu generisch
            cand.append((c, j))
        cand.sort(reverse=True)
        for c, j in cand[:15]:
            add(i, j, M, min(0.9, 0.62 + 0.08 * c))
            mention_from[j].add(i)
        for lid in a['links']:
            j = idx.get(lid)
            if j is not None and j != i:
                add(i, j, M, 0.9); mention_from[j].add(i)
        for r in a['rel']:
            if r.get('ex'):
                j = idx.get(r['id'])
                if j is not None and j != i:
                    add(i, j, M, 0.85); mention_from[j].add(i)
    print('Erwähnungs-Kanten:', sum(1 for e in E.values() if e[0] & M))

    # ---- (b) TF-IDF Kosinus ----
    docs = []
    df = Counter()
    for i, a in enumerate(arts):
        tf = Counter(toks(a['t'] + ' ' + a['t'] + ' ' + a['md']))
        docs.append(tf); df.update(tf.keys())
    maxdf = max(20, int(0.05 * n))
    vec = []
    for tf in docs:
        v = {}
        for t_, c in tf.items():
            d_ = df[t_]
            if d_ < 2 or d_ > maxdf: continue
            v[t_] = (1 + math.log(c)) * math.log(n / d_)
        top = sorted(v.items(), key=lambda x: -x[1])[:50]
        nm = math.sqrt(sum(x * x for _, x in top)) or 1.0
        vec.append({t_: x / nm for t_, x in top})
    post = defaultdict(list)
    for i, v in enumerate(vec):
        for t_, x in v.items(): post[t_].append((i, x))
    sim_top = []
    for i, v in enumerate(vec):
        acc = defaultdict(float)
        for t_, x in v.items():
            for j, y in post[t_]:
                if j != i: acc[j] += x * y
        best = sorted(acc.items(), key=lambda x: -x[1])[:args.k]
        sim_top.append([(j, s) for j, s in best if s >= args.minsim])
    for i, lst in enumerate(sim_top):
        for j, s in lst: add(i, j, S, round(min(0.95, s * 1.4), 3))
    print('Aehnlichkeits-Kanten:', sum(1 for e in E.values() if e[0] & S))

    # ---- (d) Jahre / Orte ----
    feat = []
    fdf = Counter()
    for a in arts:
        f = set('y' + y for y in YEAR.findall(a['md']))
        for p in PLACE.findall(a['md']):
            if p.split()[0] not in PLACE_STOP: f.add('p' + p)
        feat.append(f); fdf.update(f)
    fpost = defaultdict(list)
    for i, f in enumerate(feat):
        for t_ in f:
            if 2 <= fdf[t_] <= 14: fpost[t_].append(i)
    ycand = defaultdict(lambda: defaultdict(float))
    for t_, lst in fpost.items():
        wgt = 1.0 / math.log(2 + fdf[t_])
        isp = t_[0] == 'p'
        for x in range(len(lst)):
            for y in range(x + 1, len(lst)):
                ycand[lst[x]][lst[y]] += wgt * (1.4 if isp else 1.0)
    ycount = defaultdict(int)
    pairs = []
    for i, m in ycand.items():
        for j, s in m.items():
            if s >= 1.9: pairs.append((s, i, j))
    pairs.sort(reverse=True)
    for s, i, j in pairs:
        if ycount[i] >= 3 or ycount[j] >= 3: continue
        ycount[i] += 1; ycount[j] += 1
        add(i, j, Y, round(min(0.55, 0.22 + 0.06 * s), 3))
    print('Jahr/Ort-Kanten:', sum(1 for e in E.values() if e[0] & Y))

    # ---- (c) Domaene / Unterthema / Nachbardomaene ----
    doms = sorted({a['d'] for a in arts})
    dix = {d: i for i, d in enumerate(doms)}
    hub = {}
    for t in tree:
        if t.get('overview') in idx: hub[t['slug']] = idx[t['overview']]
    subhead = {}
    for t in tree:
        for g in t['subs']:
            if g.get('head') in idx: subhead[(t['slug'], g['name'])] = idx[g['head']]
    members = defaultdict(list)
    for i, a in enumerate(arts): members[a['d']].append(i)
    for d, lst in members.items():
        if d not in hub:  # kein Ueberblicksartikel: laengsten nehmen
            hub[d] = max(lst, key=lambda i: arts[i]['w'])
    for i, a in enumerate(arts):
        h = subhead.get((a['d'], a['sub']))
        if h is not None and h != i:
            add(i, h, D, 0.3)
        if hub[a['d']] != i:
            add(i, hub[a['d']], D, 0.2 if h is not None else 0.3)
    # Vernetzung zwischen Domaenen (nur inhaltliche Kanten)
    cross = Counter()
    for (a, b), (mask, ws) in E.items():
        if mask & (M | S | Y) and arts[a]['d'] != arts[b]['d']:
            cross[tuple(sorted((arts[a]['d'], arts[b]['d'])))] += max(ws.get(M, 0), ws.get(S, 0), ws.get(Y, 0))
    neigh = defaultdict(list)
    for (da, db), c in cross.items():
        sc = c / math.sqrt(len(members[da]) * len(members[db]))
        neigh[da].append((sc, db)); neigh[db].append((sc, da))
    neighbors = {}
    for d in doms:
        neighbors[d] = [x[1] for x in sorted(neigh[d], reverse=True)[:3]]
    for d in doms:
        for e_ in neighbors[d]: add(hub[d], hub[e_], N, 0.25)

    # ---- Kanten finalisieren ----
    TYPES = [M, S, D, N, Y]
    edges = []
    deg = [0] * n
    adj = defaultdict(list)  # inhaltliche Nachbarn
    for (a, b), (mask, ws) in E.items():
        w = 1.0
        for t in TYPES:
            if t in ws: w *= (1 - ws[t])
        w = round(1 - w, 2)
        edges.append([a, b, mask, int(round(w * 100))])
        if mask & (M | S | Y):
            deg[a] += 1; deg[b] += 1
            c = 1.0 / (0.15 + w)
            adj[a].append((b, c, w)); adj[b].append((a, c, w))
    edges.sort()
    print('Kanten gesamt:', len(edges), ' mittlerer Grad (inhaltlich): %.1f' % (sum(deg) / n))

    # ---- Pfade ----
    dn = {a['d']: a['dn'] for a in arts}
    dix = {d: i for i, d in enumerate(doms)}
    def dijkstra(src):
        dist = {src: 0.0}; prev = {}
        pq = [(0.0, src)]
        while pq:
            d_, u = heapq.heappop(pq)
            if d_ > dist.get(u, 1e18): continue
            for v, c, _ in adj[u]:
                nd = d_ + c
                if nd < dist.get(v, 1e18):
                    dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
        return dist, prev

    starts = {}
    for d in doms:
        lst = sorted(members[d], key=lambda i: -deg[i])[:2]
        starts[d] = [i for i in lst if deg[i] > 0]
    cands = []
    for d, ss in starts.items():
        for s in ss[:1]:
            dist, prev = dijkstra(s)
            for d2, tt2 in starts.items():
                if d2 == d: continue
                for t_ in tt2:
                    if t_ in dist:
                        path = [t_]
                        while path[-1] != s: path.append(prev[path[-1]])
                        path.reverse()
                        L = len(path)
                        if 4 <= L <= 7:
                            ndom = len({arts[x]['d'] for x in path})
                            ws = [w for x, y in zip(path, path[1:]) for v, _, w in adj[x] if v == y][:1]
                            mw = sum(w for x, y in zip(path, path[1:]) for v, _, w in adj[x] if v == y) / (L - 1)
                            cands.append((mw + 0.12 * ndom + 0.03 * L, path))
    cands.sort(key=lambda x: -x[0])
    chosen, used, seen = [], Counter(), set()
    for sc, p in cands:
        da, db = arts[p[0]]['d'], arts[p[-1]]['d']
        if used[da] >= 2 or used[db] >= 2: continue
        if len(set(p) & seen) > len(p) // 2: continue
        chosen.append(p); used[da] += 1; used[db] += 1; seen |= set(p)
        if len(chosen) >= args.paths: break
    paths = [{'id': 'p%02d' % (k + 1), 'k': 'b', 't': arts[p[0]]['t'] + ' \u2192 ' + arts[p[-1]]['t'], 'steps': [arts[x]['id'] for x in p],
              'm': round(sum(arts[x]['w'] for x in p) / 200.0)}
             for k, p in enumerate(chosen)]
    nb_ = len(paths)
    # Themenpfade je Domaene: vom Knotenpunkt (Ueberblick) aus Schritt fuer Schritt zum engsten Nachbarn (Prim-artig)
    dpaths = []
    for d in doms:
        mem = members[d]
        if len(mem) < 5: continue
        ms = set(mem)
        cur = [max(mem, key=lambda i: (deg[i], arts[i]['w']))]
        inpath = set(cur)
        while len(cur) < 7:
            best, bw = None, 0.0
            for u in cur:
                for v, _, w in adj[u]:
                    if v in ms and v not in inpath:
                        sc_ = w + 0.00005 * deg[v]
                        if sc_ > bw: best, bw = v, sc_
            if best is None: break
            cur.append(best); inpath.add(best)
        if len(cur) < 4: continue
        dpaths.append({'id': 'd-' + d[:40], 'k': 'd', 'dom': dix[d], 't': dn[d] + ' \u2013 core topics', 'steps': [arts[x]['id'] for x in cur],
                       'm': round(sum(arts[x]['w'] for x in cur) / 200.0)})
    dpaths.sort(key=lambda x: x['t'].lower())
    paths += dpaths
    print('Lernpfade:', nb_, 'Bruecken +', len(dpaths), 'Themenpfade')

    # ---- Ausgabe ----
    hue = domain_hues(doms)
    dn = {a['d']: a['dn'] for a in arts}
    domains = [{'s': d, 'n': dn[d], 'h': hue[d], 'c': len(members[d]), 'hub': arts[hub[d]]['id'],
                'nb': [dix[x] for x in neighbors[d]]} for d in doms]
    tcount = Counter(a['t'].strip().lower() for a in arts)   # doppelte Titel eindeutig machen (Anzeigename mit Domaene)
    def disp(a):
        t = a['t']
        if tcount[t.strip().lower()] == 1: return t
        same = [b for b in arts if b['t'].strip().lower() == t.strip().lower() and b['d'] == a['d']]
        if len(same) == 1: return t + ' (' + a['dn'] + ')'
        return t + (' (overview)' if a['w'] <= min(b['w'] for b in same) else ' (in depth)')   # gleicher Titel in derselben Domaene
    nodes = [[a['id'], disp(a), dix[a['d']], deg[i], a['w']] for i, a in enumerate(arts)]
    back = {}
    for j, src in mention_from.items():
        back[arts[j]['id']] = [arts[i]['id'] for i in sorted(src, key=lambda i: -deg[i])[:30]]
    isolated = [arts[i]['id'] for i in sorted(range(n), key=lambda i: (deg[i], arts[i]['id'])) if deg[i] <= 1]
    weak = []
    for d in doms:
        lst = members[d]
        weak.append([dix[d], len(lst), round(sum(deg[i] for i in lst) / len(lst), 2), sum(1 for i in lst if deg[i] <= 1)])
    weak.sort(key=lambda x: (x[2], -x[1]))
    out = {'v': 1, 'built': datetime.date.today().isoformat(), 'types': {'m': M, 's': S, 'd': D, 'n': N, 'y': Y},
           'domains': domains, 'nodes': nodes, 'edges': edges, 'back': back, 'isolated': isolated, 'domstat': weak, 'paths': paths}
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    os.makedirs(DATA, exist_ok=True)
    with open(os.path.join(DATA, 'graph.json'), 'w', encoding='utf8') as f: f.write(s)
    with open(os.path.join(DATA, 'graph.js'), 'w', encoding='utf8') as f:
        f.write('window.ALEX=window.ALEX||{};window.ALEX["graph"]=%s;' % s)
    print('graph.json %.2f MB, isoliert (Grad<=1): %d' % (len(s.encode('utf8')) / 1e6, len(isolated)))


if __name__ == '__main__':
    main()
