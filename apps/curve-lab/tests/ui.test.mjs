import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dist = path.join(root, 'dist');

test('all article builds are self-contained, CSP-restricted and under 90 KB', async () => {
  const files = (await readdir(dist)).filter(name => name.endsWith('.html'));
  assert.equal(files.length, 9);
  for (const file of files) {
    const fullPath = path.join(dist, file);
    const html = await readFile(fullPath, 'utf8');
    const bytes = (await stat(fullPath)).size;
    assert.ok(bytes < 90 * 1024, `${file} is ${bytes} bytes`);
    assert.match(html, /default-src 'none'/);
    assert.match(html, /script-src 'unsafe-inline'/);
    assert.match(html, /id="plot"/);
    assert.match(html, /aria-live="polite"/);
    assert.doesNotMatch(html, /<script[^>]+src=/i);
    assert.doesNotMatch(html, /\.innerHTML\b|\beval\s*\(|new Function/i);
    assert.match(html, /https:\/\/babybounce500\.github\.io\/alexandria\/#\/a\//);
  }
});
