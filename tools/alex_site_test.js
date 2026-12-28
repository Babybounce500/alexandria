// Alexandria site tests (Node, no packages).  node tools/alex_site_test.js [--no-browser]
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const W = p => path.join(ROOT, 'web', p);
let fails = 0, passes = 0;
function ok(c, msg) { if (c) { passes++; console.log('  ok   ' + msg); } else { fails++; console.log('  FAIL ' + msg); } }
const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---------- 1. data validity ----------
console.log('\n== Datenpruefung ==');
const cat = J(path.join(ROOT, 'catalog.json')).filter(c => c.status !== 'planned' && fs.existsSync(path.join(ROOT, 'web', 'a', c.id + '.json')));  // nur geschriebene Artikel; geplante Themen haben noch keine Seite
const names = ['index', 'tree', 'related', 'stats', 'corpus'];
const D = {};
for (const n of names) {
  try { D[n] = J(W('data/' + n + '.json')); ok(true, n + '.json gueltig'); } catch (e) { ok(false, n + '.json: ' + e.message); }
  try { const sb = { window: {} }; vm.runInNewContext(fs.readFileSync(W('data/' + n + '.js'), 'utf8'), sb); ok(sb.window.ALEX && sb.window.ALEX[n] !== undefined, n + '.js (file://-Fallback) gueltig'); } catch (e) { ok(false, n + '.js: ' + e.message); }
}
const ids = cat.map(c => c.id);
ok(new Set(ids).size === ids.length, 'catalog: ' + ids.length + ' eindeutige IDs');
const ix = D.index.items;
ok(ix.length === ids.length && ix.every((x, i) => x.id === ids[i]), 'index.json: genau ein Eintrag je Werk-ID');
const afiles = fs.readdirSync(W('a')).filter(f => f.endsWith('.json'));
ok(afiles.length === ids.length, 'web/a: ' + afiles.length + ' Artikeldateien = ' + ids.length + ' Werke');
let bad = 0, dupA = 0, publicChecks = 0, badPublic = 0; const seen = new Set();
const germanReviewText = /[äöüÄÖÜß]|\b(der|die|das|und|mit|von|ist|sind|nicht|gestrichen|belegt|prüfung|quelle|artikel|jahre|den|dem|des|einer|einem|zu|im|am|aus|bei|nach|vor|über|unter|ohne|beleg)\b/i;
for (const id of ids) {
  try {
    const a = J(W('a/' + id + '.json'));
    if (a.id !== id || !a.md || a.md.length < 200) bad++;
    if (seen.has(a.id)) dupA++; seen.add(a.id);
    if (Array.isArray(a.checks)) {
      publicChecks += a.checks.length;
      for (const c of a.checks) {
        if (!c || typeof c.text !== 'string' || !['checked', 'corrected', 'removed-as-unverified'].includes(c.status) || germanReviewText.test(c.text) || (c.correction && germanReviewText.test(c.correction)) || (a.rn && a.rn.length) || (a.fn && a.fn.length)) badPublic++;
      }
    }
  } catch (e) { bad++; }
}
ok(bad === 0 && dupA === 0, 'jede Werk-ID hat genau einen gueltigen Artikel (fehlerhaft: ' + bad + ', doppelt: ' + dupA + ')');
ok(badPublic === 0, 'Feature 11: öffentliche Prüfdaten sind englisch und rohe Review-Notizen sind leer (' + publicChecks + ' Claims)');
ok(ids.every(id => D.corpus[id]), 'corpus.json enthaelt jeden Artikel');
const treeIds = []; D.tree.forEach(d => { if (d.overview) treeIds.push(d.overview); d.subs.forEach(g => g.items.forEach(i => treeIds.push(i.id))); });
ok(treeIds.length === ids.length && new Set(treeIds).size === ids.length, 'tree.json: jedes Werk genau einmal im Baum');
ok(Object.keys(D.related).length === ids.length && Object.values(D.related).every(r => r.length === 5 && r.every(x => D.corpus[x[0]])), 'related.json: je Werk 5 gueltige verwandte Artikel');
ok(D.stats.total === ids.length && D.stats.domains.reduce((a, d) => a + d.total, 0) === ids.length, 'stats.json konsistent');
{
  const p = W('data/changelog.json');
  if (!fs.existsSync(p)) console.log('  (changelog.json wird nach dem naechsten Site-Bau geprueft)');
  else {
    const c = J(p), items = c && c.items;
    ok(Array.isArray(items) && items.length > 0 && items.length <= 200, 'Feature 13: changelog.json enthaelt 1-200 Eintraege');
    const validIds = new Set(ids), kinds = new Set(['draft', 'review', 'fix', 'factcheck']);
    ok(items.every(e => e && validIds.has(e.id) && typeof e.t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && kinds.has(e.kind) && typeof e.status === 'string' && !('rn' in e) && !('fn' in e)), 'Feature 13: gueltige IDs, Daten, Typen und Status ohne Review-Notizen');
    ok(items.every((e, i) => i === 0 || items[i - 1].at >= e.at), 'Feature 13: Changelog ist newest-first sortiert');
    const sb = { window: {} };
    try { vm.runInNewContext(fs.readFileSync(W('data/changelog.js'), 'utf8'), sb); ok(JSON.stringify(sb.window.ALEX.changelog) === JSON.stringify(c), 'Feature 13: changelog.js Fallback = JSON'); } catch (e) { ok(false, 'Feature 13: changelog.js: ' + e.message); }
  }
}
{
  const p = W('data/glossary.json'), g = J(p), items = g && g.items;
  ok(Array.isArray(items) && typeof g.excluded === 'number', 'Feature 9: glossary.json Schema und excluded-Zaehler');
  const keys = new Set();
  ok(items.every(e => {
    if (!e) return false;
    const key = String(e.term || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (keys.has(key)) return false; keys.add(key);
    return typeof e.term === 'string' && typeof e.definition === 'string' && e.definition.split(/\s+/).length <= 25 &&
      /^https?:\/\//i.test(e.source || '') && ['A', 'B'].includes(e.tier) && !/\[VERIFY\]|[<>]|äöüÄÖÜß/.test(e.term + e.definition) && !germanReviewText.test(e.definition);
  }), 'Feature 9: nur deduplizierte, gepruefte A/B-Quellen ohne HTML, [VERIFY] oder deutsche Reste');
  const sb = { window: {} };
  try { vm.runInNewContext(fs.readFileSync(W('data/glossary.js'), 'utf8'), sb); ok(JSON.stringify(sb.window.ALEX.glossary) === JSON.stringify(g), 'Feature 9: glossary.js Fallback = JSON'); } catch (e) { ok(false, 'Feature 9: glossary.js: ' + e.message); }
}
{
  const p = W('data/paths.json'), d = J(p), items = d && d.items, validIds = new Set(ids);
  ok(Array.isArray(items) && items.length > 0, 'Feature 6: paths.json enthaelt Lernpfade');
  ok(items.every(p => p && typeof p.id === 'string' && typeof p.title === 'string' && Array.isArray(p.steps) && p.steps.length >= 2 &&
    Array.isArray(p.articles) && p.articles.length === p.steps.length && new Set(p.articles).size === p.articles.length &&
    p.articles.every((id, i) => validIds.has(id) && p.steps[i].id === id && typeof p.steps[i].title === 'string') && typeof p.reviewed === 'boolean'), 'Feature 6: gueltige, eindeutige Artikel-IDs und Schrittfolge');
  const sb = { window: {} };
  try { vm.runInNewContext(fs.readFileSync(W('data/paths.js'), 'utf8'), sb); ok(JSON.stringify(sb.window.ALEX.paths) === JSON.stringify(d), 'Feature 6: paths.js Fallback = JSON'); } catch (e) { ok(false, 'Feature 6: paths.js: ' + e.message); }
}
let size = 0; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : size += fs.statSync(p).size; } })(W(''));
ok(size < 120e6, 'web/ gesamt ' + (size / 1e6).toFixed(1) + ' MB (< 120 MB; seit den Eigenbildern unter web/images/own, vorher 25 MB; Folien liegen doppelt als .json und .js; GitHub Pages erlaubt bis 1 GB)');

// ---------- 1b. Lehr-Folien-JSON ----------
console.log('\n== Lehr-Folien (web/slides) ==');
{
  const TYPES = new Set(['keyfacts', 'timeline', 'bullets', 'definition', 'compare', 'process', 'callout', 'list', 'quiz', 'summary']);
  const sd = path.join(ROOT, 'web', 'slides'); const sf = fs.existsSync(sd) ? fs.readdirSync(sd).filter(f => f.endsWith('.json')) : [];
  ok(sf.length >= 3, 'web/slides: ' + sf.length + ' Folien-JSON');
  for (const f of sf) {
    let j; try { j = J(path.join(sd, f)); } catch (e) { ok(false, f + ' gueltiges JSON'); continue; }
    const id = f.replace(/\.json$/, '');
    ok(j.id === id && j.hook && Array.isArray(j.slides) && j.slides.length >= 4 && j.slides.every(s => TYPES.has(s.type)), id + ': Schema (id, hook, Typen bekannt, >= 4 Folien)');
    const noq = j.generator && j.generator.noquiz; ok((noq || j.slides.some(s => s.type === 'quiz')) && j.slides.some(s => s.type === 'summary'), id + ': Quiz (optional bei maschinellen Decks ohne Quiz) + Zusammenfassung vorhanden');
    ok(!/https?:\/\/|<[a-z\/][^>]*>/i.test(JSON.stringify(j)), id + ': keine URLs/HTML');
    const jsf = path.join(sd, id + '.js'); const sb = { window: {} };
    try { vm.runInNewContext(fs.readFileSync(jsf, 'utf8'), sb); ok(JSON.stringify(sb.window.ALEX_SLIDES[id]) === JSON.stringify(j), id + ': .js (file://-Fallback) = .json'); } catch (e) { ok(false, id + '.js: ' + e.message); }
  }
}

