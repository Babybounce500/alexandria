# Decisions

- 2026-12-27 (Daniel): **No PDFs for Alexandria, HTML5 only.** Articles are served as JSON and rendered in the browser (`web/a/<id>.json`); no PDF or other bulk exports are generated, because 500+ articles would produce gigabytes. A print stylesheet for single articles is enough.
