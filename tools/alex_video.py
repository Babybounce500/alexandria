# -*- coding: utf-8 -*-
"""Lokales Pilotvideo aus einem Alexandria-Artikel: Folien -> PNG, Piper -> WAV, ffmpeg -> MP4.
  py tools/alex_video.py --id middle-ages-al-jazari
  py tools/alex_video.py --id middle-ages-al-jazari --piper work/video-venv/Scripts/piper.exe \
      --model work/piper-voices/en_US-ljspeech-medium.onnx --dry-run
Keine Online-TTS-Dienste, keine OpenAI-Aufrufe und kein Katalog-Schreiben. Die MP4 liegt
standardmaessig unter work/video/ und wird nicht automatisch committed oder veroeffentlicht.
"""
import argparse, json, os, pathlib, re, shutil, subprocess, sys, wave
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import alex_slides as S

R = S.R
DEFAULT_ID = "middle-ages-al-jazari"
END_NARRATION = ("Related articles and the review notice are shown on this slide. Continue reading the article or return "
                 "to the beginning to review the material again.")


def run(cmd, **kw):
    return subprocess.run([str(x) for x in cmd], capture_output=True, text=True, **kw)


def load_deck(iid):
    title, md = S.load_article(iid)
    f = S.WEB / "slides" / (iid + ".json")
    if f.exists():
        sj = json.loads(f.read_text(encoding="utf-8"))
    else:
        sj, _ = S.generate(iid, title, md, use_model=False)
    S.ensure_narration(sj, title, md)
    for s in sj.get("slides", []):
        if not isinstance(s, dict):
            continue
        nar = s.get("narration")
        if not isinstance(nar, str) or not 25 <= S.wc(nar) <= 70:
            s["narration"] = S.fallback_narration(s, title, md)
    return title, md, sj


def choose_routes(sj, maximum):
    n = len(sj.get("slides", []))
    if n < 1 or maximum < 3:
        raise ValueError("mindestens eine Inhaltsfolie und max-slides >= 3 benoetigt")
    count = min(n, maximum - 2)
    if count == n:
        chosen = list(range(n))
    elif count == 1:
        chosen = [n - 1]
    else:
        chosen = sorted(set(round(j * (n - 1) / (count - 1)) for j in range(count)))
        quiz = next((i for i, s in enumerate(sj["slides"]) if s.get("type") == "quiz"), None)
        if quiz is not None and quiz not in chosen and len(chosen) > 1:
            chosen[-2] = quiz
            chosen = sorted(set(chosen))
    # Titel + Inhaltsfolien + Schlussfolie; nicht mehr als maximum.
    routes = [1] + [i + 2 for i in chosen] + [n + 2]
    return routes[:maximum]


def route_narration(route, sj, title, md):
    n = len(sj["slides"])
    if route == 1:
        text, words = S._narration_from_sentences(S.sentences(S.plain(md)))
        if words >= 25:
            return text
        return S.fallback_narration({"title": sj.get("title", title), "type": "callout", "text": sj.get("hook", "")}, title, md)
    if route == n + 2:
        return END_NARRATION
    return sj["slides"][route - 2]["narration"]


def find_piper(value):
    candidates = [value] if value else [
        R / "work" / "video-venv" / "Scripts" / "piper.exe",
        R / "work" / "video-venv" / "Scripts" / "piper",
        shutil.which("piper") or "",
    ]
    for p in candidates:
        if p and pathlib.Path(p).exists():
            return pathlib.Path(p).resolve()
    raise FileNotFoundError("Piper nicht gefunden; --piper mit lokalem Piper-Executable angeben.")


def find_model(value):
    candidates = [value] if value else [
        R / "work" / "piper-voices" / "en_US-ljspeech-medium.onnx",
        R.parent / "piper-voices" / "en_US-ljspeech-medium.onnx",   # sibling of the repo folder; or pass --model
    ]
    for p in candidates:
        if p and pathlib.Path(p).exists():
            return pathlib.Path(p).resolve()
    raise FileNotFoundError("Piper-Modell nicht gefunden; --model mit en_US-ljspeech-medium.onnx angeben.")


def find_ffmpeg(value):
    if value:
        return pathlib.Path(value).resolve()
    try:
        import imageio_ffmpeg
        return pathlib.Path(imageio_ffmpeg.get_ffmpeg_exe()).resolve()
    except Exception as e:
        raise FileNotFoundError("ffmpeg nicht gefunden; --ffmpeg angeben oder imageio-ffmpeg installieren.") from e


