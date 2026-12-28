
All features are static, English-only through the central `T` objects, require no account or tracking, keep state only in `localStorage` (with try/catch), and use no external runtime calls or remote libraries.

## Implemented order

1. **12 – Report an error** (`web/app.js`, `tools/alex_site_test.js`)
   - Article footer link to `https://github.com/Babybounce500/alexandria/issues/new`.
   - Title and body are URL-encoded and contain article ID, title and current URL.
   - The link opens GitHub in a new tab; nothing is sent by Alexandria. The hint is “opens GitHub”.

2. **11 – Sources & checks panel** (`tools/alex_site.py`, `web/app.js`, `web/style.css`)
   - The server maps fact-check claims to `checked`, `corrected` and `removed-as-unverified`, keeps only conservative English text and URL-safe sources, and excludes German review notes.
   - The article panel is keyboard accessible and shows the honest notice: “AI-written, reviewed by AI agents against web sources; not human-verified”.
   - Raw `rn`/`fn` notes are emitted empty on the next site build. German source titles fall back to URLs.
   - The current generated `web/a/` files have not been rebuilt while the article run is active; the next site build is required to populate the new fields.

3. **13 – Last reviewed and changelog** (`tools/alex_site.py`, `web/app.js`, `web/changelog.html`, `web/changelog.js`, `web/changelog.css`)
   - Articles and index entries receive `reviewed` and `reviewed_kind` from existing review, fix and fact-check metadata. Missing dates are shown as “not recorded”; no date is invented.
   - The article footer shows the date/kind, the catalog status and a link to `web/changelog.html`.
   - The next site build writes `web/data/changelog.json` and the file:// fallback `.js`, sorted newest first and limited to 200 metadata events. The standalone page uses only local data and `textContent`.

## Planned in the recommended order

4. **9 – Glossary popups** from reviewed OpenCode material only. The inspected source has 287 entries, but 200 contain `[VERIFY]`; it must not be imported unreviewed.
5. **6 – Learning paths** generated from the graph and explicitly marked until human review.
6. **8 – Flashcards** with a local Leitner system.
7. **7 – Map and timeline** with sourced fields only; sensitive articles have no map. A simplified local world SVG is preferred over external map tiles.

## Tests

Feature-specific checks belong in `tools/alex_site_test.js`. External links are inspected, never opened by the test. Browser tests use local files and mocked APIs where needed.

- Feature 11 isolated Chrome fixture: **10 passed, 0 failed**.
- Feature 13 isolated Chrome fixture: **10 passed, 0 failed**.
- Python helper fixtures and `py_compile` pass; JavaScript syntax checks pass.
- The full static suite still has the pre-existing slide/image-data failures; no site build was run during the active article run.
