# Pipeline

1. **Catalog** (`init`): taxonomy nodes become works with status `planned`. Tier `sensitive` for Catholicism, Religions and Philosophy, Law and Politics, Medicine and Health, Economics/Finance.
2. **Draft** (`run`): Nemotron writes an English article draft (600-1000 words, `[VERIFY]` for uncertain facts, no sources invented). Result: `drafted` or `gate_failed`.
3. **Gate G0** (mechanical): length 350-1500 words, >= 3 sections, no URLs, no citation numbers, <= 8 `[VERIFY]`, no AI self-reference, no duplicate lines. Failed works are redrafted or fixed.
4. **Refactor** (agents, Haiku/Sonnet): structure, internal links via `related`, infobox/tables, glossary consistency, examples. Status stays `drafted`.
5. **Review**: Sonnet/Master reads a sample (20 % normal, 100 % sensitive), checks facts against reliable sources, resolves `[VERIFY]`. Status `reviewed`, then `approved` by the owner.
6. **Translate** (optional): DE and others via Nemotron with a second model as reviewer; sensitive texts need human review.
7. **Publish**: only `approved` works, with the label "AI-generated, reviewed on <date>" and noindex until the owner decides otherwise.

Rate limits: max 2 workers; the runner stops after 5 failures in a row (service check). Estimated throughput 2 works per ~25 s (measured in the pilot: 74 drafts in about 12 minutes of wall time with 2 workers).

Expansion and the automatic assembly line: see `docs/AUSBAU-PLAN.md` and `docs/FLIESSBAND.md` (German).
