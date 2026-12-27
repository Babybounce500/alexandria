#!/usr/bin/env python3
"""Alexandria static site builder. Usage: py -3 tools/alex_site.py
Reads catalog.json + works/ reviewed/ fixed/ factcheck/ factfix-backup/ (read-only)
and writes web/data/*.json, web/data/*.js (file:// fallback) and web/a/<id>.json.
No external packages."""
import json, os, re, sys, glob, math, unicodedata, collections, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web')
DATA = os.path.join(WEB, 'data')
ADIR = os.path.join(WEB, 'a')

QLABEL = ['KI-Entwurf', 'Mechanisch bereinigt', 'KI-Review (Sonnet)', 'Review + Faktencheck']

STOP = set('''a an and are as at be been but by for from has have he her his i if in into is it its of on or she so such than that the their them then there these they this to was were which while will with would not no can may also more most other some any all each both between over under about after before during one two three first used use using often many much very within without per via who whom whose what when where how why do does did their our we you your s t'''.split())
STOP |= set('''der die das den dem des ein eine einer eines einem einen und oder aber nicht mit von zu im am auf aus bei nach vor fuer ist sind war waren wird werden wurde wurden hat haben als auch wie wenn dass sich es sie er wir ihr'''.split())


def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return s.replace('\u00df', 'ss')


def stem(w):
    if len(w) <= 4:
        return w
    for suf, rep in (('ies', 'y'), ('ing', ''), ('ed', ''), ('es', ''), ('s', ''), ('ly', ''), ('en', ''), ('er', ''), ('e', '')):
        if w.endswith(suf) and len(w) - len(suf) >= 4:
            return w[:len(w) - len(suf)] + rep
    return w


def toks(s):
    return [stem(w) for w in re.findall(r'[a-z0-9]+', norm(s)) if w not in STOP and len(w) > 1]


def load(p):
    with open(p, encoding='utf8') as f:
        return json.load(f)


