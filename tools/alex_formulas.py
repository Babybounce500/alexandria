#!/usr/bin/env python3
"""Formula Library: validate the source JSON and write web/data/formulas.json (+ formulas.js as file:// fallback).

Source: <ALEX_FORMULA_IMPORT or ../formeln-import>/formulas-en-curated.json if it exists, else formulas-en.json.
Rules: skip cards with drop:true, remove 'issue' fields, strip $$...$$ delimiters from formulas,
normalise tests (answer letter + text), keep optional curated fields (summary, variables, tags, related, status).
Only the standard library is used. Usage: py -3 tools/alex_formulas.py [--src FILE] [--check]
"""
import json, os, re, sys, argparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMP = os.environ.get('ALEX_FORMULA_IMPORT') or os.path.join(os.path.dirname(ROOT), 'formeln-import')   # maintainer's import folder, optional
OUT = os.path.join(ROOT, 'web', 'data')
DIFF = ('easy', 'medium', 'hard')


def strip_delims(s):
    """Return (text, is_tex). $$..$$ / $..$ delimiters are removed; trailing text after $$..$$ becomes \\text{}."""
    s = s.strip()
    m = re.fullmatch(r'\$\$(.*?)\$\$\s*(.*)', s, re.S)
    if m:
        inner, rest = m.group(1).strip(), m.group(2).strip()
        if rest:
            rest = re.sub(r'([{}\\#$%&_^~])', lambda x: '\\' + x.group(1) if x.group(1) in '{}#$%&_' else ' ', rest)
            inner += r'\quad\text{' + rest + '}'
        return inner, True
    m = re.fullmatch(r'\$(.*)\$', s, re.S)
    if m:
        return m.group(1).strip(), True
    # undelimited but clearly LaTeX (backslash command or braces in sub/superscripts)
    if re.search(r'\\[a-zA-Z]+|[\^_]\{', s):
        return s, True
    return s, False


def clean_card(c, errs):
    cid = c.get('id')
    out = {'id': cid}
    for k in ('subject', 'subject_label', 'category', 'title', 'explanation'):
        v = c.get(k)
        if not isinstance(v, str) or not v.strip():
            errs.append('card %s: missing %s' % (cid, k))
            v = ''
        out[k] = v.strip()
    d = c.get('difficulty')
    if d not in DIFF:
        errs.append('card %s: bad difficulty %r' % (cid, d))
        d = 'medium'
    out['difficulty'] = d
    fl = []
    for f in c.get('formulas') or []:
        if not isinstance(f, str):
            continue
        t, tex = strip_delims(f)
        if t:
            fl.append({'t': t, 'tex': tex})  # tex=False: plain text, shown as text
    out['formulas'] = fl
    svg = c.get('svg') or ''
    out['svg'] = svg.strip() if isinstance(svg, str) else ''
    out['examples'] = [{'title': str(e.get('title', '')).strip(), 'text': str(e.get('text', '')).strip(), 'calc': str(e.get('calc', '')).strip()}
                       for e in (c.get('examples') or []) if isinstance(e, dict)]
    tests = []
    for t in c.get('tests') or []:
        opts = [str(o) for o in (t.get('options') or [])]
        ans = str(t.get('answer', ''))
        m = re.search(r'\b([A-F])\)', ans)
        idx = -1
        if m:
            idx = ord(m.group(1)) - 65
        if not (0 <= idx < len(opts)):
            # fall back: match option text
            for i, o in enumerate(opts):
                if o and o in ans:
                    idx = i
                    break
        if idx < 0 or idx >= len(opts):
            errs.append('card %s: cannot resolve answer %r' % (cid, ans[:50]))
            continue
        tests.append({'q': str(t.get('q', '')).strip(), 'options': [re.sub(r'^[A-F]\)\s*', '', o) for o in opts],
                      'answer': idx, 'solution': str(t.get('solution', '')).strip()})
    out['tests'] = tests
    # optional curated fields
    if isinstance(c.get('summary'), str) and c['summary'].strip():
        out['summary'] = c['summary'].strip()
    vs = [{'symbol': str(v.get('symbol', '')), 'meaning': str(v.get('meaning', '')), 'unit': str(v.get('unit', ''))}
          for v in (c.get('variables') or []) if isinstance(v, dict) and v.get('symbol')]
    if vs:
        out['variables'] = vs
    if isinstance(c.get('tags'), list):
        out['tags'] = [str(t) for t in c['tags'] if str(t).strip()]
    if isinstance(c.get('related'), list):
        out['related'] = [r for r in c['related'] if isinstance(r, (int, str))]
    if c.get('status') in ('checked', 'fixed', 'unsure'):
        out['status'] = c['status']
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src')
    ap.add_argument('--check', action='store_true', help='validate only, write nothing')
    a = ap.parse_args()
    cur = os.path.join(IMP, 'formulas-en-curated.json')
    src = a.src or (cur if os.path.exists(cur) else os.path.join(IMP, 'formulas-en.json'))
    with open(src, encoding='utf-8') as f:
        data = json.load(f)
    if isinstance(data, dict):
        data = data.get('cards') or data.get('formulas') or []
    errs, cards, dropped = [], [], 0
    for c in data:
        if c.get('drop'):
            dropped += 1
            continue
        cards.append(clean_card(c, errs))
    ids = [c['id'] for c in cards]
    if len(set(ids)) != len(ids):
        errs.append('duplicate ids')
    idset = set(ids)
    for c in cards:
        if 'related' in c:
            c['related'] = [r for r in c['related'] if r in idset and r != c['id']]
        if not c['formulas']:
            errs.append('card %s: no formulas' % c['id'])
    subj = {}
    for c in cards:
        subj.setdefault(c['subject'], c['subject_label'])
    doc = {'version': 1, 'source': os.path.basename(src), 'count': len(cards),
           'subjects': [{'id': k, 'label': v} for k, v in sorted(subj.items(), key=lambda x: x[1])], 'cards': cards}
    print('source: %s | cards: %d | dropped: %d | subjects: %d | with svg: %d | tests: %d' % (
        os.path.basename(src), len(cards), dropped, len(subj), sum(1 for c in cards if c['svg']), sum(len(c['tests']) for c in cards)))
    for e in errs:
        print('  WARN', e)
    if a.check:
        return 1 if errs else 0
    os.makedirs(OUT, exist_ok=True)
    js = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(OUT, 'formulas.json'), 'w', encoding='utf-8') as f:
        f.write(js)
    with open(os.path.join(OUT, 'formulas.js'), 'w', encoding='utf-8') as f:
        f.write('window.ALEX=window.ALEX||{};window.ALEX["formulas"]=' + js + ';\n')
    print('written web/data/formulas.json + formulas.js (%.0f KB)' % (len(js.encode()) / 1024))
    return 0


if __name__ == '__main__':
    sys.exit(main())
