"""Build local flashcards from reviewed glossary entries and keyfacts slides.

Sensitive articles are excluded. The output is static data; Leitner state is kept
only in the browser by web/cards.js.
"""
import argparse
import datetime
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def norm(value):
    return re.sub(r'\s+', ' ', str(value or '')).strip().casefold()


def article_map():
    path = ROOT / 'web' / 'data' / 'index.json'
    if not path.exists():
        return {}
    result = {}
    for item in load_json(path).get('items', []):
        result[item['id']] = {'slug': item.get('d', ''), 'domain': item.get('dn', ''), 'sensitive': bool(item.get('s'))}
    return result


def domain_label(slug, articles):
    for item in articles.values():
        if item['slug'] == slug:
            return item['domain']
    return re.sub(r'\s+', ' ', str(slug or '').replace('-', ' ')).strip()


def build(slides_dir, glossary_path, articles):
    cards, seen = [], set()

    def add(card):
        key = (card['kind'], norm(card['question']), norm(card['answer']))
        if key in seen:
            return
        seen.add(key)
        cards.append(card)

    if glossary_path.exists():
        glossary = load_json(glossary_path)
        for item in glossary.get('items', []):
            if not item.get('term') or not item.get('definition'):
                continue
            slug = str(item.get('domain') or '')
            add({'id': 'glossary:' + norm(item['term']), 'kind': 'glossary',
                 'question': item['term'], 'answer': item['definition'],
                 'article': None, 'domain': domain_label(slug, articles), 'domain_slug': slug,
                 'source': item.get('source', '')})
    for path in sorted(slides_dir.glob('*.json')):
        deck = load_json(path)
        article_id = deck.get('id')
        meta = articles.get(article_id)
        if not meta or meta['sensitive']:
            continue
        for si, slide in enumerate(deck.get('slides') or []):
            if slide.get('type') != 'keyfacts':
                continue
            for fi, fact in enumerate(slide.get('facts') or []):
                if not fact.get('label') or fact.get('value') is None:
                    continue
                add({'id': 'slide:%s:%s:%s' % (article_id, si, fi), 'kind': 'keyfacts',
                     'question': str(fact['label']), 'answer': str(fact['value']),
                     'article': article_id, 'domain': meta['domain'], 'domain_slug': meta['slug'],
                     'source_title': deck.get('title') or slide.get('title') or article_id})
    cards.sort(key=lambda c: (c['domain_slug'], c['kind'], norm(c['question'])))
    return cards


def write_data(output_dir, payload):
    output_dir.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    (output_dir / 'cards.json').write_text(raw, encoding='utf-8')
    (output_dir / 'cards.js').write_text('window.ALEX=window.ALEX||{};window.ALEX["cards"]=' + raw + ';', encoding='utf-8')


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--slides-dir', type=Path, default=ROOT / 'web' / 'slides')
    ap.add_argument('--glossary', type=Path, default=ROOT / 'web' / 'data' / 'glossary.json')
    ap.add_argument('--output-dir', type=Path, default=ROOT / 'web' / 'data')
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args(argv)
    try:
        cards = build(args.slides_dir, args.glossary, article_map())
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print('ERROR:', exc, file=sys.stderr)
        return 2
    print('Flashcards: %d Karten (%d Glossar, %d Keyfacts)' %
          (len(cards), sum(c['kind'] == 'glossary' for c in cards), sum(c['kind'] == 'keyfacts' for c in cards)))
    if args.dry_run:
        return 0
    payload = {'v': 1, 'built': datetime.date.today().isoformat(), 'items': cards,
               'notice': 'AI-written cards from reviewed glossary entries and keyfacts slides; not human-verified. Leitner state stays in this browser.'}
    write_data(args.output_dir, payload)
    print('Wrote', args.output_dir / 'cards.json', 'and cards.js')
    return 0


if __name__ == '__main__':
    sys.exit(main())
