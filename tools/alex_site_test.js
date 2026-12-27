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
    ok(j.slides.some(s => s.type === 'quiz') && j.slides.some(s => s.type === 'summary'), id + ': Quiz + Zusammenfassung vorhanden');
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
  const all = []; for (const [k, v] of Object.entries(im)) { all.push([k, v]); (v.more || []).forEach(m => all.push([k + '#more', m])); }
  const hostOk = u => { try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'upload.wikimedia.org' || x.hostname === 'thumb.wikimedia.org') && /^\/wikipedia\/(commons|en)\//.test(x.pathname); } catch (e) { return false; } };
  ok(all.every(([k, v]) => hostOk(v.thumb) && v.w >= 50 && v.h >= 50 && v.license && v.commonsUrl && /^https:\/\/commons\.wikimedia\.org\//.test(v.commonsUrl)), 'images.json: nur Wikimedia-Thumbs, Masse, Lizenz, Commons-Link');
  ok(Object.keys(im).every(k => ids.includes(k)), 'images.json: nur Artikel, die es gibt');
  const SENS = new Set(cat.filter(c => c.tier === 'sensitive').map(c => c.id));
  ok(Object.keys(im).every(k => !SENS.has(k)), 'images.json: kein Bild bei sensiblen Artikeln');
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
      ok(o.wp === e.wikipediaUrl && o.wpT === 'Auf Wikipedia lesen \u2197' && /noopener/.test(o.wpRel), iid + ': Button "Auf Wikipedia lesen" -> ' + e.wikipediaUrl);
      ok(/Bildzuordnung automatisch/.test(o.noteT) && o.note === 'https://github.com/Babybounce500/alexandria/issues' && /Danke an die Freiwilligen/.test(o.thx) && o.donate && o.ref === 'no-referrer-when-downgrade', iid + ': Hinweis "Bildzuordnung automatisch", Dank-Text, Spendenlink, referrerpolicy');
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
    await nav('#/a/' + 'artificial-intelligence-ai-foundations-turing-test', 1500);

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
    // ---------- Lehr-Folien (Layouts, Fragmente, Animationen, Rueckfall) ----------
    const LID = 'middle-ages-al-jazari';
    const lgo = async n => { await c.ev(`location.hash='#/a/${LID}/slides/${n}'`); await sl(1300); };
    await c.ev(`localStorage.removeItem('alex-sl-mode')`);
    await lgo(1);
    ok(await c.ev(`document.querySelector('.sl-card').getAttribute('data-mode')==='teach' && !!document.querySelector('.sl-hook') && /KI-erstellt/.test(document.querySelector('.sl-card').textContent)`), 'Lehr-Folien: Titelfolie mit Hook + "KI-erstellt"-Hinweis'); await c.shot(out + '/alex-lehr-title-1280.png');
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
    ok(await c.ev(`/automatisch/.test(document.querySelector('.sl-card').textContent) && !!document.querySelector('.sl-hook')`), 'Rueckfall "auto": Artikel ohne Folien-JSON bekommt automatische Lehr-Folien');
    const nAuto = await c.ev(`+(document.querySelector('.sl-count').textContent.split('/')[1])`); ok(nAuto >= 5, 'Rueckfall: ' + nAuto + ' Folien');
    await c.ev(`location.hash='#/a/${AID}/slides/3'`); await sl(900); await c.shot(out + '/alex-lehr-auto-1280.png');
    ok(await c.ev(`!!document.querySelector('.sl-card').getAttribute('data-type')`), 'Rueckfall: Lehr-Layout statt Rohtext');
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
      ok(await c.ev(`(function(){var b=document.querySelector('.sl-card[data-kind=end] a.wpbtn');return !!b&&b.textContent==='Auf Wikipedia lesen \u2197'&&b.href.indexOf('https://en.wikipedia.org/')===0&&/Danke an die Freiwilligen/.test(document.querySelector('.sl-thx').textContent)})()`), 'Schlussfolie: Wikipedia-Button + Dankzeile'); await c.shot(out + '/alex-img-slide-end-1280.png');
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
    ok(c.errs.length === 0, 'keine JS-Fehler (' + c.errs.length + ')'); c.errs.forEach(e => console.log('    ' + e));
  } catch (e) { ok(false, 'Smoke-Test Ausnahme: ' + e.message); }
  c.kill();
}
(async () => {
  if (!process.argv.includes('--no-browser')) await smoke();
  console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);
  process.exit(fails ? 1 : 0);
})();
