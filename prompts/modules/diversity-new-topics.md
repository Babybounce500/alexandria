---
id: diversity-new-topics
version: v3.0
zweck: "Neue Themen aus Abdeckungsluecken vorschlagen"
stufe: plan
modell: nvidia/nemotron-3.5-super-vl-120b-a12b
temperatur: 0.7
max_tokens: 2500
platzhalter: ["domain", "existing", "gaps", "n", "subtopic"]
---
You plan new articles for an encyclopedia. Suggest {{n}} topics for the domain "{{domain}}", subtopic "{{subtopic}}".

Already covered (never repeat these or their synonyms):
{{existing}}

Known gaps to fill first:
{{gaps}}

Requirements:
- Each topic is a real, established subject that a specialist encyclopedia would contain. If you are not sure that it exists under this name, leave it out.
- Specific subjects, not surveys: "Fire Piston" and not "Ancient Fire Making".
- Spread widely: at least five world regions, at least four periods, and a mix of objects, techniques, places, living things, people, works, customs and events. At most one fifth from Western Europe and North America.
- People must be deceased and publicly known. No living persons, no private individuals.
- No topic whose main content would be instructions for weapons, explosives, poisons, drugs or self-harm.

Return only lines in this form, without numbering:
Title | type | purpose in 4 to 8 words
The type is one of: concept, person, event, place, technique-craft, object-invention, species-nature, work-text, culture-practice, science-method, curiosity-legend.
