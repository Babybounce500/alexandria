#!/usr/bin/env python3
"""Kürzt zu lange keyfacts-Werte (web/slides/*.json) mit einem Sprachmodell.

Der Wert wird auf eine kurze Kernaussage (max. 32 Zeichen) verdichtet, Sprache und
Bedeutung bleiben erhalten. Die Vollfassung wandert nach 'full' (nicht gerendert).
Labels, Folientypen und alle anderen Felder bleiben unverändert.

Rate-Limit-freundlich: eine Anfrage gleichzeitig, bei HTTP 429 lange Wartezeit.
Jedes Ergebnis wird sofort in work/keyfacts-cache.jsonl gespeichert, ein Neustart
macht dort weiter, wo der letzte Lauf aufgehört hat.

Schlüssel und Endpunkt wie in alex_run.py: ALEX_API_KEY / ALEX_KEY_FILE, sonst der
Maintainer-Token; Endpunkt ALEX_URL, Modell ALEX_MODEL. Der Schlüssel wird nie ausgegeben.

Aufruf:
  python tools/rewrite_keyfacts.py --limit 10     # Probelauf, schreibt nur Cache, keine Folien
  python tools/rewrite_keyfacts.py --apply        # schreibt alle fertigen Ergebnisse in die Folien
"""
import json, os, pathlib, re, sys, threading, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web'))
WORK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work'))
SLIDES = os.path.join(ROOT, 'slides')
CACHE = os.path.join(WORK, 'keyfacts-cache.jsonl')
URL = os.environ.get('ALEX_URL', 'https://glow-up-gemini.replit.app/v1/chat/completions')
MODEL = os.environ.get('ALEX_MODEL', 'nvidia/nemotron-3.5-super-vl-120b-a12b')
LEGACY_TOKEN = pathlib.Path.home() / '.opencode-proxy/token.txt'
MAX_LEN = 40
TARGET = 32
FILLER = {'in', 'of', 'the', 'a', 'an', 'to', 'and', 'with', 'from', 'by', 'for', 'on', 'at',
          'that', 'which', 'who', 'is', 'are', 'was', 'were', 'be', 'its', 'their', 'his', 'her',
          'it', 'as', 'or'}


def key():
    k = os.environ.get('ALEX_API_KEY', '').strip()
    if k:
        return k
    kf = os.environ.get('ALEX_KEY_FILE', '').strip()
    if kf:
        return pathlib.Path(kf).expanduser().read_text(encoding='utf-8').strip()
    if LEGACY_TOKEN.is_file():
        return LEGACY_TOKEN.read_text(encoding='utf-8').strip()
    sys.exit('Kein Schlüssel gefunden (ALEX_API_KEY, ALEX_KEY_FILE oder Maintainer-Token).')


def ask(text, label, api_key):
    prompt = (
        'Shorten this key fact for a slide card. Rules: at most %d characters; keep the same '
        'language and the core meaning; a short noun phrase or a value (number, year, name) '
        'works best; no quotes, no trailing punctuation, no sentence. Output only the phrase.\n\n'
        'Label: %s\nFact: %s' % (TARGET, label, text))
    body = json.dumps({'model': MODEL, 'messages': [{'role': 'user', 'content': prompt}],
                       'max_tokens': 200, 'temperature': 0.2, 'chat_template_kwargs': {'enable_thinking': False}}).encode('utf-8')
    req = urllib.request.Request(URL, data=body, headers={'Content-Type': 'application/json',
                                 'Authorization': 'Bearer ' + api_key})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                d = json.loads(r.read().decode('utf-8'))
            content = d['choices'][0]['message'].get('content')
            if not content:
                time.sleep(3)
                continue
            return content.strip()
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(30 * (attempt + 1))      # Rate-Limit: lange warten
            else:
                time.sleep(3 + attempt * 3)
        except (urllib.error.URLError, KeyError, ValueError):
            time.sleep(3 + attempt * 3)
    return None


def clean(out):
    if not out:
        return ''
    t = out.strip().splitlines()[0].strip().strip('"\'“”„').strip()
    return re.sub(r'[.;:!?]+$', '', t).strip()


def ok(new):
    if not new or len(new) < 3 or len(new) > MAX_LEN:
        return False
    if new.split(' ')[-1].lower().strip(',;:') in FILLER:
        return False
    return bool(re.search(r'[A-Za-z0-9]', new))


def fallback(t):
    words = t.strip().rstrip('…').split(' ')
    acc = ''
    for w in words:
        cand = (acc + ' ' + w).strip()
        if len(cand) > TARGET:
            break
        acc = cand
    while ' ' in acc and acc.split(' ')[-1].lower().strip(',;:') in FILLER:
        acc = acc.rsplit(' ', 1)[0]
    return acc[:1].upper() + acc[1:]