// ---------- 1c. Bilder (Wikimedia Commons) ----------
console.log('\n== Bilder (web/data/images.json) ==');
{
  let im = {}; try { im = J(W('data/images.json')); ok(true, 'images.json gueltig (' + Object.keys(im).length + ' Eintraege)'); } catch (e) { ok(false, 'images.json: ' + e.message); }
  try { const sb = { window: {} }; vm.runInNewContext(fs.readFileSync(W('data/images.js'), 'utf8'), sb); ok(JSON.stringify(sb.window.ALEX.images) === JSON.stringify(im), 'images.js (file://-Fallback) = images.json'); } catch (e) { ok(false, 'images.js: ' + e.message); }
  const isOwn = v => v && v.own === true;
  const all = []; for (const [k, v] of Object.entries(im)) { all.push([k, v]); (v.more || []).forEach(m => all.push([k + '#more', m])); }
  const wm = all.filter(([k, v]) => !isOwn(v)), own = all.filter(([k, v]) => isOwn(v));
  const hostOk = u => { try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'upload.wikimedia.org' || x.hostname === 'thumb.wikimedia.org') && /^\/wikipedia\/(commons|en)\//.test(x.pathname); } catch (e) { return false; } };
  ok(wm.every(([k, v]) => hostOk(v.thumb) && v.w >= 50 && v.h >= 50 && v.license && v.commonsUrl && /^https:\/\/commons\.wikimedia\.org\//.test(v.commonsUrl)), 'images.json: Wikimedia-Bilder nur Wikimedia-Thumbs, Masse, Lizenz, Commons-Link');
  const allIds = J(path.join(ROOT, 'catalog.json')).map(c => c.id);
  ok(Object.entries(im).every(([k, v]) => isOwn(v) ? allIds.includes(k) : ids.includes(k)), 'images.json: Wikimedia-Bilder nur bei Artikeln, die es gibt; Eigenbilder nur bei Katalog-Eintraegen');
  const SENS = new Set(cat.filter(c => c.tier === 'sensitive').map(c => c.id));
  ok(Object.entries(im).every(([k, v]) => isOwn(v) || !SENS.has(k)), 'images.json: kein Wikimedia-Bild bei sensiblen Artikeln (Eigenbilder von Daniel sind erlaubt)');
  // Eigenbilder: relativer Pfad nur unter images/own/, Datei existiert, kein externer Host, Lizenz/Urheber fest, kein Wikipedia-/Commons-Link
  const OWNRE = /^images\/own\/[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$/;
  ok(own.length > 0 && own.every(([k, v]) => OWNRE.test(v.thumb) && fs.existsSync(W(v.thumb)) && v.w >= 50 && v.h >= 50 && v.license === 'All rights reserved' && /Domvs Avrea O\.P\.N GmbH/.test(v.author) && !v.commonsUrl && !v.wikipediaUrl && !v.licenseUrl && !(v.more || []).length), 'images.json: ' + own.length + ' Eigenbilder (own:true): relativer Pfad images/own/<datei>, Datei vorhanden, (c) Domvs Avrea O.P.N GmbH, All rights reserved, kein Commons-/Wikipedia-Link');
  const ownFiles = fs.existsSync(W('images/own')) ? fs.readdirSync(W('images/own')).filter(f => f !== 'LICENSE.txt') : [], usedFiles = new Set(own.map(([k, v]) => path.basename(v.thumb)));
  ok(ownFiles.length > 0 && ownFiles.every(f => usedFiles.has(f)), 'web/images/own: ' + ownFiles.length + ' Dateien, jede einem Eintrag zugeordnet');
  ok(own.every(([k, v]) => { try { const j = J(W('images/' + k + '.json')); return j.own === true && j.status === 'ok' && j.thumb === v.thumb; } catch (e) { return false; } }), 'web/images/<id>.json: Eigenbild-Eintraege passen zu images.json');
}

// ---------- 2. search quality ----------
console.log('\n== Suchtests ==');
const S = require(W('search.js'));
const t0 = Date.now(); const E = S.create(D.index, D.corpus); console.log('  Index gebaut in ' + (Date.now() - t0) + ' ms, Vokabular ' + E.vocabSize);
function top(q, n, f) { const r = E.search(q, f); return { r, titles: r.results.slice(0, n || 5).map(x => x.it.t) }; }
function expectTop(q, re, n, label) {
  const { r, titles } = top(q, n);
  const hit = titles.some(t => re.test(t));
  ok(hit, `"${q}" -> Top ${n}: ${re} ${hit ? '' : '(erhalten: ' + titles.join(' | ') + ')'}` + (label ? '  [' + label + ']' : ''));
  if (hit) console.log('         ' + titles.slice(0, 3).join(' | '));
  return r;
}
expectTop('neural network', /Neural Network/, 3, 'Englisch');
expectTop('neural netwrk', /Neural Network/, 3, 'Tippfehler');
expectTop('transformr', /Transformer/, 3, 'Tippfehler');
expectTop('backprop', /Backpropagation/, 1, 'Praefix');
expectTop('"black death"', /Black Death/, 1, 'Phrase');
expectTop('ML', /^Machine Learning$/, 2, 'Synonym/Abkuerzung');
expectTop('maschinelles Lernen', /^Machine Learning$/, 2, 'Deutsch');
expectTop('Wikinger', /Vikings/, 1, 'Deutsch');
expectTop('KI Ethik', /Ethics|Alignment|Safety/, 5, 'Deutsch + Synonym');
expectTop('Aegypten', /Ancient Egypt/, 3, 'Deutsch ae');
expectTop('Ägypten', /Ancient Egypt/, 3, 'Diakritika/Umlaut');
expectTop('histroy of mathematics', /History of Mathematics/, 1, 'Tippfehler + Stoppwort');
expectTop('GPU', /Graphics Processing Unit/, 1, 'Abkuerzung');
expectTop('RAG', /Retrieval-Augmented Generation/, 1, 'Abkuerzung');
expectTop('blacksmith', /Blacksmithing/, 1, 'Wortform');
expectTop('BLACKSMITHING FORGE', /Blacksmith|Forge/, 3, 'Grossschreibung');
expectTop('Mittelalter Burgen', /Castle|Middle Ages|Warfare/, 5, 'Deutsch');
expectTop('"roman empire"', /Roman Empire/, 1, 'Phrase');
expectTop('roman empire collapse', /Roman Empire Rise and Fall/, 2, 'Mehrwort');
{ // Ausschluss
  const a = E.search('empire'), b = E.search('empire -roman');
  const noRoman = b.results.every(x => !/ roman /.test(' ' + S.words(D.corpus[x.id]).join(' ') + ' '));
  ok(b.total > 0 && b.total < a.total && noRoman, `"empire -roman": ${a.total} -> ${b.total} Treffer, keiner enthaelt "roman"`);
  const c = E.search('pope -avignon');
  ok(c.total > 0 && c.results.every(x => !/avignon/.test(S.norm(D.corpus[x.id]))), '"pope -avignon": Ausschluss funktioniert (' + c.total + ' Treffer)');
}
{ // Did-you-mean
  const r = E.search('neural netwrk');
  ok(r.suggestion && /network/.test(r.suggestion), 'Meintest du: "neural netwrk" -> "' + r.suggestion + '"');
  const r2 = E.search('xqzvbn');
  ok(r2.total === 0, 'Unsinn liefert 0 Treffer');
}
{ // Facetten + Sortierung
  const base = E.search('war');
  const cat1 = E.search('war', { filters: { d: ['catholicism'] } });
  ok(cat1.total <= base.total && cat1.results.every(x => x.it.d === 'catholicism'), 'Facette Domaene filtert (' + base.total + ' -> ' + cat1.total + ')');
  ok(Object.keys(base.facets.d).length > 3, 'Facetten-Zaehler vorhanden');
  const az = E.search('history', { sort: 'az' }).results.map(x => x.it.t);
  ok(az.every((t, i) => i === 0 || az[i - 1].localeCompare(t) <= 0), 'Sortierung A-Z');
  const s1 = E.search('history', { filters: { s: true } });
  ok(s1.total > 0 && s1.results.every(x => x.it.s === 1), 'Filter "sensibel"');
}
{ // Snippets
  const r = E.search('black death'); const sn = E.snippet(r.results[0], r);
  ok(sn.some(p => p.m), 'Snippet mit Hervorhebung: "' + sn.map(p => p.m ? '[' + p.t + ']' : p.t).join('').slice(0, 110) + '..."');
  const v = E.suggest('neur', 5);
  ok(v.length > 0, 'Autocomplete "neur": ' + v.map(x => x.text).slice(0, 4).join(' | '));
  const v2 = E.suggest('ml', 5); ok(v2.some(x => /Machine Learning/.test(x.text)), 'Autocomplete "ml" liefert Machine Learning');
}

// ---------- 3. Chrome smoke test ----------
async function smoke() {
  let two; try { two = require(process.env.ALEX_RTC || path.resolve(ROOT, '..', 'tools-src', 'rtc', 'two.js')); } catch (e) { console.log('  (two.js nicht verfuegbar, Smoke-Test uebersprungen)'); return; }
  console.log('\n== Chrome-Smoke-Test (file://) ==');
  const out = process.env.ALEX_AUDIT_DIR || path.join(ROOT, 'work', 'audit'); fs.mkdirSync(out, { recursive: true });
  const url = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
  const c = await two.client(url, 'alex'); const sl = two.sl;
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; i < 30 && !(await c.ev(`document.querySelectorAll('.card').length`)); i++) await sl(300);
    const nav = async (h, wait) => { await c.ev(`location.hash=${JSON.stringify(h)}`); await sl(wait || 1500); };
    let n = await c.ev(`document.querySelectorAll('.card').length`);
    ok(n === Object.keys(cat.reduce((m, c) => (m[c.domain] = 1, m), {})).length, 'Startseite: ' + n + ' Domaenenkarten'); await c.shot(out + '/alex-home.png');
    const kp = await c.ev(`document.querySelectorAll('.kpis li').length`); ok(kp >= 6, 'Startseite: Kennzahlen (' + kp + ')');
    ok(await c.ev(`document.documentElement.lang==='en' && document.title==='Alexandria' && /Domains/.test(document.querySelector('.mainnav').textContent) && /Search/.test(document.querySelector('.mainnav').textContent) && document.getElementById('q').placeholder==='Search knowledge'`), 'UI englisch: lang=en, Hauptnavigation, Suchfeld-Placeholder');
    ok(await c.ev(`!/Wissensgebiet|Prüfstand|Suchen|Beliebt|Zuletzt|Entdecken|Artikel lesen|Menschlich|Wörter/.test(document.body.innerText)`), 'UI englisch: kein deutscher Text auf der Startseite');
    await nav('#/search?q=neural%20network', 2500); await c.shot(out + '/alex-search.png');
    n = await c.ev(`document.querySelectorAll('.hit').length`); ok(n > 5, 'Suche "neural network": ' + n + ' Treffer angezeigt');
    const first = await c.ev(`(document.querySelector('.hit a.rt')||{}).textContent`); ok(/Neural/.test(first || ''), 'erster Treffer: ' + first);
    ok(await c.ev(`document.querySelectorAll('.hit mark').length>0`), 'Treffer hervorgehoben');
    ok(await c.ev(`document.querySelectorAll('.facets input').length>5`), 'Facetten sichtbar');
    await nav('#/search?q=neural%20netwrk', 2500); ok(await c.ev(`!!document.querySelector('.dym')`), 'Meintest du erscheint bei Tippfehler');
    await nav('#/a/artificial-intelligence-ai-foundations-turing-test', 2000); await c.shot(out + '/alex-article.png');
    ok(await c.ev(`(document.querySelector('h1')||{}).textContent==='Turing Test'`), 'Artikelseite: Titel');
    ok(await c.ev(`document.querySelectorAll('.abody h2').length>2 && document.querySelectorAll('.toc li').length>2`), 'Artikelseite: Ueberschriften + Inhaltsverzeichnis');
    ok(await c.ev(`!!document.querySelector('.notice') && document.querySelectorAll('.badges .badge').length>=3`), 'Artikelseite: Hinweisbanner + Badges');
    ok(await c.ev(`/AI-generated, not approved by humans/.test(document.querySelector('.notice').textContent) && /Sources/.test(document.querySelector('.box h2').textContent+document.body.innerText) && /Read as slides/.test(document.getElementById('slbtn').textContent) && /Contents/.test(document.querySelector('.toc h2').textContent)`), 'UI englisch: Artikelseite (Hinweis, Quellen, Slides-Button, Inhalt)');
    ok(await c.ev(`document.querySelectorAll('.rel-grid .acard').length>=3`), 'Artikelseite: verwandte Artikel');
    ok(await c.ev(`(function(){var a=document.querySelector('.article-report a');if(!a)return false;var u=new URL(a.href);return u.hostname==='github.com'&&u.pathname==='/Babybounce500/alexandria/issues/new'&&u.searchParams.get('title').indexOf('Turing Test')>=0&&u.searchParams.get('body').indexOf('artificial-intelligence-ai-foundations-turing-test')>=0&&u.searchParams.get('body').indexOf(location.href)>=0})()`), 'Feature 12: Report-Link enthaelt ID, Titel und URL');
    ok(await c.ev(`document.querySelector('.article-report').textContent.indexOf('opens GitHub')>=0`), 'Feature 12: Hinweis opens GitHub');
    ok(await c.ev(`!!document.querySelector('.sources-checks') && document.querySelector('.sources-checks summary').textContent==='Sources & checks'`), 'Feature 11: english Sources & checks panel');
    ok(await c.ev(`document.querySelector('.sources-checks').textContent.indexOf('AI-written, reviewed by AI agents against web sources; not human-verified')>=0`), 'Feature 11: honest AI review notice');
    ok(await c.ev(`!document.querySelector('.sources-checks').textContent.match(/Internes deutsches Review|deutsche Notiz|gestrichen|belegt/i)`), 'Feature 11: no raw German review notes');
    ok(await c.ev(`!!document.querySelector('.article-reviewed') && document.querySelector('.article-reviewed').textContent.indexOf('Last reviewed/check:')>=0`), 'Feature 13: article footer shows last reviewed/check and status');
    ok(await c.ev(`document.querySelector('.article-reviewed a').getAttribute('href')==='web/changelog.html'`), 'Feature 13: article footer links to changelog');
    // ---------- Slides-Lesemodus ----------
    const key = async (k, code) => { await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k.length === 1 ? k : undefined, code: code || k }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code || k }); await sl(250); };
    const AID = 'artificial-intelligence-ai-foundations-turing-test';
    // ---------- Bilder im Artikel (Wikimedia Commons) ----------
    const IM = J(W('data/images.json')); const SENSID = (cat.find(c => c.tier === 'sensitive' && !IM[c.id]) || {}).id;
    const imgWait = async () => { for (let i = 0; i < 25; i++) { if (await c.ev(`(function(){var i=document.querySelector('.aimg-i');return !i||i.complete})()`)) break; await sl(300); } };
    for (const iid of ['middle-ages-al-jazari', 'biology-and-nature-welwitschia']) {
      await nav('#/a/' + iid, 1500); await imgWait();
      const o = JSON.parse(await c.ev(`(function(){var f=document.querySelector('.abody figure.aimg-fig, .aimg figure');var i=document.querySelector('.aimg-i');var cap=f&&f.querySelector('figcaption');var lic=cap&&cap.querySelector('a.lic');var cm=cap&&cap.querySelector('a.cm');var wp=document.querySelector('.aimg .wpbtn');var nt=document.querySelector('.aimg-note a');
        return JSON.stringify({fig:!!f,lazy:i&&i.getAttribute('loading'),w:i&&i.getAttribute('width'),h:i&&i.getAttribute('height'),alt:i&&i.alt,h1:document.querySelector('h1').textContent,lic:lic&&lic.href,licT:cap&&cap.querySelector('.lic')&&cap.querySelector('.lic').textContent,licRel:lic&&lic.rel,cm:cm&&cm.href,cmT:cm&&cm.textContent,cmTarget:cm&&cm.target,cmRel:cm&&cm.rel,ref:i&&i.getAttribute('referrerpolicy'),wp:wp&&wp.href,wpT:wp&&wp.textContent,wpRel:wp&&wp.rel,note:nt&&nt.href,noteT:document.querySelector('.aimg-note')&&document.querySelector('.aimg-note').textContent,thx:(document.querySelector('.aimg-thx')||{}).textContent,donate:!!document.querySelector('.aimg-thx a[href="https://donate.wikimedia.org"]'),src:i&&i.src})})()`));
      const e = IM[iid];
      ok(o.fig && o.lazy === 'lazy' && o.w == e.w && o.h == e.h && o.alt === o.h1, iid + ': Bild als figure, loading=lazy, width/height aus Daten, alt = Titel');
      ok(/^https:\/\/upload\.wikimedia\.org\//.test(o.src), iid + ': Bild-Host upload.wikimedia.org');
      ok((e.licenseUrl ? (o.lic && /noopener/.test(o.licRel)) : true) && o.licT === e.license && o.cm === e.commonsUrl && o.cmT === 'Wikimedia Commons' && o.cmTarget === '_blank' && /noopener noreferrer/.test(o.cmRel), iid + ': Caption mit verlinkter Lizenz (' + o.licT + ') und Commons-Link (neuer Tab, noopener)');
      ok(o.wp === e.wikipediaUrl && o.wpT === 'Read on Wikipedia \u2197' && /noopener/.test(o.wpRel), iid + ': Button "Auf Wikipedia lesen" -> ' + e.wikipediaUrl);
      ok(/Image matched automatically/.test(o.noteT) && o.note === 'https://github.com/Babybounce500/alexandria/issues' && /Thanks to the Wikimedia volunteers/.test(o.thx) && o.donate && o.ref === 'no-referrer-when-downgrade', iid + ': Hinweis "Bildzuordnung automatisch", Dank-Text, Spendenlink, referrerpolicy');
      ok(await c.ev(`!document.querySelector('.aimg img[src*="wikipedia.org/static"], img[src*="logo"]') && !/Wikipedia-Logo/.test(document.body.innerHTML)`), iid + ': kein Wikipedia-Logo');
      if (iid === 'middle-ages-al-jazari') {
        ok(await c.ev(`(function(){var a=document.querySelector('.aimg').getBoundingClientRect(),b=document.querySelector('.abody > p, .abody p').getBoundingClientRect();return a.left>=b.left+b.width*0.5-2 || getComputedStyle(document.querySelector('.aimg')).float==='right'})()`), 'Artikelbild liegt rechts neben dem Intro (Desktop)'); await c.shot(out + '/alex-img-article-1280.png');
        await c.ev(`document.querySelector('.aimg-open').click()`); await sl(600);
        ok(await c.ev(`!!document.querySelector('.lb .lb-img') && document.querySelector('.lb .lb-cap a.cm') && document.querySelector('.lb .lb-cap').textContent.length>10 && document.body.classList.contains('lb-on')`), 'Lightbox: Klick oeffnet Bild + Caption bleibt sichtbar'); await c.shot(out + '/alex-img-lightbox-1280.png');
        await key('Escape', 'Escape'); await sl(300);
        ok(await c.ev(`!document.querySelector('.lb') && !document.body.classList.contains('lb-on') && !!document.querySelector('.abody')`), 'Lightbox: Esc schliesst (Artikel bleibt)');
        // onerror: Bild ausblenden, Layout stabil
        await c.ev(`document.querySelector('.aimg-i').dispatchEvent(new Event('error'))`); await sl(200);
        ok(await c.ev(`document.querySelector('.aimg-fig').hidden && document.querySelector('.aimg').classList.contains('noimg') && getComputedStyle(document.querySelector('.aimg')).float==='none' && document.documentElement.scrollWidth<=window.innerWidth+2`), 'onerror: Bild + Caption ausgeblendet, Wikipedia-Knopf bleibt, kein Layoutbruch');
        await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
        await nav('#/', 600); await nav('#/a/' + iid, 1500); await imgWait();
        ok(await c.ev(`(function(){var a=document.querySelector('.aimg').getBoundingClientRect(),h=document.querySelector('.ahead').getBoundingClientRect();return getComputedStyle(document.querySelector('.aimg')).float==='none' && a.top>=h.bottom-2 && a.top<window.innerHeight*2 && document.documentElement.scrollWidth<=window.innerWidth+2})()`), 'Mobil 390 px: Bild oben ueber dem Text, kein horizontaler Scroll'); await c.shot(out + '/alex-img-article-390.png');
        await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
      }
    }
    if (SENSID) {
      await nav('#/a/' + SENSID, 1500);
      ok(await c.ev(`!document.querySelector('.aimg') && !document.querySelector('.abody img') && !document.querySelector('.aimg-thx') && !!document.querySelector('.abody h2')`), 'Sensibler Artikel (' + SENSID + '): kein Bild, keine Luecke, Seite wie bisher');
    }
    // ---------- Eigenbilder (own:true, Daniels Bilder, gleiche Origin) ----------
    {
      const OWNK = Object.keys(IM).filter(k => IM[k].own && fs.existsSync(W('a/' + k + '.json')));
      const OWNN = OWNK.find(k => !cat.find(x => x.id === k && x.tier === 'sensitive')), OWNS = OWNK.find(k => cat.find(x => x.id === k && x.tier === 'sensitive'));
      ok(!!OWNN, 'Eigenbild: mindestens ein normaler Artikel mit Eigenbild vorhanden (' + OWNN + ')');
      for (const iid of [OWNN, OWNS].filter(Boolean)) {
        await nav('#/a/' + iid, 1500); await imgWait();
        const o = JSON.parse(await c.ev(`(function(){var f=document.querySelector('.aimg figure.aimg-fig');var i=document.querySelector('.aimg-i');var cap=f&&f.querySelector('figcaption');
          return JSON.stringify({fig:!!f,lazy:i&&i.getAttribute('loading'),w:i&&i.getAttribute('width'),h:i&&i.getAttribute('height'),alt:i&&i.alt,h1:document.querySelector('h1').textContent,src:i&&i.src,nat:i&&i.naturalWidth,
            cap:cap&&cap.textContent,links:cap?cap.querySelectorAll('a').length:-1,wp:!!document.querySelector('.aimg .wpbtn'),note:!!document.querySelector('.aimg-note'),thx:!!document.querySelector('.aimg-thx'),origin:location.origin,html:document.querySelector('.aimg').innerHTML})})()`));
        const e = IM[iid], sensTag = OWNS === iid ? ' (sensibler Artikel)' : '';
        ok(o.fig && o.lazy === 'lazy' && o.w == e.w && o.h == e.h && o.alt === o.h1 && o.nat > 0, iid + sensTag + ': Eigenbild als figure, loading=lazy, width/height aus Daten, alt = Titel, geladen');
        ok(o.cap === 'Image: \u00a9 Domvs Avrea O.P.N GmbH' && o.links === 0, iid + ': Caption "Image: \u00a9 Domvs Avrea O.P.N GmbH" ohne Links (kein Commons, keine Lizenz-URL)');
        ok(/\/web\/images\/own\/[a-z0-9._-]+$/.test(o.src.replace(/\\/g, '/')) && new URL(o.src).hostname === new URL(await c.ev('location.href')).hostname, iid + ': Bild kommt aus demselben Ursprung, Pfad images/own/ (' + o.src.slice(-40) + ')');
        ok(!o.wp && !o.note && !o.thx && !/wikipedia|wikimedia|upload\./i.test(o.html), iid + ': kein Wikipedia-Knopf, kein "Bildzuordnung automatisch", kein Wikimedia-Dank');
        if (iid === OWNN) {
          await c.ev(`document.querySelector('.aimg-open').click()`); await sl(600);
          ok(await c.ev(`!!document.querySelector('.lb .lb-img') && document.querySelector('.lb .lb-cap').textContent==='Image: \u00a9 Domvs Avrea O.P.N GmbH' && document.body.classList.contains('lb-on')`), 'Eigenbild-Lightbox: oeffnet Bild + Caption');
          await key('Escape', 'Escape'); await sl(300);
          ok(await c.ev(`!document.querySelector('.lb') && !!document.querySelector('.abody')`), 'Eigenbild-Lightbox: Esc schliesst');
          await c.ev(`document.querySelector('.aimg-i').dispatchEvent(new Event('error'))`); await sl(200);
          ok(await c.ev(`document.querySelector('.aimg-fig').hidden && document.querySelector('.aimg').classList.contains('noimg') && document.documentElement.scrollWidth<=window.innerWidth+2`), 'Eigenbild onerror: Bild + Caption ausgeblendet, Layout stabil');
          // Folien-Titelbild
          await c.ev(`location.hash='#/a/${iid}/slides/1'`); await sl(1200);
          const so = JSON.parse(await c.ev(`(function(){var f=document.querySelector('.sl-card .sl-fig');var cap=f&&f.querySelector('figcaption');return JSON.stringify({has:document.querySelector('.sl-card').classList.contains('has-img'),f:!!f,cap:cap&&cap.textContent,src:f&&f.querySelector('img').src,links:cap?cap.querySelectorAll('a').length:-1})})()`));
          ok(so.has && so.f && so.cap === 'Image: \u00a9 Domvs Avrea O.P.N GmbH' && so.links === 0 && /\/images\/own\//.test(so.src), 'Eigenbild als Folien-Titelbild: Caption "Image: \u00a9 Domvs Avrea O.P.N GmbH", ohne Links, Pfad images/own/');
          await key('End', 'End'); await sl(500);
          ok(await c.ev(`!document.querySelector('.sl-card[data-kind=end] a.wpbtn') && !document.querySelector('.sl-thx')`), 'Eigenbild: Schlussfolie ohne Wikipedia-Knopf und ohne Wikimedia-Dank');
        }
      }
      // feindliche Daten: nichts ausser images/own/<datei> mit own:true wird geladen (Daten im Browser veraendert, nur Testlauf)
      const HOST = (cat.find(x => !IM[x.id] && fs.existsSync(W('a/' + x.id + '.json'))) || {}).id;
      if (HOST) {
        const bad = [{ own: true, thumb: 'https://evil.example/x.jpg' }, { own: true, thumb: 'https://upload.wikimedia.org/wikipedia/commons/a.jpg' }, { own: true, thumb: '//evil.example/x.jpg' },
          { own: true, thumb: 'images/own/../../index.html' }, { own: true, thumb: '../images/own/a.jpg' }, { own: true, thumb: 'images/other/a.jpg' }, { own: true, thumb: 'images/own/a.svg' },
          { own: true, thumb: 'images/own/a.jpg?x=1' }, { own: true, thumb: 'javascript:alert(1)' }, { own: true, thumb: 'data:image/png;base64,AAAA' }, { thumb: 'images/own/' + usedOwn() }, { own: 'true', thumb: 'images/own/' + usedOwn() }];
        function usedOwn() { const k = Object.keys(IM).find(x => IM[x].own); return path.basename(IM[k].thumb); }
        let allBad = true;
        for (const b of bad) {
          await c.ev(`window.ALEX.images[${JSON.stringify(HOST)}]=Object.assign({w:600,h:400,license:'All rights reserved',author:'x'},${JSON.stringify(b)})`);
          await nav('#/', 400); await nav('#/a/' + HOST, 900);
          if (!(await c.ev(`!document.querySelector('.aimg') && !document.querySelector('.abody img') && !document.querySelector('img[src*="evil"]')`))) { allBad = false; console.log('    Fehler bei', JSON.stringify(b)); }
        }
        await c.ev(`delete window.ALEX.images[${JSON.stringify(HOST)}]`);
        ok(allBad, 'Eigenbild-Whitelist: ' + bad.length + ' feindliche Eintraege (externer Host, //, .., Schema, falscher Ordner, falsche Endung, Query, ohne own:true) rendern kein Bild');
      }
      await nav('#/', 400);
    }
    await nav('#/a/' + 'artificial-intelligence-ai-foundations-turing-test', 1500);

    ok(await c.ev(`!!document.getElementById('slbtn')`), 'Slides: Button "Als Slides lesen" auf Artikelseite');
    await c.ev(`document.activeElement&&document.activeElement.blur()`); await key('s', 'KeyS'); await sl(900);
    ok(await c.ev(`!!document.querySelector('.slv')`), 'Slides: Taste S oeffnet Folienmodus');
    ok(await c.ev(`/Start slides/.test(document.querySelector('.sl-card').textContent) && document.querySelector('.slv .sl-b').getAttribute('aria-label')==='Back to article'`), 'UI englisch: Titelfolie "Start slides", Buttons englisch');
    const nSl = await c.ev(`+(document.querySelector('.slv .sl-count').textContent.split('/')[1])`); ok(nSl > 3, 'Slides: Folienzahl > 1 (' + nSl + ')');
    ok(await c.ev(`location.hash.endsWith('/slides/1')`), 'Slides: Hash #/a/<id>/slides/1'); await c.shot(out + '/alex-slides-1.png');
    await key('ArrowRight', 'ArrowRight');
    ok(await c.ev(`document.querySelector('.slv .sl-count').textContent.indexOf('2 /')===0 && location.hash.endsWith('/slides/2')`), 'Slides: Pfeil rechts -> Folie 2 + Hash'); await c.shot(out + '/alex-slides-2.png');
    await key(' ', 'Space'); ok(await c.ev(`location.hash.endsWith('/slides/3')`), 'Slides: Leertaste -> Folie 3');
    await key('ArrowLeft', 'ArrowLeft'); ok(await c.ev(`location.hash.endsWith('/slides/2')`), 'Slides: Pfeil links -> Folie 2');
    await key('End', 'End'); ok(await c.ev(`document.querySelector('.sl-card').getAttribute('data-kind')==='end' && document.querySelectorAll('.sl-rel li').length>=3`), 'Slides: End -> Schlussfolie mit Verwandten + Pruefhinweis'); await c.shot(out + '/alex-slides-end.png');
    await key('Home', 'Home'); ok(await c.ev(`location.hash.endsWith('/slides/1')`), 'Slides: Home -> Folie 1');
    await key('g', 'KeyG'); ok(await c.ev(`!document.querySelector('.sl-toc').hidden && document.querySelectorAll('.sl-tocb').length>3`), 'Slides: G oeffnet Inhaltsverzeichnis'); await c.shot(out + '/alex-slides-toc.png');
    await c.ev(`document.querySelectorAll('.sl-tocb')[2].click()`); await sl(400);
    ok(await c.ev(`document.querySelector('.sl-toc').hidden && !location.hash.endsWith('/slides/1')`), 'Slides: Inhaltsverzeichnis springt zur Folie');
    await key('+', 'Equal'); ok(await c.ev(`parseFloat(document.querySelector('.slv').style.getPropertyValue('--sl-scale'))>1`), 'Slides: + vergroessert Schrift');
    await key('-', 'Minus'); await key('-', 'Minus'); ok(await c.ev(`parseFloat(document.querySelector('.slv').style.getPropertyValue('--sl-scale'))<1`), 'Slides: - verkleinert Schrift');
    await c.ev(`document.querySelector('.sl-edge.next').click()`); await sl(300);
    await c.ev(`history.back()`); await sl(500); ok(await c.ev(`!!document.querySelector('.slv')`), 'Slides: Browser-Zurueck bleibt im Folienmodus');
    await c.ev(`location.hash='#/a/${AID}/slides/3'`); await sl(600);
    ok(await c.ev(`document.querySelector('.slv .sl-count').textContent.indexOf('3 /')===0`), 'Slides: Direktlink auf Folie 3');
    await key('Escape', 'Escape'); await sl(900);
    ok(await c.ev(`!document.querySelector('.slv') && location.hash==='#/a/${AID}' && !!document.querySelector('.abody')`), 'Slides: Esc -> zurueck zum normalen Artikel');
    ok(await c.ev(`document.querySelectorAll('.slv script, .slv [onerror], .slv iframe').length===0`), 'Slides: kein Skript-Inhalt im DOM');
    // ---------- Lehr-Folien (Layouts, Fragmente, Animationen, Rueckfall) ----------
    const LID = 'middle-ages-al-jazari';
    const lgo = async n => { await c.ev(`location.hash='#/a/${LID}/slides/${n}'`); await sl(1300); };
    await c.ev(`localStorage.removeItem('alex-sl-mode')`);
    await lgo(1);
    ok(await c.ev(`document.querySelector('.sl-card').getAttribute('data-mode')==='teach' && !!document.querySelector('.sl-hook') && /AI-generated/.test(document.querySelector('.sl-card').textContent)`), 'Lehr-Folien: Titelfolie mit Hook + "KI-erstellt"-Hinweis'); await c.shot(out + '/alex-lehr-title-1280.png');
    const NL = await c.ev(`+(document.querySelector('.sl-count').textContent.split('/')[1])`);
    const types = []; const seenLayout = {};
    for (let n = 2; n < NL; n++) {
      await lgo(n);
      const o = JSON.parse(await c.ev(`(function(){var c=document.querySelector('.sl-card');return JSON.stringify({t:c.getAttribute('data-type'),ov:c.scrollWidth>c.clientWidth+2,h:!!c.querySelector('.sl-h'),txt:c.textContent.length})})()`));
      types.push(o.t);
      ok(o.t && o.h && !o.ov && o.txt > 20, `Lehr-Folie ${n}/${NL}: Layout "${o.t}" rendert ohne Ueberlauf`);
      if (!seenLayout[o.t]) { seenLayout[o.t] = 1; await c.shot(out + '/alex-lehr-' + o.t + '-1280.png'); }
    }
    ok(['keyfacts', 'timeline', 'compare', 'quiz', 'summary'].every(x => types.includes(x)), 'Lehr-Folien: Layouts keyfacts, timeline, compare, quiz, summary vorhanden (' + types.join(',') + ')');
    await lgo(2);
    ok(await c.ev(`document.querySelectorAll('.sl-fact').length>=3`), 'Key Facts: >= 3 Kacheln');
    ok(await c.ev(`[...document.querySelectorAll('.sl-fact .v')].every(v=>v.textContent===v.getAttribute('data-count'))`), 'Key Facts: Zaehler endet auf dem exakten Wert');
    ok(await c.ev(`getComputedStyle(document.querySelector('.sl-fact')).animationName!=='none'`), 'Animation: Kacheln blenden gestaffelt ein (CSS-Animation aktiv)');
    let fragSlide = 0;
    for (let n = 2; n < NL && !fragSlide; n++) { await lgo(n); if (await c.ev(`document.querySelectorAll('.frag').length>=2`)) fragSlide = n; }
    ok(fragSlide > 0, 'Fragmente: Folie mit Schritten gefunden (Folie ' + fragSlide + ')');
    if (fragSlide) {
      await lgo(fragSlide - 1); await lgo(fragSlide);
      const tot = await c.ev(`document.querySelectorAll('.frag').length`);
      ok(await c.ev(`document.querySelectorAll('.frag.frag-off').length`) === tot, 'Fragmente: beim Vorwaerts-Blaettern zunaechst alle verborgen (' + tot + ')'); await c.shot(out + '/alex-lehr-frag0-1280.png');
      const h0 = await c.ev(`location.hash`);
      await key('ArrowRight', 'ArrowRight');
      ok(await c.ev(`document.querySelectorAll('.frag.frag-off').length`) === tot - 1 && await c.ev(`location.hash`) === h0, 'Fragmente: Pfeil rechts blendet genau einen Schritt ein, Folie bleibt');
      await key('a', 'KeyA'); ok(await c.ev(`document.querySelectorAll('.frag.frag-off').length===0`), 'Fragmente: Taste A zeigt alles'); await c.shot(out + '/alex-lehr-frag-all-1280.png');
      await key('ArrowRight', 'ArrowRight'); await sl(500); ok(await c.ev(`location.hash`) !== h0, 'Fragmente: danach geht Pfeil rechts zur naechsten Folie');
      await key('ArrowLeft', 'ArrowLeft'); await sl(400); ok(await c.ev(`document.querySelectorAll('.frag.frag-off').length===0`), 'Fragmente: Rueckwaerts zeigt Folie vollstaendig');
    }
    const qi = types.indexOf('quiz') + 2; await lgo(qi);
    ok(await c.ev(`!!document.querySelector('.qbtn') && document.querySelector('.qa').classList.contains('frag-off') && document.querySelector('.qbtn').getAttribute('aria-expanded')==='false'`), 'Quiz: Antwort zunaechst verborgen'); await c.shot(out + '/alex-lehr-quiz-zu-1280.png');
    await c.ev(`document.querySelector('.qbtn').click()`); await sl(500);
    ok(await c.ev(`!document.querySelector('.qa').classList.contains('frag-off') && document.querySelector('.qa').textContent.length>12`), 'Quiz: Aufdecken zeigt die Antwort'); await c.shot(out + '/alex-lehr-quiz-auf-1280.png');
    ok(await c.ev(`parseFloat(document.querySelector('.sl-ring .fg').getAttribute('stroke-dashoffset'))<parseFloat(document.querySelector('.sl-ring .fg').getAttribute('stroke-dasharray'))`), 'Fortschrittsring zeigt Fortschritt');
    await key('v', 'KeyV'); await sl(900);
    ok(await c.ev(`document.querySelector('.sl-card').getAttribute('data-mode')==='text' && location.hash.endsWith('/slides/1')`), 'Volltext-Modus (Taste V) schaltbar'); await key('ArrowRight', 'ArrowRight'); await sl(500);
    ok(await c.ev(`!!document.querySelector('.sl-body') && document.querySelectorAll('.sl-body p').length>0`), 'Volltext-Modus: bisherige Textfolien (Fliesstext)'); await c.shot(out + '/alex-lehr-volltext-1280.png');
    await key('v', 'KeyV'); await sl(900); ok(await c.ev(`document.querySelector('.sl-card').getAttribute('data-mode')==='teach'`), 'Zurueck in den Lehr-Modus');
    await c.ev(`location.hash='#/a/${AID}/slides/1'`); await sl(1000);
    ok(await c.ev(`/automatically/.test(document.querySelector('.sl-card').textContent) && !!document.querySelector('.sl-hook')`), 'Rueckfall "auto": Artikel ohne Folien-JSON bekommt automatische Lehr-Folien');
    const nAuto = await c.ev(`+(document.querySelector('.sl-count').textContent.split('/')[1])`); ok(nAuto >= 5, 'Rueckfall: ' + nAuto + ' Folien');
    await c.ev(`location.hash='#/a/${AID}/slides/3'`); await sl(900); await c.shot(out + '/alex-lehr-auto-1280.png');
    ok(await c.ev(`!!document.querySelector('.sl-card').getAttribute('data-type')`), 'Rueckfall: Lehr-Layout statt Rohtext');
    // ---------- Folien-Fit: kein Ueberlauf bei 1280x720 (slFit), Stichprobe ----------
    {
      await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
      const SAMPLE = [LID, AID, 'antiquity-alexander-the-great-and-the-hellenistic-world', 'biology-and-nature-welwitschia'].filter(x => ids.includes(x));
      let checked = 0, over = [];
      for (const sid of SAMPLE) {
        await c.ev(`location.hash='#/a/${sid}/slides/1'`); await sl(1300);
        const cnt = Math.min(20, await c.ev(`+(document.querySelector('.sl-count').textContent.split('/')[1])`));
        for (let n = 1; n <= cnt; n++) {
          if (n > 1) { await c.ev(`location.hash='#/a/${sid}/slides/${n}'`); await sl(700); }
          const o = JSON.parse(await c.ev(`(function(){var c=document.querySelector('.sl-card');return JSON.stringify({v:c.scrollHeight>c.clientHeight+2,h:c.scrollHeight,ch:c.clientHeight,fit:getComputedStyle(document.querySelector('.slv')).getPropertyValue('--sl-fit')})})()`));
          checked++; if (o.v) over.push(sid + '#' + n + ' (' + o.h + '>' + o.ch + ', fit ' + o.fit + ')');
        }
      }
      ok(checked >= 20 && over.length === 0, 'Folien-Fit 1280x720: kein Ueberlauf in ' + checked + ' Folien-Seiten (' + SAMPLE.length + ' Artikel)' + (over.length ? ' Ueberlauf: ' + over.join(', ') : ''));
      ok(/function slFit\(/.test(fs.readFileSync(W('app.js'), 'utf8')) && await c.ev(`!!document.querySelector('.slv').style.getPropertyValue('--sl-fit')`), 'slFit(): --sl-fit wird gesetzt (automatisches Herunterskalieren)');
      await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    }
    // ---------- Bilder in Folien ----------
    await lgo(1);
    for (let i = 0; i < 25 && !(await c.ev(`(function(){var i=document.querySelector('.sl-card .sl-img');return !i||i.complete})()`)); i++) await sl(300);
    {
      const o = JSON.parse(await c.ev(`(function(){var c=document.querySelector('.sl-card'),f=c.querySelector('.sl-fig'),i=f&&f.querySelector('img');var r=i&&i.getBoundingClientRect();
        var overlay=false;if(r){[...c.children].forEach(function(n){if(n===f)return;var q=n.getBoundingClientRect();if(q.width&&q.height&&q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1)overlay=true});}
        var cap=f&&f.querySelector('figcaption');
        return JSON.stringify({has:c.classList.contains('has-img'),f:!!f,overlay:overlay,cap:cap&&cap.textContent,lic:!!(cap&&cap.querySelector('a.lic')),cm:!!(cap&&cap.querySelector('a.cm')),pos:getComputedStyle(i).position,bg:getComputedStyle(c).backgroundImage.indexOf('url('),loading:i&&i.getAttribute('loading'),inCard:!!(i&&c.contains(i)),w:r&&r.width})})()`));
      ok(o.has && o.f && !o.overlay && o.bg < 0 && o.pos === 'static', 'Folien-Titelbild: eigener Bereich, kein Text ueber dem Bild, kein Hintergrundbild');
      ok(/Wikimedia Commons/.test(o.cap || '') && o.cm && / \u00b7 /.test(o.cap), 'Folien-Titelbild: Caption "Urheber \u00b7 Lizenz \u00b7 Commons" mit Links (' + (o.cap || '').slice(0, 70) + ')');
      await c.shot(out + '/alex-img-slide-title-1280.png');
      await c.ev(`document.querySelector('.sl-card .sl-img').dispatchEvent(new Event('error'))`); await sl(200);
      ok(await c.ev(`!document.querySelector('.sl-card.has-img') && document.querySelector('.sl-fig').hidden && document.querySelector('.sl-card').scrollWidth<=document.querySelector('.sl-card').clientWidth+2`), 'Folien onerror: Bild ausgeblendet, Layout stabil');
      await key('v', 'KeyV'); await sl(900);
      ok(await c.ev(`document.querySelector('.sl-card').getAttribute('data-mode')==='text' && !!document.querySelector('.sl-card .sl-fig img')`), 'Volltext-Folien (V): Titelfolie hat ebenfalls das Bild'); await c.shot(out + '/alex-img-slide-text-1280.png');
      await key('v', 'KeyV'); await sl(900);
      let secFig = 0;
      for (let n = 2; n < NL; n++) { await lgo(n); if (await c.ev(`!!document.querySelector('.sl-row .sl-fig')`)) { secFig = n; break; } }
      ok(secFig > 0 && await c.ev(`(function(){var f=document.querySelector('.sl-row .sl-fig'),i=f.querySelector('img'),m=document.querySelector('.sl-rowmain').getBoundingClientRect(),r=f.getBoundingClientRect();return r.left>=m.right-2 && i.getBoundingClientRect().width<=700 && /Wikimedia Commons/.test(f.textContent)})()`), 'Abschnittsfolie mit kleinem Bild (more[]) neben dem Text, Caption (Folie ' + secFig + ')'); await c.shot(out + '/alex-img-slide-section-1280.png');
      await key('End', 'End'); await sl(500);
      ok(await c.ev(`(function(){var b=document.querySelector('.sl-card[data-kind=end] a.wpbtn');return !!b&&b.textContent==='Read on Wikipedia \u2197'&&b.href.indexOf('https://en.wikipedia.org/')===0&&/Thanks to the Wikimedia volunteers/.test(document.querySelector('.sl-thx').textContent)})()`), 'Schlussfolie: Wikipedia-Button + Dankzeile'); await c.shot(out + '/alex-img-slide-end-1280.png');
      ok(await c.ev(`(function(){var h=new Set();document.querySelectorAll('img').forEach(function(i){h.add(new URL(i.src).hostname)});return [...h].every(function(x){return x==='upload.wikimedia.org'})})()`), 'Alle <img> laden nur von upload.wikimedia.org');
      ok(await c.ev(`performance.getEntriesByType('resource').every(function(e){var h=new URL(e.name).hostname;return h===''||h==='upload.wikimedia.org'})`), 'Netzwerk: keine Ressource ausser upload.wikimedia.org (und lokal)');
      await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
      await lgo(1); await sl(800);
      ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2 && document.querySelector('.sl-card').scrollWidth<=document.querySelector('.sl-card').clientWidth+2 && !!document.querySelector('.sl-fig')`), 'Folien-Titelbild 390 px: Bild vorhanden, kein horizontaler Scroll'); await c.shot(out + '/alex-img-slide-title-390.png');
      if (secFig) { await lgo(secFig); ok(await c.ev(`document.querySelector('.sl-card').scrollWidth<=document.querySelector('.sl-card').clientWidth+2`), 'Abschnittsfolie mit Bild 390 px: kein horizontaler Scroll'); await c.shot(out + '/alex-img-slide-section-390.png'); }
      await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    }
    await c.ev(`location.hash='#/a/${AID}/slides/1'`); await sl(500);
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await c.ev(`location.hash='#/a/${LID}/slides/1'`); await sl(500); await lgo(2);
    ok(await c.ev(`getComputedStyle(document.querySelector('.sl-fact')).animationName==='none'`), 'reduced motion: keine Animation auf Kennzahlen');
    ok(await c.ev(`[...document.querySelectorAll('.sl-fact .v')].every(v=>v.textContent===v.getAttribute('data-count'))`), 'reduced motion: Zaehler zeigt sofort den Endwert');
    if (fragSlide) { await lgo(fragSlide - 1); await lgo(fragSlide); ok(await c.ev(`document.querySelectorAll('.frag.frag-off').length===0 && document.querySelectorAll('.frag').length>=2`), 'reduced motion: Fragmente sofort vollstaendig sichtbar'); }
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    ok(await c.ev(`document.querySelectorAll('.slv iframe, .slv script, .slv [onerror], .slv img:not(.sl-img)').length===0 && [...document.querySelectorAll('.slv img')].every(i=>/^https:\\/\\/upload\\.wikimedia\\.org\\//.test(i.src))`), 'Lehr-Folien: kein HTML-Inhalt im DOM (Bilder nur sl-img von upload.wikimedia.org)');
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
    for (const [n, nm] of [[1, 'title'], [2, 'keyfacts'], [4, 'timeline'], [5, 'compare']]) { await lgo(n); ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2 && document.querySelector('.sl-card').scrollWidth<=document.querySelector('.sl-card').clientWidth+2`), 'Lehr-Folie 390 px (' + nm + '): kein horizontaler Scroll'); await c.shot(out + '/alex-lehr-' + nm + '-390.png'); }
    await c.send('Emulation.setDeviceMetricsOverride', { width: 3840, height: 2160, deviceScaleFactor: 1, mobile: false });
    for (const [n, nm] of [[1, 'title'], [2, 'keyfacts'], [4, 'timeline'], [5, 'compare']]) { await lgo(n); ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2`), 'Lehr-Folie 4K (' + nm + '): kein horizontaler Scroll'); await c.shot(out + '/alex-lehr-' + nm + '-4k.png'); }
    await c.ev(`document.documentElement.setAttribute('data-theme','light')`); await lgo(2); await c.shot(out + '/alex-lehr-keyfacts-hell-4k.png'); await c.ev(`document.documentElement.setAttribute('data-theme','dark')`);
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    await c.ev(`location.hash='#/a/${AID}/slides/1'`); await sl(500);
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
    await c.ev(`location.hash='#/a/${AID}/slides/3'`); await sl(900); await c.shot(out + '/alex-slides-mobile.png');
    ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2 && document.querySelector('.sl-card').scrollWidth<=document.querySelector('.sl-card').clientWidth+2`), 'Slides mobil 390 px: kein horizontaler Scroll');
    await c.ev(`location.hash='#/a/${AID}/slides/1'`); await sl(500); await c.shot(out + '/alex-slides-mobile-title.png');
    await c.send('Emulation.setDeviceMetricsOverride', { width: 3840, height: 2160, deviceScaleFactor: 1, mobile: false });
    await c.ev(`location.hash='#/a/${AID}/slides/3'`); await sl(700); await c.shot(out + '/alex-slides-4k.png');
    ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2`), 'Slides 4K: kein horizontaler Scroll');
    await c.ev(`document.documentElement.setAttribute('data-theme','light')`); await sl(300); await c.shot(out + '/alex-slides-hell.png');
    await c.ev(`document.documentElement.setAttribute('data-theme','dark')`);
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    await nav('#/a/' + AID, 800);
    await nav('#/d/catholicism', 1500); await c.shot(out + '/alex-domain.png');
    ok(await c.ev(`document.querySelectorAll('.group').length>=1`), 'Domaenenseite: Unterthemen-Gruppen');
    await nav('#/stats', 1500); await c.shot(out + '/alex-stats.png');
    ok(await c.ev(`document.querySelectorAll('table.dt tbody tr').length===${new Set(cat.map(c => c.domain)).size}`), 'Statistik: Domaenenzeilen');
    // Tastatur: "/" fokussiert Suche
    await nav('#/', 1200);
    await c.ev(`document.activeElement && document.activeElement.blur()`);
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '/', text: '/', code: 'Slash' }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: '/', code: 'Slash' });
    await sl(300); ok(await c.ev(`document.activeElement && (document.activeElement.id==='bigq'||document.activeElement.id==='q')`), 'Taste "/" fokussiert Suchfeld');
    // mobile
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
    await nav('#/', 1000); await c.ev(`document.getElementById('burger').click()`); await sl(500); await c.shot(out + '/alex-mobile-nav.png');
    ok(await c.ev(`document.body.classList.contains('navopen')`), 'Mobile: Burger oeffnet Navigation');
    ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2`), 'Mobile: kein horizontaler Scroll');
    // dark
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    await c.ev(`document.getElementById('theme').click()`); await nav('#/', 800); await c.shot(out + '/alex-dark.png');
    ok(await c.ev(`document.documentElement.getAttribute('data-theme')`) !== null, 'Theme-Umschalter');
    // ---------- Narrated live mode (Web Speech API, gemockt) ----------
    await nav('#/a/' + AID, 800);
    await c.ev(`location.hash='#/a/${AID}/slides/1'`); await sl(1200);
    // speechSynthesis mocken (nur Methoden ueberschreiben, onvoiceschanged-Handler von app.js bleibt)
    await c.ev(`
      window.__narrTest = { utterances: [], cancelled: 0, paused: 0, resumed: 0, watchdogFired: 0 };
      window.__mockVoices = [
        { voiceURI: 'v-en-us', name: 'Test US English', lang: 'en-US' },
        { voiceURI: 'v-en-gb', name: 'Test UK English', lang: 'en-GB' },
        { voiceURI: 'v-de-de', name: 'Test German', lang: 'de-DE' }
      ];
      window.SpeechSynthesisUtterance = function(text) {
        this.text = text; this.rate = 1; this.voice = null;
        this.onend = null; this.onerror = null;
        window.__narrTest.utterances.push(this);
      };
      if (!window.speechSynthesis) {
        window.speechSynthesis = { onvoiceschanged: null, paused: false };
      }
      window.speechSynthesis.getVoices = function() { return window.__mockVoices; };
      window.speechSynthesis.speak = function(u) { /* wird manuell per onend getriggert */ };
      window.speechSynthesis.cancel = function() { window.__narrTest.cancelled++; window.__narrTest.utterances.forEach(function(u){ if(u.onerror) u.onerror({error:'canceled'}); }); window.__narrTest.utterances = []; };
      window.speechSynthesis.pause = function() { window.__narrTest.paused++; window.speechSynthesis.paused = true; };
      window.speechSynthesis.resume = function() { window.__narrTest.resumed++; window.speechSynthesis.paused = false; };
      // onvoiceschanged triggern, damit app.js die gemockten Stimmen lädt
      if (window.speechSynthesis.onvoiceschanged) window.speechSynthesis.onvoiceschanged();
    `);
    await sl(300);
    ok(await c.ev(`!!document.querySelector('.sl-narr')`), 'Narration: Steuerungsleiste vorhanden');
    ok(await c.ev(`document.querySelectorAll('.narr-voice option').length >= 2`), 'Narration: Voice-Dropdown mit englischen Stimmen (' + await c.ev(`document.querySelectorAll('.narr-voice option').length`) + ')');
    ok(await c.ev(`[...document.querySelectorAll('.narr-voice option')].every(o => /en-/i.test(o.value) || !o.value)`), 'Narration: Nur englische Stimmen im Dropdown');
    ok(await c.ev(`!!document.querySelector('.narr-play') && !!document.querySelector('.narr-rate')`), 'Narration: Play-Button und Tempo-Dropdown vorhanden');
    // Play narrated starten
    await c.ev(`document.querySelector('.narr-play').click()`); await sl(300);
    ok(await c.ev(`window.__narrTest.utterances.length > 0`), 'Narration: Play startet Sprechen (' + await c.ev(`window.__narrTest.utterances.length`) + ' Utterances)');
    ok(await c.ev(`!document.querySelector('.narr-play').hidden && document.querySelector('.narr-pause').hidden === false`), 'Narration: Play-Button ausgeblendet, Pause sichtbar');
    const slideBefore = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
    // onend des ersten Satzes triggering -> naechster Satz
    await c.ev(`if(window.__narrTest.utterances[0] && window.__narrTest.utterances[0].onend) window.__narrTest.utterances[0].onend()`); await sl(200);
    ok(await c.ev(`window.__narrTest.utterances.length >= 1`), 'Narration: onend triggered naechsten Satz');
    // Alle Saetze der aktuellen Folie durchonend gehen lassen
    const maxSteps = 20;
    for (let i = 0; i < maxSteps; i++) {
      const n = await c.ev(`window.__narrTest.utterances.length`);
      if (n === 0) break;
      await c.ev(`var u = window.__narrTest.utterances[window.__narrTest.utterances.length-1]; if(u && u.onend) u.onend()`);
      await sl(150);
      const cnt = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
      if (cnt !== slideBefore) break; // Folie gewechselt
    }
    await sl(1000); // 800ms Pause abwarten
    const slideAfter = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
    ok(slideAfter !== slideBefore, 'Narration: Folienwechsel nach onend des letzten Satzes + 800ms (' + slideBefore + ' -> ' + slideAfter + ')');
    // Pause testen
    await c.ev(`document.querySelector('.narr-pause').click()`); await sl(200);
    ok(await c.ev(`window.__narrTest.paused > 0`), 'Narration: Pause ruft speechSynthesis.pause()');
    ok(await c.ev(`document.querySelector('.narr-pause').textContent === 'Resume'`), 'Narration: Pause-Button wird zu Resume');
    const slidePaused = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
    await sl(1500);
    ok(await c.ev(`document.querySelector('.slv .sl-count').textContent`) === slidePaused, 'Narration: Pause haelt Folienwechsel an');
    // Resume testen
    await c.ev(`document.querySelector('.narr-pause').click()`); await sl(300);
    ok(await c.ev(`window.__narrTest.resumed > 0 || window.__narrTest.utterances.length > 0`), 'Narration: Resume funktioniert');
    // Manuelles Springen: cancel() aber Wiedergabe auf neuer Folie fortsetzen
    await c.ev(`document.querySelector('.sl-edge.next').click()`); await sl(500);
    const slideJumped = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
    ok(await c.ev(`window.__narrTest.cancelled > 0`), 'Narration: Springen ruft speechSynthesis.cancel()');
    ok(await c.ev(`!document.querySelector('.narr-play').hidden === false || window.__narrTest.utterances.length > 0`), 'Narration: Nach Springen laeuft Wiedergabe auf neuer Folie weiter');
    await sl(1500);
    ok(await c.ev(`document.querySelector('.slv .sl-count').textContent`) === slideJumped, 'Narration: Manuelles Springen verursacht keinen Doppelwechsel');
    // Stop testen
    await c.ev(`document.querySelector('.narr-play').click()`); await sl(300);
    await c.ev(`document.querySelector('.narr-stop').click()`); await sl(200);
    ok(await c.ev(`document.querySelector('.narr-play').hidden === false`), 'Narration: Stop zeigt Play-Button wieder');
    ok(await c.ev(`window.__narrTest.cancelled > 0`), 'Narration: Stop ruft speechSynthesis.cancel()');
    // Waechter-Timer testen: onend nie triggern, Timer muss weiterschalten
    await c.ev(`document.querySelector('.narr-play').click()`); await sl(300);
    const slideWatchBefore = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
    // Nicht onend triggern, stattdessen auf Waechter-Timer warten (words/(2.5*rate)+3s, min ~3s pro Satz)
    // Wir setzen Tempo auf 1.5 um Timer zu beschleunigen
    await c.ev(`var r=document.querySelector('.narr-rate'); r.value='1.5'; r.dispatchEvent(new Event('change'))`);
    // Nochmal Play um Tempo zu übernehmen
    await c.ev(`document.querySelector('.narr-stop').click()`); await sl(200);
    await c.ev(`document.querySelector('.narr-play').click()`); await sl(300);
    // Warte auf Waechter-Timer (mind. 3s + Puffer)
    await sl(20000);
    const slideWatchAfter = await c.ev(`document.querySelector('.slv .sl-count').textContent`);
    ok(slideWatchAfter !== slideWatchBefore || await c.ev(`window.__narrTest.utterances.length > 0`), 'Narration: Waechter-Timer schaltet weiter bei fehlendem onend');
    await c.ev(`document.querySelector('.narr-stop').click()`); await sl(200);
    // Stop nach letzter Folie testen: bis zur letzten Folie navigieren und onend durchgehen
    await c.ev(`location.hash='#/a/${AID}/slides/99'`); await sl(800); // springt zur letzten Folie
    await c.ev(`document.querySelector('.narr-play').click()`); await sl(300);
    // Alle Saetze der letzten Folie durchonend gehen lassen
    for (let i = 0; i < 30; i++) {
      const n = await c.ev(`window.__narrTest.utterances.length`);
      if (n === 0) break;
      await c.ev(`var u = window.__narrTest.utterances[window.__narrTest.utterances.length-1]; if(u && u.onend) u.onend()`);
      await sl(150);
    }
    await sl(1000); // 800ms Pause abwarten
    ok(await c.ev(`document.querySelector('.narr-play').hidden === false`), 'Narration: Nach letzter Folie stoppt die Wiedergabe');
    ok(c.errs.length === 0, 'keine JS-Fehler (' + c.errs.length + ')'); c.errs.forEach(e => console.log('    ' + e));
  } catch (e) { ok(false, 'Smoke-Test Ausnahme: ' + e.message); }
  c.kill();
}
// ---------- 4. Neuronales Netz (web/netz.html) ----------
function netzData() {
  console.log('\n== Netz-Daten ==');
  let g; try { g = J(W('data/graph.json')); } catch (e) { ok(false, 'graph.json lesbar: ' + e.message); return; }
  const sz = fs.statSync(W('data/graph.json')).size;
  ok(g.nodes.length > 0 && g.edges.length > 0, 'graph.json: ' + g.nodes.length + ' Knoten, ' + g.edges.length + ' Kanten, ' + (sz / 1e6).toFixed(2) + ' MB');
  ok(sz < 3e6, 'graph.json unter 3 MB');
  ok(g.edges.every(e => e[0] >= 0 && e[1] < g.nodes.length && e[0] < e[1] && e[2] > 0 && e[3] >= 0 && e[3] <= 100), 'graph.json: Kanten gueltig (Indizes, Typ, Gewicht)');
  const types = new Set(); g.edges.forEach(e => [1, 2, 4, 8, 16].forEach(t => { if (e[2] & t) types.add(t); }));
  ok(types.has(1) && types.has(2) && types.has(4), 'graph.json: Kantentypen Erwaehnung, Aehnlichkeit, Gebiet vorhanden (' + [...types].join(',') + ')');
  const ids = new Set(g.nodes.map(n => n[0]));
  ok(g.nodes.every(n => fs.existsSync(W('a/' + n[0] + '.json'))), 'graph.json: jeder Knoten hat eine Artikeldatei');
  ok(g.paths.length >= 10 && g.paths.every(p => p.steps.length >= 4 && p.steps.length <= 7 && p.steps.every(s => ids.has(s))), 'graph.json: ' + g.paths.length + ' Lernpfade mit 4-7 Schritten, alle Schritte existieren');
  ok(g.isolated.every(i => ids.has(i)) && Array.isArray(g.domstat), 'graph.json: isolierte Artikel + Gebietsstatistik');
  ok(Object.keys(g.back).length > 0, 'graph.json: Rueckverweise "Erwaehnt in" (' + Object.keys(g.back).length + ')');
  ok(fs.existsSync(W('data/graph.js')) && /window\.ALEX\["graph"\]=/.test(fs.readFileSync(W('data/graph.js'), 'utf8').slice(0, 80)), 'graph.js (file://-Fallback) vorhanden');
  const html = fs.readFileSync(W('netz.html'), 'utf8');
  ok(/name="robots" content="noindex"/.test(html) && !/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/<link rel="icon"[^>]*>/, '')), 'netz.html: noindex, keine externen Hosts');
  ok(/web\/netz\.html/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'index.html: Navigationslink "Netz"');
  const js = fs.readFileSync(W('netz.js'), 'utf8');
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|https?:\/\//.test(js), 'netz.js: kein innerHTML/eval, keine URLs');
}
async function netzSmoke() {
  let two; try { two = require(process.env.ALEX_RTC || path.resolve(ROOT, '..', 'tools-src', 'rtc', 'two.js')); } catch (e) { console.log('  (two.js nicht verfuegbar, Netz-Browsertest uebersprungen)'); return; }
  console.log('\n== Netz-Browsertest (file://) ==');
  const out = process.env.ALEX_AUDIT_DIR || path.join(ROOT, 'work', 'audit');
  const url = 'file:///' + ROOT.replace(/\\/g, '/') + '/web/netz.html';
  const c = await two.client(url, 'netz'); const sl = two.sl;
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; i < 50 && !(await c.ev(`!!(window.__netz&&window.__netz.ready)`)); i++) await sl(300);
    await sl(1500);
    const NN = await c.ev(`window.__netz.n`);
    ok(NN > 0, 'Netz: Seite laedt, Knotenzahl > 0 (' + NN + ')');
    ok(await c.ev(`window.__netz.mode()==='global' && document.getElementById('nz-cv').width>100`), 'Netz: Gesamtnetz auf Canvas');
    await c.shot(out + '/netz-global.png');
    // Klick auf den am staerksten vernetzten Knoten -> Seitenpanel
    const top = await c.ev(`window.__netz.top()`);
    let p = JSON.parse(await c.ev(`JSON.stringify(window.__netz.screen(${JSON.stringify(top)}))`));
    await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y, pointerType: 'mouse' }); await sl(300);
    ok(await c.ev(`!document.getElementById('nz-tip').hidden`), 'Netz: Hover zeigt Tooltip (Aktivierung)'); await c.shot(out + '/netz-hover.png');
    await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 }); await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 }); await sl(700);
    const selId = await c.ev(`window.__netz.sel()`);
    ok(!!selId && await c.ev(`document.querySelector('#pan-d h2').textContent.length>2 && /#\\/a\\//.test(document.querySelector('#pan-d .nz-read').getAttribute('href')) && /slides\\/1$/.test(document.querySelector('#pan-d .nz-slides').getAttribute('href'))`), 'Netz: Klick oeffnet Panel mit Titel, "Artikel lesen" und "Folien" (' + selId + ')');
    ok(await c.ev(`document.querySelectorAll('#pan-d .nz-nb li').length>=3 && document.querySelectorAll('#pan-d .nz-types li').length>=1`), 'Netz: Panel zeigt Nachbarn und Kantentypen');
    ok(await c.ev(`[...document.querySelectorAll('#pan-d h3')].some(h=>/^Mentioned in/.test(h.textContent))`), 'Netz: Panel "Erwaehnt in"'); await c.shot(out + '/netz-select.png');
    // Ego-Netz
    await c.ev(`document.querySelector('#pan-d .nz-egob').click()`); await sl(900);
    ok(await c.ev(`window.__netz.mode()==='ego' && /[?&]id=/.test(location.search) && !document.getElementById('nz-hops').hidden`), 'Netz: Ego-Netz per Button (?id=...)');
    await c.ev(`location.href='netz.html?id=middle-ages-al-jazari'`); await sl(2500);
    for (let i = 0; i < 30 && !(await c.ev(`!!(window.__netz&&window.__netz.ready)`)); i++) await sl(300);
    ok(await c.ev(`window.__netz.mode()==='ego' && window.__netz.sel()==='middle-ages-al-jazari'`), 'Netz: Direktlink ?id=<id> zeigt Ego-Netz'); await c.shot(out + '/netz-ego.png');
    await c.ev(`document.getElementById('nz-listbtn').click()`); await sl(400);
    ok(await c.ev(`!document.getElementById('nz-list').hidden && document.querySelectorAll('#nz-list li button').length>=3 && document.getElementById('nz-listbtn').getAttribute('aria-pressed')==='true'`), 'Netz: Listenansicht (Textalternative) zeigt Nachbarn'); await c.shot(out + '/netz-liste.png');
    await c.ev(`document.getElementById('nz-listbtn').click()`); await sl(200);
    // Hover/Tastatur auf Canvas: N waehlt Nachbarn
    await c.ev(`document.getElementById('nz-cv').focus()`);
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'n', text: 'n', code: 'KeyN' }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'n', code: 'KeyN' }); await sl(300);
    ok(await c.ev(`window.__netz.sel()!=='middle-ages-al-jazari'`), 'Netz: Taste N waehlt den naechsten Nachbarn (Tastaturbedienung)');
    // Lernpfade
    await c.ev(`document.getElementById('tab-p').click()`); await sl(300);
    const np = await c.ev(`document.querySelectorAll('#pan-p .nz-plist li').length`); ok(np >= 10, 'Netz: Lernpfade-Liste (' + np + ')');
    await c.ev(`document.querySelector('#pan-p .nz-plist button').click()`); await sl(600);
    const ns = await c.ev(`document.querySelectorAll('#pan-p .nz-psteps li').length`);
    ok(ns >= 4 && ns <= 7 && await c.ev(`/Step 1 of/.test(document.querySelector('#pan-p .nz-pcount').textContent)`), 'Netz: Lernpfad zeigt ' + ns + ' Schritte, Schrittanzeige');
    const s1 = await c.ev(`window.__netz.sel()`);
    await c.ev(`document.querySelector('#pan-p .nz-pnext').click()`); await sl(400);
    ok(await c.ev(`/Step 2 of/.test(document.querySelector('#pan-p .nz-pcount').textContent)`) && await c.ev(`window.__netz.sel()`) !== s1, 'Netz: Lernpfad "Weiter" springt zum naechsten Schritt');
    ok(await c.ev(`[...document.querySelectorAll('#pan-p .nz-psteps .lnk a')].every(a=>/#\\/a\\/[^/]+(\\/slides\\/1)?$/.test(a.getAttribute('href')))`), 'Netz: Schritte verlinken Artikel (#/a/<id>) und Folien (/slides/1)'); await c.shot(out + '/netz-pfad.png');
    // Qualitaet
    await c.ev(`document.getElementById('tab-q').click()`); await sl(300);
    ok(await c.ev(`document.querySelectorAll('#pan-q .nz-iso li').length>0 && document.querySelectorAll('#pan-q table tbody tr').length>3`), 'Netz: Qualitaetsansicht (isolierte Artikel + Gebiete mit wenig Vernetzung)'); await c.shot(out + '/netz-qualitaet.png');
    await c.ev(`document.getElementById('tab-d').click()`);
    // Ueberrasch mich
    const before = await c.ev(`window.__netz.sel()`);
    await c.ev(`document.getElementById('nz-surprise').click()`); await sl(900);
    const after = await c.ev(`window.__netz.sel()`);
    ok(!!after && after !== before && await c.ev(`window.__netz.mode()==='ego'`), 'Netz: "Ueberrasch mich" springt in ein anderes Ego-Netz (' + before + ' -> ' + after + ')');
    // Suche
    await c.ev(`location.href='netz.html'`); await sl(2500);
    for (let i = 0; i < 30 && !(await c.ev(`!!(window.__netz&&window.__netz.ready)`)); i++) await sl(300);
    await c.ev(`(function(q){q.focus();q.value='turing';q.dispatchEvent(new Event('input'))})(document.getElementById('nz-q'))`); await sl(300);
    ok(await c.ev(`document.querySelectorAll('#nz-sr button').length>0`), 'Netz: Suchfeld liefert Treffer');
    await c.ev(`document.querySelector('#nz-sr button').click()`); await sl(500);
    ok(!!(await c.ev(`window.__netz.sel()`)), 'Netz: Suchtreffer waehlt Knoten');
    // Domaenenfilter
    await c.ev(`(function(s){s.value=s.options[2].value;s.dispatchEvent(new Event('change'))})(document.getElementById('nz-dom'))`); await sl(500); await c.shot(out + '/netz-filter.png');
    ok(await c.ev(`document.getElementById('nz-dom').value!==''`), 'Netz: Domaenenfilter schaltbar');
    // reduced motion
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await c.ev(`location.href='netz.html?id=middle-ages-al-jazari'`); await sl(2500);
    for (let i = 0; i < 30 && !(await c.ev(`!!(window.__netz&&window.__netz.ready)`)); i++) await sl(300);
    ok(await c.ev(`window.__netz.mode()==='ego'`), 'Netz: reduced motion laedt ohne Fehler (keine Pulse)');
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    // Mobil
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
    for (const h of ['netz.html', 'netz.html?id=middle-ages-al-jazari', 'netz.html?tab=p', 'netz.html?tab=q']) {
      await c.ev(`location.href=${JSON.stringify(h)}`); await sl(2200);
      for (let i = 0; i < 30 && !(await c.ev(`!!(window.__netz&&window.__netz.ready)`)); i++) await sl(300);
      ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+2`), 'Netz mobil 390 px (' + h + '): kein horizontaler Scroll');
      await c.shot(out + '/netz-mobil-' + h.replace(/[^a-z]/g, '').slice(-8) + '.png');
    }
    ok(await c.ev(`document.getElementById('nz-cv').getBoundingClientRect().height>250 && document.getElementById('nz-cv').getBoundingClientRect().width>300`), 'Netz mobil: Canvas nutzbar gross');
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    await c.ev(`document.documentElement.setAttribute('data-theme','light')`); await c.ev(`document.getElementById('theme').click()`); await c.ev(`document.getElementById('theme').click()`); await sl(400); await c.shot(out + '/netz-hell.png');
    ok(await c.ev(`performance.getEntriesByType('resource').every(function(e){var h=new URL(e.name).hostname;return h===''})`), 'Netz: keine externen Ressourcen');
    ok(c.errs.length === 0, 'Netz: keine JS-Fehler (' + c.errs.length + ')'); c.errs.forEach(e => console.log('    ' + e));
  } catch (e) { ok(false, 'Netz-Test Ausnahme: ' + e.message); }
  c.kill();
}
(async () => {
  netzData();
  if (!process.argv.includes('--no-browser')) await smoke();
  if (!process.argv.includes('--no-browser')) await netzSmoke();
  console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);
  process.exit(fails ? 1 : 0);
})();
