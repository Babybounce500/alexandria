# Alexandria Curve Lab

Nine self-contained interactive curve apps for Alexandria's public English encyclopedia. Each app has its own JSON configuration and a shared DOM-free math engine. The app pages use only inline CSS and JavaScript, render article text with DOM `textContent`, and make no network calls except when the reader follows an article link.

## Build and test

```sh
node apps/curve-lab/build.mjs
node --test apps/curve-lab/tests/engine.test.mjs apps/curve-lab/tests/ui.test.mjs
node apps/curve-lab/tests/browser-smoke.mjs
```

Or run the full sequence from the family folder:

```sh
cd apps/curve-lab
npm test
```

The family has no package dependencies. The browser smoke test uses the Chromium already available in this Replit environment through its DevTools protocol; set `CHROMIUM_PATH` if Chromium lives elsewhere. It loads every built page, checks browser errors, confirms that the canvas received pixels, and changes both the trace slider and a parameter slider.

## Apps

| Article | Instrument |
|---|---|
| Archimedean Spiral | Constant turn spacing and radial growth |
| Cycloid | Rolling rim point, arch dimensions, length and area |
| Cardioid | Polar form beside the equal-circle construction |
| Catenary | Chain sag with a same-span, same-sag parabola |
| Clothoid | Curvature transition and curvature-versus-distance plot |
| Bézier Curve | Draggable points, keyboard coordinate controls and de Casteljau steps |
| Hilbert Curve | Visit-order color path, cell count and length |
| Dragon Curve | Paper-folding sequence and right-angle path |
| Apollonian Gasket | Recursive tangent-circle packing and bend values |

## Configuration

Each file in `configs/` contains:

- `articleId`, `title`, `domain`, and `module`
- `purpose`, parameters with labels, units, ranges and defaults
- `source`: short verbatim quotes with sentence numbers from the article
- `presets` and three concrete experiments

To add another article to this family, copy a config, verify every quote against its public article, and run the tests. Do not put a formula, constant, historical date, or factual claim in an app unless the app's `source` quotes support it or a code comment names a standard reference.

## Engine notes

- The cycloid area uses the standard circle area formula `πr²`; the text source says one arch has three times the generating circle's area. Reference: Archimedes, *Measurement of a Circle*, Proposition 1.
- Fresnel C and S use `C(x) = ∫ cos(πt²/2)dt` and `S(x) = ∫ sin(πt²/2)dt`; the implementation comment points to Abramowitz and Stegun, *Handbook of Mathematical Functions*, §7.3.
- Bézier evaluation includes independent de Casteljau and Bernstein forms.
- The Hilbert direct index-to-cell mapping is tested against a separately expanded L-system.
- Apollonian packing uses the Descartes bend relation and complex bend-centre relation to place tangent circles. Tests check the first three new bends and the Descartes residual for every generated circle's recorded parent triple.

## Browser review checklist

- Open each of the nine built pages at desktop width and 360 px width.
- Use Tab, Shift+Tab, arrow keys and Enter/Space; ensure focus remains visible and every parameter is keyboard-operable.
- On the Bézier page, move every point with both the canvas drag and the X/Y sliders; verify the curve and readout stay in sync.
- On the cycloid page, play and pause the wheel, then scrub manually. Repeat with reduced motion enabled.
- On the remaining pages, change every parameter and confirm the drawing, live coordinates and numerical readout update.
- Confirm the article quotes are legible and open the matching Alexandria article.
- Check the browser console for errors and the network panel for unexpected requests.

## Public-site handoff

The static website source is not checked out in this workspace. See `SITE-INTEGRATION.md` and `site-nav.patch`. When a local Alexandria repository is available, run the builder with `--site-root /path/to/alexandria`; it writes the gallery and app files under `web/code/`. Nothing is pushed or published by the build.
