# -*- coding: utf-8 -*-
"""Alexandria: Wikimedia-Commons-Bilder je Artikel bestimmen (nur Daten, kein Renderer).
  python tools/alex_images.py --ids a,b,c [--extra 2] [--dry] [--resume] [--limit N] [--domain D] [--all]
Ablauf je Artikel-ID:
  1. Wikipedia-Seite (en): Titel = catalog.source.wikipedia oder Artikeltitel; Redirects folgen; Disambiguation/fehlend -> kein Bild.
  2. prop=pageimages (page_image) + optional prop=images (bis --extra weitere), wikibase_item fuer Lebende-Personen-Check (Wikidata P31=Q5, kein P570).
  3. Fallback: Commons-Dateisuche nach dem Titel, nur bei sehr guter Uebereinstimmung des Dateinamens.
  4. Commons imageinfo (url|size|mime|extmetadata, iiurlwidth=960): Lizenz-Whitelist, sonst abgelehnt mit Grund.
Ausgabe: web/images/<id>.json und web/data/images.json (nur status=ok). Cache: work/images-cache/. Rate: max. 1 Anfrage/s, sequenziell.
Tier 'sensitive' und lebende Personen: nie automatisch ein Bild (status skipped-sensitive / skipped-living)."""
import argparse, hashlib, html, json, re, sys, time, urllib.parse, urllib.request, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "work" / "images-cache"
OUT = ROOT / "web" / "images"
COLL = ROOT / "web" / "data" / "images.json"
LOG = ROOT / "work" / "images-cache" / "images.log"
UA = "AlexandriaBot/0.1 (educational project; contact via GitHub Babybounce500/alexandria)"
SENSITIVE_DOMAINS = {"Catholicism", "Religions and Philosophy", "Law and Politics", "Medicine and Health", "Economics, Finance, Business",
                     "Military History", "Forensic Science and Criminology", "Diplomacy and International Relations", "Public Administration and Statistics",
                     "Labour and Working Life", "Industry and Company Histories", "Pilgrimage and Sacred Places", "Death and Funerary Customs",
                     "Veterinary Medicine", "Dentistry and Oral Health", "Nursing and Hospitals", "Pharmacy and Medicinal Substances"}
MIN_W = 400
BAD_NAME = re.compile(r"logo|icon|placeholder|commons-|wiki(media|pedia)?[-_ ]|symbol|button|pictogram|flag of|coat of arms|emblem|blank|no[ _]image|question[ _]mark|disambig|stub|ambox|edit-|crystal|portal", re.I)
OK_MIME = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"}
_last = [0.0]


def log(msg):
    CACHE.mkdir(parents=True, exist_ok=True)
    line = datetime.datetime.now().strftime("%H:%M:%S ") + msg
    print(line)
    with open(LOG, "a", encoding="utf8") as f:
        f.write(line + "\n")


def api(base, **p):
    """GET mit Cache und 1 Anfrage/s."""
    p["format"] = "json"
    url = base + "?" + urllib.parse.urlencode(sorted(p.items()))
    cf = CACHE / (hashlib.sha1(url.encode()).hexdigest() + ".json")
    if cf.exists():
        return json.loads(cf.read_text(encoding="utf8"))
    wait = 1.5 - (time.time() - _last[0])
    if wait > 0:
        time.sleep(wait)
    for attempt in range(5):
        try:
            _last[0] = time.time()
            d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60))
            break
        except Exception as e:
            if attempt == 4:
                raise
            ra = getattr(e, "headers", None) and e.headers.get("Retry-After")
            time.sleep(min(120, int(ra)) if ra and str(ra).isdigit() else 30 * (attempt + 1))
    CACHE.mkdir(parents=True, exist_ok=True)
    cf.write_text(json.dumps(d), encoding="utf8")
    return d


WP = "https://en.wikipedia.org/w/api.php"
CM = "https://commons.wikimedia.org/w/api.php"
WD = "https://www.wikidata.org/w/api.php"


def plain(h):
    if not h:
        return ""
    h = re.sub(r"<br\s*/?>", ", ", h, flags=re.I)
    h = re.sub(r"<[^>]+>", "", h)
    h = html.unescape(h)
    h = re.sub(r"\s*\[\d+\]", "", h)
    return re.sub(r"\s+", " ", h).strip(" ,;")


