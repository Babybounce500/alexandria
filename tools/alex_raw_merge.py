#!/usr/bin/env python3
"""Haengt Roh-Artikel (meta "Raw" in web/a/*.json) an die vorhandenen Seitendaten an.

Kein Neuaufbau: index, tree, stats und net/ werden ergaenzt; corpus, related und graph bleiben
unveraendert (Volltext-Korpus waere sonst groesser als das 100-MB-Limit von GitHub).
Roh-Artikel sind damit ueber Titel, Thema und Kurztext auffindbar, nicht ueber den Volltext.
Zweiter Lauf ist ohne Wirkung (bereits erfasste IDs werden uebersprungen).
Achtung: nach einem Neuaufbau mit alex_site.py erneut ausfuehren.
"""
import collections, datetime, json, os, re

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
DATA, NET = os.path.join(WEB, 'data'), os.path.join(WEB, 'data', 'net')
PART_MAX = 300  # Roh-Knoten je Domaenen-Teilansicht


def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def dump(p, obj):
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def data_out(name, obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(DATA, name + '.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)
    with open(os.path.join(DATA, name + '.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('window.ALEX=window.ALEX||{};window.ALEX[%s]=%s;' % (json.dumps(name), s))
    print('%s.json %.2f MB' % (name, len(s.encode('utf-8')) / 1e6))


def summary(md, n=140):
    for block in re.split(r'\n\s*\n', md):
        t = re.sub(r'[*_`>]|\[([^\]]*)\]\([^)]*\)', lambda m: m.group(1) or '', block).strip()
        if len(t) > 40 and not t.startswith(('#', '|', '-')):
            t = re.sub(r'\s+', ' ', t)
            return t if len(t) <= n else t[:n].rsplit(' ', 1)[0] + '…'
    return ''


def main():
    index, tree, stats = (load(os.path.join(DATA, n + '.json')) for n in ('index', 'tree', 'stats'))
    known = {i['id'] for i in index['items']}
    raw = []
    for e in os.scandir(os.path.join(WEB, 'a')):
        if not e.name.endswith('.json') or e.name[:-5] in known:
            continue
        a = load(e.path)
        if a.get('meta') == 'Raw':
            a['_file'] = e.path
            raw.append(a)
    print('neue Roh-Artikel:', len(raw))
    if not raw:
        return
    raw.sort(key=lambda a: [p.lower() for p in a['path']])

    trees = {t['slug']: t for t in tree}
    sdom = {d['slug']: d for d in stats['domains']}
    bydom = collections.OrderedDict()
    for a in raw:
        a['w'] = len(re.findall(r'\w+', a['md']))
        bydom.setdefault(a['d'], []).append(a)

    for slug, lst in bydom.items():
        t = trees.get(slug)
        if not t:
            t = trees[slug] = {'slug': slug, 'name': lst[0]['dn'], 'count': 0, 'overview': None, 'subs': []}
            tree.append(t)
        subs = {g['name']: g for g in t['subs']}
        for a in lst:
            name = a.get('sub') or 'More topics'
            g = subs.get(name)
            if not g:
                g = subs[name] = {'name': name, 'head': None, 'items': [], 'count': 0}
                t['subs'].append(g)
            g['items'].append({'id': a['id'], 't': a['t'], 'q': 0, 'w': a['w'], 'v': 0})
            g['count'] = len(g['items'])
        t['count'] += len(lst)
        order = ([t['overview']] if t['overview'] else []) + [i['id'] for g in t['subs'] for i in g['items']]
        pos = {x: n for n, x in enumerate(order)}
        for a in lst:
            n = pos[a['id']]
            a['prev'] = order[n - 1] if n else None
            a['next'] = order[n + 1] if n + 1 < len(order) else None

        s = sdom.get(slug)
        if not s:
            s = sdom[slug] = {'slug': slug, 'name': lst[0]['dn'], 'total': 0, 'status': {}, 'q': [0, 0, 0, 0],
                              'words': 0, 'verify': 0, 'sensitive': 0, 'sens_open': 0}
            stats['domains'].append(s)
        s['total'] += len(lst)
        s['status']['drafted'] = s['status'].get('drafted', 0) + len(lst)
        s['q'][0] += len(lst)
        s['words'] += sum(a['w'] for a in lst)

    for a in raw:
        index['items'].append({'id': a['id'], 't': a['t'], 'd': a['d'], 'dn': a['dn'], 'sub': a.get('sub', ''),
                               'sum': summary(a['md']), 'tags': [], 'h': [], 'w': a['w'], 'st': 'drafted', 'q': 0,
                               'stg': ['draft'], 'v': 0, 'reviewed': None, 'reviewed_kind': None, 's': 0, 'src': 0})
    stats['total'] += len(raw)
    stats['status']['drafted'] = stats['status'].get('drafted', 0) + len(raw)
    stats['q'][0] += len(raw)
    stats['words'] += sum(a['w'] for a in raw)

    # Artikeldateien um die Felder ergaenzen, die die Oberflaeche erwartet
    for a in raw:
        p = a.pop('_file')
        a.update(st='drafted', s=0, q=0, stg=['draft'], v=0, rn=[], fn=[], checks=[], gate=[], fc=None,
                 urls=[], fcs=[], rel=[], links={}, reviewed=None, reviewed_kind=None)
        dump(p, a)

    today = datetime.date.today().isoformat()
    stats['built'] = today
    data_out('index', index)
    data_out('tree', tree)
    data_out('stats', stats)

    # Netz: Insel je Domaene zaehlt alle Artikel; Teilansicht laedt nur eine begrenzte Auswahl
    isl = load(os.path.join(NET, 'islands.json'))
    dix = {d['s']: i for i, d in enumerate(isl['domains'])}
    for slug, lst in bydom.items():
        i = dix.get(slug)
        if i is None:
            i = dix[slug] = len(isl['domains'])
            isl['domains'].append({'s': slug, 'n': lst[0]['dn'], 'h': int(i * 137.508 + 20) % 360, 'c': 0,
                                   'hub': lst[0]['id'], 'nb': []})
            isl['nodes'].append([slug, lst[0]['dn'], i, 0, 0])
            part = {'v': isl.get('v'), 'built': isl.get('built'), 'types': isl.get('types'), 'nodes': [], 'edges': [],
                    'back': {}, 'isolated': [], 'domstat': [], 'paths': [], 'part': i}
        else:
            part = load(os.path.join(NET, 'd%d.json' % i))
        dom = isl['domains'][i]
        dom['c'] += len(lst)
        isl['nodes'][i][3] = dom['c']
        hub = next((k for k, n in enumerate(part['nodes']) if n[0] == dom['hub']), None)
        for a in lst[::max(1, -(-len(lst) // PART_MAX))]:
            part['nodes'].append([a['id'], a['t'], i, 1, a['w']])
            k = len(part['nodes']) - 1
            if hub is None:
                hub = k
            elif k != hub:
                part['edges'].append([hub, k, 4, 30])
        dump(os.path.join(NET, 'd%d.json' % i), part)
    isl['articles'] += len(raw)
    isl['built'] = today
    dump(os.path.join(NET, 'islands.json'), isl)
    print('gesamt Artikel:', len(index['items']), '| Domaenen:', len(isl['domains']),
          '| islands.json %.2f MB' % (os.path.getsize(os.path.join(NET, 'islands.json')) / 1e6))


if __name__ == '__main__':
    main()
