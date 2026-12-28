# -*- coding: utf-8 -*-
"""Modellvergleich fuer die Artikel-Erzeugung (direkt NVIDIA Build, eigener Key, getrennt vom Replit-Proxy).
  py tools/alex_modeltest.py --ids id1,id2,id3 [--models super,ultra,kimi,glm,minimax,qwen4] [--out work/modeltest]
Nutzt denselben Prompt (v3, alex_prompts.build_write) und dasselbe Gate wie alex_run.py. Schreibt nichts in catalog.json oder works/.
Sequentiell, 1 Aufruf zugleich. Key aus ALEX_API_KEY oder ALEX_KEY_FILE (wie alex_run.py; wird nie ausgegeben).
Hinweis: Modellnamen in MODELS sind die Namen des NVIDIA-Build-Katalogs; bei anderen Anbietern ALEX_MODELTEST_URL und MODELS anpassen."""
import argparse, json, os, pathlib, re, sys, time, urllib.error, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_run as A
import alex_prompts as P

URL = os.environ.get("ALEX_MODELTEST_URL", "https://integrate.api.nvidia.com/v1/chat/completions")   # any OpenAI-compatible endpoint; the MODELS names must exist there
MODELS = {
    "super": "nvidia/nemotron-3.5-super-vl-120b-a12b",
    "ultra": "nvidia/nemotron-3-ultra-550b-a55b",
    "lightning": "nvidia/nemotron-3.5-lightning-30b-a3b",
    "kimi": "moonshotai/kimi-k3.1-pro",
    "glm": "z-ai/glm-5.3-flash",
    "minimax": "minimaxai/minimax-m3.1-flash",
    "qwen4": "qwen/qwen4-35b-a3b",
}


def key():
    # same lookup as alex_run.token(): ALEX_API_KEY, ALEX_KEY_FILE, then the maintainer's legacy file
    return A.token()


ZEN_URL = "https://opencode.ai/zen/v1/chat/completions"   # OpenCode Zen; free models accept the public key "public"


def call(model, messages, max_tokens=3500, timeout=240, zen=False):
    body = {"model": model, "messages": messages, "temperature": 0.2, "max_tokens": max_tokens}
    url = ZEN_URL if zen else URL
    if zen:
        body["max_tokens"] = max(max_tokens, 8000)   # reasoning models spend tokens on thinking first
    if "nemotron" in model and not zen:
        body["chat_template_kwargs"] = {"enable_thinking": False}
    for v in range(3):
        try:
            r = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + ("public" if zen else key()), "User-Agent": "alexandria-modeltest/1.0"})
            d = json.load(urllib.request.urlopen(r, timeout=timeout))
            ch = d["choices"][0]
            return ch["message"].get("content") or "", ch.get("finish_reason"), None
        except urllib.error.HTTPError as e:
            err = f"HTTP {e.code}"
            if e.code in (429, 503):
                time.sleep(30 * (v + 1)); continue
            return "", None, err
        except Exception as e:
            return "", None, str(e)[:100]
    return "", None, "429/503 nach 3 Versuchen"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", required=True); ap.add_argument("--models", default="super,ultra,kimi,glm,minimax,qwen4"); ap.add_argument("--out", default="work/modeltest")
    a = ap.parse_args()
    out = A.R / a.out; out.mkdir(parents=True, exist_ok=True)
    cat = {w["id"]: w for w in A.load_catalog()}
    rows = []
    for i in a.ids.split(","):
        w = cat[i.strip()]; built = P.build_write(w)
        for m in a.models.split(","):
            zen = m.startswith("zen:"); model = m[4:] if zen else MODELS[m]; t0 = time.time()
            txt, fin, err = call(model, built["messages"], built["max_tokens"], zen=zen)
            sec = round(time.time() - t0, 1)
            body = re.sub(r"^Related:.*$", "", txt, flags=re.M).strip()
            prob = A.gate(body, w["domain"]) if body else ["leer"]
            if fin == "length": prob.append("abgeschnitten")
            d = out / m.replace(":", "_"); d.mkdir(exist_ok=True)
            (d / f"{i}.md").write_text(body, encoding="utf-8")
            nums = len(re.findall(r"\b\d[\d,.]*\b", body)); ver = body.count("[VERIFY]")
            row = dict(id=i, model=m, words=len(body.split()), sec=sec, numbers=nums, verify=ver, gate=prob, err=err)
            rows.append(row); print(json.dumps(row, ensure_ascii=False), flush=True)
    (out / "results.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