def jobs():
    res = []
    for f in sorted(os.listdir(SLIDES)):
        if not f.endswith('.json'):
            continue
        data = json.load(open(os.path.join(SLIDES, f), encoding='utf-8'))
        for si, s in enumerate(data.get('slides', [])):
            if s.get('type') != 'keyfacts':
                continue
            for fi, fa in enumerate(s.get('facts') or []):
                if len(str(fa.get('value', ''))) > MAX_LEN:
                    res.append((f, si, fi, str(fa['value']), str(fa.get('label', ''))))
    return res


def load_cache():
    c = {}
    if os.path.isfile(CACHE):
        for line in open(CACHE, encoding='utf-8'):
            try:
                r = json.loads(line)
                c[(r['f'], r['si'], r['fi'])] = r
            except ValueError:
                pass
    return c


def lane_keys():
    # Vier Schlüssel aus getrennten Dateien (je eine Datei = ein Schlüssel), außerhalb des Repos.
    files = os.environ.get('ALEX_LANE_FILES', '').split(';') if os.environ.get('ALEX_LANE_FILES') else [
        'E:/0-SZM/SZM-MARKETING/nvidia-lanes/lane%d.txt' % i for i in range(1, 5)]
    keys = [pathlib.Path(f).read_text(encoding='utf-8').strip() for f in files if pathlib.Path(f).is_file()]
    return keys or [key()]


def main(argv):
    apply = '--apply' in argv
    limit = int(argv[argv.index('--limit') + 1]) if '--limit' in argv else None
    os.makedirs(WORK, exist_ok=True)
    cache = load_cache()
    items = jobs()
    if limit:
        items = items[:limit]
    todo = [it for it in items if (it[0], it[1], it[2]) not in cache]
    print('Gesamt: %d | schon im Cache: %d | offen: %d' % (len(items), len(items) - len(todo), len(todo)))

    if todo and not apply:
        lanes = lane_keys()
        print('Lanes: %d (je ein Schlüssel)' % len(lanes))
        lock = threading.Lock()
        cf = open(CACHE, 'a', encoding='utf-8')

        def work(args):
            n, (f, si, fi, v, label) = args
            k = lanes[n % len(lanes)]
            out = clean(ask(v, label, k))
            src = 'llm'
            if not ok(out):
                out = clean(ask(v, label, k))
                if not ok(out):
                    out, src = fallback(v), 'fallback'
            r = {'f': f, 'si': si, 'fi': fi, 'v': v, 'new': out, 'src': src}
            with lock:
                cache[(f, si, fi)] = r
                cf.write(json.dumps(r, ensure_ascii=False) + '\n')
                cf.flush()
            return n

        done = 0
        with ThreadPoolExecutor(max_workers=len(lanes)) as ex:
            for _ in ex.map(work, enumerate(todo)):
                done += 1
                if done % 25 == 0:
                    print('  %d/%d erledigt' % (done, len(todo)), flush=True)
        cf.close()

    if not apply:
        goods = [r for r in cache.values() if r['src'] == 'llm']
        print('Cache: %d Ergebnisse, davon KI %d, Fallback %d' % (
            len(cache), len(goods), len(cache) - len(goods)))
        print('\nBeispiele:')
        for r in list(goods)[:15]:
            print('  %s\n      -> %s' % (r['v'][:90], r['new']))
        print('\n(Nur Cache geschrieben, keine Folien verändert. Mit --apply übernehmen.)')
        return 0

    # --apply: nur Ergebnisse übernehmen, die gültig sind
    by_file = {}
    for r in cache.values():
        if not ok(r['new']):
            continue
        by_file.setdefault(r['f'], []).append(r)
    changed = 0
    for f, rows in by_file.items():
        path = os.path.join(SLIDES, f)
        data = json.load(open(path, encoding='utf-8'))
        for r in rows:
            fa = data['slides'][r['si']]['facts'][r['fi']]
            if len(str(fa.get('value', ''))) <= MAX_LEN:
                continue
            fa['full'] = r['v']
            fa['value'] = r['new']
            changed += 1
        with open(path, 'w', encoding='utf-8', newline='\n') as fh:
            json.dump(data, fh, ensure_ascii=False)
            fh.write('\n')
    print('geschrieben: %d Werte in %d Dateien' % (changed, len(by_file)))

    long_left = 0
    bad = 0
    for f in sorted(os.listdir(SLIDES)):
        if not f.endswith('.json'):
            continue
        data = json.load(open(os.path.join(SLIDES, f), encoding='utf-8'))
        for s in data.get('slides', []):
            if s.get('type') != 'keyfacts':
                continue
            for fa in s.get('facts') or []:
                v = str(fa.get('value', ''))
                if len(v) > MAX_LEN:
                    long_left += 1
                if 'full' in fa and not ok(v):
                    bad += 1
    print('VALIDIERUNG: Werte > %d Zeichen übrig: %d | ungültige Kürzungen: %d' % (MAX_LEN, long_left, bad))
    fb = sum(1 for r in cache.values() if r['src'] == 'fallback')
    print('davon mechanisch (ohne KI): %d' % fb)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
