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
let bad = 0, dupA = 0; const seen = new Set();
for (const id of ids) {
  try { const a = J(W('a/' + id + '.json')); if (a.id !== id || !a.md || a.md.length < 200) bad++; if (seen.has(a.id)) dupA++; seen.add(a.id); } catch (e) { bad++; }
}
ok(bad === 0 && dupA === 0, 'jede Werk-ID hat genau einen gueltigen Artikel (fehlerhaft: ' + bad + ', doppelt: ' + dupA + ')');
ok(ids.every(id => D.corpus[id]), 'corpus.json enthaelt jeden Artikel');
const treeIds = []; D.tree.forEach(d => { if (d.overview) treeIds.push(d.overview); d.subs.forEach(g => g.items.forEach(i => treeIds.push(i.id))); });
ok(treeIds.length === ids.length && new Set(treeIds).size === ids.length, 'tree.json: jedes Werk genau einmal im Baum');
ok(Object.keys(D.related).length === ids.length && Object.values(D.related).every(r => r.length === 5 && r.every(x => D.corpus[x[0]])), 'related.json: je Werk 5 gueltige verwandte Artikel');
ok(D.stats.total === ids.length && D.stats.domains.reduce((a, d) => a + d.total, 0) === ids.length, 'stats.json konsistent');
let size = 0; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : size += fs.statSync(p).size; } })(W(''));
ok(size < 15e6, 'web/ gesamt ' + (size / 1e6).toFixed(1) + ' MB (< 15 MB)');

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
  let two; try { two = require('E:/AI-COURSE-PLATTFORM/work/tools-src/rtc/two.js'); } catch (e) { console.log('  (two.js nicht verfuegbar, Smoke-Test uebersprungen)'); return; }
  console.log('\n== Chrome-Smoke-Test (file://) ==');
  const out = 'E:/AI-COURSE-PLATTFORM/work/audit'; fs.mkdirSync(out, { recursive: true });
  const url = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
  const c = await two.client(url, 'alex'); const sl = two.sl;
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; i < 30 && !(await c.ev(`document.querySelectorAll('.card').length`)); i++) await sl(300);
    const nav = async (h, wait) => { await c.ev(`location.hash=${JSON.stringify(h)}`); await sl(wait || 1500); };
    let n = await c.ev(`document.querySelectorAll('.card').length`);
    ok(n === Object.keys(cat.reduce((m, c) => (m[c.domain] = 1, m), {})).length, 'Startseite: ' + n + ' Domaenenkarten'); await c.shot(out + '/alex-home.png');
    const kp = await c.ev(`document.querySelectorAll('.kpis li').length`); ok(kp >= 6, 'Startseite: Kennzahlen (' + kp + ')');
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
    ok(await c.ev(`document.querySelectorAll('.rel-grid .acard').length>=3`), 'Artikelseite: verwandte Artikel');
    // ---------- Slides-Lesemodus ----------
    const key = async (k, code) => { await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k.length === 1 ? k : undefined, code: code || k }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code || k }); await sl(250); };
    const AID = 'artificial-intelligence-ai-foundations-turing-test';
    ok(await c.ev(`!!document.getElementById('slbtn')`), 'Slides: Button "Als Slides lesen" auf Artikelseite');
    await c.ev(`document.activeElement&&document.activeElement.blur()`); await key('s', 'KeyS'); await sl(900);
    ok(await c.ev(`!!document.querySelector('.slv')`), 'Slides: Taste S oeffnet Folienmodus');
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
    ok(c.errs.length === 0, 'keine JS-Fehler (' + c.errs.length + ')'); c.errs.forEach(e => console.log('    ' + e));
  } catch (e) { ok(false, 'Smoke-Test Ausnahme: ' + e.message); }
  c.kill();
}
(async () => {
  if (!process.argv.includes('--no-browser')) await smoke();
  console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);
  process.exit(fails ? 1 : 0);
})();
