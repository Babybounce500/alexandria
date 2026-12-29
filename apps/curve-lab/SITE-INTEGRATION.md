# Local integration with the public Alexandria site

The current Replit workspace contains Alexandria Engine, not the public static-site source. The builder keeps that boundary intact and can write the finished files into a local clone when one is available.

From the Alexandria repository root, run:

```sh
node /path/to/this/project/apps/curve-lab/build.mjs --site-root .
```

This creates `web/code/index.html` and nine standalone pages under `web/code/apps/`. To make the section discoverable from the site's existing navigation, add this link to the `index.html` `.mainnav` list:

```html
<a href="web/code/" data-nav="code">Code</a>
```

No changes to the Alexandria Engine, API, Supabase, or live GitHub Pages site are made by the builder. Do not push or publish these files until the owner reviews them.

## Source and licensing

Each app uses short quoted passages from its corresponding public Alexandria article, numbered by prose sentence. The public repository identifies article text as CC BY-SA 4.0; the app and gallery retain that attribution. The software license line remains `License: to be set by the owner`, as requested.

## Browser review still needed

The app templates have static smoke tests. Before merging into the public-site repository, complete the manual browser checklist in `README.md` at 360 px, desktop width, keyboard-only, and with reduced motion enabled.
