#!/usr/bin/env python3
"""Local translation endpoint for the Alexandria 'Translate' button (prototype).

Reuses the same chat endpoint, model and key lookup as tools/alex_run.py (ALEX_URL / ALEX_MODEL /
ALEX_API_KEY | ALEX_KEY_FILE). The key stays on this machine and is never sent to the browser.

  python tools/alex_translate_proxy.py            # listens on 127.0.0.1:8787
  POST /translate  {"text": "...", "lang": "German"}  ->  {"text": "...", "lang": "German", "cached": false}
  GET  /languages

Binds to localhost only. Translations are cached in work/translations/<sha>.json.
For a public site this must move behind a hosted function (see docs/GITHUB-FEATURES.md, stage 2).
"""
import hashlib, json, pathlib, sys, time, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import alex_run  # URL, MODEL, token(), NO_TEMPLATE

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / "work" / "translations"
LANGS = ["German", "Spanish", "French", "Italian", "Portuguese", "Polish", "Dutch", "Turkish", "Russian", "Arabic", "Chinese", "Japanese"]
MAX_CHARS = 24000
SYS = ("You are a careful translator. Translate the Markdown article into {lang}. Keep Markdown structure, headings, tables, "
       "numbers, names, dates and links exactly; do not add, remove or comment on anything. Output only the translation.")

def translate(text, lang):
    body = {"model": alex_run.MODEL, "temperature": 0.1, "max_tokens": 6000,
            "messages": [{"role": "system", "content": SYS.format(lang=lang)}, {"role": "user", "content": text}]}
    if not alex_run.NO_TEMPLATE: body["chat_template_kwargs"] = {"enable_thinking": False}
    r = urllib.request.Request(alex_run.URL, data=json.dumps(body).encode(),
                               headers={"Content-Type": "application/json", "Authorization": "Bearer " + alex_run.token()})
    ch = json.load(urllib.request.urlopen(r, timeout=180))["choices"][0]
    if ch.get("finish_reason") == "length": raise RuntimeError("truncated")
    return ch["message"]["content"].strip()

class H(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self): self._send(204, {})
    def do_GET(self):
        if self.path == "/languages": return self._send(200, {"languages": LANGS})
        self._send(404, {"error": "not found"})
    def do_POST(self):
        if self.path != "/translate": return self._send(404, {"error": "not found"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            j = json.loads(self.rfile.read(min(n, 200000)))
            text, lang = str(j.get("text", "")), str(j.get("lang", ""))
        except Exception: return self._send(400, {"error": "bad request"})
        if lang not in LANGS or not text.strip() or len(text) > MAX_CHARS: return self._send(400, {"error": "bad language or text size"})
        key = hashlib.sha256((lang + "\n" + text).encode()).hexdigest()[:32]; f = CACHE / (key + ".json")
        if f.is_file(): return self._send(200, dict(json.loads(f.read_text(encoding="utf-8")), cached=True))
        try: out = translate(text, lang)
        except urllib.error.HTTPError as e: return self._send(502, {"error": f"upstream HTTP {e.code}"})
        except Exception as e: return self._send(502, {"error": type(e).__name__})
        res = {"text": out, "lang": lang, "machine_translated": True, "model": alex_run.MODEL, "at": int(time.time())}
        CACHE.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
        self._send(200, dict(res, cached=False))
    def log_message(self, *a): pass

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
    print(f"translate proxy on http://127.0.0.1:{port} (model {alex_run.MODEL})"); ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
