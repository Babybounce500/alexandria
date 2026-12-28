"""Build a conservative public glossary from OpenCode Markdown tables.

No entry is public without an explicit review mapping in work/glossary-reviewed.json:
    {"reviews": {"Term": "https://exact/source/url"}}
Only real HTTP(S) sources with tier A/B and English text are accepted.
"""
import argparse
import datetime
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = Path(os.environ.get('ALEX_GLOSSARY_SOURCE') or (ROOT / 'work' / 'glossary-src'))   # set ALEX_GLOSSARY_SOURCE or --source
DEFAULT_REVIEW = ROOT / 'work' / 'glossary-reviewed.json'


def norm_term(value):
    return re.sub(r'\s+', ' ', str(value or '')).strip().casefold()


def english_text(value, min_words=2):
    s = str(value or '').strip()
    if not s or re.search(r'[äöüÄÖÜß]', s) or re.search(
            r'\b(der|die|das|und|mit|von|ist|sind|nicht|gestrichen|belegt|prüfung|quelle|artikel|jahre|den|dem|des|einer|einem|zu|im|am|aus|bei|nach|vor|über|unter|ohne|beleg)\b', s, re.I):
        return False
    return len(re.findall(r'[A-Za-z]{2,}', s)) >= min_words


def parse_table(path):
    entries = []
    for number, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if not line.lstrip().startswith('|'):
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) < 4 or cells[0].casefold() == 'term':
            continue
        if all(re.fullmatch(r':?-{2,}:?', c.replace(' ', '')) for c in cells[:4]):
            continue
        term, definition, source, tier = cells[:4]
        if not term or not definition or not source or not tier:
            continue
        entries.append({'term': term, 'definition': definition, 'url': source,
                        'tier': tier.upper(), 'domain': path.stem, 'line': number})
    return entries


def read_entries(source):
    files = sorted(source.glob('*.md'))
    if not files:
        raise ValueError('No Markdown files in ' + str(source))
    entries = [entry for path in files for entry in parse_table(path)]
    return entries, len(files)


def load_reviews(path):
    if not path.exists():
        return None
    data = json.loads(path.read_text(encoding='utf-8'))
    reviews = data.get('reviews') if isinstance(data, dict) else None
    if not isinstance(reviews, dict):
        raise ValueError('Review file must contain a "reviews" object mapping terms to exact source URLs.')
    return {norm_term(term): str(url).strip() for term, url in reviews.items()}


def build_public(entries, reviews):
    grouped = {}
    for entry in entries:
        grouped.setdefault(norm_term(entry['term']), []).append(entry)
    items, rejected = [], 0
    for key, candidates in grouped.items():
        approved_url = reviews.get(key) if reviews else None
        chosen = None
        for entry in candidates:
            if not approved_url or entry['url'] != approved_url:
                continue
            if entry['tier'] not in ('A', 'B') or not re.match(r'^https?://', entry['url'], re.I):
                continue
            if not english_text(entry['term'], 1) or not english_text(entry['definition']):
                continue
            if len(re.findall(r'\S+', entry['definition'])) > 25:
                continue
            chosen = entry
            break
        if chosen:
            items.append({'term': chosen['term'], 'definition': chosen['definition'],
                          'source': chosen['url'], 'tier': chosen['tier'], 'domain': chosen['domain']})
        rejected += len(candidates) - (1 if chosen else 0)
    items.sort(key=lambda x: norm_term(x['term']))
    return items, rejected


def write_data(output_dir, payload):
    output_dir.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    (output_dir / 'glossary.json').write_text(raw, encoding='utf-8')
    (output_dir / 'glossary.js').write_text('window.ALEX=window.ALEX||{};window.ALEX["glossary"]=' + raw + ';', encoding='utf-8')


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source', type=Path, default=DEFAULT_SOURCE)
    ap.add_argument('--review-file', type=Path, default=default_review())
    ap.add_argument('--output-dir', type=Path, default=ROOT / 'web' / 'data')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--report', type=Path)
    args = ap.parse_args(argv)
    try:
        entries, file_count = read_entries(args.source)
        reviews = load_reviews(args.review_file)
        items, rejected = build_public(entries, reviews)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print('ERROR:', exc, file=sys.stderr)
        return 2
    verify = sum(1 for e in entries if e['url'].upper() == '[VERIFY]')
    print('Glossar: %d Dateien, %d Zeilen, %d [VERIFY], %d deduplizierte Terme, %d freigegeben' %
          (file_count, len(entries), verify, len({norm_term(e['term']) for e in entries}), len(items)))
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps({'entries': entries, 'reviews': reviews or {}, 'public': items}, ensure_ascii=False, indent=1), encoding='utf-8')
    if args.dry_run:
        return 0
    if reviews is None:
        print('ERROR: No review file; refusing to publish unreviewed glossary entries.', file=sys.stderr)
        return 2
    payload = {'v': 1, 'built': datetime.date.today().isoformat(), 'items': items,
               'excluded': rejected, 'notice': 'AI-written glossary; reviewed source mapping, not human-verified.'}
    write_data(args.output_dir, payload)
    print('Wrote', args.output_dir / 'glossary.json', 'and glossary.js;', len(items), 'reviewed entries')
    return 0


def default_review():
    return DEFAULT_REVIEW


if __name__ == '__main__':
    sys.exit(main())