def dedupe(t):
    n = len(t)
    if n % 2 == 0 and n >= 8 and t[: n // 2] == t[n // 2:]:
        return t[: n // 2]
    m = re.match(r"^(.{4,}?)\1$", t)
    return m.group(1) if m else t


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def license_ok(m):
    """(ok, grund, lizenzname). m = extmetadata (Werte schon als Text)."""
    short = plain(m.get("LicenseShortName", {}).get("value", ""))
    terms = plain(m.get("UsageTerms", {}).get("value", ""))
    s = short or terms
    if not s:
        return False, "Lizenz fehlt", ""
    if m.get("Restrictions", {}).get("value", "").strip():
        return False, "Restrictions: " + plain(m["Restrictions"]["value"]), s
    if m.get("NonFree", {}).get("value", "").lower() == "true" or re.search(r"fair use|non-free|nonfree", s + terms, re.I):
        return False, "Fair use / non-free", s
    if re.search(r"(^|[\s-])(NC|ND)([\s-]|$)|noncommercial|no derivs|nodervis", s + " " + terms, re.I):
        return False, "NC/ND-Lizenz", s
    if re.match(r"CC0|CC[ -]?Zero", s, re.I):
        return True, "", s
    if re.match(r"(Public domain|PD\b|PD-|No known copyright|Copyrighted free use)", s, re.I) and not re.match(r"Copyrighted", s):
        return True, "", s
    if re.match(r"CC[ -]BY(-SA)?[ -]\d\.\d", s, re.I):
        return True, "", s
    if re.match(r"Attribution\b", s, re.I):
        return True, "", s  # Namensnennung wird unten geprueft
    return False, "Lizenz nicht in Whitelist", s


def info_for(titles):
    """Commons imageinfo fuer bis zu 20 'File:...'-Titel -> {title: kurzinfo oder {'reject':...}}"""
    out = {}
    if not titles:
        return out
    d = api(CM, action="query", titles="|".join(titles[:20]), prop="imageinfo", iiprop="url|size|mime|extmetadata", iiurlwidth=960, redirects=1)
    pages = d.get("query", {}).get("pages", {})
    for pg in pages.values():
        t = pg.get("title")
        ii = (pg.get("imageinfo") or [None])[0]
        if not ii:
            out[t] = {"reject": "keine imageinfo"}
            continue
        out[t] = judge(t, ii)
    # Redirect-Mapping zurueck auf Originaltitel
    for r in d.get("query", {}).get("redirects", []):
        if r["to"] in out:
            out[r["from"]] = out[r["to"]]
    return out


def judge(title, ii):
    m = ii.get("extmetadata", {}) or {}
    ok, why, lic = license_ok(m)
    base = {"file": title, "w": ii.get("width"), "h": ii.get("height"), "license": lic}
    if not ok:
        return {**base, "reject": why}
    if ii.get("mime") not in OK_MIME:
        return {**base, "reject": "Format " + str(ii.get("mime"))}
    if BAD_NAME.search(title):
        return {**base, "reject": "Icon/Logo/Platzhalter (Dateiname)"}
    if (ii.get("width") or 0) < MIN_W:
        return {**base, "reject": "unter %d px Breite" % MIN_W}
    cats = plain(m.get("Categories", {}).get("value", ""))
    if re.search(r"logos?\b|trademark", cats, re.I):
        return {**base, "reject": "Marken-Logo (Kategorie)"}
    author = dedupe(plain(m.get("Artist", {}).get("value", "")))
    credit = dedupe(plain(m.get("Credit", {}).get("value", "")))
    if re.search(r"\.(jpe?g|png|gif|webp|svg|tiff?)$", author, re.I):
        author = ""
    if re.search(r"\.(jpe?g|png|gif|webp|svg|tiff?)$", credit, re.I):
        credit = ""
    is_pd = re.match(r"(CC0|Public domain|PD|No known)", lic, re.I) is not None
    if not is_pd and not (author or credit):
        return {**base, "reject": "keine Namensnennung moeglich (Urheber fehlt)"}
    if not is_pd and re.match(r"Attribution\b", lic, re.I) and not author:
        return {**base, "reject": "Attribution-Lizenz ohne klaren Urheber"}
    who = author or credit
    if len(who) > 120:
        who = who[:117].rstrip() + "..."
    att = "Foto/Bild: %s, %s, via Wikimedia Commons" % (who, lic) if who else "Bild: %s, via Wikimedia Commons" % lic
    return {
        **base,
        "file": title,
        "thumb": ii.get("thumburl") or ii.get("url"),
        "original": ii.get("url"),
        "licenseUrl": plain(m.get("LicenseUrl", {}).get("value", "")),
        "usageTerms": plain(m.get("UsageTerms", {}).get("value", "")),
        "author": author,
        "credit": credit,
        "description": plain(m.get("ImageDescription", {}).get("value", ""))[:400],
        "date": plain(m.get("DateTimeOriginal", {}).get("value", "")),
        "attributionRequired": m.get("AttributionRequired", {}).get("value", ""),
        "attributionText": att,
        "commonsUrl": ii.get("descriptionurl") or "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
        "origW": ii.get("width"), "origH": ii.get("height"),
        "w": ii.get("thumbwidth") or ii.get("width"), "h": ii.get("thumbheight") or ii.get("height"),
        "mime": ii.get("mime"),
    }


def wp_page(wptitle, extra):
    """-> dict(title, missing, disambig, qid, page_image, others[])"""
    d = api(WP, action="query", titles=wptitle, redirects=1, prop="pageimages|pageprops|images", piprop="name", ppprop="disambiguation|wikibase_item", imlimit=50)
    pg = list(d.get("query", {}).get("pages", {}).values())
    if not pg or "missing" in pg[0]:
        return {"missing": True}
    p = pg[0]
    props = p.get("pageprops", {})
    res = {"title": p["title"], "disambig": "disambiguation" in props, "qid": props.get("wikibase_item"),
           "page_image": p.get("pageimage"), "others": []}
    if extra:
        for im in p.get("images", []):
            n = im["title"]
            if n.startswith("File:") and n != "File:" + (res["page_image"] or "").replace("_", " ") and not BAD_NAME.search(n) and not n.lower().endswith((".svg", ".ogg", ".webm", ".ogv", ".pdf", ".tif", ".tiff")):
                res["others"].append(n)
    return res


def wp_search(title):
    """Titel-Variante finden (Plural/Gross-Klein): nur bei gleicher Wortmenge ohne Plural-s."""
    d = api(WP, action="opensearch", search=title, limit=5, namespace=0)
    key = lambda t: sorted(x.rstrip("s") for x in norm(t).split())
    for h in d[1] if len(d) > 1 else []:
        if key(h) == key(title):
            return h
    return None


def living_person(qid):
    """True, wenn Mensch (Q5) ohne Todesdatum (P570) oder unklar bei Mensch."""
    if not qid:
        return False
    d = api(WD, action="wbgetentities", ids=qid, props="claims")
    cl = d.get("entities", {}).get(qid, {}).get("claims", {})
    types = {c.get("mainsnak", {}).get("datavalue", {}).get("value", {}).get("id") for c in cl.get("P31", [])}
    return "Q5" in types and "P570" not in cl


def commons_search(title):
    d = api(CM, action="query", list="search", srsearch=title, srnamespace=6, srlimit=8)
    nt = norm(title)
    if len(nt) < 5:
        return []
    out = []
    for h in d.get("query", {}).get("search", []):
        stem = norm(re.sub(r"\.\w+$", "", h["title"][5:]))
        if stem == nt or stem.startswith(nt + " ") or (nt in stem and len(stem) <= len(nt) + 14):
            out.append(h["title"])
    return out[:3]


def process(w, extra):
    now = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
    rec = {"id": w["id"], "title": w["title"], "domain": w["domain"], "checkedAt": now}
    if w.get("tier") == "sensitive" or w["domain"] in SENSITIVE_DOMAINS:
        return {**rec, "status": "skipped-sensitive"}
    wpt = (w.get("source") or {}).get("wikipedia") or w["title"]
    page = wp_page(wpt, extra)
    if page.get("missing") and wpt != w["title"]:
        page = wp_page(w["title"], extra)
    if page.get("missing"):
        alt = wp_search(w["title"])
        if alt:
            page = wp_page(alt, extra)
    if page.get("missing"):
        page = {"title": None, "page_image": None, "others": [], "qid": None, "disambig": False}
        rec["note"] = "keine Wikipedia-Seite"
    else:
        rec["wikipediaUrl"] = "https://en.wikipedia.org/wiki/" + urllib.parse.quote(page["title"].replace(" ", "_"))
        rec["wikipediaTitle"] = page["title"]
        if page["disambig"]:
            return {**rec, "status": "none", "note": "Begriffsklaerungsseite"}
        if living_person(page["qid"]):
            return {**rec, "status": "skipped-living"}
    cands, rejected = [], []
    if page.get("page_image"):
        cands.append("File:" + page["page_image"].replace("_", " "))
    src = "wikipedia" if cands else None
    if not cands:
        cands = commons_search(w["title"])
        src = "commons-search" if cands else None
    cands += page.get("others", [])[:extra * 4]
    infos = info_for(cands)
    good = []
    for c in cands:
        r = infos.get(c)
        if r is None:
            continue
        if "reject" in r:
            rejected.append({"file": c, "reason": r["reject"], "license": r.get("license", "")})
        else:
            good.append(r)
    if not good:
        return {**rec, "status": "none" if not rejected else "rejected", "rejected": rejected, "note": rec.get("note", "") or ("kein Titelbild" if not cands else "")}
    # Fuer zusaetzliche Bilder: gleiche Lizenzliste, unique Dateien
    main, more = good[0], good[1:1 + extra]
    rec.update(main)
    rec.update({"status": "ok", "source": src, "more": more, "rejected": rejected})
    return rec


def short(r):
    return {"thumb": r["thumb"], "w": r["w"], "h": r["h"], "license": r["license"], "author": r.get("author") or r.get("credit") or "",
            "attributionText": r["attributionText"], "commonsUrl": r["commonsUrl"], "licenseUrl": r.get("licenseUrl", ""), "wikipediaUrl": r.get("wikipediaUrl", "")}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids"); ap.add_argument("--domain"); ap.add_argument("--all", action="store_true")
    ap.add_argument("--status", default="drafted", help="Katalogstatus (Standard drafted); 'any' fuer alle")
    ap.add_argument("--limit", type=int, default=0); ap.add_argument("--extra", type=int, default=0)
    ap.add_argument("--resume", action="store_true"); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    cat = json.loads((ROOT / "catalog.json").read_text(encoding="utf8"))
    by = {w["id"]: w for w in cat}
    if a.ids:
        ids = [i.strip() for i in a.ids.split(",") if i.strip()]
        miss = [i for i in ids if i not in by]
        if miss:
            sys.exit("unbekannte IDs: %s" % miss)
        todo = [by[i] for i in ids]
    elif a.domain or a.all:
        todo = [w for w in cat if (not a.domain or w["domain"] == a.domain) and (a.status == "any" or w["status"] == a.status)]
    else:
        sys.exit("--ids, --domain oder --all angeben")
    OUT.mkdir(parents=True, exist_ok=True)
    def is_own(w):   # Eigenbilder (own: true, alex_import_daniel.py) werden nie von Wikimedia-Treffern ueberschrieben
        f = OUT / (w["id"] + ".json")
        try: return f.exists() and json.loads(f.read_text(encoding="utf8")).get("own") is True
        except Exception: return False
    todo = [w for w in todo if not is_own(w)]
    if a.resume:
        todo = [w for w in todo if not (OUT / (w["id"] + ".json")).exists()]
    if a.limit:
        todo = todo[:a.limit]
    coll = json.loads(COLL.read_text(encoding="utf8")) if COLL.exists() else {}
    stats = {}
    for i, w in enumerate(todo, 1):
        try:
            r = process(w, a.extra)
        except Exception as e:
            log("FEHLER %s: %r" % (w["id"], e))
            continue
        stats[r["status"]] = stats.get(r["status"], 0) + 1
        log("[%d/%d] %s -> %s %s" % (i, len(todo), w["id"], r["status"], r.get("file", "") or r.get("note", "")))
        if a.dry:
            continue
        (OUT / (w["id"] + ".json")).write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding="utf8")
        if r["status"] == "ok":
            e = short(r)
            if r.get("more"):
                e["more"] = [short(m) for m in r["more"]]
            coll[w["id"]] = e
        else:
            coll.pop(w["id"], None)
        COLL.parent.mkdir(parents=True, exist_ok=True)
        js = json.dumps(coll, ensure_ascii=False, separators=(",", ":"))
        COLL.write_text(js, encoding="utf8")
        # file://-Fallback wie web/data/*.js (siehe alex_site.json_out)
        COLL.with_suffix(".js").write_text('window.ALEX=window.ALEX||{};window.ALEX["images"]=' + js + ';', encoding="utf8")
    log("Fertig: " + json.dumps(stats))


if __name__ == "__main__":
    main()

