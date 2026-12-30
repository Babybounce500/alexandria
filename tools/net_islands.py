#!/usr/bin/env python3
"""Erzeugt die Netz-Inseln und Teilansichten aus web/data/graph.json.

Ausgabe in web/data/net/:
  islands.json  - Gesamtansicht: eine Insel (Knoten) pro Domäne, Querverbindungen aggregiert
  d<i>.json     - Teilansicht einer Domäne: ihre Artikel + Verbindungen innerhalb der Domäne
Alle Dateien haben das Graph-Format von graph.json. Die Domänen-Liste steht nur in islands.json;
Teilansichten übernehmen sie von dort (spart ~half der Datenmenge).
"""
import json, math, os, sys
from collections import defaultdict

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web'))
SRC = os.path.join(ROOT, 'data', 'graph.json')
OUT = os.path.join(ROOT, 'data', 'net')


def dump(path, obj):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def main():
    with open(SRC, encoding='utf-8') as f:
        g = json.load(f)
    nodes, edges, doms = g['nodes'], g['edges'], g['domains']
    os.makedirs(OUT, exist_ok=True)

    # Domänen-Zuordnung je Artikel-Index
    ndom = [r[2] for r in nodes]
    members = defaultdict(list)
    for i, d in enumerate(ndom):
        members[d].append(i)

    # ---- Teilansichten ----
    local = {}  # global index -> (domain, local index)
    for d, idxs in members.items():
        for k, gi in enumerate(idxs):
            local[gi] = k
    intra = defaultdict(list)
    cross = defaultdict(lambda: [0, 0, 0.0])  # (da,db) -> [count, mask, weightsum]
    for a, b, mask, w in edges:
        da, db = ndom[a], ndom[b]
        if da == db:
            intra[da].append([local[a], local[b], mask, w])
        else:
            key = (min(da, db), max(da, db))
            c = cross[key]
            c[0] += 1
            c[1] |= mask
            c[2] += w

    back = g.get('back', {})
    domstat = g.get('domstat', [])
    paths = g.get('paths', [])
    types = g.get('types', {})
    built = g.get('built', '')

    written = 0
    for d, idxs in members.items():
        node_rows = [nodes[gi] for gi in idxs]
        ids = set(nodes[gi][0] for gi in idxs)
        sub_back = {}
        for gi in idxs:
            nid = nodes[gi][0]
            if nid in back:
                sub_back[nid] = [x for x in back[nid] if x in ids]
        sub_paths = [p for p in paths if all(s in ids for s in p.get('steps', []))]
        dump(os.path.join(OUT, 'd%d.json' % d), {
            'v': g.get('v'), 'built': built, 'types': types,
            'nodes': node_rows, 'edges': intra.get(d, []), 'back': sub_back,
            'isolated': [], 'domstat': [], 'paths': sub_paths, 'part': d,
        })
        written += 1

    # ---- Gesamtansicht: Inseln ----
    deg = defaultdict(int)
    isl_edges = []
    for (da, db), (cnt, mask, _ws) in sorted(cross.items()):
        deg[da] += cnt
        deg[db] += cnt
        weight = min(100, round(10 * math.log2(1 + cnt)))
        isl_edges.append([da, db, mask, weight])
    island_nodes = []
    for i, dm in enumerate(doms):
        island_nodes.append([dm['s'], dm['n'], i, dm['c'], 0])
    # Insel-Knoten: Index = Domänen-Index; Kanten zeigen Querverbindungen
    isl_edges_local = [[a, b, m, w] for a, b, m, w in isl_edges]
    dump(os.path.join(OUT, 'islands.json'), {
        'v': g.get('v'), 'built': built, 'types': types, 'domains': doms,
        'nodes': island_nodes, 'edges': isl_edges_local, 'back': {},
        'isolated': [], 'domstat': domstat, 'paths': [], 'level': 'islands',
        'articles': len(nodes), 'cross': len(edges) - sum(len(v) for v in intra.values()),
    })

    print('Inseln:', len(island_nodes), '| Querverbindungen aggregiert:', len(isl_edges_local))
    print('Teilansichten geschrieben:', written)
    sizes = [os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)]
    print('Größte Datei: %.2f MB | islands.json: %.2f MB' % (max(sizes) / 1e6, os.path.getsize(os.path.join(OUT, 'islands.json')) / 1e6))


if __name__ == '__main__':
    sys.exit(main())
