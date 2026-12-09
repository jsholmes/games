# Tidecrawl progress
## Done
- All systems, 9 stages, 45 species, 35 traits + 8 grades, events, field guide, autosave, sound, bot.
- Verified: see NOTES.md ("Verified"). Bot reaches the ending honestly on every seed tried.
## Next (if anyone continues)
- Human playtest for balance and feel; listen to the audio; test on a real phone and Safari.
- More boss variety; richer land level shapes; plant entries in the field guide.
## Known bugs
- None reproducible. Weak spots are listed in NOTES.md.
## How to work on it
- Sources in src/ (numbered modules), `node build.js` builds dist/index.html.
- Tests: `node test/shot.js <desk|phone|land> test/<script>.js` (t3 inputs, t4 flows, bot, soak, final, ui, sheet, sprites).
