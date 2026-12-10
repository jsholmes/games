# Delivery and technical requirements (both games)

## Deliverable

- One self-contained file: `dist/index.html` inside your game's folder. Markup, CSS and
  JavaScript all in that one file. You may develop in separate source files and concatenate them
  with a small build script (`node build.js`); the built single file is the deliverable and must
  be reproducible from your sources.
- It begins with `<!DOCTYPE html>`, has a `<title>`, and directly after the title a
  `<meta name="claude:search" content="...">` of two to four plain sentences (under 600
  characters) saying what the page is, what a person does in it, how it looks, and its genre.
- Do not put `viewport-fit=cover` in the viewport meta unless you also pad with
  `env(safe-area-inset-*)`.
- Keep the file under about 2 MB.

## Hosting limits (the page runs in a sandboxed frame under a strict content security policy)

- Scripts: inline, or from `cdnjs.cloudflare.com` (preferred), `cdn.jsdelivr.net/npm/` or
  `unpkg.com`. Anything else is silently blocked. Pin exact versions.
- Images, audio and fonts: only `data:` or `blob:` URIs, or generated in code (canvas, WebAudio).
  Remote images never load. Prefer generating all art and sound in code. Do not embed hundreds
  of `data:` URIs.
- No `fetch`, `XMLHttpRequest` or `WebSocket` to other hosts. The one exception is the family's
  shared sign-in and online saves (`family/family.js`, inlined by the Tidecrawl and Deep Time builds): the game must
  play exactly as before when those calls fail or are blocked, falling back to the device slots.
- `alert`, `confirm`, `prompt`, downloads and `window.open` do nothing. Build dialogs in the page.
- Fullscreen, pointer lock and audio playback may only be requested inside a click or tap
  handler, wrapped in try/catch, and the game must work when they are refused. A "tap to start"
  screen is the natural place to unlock audio.
- `localStorage` may be missing or throw. Wrap every use in try/catch and work without it. Use it
  only for autosave and settings.
- Web Workers only from `blob:` URLs.
- The frame can be any size, from a phone in portrait (about 390 x 700) to a desktop window.
  Handle resize and device pixel ratio. The page itself must not scroll or zoom during play
  (`touch-action: none` on the play surface).

## Controls

- Keyboard and touch are both first-class. Show hints for whichever the player is using: touch
  controls appear on the first touch, keyboard hints on the first key press.
- Touch: a virtual stick on the left, action buttons on the right, each at least 56 px, with
  multi-touch. Nothing may depend on hover or right-click.
- Phone portrait must be playable, not only landscape.
- Pause when the tab is hidden, and offer a pause button.
- Teach by doing in the first minute. Never a wall of text.

## Quality bar

- Playable from title screen to ending without dead ends or soft locks. Complete beats broad: a
  finished run with fewer species is better than many species and a broken ending.
- Target 60 fps on a desktop and at least 30 fps on a mid-range phone. Clamp or fix the timestep.
- No console errors.
- Original work only. This is a genre homage. Use no names, characters, sprites, text, music or
  level layouts from E.V.O.: Search for Eden, Spore or any other existing game. Real species
  names are science and are fine. Write all field-guide text in your own words.

## Suggested order of work

1. Vertical slice: move, eat, earn points, evolve, see the creature change, on touch and keyboard.
2. The ocean era complete, ending with leaving the water.
3. The land era playable through to the ending card.
4. Environment events, field guide, autosave.
5. Polish: balance, sound, feedback effects.

Build and test after each step, so there is always a working game on disk.

## Testing (required before you report)

- Use a headless browser. Check what exists first (`npx playwright --version`,
  `python3 -c "import playwright"`, `which chromium chromium-browser google-chrome`). If nothing
  is installed, try `npm i playwright && npx playwright install chromium`. The npm registry is
  reachable; other downloads may be blocked. If a download fails with a proxy or TLS error, read
  `~/.ccr/README.md`. If no browser can be had, fall back to Node syntax checks plus unit tests
  of the game logic, and say so plainly in your report.
- This workspace cannot reach CDNs. If your page loads a library from a CDN, install the same
  pinned version from npm and have your test intercept the CDN URL (Playwright `page.route`) and
  serve the local copy. The shipped file must still point at the CDN.
- For WebGL in headless Chromium, software rendering usually needs launch flags such as
  `--use-angle=swiftshader` or `--enable-unsafe-swiftshader`.
- Expose a test hook, `window.__game`, for inspecting state and for debug helpers (grant points,
  jump to a stage, change time scale), so a script can drive start, first evolution, era change
  and ending. Keep it harmless for real players.
- Check three sizes: 390 x 844 with touch emulation, 844 x 390, and 1280 x 720. Take screenshots
  of the title, play in each era, the evolution screen and the ending. Look at the screenshots
  yourself (the Read tool opens PNG files) and fix what looks wrong: overlapping controls,
  unreadable text, a blank canvas, a creature that does not visibly change.
- Prove the ending is reachable with a scripted or bot playthrough, and run at least two minutes
  of simulated play to catch exceptions and runaway memory.
- Report measured frame times if you can get them.

## What to hand back

Your final message is read by the coordinating agent, not by the player. Give:

- the path and size of `dist/index.html`
- a title and the `claude:search` text
- the controls
- a summary of your rules: how points are earned, how costs scale, prerequisites, trade-offs,
  environment events, what death costs
- what you verified and how, with screenshot paths
- known issues, anything you cut, and a frank note on the weakest parts

Write the same to `NOTES.md` in your folder.

Work only inside your own folder. Another agent is building a different game in a sibling
folder; do not read or change it. The two games are meant to be independent designs.