def render_frames(iid, routes, frames, work, width, height, resume):
    if resume and all(f.exists() for f in frames):
        return
    work.mkdir(parents=True, exist_ok=True)
    two = pathlib.Path(os.environ.get("ALEX_RTC") or (R.parent / "tools-src" / "rtc" / "two.js"))
    if not two.exists():
        raise FileNotFoundError(f"Chrome-Renderer fehlt: {two}")
    node = shutil.which("node") or "node"
    script = work / "render.js"
    url = "file:///" + (R / "index.html").as_posix() + f"#/a/{iid}/slides/1"
    script.write_text(r"""
const two = require(process.argv[2]);
const path = require('path');
const iid = process.argv[3], outdir = process.argv[4], routes = JSON.parse(process.argv[5]);
const width = +process.argv[6], height = +process.argv[7], base = process.argv[8];
(async () => {
  const c = await two.client(base + '#/a/' + iid + '/slides/1', 'video-' + process.pid);
  try {
    await c.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
    for (let k = 0; k < routes.length; k++) {
      const hash = '#/a/' + iid + '/slides/' + routes[k];
      await c.ev('location.hash=' + JSON.stringify(hash));
      await two.sl(1400);
      if (!await c.ev("!!document.querySelector('.sl-card')")) throw new Error('Folie nicht gerendert: ' + hash);
      await c.shot(path.join(outdir, String(k + 1).padStart(4, '0') + '.png'));
      console.log('frame ' + (k + 1) + '/' + routes.length + ' route ' + routes[k]);
    }
    if (c.errs.length) console.error(c.errs.join('\n'));
  } finally { c.kill(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
""", encoding="utf-8")
    frames_dir = frames[0].parent
    frames_dir.mkdir(parents=True, exist_ok=True)
    cmd = [node, script, two, iid, frames_dir, json.dumps(routes), width, height, url.split('#')[0]]
    p = run(cmd, timeout=300)
    if p.returncode:
        raise RuntimeError("Chrome-Render fehlgeschlagen:\n" + (p.stdout + p.stderr)[-4000:])


def synthesize(text, wav, piper, model):
    wav.parent.mkdir(parents=True, exist_ok=True)
    p = run([piper, "--model", model, "--output_file", wav], input=text, timeout=180)
    if p.returncode or not wav.exists():
        raise RuntimeError("Piper fehlgeschlagen:\n" + (p.stdout + p.stderr)[-4000:])


def audio_duration(wav):
    with wave.open(str(wav), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def assemble(frames, audios, durations, segments, output, ffmpeg, pause=0.8, resume=False):
    segments_dir = segments[0].parent
    segments_dir.mkdir(parents=True, exist_ok=True)
    for i, (frame, wav, dur, seg) in enumerate(zip(frames, audios, durations, segments), 1):
        if resume and seg.exists():
            continue
        total = dur + pause
        p = run([ffmpeg, "-y", "-loop", "1", "-framerate", "30", "-i", frame, "-i", wav,
                 "-filter_complex", f"[1:a]apad=pad_dur={pause}[a]", "-map", "0:v", "-map", "[a]",
                 "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
                 "-r", "30", "-c:a", "aac", "-b:a", "128k", seg], timeout=300)
        if p.returncode:
            raise RuntimeError(f"ffmpeg-Segment {i} fehlgeschlagen:\n" + (p.stdout + p.stderr)[-4000:])
    listing = segments_dir / "concat.txt"
    listing.write_text("\n".join("file '" + s.as_posix().replace("'", "\\'") + "'" for s in segments) + "\n", encoding="utf-8")
    output.parent.mkdir(parents=True, exist_ok=True)
    p = run([ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", output], timeout=300)
    if p.returncode:
        raise RuntimeError("ffmpeg-Concat fehlgeschlagen:\n" + (p.stdout + p.stderr)[-4000:])
    q = run([ffmpeg, "-i", output], timeout=60)
    m = re.search(r"Duration: (\d+):(\d+):(\d+(?:\.\d+)?)", q.stderr)
    if not m:
        raise RuntimeError("Dauer der erzeugten MP4 konnte nicht gelesen werden")
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--id", default=DEFAULT_ID)
    ap.add_argument("--output")
    ap.add_argument("--work")
    ap.add_argument("--piper")
    ap.add_argument("--model")
    ap.add_argument("--ffmpeg")
    ap.add_argument("--max-slides", type=int, default=10)
    ap.add_argument("--width", type=int, default=1280)
    ap.add_argument("--height", type=int, default=720)
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    title, md, sj = load_deck(a.id)
    routes = choose_routes(sj, a.max_slides)
    narrations = [route_narration(r, sj, title, md) for r in routes]
    work = pathlib.Path(a.work) if a.work else R / "work" / "video" / a.id
    output = pathlib.Path(a.output) if a.output else R / "work" / "video" / (a.id + ".mp4")
    frames = [work / "frames" / f"{i:04d}.png" for i in range(1, len(routes) + 1)]
    audios = [work / "audio" / f"{i:04d}.wav" for i in range(1, len(routes) + 1)]
    if a.dry_run:
        print(json.dumps({"id": a.id, "title": title, "routes": routes, "slides": len(routes),
                          "output": str(output), "narration_words": [S.wc(x) for x in narrations]}, ensure_ascii=False, indent=2))
        return 0
    piper, model, ffmpeg = find_piper(a.piper), find_model(a.model), find_ffmpeg(a.ffmpeg)
    render_frames(a.id, routes, frames, work, a.width, a.height, a.resume)
    durations = []
    for text, wav in zip(narrations, audios):
        if not (a.resume and wav.exists()):
            synthesize(text, wav, piper, model)
        durations.append(audio_duration(wav))
    segments = [work / "segments" / f"{i:04d}.mp4" for i in range(1, len(routes) + 1)]
    duration = assemble(frames, audios, durations, segments, output, ffmpeg, resume=a.resume)
    result = {"id": a.id, "title": title, "output": str(output), "slides": len(routes),
              "duration_seconds": round(duration, 2), "duration": f"{int(duration // 60)}:{duration % 60:04.1f}",
              "piper": str(piper), "model": str(model), "ffmpeg": str(ffmpeg)}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    print(f"VIDEO: {output} | {len(routes)} Folien | {result['duration']}")
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    try:
        sys.exit(main())
    except Exception as e:
        print(f"VIDEO FEHLER: {e}", file=sys.stderr)
        sys.exit(1)
