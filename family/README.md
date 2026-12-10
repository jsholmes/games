# family.js: shared players and saves

`family.js` gives every game the same "Who's playing?" picker and one way to save.

- A grown-up signs in once per device (and once in each app installed to an iPhone or iPad home screen) with a 6-digit code sent to the email of the family's **Brainblades** account.
- After that, each kid taps their name. The names come from the Brainblades family, so adding a kid there adds them everywhere.
- Saves are written on the device at once, then uploaded to the Brainblades server in the background. Opening the game on another device picks up where the kid left off.
- **Just play** keeps everything on the device, like before. It is also what happens when no grown-up has signed in.
- With no internet, games keep working and upload later.

## Using it in a game

```html
<script src="../family/family.js"></script>
<script>
  // Waits until someone has picked who is playing, then gives back their save (or null).
  // `legacy` hands over a save made before family.js; the first player to open the game gets it.
  const save = await Family.load('go-bananas', { legacy: () => oldSaveOrNull() });

  // Whenever there is progress worth keeping. Any JSON under 64 KB.
  Family.save('go-bananas', { best: 3 });
</script>
```

- The game id is the folder name, in lower-case words joined by dashes. `brainblades` is taken.
- Settings that belong to the device, like sound on or off, can stay in the game's own `localStorage`.
- `Family.player()` is who is playing. `Family.showPicker()` opens the picker to switch. Switching reloads the page unless the game passes its own handler to `Family.onPlayerChange`.
- A small name badge sits in the bottom-right corner. A game that shows the player itself can call `Family.hideBadge()` (Go Bananas! does, and puts "Playing as Kit · switch" on its start screen).
- A game with its own player screen (Tidecrawl) can list the family kids itself instead of using the picker:
  - `Family.kids()` lists the kids once a grown-up has signed in on this device (empty otherwise).
  - `Family.choose(key)` makes a kid (`'kid:<id>'`) or `'guest'` the player, as if picked in the picker.
  - `Family.peek(gameId, key)` reads a player's save on this device without switching to them (for "Kit: Early chordate" lines).
  - `Family.save(...)` returns false if this device could not keep the save (storage full or blocked).
  - `Family.save(gameId, data, { player: key })` saves for that player even if someone else is now picked (save the one leaving before you switch).
  - `Family.merge(gameId, (a, b) => joined)` is for games whose progress can be joined, like stars per level. When two devices disagree, the game gets one save holding both (through `onSaveReplaced` if it was already playing) instead of one side winning.
  - `Family.onPickerClose(fn)` is called whenever the picker closes, so a game listing the kids can redraw them (a grown-up may have signed in or out there).
  - `Family.onSaveReplaced(fn)` tells the game when a newer save from another device replaced one here (`{ key, gameId, data }`), so it can switch to it instead of saving over it.
  - `Family.save(gameId, data, { fallback: true })` saves an old device save for the player, but it only counts if no online save turns up.
  - `Family.isFallback(gameId, key)` says whether that player's save here is still such an old save. A game reopening it (say after a reload while offline) keeps saving with `fallback: true` until the kid makes real progress.

## Where things are kept

| What | Where |
| --- | --- |
| Grown-up sign-in, list of kids | Brainblades' Supabase project (`get_my_family`) |
| Each kid's save for each game | Brainblades server: `/api/v1/learning/learners/<kid>/games/<game>/state` |
| Copy on this device | `localStorage` keys starting `family.` |

If two devices save at once, the newer play wins and the other save is kept on the device as `family.backup.<player>.<game>`.

## Turning on the cloud part

`supabaseAnonKey` at the top of `family.js` is filled in. Blank it to make every game save on the device only. That key is the Brainblades Supabase project's publishable key, which is meant to be public. In Supabase, the "Magic Link" email template must include `{{ .Token }}` so the email shows the 6-digit code.

## Tests

```
node family/test/family.test.js
```

The test opens Go Bananas! in Chromium with the sign-in and save servers faked, and checks sign-in, picking a kid, moving a save to another device, two devices saving at once, playing offline, and that the picker fits a phone and an iPad.

```
node family/test/games.test.js [game ...]
```

Checks each game that saves through family.js (Star Chef so far): a kid's online save shows up, finishing a level sends the new progress online, and an old save from before goes to the first player. `SHOTS=<folder>` also takes phone and desktop pictures. Add a game to the `GAMES` list at the top of that file when it moves over.
