# Alexandria voice listening test

Tool: `tools/alex_voicetest.py` (run with the system Python, not the venv).

```
py tools\alex_voicetest.py build --max-en 40     # Piper: select, download, generate, index.html
py tools\alex_voicetest.py kokoro                # Kokoro: needs work\voicetest\kokoro-venv
py tools\alex_voicetest.py html                  # rebuild voices.json + index.html from results.json
```

`--force` regenerates existing audio. Without it, finished voices are skipped, so an
interrupted run continues where it stopped.

## Folders

All large files live on E:, never on C: (C: has little free space).

| Path | Content |
| --- | --- |
| `work\voicetest\piper\<voice>\` | Piper `.onnx`, `.onnx.json`, `MODEL_CARD` |
| `work\voicetest\kokoro\` | Kokoro `kokoro-v1.0.int8.onnx`, `voices-v1.0.bin` |
| `work\voicetest\kokoro-venv\` | Python venv with `kokoro-onnx` and `soundfile` (no PyTorch) |
| `work\voicetest\out\piper\`, `out\kokoro\` | MP3 samples (libmp3lame, `-q:a 4`, mono) |
| `work\voicetest\results.json` | Cache of finished voices (resume point) |
| `work\voicetest\voices.json` | Result table: engine, voice, language, quality, licence, RTF, files |
| `work\voicetest\index.html` | Listening page. Works by double-click, data is embedded |
| `work\voicetest\pipcache\`, `tmp\` | pip cache and temp files (not copied) |

The Piper venv is the existing `work\alexandria-repo\work\video-venv`. ffmpeg comes from
`imageio_ffmpeg`, the same binary `tools/alex_video.py` uses.

## Sample variants

- English voices: `plain` (original text, standard settings), `tuned` (prepared text,
  Piper `length_scale 1.08`, `noise_scale 0.6`, `noise_w_scale 0.7`, `sentence_silence 0.35`),
  `polished` (tuned + ffmpeg: highpass 70 Hz, compressor, loudnorm -16 LUFS).
- Other languages: `plain` and `polished` only, with one neutral sentence in that language.
- Kokoro: speed 1.0 for plain, speed 0.95 for tuned and polished.

Texts for non-English voices are machine translations and may contain errors. Where no
reliable translation was available, the English neutral sentence is used and marked as such.

## Licences

The licence text is copied from the `License:` line of each `MODEL_CARD`. Status:

- `ok`: public domain, CC0, CC BY, CC BY-SA, MIT or Apache
- `check`: unclear or missing (`not found`)
- `restricted`: non-commercial (NC) or research only

Kokoro: licence line from the `license:` front matter of `hexgrad/Kokoro-82M`.

This is a reading of the model cards, not legal advice.

## Known gaps

- No Croatian (`hr_HR`) voice exists in the Piper catalogue. Four close Slavic voices
  (Serbian, Slovenian, Slovak, Czech) read a Croatian sentence and are marked
  "approximation, not Croatian".
- Kokoro does not support Croatian. Its non-English voices are French, Spanish, Italian,
  Portuguese, Hindi, Japanese and Mandarin.
- Meta MMS-TTS (`facebook/mms-tts-hrv`) is CC BY-NC 4.0 (non-commercial) and needs PyTorch.
  It is not installed.
