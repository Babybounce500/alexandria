import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const appTemplate = await readFile(path.join(root, 'app.html'), 'utf8');
const engine = await readFile(path.join(root, 'engine.js'), 'utf8');
const configDir = path.join(root, 'configs');
const configFiles = (await readdir(configDir)).filter(file => file.endsWith('.json')).sort();
const configs = await Promise.all(configFiles.map(async file => JSON.parse(await readFile(path.join(configDir, file), 'utf8'))));

const siteRootFlag = process.argv.indexOf('--site-root');
const siteRoot = siteRootFlag >= 0 ? path.resolve(process.argv[siteRootFlag + 1] ?? '.') : null;
const outputDir = siteRoot
  ? path.join(siteRoot, 'web', 'code', 'apps')
  : path.join(root, 'dist');
const galleryPath = siteRoot
  ? path.join(siteRoot, 'web', 'code', 'index.html')
  : path.join(root, '..', 'index.html');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function makeGallery(items, integrated) {
  const appPrefix = integrated ? 'apps/' : 'curve-lab/dist/';
  const entries = items.map(config => {
    const href = `${appPrefix}${config.articleId}.html`;
    const article = `https://babybounce500.github.io/alexandria/#/a/${encodeURIComponent(config.articleId)}`;
    return `<li class="entry"><div><p class="micro">CURVE LAB · ${escapeHtml(config.domain)}</p><h2><a href="${escapeHtml(href)}">${escapeHtml(config.title)}</a></h2><p>${escapeHtml(config.purpose)}</p><a class="article" href="${escapeHtml(article)}">Open the source article</a></div><a class="open" href="${escapeHtml(href)}" aria-label="Open ${escapeHtml(config.title)} lab">Open lab</a></li>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
  <meta name="description" content="Interactive, source-grounded learning apps for Alexandria encyclopedia articles.">
  <title>Alexandria Code · Curve Lab</title>
  <style>
    :root{color-scheme:dark;--bg:#0b1320;--deep:#070d15;--panel:#111c2e;--line:#2a3d5c;--text:#dfeaff;--muted:#a3bbd9;--accent:#4fe3d0;--green:#8be04e;--focus:#ffd83d;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
    @media(prefers-color-scheme:light){:root{color-scheme:light;--bg:#f2f6fb;--deep:#e4ebf5;--panel:#fff;--line:#b9c7dc;--text:#132036;--muted:#46566f;--accent:#00756a;--green:#3f7d00;--focus:#8a5a00}}
    *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text)}a{color:var(--accent)}:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
    .wrap{width:min(1040px,calc(100% - 2rem));margin:auto}.top{border-bottom:1px solid var(--line);background:var(--deep)}.top-in{display:flex;align-items:center;justify-content:space-between;min-height:64px;gap:1rem}
    .brand{color:var(--text);font-weight:800;letter-spacing:.08em;text-decoration:none;text-transform:uppercase}.brand b{color:var(--accent)}
    header.main{padding:clamp(2rem,7vw,5rem) 0 2rem}.eyebrow{color:var(--accent);font-size:.72rem;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
    h1{margin:.4rem 0;color:var(--accent);font-size:clamp(2.2rem,7vw,4.5rem);line-height:1.05}header.main p{max-width:65ch;color:var(--muted);font-size:1.1rem}
    .entry-list{display:grid;gap:.75rem;padding:0 0 3rem;margin:0;list-style:none}.entry{display:flex;justify-content:space-between;align-items:center;gap:1.2rem;padding:1rem;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
    .entry h2{margin:.15rem 0 .35rem;font-size:1.15rem}.entry h2 a{text-decoration:none;color:var(--text)}.entry p{margin:.2rem 0;color:var(--muted)}.micro{font-size:.68rem!important;font-weight:800;letter-spacing:.12em;color:var(--green)!important}
    .article{display:inline-block;margin-top:.35rem;font-size:.82rem}.open{flex:none;padding:.6rem .8rem;border:1px solid var(--accent);border-radius:9px;text-decoration:none;font-weight:700}
    footer{padding:1rem 0 2rem;border-top:1px solid var(--line);color:var(--muted);font-size:.8rem}footer p{margin:.3rem 0}
    @media(max-width:520px){.entry{align-items:flex-start;flex-direction:column}.open{width:100%;text-align:center}}
  </style>
</head>
<body>
  <div class="top"><div class="wrap top-in"><a class="brand" href="https://babybounce500.github.io/alexandria/"><b>A</b> Alexandria · Code</a><a href="https://babybounce500.github.io/alexandria/">Encyclopedia home</a></div></div>
  <main class="wrap">
    <header class="main"><p class="eyebrow">Interactive learning · Curve Lab</p><h1>Alexandria Code</h1><p>Small mathematical instruments grounded in Alexandria articles. Adjust a parameter, inspect the result, and follow each claim back to its source.</p></header>
    <ul class="entry-list">${entries}</ul>
  </main>
  <footer><div class="wrap"><p>Article excerpts: Alexandria, CC BY-SA 4.0.</p><p>Interactive code is educational and is not professional advice.</p><p>License: to be set by the owner.</p></div></footer>
</body>
</html>`;
}

await mkdir(outputDir, { recursive: true });
for (const config of configs) {
  if (!config.articleId || !config.source?.length || !config.module) {
    throw new Error(`Invalid app config: ${config.title ?? 'untitled'}`);
  }
  const configJson = JSON.stringify(config).replace(/</g, '\\u003c');
  const html = appTemplate
    .replace('<script type="application/json" id="cfg">{"articleId":"__ARTICLE_ID__"}</script>', `<script type="application/json" id="cfg">${configJson}</script>`)
    .replace('/*__ENGINE__*/', engine);
  if (html.includes('__ARTICLE_ID__') || html.includes('/*__ENGINE__*/')) {
    throw new Error(`Template placeholders were not replaced for ${config.articleId}`);
  }
  const outputPath = path.join(outputDir, `${config.articleId}.html`);
  await writeFile(outputPath, html, 'utf8');
  const bytes = Buffer.byteLength(html);
  if (bytes >= 90 * 1024) throw new Error(`${config.articleId}.html exceeds 90 KB (${bytes} bytes)`);
  console.log(`Built ${path.basename(outputPath)} (${bytes} bytes)`);
}
await mkdir(path.dirname(galleryPath), { recursive: true });
await writeFile(galleryPath, makeGallery(configs, Boolean(siteRoot)), 'utf8');
console.log(`Built gallery at ${path.relative(process.cwd(), galleryPath)}`);
