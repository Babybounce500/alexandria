// Formula library tests. node tools/alex_formulas_test.js [--no-browser]
// Static checks + Chrome-CDP smoke test (file://, via work/tools-src/rtc/two.js, same method as alex_site_test.js).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const W = p => path.join(ROOT, 'web', p);
let fails = 0, passes = 0;
function ok(c, msg) { if (c) { passes++; console.log('  ok   ' + msg); } else { fails++; console.log('  FAIL ' + msg); } }
const OUT = process.env.ALEX_AUDIT_DIR || path.join(ROOT, 'work', 'audit');
let DATA;

function staticChecks() {
  console.log('\n== Formula data + files ==');
  DATA = JSON.parse(fs.readFileSync(W('data/formulas.json'), 'utf8'));
  const cs = DATA.cards;
  ok(cs.length > 100 && DATA.count === cs.length, 'formulas.json: ' + cs.length + ' cards (source ' + DATA.source + ')');
  ok(new Set(cs.map(c => String(c.id))).size === cs.length, 'unique ids');
  ok(!cs.some(c => 'issue' in c || c.drop), 'no issue fields, no dropped cards');
  ok(!JSON.stringify(cs).includes('$$'), 'no $$ delimiters left in formulas');
  ok(DATA.subjects.length === 16, '16 subjects (' + DATA.subjects.length + ')');
  ok(cs.every(c => ['easy', 'medium', 'hard'].includes(c.difficulty)), 'difficulty values valid');
  ok(cs.every(c => c.tests.every(t => t.answer >= 0 && t.answer < t.options.length)), 'every quiz answer resolves to an option');
  ok(/window\.ALEX\["formulas"\]=/.test(fs.readFileSync(W('data/formulas.js'), 'utf8').slice(0, 80)), 'formulas.js (file:// fallback) present');
  const html = fs.readFileSync(W('formulas.html'), 'utf8');
  ok(/name="robots" content="noindex"/.test(html) && !/(src|href)="https?:/.test(html), 'formulas.html: noindex, no external hosts in src/href');
  const js = fs.readFileSync(W('formulas.js'), 'utf8');
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(js), 'formulas.js: no innerHTML/eval');
  ok(['katex.min.js', 'katex.min.css', 'LICENSE', 'fonts/KaTeX_Main-Regular.woff2'].every(f => fs.existsSync(W('vendor/katex/' + f))), 'KaTeX vendored locally (js, css, LICENSE, woff2)');
  ok(!/https?:\/\/(?!www\.w3\.org)/.test(fs.readFileSync(W('vendor/katex/katex.min.css'), 'utf8').replace(/\/\*.*?\*\//g, '')), 'katex.min.css: no external urls');
}

const EVIL = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="80" onload="alert(1)"><script>alert(2)</script>' +
  '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>' +
  '<a xlink:href="javascript:alert(3)" xmlns:xlink="http://www.w3.org/1999/xlink"><rect x="1" y="1" width="5" height="5"/></a><rect x="2" y="2" width="5" height="5" onclick="alert(4)" style="fill:red" fill="url(http://evil.example/x)"/>' +
  '<image href="http://evil.example/a.png"/><use href="#a"/><g onmouseover="alert(5)"><circle cx="5" cy="5" r="3" fill="#ff0000" stroke="javascript:alert(6)"/>' +
  '<text x="1" y="9">Hello <tspan font-size="12">tspan</tspan><script>alert(7)</script></text></g><path d="M0 0 L10 10" fill="none" stroke="#000"/></svg>';

async function browser() {
  let two; try { two = require(process.env.ALEX_RTC || path.resolve(ROOT, '..', 'tools-src', 'rtc', 'two.js')); } catch (e) { console.log('  (two.js not available, browser test skipped)'); return; }
  console.log('\n== Formula library browser test (file://) ==');
  fs.mkdirSync(OUT, { recursive: true });
  const url = 'file:///' + ROOT.replace(/\\/g, '/') + '/web/formulas.html';
  const c = await two.client(url, 'formulas'); const sl = two.sl;
  const wait = async (expr, n = 40) => { for (let i = 0; i < n; i++) { if (await c.ev(expr)) return true; await sl(250); } return false; };
  const N = DATA.cards.length;
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    ok(await wait(`!!(window.__fl&&window.__fl.ready)`), 'page loads, data ready');
    await sl(600);
    ok(await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length`) === N, 'renders ' + N + ' cards');
    ok(await c.ev(`document.querySelectorAll('#fl-results .katex').length`) >= DATA.cards.reduce((s, x) => s + (x.formulas[0] && x.formulas[0].tex ? 1 : 0), 0), 'KaTeX renders (.katex elements: ' + await c.ev(`document.querySelectorAll('#fl-results .katex').length`) + ')');
    ok(await c.ev(`document.querySelectorAll('#fl-subjects .fl-chip').length`) === 17, 'subject chips: All + 16');
    const sums = await c.ev(`(function(){var cs=[].slice.call(document.querySelectorAll('#fl-subjects .fl-chip'));var all=+cs[0].querySelector('b').textContent;var s=0;cs.slice(1).forEach(function(x){s+=+x.querySelector('b').textContent});return [all,s]})()`);
    ok(sums[0] === N && sums[1] === N, 'chip counts sum to ' + N + ' (' + sums.join('/') + ')');
    await c.shot(OUT + '/formulas-1280.png');

    // subject filter
    const physN = DATA.cards.filter(x => x.subject === 'physik' || x.subject_label === 'Physics').length;
    await c.ev(`[...document.querySelectorAll('#fl-subjects .fl-chip')].find(b=>/^Physics/.test(b.textContent)).click()`); await sl(300);
    ok(await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length`) === physN, 'subject filter Physics -> ' + physN);
    // difficulty filter combined
    await c.ev(`document.querySelector('#fl-diff [data-d=hard]').click()`); await sl(300);
    const ph = DATA.cards.filter(x => x.subject_label === 'Physics' && x.difficulty === 'hard').length;
    ok(await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length`) === ph, 'Physics + hard -> ' + ph);
    ok(await c.ev(`/#\\/\\?.*s=/.test(location.hash)`), 'filters mirrored in URL hash');
    await c.ev(`document.getElementById('fl-reset')&&0`); await c.ev(`document.querySelector('#fl-diff [data-d=""]').click()`);
    await c.ev(`[...document.querySelectorAll('#fl-subjects .fl-chip')][0].click()`); await sl(200);
    // search
    await c.ev(`(function(q){q.focus();q.value='pythag';q.dispatchEvent(new Event('input'))})(document.getElementById('fl-q'))`); await sl(500);
    ok(await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length>=1 && document.querySelectorAll('#fl-results .fl-tile').length<5 && /Pythag/i.test(document.querySelector('.fl-ttitle').textContent)`), 'search "pythag" finds the Pythagorean card');
    await c.ev(`(function(q){q.value='\\\\frac';q.dispatchEvent(new Event('input'))})(document.getElementById('fl-q'))`); await sl(500);
    const fr = await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length`); ok(fr > 3 && fr < N, 'search in formula text (\\frac) -> ' + fr);
    await c.ev(`(function(q){q.value='zzzzqq';q.dispatchEvent(new Event('input'))})(document.getElementById('fl-q'))`); await sl(500);
    ok(await c.ev(`!document.getElementById('fl-empty').hidden`), 'empty state for no matches');
    await c.ev(`document.getElementById('fl-reset').click()`); await sl(300);
    ok(await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length`) === N && await c.ev(`document.getElementById('fl-q').value===''`), 'reset restores all cards');
    // "/" focuses search
    await c.ev(`document.activeElement.blur()`);
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '/', text: '/', code: 'Slash' }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: '/', code: 'Slash' }); await sl(200);
    ok(await c.ev(`document.activeElement.id==='fl-q'`), 'key "/" focuses the search field');
    await c.ev(`document.activeElement.blur()`);
    // view toggle
    await c.ev(`document.getElementById('fl-vlist').click()`); await sl(300);
    ok(await c.ev(`document.getElementById('fl-results').classList.contains('as-list')`), 'list view'); await c.shot(OUT + '/formulas-list.png');
    await c.ev(`document.getElementById('fl-vcards').click()`);

    // favorites
    await c.ev(`document.querySelector('#fl-results .fl-fav').click()`); await c.ev(`document.querySelectorAll('#fl-results .fl-fav')[3].click()`); await sl(300);
    ok(await c.ev(`window.__fl.favs().length===2 && document.getElementById('fl-favn').textContent==='2'`), 'favorites: 2 stored');
    ok(await c.ev(`JSON.parse(localStorage.getItem('alex-formulas-fav')).length===2`), 'favorites persisted in localStorage');
    await c.ev(`document.getElementById('fl-favbtn').click()`); await sl(300);
    ok(await c.ev(`document.querySelectorAll('#fl-results .fl-tile').length`) === 2, 'favorites filter shows 2 cards');
    await c.ev(`document.getElementById('fl-favbtn').click()`);

    // keyboard in list: focus first link, ArrowRight moves
    await c.ev(`document.querySelector('.fl-tlink').focus()`);
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' }); await sl(150);
    ok(await c.ev(`document.activeElement===document.querySelectorAll('.fl-tlink')[1]`), 'arrow keys move focus between cards');

    // deep link + detail
    await c.ev(`location.hash='#/f/1'`); await sl(900);
    ok(await c.ev(`!document.getElementById('fl-detailview').hidden && document.getElementById('fl-listview').hidden && /Pythag/.test(document.querySelector('.fl-ctitle').textContent)`), 'deep link #/f/1 opens the Pythagorean card');
    ok(await c.ev(`document.querySelectorAll('.fl-card .katex').length>=1`), 'detail: formula rendered by KaTeX');
    ok(await c.ev(`!!document.querySelector('.fl-card .fl-diag svg') && !document.querySelector('.fl-card svg script,.fl-card svg foreignObject')`), 'detail: diagram SVG shown (sanitized)');
    ok(await c.ev(`document.querySelectorAll('.fl-det').length>=1 && ![...document.querySelectorAll('.fl-det')].some(d=>d.open)`), 'worked example collapsed by default');
    await c.ev(`document.querySelector('.fl-det summary').click()`); await sl(200);
    ok(await c.ev(`document.querySelector('.fl-det').open`), 'worked example expands');
    await c.shot(OUT + '/formulas-card-open.png');
    // quiz
    const t0 = DATA.cards.find(x => String(x.id) === '1').tests[0];
    const wrong = (t0.answer + 1) % t0.options.length;
    await c.ev(`document.querySelectorAll('.fl-q')[0].querySelectorAll('.fl-opt')[${wrong}].click()`); await sl(250);
    ok(await c.ev(`(function(q){return q.querySelectorAll('.fl-opt.bad').length===1&&q.querySelectorAll('.fl-opt.ok').length===1&&q.querySelector('.fl-sol').textContent.length>5&&[...q.querySelectorAll('.fl-opt')].every(b=>b.disabled)})(document.querySelectorAll('.fl-q')[0])`), 'quiz: wrong answer marks bad + correct, shows solution');
    ok(await c.ev(`document.getElementById('fl-score').textContent==='Quiz 0/1'`), 'quiz: score 0/1');
    await c.ev(`location.hash='#/f/4'`); await sl(600);
    await c.ev(`document.querySelectorAll('.fl-q')[0].querySelectorAll('.fl-opt')[${DATA.cards.find(x => String(x.id) === '4').tests[0].answer}].click()`); await sl(250);
    ok(await c.ev(`document.getElementById('fl-score').textContent==='Quiz 1/2' && document.querySelectorAll('.fl-q')[0].querySelectorAll('.fl-opt.ok').length===1 && document.querySelectorAll('.fl-q')[0].querySelectorAll('.fl-opt.bad').length===0`), 'quiz: correct answer -> marked ok, score 1/2');
    await c.ev(`document.querySelector('.fl-retry').click()`); await sl(200);
    ok(await c.ev(`document.getElementById('fl-score').textContent==='Quiz 0/1' && ![...document.querySelectorAll('.fl-q')[0].querySelectorAll('.fl-opt')].some(b=>b.disabled)`), 'quiz: "Try again" resets the question');
    await c.ev(`document.querySelectorAll('.fl-q')[0].querySelectorAll('.fl-opt')[${DATA.cards.find(x => String(x.id) === '4').tests[0].answer}].click()`); await sl(200);
    await c.ev(`document.querySelector('.fl-quiz').scrollIntoView()`); await sl(200); await c.shot(OUT + '/formulas-quiz.png');
    // copy button + related + prev/next
    ok(await c.ev(`!!document.querySelector('.fl-copy') && /Copy/.test(document.querySelector('.fl-copy').textContent)`), 'Copy LaTeX button present');
    ok(await c.ev(`document.querySelectorAll('.fl-rchip').length>=1`), 'related cards shown');
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' }); await sl(500);
    ok(await c.ev(`/#\\/f\\/5/.test(location.hash)`), 'ArrowRight goes to next card');
    ok(await c.ev(`/Lorem|undefined/.test(document.body.textContent)===false && /^[\\s\\S]*$/.test(document.title) && document.querySelector('.fl-note').textContent.indexOf('errors possible')>0 && document.getElementById('fl-report').getAttribute('href').indexOf('github.com')>0`), 'notice bar with GitHub issues link');
    // card with status? (only curated). Check a card with several formulas/variables if present
    // sanitizer unit tests
    const san = await c.ev(`(function(){var s=window.__fl.sanitizeSvg(${JSON.stringify(EVIL)});if(!s)return null;var x=new XMLSerializer().serializeToString(s);return x})()`);
    ok(!!san, 'sanitizer returns an svg for malicious input');
    ok(san && !/script|foreignObject|onload|onclick|onmouseover|javascript|evil\.example|href|style=|<image|<use|alert/i.test(san), 'sanitizer: no script/foreignObject/on*/href/javascript/external URL/style (' + (san || '').length + ' chars)');
    ok(san && /<rect/.test(san) && /<circle/.test(san) && /<text/.test(san) && /<tspan/.test(san) && /<path/.test(san) && /Hello/.test(san), 'sanitizer keeps harmless shapes and text');
    ok(await c.ev(`window.__fl.sanitizeSvg('<svg><rect></svg')===null && window.__fl.sanitizeSvg('<div>x</div>')===null && window.__fl.sanitizeSvg(123)===null`), 'sanitizer: malformed/non-svg input -> null');
    // every real svg of the data passes through
    const nsv = await c.ev(`(function(){var d=window.ALEX.formulas.cards,ok=0,tot=0;d.forEach(function(c){if(c.svg){tot++;if(window.__fl.sanitizeSvg(c.svg))ok++}});return [ok,tot]})()`);
    ok(nsv[0] === nsv[1] && nsv[1] > 0, 'all ' + nsv[1] + ' data diagrams survive sanitizing (' + nsv[0] + ')');

    // unknown id
    await c.ev(`location.hash='#/f/99999'`); await sl(400);
    ok(await c.ev(`/does not exist/.test(document.getElementById('fl-detailview').textContent)`), 'unknown id shows a message');
    // back to list
    await c.ev(`location.hash='#/'`); await sl(400);
    ok(await c.ev(`!document.getElementById('fl-listview').hidden`), 'back to list');
    // light theme
    await c.ev(`document.getElementById('theme').click()`); await sl(300);
    ok(await c.ev(`document.documentElement.getAttribute('data-theme')==='light'`), 'theme toggle switches to light'); await c.shot(OUT + '/formulas-light.png');
    await c.ev(`document.getElementById('theme').click()`);
    // reduced motion
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await c.ev(`location.hash='#/f/3'`); await sl(500);
    ok(await c.ev(`!!document.querySelector('.fl-card')`), 'reduced motion: card renders');
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

    // mobile
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
    for (const h of ['#/', '#/f/1', '#/f/4', '#/f/60', '#/f/120']) {
      await c.ev(`location.hash=${JSON.stringify(h)}`); await sl(700);
      ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+1`), 'mobile 390 px ' + h + ': no horizontal page scroll');
      if (h === '#/') await c.shot(OUT + '/formulas-390.png');
      if (h === '#/f/1') await c.shot(OUT + '/formulas-390-card.png');
    }
    // longest formula: scrolls inside card
    const longId = DATA.cards.slice().sort((a, b) => b.formulas.reduce((s, f) => s + f.t.length, 0) - a.formulas.reduce((s, f) => s + f.t.length, 0))[0].id;
    await c.ev(`location.hash='#/f/${longId}'`); await sl(700);
    ok(await c.ev(`document.documentElement.scrollWidth<=window.innerWidth+1`), 'mobile: longest formula card (#' + longId + ') no page scroll'); await c.shot(OUT + '/formulas-390-long.png');
    // burger
    await c.ev(`location.hash='#/'`); await sl(300);
    ok(await c.ev(`getComputedStyle(document.getElementById('fl-burger')).display!=='none' && getComputedStyle(document.getElementById('fl-nav')).display==='none'`), 'mobile: burger visible, nav collapsed');
    await c.ev(`document.getElementById('fl-burger').click()`); await sl(250);
    ok(await c.ev(`getComputedStyle(document.getElementById('fl-nav')).display==='flex' && document.getElementById('fl-burger').getAttribute('aria-expanded')==='true'`), 'mobile: burger opens the menu'); await c.shot(OUT + '/formulas-390-menu.png');
    await c.ev(`document.getElementById('fl-burger').click()`);

    ok(await c.ev(`performance.getEntriesByType('resource').every(function(e){return new URL(e.name).hostname===''})`), 'no external requests');
    ok(c.errs.length === 0, 'no JS errors (' + c.errs.length + ')'); c.errs.forEach(e => console.log('    ' + e));
  } catch (e) { ok(false, 'browser test exception: ' + e.message + '\n' + e.stack); }
  c.kill();
}

(async () => {
  staticChecks();
  if (!process.argv.includes('--no-browser')) await browser();
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
})();
