"""Create static learning-path data from web/data/graph.json.

Paths are machine-generated until their IDs are listed in work/paths-reviewed.json:
    {"paths": ["p01", "p02"]}
No article or catalog file is modified.
"""
import argparse
import datetime
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write_data(output_dir, payload):
    output_dir.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    (output_dir / 'paths.json').write_text(raw, encoding='utf-8')
    (output_dir / 'paths.js').write_text('window.ALEX=window.ALEX||{};window.ALEX["paths"]=' + raw + ';', encoding='utf-8')


def build(graph, reviewed):
    nodes = {n[0]: n for n in graph.get('nodes', []) if isinstance(n, list) and len(n) >= 3}
    domains = graph.get('domains') or []
    items, skipped = [], 0
    for path in graph.get('paths') or []:
        ids = path.get('steps') or []
        if len(ids) < 2 or len(set(ids)) != len(ids) or any(x not in nodes for x in ids):
            skipped += 1
            continue
        steps = []
        for article_id in ids:
            node = nodes[article_id]
            domain = domains[node[2]] if 0 <= node[2] < len(domains) else {}
            steps.append({'id': article_id, 'title': node[1], 'domain': domain.get('n', '')})
        path_id = str(path.get('id') or 'path-' + str(len(items) + 1))
        items.append({
            'id': path_id,
            'title': path.get('t') or steps[0]['title'] + ' → ' + steps[-1]['title'],
            'description': 'A machine-generated route through related articles. Human review is required before it is considered curated.',
            'articles': ids,
            'steps': steps,
            'reviewed': path_id in reviewed
        })
    return items, skipped


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--graph', type=Path, default=ROOT / 'web' / 'data' / 'graph.json')
    ap.add_argument('--review-file', type=Path, default=ROOT / 'work' / 'paths-reviewed.json')
    ap.add_argument('--output-dir', type=Path, default=ROOT / 'web' / 'data')
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args(argv)
    try:
        graph = load_json(args.graph)
        reviewed = set()
        if args.review_file.exists():
            review = load_json(args.review_file)
            if not isinstance(review.get('paths'), list):
                raise ValueError('Review file must contain a "paths" array.')
            reviewed = {str(x) for x in review['paths']}
        items, skipped = build(graph, reviewed)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print('ERROR:', exc, file=sys.stderr)
        return 2
    print('Lernpfade: %d gueltig, %d uebersprungen, %d menschlich gesichtet' % (len(items), skipped, sum(x['reviewed'] for x in items)))
    if args.dry_run:
        return 0
    payload = {'v': 1, 'built': datetime.date.today().isoformat(),
               'notice': 'Machine-generated paths; human review required. Reading progress stays in this browser.',
               'items': items}
    write_data(args.output_dir, payload)
    print('Wrote', args.output_dir / 'paths.json', 'and paths.js')
    return 0


if __name__ == '__main__':
    sys.exit(main())