def strip_md(md):
    t = re.sub(r'```.*?```', ' ', md, flags=re.S)
    t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', t)
    t = re.sub(r'^#+\s*', '', t, flags=re.M)
    t = re.sub(r'^\s*(?:[-*+]|\d+\.)\s+', '', t, flags=re.M)
    t = re.sub(r'[*_`>|]+', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def first_par(md):
    for blk in re.split(r'\n\s*\n', md):
        b = blk.strip()
        if not b or b.startswith('#') or re.match(r'^(?:[-*+]|\d+\.)\s', b) or b.startswith('|'):
            continue
        return strip_md(b)
    return strip_md(md)


def cut(s, n):
    if len(s) <= n:
        return s
    c = s[:n]
    sp = c.rfind(' ')
    return (c[:sp] if sp > n * 0.6 else c).rstrip(' ,;:') + '\u2026'


def main():
    cat = load(os.path.join(ROOT, 'catalog.json'))
    ids = [c['id'] for c in cat]
    assert len(ids) == len(set(ids)), 'duplicate ids'
    # domain slug from works dir
    slug_of = {}
    for p in glob.glob(os.path.join(ROOT, 'works', '*', '*.json')):
        slug_of[os.path.basename(p)[:-5]] = os.path.basename(os.path.dirname(p))
    fc_files = {os.path.basename(p)[:-5]: p for p in glob.glob(os.path.join(ROOT, 'factcheck', '*', '*.json'))}
    ff_ids = {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(ROOT, 'factfix-backup', '*', '*.json'))}

    arts = []
    overlap = 0
    for c in cat:
        i = c['id']
        dom = slug_of.get(i)
        if not dom:
            print('WARN no works file for', i); continue
        stages = ['draft']
        src = None
        pf = os.path.join(ROOT, 'fixed', dom, i + '.json')
        pr = os.path.join(ROOT, 'reviewed', dom, i + '.json')
        pw = os.path.join(ROOT, 'works', dom, i + '.json')
        hasf, hasr = os.path.exists(pf), os.path.exists(pr)
        if hasf and hasr:
            overlap += 1
        if hasf:
            stages.append('fixed')
        if hasr:
            stages.append('review')
        use = pf if hasf else (pr if hasr else pw)
        d = load(use)
        base = load(pw) if use != pw else d
        fc = load(fc_files[i]) if i in fc_files else None
        if fc:
            stages.append('factcheck')
        if i in ff_ids:
            stages.append('factfix')
        q = 0
        if 'fixed' in stages: q = 1
        if 'review' in stages: q = 2
        if 'factcheck' in stages: q = max(q, 3) if q >= 2 else max(q, 3)
        md = d['markdown'].replace('\r\n', '\n')
        words = len(re.findall(r'\w+', md))
        path = c['path']
        sub_ = path[1] if len(path) > 1 else ''
        arts.append(dict(c=c, id=i, dom=dom, d=d, base=base, fc=fc, stages=stages, q=q, md=md, words=words,
                         use=use, mtime=os.path.getmtime(use), sub=sub_))
    print('articles', len(arts), 'fixed+reviewed overlap', overlap)

    byid = {a['id']: a for a in arts}
    # title map
    tmap = collections.defaultdict(list)
    for a in arts:
        tmap[norm(a['c']['title'])].append(a['id'])

    def resolve(title, dom):
        l = tmap.get(norm(title.strip()))
        if not l:
            return None
        for x in l:
            if byid[x]['dom'] == dom:
                return x
        return l[0]

    # per article derived data
    df = collections.Counter()
    for a in arts:
        md = a['md']
        a['plain'] = strip_md(md)
        heads = [re.sub(r'[*_`]', '', h).strip() for h in re.findall(r'^#{2,3}\s*(.+)$', md, re.M)]
        a['heads'] = [h for h in heads if not h.lower().startswith('related:')]
        a['verify'] = md.count('[VERIFY]')
        ctx = []
        if a['verify']:
            for m in re.finditer(r'\[VERIFY\]', md):
                s = md.rfind('.', 0, m.start()) + 1
                ctx.append(cut(strip_md(md[max(s, m.start() - 260):m.end()]), 260))
        a['vctx'] = ctx[:3]
        # explicit related
        rel_titles = list(a['d'].get('related') or [])
        for line in re.findall(r'^#*\s*Related:\s*(.+)$', md, re.M):
            rel_titles += [x.strip() for x in line.split('|')]
        m = re.search(r'^#+\s*(?:See also|Related topics?|Related concepts?)\s*$(.*?)(?=^#|\Z)', md, re.M | re.S | re.I)
        if m:
            rel_titles += [re.sub(r'^[-*+]\s*', '', l).strip() for l in m.group(1).splitlines() if l.strip()]
        ex = []
        for t in rel_titles:
            r = resolve(t, a['dom'])
            if r and r != a['id'] and r not in ex:
                ex.append(r)
        a['explicit'] = ex
        # sources
        urls = list(dict.fromkeys(re.findall(r'https?://[^\s)\]>]+', md)))
        fcs = []
        if a['fc']:
            seen = set()
            for cl in a['fc'].get('claims', []):
                for s in cl.get('sources', []):
                    t = s.get('title') or ''
                    if t and t not in seen:
                        seen.add(t); fcs.append({'t': t, 'u': s.get('url', '')})
        a['urls'] = urls
        a['fcs'] = fcs[:12]
        a['nsrc'] = len(urls) + len(fcs)
        # tf
        tt = toks(a['c']['title']) * 3 + toks(' '.join(a['heads'])) * 2
        tf = collections.Counter(toks(a['plain']))
        for w in tt:
            tf[w] += 1
        a['tf'] = tf
        for w in tf:
            df[w] += 1
    N = len(arts)
    idf = {w: math.log((N + 1) / (n + 0.5)) for w, n in df.items()}
    # tf-idf vectors
    for a in arts:
        v = {w: (1 + math.log(t)) * idf[w] for w, t in a['tf'].items() if df[w] < N * 0.5}
        nn = math.sqrt(sum(x * x for x in v.values())) or 1
        a['vec'] = {w: x / nn for w, x in v.items()}

    # tags
    syn = set()
    for a in arts:
        title = a['c']['title']
        tags = []
        for t in a['d'].get('related') or []:
            tags.append(t.strip().lower())
        for b in re.findall(r'\*\*([^*\n]{3,40})\*\*', a['md']):
            tags.append(b.strip().lower())
        tl = norm(title)
        top = sorted(a['vec'].items(), key=lambda kv: -kv[1])
        # surface forms: use stem as is
        tags += [w for w, _ in top[:14]]
        seen = set(); out = []
        for t in tags:
            t = re.sub(r'[^\w\s\-\']', '', t).strip()
            k = norm(t)
            if not t or k == tl or k in seen or k in STOP or len(k) < 3:
                continue
            seen.add(k); out.append(t)
            if len(out) >= 10:
                break
        a['tags'] = out
        # acronyms: "Full Name (ACR)" in text, initials must match
        for m in re.finditer(r'\(([A-Z][A-Za-z]{1,6})\)', a['md']):
            ac = m.group(1)
            if not ac.isupper() and not (ac[:-1].isupper() and ac.endswith('s')):
                continue
            ac = ac.rstrip('s') if not ac.isupper() else ac
            before = a['md'][max(0, m.start() - 90):m.start()]
            tk = [t for t in re.finditer(r"[A-Za-z0-9][A-Za-z0-9']*", before) if t.group(0).lower() not in ('of', 'and', 'the', 'for', 'in', 'to', 'a')]
            n = len(ac)
            if len(tk) >= n:
                last = tk[-n:]
                if ''.join(t.group(0)[0] for t in last).lower() == ac.lower():
                    full = before[last[0].start():last[-1].end()]
                    syn.add((norm(full), norm(ac)))
    syn |= {('machine learning', 'ml'), ('deep learning', 'dl'), ('neural network', 'nn'), ('natural language processing', 'nlp'),
            ('retrieval augmented generation', 'rag'), ('convolutional neural network', 'cnn'), ('recurrent neural network', 'rnn'),
            ('reinforcement learning', 'rl'), ('reinforcement learning from human feedback', 'rlhf'), ('model context protocol', 'mcp'),
            ('support vector machine', 'svm'), ('optical character recognition', 'ocr'), ('text to speech', 'tts'),
            ('automatic speech recognition', 'asr'), ('tensor processing unit', 'tpu'), ('generative pre-trained transformer', 'gpt'),
            ('graphics processing unit', 'gpu'), ('application programming interface', 'api'), ('artificial intelligence', 'ai'),
            ('large language model', 'llm'), ('euro', 'eur'), ('pope', 'papst')}
    syn = sorted(s for s in syn if s[0] != s[1] and len(s[0]) < 60)

    # related
    inv = collections.defaultdict(list)
    for k, a in enumerate(arts):
        for w, x in a['vec'].items():
            inv[w].append((k, x))
    backl = collections.defaultdict(set)
    for a in arts:
        for e in a['explicit']:
            backl[e].add(a['id'])
    related = {}
    for k, a in enumerate(arts):
        sc = collections.defaultdict(float)
        for w, x in a['vec'].items():
            for j, y in inv[w]:
                if j != k:
                    sc[j] += x * y
        tset = set(norm(t) for t in a['tags'])
        out = []
        cand = set(sc) | {arts.index(byid[e]) for e in a['explicit']} if False else set(sc)
        idx_of = {x['id']: n for n, x in enumerate(arts)}
        cand |= {idx_of[e] for e in a['explicit']}
        for j in cand:
            b = arts[j]
            s = sc.get(j, 0.0)
            ex = b['id'] in a['explicit']
            if ex: s += 0.35
            elif a['id'] in b['explicit']: s += 0.12
            if b['dom'] == a['dom']: s += 0.03
            ov = len(tset & set(norm(t) for t in b['tags']))
            s += 0.02 * ov
            out.append((s, b['id'], ex))
        out.sort(key=lambda x: -x[0])
        related[a['id']] = [[o[1], round(o[0], 3), 1 if o[2] else 0] for o in out[:5]]

    # domains / tree
    doms = collections.OrderedDict()
    for a in arts:
        doms.setdefault(a['dom'], []).append(a)
    tree = []
    prevnext = {}
    for slug, lst in doms.items():
        name = lst[0]['c']['domain']
        children = {a['c']['path'][1] for a in lst if len(a['c']['path']) == 3}
        overview = None
        subs = collections.OrderedDict()
        leaves = []
        for a in lst:
            p = a['c']['path']
            item = {'id': a['id'], 't': a['c']['title'], 'q': a['q'], 'w': a['words'], 'v': a['verify']}
            if len(p) == 1:
                overview = a['id']; continue
            if len(p) == 2 and p[1] not in children:
                a['sub'] = 'Weitere Themen'
                leaves.append(item); continue
            g = subs.setdefault(p[1], {'name': p[1], 'head': None, 'items': []})
            if len(p) == 2:
                g['head'] = a['id']; item['head'] = 1
                g['items'].insert(0, item)
            else:
                g['items'].append(item)
        sl = list(subs.values())
        if leaves:
            sl.append({'name': 'Weitere Themen', 'head': None, 'items': leaves})
        order = ([overview] if overview else []) + [it['id'] for g in sl for it in g['items']]
        for n, x in enumerate(order):
            prevnext[x] = (order[n - 1] if n > 0 else None, order[n + 1] if n + 1 < len(order) else None)
        for g in sl:
            g['count'] = len(g['items'])
        tree.append({'slug': slug, 'name': name, 'count': len(lst), 'overview': overview, 'subs': sl})
        for a in lst:
            if len(a['c']['path']) == 1: a['sub'] = ''
            elif a['sub'] != 'Weitere Themen': a['sub'] = a['c']['path'][1]

    # index
    index = []
    for a in arts:
        c = a['c']
        index.append({'id': a['id'], 't': c['title'], 'd': a['dom'], 'dn': c['domain'], 'sub': a['sub'],
                      'sum': cut(first_par(a['md']), 220), 'tags': a['tags'], 'h': a['heads'][:14], 'w': a['words'],
                      'st': c['status'], 'q': a['q'], 'stg': a['stages'], 'v': a['verify'],
                      's': 1 if c['tier'] == 'sensitive' else 0, 'src': a['nsrc']})
    json_out('index', {'v': 1, 'built': datetime.date.today().isoformat(), 'syn': syn, 'qlabels': QLABEL, 'items': index})
    json_out('tree', tree)
    json_out('related', related)
    # corpus (markdown for search + file:// fallback)
    json_out('corpus', {a['id']: a['md'] for a in arts})

    # stats
    sdom = []
    tot = collections.Counter(); totq = collections.Counter()
    for slug, lst in doms.items():
        bs = collections.Counter(a['c']['status'] for a in lst)
        bq = collections.Counter(a['q'] for a in lst)
        sens = [a for a in lst if a['c']['tier'] == 'sensitive']
        sdom.append({'slug': slug, 'name': lst[0]['c']['domain'], 'total': len(lst), 'status': dict(bs),
                     'q': [bq.get(k, 0) for k in range(4)], 'words': sum(a['words'] for a in lst),
                     'verify': sum(a['verify'] for a in lst), 'sensitive': len(sens),
                     'sens_open': sum(1 for a in sens if a['q'] < 2)})
        tot.update(bs); totq.update(bq)
    verify_list = [{'id': a['id'], 't': a['c']['title'], 'dn': a['c']['domain'], 'n': a['verify'], 'ctx': a['vctx']} for a in arts if a['verify']]
    sens_list = [{'id': a['id'], 't': a['c']['title'], 'dn': a['c']['domain'], 'q': a['q']} for a in arts if a['c']['tier'] == 'sensitive' and a['q'] < 2]
    def upd(a):
        t = a['mtime']
        if a['fc'] and a['fc'].get('checked'):
            try: t = max(t, datetime.datetime.strptime(a['fc']['checked'], '%Y-%m-%d %H:%M:%S').timestamp())
            except Exception: pass
        return t
    rec = sorted([a for a in arts if a['q'] >= 1], key=lambda a: -upd(a))[:16]
    recent = [{'id': a['id'], 't': a['c']['title'], 'dn': a['c']['domain'], 'q': a['q'],
               'd': datetime.datetime.fromtimestamp(upd(a)).strftime('%Y-%m-%d')} for a in rec]
    json_out('stats', {'built': datetime.date.today().isoformat(), 'total': len(arts), 'status': dict(tot),
                       'q': [totq.get(k, 0) for k in range(4)], 'words': sum(a['words'] for a in arts),
                       'verify': sum(a['verify'] for a in arts), 'domains': sdom, 'verify_list': verify_list,
                       'sens_list': sens_list, 'recent': recent, 'sources': sum(a['nsrc'] for a in arts)})

    # articles
    os.makedirs(ADIR, exist_ok=True)
    for a in arts:
        c = a['c']; d = a['d']
        fc = a['fc']
        rel = [{'id': r[0], 't': byid[r[0]]['c']['title'], 'sc': r[1], 'ex': r[2]} for r in related[a['id']]]
        art = {'id': a['id'], 't': c['title'], 'path': c['path'], 'd': a['dom'], 'dn': c['domain'], 'sub': a['sub'],
               'md': a['md'], 'w': a['words'], 'st': c['status'], 's': 1 if c['tier'] == 'sensitive' else 0,
               'q': a['q'], 'stg': a['stages'], 'v': a['verify'], 'model': d.get('model'), 'created': d.get('created'),
               'rq': (a['d'].get('quality') or a['base'].get('quality')), 'rn': d.get('review_notes') or [],
               'fn': d.get('fix_notes') or [], 'gate': d.get('gate_problems') or [],
               'fc': ({'counts': fc.get('counts', {}), 'tool': fc.get('tool'), 'checked': fc.get('checked'), 'n': len(fc.get('claims', []))} if fc else None),
               'urls': a['urls'][:20], 'fcs': a['fcs'], 'rel': rel,
               'links': {norm(t): byid[x]['id'] for t in [byid[x]['c']['title'] for x in a['explicit']] for x in [resolve(t, a['dom'])] if x},
               'prev': prevnext.get(a['id'], (None, None))[0], 'next': prevnext.get(a['id'], (None, None))[1]}
        with open(os.path.join(ADIR, a['id'] + '.json'), 'w', encoding='utf8') as f:
            json.dump(art, f, ensure_ascii=False, separators=(',', ':'))
    # size report
    tot_b = sum(os.path.getsize(p) for p in glob.glob(os.path.join(WEB, '**', '*'), recursive=True) if os.path.isfile(p))
    print('web/ total MB: %.2f' % (tot_b / 1e6))


def json_out(name, obj):
    os.makedirs(DATA, exist_ok=True)
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(DATA, name + '.json'), 'w', encoding='utf8') as f:
        f.write(s)
    with open(os.path.join(DATA, name + '.js'), 'w', encoding='utf8') as f:
        f.write('window.ALEX=window.ALEX||{};window.ALEX[%s]=%s;' % (json.dumps(name), s))
    print('wrote', name, '%.2f MB' % (len(s.encode('utf8')) / 1e6))


if __name__ == '__main__':
    main()
