/* Alexandria front end. Vanilla JS, no external resources. All DOM is built with
 * createElement/textContent; the Markdown renderer only emits whitelisted elements. */
(function () {
  'use strict';
  // ---------- UI strings (English core) ----------
  // All user-visible text lives here, keyed by name. Later translations: see docs/I18N.md.
  var T = {
    q0: "AI draft",
    q1: "Mechanically cleaned",
    q2: "AI review (Sonnet)",
    q3: "Review + fact check",
    q0s: "Draft",
    q1s: "Cleaned",
    q2s: "Review",
    q3s: "Fact check",
    stPlanned: "Planned",
    stDrafted: "Drafted",
    stGateFailed: "Check failed",
    stReviewed: "Reviewed",
    stApproved: "Approved",
    stPublished: "Published",
    lenShort: "Short (< 720 words)",
    lenMedium: "Medium (720–860)",
    lenLong: "Long (> 860)",
    imgRead: "Read on Wikipedia ↗",
    imgNote: "Image matched automatically – ",
    imgReport: "report an error",
    reportError: "Report an error",
    opensGitHub: "opens GitHub",
    imgEnlarge: "Enlarge image",
    close: "Close",
    imgThanks: "Images from Wikimedia Commons, background from Wikipedia. Thanks to the Wikimedia volunteers. Support Wikipedia: ",
    imgPre: "Photo/image: ",
    imgPrePd: "Image: ",
    imageDialog: "Image: ",
    imageOfArticle: "Article image",
    imgOwn: "Image: \u00a9 Domvs Avrea O.P.N GmbH",
    openFactCheck: "Open fact check",
    loadErr: "Could not load data: ",
    loadErrHint: ". Please run tools/alex_site.py.",
    qb2: "AI review",
    sensitive: "Sensitive \u00b7 Caution",
    sensitiveTip: "Sensitive topic: raw AI draft, not reviewed by humans",
    openChecks: "Open fact checks",
    moreTopics: "More topics",
    minShort: " min",
    minRead: " min read",
    wordsSfx: " words",
    navOpen: "Open navigation",
    navClose: "Close navigation",
    home: "Home",
    domains: "Domains",
    statistics: "Statistics",
    search: "Search",
    knowledgeTree: "Knowledge tree",
    domainsAria: "Domains",
    toggleSfx: " expand/collapse",
    overview: "Overview",
    error: "Error: ",
    notFound: "Not found",
    err404: "Error 404",
    noSuchPage: "This page does not exist. ",
    toHome: "Back to home",
    breadcrumb: "Breadcrumb",
    articlesLow: "articles",
    pctReviewed: " % reviewed",
    readArticle: "Read article",
    showAnother: "Show another",
    searchHero: "Search knowledge …",
    searchKnowledge: "Search knowledge",
    searchBtn: "Search",
    heroEyebrow: "AI encyclopedia · ",
    heroLead: "An encyclopedia written by AI. Every text is an AI draft and not yet approved by humans; every page shows openly how far it has been checked.",
    popular: "Popular:",
    allDomains: "All domains",
    viewStatus: "View review status",
    keyFigures: "Key figures",
    articles: "Articles",
    words: "Words",
    aiReview: "AI review",
    withFactCheck: "with fact check",
    openVerify: "open [VERIFY]",
    humanApproved: "human-approved",
    overviewEyebrow: "Overview",
    domainsLead: "Each domain shows its article count, review status and three entry points.",
    freshEyebrow: "Freshly checked",
    freshTitle: "Recently improved",
    freshLead: "Articles that recently received a review, fact check or corrections.",
    browseEyebrow: "Browse",
    discoverTitle: "Discover",
    discoverLead: "A random article, plus entry points via search.",
    popularSearches: "Popular searches",
    tip: "Tip: ",
    tipText: " focuses the search. Typos, synonyms and abbreviations are understood.",
    directory: "Directory",
    azIndex: "A–Z index",
    chooseLetter: "Choose a letter",
    filterDomains: "Filter domains",
    filterDomainsAria: "Filter domains",
    overviewCap: "Overview",
    domainsWith: " domains with ",
    domainsLead2: " articles. Each domain is divided into subtopics; each article shows its review status.",
    of: " of ",
    domainsSfx: " domains",
    domainEyebrow: "Domain",
    sensDomainNote: ". Sensitive area, use with caution: AI drafts not reviewed by humans.",
    articlesCap: "Articles",
    subtopics: "Subtopics",
    startHere: "Start here",
    subtopicsAria: "Subtopics",
    jumpTo: "Jump to:",
    articlesSfx: " articles",
    statusColon: "Status: ",
    reviewStatusOfArticle: "Review status of this article",
    q0Tip: "First text produced by a language model (NVIDIA Nemotron)",
    q1Tip: "Formal gate check and automatic corrections",
    q2Tip: "Revised by Claude Sonnet",
    assessment: " · Assessment: ",
    readyApproval: "ready for approval",
    pendingSource: "pending source check",
    factCheck: "Fact check",
    confirmed: " confirmed, ",
    partly: " partly, ",
    refuted: " refuted",
    factCheckTip: "Automated comparison against web search (AI-assisted)",
    factsFixed: "Facts corrected",
    factsFixedTip: "Statements were corrected after the fact check",
    sensTipFull: "Sensitive topic (for example religion, medicine, law, finance or conflict): raw AI draft, not reviewed by humans",
    verifyTip: "Flagged statements could not be confirmed",
    noticeStrong: "AI-generated, not approved by humans. ",
    noticeText: "This text was written by a language model and has not been reviewed by humans. Mistakes are possible",
    noticeSens: ". Caution, sensitive topic: statements may be wrong, one-sided or incomplete. Do not use it for medical, legal, financial or religious decisions; check reliable sources.",
    slidesBtnTip: "Read the article as slides (key S)",
    readAsSlides: "Read as slides ",
    toc: "Table of contents",
    contents: "Contents",
    reviewNotes: "Review and correction notes",
    sourcesChecks: "Sources & checks",
    sourcesChecksLead: "AI-written, reviewed by AI agents against web sources; not human-verified",
    lastReviewed: "Last reviewed/check",
    reviewNotRecorded: "not recorded",
    changelog: "Changelog",
    reviewKindFactcheck: "fact check",
    reviewKindReview: "AI review",
    reviewKindFix: "mechanical corrections",
    glossaryTerm: "Glossary term",
    glossarySource: "Source",
    glossaryClose: "Close glossary",
    glossaryNotice: "AI-written glossary; reviewed source mapping, not human-verified",
    nextInPath: "Next in path",
    statusChecked: "checked",
    statusCorrected: "corrected",
    statusRemoved: "removed as unverified",
    noStatementChecks: "No statement-level check data is available for this article.",
    noSource: "No source",
    reviewNotesCount: "Review notes (count only): ",
    fixNotesCount: "Corrections (count only): ",
    nonEnglishExcluded: "Non-English notes excluded: ",
    mechFixes: "Mechanical corrections",
    sources: "Sources",
    fcSites: "Websites consulted in the fact check (",
    fcSitesEnd: " statements checked):",
    noSources: "No sources in the text. Evidence is still missing and must be added before approval.",
    keepReading: "Keep reading",
    relatedArticles: "Related articles",
    prevNextAria: "Previous and next article in ",
    prev: "← Previous",
    next: "Next →",
    offlineNote: "Offline view (file://): review notes and sources are only loaded through a web server.",
    slKeyfacts: "Key facts",
    timeline: "Timeline",
    slBullets: "Key points",
    slDefinition: "Definition",
    slCompare: "Comparison",
    slProcess: "Process",
    slCallout: "Remember",
    slQuiz: "Quiz",
    slSummary: "Summary",
    didYouKnow: "Did you know?",
    quote: "Quote",
    title: "Title",
    tocEnd: "Related articles and review notice",
    keyTermInText: "Key term in the text",
    atAGlance: "At a glance",
    whatIsIt: "What is it?",
    fillBlank: "Fill in the blank: ",
    takeAway: "Take away",
    testYourself: "Test yourself",
    example: "Example: ",
    answer: "Answer",
    revealAnswer: "Reveal answer",
    inArticle: "In the article: ",
    progressRing: "Progress ring",
    slidesToc: "Slides table of contents",
    tocClose: "Close table of contents",
    switchMode: "Switch between teaching slides and full-text slides",
    slideView: "Slide view: ",
    backToArticle: "Back to article",
    textSmaller: "Smaller text",
    textLarger: "Larger text",
    fullscreen: "Fullscreen",
    lightDark: "Light/dark",
    prevSlide: "Previous slide",
    nextStep: "Next step or next slide",
    progress: "Progress",
    slidesTitleSfx: " – Slides – Alexandria",
    slidesSfx: " slides",
    teachAi: "Teaching slides: AI-generated, checked against the text",
    teachAuto: "Teaching slides: generated automatically from the text",
    teachTip: "Teaching slides are a short version; the article is authoritative",
    fullTextSlides: "Full-text slides",
    hBrowse: " browse · ",
    hShowAll: " show all · ",
    hFullText: " full text · ",
    hContents: " contents · ",
    hFullscreen: " fullscreen · ",
    hTextSize: " text size · ",
    hBack: " back",
    startSlides: "Start slides",
    slNoticeStrong: "Review notice: AI draft, not approved by humans. ",
    reviewStatusColon: "Review status: ",
    slSensNote: " Sensitive area, please do not use for medical, legal, financial or religious decisions.",
    statement: " statement",
    statements: " statements",
    verifyMarked: " marked [VERIFY]: not confirmed, please check yourself.",
    slTeachNote: " Teaching slides are a shortened version; when in doubt, the article text applies.",
    fullArticle: "Read the full article",
    startOver: "Start over",
    article: "Article",
    term: "Term",
    searchMobile: "Search (mobile)",
    smartSearch: "Smart search",
    searchColon: "Search: ",
    tryThese: "Try:",
    searchHelp: "Typos, prefixes, synonyms and abbreviations are understood.",
    hExact: " – exact phrase",
    hExclude: " – exclude a word",
    hSyn: " – synonyms and abbreviations",
    hTypo: " – typo",
    hFocus: " focus search · ",
    hResults: " result list · ",
    hClear: " clear",
    searching: "Searching …",
    results: " results",
    sortOrder: "Sort order",
    relevance: "Relevance",
    length: "Length",
    qualityStatus: "Quality/status",
    sortBy: "Sort by: ",
    didYouMean: "Did you mean: ",
    showMore: "Show more",
    noResults: "No results.",
    noResultsHelp: "Try fewer words, remove filters or check the spelling.",
    suggestions: "Suggestions:",
    filter: "Filter",
    active: " active)",
    quality: "Quality",
    status: "Status",
    more: "More",
    sensOnly: "Sensitive articles only",
    withOpenVerify: "With open [VERIFY]",
    resetFilters: "Reset filters",
    qualityLevelsColon: "Quality levels: ",
    sensNoReview: "sensitive without review",
    reviewStatus: "Review status",
    progressAndStatus: "Progress and review status",
    asOf: "As of ",
    noneApprovedA: ". None of the ",
    noneApprovedB: " articles has been approved by humans.",
    qualityLevels: "Quality levels",
    byLevel: "Distribution by level",
    statusPerCatalog: "Status per catalog.json",
    progressByDomain: "Progress by domain",
    barLead: "Bar length = number of articles, colors = quality levels.",
    tableByDomain: "Table by domain",
    details: "Details",
    progressByDomainCap: "Progress by domain",
    sensNoReviewCap: "Sensitive without review",
    openItems: "Open items",
    openVerifyCap: "Open [VERIFY] (",
    articlesClose: " articles)",
    verifyLead: "Statements the fact check could not confirm.",
    humanReview: "Human review",
    sensNoReviewList: "Sensitive articles without review (",
    humanReviewLead: "Religion, law, medicine, finance: 100 % human review before approval.",
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
    narrPlay: "Play narrated",
    narrPause: "Pause",
    narrResume: "Resume",
    narrStop: "Stop",
    narrVoice: "Voice",
    narrTempo: "Tempo",
    narrNoVoice: "No English voice installed on this device",
    narrError: "Speech error. Paused.",
    narrPaused: "Narration paused",
    narrEnded: "Narration finished"
  };
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : 'web/'; })();
  var FILE = location.protocol === 'file:';
  var Q_LABEL = [T.q0, T.q1, T.q2, T.q3];
  var Q_SHORT = [T.q0s, T.q1s, T.q2s, T.q3s];
  var ST_LABEL = { planned: T.stPlanned, drafted: T.stDrafted, gate_failed: T.stGateFailed, reviewed: T.stReviewed, approved: T.stApproved, published: T.stPublished };
  var LEN_LABEL = { short: T.lenShort, medium: T.lenMedium, long: T.lenLong };
  var APP = { cache: {}, engine: null, enginePromise: null };

  // ---------- helpers ----------
  function el(tag, props) {
    var n = document.createElement(tag), i, c;
    if (props) for (var k in props) {
      var v = props[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) { c.forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); }
      else n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function $(s, r) { return (r || document).querySelector(s); }
  function parts(list) { return list.map(function (p) { return p.m ? el('mark', { text: p.t }) : document.createTextNode(p.t); }); }
  function nf(n) { return Number(n).toLocaleString('en-US'); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function A(href, text, cls, extra) { var o = { href: href, text: text, class: cls }; if (extra) for (var k in extra) o[k] = extra[k]; return el('a', o); }
  function reportIssueHref(a) {
    var title = '[Alexandria] ' + a.t;
    var body = 'Article ID: ' + a.id + '\nTitle: ' + a.t + '\nURL: ' + location.href + '\n\n';
    return 'https://github.com/Babybounce500/alexandria/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadData(name) {
    if (APP.cache[name]) return APP.cache[name];
    var p;
    if (FILE) {
      p = loadScript(BASE + 'data/' + name + '.js').then(function () { return window.ALEX[name]; });
    } else {
      p = fetch(BASE + 'data/' + name + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { return loadScript(BASE + 'data/' + name + '.js').then(function () { return window.ALEX[name]; }); });
    }
    APP.cache[name] = p; return p;
  }
  // ---------- Wikimedia-Commons-Bilder (Daten: web/data/images.json, nur status ok) ----------
  // Nur Thumbs von upload.wikimedia.org; alles andere wird nie geladen. Texte nur per textContent.
  var IMG_HOSTS = { 'upload.wikimedia.org': 1 };
  // Eigenbilder (own: true, Daniels Bilder): nur relativer Pfad images/own/<datei> von derselben Origin (BASE), nie ein externer Host. Alles andere wird verworfen.
  var OWN_RE = /^images\/own\/[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$/;
  var IMG_TXT = {
    read: T.imgRead, note: T.imgNote,
    report: T.imgReport, open: T.imgEnlarge, close: T.close,
    thx: T.imgThanks,
    pre: T.imgPre, prePd: T.imgPrePd
  };
  var ISSUES_URL = 'https://github.com/Babybounce500/alexandria/issues';
  var DONATE_URL = 'https://donate.wikimedia.org';
  function loadImages() {
    if (!APP.imgP) APP.imgP = loadData('images').then(function (d) { return d && typeof d === 'object' ? d : {}; }).catch(function () { return {}; });
    return APP.imgP;
  }
  function loadGlossary() {
    if (!APP.glossaryP) APP.glossaryP = loadData('glossary').then(function (d) { return d && Array.isArray(d.items) ? d : { items: [] }; }).catch(function () { return { items: [] }; });
    return APP.glossaryP;
  }
  function loadPaths() {
    if (!APP.pathsP) APP.pathsP = loadData('paths').then(function (d) { return d && Array.isArray(d.items) ? d : { items: [] }; }).catch(function () { return { items: [] }; });
    return APP.pathsP;
  }
  function safeThumb(u, px) {
    try {
      var x = new URL(String(u || '')); if (x.protocol !== 'https:') return '';
      if (x.hostname === 'thumb.wikimedia.org') x.hostname = 'upload.wikimedia.org';
      if (!IMG_HOSTS[x.hostname] || !/^\/wikipedia\/(commons|en)\//.test(x.pathname)) return '';
      x.search = ''; x.hash = '';
      if (px && /\/thumb\/.*\/960px-[^/]+$/.test(x.pathname)) x.pathname = x.pathname.replace(/\/960px-([^/]+)$/, '/' + px + 'px-$1');
      return x.href;
    } catch (e) { return ''; }
  }
  function safeLink(u, re) { try { var x = new URL(String(u || '')); if (x.protocol === 'http:' && /creativecommons\.org$/.test(x.hostname)) x.protocol = 'https:'; return x.protocol === 'https:' && re.test(x.hostname) ? x.href : ''; } catch (e) { return ''; } }
  function normImg(e) {
    if (!e || typeof e !== 'object' || (e.status && e.status !== 'ok')) return null;
    var w = +e.w, h = +e.h;
    if (e.own === true) {
      var rp = String(e.thumb || '');
      if (!OWN_RE.test(rp) || !(w >= 50 && w <= 6000 && h >= 50 && h <= 6000)) return null;
      return { own: true, thumb: BASE + rp, raw: rp, w: Math.round(w), h: Math.round(h), license: S_(e.license, 40), author: S_(e.author, 110), licenseUrl: '', commonsUrl: '', wikipediaUrl: '' };
    }
    var th = safeThumb(e.thumb);
    if (!th || !(w >= 50 && w <= 6000 && h >= 50 && h <= 6000)) return null;
    return { thumb: th, raw: e.thumb, w: Math.round(w), h: Math.round(h), license: S_(e.license, 40), author: S_(e.author, 110), 
      licenseUrl: safeLink(e.licenseUrl, /(^|\.)creativecommons\.org$/),
      commonsUrl: safeLink(e.commonsUrl, /^commons\.wikimedia\.org$/), wikipediaUrl: safeLink(e.wikipediaUrl, /(^|\.)wikipedia\.org$/) };
  }
  function imgFor(id) {
    var d = APP.images && APP.images[id], im = normImg(d); if (!im) return null;
    im.more = arr(d.more, 4).map(normImg).filter(Boolean); return im;
  }
  function extA(href, text, cls) { return el('a', { href: href, class: cls, target: '_blank', rel: 'noopener noreferrer', text: text }); }
  // Urheber, Lizenz (verlinkt), Wikimedia Commons (verlinkt). sep: ', ' (Artikel) oder ' \u00b7 ' (Folien)
  function imgCaptionParts(im, slide) {
    if (im.own) return [document.createTextNode(T.imgOwn)];
    var p = [], sep = slide ? ' \u00b7 ' : ', ';
    if (slide) { if (im.author) { p.push(document.createTextNode(im.author)); p.push(document.createTextNode(sep)); } }
    else p.push(document.createTextNode(im.author ? IMG_TXT.pre + im.author + ', ' : IMG_TXT.prePd));
    if (im.license) p.push(im.licenseUrl ? extA(im.licenseUrl, im.license, 'lic') : el('span', { class: 'lic', text: im.license }));
    p.push(document.createTextNode(slide ? sep : ', via ')); p.push(im.commonsUrl ? extA(im.commonsUrl, 'Wikimedia Commons', 'cm') : document.createTextNode('Wikimedia Commons'));
    return p;
  }
  function imgEl(im, title, cls, opts) {
    var n = el('img', { src: im.own ? im.thumb : safeThumb(im.raw, opts && opts.px), alt: title, width: im.w, height: im.h, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer-when-downgrade', class: cls });
    return n;
  }
  function fitPx(im, maxW, maxH) { var s = Math.min(maxW / im.w, maxH / im.h, 1); return Math.max(60, Math.round(im.w * s)); }
  function wpButton(im, cls) { return im.wikipediaUrl ? extA(im.wikipediaUrl, IMG_TXT.read, cls || 'knopf knopf-zweit wpbtn') : null; }
  function thxLine(cls) {
    return el('p', { class: cls || 'aimg-thx' }, IMG_TXT.thx, extA(DONATE_URL, 'donate.wikimedia.org'));
  }
  var LB = null;
  function closeLightbox() {
    if (!LB) return; document.removeEventListener('keydown', LB.onkey, true);
    if (LB.root.parentNode) LB.root.parentNode.removeChild(LB.root); document.body.classList.remove('lb-on');
    var f = LB.from; LB = null; if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) { } }
  }
  function openLightbox(im, title, from) {
    closeLightbox();
    var img = imgEl(im, title, 'lb-img'); img.removeAttribute('loading');
    var cap = el('figcaption', { class: 'lb-cap' }, imgCaptionParts(im));
    var close = el('button', { type: 'button', class: 'icon lb-x', 'aria-label': IMG_TXT.close + ' (Esc)', onclick: closeLightbox }, svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'));
    var root = el('div', { class: 'lb', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.imageDialog + title, onclick: function (e) { if (e.target === root || e.target.classList.contains('lb-fig')) closeLightbox(); } },
      close, el('figure', { class: 'lb-fig' }, img, cap));
    img.addEventListener('error', function () { closeLightbox(); });
    LB = { root: root, from: from };
    LB.onkey = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLightbox(); } else if (e.key === 'Tab') { e.preventDefault(); close.focus(); } };
    document.addEventListener('keydown', LB.onkey, true);
    document.body.appendChild(root); document.body.classList.add('lb-on'); close.focus({ preventScroll: true });
  }
  // Artikelfigur: Bild, Caption, Wikipedia-Knopf, Hinweis
  function articleFigure(im, title) {
    var px = fitPx(im, 340, 380);
    var img = imgEl(im, title, 'aimg-i');
    var open = el('button', { type: 'button', class: 'aimg-open', 'aria-label': IMG_TXT.open + ': ' + title, title: IMG_TXT.open, onclick: function () { openLightbox(im, title, open); } }, img);
    var fig = el('figure', { class: 'aimg-fig' }, open, el('figcaption', null, imgCaptionParts(im)));
    var act = im.own ? null : el('div', { class: 'aimg-act' }, wpButton(im), el('p', { class: 'aimg-note' }, IMG_TXT.note, extA(ISSUES_URL, IMG_TXT.report)));
    var box = el('aside', { class: 'aimg', 'aria-label': T.imageOfArticle, style: '--iw:' + px + 'px' }, fig, act);
    img.addEventListener('error', function () { fig.hidden = true; box.classList.add('noimg'); });
    return box;
  }
  // Folienfigur: kein Text ueber dem Bild (CC BY-SA), Caption darunter
  function slideFigure(im, title, small) {
    var img = imgEl(im, title, 'sl-img', small ? { px: 500 } : null);
    var fig = el('figure', { class: 'sl-fig' + (small ? ' sm' : '') }, img, el('figcaption', null, imgCaptionParts(im, true)));
    img.addEventListener('error', function () { fig.hidden = true; if (fig.parentNode) { fig.parentNode.classList.remove('has-img'); fig.parentNode.classList.remove('has-fig'); } });
    return fig;
  }
  // Older builds of tree/index/article data may still carry the German group name.
  function subName(s) { return s === 'Weitere Themen' ? T.moreTopics : s; }
  function loadArticle(id) {
    var key = 'a:' + id;
    if (APP.cache[key]) return APP.cache[key];
    var p;
    function fallback() {
      return Promise.all([loadData('corpus'), loadData('related')]).then(function (r) {
        var it = APP.byId[id]; if (!it) throw new Error('not found');
        return { id: id, t: it.t, d: it.d, dn: it.dn, sub: it.sub, md: r[0][id], w: it.w, st: it.st, s: it.s, q: it.q, stg: it.stg, v: it.v, rn: [], fn: [], gate: [], fc: null, urls: [], fcs: [],
          rel: (r[1][id] || []).map(function (x) { return { id: x[0], t: APP.byId[x[0]].t, sc: x[1], ex: x[2] }; }), partial: true };
      });
    }
    if (FILE) p = fallback();
    else p = fetch(BASE + 'a/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(fallback);
    p = p.then(function (a) { if (a && a.sub) a.sub = subName(a.sub); return a; });
    APP.cache[key] = p; return p;
  }
  function getEngine() {
    if (APP.engine) return Promise.resolve(APP.engine);
    if (!APP.enginePromise) APP.enginePromise = Promise.all([loadData('index'), loadData('corpus')]).then(function (r) {
      APP.engine = window.AlexSearch.create(r[0], r[1]); return APP.engine;
    });
    return APP.enginePromise;
  }

  // ---------- markdown ----------
  var SAFE_URL = /^(https?:\/\/|mailto:)/i;
  var GLOSS_POPUP = null;
  function closeGlossPopup(restore) {
    var p = GLOSS_POPUP; if (!p) return;
    GLOSS_POPUP = null;
    document.removeEventListener('keydown', p.onkey, true);
    document.removeEventListener('click', p.onoutside, true);
    if (p.root.parentNode) p.root.parentNode.removeChild(p.root);
    if (p.button) {
      p.button.setAttribute('aria-expanded', 'false');
      if (restore !== false) { try { p.button.focus(); } catch (e) {} }
    }
  }
  function openGlossPopup(button, item) {
    closeGlossPopup(false);
    var root = el('div', { class: 'gloss-popup', role: 'dialog', 'aria-modal': 'false', 'aria-label': item.term, id: 'gloss-popup' });
    var close = el('button', { type: 'button', class: 'gloss-close', 'aria-label': T.glossaryClose, text: T.close, onclick: function () { closeGlossPopup(); } });
    root.appendChild(el('div', { class: 'gloss-pop-head' }, el('strong', { text: item.term }), close));
    root.appendChild(el('p', { text: item.definition }));
    if (/^https?:\/\//i.test(item.source || '')) root.appendChild(el('a', { href: item.source, rel: 'noopener noreferrer nofollow', target: '_blank', text: item.source }));
    root.appendChild(el('p', { class: 'meta', text: T.glossaryNotice }));
    document.body.appendChild(root);
    button.setAttribute('aria-expanded', 'true'); button.setAttribute('aria-controls', 'gloss-popup');
    var rect = button.getBoundingClientRect(), w = root.offsetWidth || 280, h = root.offsetHeight || 160;
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - w - 8));
    var top = rect.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, rect.top - h - 6);
    root.style.left = left + 'px'; root.style.top = top + 'px';
    var onkey = function (e) { if (e.key === 'Escape') { e.preventDefault(); closeGlossPopup(); } };
    var onoutside = function (e) { if (!root.contains(e.target) && e.target !== button) closeGlossPopup(false); };
    GLOSS_POPUP = { root: root, button: button, onkey: onkey, onoutside: onoutside };
    document.addEventListener('keydown', onkey, true);
    setTimeout(function () { if (GLOSS_POPUP && GLOSS_POPUP.root === root) document.addEventListener('click', onoutside, true); }, 0);
    close.focus();
  }
  function glossaryButton(item, key) {
    return el('button', { type: 'button', 'class': 'gloss-term', 'data-term': key, 'aria-expanded': 'false',
      'aria-label': T.glossaryTerm + ': ' + item.term,
      onclick: function (e) { e.preventDefault(); e.stopPropagation(); openGlossPopup(this, item); } }, item.term);
  }
  function escapeRegExp(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function linkGlossaryTerms(root, items) {
    var map = {}, choices = [];
    (items || []).forEach(function (item) {
      if (!item || !item.term || !item.definition) return;
      var key = String(item.term).toLowerCase().replace(/\s+/g, ' ').trim();
      if (map[key]) return;
      map[key] = item; choices.push({ key: key, term: String(item.term) });
    });
    if (!choices.length) return;
    choices.sort(function (a, b) { return b.term.length - a.term.length; });
    var re = new RegExp('(^|[^A-Za-z0-9_])(' + choices.map(function (x) { return escapeRegExp(x.term); }).join('|') + ')(?=$|[^A-Za-z0-9_])', 'gi');
    var used = {}, nodes = [], walker = document.createTreeWalker(root, 4, null);
    while (walker.nextNode()) {
      var n = walker.currentNode, p = n.parentNode, skip = false;
      while (p && p !== root) {
        if (/^(A|H[1-6]|CODE|PRE|SCRIPT|STYLE|BUTTON|TEXTAREA)$/.test(p.tagName)) { skip = true; break; }
        p = p.parentNode;
      }
      if (!skip && n.nodeValue) nodes.push(n);
    }
    nodes.forEach(function (n) {
      var text = n.nodeValue, last = 0, matched = false, frag = document.createDocumentFragment(), m;
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        var key = m[2].toLowerCase().replace(/\s+/g, ' ').trim(), item = map[key];
        if (!item || used[key]) continue;
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        frag.appendChild(document.createTextNode(m[1]));
        frag.appendChild(glossaryButton(item, key));
        used[key] = true; matched = true; last = m.index + m[0].length;
      }
      if (matched) { frag.appendChild(document.createTextNode(text.slice(last))); n.parentNode.replaceChild(frag, n); }
    });
  }
  /* wikilinks:start  Erstes Vorkommen eines Wortes mit eigenem Artikel wird verlinkt. */
  var WL_STOP = ' time set work form state group order field power light point line case part system model value number term type use area base mass force change process study method result example history world life water energy space level rate code data function structure theory practice century modern ancient early late north south east west people man woman city country language music art book name word day year other bond current charge cell class key tree map play game test control design style market right law kilometre kilometres metre metres mathematics literature human dialogue festival debate management communications communication artist artists scaffolding instrumental internet insurance '.split(' ');
  function wikiMatches(text, titleMap, a, used, norm) {
    var toks = [], re = /[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu, m, out = [];
    while ((m = re.exec(text))) toks.push([m.index, m.index + m[0].length]);
    var near = {}; (a.rel || []).forEach(function (r) { near[r.id] = 1; });
    for (var i = 0; i < toks.length; i++) {
      for (var n = Math.min(6, toks.length - i); n > 0; n--) {
        var from = toks[i][0], to = toks[i + n - 1][1], raw = text.slice(from, to), key = norm(raw).replace(/\s+/g, ' ');
        var list = titleMap[key] || (/[^s]s$/.test(key) ? titleMap[key.slice(0, -1)] : null);
        if (!list) continue;
        var same = list.filter(function (x) { return x.d === a.d || near[x.id]; }), hit = same[0] || (list.length === 1 ? list[0] : null);
        if (!hit || hit.id === a.id || used[hit.id] || norm(hit.t) === norm(a.t)) break;
        if (n === 1) {
          if (raw.length < 4 || WL_STOP.indexOf(key) >= 0 || WL_STOP.indexOf(key.replace(/s$/, '')) >= 0) break;
          if (!same.length && raw.length < 8) break;   /* kurze Einzelwörter nur im selben Gebiet */
        }
        used[hit.id] = 1; out.push([from, to, hit.id]); i += n - 1; break;
      }
    }
    return out;
  }
  /* wikilinks:end */
  function linkArticleTerms(root, a) {
    if (!APP.titleMap) return;
    var used = {}, nodes = [], walker = document.createTreeWalker(root, 4, null), count = 0;
    while (walker.nextNode()) {
      var node = walker.currentNode, p = node.parentNode, skip = false;
      while (p && p !== root) { if (/^(A|H[1-6]|CODE|PRE|SCRIPT|STYLE|BUTTON|TEXTAREA)$/.test(p.tagName)) { skip = true; break; } p = p.parentNode; }
      if (!skip && node.nodeValue) nodes.push(node);
    }
    nodes.forEach(function (node) {
      if (count >= 40) return;
      var text = node.nodeValue, found = wikiMatches(text, APP.titleMap, a, used, window.AlexSearch.norm), last = 0;
      if (!found.length) return;
      var frag = document.createDocumentFragment();
      found.forEach(function (f) {
        frag.appendChild(document.createTextNode(text.slice(last, f[0])));
        frag.appendChild(el('a', { href: '#/a/' + f[2], class: 'wikilink', text: text.slice(f[0], f[1]), title: APP.byId[f[2]].t }));
        last = f[1]; count++;
      });
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  function inline(str, ctx) {
    var out = [], re = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|((?<![\w])_[^_\n]+_(?![\w]))|(\[[^\]\n]+\]\([^)\s]+\))|(\[VERIFY\])/g, last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push(str.slice(last, m.index));
      var t = m[0];
      if (m[1]) out.push(el('code', { text: t.slice(1, -1) }));
      else if (m[2]) out.push(el('strong', null, inline(t.slice(2, -2), ctx)));
      else if (m[3]) out.push(el('em', null, inline(t.slice(1, -1), ctx)));
      else if (m[4]) out.push(el('em', null, inline(t.slice(1, -1), ctx)));
      else if (m[5]) {
        var mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
        if (SAFE_URL.test(mm[2])) out.push(el('a', { href: mm[2], rel: 'noopener noreferrer nofollow', target: '_blank' }, inline(mm[1], ctx)));
        else out.push(mm[1]);
      } else if (m[6]) out.push(el('mark', { class: 'verify', title: T.openFactCheck, text: '[VERIFY]' }));
      last = m.index + t.length;
    }
    if (last < str.length) out.push(str.slice(last));
    return out;
  }
  function slugify(s) { return window.AlexSearch.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section'; }
  function plainInline(s) { return s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, ''); }

  function renderMarkdown(md, ctx) {
    var lines = md.replace(/\r\n?/g, '\n').split('\n'), root = document.createDocumentFragment(), toc = [], used = {};
    var i = 0, inSee = false;
    function isBlockStart(l) { return /^(#{1,6}\s|```|>\s?|\s*([-*+]|\d+\.)\s+|\s*(-{3,}|\*{3,})\s*$|\|)/.test(l); }
    function linkTitle(text) {
      var id = ctx && ctx.linkTitle ? ctx.linkTitle(plainInline(text).trim()) : null;
      return id ? el('a', { href: '#/a/' + id, text: plainInline(text).trim() }) : null;
    }
    while (i < lines.length) {
      var l = lines[i], m;
      if (!l.trim()) { i++; continue; }
      if ((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))) {
        var lvl = Math.min(m[1].length, 4), txt = plainInline(m[2]);
        var rel = /^Related:\s*(.+)$/i.exec(txt);
        if (rel) {
          var p = el('p', { class: 'related-line' }, el('strong', { text: 'Verwandt: ' }));
          rel[1].split('|').forEach(function (x, ix) { if (ix) p.appendChild(document.createTextNode(' · ')); var a = linkTitle(x); p.appendChild(a || document.createTextNode(x.trim())); });
          root.appendChild(p); inSee = false; i++; continue;
        }
        var id = slugify(txt); if (used[id]) { used[id]++; id += '-' + used[id]; } else used[id] = 1;
        inSee = /^(see also|related( topics| concepts)?|siehe auch)$/i.test(txt.trim());
        var tag = 'h' + Math.max(lvl, 2);
        root.appendChild(el(tag, { id: 'sec-' + id }, inline(m[2], ctx)));
        if (lvl <= 3) toc.push({ level: Math.max(lvl, 2), text: txt, id: 'sec-' + id });
        i++; continue;
      }
      if (/^```/.test(l)) {
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++; root.appendChild(el('pre', null, el('code', { text: code.join('\n') }))); continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { root.appendChild(el('hr')); i++; continue; }
      if (/^\|/.test(l) && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1])) {
        var rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        var cells = function (r) { return r.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); }); };
        var head = cells(rows[0]), body = rows.slice(2);
        root.appendChild(el('div', { class: 'tablewrap' }, el('table', null,
          el('thead', null, el('tr', null, head.map(function (c) { return el('th', { scope: 'col' }, inline(c, ctx)); }))),
          el('tbody', null, body.map(function (r) { return el('tr', null, cells(r).map(function (c) { return el('td', null, inline(c, ctx)); })); })))));
        continue;
      }
      if (/^>\s?/.test(l)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        root.appendChild(el('blockquote', null, el('p', null, inline(q.join(' '), ctx)))); continue;
      }
      if (/^\s*([-*+]|\d+\.)\s+/.test(l)) {
        var stack = [], top = null;
        while (i < lines.length && lines[i].trim() && (/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
          var lm = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i]);
          if (!lm) { if (top) { var last = top.list.lastChild; if (last) last.appendChild(document.createTextNode(' ' + lines[i].trim())); } i++; continue; }
          var depth = Math.floor(lm[1].length / 2), ordered = /\d/.test(lm[2]);
          while (stack.length && stack[stack.length - 1].depth > depth) stack.pop();
          if (!stack.length || stack[stack.length - 1].depth < depth) {
            var ul = el(ordered ? 'ol' : 'ul');
            if (stack.length) { var par = stack[stack.length - 1].list.lastChild; (par || stack[stack.length - 1].list).appendChild(ul); } else root.appendChild(ul);
            stack.push({ depth: depth, list: ul });
          }
          top = stack[stack.length - 1];
          var li = el('li'), linked = inSee ? linkTitle(lm[3]) : null;
          if (linked) li.appendChild(linked); else inline(lm[3], ctx).forEach(function (x) { li.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
          top.list.appendChild(li); i++;
        }
        continue;
      }
      var para = [l]; i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) para.push(lines[i++]);
      root.appendChild(el('p', null, inline(para.join(' '), ctx)));
    }
    return { node: root, toc: toc };
  }

  // ---------- badges ----------
  function badge(text, cls, title) { return el('span', { class: 'badge ' + (cls || ''), title: title }, text); }
  function qBadge(q) { return badge([T.q0, T.q1, T.qb2, T.q3][q], 'q' + q, Q_LABEL[q]); }
  function miniBadges(it) {
    var b = [qBadge(it.q)];
    if (it.s) b.push(badge(T.sensitive, 'warn', T.sensitiveTip));
    if (it.v) b.push(badge(it.v + ' [VERIFY]', 'warn', T.openChecks));
    return b;
  }

  // ---------- state ----------
  function boot() {
    Promise.all([loadData('index'), loadData('tree'), loadData('stats')]).then(function (r) {
      APP.index = r[0]; APP.tree = r[1]; APP.stats = r[2];
      r[0].items.forEach(function (it) { if (it.sub) it.sub = subName(it.sub); });
      r[1].forEach(function (d) { d.subs.forEach(function (g) { g.name = subName(g.name); }); });
      APP.byId = {}; APP.titleMap = {};
      r[0].items.forEach(function (it) {
        APP.byId[it.id] = it;
        var k = window.AlexSearch.norm(it.t); (APP.titleMap[k] = APP.titleMap[k] || []).push(it);
      });
      APP.domName = {}; APP.domTree = {};
      r[1].forEach(function (d) { APP.domName[d.slug] = d.name; APP.domTree[d.slug] = d; });
      APP.order = {};
      r[1].forEach(function (d) {
        var o = []; if (d.overview) o.push(d.overview);
        d.subs.forEach(function (g) { g.items.forEach(function (it) { o.push(it.id); }); });
        o.forEach(function (id, n) { APP.order[id] = { prev: o[n - 1] || null, next: o[n + 1] || null }; });
      });
      buildNav(); initSearchBox($('#q'), $('#sugg'), $('#sform'));
      window.addEventListener('hashchange', route);
      route();
    }).catch(function (e) {
      $('#main').appendChild(el('p', { class: 'err', role: 'alert', text: T.loadErr + e.message + T.loadErrHint }));
    });
  }

  function linkTitleFor(dom) {
    return function (text) {
      var l = APP.titleMap[window.AlexSearch.norm(text)];
      if (!l) return null;
      for (var i = 0; i < l.length; i++) if (l[i].d === dom) return l[i].id;
      return l[0].id;
    };
  }

  // ---------- design helpers (Kursstil) ----------
  var HUE = { 'artificial-intelligence': 172, 'antiquity': 38, 'middle-ages': 22, 'crafts-and-trades': 12, 'medieval-and-ancient-technology': 48, 'catholicism': 285, 'religions-and-philosophy': 265,
    'mathematics': 228, 'physics': 205, 'chemistry': 188, 'biology-and-nature': 138, 'earth-and-space': 215, 'medicine-and-health': 350, 'engineering-and-technology': 28, 'computing-and-programming': 155,
    'economics-finance-business': 95, 'law-and-politics': 250, 'languages-and-linguistics': 318, 'literature-and-arts': 300, 'music': 332, 'food-farming-and-home': 110, 'geography-and-cultures': 62,
    'modern-history': 8, 'psychology-society-education': 275, 'sports-and-games': 180, 'curiosities-and-legends': 330 };
  var ICON = {
    'artificial-intelligence': '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    'antiquity': '<path d="M3 21h18M5 10h14M4 8l8-5 8 5M7 10v11M12 10v11M17 10v11"/>',
    'middle-ages': '<path d="M4 21V7h3v3h2V7h6v3h2V7h3v14zM10 21v-4a2 2 0 014 0v4"/>',
    'crafts-and-trades': '<path d="M13 4l7 7M4 20l9-9"/><path d="M11 6l3-3 7 7-3 3z"/>',
    'medieval-and-ancient-technology': '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900L7 7M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100"/>',
    'catholicism': '<path d="M12 3v18M7 8h10"/>',
    'religions-and-philosophy': '<path d="M12 3l2.600 6.400L21 12l-6.400 2.600L12 21l-2.600-6.400L3 12l6.400-2.600z"/>',
    'mathematics': '<path d="M3 13h3l3 7 5-16h7"/>',
    'physics': '<circle cx="12" cy="12" r="1.600"/><ellipse cx="12" cy="12" rx="9" ry="3.600"/><ellipse cx="12" cy="12" rx="9" ry="3.600" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.600" transform="rotate(120 12 12)"/>',
    'chemistry': '<path d="M9 3h6M10 3v6l-5.500 9.500A1.500 1.500 0 005.800 21h12.400a1.500 1.500 0 001.300-2.500L14 9V3M7.500 15h9"/>',
    'biology-and-nature': '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19c3-5 6-8 10-10"/>',
    'earth-and-space': '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.200" transform="rotate(-20 12 12)"/>',
    'medicine-and-health': '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    'engineering-and-technology': '<path d="M14.700 6.300a4 4 0 00-5 5L3 18l3 3 6.700-6.700a4 4 0 005-5l-2.400 2.400-2.300-.7-.7-2.300z"/>',
    'computing-and-programming': '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    'economics-finance-business': '<path d="M3 20h18M6 16v-4M11 16V8M16 16v-6M5 8l5-4 4 3 6-4"/>',
    'law-and-politics': '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
    'languages-and-linguistics': '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    'literature-and-arts': '<path d="M5 4h13a1 1 0 011 1v14H7a2 2 0 00-2 2zM5 4v17M9 8h6"/>',
    'music': '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    'food-farming-and-home': '<path d="M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 14c0-3 2.500-5 7-5 0 3.500-3 5-7 5z"/>',
    'geography-and-cultures': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    'modern-history': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    'psychology-society-education': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 010 6M17 14c3 .5 4.500 2.500 4.500 6"/>',
    'sports-and-games': '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
    'curiosities-and-legends': '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 17l.7 1.800 1.800.7-1.800.7L19 22l-.7-1.800-1.800-.7 1.800-.7z"/>',
    '_': '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/>'
  };
  function icon(slug) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICON[slug] || ICON._;   // statische, vertrauenswürdige Konstanten
    return s;
  }
  function hue(slug) { return HUE[slug] === undefined ? 170 : HUE[slug]; }
  function readMin(w) { return Math.max(1, Math.round(w / 200)); }
  function domStyle(slug) { return '--dh:' + hue(slug); }
  function examples(slug) {
    var t = APP.domTree[slug], all = [];
    t.subs.forEach(function (g) { g.items.forEach(function (it) { if (!it.head) all.push(it); }); });
    all.sort(function (a, b) { return (b.q - a.q) || (b.w - a.w); });
    return all.slice(0, 3);
  }
  function subNames(slug) { return APP.domTree[slug].subs.map(function (g) { return g.name; }).filter(function (n) { return !/^More topics$/i.test(n); }); }
  function acard(it, extra) {
    var x = APP.byId[it.id] || it;
    return el('article', { class: 'acard' + (extra ? ' ' + extra : ''), style: domStyle(x.d) },
      el('span', { class: 'dom', text: x.dn }),
      el('h3', null, A('#/a/' + x.id, x.t, 'stretch')),
      x.sum ? el('p', { class: 'sum', text: x.sum }) : null,
      el('div', { class: 'afoot' }, miniBadges(x), el('span', { class: 'lz', text: readMin(x.w) + T.minShort })));
  }
  function svgIcon(d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s;
  }

  // ---------- navigation tree ----------
  function closeNav() {
    document.body.classList.remove('navopen');
    var b = $('#burger'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', T.navOpen);
  }
  function buildNav() {
    var nav = $('#nav'); clear(nav);
    nav.appendChild(el('div', { class: 'navtop' }, el('span', { class: 'navtitle', text: 'Navigation' }),
      el('button', { id: 'navclose', class: 'icon', type: 'button', 'aria-label': T.navClose, onclick: function () { closeNav(); $('#burger').focus(); } }, svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'))));
    nav.appendChild(el('div', { class: 'navhead' }, A('#/', T.home, null, { 'data-nav': 'home' }), A('#/domains', T.domains, null, { 'data-nav': 'domains' }),
      A('#/stats', T.statistics, null, { 'data-nav': 'stats' }), A('#/search?q=', T.search, null, { 'data-nav': 'search' }), A('https://babybounce500.github.io/alexandria-apps/', 'Code ↗', null, { rel: 'noopener' })));
    nav.appendChild(el('h2', { class: 'navh', text: T.knowledgeTree }));
    var ul = el('ul', { class: 'tree', role: 'tree', 'aria-label': T.domainsAria });
    APP.tree.forEach(function (d) {
      var sub = el('ul', { role: 'group', hidden: true });
      var li = el('li', { role: 'treeitem', 'aria-expanded': 'false', 'data-dom': d.slug, style: domStyle(d.slug) },
        el('div', { class: 'row' },
          el('button', { class: 'tog', type: 'button', 'aria-label': d.name + T.toggleSfx, onclick: function () { toggle(li); } }, '\u25B8'),
          A('#/d/' + d.slug, d.name, 'dl'), el('span', { class: 'cnt', text: String(d.count) })), sub);
      if (d.overview) sub.appendChild(el('li', { role: 'none' }, A('#/a/' + d.overview, T.overview, 'al', { 'data-id': d.overview, role: 'treeitem' })));
      d.subs.forEach(function (g) {
        var items = el('ul', { role: 'group', hidden: true });
        var sli = el('li', { role: 'treeitem', 'aria-expanded': 'false', 'data-sub': g.name },
          el('div', { class: 'row' }, el('button', { class: 'tog', type: 'button', 'aria-label': g.name + T.toggleSfx, onclick: function () { toggle(sli); } }, '\u25B8'),
            el('span', { class: 'sl', text: g.name, onclick: function () { toggle(sli); } }), el('span', { class: 'cnt', text: String(g.count) })), items);
        g.items.forEach(function (it) { items.appendChild(el('li', { role: 'none' }, A('#/a/' + it.id, it.t, 'al' + (it.head ? ' head' : ''), { 'data-id': it.id, role: 'treeitem' }))); });
        sub.appendChild(sli);
      });
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    nav.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) closeNav(); });
    $('#scrim').addEventListener('click', closeNav);
  }
  function toggle(li, force) {
    var open = force === undefined ? li.getAttribute('aria-expanded') !== 'true' : force;
    li.setAttribute('aria-expanded', open ? 'true' : 'false');
    var g = li.querySelector(':scope > ul'); if (g) g.hidden = !open;
    var t = li.querySelector(':scope > .row > .tog'); if (t) t.textContent = open ? '\u25BE' : '\u25B8';
  }
  function navSelect(dom, id) {
    var nav = $('#nav'), cur = nav.querySelector('.tree [aria-current]');
    if (cur) cur.removeAttribute('aria-current');
    nav.querySelectorAll('li[data-dom]').forEach(function (li) { if (li.dataset.dom === dom) toggle(li, true); });
    if (id) {
      var a = nav.querySelector('a[data-id="' + id + '"]');
      if (a) {
        a.setAttribute('aria-current', 'page');
        var p = a.parentNode; while (p && p !== nav) { if (p.tagName === 'LI' && p.hasAttribute('aria-expanded')) toggle(p, true); p = p.parentNode; }
        if (a.scrollIntoView && nav.offsetParent !== null) { var r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (r.top < nr.top || r.bottom > nr.bottom) nav.scrollTop += (r.top - nr.top) - nr.height / 2; }
      }
    } else {
      var d = nav.querySelector('li[data-dom="' + dom + '"] > .row > a'); if (d) d.setAttribute('aria-current', 'page');
    }
  }
  function markNav(section) {
    document.querySelectorAll('[data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === section) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  // ---------- routing ----------
  function route() {
    var h = location.hash.replace(/^#/, '') || '/', qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h, qs = new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : '');
    var main = $('#main'), m;
    closeNav();
    closeGlossPopup(false);
    var sq = $('#sq'); if (path.indexOf('/search') !== 0) { $('#q').value = ''; }
    if (!/^\/a\/[^/]+\/slides/.test(path)) closeSlides();
    var out;
    try {
      if ((m = /^\/a\/([^/]+)\/slides(?:\/(\d+))?$/.exec(path))) out = viewSlides(decodeURIComponent(m[1]), parseInt(m[2] || '1', 10) || 1);
      else if ((m = /^\/a\/(.+)$/.exec(path))) { closeSlides(); out = viewArticle(decodeURIComponent(m[1])); }
      else if ((m = /^\/d\/(.+)$/.exec(path))) out = viewDomain(decodeURIComponent(m[1]));
      else if (path === '/search') out = viewSearch(qs);
      else if (path === '/stats') out = viewStats();
      else if (path === '/domains') out = viewDomains();
      else if (path === '/' || path === '') out = viewHome();
      else out = notFound();
    } catch (e) { out = Promise.resolve(); main.textContent = T.error + e.message; if (window.console) console.error(e); }
    return out;
  }
  function setPage(title, node, dom, id, keepScroll, section) {
    var main = $('#main'); clear(main);
    if (keepScroll) node.classList.add('still');
    main.appendChild(node);
    document.title = (title ? title + ' – ' : '') + 'Alexandria';
    document.body.classList.toggle('has-tree', !!dom);
    APP.art = null; $('#rprog').style.transform = 'scaleX(0)';
    if (!keepScroll) { window.scrollTo(0, 0); }
    navSelect(dom, id);
    markNav(section || (dom ? 'domains' : ''));
    scrollUI();
  }
  function notFound() { setPage(T.notFound, el('div', { class: 'page' }, el('span', { class: 'augenbraue', text: T.err404 }), el('h1', { text: T.notFound }), el('p', null, T.noSuchPage, A('#/', T.toHome))), null, null); return Promise.resolve(); }
  function crumbs(list) {
    return el('nav', { class: 'crumbs', 'aria-label': T.breadcrumb }, el('ol', null, list.map(function (c, i) {
      return el('li', null, c[1] ? A(c[1], c[0]) : el('span', { 'aria-current': 'page', text: c[0] }));
    })));
  }
  function secHead(eyebrow, title, lead, right) {
    return el('div', { class: 'abschnitt-kopf' }, el('div', null, el('span', { class: 'augenbraue', text: eyebrow }), el('h2', { text: title }), lead ? el('p', { class: 'lead', text: lead }) : null), right || null);
  }

  // ---------- home ----------
  function stackBar(q, total, label) {
    var bar = el('div', { class: 'bar', role: 'img', 'aria-label': label });
    q.forEach(function (n, i) { if (n) bar.appendChild(el('span', { class: 'seg q' + i, style: 'width:' + (100 * n / total) + '%', title: Q_LABEL[i] + ': ' + n })); });
    return bar;
  }
  function legend() {
    return el('ul', { class: 'legend' }, [0, 1, 2, 3].map(function (i) { return el('li', null, el('span', { class: 'sw q' + i }), Q_LABEL[i]); }));
  }
  function domainCard(d) {
    var done = d.q[2] + d.q[3], ex = examples(d.slug), subs = subNames(d.slug);
    return el('article', { class: 'card', style: domStyle(d.slug), 'data-find': (d.name + ' ' + subs.join(' ')).toLowerCase() },
      el('div', { class: 'cbody' },
        el('div', { class: 'ctop' }, el('span', { class: 'glyph' }, icon(d.slug)), el('span', { class: 'cnum' }, el('strong', { text: String(d.total) }), T.articlesLow)),
        el('h3', null, A('#/d/' + d.slug, d.name, 'stretch')),
        el('p', { class: 'desc', text: subs.slice(0, 4).join(' · ') }),
        el('div', { class: 'pbar' }, stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')),
          el('span', { text: pct(done, d.total) + T.pctReviewed })),
        d.sensitive ? el('div', { class: 'badges small' }, badge(T.sensitive, 'warn', T.sensitiveTip)) : null),
      el('ul', { class: 'ex' }, ex.map(function (it) { return el('li', null, A('#/a/' + it.id, it.t, null, { title: it.t })); })));
  }
  var POP = ['neural network', 'Roman Empire', 'Black Death', 'blacksmithing', 'Transformer', 'Vikings', 'RAG', 'history of mathematics'];
  function chipRow(label, list) {
    return el('div', { class: 'chips' }, label ? el('span', { class: 'chips-label', text: label }) : null,
      list.map(function (t) { return A('#/search?q=' + encodeURIComponent(t), t, 'chip'); }));
  }
  function randomCard() {
    var items = APP.index.items, it = items[Math.floor(Math.random() * items.length)];
    var box = el('div', { class: 'disc-main', style: domStyle(it.d) },
      el('span', { class: 'augenbraue', text: it.dn + (it.sub && it.sub !== it.t ? ' · ' + it.sub : '') }),
      el('h3', null, A('#/a/' + it.id, it.t)), it.sum ? el('p', { class: 'sum', text: it.sum }) : null,
      el('div', { class: 'afoot badges' }, miniBadges(it), badge(readMin(it.w) + T.minRead, 'plain')),
      el('div', { class: 'knopf-reihe' }, A('#/a/' + it.id, T.readArticle, 'knopf'),
        el('button', { type: 'button', class: 'knopf knopf-zweit', text: T.showAnother, onclick: function () { var n = randomCard(); box.parentNode.replaceChild(n, box); } })));
    return box;
  }
  function viewHome() {
    var S = APP.stats, page = el('div', { class: 'page home' });
    var big = el('input', { type: 'search', id: 'bigq', class: 'bigq', placeholder: T.searchHero, 'aria-label': T.search, autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'bigsugg', 'aria-autocomplete': 'list' });
    var bs = el('ul', { id: 'bigsugg', class: 'sugg', role: 'listbox', hidden: true });
    var form = el('form', { class: 'hero-form', role: 'search' }, big, bs, el('button', { type: 'submit', class: 'btn', text: T.searchBtn }));
    page.appendChild(el('section', { class: 'hero', 'aria-labelledby': 'h-hero' },
      el('span', { class: 'augenbraue', text: T.heroEyebrow + S.total + ' articles · ' + S.domains.length + ' domains' }),
      el('h1', { id: 'h-hero' }, el('span', { class: 'glow', text: 'Alexandria' })),
      el('p', { class: 'lead', text: T.heroLead }),
      form, chipRow(T.popular, POP),
      el('div', { class: 'knopf-reihe' }, A('#/domains', T.allDomains, 'knopf'), A('#/stats', T.viewStatus, 'knopf knopf-zweit'))));
    initSearchBox(big, bs, form);
    var rev = S.q[2] + S.q[3];
    page.appendChild(el('ul', { class: 'kpis', 'aria-label': T.keyFigures },
      kpi(S.total, T.articles), kpi(S.domains.length, T.domains), kpi(compact(S.words), T.words),
      kpi(rev, T.aiReview + ' (' + pct(rev, S.total) + ' %)'), kpi(S.q[3], T.withFactCheck), kpi(S.verify, T.openVerify), kpi(0, T.humanApproved, 'leer')));
    var sec = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-dom' });
    sec.appendChild(secHead(T.overviewEyebrow, T.domains, T.domainsLead));
    sec.lastChild.querySelector('h2').id = 'h-dom';
    sec.appendChild(el('div', { class: 'legendrow' }, legend()));
    sec.appendChild(el('div', { class: 'raster' }, S.domains.map(domainCard)));
    page.appendChild(sec);
    var sec2 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-new' });
    sec2.appendChild(secHead(T.freshEyebrow, T.freshTitle, T.freshLead));
    sec2.lastChild.querySelector('h2').id = 'h-new';
    sec2.appendChild(el('div', { class: 'raster klein' }, S.recent.slice(0, 8).map(function (r) { return acard(r); })));
    page.appendChild(sec2);
    var sec3 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-disc' });
    sec3.appendChild(secHead(T.browseEyebrow, T.discoverTitle, T.discoverLead));
    sec3.lastChild.querySelector('h2').id = 'h-disc';
    sec3.appendChild(el('div', { class: 'discover' }, randomCard(), el('div', { class: 'panel' }, el('h2', { text: T.popularSearches }), chipRow('', POP.concat(['Egypt', 'machine learning'])),
      el('p', { class: 'meta', style: 'margin-top:16px', text: T.tip }, el('kbd', { text: '/' }), T.tipText))));
    page.appendChild(sec3);
    var sec4 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-az' });
    sec4.appendChild(secHead(T.directory, T.azIndex));
    sec4.lastChild.querySelector('h2').id = 'h-az';
    var letters = {};
    APP.index.items.slice().sort(function (a, b) { return a.t.localeCompare(b.t, 'en'); }).forEach(function (it) {
      var L = it.t.charAt(0).toUpperCase(); if (!/[A-Z]/.test(L)) L = '#'; (letters[L] = letters[L] || []).push(it);
    });
    var keys = Object.keys(letters).sort(), list = el('ul', { class: 'azlist' }), nav = el('div', { class: 'azn', role: 'group', 'aria-label': T.chooseLetter });
    function show(L) {
      clear(list);
      letters[L].forEach(function (it) { list.appendChild(el('li', null, A('#/a/' + it.id, it.t), el('span', { class: 'meta', text: it.dn }))); });
      nav.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === L ? 'true' : 'false'); });
    }
    keys.forEach(function (L) { nav.appendChild(el('button', { type: 'button', class: 'letter', 'aria-pressed': 'false', text: L, onclick: function () { show(L); } })); });
    sec4.appendChild(nav); sec4.appendChild(list); page.appendChild(sec4);
    show(keys[0]);
    setPage('', page, null, null, false, 'home');
    return Promise.resolve();
  }
  // Large totals as "17.5 M" so they fit the tile.
  function compact(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : nf(n); }
  function kpi(v, l, cls) { return el('li', { class: cls }, el('strong', { text: String(v) }), el('span', { text: l })); }

  // ---------- domains overview ----------
  function viewDomains() {
    var S = APP.stats, page = el('div', { class: 'page' });
    page.appendChild(crumbs([[T.home, '#/'], [T.domains, null]]));
    var f = el('input', { type: 'search', id: 'dfilter', class: 'bigq', placeholder: T.filterDomains, 'aria-label': T.filterDomainsAria, autocomplete: 'off' });
    var info = el('p', { class: 'meta', role: 'status' });
    page.appendChild(el('header', { class: 'shead' }, el('span', { class: 'augenbraue', text: T.overviewCap }), el('h1', null, el('span', { class: 'glow', text: T.domains })),
      el('p', { class: 'lead', text: S.domains.length + T.domainsWith + S.total + T.domainsLead2 })));
    page.appendChild(el('div', { class: 'dfwrap', style: 'max-width:520px;margin:18px 0' }, f));
    page.appendChild(el('div', { class: 'legendrow' }, legend()));
    var grid = el('div', { class: 'raster' }, S.domains.map(domainCard));
    page.appendChild(grid); page.appendChild(info);
    f.addEventListener('input', function () {
      var v = f.value.trim().toLowerCase(), n = 0;
      grid.querySelectorAll('.card').forEach(function (c) { var hit = !v || c.getAttribute('data-find').indexOf(v) >= 0; c.hidden = !hit; if (hit) n++; });
      info.textContent = v ? n + T.of + S.domains.length + T.domainsSfx : '';
    });
    setPage(T.domains, page, null, null, false, 'domains');
    return Promise.resolve();
  }

  // ---------- domain ----------
  function viewDomain(slug) {
    var d = APP.domTree[slug]; if (!d) return notFound();
    var st = APP.stats.domains.filter(function (x) { return x.slug === slug; })[0], done = st.q[2] + st.q[3];
    var page = el('div', { class: 'page', style: domStyle(slug) });
    page.appendChild(crumbs([[T.home, '#/'], [T.domains, '#/domains'], [d.name, null]]));
    var head = el('header', { class: 'dhead' }, el('span', { class: 'glyph' }, icon(slug)), el('span', { class: 'augenbraue', text: T.domainEyebrow }), el('h1', { text: d.name }),
      el('p', { class: 'lead', text: subNames(slug).slice(0, 6).join(' · ') + (st.sensitive ? T.sensDomainNote : '') }),
      el('div', { class: 'dstats' }, [[st.total, T.articlesCap], [d.subs.length, T.subtopics], [nf(st.words), T.words], [pct(done, st.total) + ' %', T.aiReview], [st.verify, T.openVerify]].map(function (x) { return el('div', null, el('strong', { text: String(x[0]) }), el('span', { text: x[1] })); })),
      stackBar(st.q, st.total, d.name + ': ' + st.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', ')), legend());
    page.appendChild(head);
    if (d.overview) {
      var o = APP.byId[d.overview];
      page.appendChild(el('div', { class: 'overview', style: 'margin-top:22px' }, el('span', { class: 'augenbraue', text: T.startHere }), acard(o, 'haupt')));
    }
    if (d.subs.length > 1) {
      var jump = el('nav', { class: 'chips jump', 'aria-label': T.subtopicsAria }, el('span', { class: 'chips-label', text: T.jumpTo }));
      d.subs.forEach(function (g, i) { jump.appendChild(el('button', { type: 'button', class: 'chip', text: g.name, onclick: function () { var n = document.getElementById('g' + i); if (n) { n.scrollIntoView({ behavior: 'smooth', block: 'start' }); n.focus({ preventScroll: true }); } } })); });
      page.appendChild(jump);
    }
    d.subs.forEach(function (g, i) {
      var sec = el('section', { class: 'group', id: 'g' + i, tabindex: '-1', 'aria-labelledby': 'gh' + i }, el('h2', { id: 'gh' + i }, g.name, el('span', { class: 'meta', text: g.count + T.articlesSfx })));
      sec.appendChild(el('div', { class: 'raster klein' }, g.items.map(function (it) { return acard(it); })));
      page.appendChild(sec);
    });
    setPage(d.name, page, slug, null, false, 'domains');
    return Promise.resolve();
  }

  // ---------- article ----------
  function publicEnglish(value) {
    var s = String(value || '').trim();
    return s && !/[äöüÄÖÜß]/.test(s) && !/\b(der|die|das|und|mit|von|ist|sind|nicht|gestrichen|belegt|ohne|beleg)\b/i.test(s);
  }
  function sourceTitle(s) {
    var title = String((s && (s.t || s.title)) || '');
    return publicEnglish(title) ? title : String((s && (s.u || s.url)) || '');
  }
  function sourcesChecksPanel(a) {
    var det = el('details', { class: 'box sources-checks' }, el('summary', { text: T.sourcesChecks }));
    det.appendChild(el('p', { class: 'meta', text: T.sourcesChecksLead }));
    var checks = Array.isArray(a.checks) ? a.checks : [], list = el('ul', { class: 'check-list' }), labels = {
      checked: T.statusChecked, corrected: T.statusCorrected, 'removed-as-unverified': T.statusRemoved
    };
    checks.forEach(function (c) {
      if (!c || !publicEnglish(c.text) || !labels[c.status]) return;
      var item = el('li', { class: 'check-item' });
      item.appendChild(el('p', { text: c.text }));
      item.appendChild(el('span', { class: 'check-status ' + c.status, text: labels[c.status] }));
      if (publicEnglish(c.correction)) item.appendChild(el('p', { class: 'check-correction', text: c.correction }));
      var sources = Array.isArray(c.sources) ? c.sources : [];
      if (!sources.length) item.appendChild(el('span', { class: 'meta', text: T.noSource }));
      sources.forEach(function (s) {
        if (!s || !/^https?:\/\//i.test(s.url || '')) return;
        item.appendChild(el('a', { href: s.url, rel: 'noopener noreferrer nofollow', target: '_blank', text: sourceTitle(s) }));
      });
      list.appendChild(item);
    });
    if (list.children.length) det.appendChild(list);
    else det.appendChild(el('p', { class: 'meta', text: T.noStatementChecks }));
    var counts = a.review_counts || {}, countText = [];
    if (counts.notes) countText.push(T.reviewNotesCount + counts.notes);
    if (counts.fixes) countText.push(T.fixNotesCount + counts.fixes);
    if (counts.non_english_excluded) countText.push(T.nonEnglishExcluded + counts.non_english_excluded);
    if (countText.length) det.appendChild(el('p', { class: 'meta', text: countText.join(' · ') }));
    return det;
  }
  function nextPathElement(id) {
    var paths = APP.paths && Array.isArray(APP.paths.items) ? APP.paths.items : [];
    for (var i = 0; i < paths.length; i++) {
      var p = paths[i], at = (p.articles || []).indexOf(id);
      if (at < 0 || at + 1 >= (p.steps || []).length) continue;
      var next = p.steps[at + 1];
      if (!next || !next.id) continue;
      return el('p', { class: 'meta next-path' }, T.nextInPath + ': ', A('#/a/' + encodeURIComponent(next.id), next.title), el('span', { class: 'meta', text: ' · ' + p.title }));
    }
    return null;
  }
  // ---------- machine translation (optional; hidden when no endpoint is configured) ----------
  // Endpoint: window.ALEX_TRANSLATE_URL overrides. The key lives only on the server.
  var TRANSLATE_URL = (window.ALEX_TRANSLATE_URL !== undefined ? window.ALEX_TRANSLATE_URL : 'https://alexandria-engine.replit.app/api/translate');   // Alexandria Engine: caches every translation in the database
  var TR_CODES = { German: 'de', Spanish: 'es', French: 'fr', Italian: 'it', Portuguese: 'pt', Polish: 'pl', Dutch: 'nl', Turkish: 'tr', Russian: 'ru', Arabic: 'ar', Chinese: 'zh', Japanese: 'ja' };
  var TR_LANGS = ['German', 'Spanish', 'French', 'Italian', 'Portuguese', 'Polish', 'Dutch', 'Turkish', 'Russian', 'Arabic', 'Chinese', 'Japanese'];
  function downloadText(name, mime, text) {
    var u = URL.createObjectURL(new Blob([text], { type: mime }));
    var l = el('a', { href: u, download: name }); document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  }
  function translateControls(a, ctx, origNode, body) {
    if (!TRANSLATE_URL) return null;
    var sel = el('select', { id: 'tr-lang', 'aria-label': 'Target language' }, TR_LANGS.map(function (l) { return el('option', { value: l, text: l }); }));
    var btn = el('button', { type: 'button', class: 'knopf knopf-zweit', id: 'tr-btn', text: 'Translate' });
    var status = el('span', { class: 'meta', id: 'tr-status', role: 'status' });
    var exp = el('button', { type: 'button', class: 'knopf knopf-zweit', text: 'Export (.md)', hidden: 'hidden' });
    var back = el('button', { type: 'button', class: 'knopf knopf-zweit', text: 'Show English', hidden: 'hidden' });
    var banner = el('p', { class: 'notice', role: 'note', hidden: 'hidden' });
    var cur = null, shown = origNode;
    function show(node) { if (shown.parentNode === body) body.replaceChild(node, shown); shown = node; }
    btn.addEventListener('click', function () {
      var lang = sel.value; btn.disabled = true; status.textContent = 'Translating to ' + lang + ' ...';
      var pre = TR_CODES[lang] === 'de' ? fetch(BASE + 'tr/de/' + encodeURIComponent(a.id) + '.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
      var fixed = false;
      pre.then(function (st) { if (st && typeof st.md === 'string') { fixed = true; return { ok: true, status: 200, json: function () { return Promise.resolve({ md: st.md, cached: true, stored: true }); } }; } return fetch(TRANSLATE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ article_id: a.id, lang: TR_CODES[lang] }) }); })
        .then(function (r) { if (r.status === 429) throw new Error('Too many requests, please try again later.'); if (r.status === 404) throw new Error('This article cannot be translated yet.'); if (!r.ok) throw new Error('Translation is unavailable right now.'); return r.json(); })
        .then(function (j) {
          if (!j || typeof j.md !== 'string') throw new Error('Unexpected answer.');
          j.text = j.md; cur = { lang: lang, text: j.text };
          var tn = el('div', { class: 'tr-text' }); tn.appendChild(renderMarkdown(j.text, ctx).node); tn.setAttribute('lang', lang === 'Chinese' ? 'zh' : lang === 'Japanese' ? 'ja' : lang === 'Arabic' ? 'ar' : '');
          show(tn); banner.textContent = fixed ? 'AI-written German version based on the English article (rewritten for clarity, not a literal translation). It may contain errors; the English article is the reference.' : 'Machine translation (' + lang + '). It may contain errors; the English article is the reference.';
          banner.hidden = false; exp.hidden = false; back.hidden = false; status.textContent = j.stored ? 'Done.' : j.cached ? 'Loaded from cache.' : 'Done.';
        })
        .catch(function (e) { status.textContent = e && e.message ? e.message : 'Translation failed.'; })
        .then(function () { btn.disabled = false; });
    });
    back.addEventListener('click', function () { show(origNode); banner.hidden = true; back.hidden = true; exp.hidden = true; status.textContent = ''; });
    exp.addEventListener('click', function () {
      if (!cur) return;
      downloadText(a.t.replace(/[^\w-]+/g, '-').toLowerCase() + '.' + cur.lang.toLowerCase() + '.md', 'text/markdown;charset=utf-8',
        '# ' + a.t + '\n\n> Machine translation (' + cur.lang + ') of an Alexandria article. The English original is the reference.\n\n' + cur.text + '\n');
    });
    var deBtn = el('button', { type: 'button', class: 'knopf knopf-zweit', id: 'tr-de', text: 'Auf Deutsch lesen', hidden: 'hidden', lang: 'de' });
    deBtn.addEventListener('click', function () { sel.value = 'German'; btn.click(); });
    fetch(BASE + 'tr/de/' + encodeURIComponent(a.id) + '.json', { method: 'HEAD' }).then(function (r) { if (r.ok) deBtn.hidden = false; }).catch(function () {});
    return el('div', { class: 'knopf-reihe translate-row' }, deBtn, sel, btn, back, exp, status, banner);
  }

  function viewArticle(id) {
    var it = APP.byId[id]; if (!it) return notFound();
    navSelect(it.d, id);
    $('#main').setAttribute('aria-busy', 'true');
    return Promise.all([loadArticle(id), loadImages(), loadGlossary(), loadPaths()]).then(function (res) {
      var a = res[0]; APP.images = res[1]; APP.glossary = res[2]; APP.paths = res[3];
      $('#main').removeAttribute('aria-busy');
      var ctx = { linkTitle: linkTitleFor(a.d) };
      var r = renderMarkdown(a.md, ctx);
      var page = el('div', { class: 'page article', style: domStyle(a.d) });
      var cr = [[T.home, '#/'], [a.dn, '#/d/' + a.d]];
      if (a.sub && a.sub !== a.t) cr.push([a.sub, null]);
      cr.push([a.t, null]);
      page.appendChild(crumbs(cr));
      var head = el('header', { class: 'ahead' });
      head.appendChild(el('span', { class: 'augenbraue', text: a.dn + (a.sub && a.sub !== a.t ? ' · ' + a.sub : '') }));
      head.appendChild(el('h1', { text: a.t }));
      head.appendChild(el('div', { class: 'ameta' }, el('span', { class: 'lz', text: readMin(a.w) + T.minRead }), el('span', { text: nf(a.w) + T.wordsSfx }), el('span', { text: T.statusColon + (ST_LABEL[a.st] || a.st) })));
      var b = el('div', { class: 'badges', role: 'list', 'aria-label': T.reviewStatusOfArticle });
      function add(x) { x.setAttribute('role', 'listitem'); b.appendChild(x); }
      add(badge(T.q0, 'q0', T.q0Tip));
      if (a.stg.indexOf('fixed') >= 0) add(badge(T.q1, 'q1', T.q1Tip));
      if (a.stg.indexOf('review') >= 0) add(badge(T.q2, 'q2', T.q2Tip + (a.rq ? T.assessment + (/freigabe/.test(a.rq) ? T.readyApproval : T.pendingSource) : '')));
      if (a.stg.indexOf('factcheck') >= 0) {
        var c = a.fc && a.fc.counts || {};
        add(badge(T.factCheck + (a.fc ? ': ' + (c.CONFIRMED || 0) + T.confirmed + (c.PARTLY || 0) + T.partly + (c.CONTRADICTED || 0) + T.refuted : ''), c.CONTRADICTED ? 'bad' : 'q3', T.factCheckTip));
      }
      if (a.stg.indexOf('factfix') >= 0) add(badge(T.factsFixed, 'q3', T.factsFixedTip));
      if (a.s) add(badge(T.sensitive, 'warn', T.sensTipFull));
      if (a.v) add(badge(a.v + ' ' + T.openVerify, 'warn', T.verifyTip));
      head.appendChild(b);
      head.appendChild(el('div', { class: 'notice', role: 'note' }, el('span', null, el('strong', { text: T.noticeStrong }),
        T.noticeText + (a.s ? T.noticeSens : '.'))));
      head.appendChild(el('div', { class: 'knopf-reihe slbtn' }, el('a', { class: 'knopf', id: 'slbtn', href: '#/a/' + id + '/slides/1', title: T.slidesBtnTip }, svgIcon('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8M12 18v3"/>'), T.readAsSlides, el('kbd', { text: 'S' }))));
      page.appendChild(head);
      var layout = el('div', { class: 'alayout' });
      var body = el('div', { class: 'abody' });
      var aim = imgFor(id); if (aim) body.appendChild(articleFigure(aim, a.t));
      linkArticleTerms(r.node, a);
      linkGlossaryTerms(r.node, APP.glossary && APP.glossary.items);
      var origWrap = el('div', { class: 'tr-orig' }); origWrap.appendChild(r.node); body.appendChild(origWrap);   // fragment -> element, so Translate can swap it
      var trBox = translateControls(a, ctx, origWrap, body);
      if (trBox) head.appendChild(trBox);
      var tocLinks = [];
      if (r.toc.length > 1) {
        var tocn = el('nav', { class: 'toc', 'aria-label': T.toc }, el('h2', { text: T.contents }),
          el('ol', null, r.toc.map(function (t) {
            var link = el('a', { href: '#/a/' + id + '?s=' + t.id, text: t.text, 'data-sec': t.id, onclick: function (e) { e.preventDefault(); var n = document.getElementById(t.id); if (n) { n.scrollIntoView({ behavior: 'smooth', block: 'start' }); n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); } } });
            tocLinks.push(link);
            return el('li', { class: 'l' + t.level }, link);
          })));
        layout.appendChild(tocn);
      }
      layout.appendChild(body);
      page.appendChild(layout);
      // Public, English-only review information. Raw rn/fn notes stay private.
      page.appendChild(sourcesChecksPanel(a));
      // sources
      var src = el('section', { class: 'box' }, el('h2', { text: T.sources }));
      var has = false;
      if (a.urls && a.urls.length) { has = true; src.appendChild(el('ul', null, a.urls.map(function (u) { return el('li', null, SAFE_URL.test(u) ? el('a', { href: u, rel: 'noopener noreferrer nofollow', target: '_blank', text: u }) : u); }))); }
      if (a.fcs && a.fcs.length) {
        has = true; src.appendChild(el('p', { class: 'meta', text: T.fcSites + (a.fc ? a.fc.n : '') + T.fcSitesEnd }));
        src.appendChild(el('ul', { class: 'inline' }, a.fcs.map(function (s) { var label = sourceTitle(s); return el('li', null, SAFE_URL.test(s.u || '') ? el('a', { href: s.u, rel: 'noopener noreferrer nofollow', target: '_blank', text: label }) : label); })));
      }
      if (!has) src.appendChild(el('p', { class: 'meta', text: T.noSources }));
      page.appendChild(src);
      if (aim && !aim.own) page.appendChild(thxLine('aimg-thx'));
      // related
      if (a.rel && a.rel.length) {
        page.appendChild(el('section', { class: 'relsec', 'aria-labelledby': 'h-rel' }, secHead(T.keepReading, T.relatedArticles),
          el('div', { class: 'raster klein rel-grid' }, a.rel.map(function (x) { var y = APP.byId[x.id]; return acard(y); }))));
        page.querySelector('.relsec h2').id = 'h-rel';
      }
      var pn = APP.order[id] || {};
      var nv = el('nav', { class: 'pn', 'aria-label': T.prevNextAria + a.dn });
      if (pn.prev) nv.appendChild(el('a', { class: 'prev', href: '#/a/' + pn.prev }, el('small', { text: T.prev }), el('span', { text: APP.byId[pn.prev].t })));
      if (pn.next) nv.appendChild(el('a', { class: 'next', href: '#/a/' + pn.next }, el('small', { text: T.next }), el('span', { text: APP.byId[pn.next].t })));
      page.appendChild(nv);
      var nextPath = nextPathElement(id); if (nextPath) page.appendChild(nextPath);
      var reviewKinds = { factcheck: T.reviewKindFactcheck, review: T.reviewKindReview, fix: T.reviewKindFix };
      page.appendChild(el('p', { class: 'meta article-reviewed' },
        T.lastReviewed + ': ' + (a.reviewed || T.reviewNotRecorded),
        a.reviewed_kind ? ' · ' + (reviewKinds[a.reviewed_kind] || reviewKinds.review) : null,
        ' · ' + T.statusColon + (ST_LABEL[a.st] || a.st), ' · ', A('web/changelog.html', T.changelog)));
      page.appendChild(el('div', { class: 'knopf-reihe article-report' },
        el('a', { class: 'knopf knopf-zweit', href: reportIssueHref(a), target: '_blank', rel: 'noopener noreferrer', text: T.reportError }),
        el('span', { class: 'meta', text: T.opensGitHub })));
      if (a.partial) page.appendChild(el('p', { class: 'meta', text: T.offlineNote }));
      setPage(a.t, page, a.d, id, false, 'domains');
      var heads = tocLinks.map(function (l) { return document.getElementById(l.getAttribute('data-sec')); });
      APP.art = { body: body, links: tocLinks, heads: heads };
      scrollUI();
      $('#main').focus({ preventScroll: true });
    }).catch(function (e) { $('#main').removeAttribute('aria-busy'); if (window.console) console.error(e); notFound(); });
  }

  // ---------- slides reader (Lehr-Folien + Volltext-Folien) ----------
  var SL_SCALE_KEY = 'alex-sl-scale', SL_MODE_KEY = 'alex-sl-mode';
  var SL_TYPES = { keyfacts: T.slKeyfacts, timeline: T.timeline, bullets: T.slBullets, definition: T.slDefinition, compare: T.slCompare, process: T.slProcess, callout: T.slCallout, list: T.overviewCap, quiz: T.slQuiz, summary: T.slSummary };
  var CALLOUT_LABEL = { didyouknow: T.didYouKnow, remember: T.slCallout, quote: T.quote };
  function reduced() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function wc(t) { var m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; }

  // --- Volltext-Zerlegung (bisheriger Modus, bleibt als Rueckfall) ---
  function buildTextDeck(a) {
    var r = renderMarkdown(a.md, { linkTitle: linkTitleFor(a.d) });
    var kids = Array.prototype.slice.call(r.node.childNodes), secs = [], cur = { title: 'Introduction', eyebrow: '', nodes: [] }, h2 = '';
    secs.push(cur);
    kids.forEach(function (n) {
      var tg = n.nodeName;
      if (/^H[2-4]$/.test(tg)) {
        var t = n.textContent; if (tg === 'H2') h2 = t;
        cur = { title: t, eyebrow: tg === 'H2' ? '' : h2, nodes: [], see: /^(see also|related( topics| concepts)?|siehe auch)$/i.test(t.trim()) };
        secs.push(cur); return;
      }
      if (tg === 'HR' || (tg === 'P' && n.className === 'related-line')) return;
      cur.nodes.push(n);
    });
    var slides = [{ kind: 'title' }], toc = [{ title: T.title, at: 0 }];
    secs.forEach(function (s) {
      if (s.see || !s.nodes.length) return;
      var first = slides.length, group = [], gw = 0, made = [];
      function flush() { if (group.length) { var o = { kind: 'content', title: s.title, eyebrow: s.eyebrow, nodes: group }; slides.push(o); made.push(o); group = []; gw = 0; } }
      s.nodes.forEach(function (n) {
        var tg = n.nodeName, w = wc(n.textContent);
        if (tg === 'P' || tg === 'BLOCKQUOTE') { if (group.length && gw + w > 90) flush(); group.push(n); gw += w; if (gw >= 60) flush(); }
        else if (group.length === 1 && gw <= 35 && /:\s*$/.test(group[0].textContent)) { group.push(n); flush(); }
        else { flush(); group.push(n); flush(); }
      });
      flush();
      made.forEach(function (o, i) { if (made.length > 1) o.part = (i + 1) + '/' + made.length; });
      if (made.length) toc.push({ title: s.title, at: first });
    });
    slides.push({ kind: 'end' }); toc.push({ title: T.tocEnd, at: slides.length - 1 });
    return { slides: slides, toc: toc, mode: 'text' };
  }

  // --- Lehr-Folien: Schema pruefen/normalisieren (nie dem JSON trauen) ---
  function S_(v, n) { v = (v === null || v === undefined) ? '' : String(v).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); return v.length > (n || 300) ? v.slice(0, (n || 300) - 1) + '\u2026' : v; }
  function arr(v, n) { return Array.isArray(v) ? v.slice(0, n) : []; }
  function normSlide(s) {
    if (!s || typeof s !== 'object') return null;
    var t = String(s.type || ''), o = { type: t, title: S_(s.title, 90), src: S_(s.src, 90), narration: S_(s.narration, 500) };
    if (t === 'keyfacts') { o.facts = arr(s.facts, 6).map(function (f) { return f && { v: S_(f.value, 24), l: S_(f.label, 80) }; }).filter(function (f) { return f && f.v; }); if (o.facts.length < 2) return null; }
    else if (t === 'timeline') { o.ev = arr(s.events, 7).map(function (e) { return e && { w: S_(e.when, 24), t: S_(e.what, 160) }; }).filter(function (e) { return e && e.w && e.t; }); if (o.ev.length < 2) return null; }
    else if (t === 'bullets') { o.items = arr(s.bullets, 4).map(function (b) { return b && { term: S_(b.term, 40), text: S_(b.text, 200) }; }).filter(function (b) { return b && b.text; }); if (!o.items.length) return null; }
    else if (t === 'definition') { o.term = S_(s.term, 60); o.text = S_(s.text, 260); o.example = S_(s.example, 200); if (!o.term || !o.text) return null; }
    else if (t === 'compare') { o.cols = arr(s.columns, 3).map(function (c) { return c && { head: S_(c.head, 50), pts: arr(c.points, 4).map(function (p) { return S_(p, 120); }).filter(Boolean) }; }).filter(function (c) { return c && c.head && c.pts.length; }); if (o.cols.length < 2) return null; }
    else if (t === 'process') { o.steps = arr(s.steps, 7).map(function (p) { return p && { head: S_(p.head, 50), text: S_(p.text, 160) }; }).filter(function (p) { return p && (p.head || p.text); }); if (o.steps.length < 2) return null; }
    else if (t === 'callout') { o.variant = CALLOUT_LABEL[s.variant] ? s.variant : 'remember'; o.text = S_(s.text, 280); if (!o.text) return null; }
    else if (t === 'list') { o.items = arr(s.items, 8).map(function (b) { return b && { label: S_(b.label, 50), text: S_(b.text, 140) }; }).filter(function (b) { return b && b.label; }); if (o.items.length < 2) return null; }
    else if (t === 'quiz') { o.q = S_(s.question, 240); o.a = S_(s.answer, 300); o.choices = arr(s.choices, 4).map(function (c) { return S_(c, 120); }).filter(Boolean); if (!o.q || !o.a) return null; }
    else if (t === 'summary') { o.pts = arr(s.points, 5).map(function (p) { return S_(p, 200); }).filter(Boolean); if (o.pts.length < 2) return null; }
    else return null;
    return o;
  }

  // --- Auto-Rueckfall (deterministisch, ohne Modell): Spiegel von tools/alex_slides.py:auto_slides ---
  var YEAR_RE = /\b(\d{3,4})(?:\s?(BC|BCE|AD|CE))?\b/g;
  var NUM_RE = /\b\d{1,3}(?:,\d{3})+\b|\b\d+(?:\.\d+)?(?:\s?(?:%|percent|km|kilometres|kilometers|m|metres|meters|kg|tons|tonnes|miles|years|days|centuries|devices|soldiers|men|people))\b|\b\d{2,}\b/g;
  var NOTERM = /^(The|A|An|In|It|He|She|They|His|Her|This|These|Its|During|After|Before|By|As|For|With|At|On|Some|Many|Most|Although|While|However|Today|Later|Both|One|Two|Three|There|Their|Such|When|From|Over|Under|Despite|Unlike)$/;
  function sentencesOf(text) {
    var raw = String(text || '').match(/(?:[^.!?]|[.!?](?=\S))+(?:[.!?]+(?=\s|$))?/g) || [], out = [];
    raw.forEach(function (s) {
      s = s.trim(); if (!s) return;
      var p = out[out.length - 1];
      if (p && (/\b(c|ca|St|Dr|Mr|Mrs|vs|No|approx|Jr|Sr|al|fl|b|d|r|ed)\.$/.test(p) || /\b[A-Z]\.$/.test(p))) out[out.length - 1] = p + ' ' + s; else out.push(s);
    });
    return out;
  }
  function clipWords(s, n) {
    var w = s.split(/\s+/); if (w.length <= n) return s.replace(/[.\s]+$/, '');
    var c = w.slice(0, n).join(' '), k = Math.max(c.lastIndexOf(','), c.lastIndexOf(';'));
    if (k > c.length * 0.6) c = c.slice(0, k);
    return c.replace(/[,;:\s]+$/, '') + '\u2026';
  }
  function termOf(s) {
    var m, re = /\b[A-Z][\p{L}'\u2019-]+(?:\s+(?:of|the|de|al-|bin|ibn|and)?\s*[A-Z][\p{L}'\u2019-]+)*/gu;
    while ((m = re.exec(s))) { if (!NOTERM.test(m[0].split(' ')[0]) || (m[0].indexOf(' ') > 0 && m.index > 0)) return m[0].replace(/^(The|A|An)\s+/, ''); }
    var nm = s.match(NUM_RE); if (nm) return nm[0];
    var ws = s.split(/[^\p{L}'-]+/).filter(function (x) { return x.length >= 7; }).sort(function (a, b) { return b.length - a.length; });
    return ws[0] || '';
  }
  function windowAround(s, idx, len, before, after) {
    var pre = s.slice(0, idx).split(/\s+/).filter(Boolean).slice(-before), post = s.slice(idx + len).split(/\s+/).filter(Boolean).slice(0, after);
    return (pre.join(' ') + ' ' + post.join(' ')).replace(/[.,;:\s]+$/, '').replace(/^[,;:\s]+/, '').trim();
  }
  function autoSlides(a) {
    var md = String(a.md || '').replace(/\r\n?/g, '\n'), secs = [], cur = { title: '', paras: [] };
    md.split('\n').forEach(function (l) {
      var h = /^#{2,4}\s+(.*?)\s*#*\s*$/.exec(l);
      if (h) { if (cur.paras.length || cur.title) secs.push(cur); cur = { title: plainInline(h[1]), paras: [] }; return; }
      if (/^\s*Related:/i.test(l) || /^\s*(\||```|---|\*\*\*)/.test(l) || !l.trim()) return;
      cur.paras.push(plainInline(l.replace(/^\s*([-*+]|\d+\.)\s+/, '')).trim());
    });
    secs.push(cur);
    secs = secs.filter(function (s) { return !/^(see also|related|siehe auch)/i.test(s.title) && s.paras.length; });
    var all = []; secs.forEach(function (s, si) { sentencesOf(s.paras.join(' ')).forEach(function (t) { all.push({ t: t, sec: si, title: s.title }); }); });
    var slides = [], first = all[0] ? all[0].t : a.t, hook = clipWords(first, 30);
    var facts = [], seenV = {}, i;
    for (i = 0; i < all.length && facts.length < 5; i++) {
      var s = all[i].t, re = new RegExp(NUM_RE.source + '|' + YEAR_RE.source, 'g'), m = re.exec(s);
      if (m && !seenV[m[0]]) { seenV[m[0]] = 1; var lab = windowAround(s, m.index, m[0].length, 4, 5); if (lab) facts.push({ value: m[0].trim(), label: clipWords(lab, 9) }); }
    }
    if (facts.length < 3 && all.length) { var nm = termOf(all.slice(0, 3).map(function (x) { return x.t; }).join(' ')); if (nm && !seenV[nm]) facts.push({ value: nm, label: T.keyTermInText }); }
    if (facts.length >= 3) slides.push({ type: 'keyfacts', title: T.atAGlance, facts: facts.slice(0, 6) });
    if (all.length) slides.push({ type: 'definition', title: T.whatIsIt, term: a.t, text: clipWords(first, 32), src: secs[0] && secs[0].title || '' });
    var ev = [], ys = {};
    all.forEach(function (x) {
      var m = /\b(\d{3,4})(\s?(?:BC|BCE|AD|CE))?\b/.exec(x.t); if (!m) return;
      var n = +m[1]; if (!m[2] && (n < 1000 || n > 2100)) return;
      if (ys[m[0]]) return; ys[m[0]] = 1;
      ev.push({ when: m[0].trim(), what: clipWords(x.t, 18) });
    });
    ev = ev.slice(0, 6); if (ev.length >= 3) slides.push({ type: 'timeline', title: T.timeline, events: ev });
    secs.forEach(function (s) {
      var ss = sentencesOf(s.paras.join(' ')).filter(function (x) { return wc(x) >= 5; }); if (ss.length < 2) return;
      slides.push({ type: 'bullets', title: s.title || 'Introduction', bullets: ss.slice(0, 4).map(function (x) { var t = clipWords(x, 22); return { term: termOf(t), text: t }; }), src: s.title });
    });
    for (var q = 0; q < all.length; q++) {
      var mq = /\b(\d{4})\b/.exec(all[q].t);
      if (mq && wc(all[q].t) <= 40 && all[q].sec > 0) { slides.push({ type: 'quiz', question: T.fillBlank + all[q].t.replace(mq[0], '____'), answer: mq[0] + ' – ' + clipWords(all[q].t, 30), src: all[q].title }); break; }
    }
    var sum = [], used = {};
    secs.forEach(function (s) { var ss = sentencesOf(s.paras.join(' ')); if (ss.length && sum.length < 3 && wc(ss[0]) >= 5 && !used[ss[0]]) { used[ss[0]] = 1; sum.push(clipWords(ss[0], 22)); } });
    if (sum.length >= 2) slides.push({ type: 'summary', title: T.takeAway, points: sum });
    return { hook: hook, slides: slides };
  }
  function loadSlides(id) {
    var key = 's:' + id; if (APP.cache[key]) return APP.cache[key];
    var p;
    if (FILE) p = loadScript(BASE + 'slides/' + id + '.js').then(function () { return (window.ALEX_SLIDES || {})[id] || null; }).catch(function () { return null; });
    else p = fetch(BASE + 'slides/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return null; });
    APP.cache[key] = p; return p;
  }
  function buildTeachDeck(a, sj) {
    var src = sj && Array.isArray(sj.slides) ? sj : null, slides = [], hook = '', gen = 'ai';
    if (src) { slides = src.slides.map(normSlide).filter(Boolean); hook = S_(src.hook, 220); }
    if (slides.length < 3) { src = autoSlides(a); slides = src.slides.map(normSlide).filter(Boolean); hook = src.hook; gen = 'auto'; }
    var out = [{ kind: 'title', hook: hook, gen: gen }], toc = [{ title: T.title, at: 0 }];
    slides.forEach(function (s) { out.push({ kind: 'teach', d: s }); toc.push({ title: s.title || (s.type === 'quiz' ? 'Quiz' : SL_TYPES[s.type]), at: out.length - 1 }); });
    var im = imgFor(a.id), el_ = out.filter(function (s) { return s.kind === 'teach' && /^(definition|bullets|process|list|callout)$/.test(s.d.type); });
    if (im && im.more.length && el_.length) im.more.forEach(function (m, k) { var x = el_[Math.min(el_.length - 1, Math.floor((k + 0.5) * el_.length / im.more.length))]; if (x && !x.fig) x.fig = k + 1; });
    out.push({ kind: 'end' }); toc.push({ title: T.tocEnd, at: out.length - 1 });
    return { slides: out, toc: toc, mode: 'teach', gen: gen };
  }

  // --- Renderer ---
  function hl(text, term) {
    var f = document.createDocumentFragment(), k = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
    if (k < 0) { f.appendChild(document.createTextNode(text)); return f; }
    f.appendChild(document.createTextNode(text.slice(0, k))); f.appendChild(el('strong', { class: 'hl', text: text.slice(k, k + term.length) })); f.appendChild(document.createTextNode(text.slice(k + term.length)));
    return f;
  }
  function fr(cls) { return (cls ? cls + ' ' : '') + 'frag'; }
  function renderTeach(c, s, a) {
    var d = s.d, t = d.type, body;
    c.setAttribute('data-type', t);
    c.appendChild(el('span', { class: 'augenbraue', text: a.dn + ' · ' + SL_TYPES[t] }));
    if (t === 'callout') c.appendChild(el('h2', { class: 'sl-h', text: CALLOUT_LABEL[d.variant] }));
    else if (t === 'quiz') c.appendChild(el('h2', { class: 'sl-h', text: T.testYourself }));
    else c.appendChild(el('h2', { class: 'sl-h', text: d.title || SL_TYPES[t] }));
    if (t === 'keyfacts') {
      body = el('div', { class: 'sl-facts n' + d.facts.length });
      d.facts.forEach(function (f, i) { body.appendChild(el('div', { class: 'sl-fact', style: '--i:' + i }, el('div', { class: 'v', 'data-count': f.v, text: f.v }), el('div', { class: 'l', text: f.l }))); });
    } else if (t === 'timeline') {
      body = el('ol', { class: 'sl-tl n' + d.ev.length + (d.ev.length > 4 ? ' vert' : ''), style: '--n:' + d.ev.length });
      d.ev.forEach(function (e, i) { body.appendChild(el('li', { style: '--i:' + i }, el('b', { class: 'w', text: e.w }), el('span', { class: 'what', text: e.t }))); });
    } else if (t === 'bullets') {
      body = el('ul', { class: 'sl-bul' });
      d.items.forEach(function (b, i) { body.appendChild(el('li', { class: fr(), style: '--i:' + i }, el('span', { class: 'no', text: String(i + 1) }), el('span', { class: 'tx' }, hl(b.text, b.term)))); });
    } else if (t === 'definition') {
      body = el('div', { class: 'sl-def' }, el('div', { class: 'term', text: d.term }), el('p', { class: 'dtx', text: d.text }), d.example ? el('p', { class: 'ex' }, el('b', { text: T.example }), d.example) : null);
    } else if (t === 'compare') {
      body = el('div', { class: 'sl-cmp n' + d.cols.length });
      d.cols.forEach(function (col, i) { body.appendChild(el('div', { class: 'col', style: '--i:' + i }, el('h3', { text: col.head }), el('ul', null, col.pts.map(function (p) { return el('li', { text: p }); })))); });
    } else if (t === 'process') {
      body = el('ol', { class: 'sl-proc' });
      d.steps.forEach(function (p, i) { body.appendChild(el('li', { class: fr(), style: '--i:' + i }, el('span', { class: 'no', text: String(i + 1) }), el('div', null, p.head ? el('b', { text: p.head }) : null, p.text ? el('span', { text: p.text }) : null))); });
    } else if (t === 'callout') {
      body = el('blockquote', { class: 'sl-call ' + d.variant }, el('p', { text: d.text }));
    } else if (t === 'list') {
      body = el('ul', { class: 'sl-list' });
      d.items.forEach(function (b, i) { body.appendChild(el('li', { style: '--i:' + i }, el('b', { text: b.label }), b.text ? el('span', { text: b.text }) : null)); });
    } else if (t === 'quiz') {
      body = el('div', { class: 'sl-quiz' }, el('p', { class: 'qq', text: d.q }),
        d.choices.length ? el('ol', { class: 'qc' }, d.choices.map(function (x) { return el('li', { text: x }); })) : null);
      var ans = el('div', { class: fr('qa'), role: 'region', 'aria-label': T.answer }, el('b', { text: T.answer + ': ' }), d.a);
      var btn = el('button', { type: 'button', class: 'knopf knopf-zweit qbtn', 'aria-expanded': 'false', text: T.revealAnswer, onclick: function () { slReveal(true); } });
      body.appendChild(btn); body.appendChild(ans);
    } else if (t === 'summary') {
      body = el('ol', { class: 'sl-sum' });
      d.pts.forEach(function (p, i) { body.appendChild(el('li', { class: fr(), style: '--i:' + i }, el('span', { class: 'no', text: String(i + 1) }), el('span', { text: p }))); });
    }
    var sfig = s.fig && APP.sl && APP.sl.im && APP.sl.im.more[s.fig - 1];
    if (sfig) { var row = el('div', { class: 'sl-row has-fig' }, el('div', { class: 'sl-rowmain' }, body), slideFigure(sfig, a.t, true)); c.appendChild(row); }
    else c.appendChild(body);
    if (d.src) c.appendChild(el('p', { class: 'sl-src', text: T.inArticle + d.src }));
  }
  function slFillToc(S) {
    var tl = S.tocList; clear(tl);
    S.deck.toc.forEach(function (t) {
      tl.appendChild(el('li', null, el('button', { type: 'button', class: 'sl-tocb', 'data-at': t.at, onclick: function () { slToc(false); slGo(t.at); } }, el('span', { text: String(t.at + 1) }), t.title)));
    });
  }
  var RING_C = 2 * Math.PI * 9;
  function closeSlides() {
    var S = APP.sl; if (!S) return;
    narrCancel();
    NARR.ui = null;
    document.removeEventListener('keydown', S.onkey, true);
    cancelAnimationFrame(S.raf);
    if (S.root.parentNode) S.root.parentNode.removeChild(S.root);
    document.body.classList.remove('slides-on');
    ['.shell', '.top', '.fuss'].forEach(function (q) { var n = $(q); if (n) n.removeAttribute('inert'); });
    if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e) { } }
    APP.sl = null;
  }
  function viewSlides(id, n) {
    var it = APP.byId[id]; if (!it) return notFound();
    if (APP.sl && APP.sl.id === id) { slShow(n - 1, true); return Promise.resolve(); }
    closeSlides();
    return Promise.all([loadArticle(id), loadSlides(id), loadImages()]).then(function (res) {
      var a = res[0], sj = res[1]; APP.images = res[2];
      if (!/^\/a\/[^/]+\/slides/.test(location.hash.replace(/^#/, ''))) return;
      var mode = 'teach'; try { if (localStorage.getItem(SL_MODE_KEY) === 'text') mode = 'text'; } catch (e) { }
      var S = { id: id, a: a, sj: sj, im: imgFor(id), decks: {}, i: -1, scale: 1, step: 0, frags: [], initial: true, mode: mode };
      S.decks[mode] = mode === 'text' ? buildTextDeck(a) : buildTeachDeck(a, sj);
      S.deck = S.decks[mode];
      try { var sv = parseFloat(localStorage.getItem(SL_SCALE_KEY)); if (sv >= 0.7 && sv <= 2) S.scale = sv; } catch (e) { }
      var card = el('div', { class: 'sl-card', tabindex: '-1' });
      var count = el('span', { class: 'sl-count', 'aria-live': 'polite' }), bar = el('i'), stepEl = el('span', { class: 'sl-step', hidden: true });
      var ringSvg = svgIcon('<circle class="bg" cx="12" cy="12" r="9"/><circle class="fg" cx="12" cy="12" r="9" transform="rotate(-90 12 12)"/>');
      ringSvg.setAttribute('class', 'sl-ring'); ringSvg.setAttribute('role', 'img'); ringSvg.removeAttribute('aria-hidden'); ringSvg.setAttribute('aria-label', T.progressRing);
      var ring = ringSvg.querySelector('.fg'); ring.setAttribute('stroke-dasharray', RING_C.toFixed(2)); ring.setAttribute('stroke-dashoffset', RING_C.toFixed(2));
      var tocList = el('ol', { class: 'sl-tocl' });
      var tocBox = el('div', { class: 'sl-toc', hidden: true, role: 'dialog', 'aria-label': T.slidesToc },
        el('div', { class: 'sl-tochead' }, el('strong', { text: T.contents }), el('button', { type: 'button', class: 'icon', 'aria-label': T.tocClose, onclick: function () { slToc(false); } }, svgIcon('<path d="M6 6l12 12M18 6L6 18"/>'))), tocList);
      S.tocList = tocList; slFillToc(S);
      function ib(label, path, fn, key, cls) { return el('button', { type: 'button', class: 'icon sl-b' + (cls ? ' ' + cls : ''), 'aria-label': label, title: label + (key ? ' (' + key + ')' : ''), onclick: fn }, svgIcon(path)); }
      var modeBtn = ib(T.switchMode, '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>', function () { slMode(); }, 'V', 'sl-mode');
      var narrUI = narrBuildUI(S);
      var root = el('div', { class: 'slv', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.slideView + a.t, style: domStyle(a.d) },
        el('div', { class: 'sl-top' },
          ib(T.backToArticle, '<path d="M15 5l-7 7 7 7"/>', function () { slExit(); }, 'Esc'),
          el('span', { class: 'sl-name', text: a.t }), stepEl, ringSvg, count,
          ib(T.toc, '<path d="M4 6h16M4 12h16M4 18h10"/>', function () { slToc(); }, 'G'),
          modeBtn,
          ib(T.textSmaller, '<path d="M5 19l5-14 5 14M7 14h6M17 6h4"/>', function () { slScale(-0.1); }, '-'),
          ib(T.textLarger, '<path d="M5 19l5-14 5 14M7 14h6M18 3v6M15 6h6"/>', function () { slScale(0.1); }, '+'),
          ib(T.fullscreen, '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', function () { slFull(); }, 'F'),
          ib(T.lightDark, '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>', function () { $('#theme').click(); })),
        narrUI,
        el('div', { class: 'sl-stage' },
          el('button', { type: 'button', class: 'sl-edge prev', 'aria-label': T.prevSlide, onclick: function () { slPrev(); } }, svgIcon('<path d="M15 5l-7 7 7 7"/>')),
          card,
          el('button', { type: 'button', class: 'sl-edge next', 'aria-label': T.nextStep, onclick: function () { slNext(); } }, svgIcon('<path d="M9 5l7 7-7 7"/>'))),
        el('div', { class: 'sl-prog', role: 'progressbar', 'aria-label': T.progress, 'aria-valuemin': '1', 'aria-valuemax': String(S.deck.slides.length) }, bar),
        tocBox);
      S.root = root; S.card = card; S.count = count; S.bar = bar; S.tocBox = tocBox; S.ring = ring; S.stepEl = stepEl; S.modeBtn = modeBtn;
      S.onkey = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = e.key, tocOpen = !tocBox.hidden;
        if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (tocOpen) slToc(false); else slExit(); return; }
        if (k === 'g' || k === 'G' || k === 't' || k === 'T') { e.preventDefault(); slToc(); return; }
        if (tocOpen) return;
        var tg = e.target && e.target.nodeName, m = true;
        if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey && tg !== 'BUTTON')) slNext();
        else if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) slPrev();
        else if (k === 'Home') slGo(0);
        else if (k === 'End') slGo(S.deck.slides.length - 1);
        else if (k === 'a' || k === 'A') slReveal(true);
        else if (k === 'v' || k === 'V') slMode();
        else if (k === 'f' || k === 'F') slFull();
        else if (k === '+' || k === '=') slScale(0.1);
        else if (k === '-' || k === '_') slScale(-0.1);
        else if (k === 's' || k === 'S') slExit();
        else m = false;
        if (m) { e.preventDefault(); e.stopPropagation(); }
      };
      document.addEventListener('keydown', S.onkey, true);
      var sx = 0, sy = 0, st = 0, one = false;
      card.addEventListener('touchstart', function (e) { one = e.touches.length === 1; if (one) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); } }, { passive: true });
      card.addEventListener('touchend', function (e) {
        if (!one || !e.changedTouches.length) return; one = false;
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Date.now() - st < 800 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) slNext(); else slPrev(); }
      }, { passive: true });
      APP.sl = S;
      document.body.appendChild(root); document.body.classList.add('slides-on');
      ['.shell', '.top', '.fuss'].forEach(function (q) { var x = $(q); if (x) x.setAttribute('inert', ''); });
      slApplyScale(); slModeUi(); slShow(n - 1, true);
      document.title = a.t + T.slidesTitleSfx;
      card.focus({ preventScroll: true });
    }).catch(function (e) { if (window.console) console.error(e); notFound(); });
  }
  function slModeUi() { var S = APP.sl; S.modeBtn.setAttribute('aria-pressed', S.mode === 'text' ? 'true' : 'false'); S.modeBtn.classList.toggle('on', S.mode === 'text'); }
  function slMode() {
    var S = APP.sl; if (!S) return;
    narrCancel();
    S.mode = S.mode === 'teach' ? 'text' : 'teach';
    if (!S.decks[S.mode]) S.decks[S.mode] = S.mode === 'text' ? buildTextDeck(S.a) : buildTeachDeck(S.a, S.sj);
    S.deck = S.decks[S.mode]; S.i = -1; S.initial = true;
    try { localStorage.setItem(SL_MODE_KEY, S.mode); } catch (e) { }
    slFillToc(S); slModeUi();
    S.root.querySelector('.sl-prog').setAttribute('aria-valuemax', String(S.deck.slides.length));
    if (location.hash !== slHash(0)) location.hash = slHash(0); else slShow(0, true);
  }
  function slHash(i) { return '#/a/' + APP.sl.id + '/slides/' + (i + 1); }
  function slGo(i) {
    var S = APP.sl; if (!S) return;
    i = Math.max(0, Math.min(S.deck.slides.length - 1, i)); if (i === S.i) return;
    if (NARR.playing && !NARR.autoAdvance) narrInterrupt();
    location.hash = slHash(i);
  }
  function slNext() { var S = APP.sl; if (!S) return; if (S.step < S.frags.length) slReveal(false); else slGo(S.i + 1); }
  function slPrev() { var S = APP.sl; if (!S) return; slGo(S.i - 1); }
  function slReveal(all) {
    var S = APP.sl; if (!S) return;
    if (all) { while (S.step < S.frags.length) slReveal(false); return; }
    var f = S.frags[S.step]; if (!f) return;
    f.classList.remove('frag-off'); f.classList.add('frag-in'); f.removeAttribute('aria-hidden'); S.step++;
    if (f.classList.contains('qa')) { var b = S.card.querySelector('.qbtn'); if (b) { b.setAttribute('aria-expanded', 'true'); b.hidden = true; } }
    slStepUi();
  }
  function slStepUi() {
    var S = APP.sl, n = S.frags.length; S.stepEl.hidden = !n || S.step >= n;
    if (n) S.stepEl.textContent = S.step + '/' + n + ' \u2192';
  }
  function slExit() { var S = APP.sl; if (S) location.hash = '#/a/' + S.id; }
  function slToc(force) {
    var S = APP.sl; if (!S) return; var open = force === undefined ? S.tocBox.hidden : force;
    S.tocBox.hidden = !open;
    if (open) {
      var cur = 0; S.deck.toc.forEach(function (t) { if (t.at <= S.i) cur = t.at; });
      var b = S.tocBox.querySelector('.sl-tocb[data-at="' + cur + '"]') || S.tocBox.querySelector('.sl-tocb');
      S.tocBox.querySelectorAll('.sl-tocb').forEach(function (x) { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
      if (b) { b.focus(); if (b.scrollIntoView) b.scrollIntoView({ block: 'center' }); }
    } else S.card.focus({ preventScroll: true });
  }
  function slFull() {
    var S = APP.sl; if (!S) return;
    try { if (document.fullscreenElement) document.exitFullscreen(); else if (S.root.requestFullscreen) S.root.requestFullscreen(); } catch (e) { }
  }
  function slApplyScale() { var S = APP.sl; if (S) { S.root.style.setProperty('--sl-scale', String(S.scale)); slFit(); } }
  function slScale(d) {
    var S = APP.sl; if (!S) return;
    S.scale = Math.max(0.7, Math.min(2, Math.round((S.scale + d) * 10) / 10)); slApplyScale();
    try { localStorage.setItem(SL_SCALE_KEY, String(S.scale)); } catch (e) { }
  }
  function countUp(S) {
    var nodes = S.card.querySelectorAll('.v[data-count]'); if (!nodes.length || reduced()) return;
    var t0 = null, dur = 900, items = [];
    nodes.forEach(function (n) {
      var v = n.getAttribute('data-count'), m = /^(\D*?)(\d{1,3}(?:,\d{3})+|\d+)(.*)$/.exec(v);
      if (!m) return; var num = parseInt(m[2].replace(/,/g, ''), 10), isYear = /^\d{4}$/.test(m[2]) && num >= 1000 && num <= 2100;
      if (isYear || !isFinite(num) || num > 1e9 || num < 10) return;
      items.push({ n: n, pre: m[1], num: num, comma: m[2].indexOf(',') >= 0, post: m[3], full: v });
    });
    if (!items.length) return;
    function fmt(x, it) { var s = String(Math.round(x)); if (it.comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return it.pre + s + it.post; }
    items.forEach(function (it) { it.n.textContent = fmt(0, it); });
    function step(ts) {
      if (APP.sl !== S) return; if (t0 === null) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      items.forEach(function (it) { it.n.textContent = p >= 1 ? it.full : fmt(it.num * e, it); });
      if (p < 1) S.raf = requestAnimationFrame(step);
    }
    S.raf = requestAnimationFrame(step);
  }
  function slShow(i, fromRoute) {
    var S = APP.sl; if (!S) return;
    var N = S.deck.slides.length; i = Math.max(0, Math.min(N - 1, i)); var prev = S.i; S.i = i;
    cancelAnimationFrame(S.raf);
    if (fromRoute && location.hash.replace(/^#/, '') !== slHash(i).slice(1)) history.replaceState(null, '', slHash(i));
    var s = S.deck.slides[i], a = S.a, c = S.card; clear(c);
    c.setAttribute('data-kind', s.kind); c.removeAttribute('data-type'); c.setAttribute('data-mode', S.deck.mode);
    c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter');
    if (s.kind === 'title') {
      c.appendChild(el('span', { class: 'augenbraue', text: a.dn + (a.sub && a.sub !== a.t ? ' · ' + a.sub : '') }));
      c.appendChild(el('h1', { class: 'sl-title', text: a.t }));
      if (s.hook) c.appendChild(el('p', { class: 'sl-hook', text: s.hook }));
      c.appendChild(el('div', { class: 'ameta' }, el('span', { class: 'lz', text: readMin(a.w) + T.minRead }), el('span', { text: nf(a.w) + T.wordsSfx }), el('span', { text: (N - 2) + T.slidesSfx }), qBadge(a.q),
        S.deck.mode === 'teach' ? badge(s.gen === 'ai' ? T.teachAi : T.teachAuto, 'plain', T.teachTip) : badge(T.fullTextSlides, 'plain'),
        a.s ? badge(T.sensitive, 'warn', T.sensitiveTip) : null, a.v ? badge(a.v + ' [VERIFY]', 'warn', T.openChecks) : null));
      c.appendChild(el('p', { class: 'sl-hint' }, el('kbd', { text: '\u2190' }), ' ', el('kbd', { text: '\u2192' }), T.hBrowse, el('kbd', { text: 'A' }), T.hShowAll, el('kbd', { text: 'V' }), T.hFullText, el('kbd', { text: 'G' }), T.hContents, el('kbd', { text: 'F' }), T.hFullscreen, el('kbd', { text: '+' }), ' ', el('kbd', { text: '-' }), T.hTextSize, el('kbd', { text: 'Esc' }), T.hBack));
      c.appendChild(el('div', { class: 'knopf-reihe' }, el('button', { type: 'button', class: 'knopf', text: T.startSlides, onclick: function () { slGo(1); } })));
      if (S.im) { c.classList.add('has-img'); c.appendChild(slideFigure(S.im, a.t, false)); }
    } else if (s.kind === 'end') {
      c.appendChild(el('span', { class: 'augenbraue', text: T.keepReading }));
      c.appendChild(el('h2', { class: 'sl-h', text: T.relatedArticles }));
      if (a.rel && a.rel.length) c.appendChild(el('ul', { class: 'sl-rel' }, a.rel.map(function (x) { var y = APP.byId[x.id]; return y ? el('li', null, A('#/a/' + y.id, y.t), el('span', { class: 'meta', text: y.dn })) : null; })));
      c.appendChild(el('div', { class: 'notice', role: 'note' }, el('span', null, el('strong', { text: T.slNoticeStrong }),
        T.reviewStatusColon + Q_LABEL[a.q] + '.' + (a.s ? T.slSensNote : '') +
        (a.v ? ' ' + a.v + (a.v === 1 ? T.statement : T.statements) + T.verifyMarked : '') +
        (S.deck.mode === 'teach' ? T.slTeachNote : ''))));
      c.appendChild(el('div', { class: 'knopf-reihe' }, A('#/a/' + a.id, T.fullArticle, 'knopf'), el('button', { type: 'button', class: 'knopf knopf-zweit', text: T.startOver, onclick: function () { slGo(0); } }), S.im ? wpButton(S.im, 'knopf knopf-zweit wpbtn') : null));
      if (S.im && !S.im.own) c.appendChild(el('p', { class: 'sl-thx' }, IMG_TXT.thx, extA(DONATE_URL, 'donate.wikimedia.org'), ' \u00b7 ', IMG_TXT.note, extA(ISSUES_URL, IMG_TXT.report)));
    } else if (s.kind === 'teach') {
      renderTeach(c, s, a);
    } else {
      if (s.eyebrow) c.appendChild(el('span', { class: 'augenbraue', text: s.eyebrow }));
      c.appendChild(el('h2', { class: 'sl-h' }, s.title, s.part ? el('small', { text: ' ' + s.part }) : null));
      var body = el('div', { class: 'sl-body' }); s.nodes.forEach(function (n) { body.appendChild(n.cloneNode(true)); });
      body.querySelectorAll('a[href^="#/"]').forEach(function (x) { x.setAttribute('tabindex', '0'); });
      c.appendChild(body);
    }
    S.frags = Array.prototype.slice.call(c.querySelectorAll('.frag')); S.step = 0;
    var showAll = reduced() || S.initial || i <= prev;
    S.frags.forEach(function (f) { f.classList.add('frag-off'); f.setAttribute('aria-hidden', 'true'); });
    if (showAll) slReveal(true);
    S.initial = false;
    S.count.textContent = (i + 1) + ' / ' + N;
    S.bar.style.transform = 'scaleX(' + ((i + 1) / N) + ')';
    S.ring.setAttribute('stroke-dashoffset', (RING_C * (1 - (i + 1) / N)).toFixed(2));
    S.root.querySelector('.sl-prog').setAttribute('aria-valuenow', String(i + 1));
    S.root.querySelector('.sl-edge.prev').disabled = i === 0; S.root.querySelector('.sl-edge.next').disabled = i === N - 1;
    c.scrollTop = 0; slStepUi(); countUp(S); slFit();
    if (NARR.playing && !NARR.paused && i !== prev) narrStartSlide(i);
  }
  function slFit() {
    var S = APP.sl; if (!S) return; var c = S.card, r = S.root, f = 1;
    r.style.setProperty('--sl-fit', '1');
    while (f > 0.42 && c.scrollHeight > c.clientHeight + 2) { f = Math.round((f - 0.04) * 100) / 100; r.style.setProperty('--sl-fit', String(f)); }
    c.scrollTop = 0;
  }
  window.addEventListener('resize', function () { if (APP.sl) slFit(); });

  // ---------- narrated live mode (Web Speech API) ----------
  var NARR = {
    supported: !!(window.speechSynthesis && window.SpeechSynthesisUtterance),
    voices: [], voiceURI: '', rate: 1, gen: 0, playing: false, paused: false,
    currentSlide: -1, sentenceQueue: [], currentSentence: 0, watchdog: null,
    onEnd: null, onError: null, ui: null, autoAdvance: false
  };
  var NARR_VOICE_KEY = 'alex-narr-voice', NARR_RATE_KEY = 'alex-narr-rate';
  function narrLoadPrefs() {
    try {
      var v = localStorage.getItem(NARR_VOICE_KEY); if (v) NARR.voiceURI = v;
      var r = parseFloat(localStorage.getItem(NARR_RATE_KEY)); if (r >= 0.75 && r <= 1.5) NARR.rate = r;
    } catch (e) { }
  }
  function narrSavePrefs() {
    try {
      if (NARR.voiceURI) localStorage.setItem(NARR_VOICE_KEY, NARR.voiceURI);
      localStorage.setItem(NARR_RATE_KEY, String(NARR.rate));
    } catch (e) { }
  }
  function narrRefreshVoices() {
    if (!NARR.supported) return;
    NARR.voices = speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf('en') === 0; });
    if (NARR.ui && NARR.ui.voiceSel) narrFillVoiceSelect();
  }
  function narrFillVoiceSelect() {
    var sel = NARR.ui.voiceSel; if (!sel) return;
    clear(sel);
    if (!NARR.voices.length) {
      sel.appendChild(el('option', { value: '', text: T.narrNoVoice, disabled: true }));
      return;
    }
    NARR.voices.forEach(function (v) {
      var region = (v.lang || '').split('-')[1] || '';
      var label = v.name + (region ? ' (' + v.lang + ')' : '');
      sel.appendChild(el('option', { value: v.voiceURI, text: label, selected: v.voiceURI === NARR.voiceURI }));
    });
    if (!NARR.voiceURI && NARR.voices.length) { NARR.voiceURI = NARR.voices[0].voiceURI; sel.value = NARR.voiceURI; narrSavePrefs(); }
  }
  function narrInitVoices() {
    if (!NARR.supported) return;
    narrLoadPrefs();
    narrRefreshVoices();
    speechSynthesis.onvoiceschanged = narrRefreshVoices;
  }
  function narrSentences(text) {
    if (!text) return [];
    return text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [text];
  }
  function narrFallbackText(slide, article) {
    var parts = [];
    if (slide.title) parts.push(slide.title);
    if (slide.hook) parts.push(slide.hook);
    if (slide.kind === 'title' && article) {
      parts.push(article.t);
      if (article.d) parts.push(article.d);
    }
    if (slide.d) {
      var d = slide.d;
      if (d.type === 'keyfacts' && d.facts) d.facts.forEach(function (f) { parts.push(f.v + ' ' + f.l); });
      else if (d.type === 'bullets' && d.items) d.items.forEach(function (b) { parts.push(b.text); });
      else if (d.type === 'definition') { parts.push(d.term); parts.push(d.text); if (d.example) parts.push(d.example); }
      else if (d.type === 'compare' && d.cols) d.cols.forEach(function (c) { parts.push(c.head); c.pts.forEach(function (p) { parts.push(p); }); });
      else if (d.type === 'process' && d.steps) d.steps.forEach(function (p) { parts.push((p.head ? p.head + ': ' : '') + p.text); });
      else if (d.type === 'timeline' && d.ev) d.ev.forEach(function (e) { parts.push(e.when + ': ' + e.what); });
      else if (d.type === 'callout') parts.push(d.text);
      else if (d.type === 'list' && d.items) d.items.forEach(function (b) { parts.push(b.label + ': ' + (b.text || '')); });
      else if (d.type === 'quiz') { parts.push(d.q); parts.push(d.a); }
      else if (d.type === 'summary' && d.pts) d.pts.forEach(function (p) { parts.push(p); });
    }
    if (slide.nodes && slide.nodes.length) {
      slide.nodes.forEach(function (n) { if (n.textContent) parts.push(n.textContent); });
    }
    var text = parts.filter(Boolean).join('. ').replace(/\.+/g, '.').trim();
    var words = text.split(/\s+/).filter(Boolean).length;
    // Bei kurzen Folien: Artikel-Sätze hinzufuegen, Ziel 25–70 Woerter in ganzen Saetzen
    if (article && article.md && words < 25) {
      var artSentences = sentencesOf(plainInline(article.md).replace(/\s+/g, ' '));
      var extra = [];
      for (var i = 0; i < artSentences.length && words < 25; i++) {
        var s = artSentences[i].trim();
        if (!s || wc(s) < 5) continue;
        extra.push(s); words += wc(s);
      }
      if (extra.length) text = (text ? text + '. ' : '') + extra.join(' ');
    }
    // Auf max. 70 Woerter in ganzen Saetzen kuerzen
    if (words > 70) {
      var ss = narrSentences(text), kept = [], kw = 0;
      for (var j = 0; j < ss.length; j++) {
        var w = wc(ss[j]);
        if (kw + w > 70) break;
        kept.push(ss[j]); kw += w;
      }
      text = kept.join(' ').trim();
    }
    if (wc(text) < 25 || wc(text) > 70) {
      text = 'This slide presents the topic from the article. The text explains the main idea and gives the relevant context for understanding the subject in this encyclopedia.';
    }
    return text;
  }
  function narrSlideText(slide, article) {
    if (slide.narration) return slide.narration;
    if (slide.d && slide.d.narration) return slide.d.narration;
    return narrFallbackText(slide, article);
  }
  function narrCancel() {
    NARR.gen++;
    if (NARR.watchdog) { clearTimeout(NARR.watchdog); NARR.watchdog = null; }
    if (NARR.supported) { try { speechSynthesis.cancel(); } catch (e) { } }
    NARR.playing = false; NARR.paused = false;
    NARR.sentenceQueue = []; NARR.currentSentence = 0; NARR.currentSlide = -1;
    if (NARR.ui) narrUpdateUI();
  }
  function narrInterrupt() {
    // Wie narrCancel, aber playing bleibt true: Wiedergabe auf neuer Folie fortsetzen
    NARR.gen++;
    if (NARR.watchdog) { clearTimeout(NARR.watchdog); NARR.watchdog = null; }
    if (NARR.supported) { try { speechSynthesis.cancel(); } catch (e) { } }
    NARR.sentenceQueue = []; NARR.currentSentence = 0; NARR.currentSlide = -1;
  }
  function narrWatchdog(words) {
    if (NARR.watchdog) clearTimeout(NARR.watchdog);
    var ms = (words / (2.5 * NARR.rate) + 3) * 1000;
    var gen = NARR.gen;
    NARR.watchdog = setTimeout(function () {
      if (gen !== NARR.gen || !NARR.playing || NARR.paused) return;
      narrNextSentence();
    }, ms);
  }
  function narrSpeakSentence(text, slideIdx, sentenceIdx, totalSentences) {
    if (!NARR.supported || !NARR.playing || NARR.paused) return;
    var gen = NARR.gen;
    var u = new SpeechSynthesisUtterance(text);
    u.rate = NARR.rate;
    if (NARR.voiceURI) {
      var v = NARR.voices.filter(function (x) { return x.voiceURI === NARR.voiceURI; })[0];
      if (v) u.voice = v;
    }
    u.onend = function () {
      if (gen !== NARR.gen) return;
      if (NARR.watchdog) { clearTimeout(NARR.watchdog); NARR.watchdog = null; }
      narrNextSentence();
    };
    u.onerror = function (e) {
      if (gen !== NARR.gen) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      narrPause(true);
      if (NARR.ui && NARR.ui.msg) NARR.ui.msg.textContent = T.narrError;
    };
    var words = text.split(/\s+/).filter(Boolean).length;
    narrWatchdog(words);
    try { speechSynthesis.speak(u); } catch (e) { narrNextSentence(); }
  }
  function narrNextSentence() {
    if (!NARR.playing || NARR.paused) return;
    if (NARR.watchdog) { clearTimeout(NARR.watchdog); NARR.watchdog = null; }
    NARR.currentSentence++;
    if (NARR.currentSentence >= NARR.sentenceQueue.length) {
      narrSlideDone();
    } else {
      narrSpeakSentence(NARR.sentenceQueue[NARR.currentSentence], NARR.currentSlide, NARR.currentSentence, NARR.sentenceQueue.length);
    }
  }
  function narrSlideDone() {
    if (!NARR.playing || NARR.paused) return;
    var gen = NARR.gen;
    var S = APP.sl;
    if (!S) { narrStop(); return; }
    var next = S.i + 1;
    if (next >= S.deck.slides.length) { narrStop(); return; }
    NARR.watchdog = setTimeout(function () {
      if (gen !== NARR.gen || !NARR.playing || NARR.paused) return;
      NARR.autoAdvance = true;
      slGo(next);
      NARR.autoAdvance = false;
    }, 800);
  }
  function narrStartSlide(idx) {
    var S = APP.sl; if (!S) return;
    var slide = S.deck.slides[idx]; if (!slide) return;
    NARR.currentSlide = idx;
    var text = narrSlideText(slide, S.a);
    NARR.sentenceQueue = narrSentences(text);
    NARR.currentSentence = 0;
    if (!NARR.sentenceQueue.length) { narrSlideDone(); return; }
    narrSpeakSentence(NARR.sentenceQueue[0], idx, 0, NARR.sentenceQueue.length);
  }
  function narrPlay() {
    if (!NARR.supported) return;
    if (NARR.playing && !NARR.paused) return;
    if (NARR.paused) { narrResume(); return; }
    var S = APP.sl; if (!S) return;
    if (reduced()) return;
    NARR.gen++;
    NARR.playing = true; NARR.paused = false;
    if (NARR.ui && NARR.ui.msg) NARR.ui.msg.textContent = '';
    narrStartSlide(S.i);
    narrUpdateUI();
  }
  function narrPause(fromError) {
    if (!NARR.playing || NARR.paused) return;
    NARR.paused = true;
    if (NARR.watchdog) { clearTimeout(NARR.watchdog); NARR.watchdog = null; }
    if (NARR.supported) { try { speechSynthesis.pause(); } catch (e) { } }
    narrUpdateUI();
    if (!fromError && NARR.ui && NARR.ui.msg) NARR.ui.msg.textContent = T.narrPaused;
  }
  function narrResume() {
    if (!NARR.playing || !NARR.paused) return;
    NARR.paused = false;
    if (NARR.ui && NARR.ui.msg) NARR.ui.msg.textContent = '';
    if (NARR.supported) {
      try { speechSynthesis.resume(); } catch (e) { }
      if (speechSynthesis.paused) {
        // Fallback: cancel() und den aktuellen Satz neu starten (nicht die ganze Folie)
        NARR.gen++;
        if (NARR.watchdog) { clearTimeout(NARR.watchdog); NARR.watchdog = null; }
        try { speechSynthesis.cancel(); } catch (e) { }
        if (NARR.sentenceQueue.length && NARR.currentSentence < NARR.sentenceQueue.length) {
          narrSpeakSentence(NARR.sentenceQueue[NARR.currentSentence], NARR.currentSlide, NARR.currentSentence, NARR.sentenceQueue.length);
        } else {
          narrStartSlide(NARR.currentSlide >= 0 ? NARR.currentSlide : (APP.sl ? APP.sl.i : 0));
        }
      }
    }
    narrUpdateUI();
  }
  function narrStop() {
    narrCancel();
    if (NARR.ui && NARR.ui.msg) NARR.ui.msg.textContent = T.narrEnded;
  }
  function narrUpdateUI() {
    if (!NARR.ui) return;
    var playBtn = NARR.ui.playBtn, pauseBtn = NARR.ui.pauseBtn, stopBtn = NARR.ui.stopBtn;
    if (playBtn) playBtn.hidden = NARR.playing;
    if (pauseBtn) { pauseBtn.hidden = !NARR.playing; pauseBtn.textContent = NARR.paused ? T.narrResume : T.narrPause; }
    if (stopBtn) stopBtn.hidden = !NARR.playing;
  }
  function narrBuildUI(S) {
    if (!NARR.supported) return null;
    var voiceSel = el('select', { class: 'narr-voice', 'aria-label': T.narrVoice });
    var rateSel = el('select', { class: 'narr-rate', 'aria-label': T.narrTempo },
      [0.75, 1, 1.25, 1.5].map(function (r) { return el('option', { value: String(r), text: r + '×', selected: r === NARR.rate }); }));
    var playBtn = el('button', { type: 'button', class: 'knopf narr-play', text: T.narrPlay, onclick: narrPlay });
    var pauseBtn = el('button', { type: 'button', class: 'knopf knopf-zweit narr-pause', text: T.narrPause, hidden: true, onclick: function () { if (NARR.paused) narrResume(); else narrPause(); } });
    var stopBtn = el('button', { type: 'button', class: 'knopf knopf-zweit narr-stop', text: T.narrStop, hidden: true, onclick: narrStop });
    var msg = el('span', { class: 'narr-msg', role: 'status', 'aria-live': 'polite' });
    voiceSel.addEventListener('change', function () { NARR.voiceURI = voiceSel.value; narrSavePrefs(); });
    rateSel.addEventListener('change', function () { NARR.rate = parseFloat(rateSel.value) || 1; narrSavePrefs(); });
    var ui = el('div', { class: 'sl-narr' },
      el('div', { class: 'narr-controls' }, playBtn, pauseBtn, stopBtn),
      el('div', { class: 'narr-settings' },
        el('label', null, T.narrVoice + ' ', voiceSel),
        el('label', null, T.narrTempo + ' ', rateSel)),
      msg);
    NARR.ui = { root: ui, playBtn: playBtn, pauseBtn: pauseBtn, stopBtn: stopBtn, voiceSel: voiceSel, rateSel: rateSel, msg: msg };
    narrFillVoiceSelect();
    return ui;
  }
  narrLoadPrefs();
  narrInitVoices();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && NARR.playing && !NARR.paused) {
      narrPause(true);
      if (NARR.ui && NARR.ui.msg) NARR.ui.msg.textContent = T.narrPaused;
    }
  });

  // ---------- search box + suggestions ----------
  function initSearchBox(input, list, form) {
    if (!input || input.__init) return; input.__init = true;
    var items = [], sel = -1, timer = null;
    function hide() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); sel = -1; }
    function paint() {
      clear(list); sel = -1;
      if (!items.length) return hide();
      items.forEach(function (s, i) {
        list.appendChild(el('li', { id: list.id + '-' + i, role: 'option', 'aria-selected': 'false', onmousedown: function (e) { e.preventDefault(); pick(i); } },
          el('span', { class: 'stype', text: s.type === 'title' ? T.article : T.term }), ' ', s.text));
      });
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    function mark(i) {
      var lis = list.children; for (var k = 0; k < lis.length; k++) lis[k].setAttribute('aria-selected', k === i ? 'true' : 'false');
      sel = i; if (i >= 0) input.setAttribute('aria-activedescendant', list.id + '-' + i); else input.removeAttribute('aria-activedescendant');
    }
    function pick(i) {
      var s = items[i]; hide();
      if (s.type === 'title') { location.hash = '#/a/' + s.id; input.blur(); } else { input.value = s.text; go(s.text); }
    }
    function go(q) { hide(); location.hash = '#/search?q=' + encodeURIComponent(q); }
    function update() {
      var v = input.value.trim(); if (!v) return hide();
      getEngine().then(function (e) { if (input.value.trim() !== v) return; items = e.suggest(v, 8); paint(); });
    }
    input.addEventListener('focus', function () { getEngine(); });
    input.addEventListener('input', function () {
      clearTimeout(timer); timer = setTimeout(update, 90);
      if (/^\/search/.test(location.hash.slice(1)) && input.id === 'q') { clearTimeout(APP.liveT); APP.liveT = setTimeout(function () { liveSearch(input.value); }, 280); }
    });
    input.addEventListener('blur', function () { setTimeout(hide, 120); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { if (!list.hidden) { e.preventDefault(); mark((sel + 1) % items.length); } else if (input.id === 'q' || input.id === 'bigq' || input.id === 'sq') { var f = $('.res a.rt'); if (f && /^\/search/.test(location.hash.slice(1))) { e.preventDefault(); f.focus(); } } }
      else if (e.key === 'ArrowUp' && !list.hidden) { e.preventDefault(); mark((sel - 1 + items.length) % items.length); }
      else if (e.key === 'Enter') { e.preventDefault(); if (sel >= 0 && !list.hidden) pick(sel); else go(input.value.trim()); }
      else if (e.key === 'Escape') { if (!list.hidden) hide(); else { input.value = ''; if (/^\/search/.test(location.hash.slice(1))) liveSearch(''); } }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (sel >= 0 && !list.hidden) pick(sel); else go(input.value.trim()); });
  }
  function liveSearch(q) {
    var cur = new URLSearchParams(location.hash.replace(/^#\/search\??/, ''));
    cur.set('q', q);
    history.replaceState(null, '', '#/search?' + cur.toString());
    route();
  }

  // ---------- search page ----------
  function searchField(q) {
    var inp = el('input', { type: 'search', id: 'sq', class: 'bigq', placeholder: T.searchKnowledge, 'aria-label': T.searchMobile, autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'sqsugg', 'aria-autocomplete': 'list' });
    inp.value = q;
    var list = el('ul', { id: 'sqsugg', class: 'sugg', role: 'listbox', hidden: true });
    var form = el('form', { class: 'sq-wrap', role: 'search' }, inp, list);
    initSearchBox(inp, list, form);
    return form;
  }
  function viewSearch(qs) {
    var q = qs.get('q') || '';
    $('#q').value = q;
    var filters = { d: split(qs.get('d')), st: split(qs.get('st')), q: split(qs.get('ql')), len: split(qs.get('len')), s: qs.get('s') === '1', v: qs.get('v') === '1' };
    var sort = qs.get('sort') || 'rel';
    var page = el('div', { class: 'page search' });
    page.appendChild(el('header', { class: 'shead' }, el('span', { class: 'augenbraue', text: T.smartSearch }),
      el('h1', null, q ? T.searchColon + q : T.search)));
    if (!window.matchMedia || !matchMedia('(min-width:760px)').matches) page.appendChild(searchField(q));
    var box = el('div', { class: 'sbox' });
    page.appendChild(box);
    if (!q.trim()) {
      box.appendChild(chipRow(T.tryThese, POP.concat(['Egypt', 'machine learning'])));
      box.appendChild(el('div', { class: 'help' }, el('p', { class: 'lead', text: T.searchHelp }),
        el('ul', null, el('li', null, el('code', { text: '"black death"' }), T.hExact), el('li', null, el('code', { text: 'pope -avignon' }), T.hExclude),
          el('li', null, el('code', { text: 'ML' }), ', ', el('code', { text: 'machine learning' }), T.hSyn), el('li', null, el('code', { text: 'neural netwrk' }), T.hTypo),
          el('li', null, el('kbd', { text: '/' }), T.hFocus, el('kbd', { text: '\u2193' }), ' ', el('kbd', { text: 'Enter' }), T.hResults, el('kbd', { text: 'Esc' }), T.hClear))));
      setPage(T.search, page, null, null, false, 'search');
      return Promise.resolve();
    }
    box.appendChild(el('p', { class: 'meta', role: 'status', text: T.searching }));
    setPage(T.searchColon + q, page, null, null, true, 'search');
    return getEngine().then(function (E) {
      if (location.hash.replace(/^#/, '').indexOf('/search') !== 0) return;
      var t0 = (window.performance || Date).now();
      var R = E.search(q, { filters: filters, sort: sort });
      var ms = Math.round((window.performance || Date).now() - t0);
      clear(box);
      var layout = el('div', { class: 'slayout' });
      layout.appendChild(facetPanel(R, filters, qs));
      var res = el('div', { class: 'res', 'aria-live': 'polite' });
      var head = el('div', { class: 'reshead' },
        el('p', { class: 'meta', role: 'status', text: R.total + T.results + (R.total !== R.all ? T.of + R.all : '') + ' · ' + ms + ' ms' }));
      var sel = el('select', { id: 'sortsel', 'aria-label': T.sortOrder, onchange: function () { setParam(qs, 'sort', sel.value === 'rel' ? '' : sel.value); } },
        [['rel', T.relevance], ['az', 'A–Z'], ['len', T.length], ['status', T.qualityStatus]].map(function (o) { return el('option', { value: o[0], selected: o[0] === sort, text: o[1] }); }));
      head.appendChild(el('label', { class: 'sortl' }, T.sortBy, sel));
      res.appendChild(head);
      if (R.suggestion && R.suggestion.toLowerCase() !== q.toLowerCase()) {
        res.appendChild(el('p', { class: 'dym' }, T.didYouMean, el('a', { href: '#/search?q=' + encodeURIComponent(R.suggestion), text: R.suggestion }), ' ?'));
      }
      var ol = el('ol', { class: 'results' }); res.appendChild(ol);
      var shown = 0, more = el('button', { type: 'button', class: 'btn more', text: T.showMore });
      function renderMore() {
        R.results.slice(shown, shown + 25).forEach(function (r) {
          var it = r.it;
          ol.appendChild(el('li', { class: 'hit', style: domStyle(it.d) },
            el('div', { class: 'path', text: it.dn + (it.sub && it.sub !== it.t ? ' › ' + it.sub : '') }),
            el('h3', null, el('a', { class: 'rt', href: '#/a/' + it.id }, parts(E.highlight(it.t, R.terms)))),
            el('p', { class: 'snip' }, parts(E.snippet(r, R))),
            el('div', { class: 'badges small' }, miniBadges(it), badge(readMin(it.w) + T.minShort + ' · ' + nf(it.w) + T.wordsSfx, 'plain'))));
        });
        shown = Math.min(R.results.length, shown + 25);
        more.hidden = shown >= R.results.length;
      }
      more.addEventListener('click', renderMore);
      renderMore();
      if (!R.total) res.insertBefore(el('div', { class: 'empty' }, el('p', { text: T.noResults }), el('p', { class: 'meta', text: T.noResultsHelp }), chipRow(T.suggestions, POP.slice(0, 6))), ol);
      res.appendChild(more);
      ol.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        var links = Array.prototype.slice.call(ol.querySelectorAll('a.rt')), i = links.indexOf(document.activeElement);
        if (i < 0) return; e.preventDefault();
        if (e.key === 'ArrowDown') { if (i + 1 >= links.length && shown < R.results.length) { renderMore(); links = Array.prototype.slice.call(ol.querySelectorAll('a.rt')); } if (links[i + 1]) links[i + 1].focus(); }
        else if (i === 0) searchInput().focus(); else links[i - 1].focus();
      });
      layout.appendChild(res); box.appendChild(layout);
    });
  }
  function searchInput() { var s = $('#sq'); return s && s.offsetParent !== null ? s : $('#q'); }
  function split(s) { return s ? s.split(',').filter(Boolean) : []; }
  function setParam(qs, k, v) {
    if (v === '' || v === null || v === undefined || v === false) qs.delete(k); else qs.set(k, v);
    location.hash = '#/search?' + qs.toString();
  }
  function facetPanel(R, filters, qs) {
    var active = filters.d.length + filters.q.length + filters.st.length + filters.len.length + (filters.s ? 1 : 0) + (filters.v ? 1 : 0);
    var wide = window.matchMedia && matchMedia('(min-width:1100px)').matches;
    var p = el('details', { class: 'facets', 'aria-label': T.filter, open: wide || active > 0 }, el('summary', { class: 'fsum', text: T.filter + (active ? ' (' + active + T.active : '') }));
    function group(title, key, counts, labelOf, qkey, order) {
      var keys = (order || Object.keys(counts)).filter(function (k) { return counts[k] || (filters[key] && filters[key].indexOf(k) >= 0); });
      if (!keys.length) return;
      if (!order) keys.sort(function (a, b) { return counts[b] - counts[a]; });
      var f = el('fieldset', null, el('legend', { text: title })), g = el('div', { class: 'fgroup' });
      keys.forEach(function (k) {
        var id = 'f-' + qkey + '-' + k, on = filters[key].indexOf(k) >= 0;
        g.appendChild(el('label', { class: 'fl', for: id }, el('input', { type: 'checkbox', id: id, checked: on, onchange: function () {
          var cur = filters[key].slice(), ix = cur.indexOf(k); if (ix >= 0) cur.splice(ix, 1); else cur.push(k); setParam(qs, qkey, cur.join(','));
        } }), el('span', { text: labelOf(k) }), el('span', { class: 'cnt', text: String(counts[k] || 0) })));
      });
      f.appendChild(g); p.appendChild(f);
    }
    group(T.domainEyebrow, 'd', R.facets.d, function (k) { return APP.domName[k] || k; }, 'd');
    group(T.quality, 'q', R.facets.q, function (k) { return Q_LABEL[k]; }, 'ql', ['0', '1', '2', '3']);
    group(T.status, 'st', R.facets.st, function (k) { return ST_LABEL[k] || k; }, 'st');
    group(T.length, 'len', R.facets.len, function (k) { return LEN_LABEL[k]; }, 'len', ['short', 'medium', 'long']);
    var f = el('fieldset', null, el('legend', { text: T.more })), g2 = el('div', { class: 'fgroup' });
    [['s', T.sensOnly, R.facets.s.ja], ['v', T.withOpenVerify, R.facets.v.ja]].forEach(function (o) {
      g2.appendChild(el('label', { class: 'fl' }, el('input', { type: 'checkbox', checked: filters[o[0]], onchange: function (e) { setParam(qs, o[0], e.target.checked ? '1' : ''); } }), el('span', { text: o[1] }), el('span', { class: 'cnt', text: String(o[2] || 0) })));
    });
    f.appendChild(g2); p.appendChild(f);
    if (active) {
      p.appendChild(el('button', { type: 'button', class: 'btn ghost', text: T.resetFilters, onclick: function () { location.hash = '#/search?q=' + encodeURIComponent(qs.get('q') || ''); } }));
    }
    return p;
  }

  // ---------- stats ----------
  function donut(S) {
    var NS = 'http://www.w3.org/2000/svg', C = 2 * Math.PI * 70, svg = document.createElementNS(NS, 'svg'), off = 0;
    svg.setAttribute('viewBox', '0 0 190 190'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T.qualityLevelsColon + S.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '));
    function circ(cls, len, o) {
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', '95'); c.setAttribute('cy', '95'); c.setAttribute('r', '70'); c.setAttribute('class', cls);
      if (len !== null) { c.setAttribute('stroke-dasharray', Math.max(len - 2, 0.1) + ' ' + (C - Math.max(len - 2, 0.1))); c.setAttribute('stroke-dashoffset', String(-o)); }
      svg.appendChild(c);
    }
    circ('trk', null, 0);
    S.q.forEach(function (n, i) { var len = C * n / S.total; if (n) circ('q' + i, len, off); off += len; });
    return el('div', { class: 'donut' }, svg, el('div', { class: 'mid' }, el('strong', { text: String(S.total) }), el('span', { text: T.articles })), legend());
  }
  function viewStats() {
    var S = APP.stats, page = el('div', { class: 'page stats' });
    page.appendChild(crumbs([[T.home, '#/'], [T.statistics, null]]));
    page.appendChild(el('header', { class: 'shead' }, el('span', { class: 'augenbraue', text: T.reviewStatus }), el('h1', { text: T.progressAndStatus }),
      el('p', { class: 'lead', text: T.asOf + S.built + T.noneApprovedA + S.total + T.noneApprovedB })));
    page.appendChild(el('ul', { class: 'kpis' }, kpi(S.total, T.articles), kpi(compact(S.words), T.words), kpi(S.q[2] + S.q[3], T.aiReview), kpi(S.q[3], T.factCheck), kpi(S.verify, T.openVerify), kpi(S.domains.reduce(function (a, d) { return a + d.sens_open; }, 0), T.sensNoReview)));
    var qrows = el('div', { class: 'qrows' }, S.q.map(function (n, i) {
      return el('div', { class: 'qrow' }, el('span', null, el('span', { class: 'sw q' + i }), Q_LABEL[i]),
        el('div', { class: 'track', role: 'img', 'aria-label': Q_LABEL[i] + ': ' + n }, el('i', { class: 'seg q' + i, style: 'width:' + pct(n, S.total) + '%' })), el('b', { text: String(n) }));
    }));
    page.appendChild(el('div', { class: 'charts' },
      el('section', { class: 'panel' }, el('h2', { text: T.qualityLevels }), donut(S)),
      el('section', { class: 'panel' }, el('h2', { text: T.byLevel }), qrows,
        el('h2', { style: 'margin-top:26px', text: T.statusPerCatalog }),
        el('ul', { class: 'inlinekv' }, Object.keys(S.status).map(function (k) { return el('li', { text: (ST_LABEL[k] || k) + ': ' + S.status[k] }); })))));
    var sec = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-fd' });
    sec.appendChild(secHead(T.domains, T.progressByDomain, T.barLead));
    sec.lastChild.querySelector('h2').id = 'h-fd';
    var max = Math.max.apply(null, S.domains.map(function (d) { return d.total; }));
    var bars = el('div', { class: 'panel dbars' }, S.domains.slice().sort(function (a, b) { return b.total - a.total; }).map(function (d) {
      var b = stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '));
      b.style.width = (100 * d.total / max) + '%';
      return el('a', { class: 'dbar', href: '#/d/' + d.slug, style: domStyle(d.slug) }, el('span', { text: d.name }), el('div', { style: 'min-width:0' }, b), el('b', { text: String(d.total) }));
    }));
    sec.appendChild(bars); sec.appendChild(el('div', { class: 'legendrow', style: 'margin-top:14px' }, legend()));
    page.appendChild(sec);
    var sec2 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-dt' });
    sec2.appendChild(secHead(T.details, T.tableByDomain));
    sec2.lastChild.querySelector('h2').id = 'h-dt';
    var rows = S.domains.map(function (d) {
      return el('tr', null, el('th', { scope: 'row' }, A('#/d/' + d.slug, d.name)), el('td', { text: String(d.total) }),
        el('td', { class: 'barcell' }, stackBar(d.q, d.total, d.name + ': ' + d.q.map(function (n, i) { return n + ' ' + Q_SHORT[i]; }).join(', '))),
        el('td', { text: d.q.join(' / ') }), el('td', { text: nf(d.words) }), el('td', { text: String(d.verify) }), el('td', { text: String(d.sensitive) }), el('td', { text: String(d.sens_open) }));
    });
    sec2.appendChild(el('div', { class: 'tablewrap' }, el('table', { class: 'dt' },
      el('caption', { class: 'sr', text: T.progressByDomainCap }),
      el('thead', null, el('tr', null, [T.domainEyebrow, T.articles, T.quality, T.q0s + ' / ' + T.q1s + ' / ' + T.q2s + ' / ' + T.q3s, T.words, 'VERIFY', T.sensitive, T.sensNoReviewCap].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
      el('tbody', null, rows))));
    page.appendChild(sec2);
    var sec3 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-vf' });
    sec3.appendChild(secHead(T.openItems, T.openVerifyCap + S.verify_list.length + T.articlesClose, T.verifyLead));
    sec3.lastChild.querySelector('h2').id = 'h-vf';
    sec3.appendChild(el('div', { class: 'box', style: 'max-width:none;margin-top:0' }, el('ul', { class: 'artlist' }, S.verify_list.map(function (v) {
      return el('li', null, el('div', { class: 'at' }, A('#/a/' + v.id, v.t), el('span', { class: 'meta', text: v.dn + ' · ' + v.n + '×' })), v.ctx.length ? el('p', { class: 'sum', text: '“' + v.ctx[0] + '”' }) : null);
    }))));
    page.appendChild(sec3);
    var sec4 = el('section', { class: 'abschnitt', 'aria-labelledby': 'h-sn' });
    sec4.appendChild(secHead(T.humanReview, T.sensNoReviewList + S.sens_list.length + ')', T.humanReviewLead));
    sec4.lastChild.querySelector('h2').id = 'h-sn';
    var byDom = {};
    S.sens_list.forEach(function (x) { (byDom[x.dn] = byDom[x.dn] || []).push(x); });
    Object.keys(byDom).forEach(function (dn) {
      sec4.appendChild(el('details', { class: 'box', style: 'max-width:none;margin-top:12px' }, el('summary', { text: dn + ' (' + byDom[dn].length + ')' }),
        el('ul', null, byDom[dn].map(function (x) { return el('li', null, A('#/a/' + x.id, x.t), ' ', qBadge(x.q)); }))));
    });
    page.appendChild(sec4);
    setPage(T.statistics, page, null, null, false, 'stats');
    return Promise.resolve();
  }

  // ---------- global UI ----------
  var lastY = 0;
  function scrollUI() {
    var y = window.pageYOffset || 0;
    $('#totop').classList.toggle('show', y > 700);
    var art = APP.art;
    if (art && art.body.isConnected) {
      var r = art.body.getBoundingClientRect(), total = Math.max(r.height - window.innerHeight * 0.5, 1);
      $('#rprog').style.transform = 'scaleX(' + Math.min(1, Math.max(0, -r.top / total)) + ')';
      var cur = -1;
      for (var i = 0; i < art.heads.length; i++) { if (art.heads[i] && art.heads[i].getBoundingClientRect().top < 140) cur = i; else break; }
      if (art.cur !== cur) {
        art.cur = cur;
        art.links.forEach(function (l, i) { if (i === cur) { l.classList.add('on'); l.setAttribute('aria-current', 'location'); } else { l.classList.remove('on'); l.removeAttribute('aria-current'); } });
      }
    }
  }
  function initUI() {
    var burger = $('#burger'), root = document.documentElement, ticking = false;
    burger.addEventListener('click', function () {
      var o = document.body.classList.toggle('navopen');
      burger.setAttribute('aria-expanded', o ? 'true' : 'false'); burger.setAttribute('aria-label', o ? T.navClose : T.navOpen);
      if (o) { var c = $('#navclose'); if (c) c.focus(); }
    });
    function setTheme(t) {
      root.setAttribute('data-theme', t); try { localStorage.setItem('alex-theme', t); } catch (e) { }
      var th = $('#theme'); th.setAttribute('aria-label', t === 'dark' ? T.toLight : T.toDark); th.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#ffffff' : '#0a121c');
    }
    setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    $('#theme').addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
    $('#totop').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); var m = $('#main'); m.focus({ preventScroll: true }); });
    window.addEventListener('scroll', function () { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; scrollUI(); }); }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('navopen')) { closeNav(); burger.focus(); return; }
      var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.key === 's' || e.key === 'S') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !APP.sl && /^#\/a\/[^/?]+$/.test(location.hash) && $('#slbtn')) { e.preventDefault(); location.hash = $('#slbtn').getAttribute('href'); return; }
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        var cand = [$('#bigq'), $('#sq'), $('#q')].filter(function (n) { return n && n.offsetParent !== null; })[0] || $('#q');
        cand.focus(); cand.select();
      }
    });
  }
  initUI();
  boot();
})();
