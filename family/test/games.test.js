// Checks that each game saves through family.js: a kid's save comes down from
// the (pretend) cloud, new progress goes back up, and an old save made on this
// device before family.js is handed to the first player.
// Run from the repo root:  node family/test/games.test.js [game ...]
// SHOTS=<folder> also saves a phone and a desktop picture of each game's menu.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const { KIT, ADDIE, serve, fakeCloud, device, ls } = require('./helpers');

const signedIn = () => ({
  'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
  'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }),
});

// One entry per game.
//  cloud:   Kit's save already online
//  shows:   (page) => resolves once the game shows that save
//  earn:    (page) => makes progress the game should save
//  saved:   (data) => true when the uploaded save has that progress
//  legacy:  localStorage from before family.js, and a check that it was kept
const GAMES = {
  chef: {
    cloud: { stars: [3, 2] },
    shows: (page) => page.waitForFunction(() => document.getElementById('total').textContent.startsWith('⭐ 5 /')),
    // Tap Pancakes, cook it perfectly, and finish the level the normal way.
    earn: async (page) => {
      await page.click('.lvl:nth-child(3)');
      await page.waitForSelector('#game.show');
      await page.evaluate(() => { G.score = 95; finish(); });
      await page.waitForSelector('#done.show');
    },
    saved: (d) => d.stars[2] === 3 && d.stars[0] === 3,
    // Another device earned 3 stars on Lemonade meanwhile; this one earns 3 on Pancakes.
    conflict: { other: { stars: [3, 3] }, both: (d) => d.stars[1] === 3 && d.stars[2] === 3,
      leave: (page) => page.click('#menuBtn'),
      shows: async (page) => { await page.waitForFunction(() => document.getElementById('total').textContent.startsWith('⭐ 9 /')); } },
    // Pancakes earned here while offline; Lemonade earned on another device meanwhile.
    offline: { here: { stars: [3, 0, 3] }, cloud: { stars: [3, 3] }, both: (d) => d.stars[1] === 3 && d.stars[2] === 3,
      shows: (page) => page.waitForFunction(() => document.getElementById('total').textContent.startsWith('⭐ 9 /')) },
    legacy: { before: { 'starchef-v1': JSON.stringify({ stars: [1, 1, 1, 1] }) },
      shows: (page) => page.waitForFunction(() => document.getElementById('total').textContent.startsWith('⭐ 4 /')) },
  },  // Deep Blue: each kid's best size and favourite fish.
  fish: (() => {
    const bestIs = (page, n) => page.waitForFunction((n) => !document.getElementById('play').disabled
      && document.getElementById('bestStat').textContent.startsWith('Best ' + n), n, { timeout: 15000 });
    return {
      cloud: { best: 120, fish: 1 },
      shows: (page) => bestIs(page, 120),
      // Swim, grow to size 180, then bump into a much bigger fish.
      earn: async (page) => {
        await page.click('#play');
        await page.evaluate(() => { const g = window.__game, p = g.player; p.len = 6; g.invuln = 0;
          const f = g.fishes[0]; f.len = 30; f.pos.copy(p.pos); });
        await page.waitForFunction(() => !document.getElementById('over').hidden, null, { timeout: 30000 });
      },
      saved: (d) => d.best >= 180 && d.fish === 1,
      conflict: { other: { best: 300, fish: 1 }, both: (d) => d.best === 300,
        leave: (page) => page.click('#again'),
        shows: (page) => page.waitForFunction(() => document.getElementById('bestStat').textContent.startsWith('Best 300')) },
      offline: { here: { best: 200, fish: 2 }, cloud: { best: 150, fish: 1 }, both: (d) => d.best === 200,
        shows: (page) => bestIs(page, 200) },
      legacy: { before: { 'deepblue3d-best': '77', 'deepblue3d-fish': '2' }, shows: (page) => bestIs(page, 77) },
      extra: {
        // Pressing Enter (not just the Swim! button) waits until the kid's save has come down.
        'Enter waits for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/fish'] = { revision: 1, state: { savedAt: 1, data: { best: 120, fish: 1 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          // Hold the download back until the test lets it go.
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/fish/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForFunction(() => window.__game && window.__game.state === 'title');
          await page.keyboard.press('Enter');
          await page.waitForTimeout(300);
          assert.equal(await page.evaluate(() => window.__game.state), 'title');
          // A fish tapped while loading does nothing, since the save would undo it.
          assert.equal(await page.evaluate(() => document.getElementById('play').disabled), true);
          await page.$eval('#picker .pick:nth-child(3)', (b) => b.click());
          assert.equal(await page.getAttribute('#picker .pick:nth-child(3)', 'aria-pressed'), 'false');
          letGo();
          await bestIs(page, 120);
          assert.equal(await page.getAttribute('#picker .pick:nth-child(2)', 'aria-pressed'), 'true');
          await page.click('#picker .pick:nth-child(3)');
          assert.equal(await page.getAttribute('#picker .pick:nth-child(3)', 'aria-pressed'), 'true');
          await page.keyboard.press('Enter');
          await page.waitForFunction(() => window.__game.state === 'play');
          await context.close();
        },
      },
    };
  })(),

  // One adventure per kid: the critters caught, and which one you are.
  critters: (() => {
    const o = (lvl) => ({ lvl, xp: 0, hp: 20 });
    const adv = (owned, cur = 'embercub', run = 'r1', started = 1) => ({ run, started, cur, owned, px: 0, py: 0 });
    const cont = (page, name) => page.waitForFunction((n) => document.getElementById('starters').style.opacity === ''
      && document.getElementById('contBtn').offsetParent && document.getElementById('contBtn').textContent.includes(n), name);
    const has = (page, ids) => page.waitForFunction((w) => S ? w.every((id) => S.owned[id]) : false, ids);
    return {
      cloud: adv({ embercub: o(5), sproutle: o(4) }),
      shows: (page) => cont(page, 'Embercub'),
      // Keep playing, win a battle against a wild Zippit the normal way, and stay Embercub.
      earn: async (page) => {
        await page.click('#contBtn');
        await page.evaluate(() => { const w = wilds[0]; w.id = 'zippit'; w.lvl = 2; startBattle(w); win(); });
        await page.waitForSelector('#win.show', { timeout: 15000 });
        await page.click('#stayBtn');
      },
      saved: (d) => d.owned.zippit && d.owned.sproutle && d.owned.embercub.lvl >= 5,
      // Meanwhile Bubblim was caught on the iPad.
      conflict: { other: adv({ embercub: o(5), sproutle: o(4), bubblim: o(3) }),
        both: (d) => d.owned.zippit && d.owned.bubblim && d.owned.sproutle,
        shows: (page) => has(page, ['zippit', 'bubblim', 'sproutle']) },
      offline: { here: adv({ embercub: o(6), zippit: o(2) }), cloud: adv({ embercub: o(5), bubblim: o(3) }),
        both: (d) => d.owned.zippit && d.owned.bubblim && d.owned.embercub.lvl === 6,
        shows: (page) => cont(page, 'Embercub') },
      legacy: { before: { critterQuest1: JSON.stringify({ cur: 'puddlepup', owned: { puddlepup: o(7) } }) },
        shows: (page) => cont(page, 'Puddlepup') },
      extra: {
        // A save from the iPad comes in mid-battle; anything this device sends before the battle ends still has the iPad's critters.
        'critters from another device that arrive mid-battle are in every save sent': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/critters'] = { revision: 1, state: { savedAt: 1, data: adv({ embercub: o(5) }) } };
          const k = 'family.save.kid:' + KIT + '.critters';
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await cont(page, 'Embercub');
          await page.click('#contBtn');
          await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, k, { timeout: 15000 });
          cloud.saves[KIT + '/critters'] = { revision: 9, state: { savedAt: Date.now() - 1000, data: adv({ embercub: o(5), bubblim: o(3) }) } };
          await page.evaluate(() => { const w = wilds[0]; w.id = 'zippit'; w.lvl = 2; startBattle(w); win(); });
          await page.waitForSelector('#win.show', { timeout: 15000 });
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r.data.owned.bubblim && !r.dirty; }, k, { timeout: 15000 });
          await page.evaluate(() => save());   // something saves while the win screen is still up
          await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/critters'].state.data;
          assert.ok(d.owned.bubblim && d.owned.zippit, 'online now: ' + Object.keys(d.owned));
          await page.click('#stayBtn');
          await has(page, ['bubblim', 'zippit']);
          await context.close();
        },
        // Started over on the iPad while a battle was going on here: the new adventure wins, and the battle can't save the old one back.
        'a new adventure from another device mid-battle is not overwritten': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/critters'] = { revision: 1, state: { savedAt: 1, data: adv({ embercub: o(5) }) } };
          const k = 'family.save.kid:' + KIT + '.critters';
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await cont(page, 'Embercub');
          await page.click('#contBtn');
          await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, k, { timeout: 15000 });
          cloud.saves[KIT + '/critters'] = { revision: 9, state: { savedAt: Date.now() - 1000, data: adv({ sproutle: o(3) }, 'sproutle', 'r2', Date.now() - 1000) } };
          await page.evaluate(() => { const w = wilds[0]; w.id = 'zippit'; w.lvl = 2; startBattle(w); win(); });
          // Once the new adventure has come in, tap "Stay" if the win screen is still up.
          await page.waitForFunction((k) => { try { return JSON.parse(localStorage.getItem(k)).data.run === 'r2'; } catch (e) { return false; } }, k, { timeout: 15000 });
          try { await page.click('#stayBtn', { timeout: 2000 }); } catch (e) {}
          await cont(page, 'Sproutle');
          await page.waitForTimeout(3000);
          assert.equal(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), k)).data.run, 'r2', 'this device keeps the new adventure');
          assert.equal(cloud.saves[KIT + '/critters'].state.data.run, 'r2', 'online keeps the new adventure');
          await context.close();
        },
        // Started over on the iPad (a new adventure) after an older one was left unsent here: the new one wins.
        'a new adventure started on another device wins over an older one': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/critters'] = { revision: 2, state: { savedAt: Date.now() + 60000, data: adv({ sproutle: o(3) }, 'sproutle', 'r2', 100) } };
          const k = 'family.save.kid:' + KIT + '.critters';
          const before = Object.assign(signedIn(), { [k]: JSON.stringify({ data: adv({ embercub: o(9) }), savedAt: Date.now() - 60000, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await cont(page, 'Sproutle');
          await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/critters'].state.data;
          assert.equal(d.run, 'r2'); assert.ok(!d.owned.embercub);
          await context.close();
        },
      },
    };
  })(),

  // Six worlds per kid; each world is one detective and their case.
  'cloud-mystery': (() => {
    const kid = (name, solved) => ({ v: 1, name, skin: 1, hair: 0, coat: 0, solved, mute: true, cs: null, style: 1, hat: true });
    const names = (page, want) => page.waitForFunction((w) => { const g = document.getElementById('wgrid');
      return g.style.opacity === '' && w.every((n) => g.textContent.includes(n)); }, want);
    return {
      cloud: { cur: -1, worlds: [kid('Kit', 2)], t: [5] },
      shows: (page) => names(page, ['Kit', '2 solved']),
      // Make a new world in the second slot and name the detective.
      earn: async (page) => {
        await page.click('#wgrid .wslot:nth-child(2)');
        await page.fill('#nameIn', 'Kitty');
      },
      saved: (d) => d.worlds[1] && d.worlds[1].name === 'Kitty' && d.worlds[0].solved === 2,
      // Meanwhile another device made a world in the third slot.
      conflict: { other: { cur: -1, worlds: [kid('Kit', 2), null, kid('Iggy', 0)], t: [5, 0, 5] },
        both: (d) => d.worlds[1] && d.worlds[1].name === 'Kitty' && d.worlds[2] && d.worlds[2].name === 'Iggy' && d.worlds[0].solved === 2,
        leave: (page) => page.click('#backW'),
        shows: (page) => names(page, ['Kitty', 'Iggy']) },
      offline: { here: { cur: -1, worlds: [kid('Kit', 2), kid('Kitty', 0)], t: [5, 5] },
        cloud: { cur: -1, worlds: [kid('Kit', 2), null, kid('Iggy', 0)], t: [5, 0, 5] },
        both: (d) => d.worlds[1].name === 'Kitty' && d.worlds[2].name === 'Iggy',
        shows: (page) => names(page, ['Kitty', 'Iggy']) },
      legacy: { before: { 'cloud-castle-mystery-worlds': JSON.stringify({ cur: -1, worlds: [kid('Old', 4)] }) },
        shows: (page) => names(page, ['Old', '4 solved']) },
      extra: {
        // Two devices each had old worlds from before; neither has been played since, so both kids' worlds are kept.
        'old worlds on two devices are both kept': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/cloud-mystery'] = { revision: 1, state: { savedAt: 1, data: { cur: -1, worlds: [null, kid('FromIpad', 1)], t: [0, 0] } } };
          const before = Object.assign(signedIn(), { 'cloud-castle-mystery-worlds': JSON.stringify({ cur: -1, worlds: [kid('FromHere', 3)] }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await names(page, ['FromHere', 'FromIpad']);
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.cloud-mystery')))).dirty, null, { timeout: 15000 });
          const d = cloud.saves[KIT + '/cloud-mystery'].state.data;
          assert.equal(d.worlds[0].name, 'FromHere'); assert.equal(d.worlds[1].name, 'FromIpad');
          await context.close();
        },
        // The world open here was deleted on the iPad afterwards: it stays deleted, and this device goes back to the worlds.
        'a world deleted on another device stays deleted': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/cloud-mystery'] = { revision: 1, state: { savedAt: 1, data: { cur: -1, worlds: [kid('Kit', 2)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.click('#wgrid .wslot:nth-child(1)');
          await page.waitForSelector('#titleCard', { state: 'visible' });
          cloud.saves[KIT + '/cloud-mystery'] = { revision: 9, state: { savedAt: Date.now() + 60000, data: { cur: -1, worlds: [null], t: [Date.now() + 60000] } } };
          // Something still running in the game (a nap) saves a little later: it must not bring the world back.
          await page.evaluate(() => { const g = window.__game; setTimeout(() => { try { g.startPlay(false); } catch (e) {} }, 9000); });
          await page.fill('#nameIn', 'Kitty');
          await page.waitForSelector('#worldsBox', { state: 'visible', timeout: 15000 });
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.cloud-mystery')))).dirty, null, { timeout: 15000 });
          await page.waitForTimeout(12000);  // nothing puts it back
          assert.equal(cloud.saves[KIT + '/cloud-mystery'].state.data.worlds[0], null);
          assert.ok(!(await page.textContent('#wgrid')).includes('Kit'), 'not shown');
          if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'cloud-mystery-deleted-elsewhere.png') });
          await context.close();
        },
      },
    };
  })(),
  // Six worlds per kid, joined world by world like Cloud Castle Mystery.
  'golden-stone': (() => {
    const w = (name, world, beaten) => ({ world, name, kind: 'dragon', c1: '#6fcf97', c2: '#ffb347', beaten, gems: 3, won: false, zone: 0, reach: 0, hunt: 0,
      house: [{ t: 'stone', x: 0, z: -3.5, r: 0 }], intro: true, mute: true, zapped: false, home: false, wins: 0, age: 8 });
    const names = (page, want) => page.waitForFunction((x) => { const g = document.getElementById('worlds');
      return g.style.opacity === '' && x.every((n) => g.textContent.includes(n)); }, want, { timeout: 20000 });
    return {
      cloud: { cur: 0, list: [w('Kit', 'Sky Land', 2)], t: [5] },
      shows: (page) => names(page, ['Sky Land', 'Bosses beaten: 2 of 4']),
      // Make a new world in the second slot: a creature called Kitty in Moon Land.
      earn: async (page) => {
        await page.click('#worlds .wslot:nth-child(2)');
        await page.fill('#nm', 'Kitty');
        await page.fill('#wn', 'Moon Land');
        await page.click('#ages .age >> nth=3');
        await page.click('#makeGo');
      },
      saved: (d) => d.list[1] && d.list[1].name === 'Kitty' && d.list[0].beaten === 2,
      // Meanwhile another device made a world in the third slot.
      conflict: { other: { cur: 0, list: [w('Kit', 'Sky Land', 2), null, w('Iggy', 'Fire Land', 1)], t: [5, 0, 5] },
        both: (d) => d.list[1] && d.list[1].name === 'Kitty' && d.list[2] && d.list[2].name === 'Iggy' && d.list[0].beaten === 2,
        leave: (page) => page.evaluate(() => { save(); toTitle(); }),
        shows: (page) => names(page, ['Moon Land', 'Fire Land']) },
      offline: { here: { cur: 0, list: [w('Kit', 'Sky Land', 2), w('Kitty', 'Moon Land', 0)], t: [5, 5] },
        cloud: { cur: 0, list: [w('Kit', 'Sky Land', 2), null, w('Iggy', 'Fire Land', 1)], t: [5, 0, 5] },
        both: (d) => d.list[1].name === 'Kitty' && d.list[2].name === 'Iggy',
        shows: (page) => names(page, ['Moon Land', 'Fire Land']) },
      legacy: { before: { 'hunt-golden-stone-worlds': JSON.stringify({ cur: 0, list: [w('Old', 'Old Land', 3)] }) },
        shows: (page) => names(page, ['Old Land', 'Bosses beaten: 3 of 4']) },
      extra: {
        // The very first save format (one world, before the world list) still comes along.
        'the oldest one-world save comes along too': async ({ browser, url }) => {
          const { context, page } = await device(browser, null, { key: '', before: { 'hunt-golden-stone-v1': JSON.stringify(w('Oldest', '', 1)) } });
          await page.goto(url);
          await page.click('.fam-kid >> text=Just play');
          await names(page, ['World 1', 'Oldest the']);
          await context.close();
        },
        // While Kit plays a world here, the iPad plays the same world further: this device goes back to the worlds,
        // and nothing still running here (like the 6-second autosave or leaving the page) puts the older copy back.
        'the same world played further on another device wins': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/golden-stone'] = { revision: 1, state: { savedAt: 1, data: { cur: 0, list: [w('Kit', 'Sky Land', 1)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Sky Land']);
          await page.click('#worlds .wslot:nth-child(1)');
          await page.waitForFunction(() => mode === 'play');
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/golden-stone'] = { revision: 9, state: { savedAt: later, data: { cur: 0, list: [w('Kit', 'Sky Land', 3)], t: [later] } } };
          await page.evaluate(() => { S.gems = 99; save(); });   // this device saves, bumps into the newer one
          await page.waitForEvent('load', { timeout: 20000 });  // back to the worlds
          await names(page, ['Bosses beaten: 3 of 4']);
          await page.waitForTimeout(8000);  // nothing puts the old copy back
          assert.equal(cloud.saves[KIT + '/golden-stone'].state.data.list[0].beaten, 3);
          await context.close();
        },
        // A world deleted on the iPad stays deleted here.
        'a world deleted on another device stays deleted': async ({ browser, url, signedIn }) => {
          // This device still has Moon Land (unsent); the iPad deleted it later.
          const cloud = fakeCloud();
          const both = { cur: 0, list: [w('Kit', 'Sky Land', 1), w('Kit', 'Moon Land', 0)], t: [5, 5] };
          cloud.saves[KIT + '/golden-stone'] = { revision: 2, state: { savedAt: 9, data: { cur: 0, list: [w('Kit', 'Sky Land', 1), null], t: [5, 9] } } };
          const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.golden-stone']: JSON.stringify({ data: both, savedAt: 1, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await names(page, ['Sky Land']);
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.golden-stone')))).dirty, null, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/golden-stone'].state.data.list[1], null);
          assert.ok(!(await page.textContent('#worlds')).includes('Moon Land'), 'not shown');
          await context.close();
        },
        // Tapping a world before this kid's worlds have loaded does nothing.
        'worlds wait for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/golden-stone'] = { revision: 1, state: { savedAt: 1, data: { cur: 0, list: [null, w('Kit', 'Sky Land', 2)], t: [0, 5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/golden-stone/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForSelector('#worlds .wslot');
          await page.$eval('#worlds .wslot:nth-child(1)', (b) => b.click());
          assert.equal(await page.evaluate(() => $('make').classList.contains('show')), false, 'maker stays shut');
          letGo();
          await names(page, ['Sky Land']);
          await context.close();
        },
      },
    };
  })(),
  // Up to six worlds per kid, each with an id and change time, joined world by world.
  'jungle-dash': (() => {
    const w = (id, name, bank, t = 5) => ({ id, t, name, skin: 1, hair: 'pony', hairColor: '#4a2c1a', shirt: '#ff6fae', pants: '#4f6bd8', outfit: 'pants',
      hat: 'headband', back: 'none', bank, best: 100, bestStars: 3, owned: ['headband', 'none'], reached: 0 });
    const kit = w('a', 'Kit', 12);
    const names = async (page, want) => {
      await page.waitForFunction(() => document.getElementById('menu').style.opacity === '' || document.getElementById('worlds').classList.contains('show'), null, { timeout: 15000 });
      if (!(await page.isVisible('#worlds'))) await page.click('#worldsBtn');
      await page.waitForFunction((x) => x.every((n) => document.getElementById('wList').textContent.includes(n)), want, { timeout: 15000 });
    };
    const ready = (page) => page.waitForFunction(() => document.getElementById('menu').style.opacity === '' && document.getElementById('menu').classList.contains('show'), null, { timeout: 15000 });
    return {
      cloud: { worlds: [kit], cur: 'a', gone: {} },
      shows: async (page) => { await ready(page); await page.waitForFunction(() => document.getElementById('menuStats').textContent.includes('12 stars')); },
      // Make a new world with a hero called Kitty.
      earn: async (page) => {
        await page.click('#worldsBtn');
        await page.click('#newWorldBtn');
        await page.fill('#nameIn', 'Kitty');
        await page.click('#doneBtn');
      },
      saved: (d) => d.worlds.some((x) => x.name === 'Kitty') && d.worlds.some((x) => x.name === 'Kit' && x.bank === 12),
      // Meanwhile another device made Iggy's world.
      conflict: { other: { worlds: [kit, w('c', 'Iggy', 4)], cur: 'a', gone: {} },
        both: (d) => ['Kit', 'Kitty', 'Iggy'].every((n) => d.worlds.some((x) => x.name === n)),
        shows: (page) => names(page, ['Kitty', 'Iggy']) },
      offline: { here: { worlds: [kit, w('b', 'Kitty', 0)], cur: 'a', gone: {} },
        cloud: { worlds: [kit, w('c', 'Iggy', 4)], cur: 'a', gone: {} },
        both: (d) => ['Kitty', 'Iggy'].every((n) => d.worlds.some((x) => x.name === n)),
        shows: (page) => names(page, ['Kitty', 'Iggy']) },
      legacy: { before: { 'star-dash-worlds': JSON.stringify([{ name: 'Old', bank: 7 }, { name: 'Older', bank: 2 }]), 'star-dash-current': '1' },
        shows: async (page) => { await page.waitForFunction(() => document.getElementById('menuStats').textContent.includes('Older')); await names(page, ['Old', 'Older']); } },
      extra: {
        // The very first save format (one hero, before worlds) still comes along.
        'the oldest one-hero save comes along too': async ({ browser, url }) => {
          const { context, page } = await device(browser, null, { key: '', before: { 'star-dash-v1': JSON.stringify({ name: 'Oldest', bank: 5 }) } });
          await page.goto(url);
          await page.click('.fam-kid >> text=Just play');
          await page.waitForFunction(() => document.getElementById('menuStats').textContent.includes('Oldest'));
          await context.close();
        },
        // This device still has Kitty's world (unsent); the iPad deleted it later.
        'a world deleted on another device stays deleted': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 2, state: { savedAt: 9, data: { worlds: [kit], cur: 'a', gone: { b: 9 } } } };
          const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.jungle-dash']: JSON.stringify({ data: { worlds: [kit, w('b', 'Kitty', 0)], cur: 'a', gone: {} }, savedAt: 1, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.jungle-dash')))).dirty, null, { timeout: 15000 });
          assert.ok(!cloud.saves[KIT + '/jungle-dash'].state.data.worlds.some((x) => x.id === 'b'));
          assert.ok(!(await page.textContent('#wList')).includes('Kitty'), 'not shown');
          await context.close();
        },
        // Kit's world here was played further on the iPad: this device takes the iPad's copy, and nothing
        // still running here puts the older copy back.
        'the same world played further on another device wins': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 1, state: { savedAt: 1, data: { worlds: [kit], cur: 'a', gone: {} } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await ready(page);
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/jungle-dash'] = { revision: 9, state: { savedAt: later, data: { worlds: [w('a', 'Kit', 99, later)], cur: 'a', gone: {} } } };
          await page.click('#makeBtn');
          await page.click('#creator .sw >> nth=2');  // a change here saves, and bumps into the newer copy
          await page.waitForEvent('load', { timeout: 20000 });
          await page.waitForFunction(() => document.getElementById('menuStats').textContent.includes('99 stars'), null, { timeout: 15000 });
          await page.waitForTimeout(6000);
          assert.equal(cloud.saves[KIT + '/jungle-dash'].state.data.worlds[0].bank, 99);
          await context.close();
        },
        // On the Gifts screen with Kitty picked, Kitty's world is deleted on the iPad: the gift doesn't go to whoever
        // moved into Kitty's place in the list.
        'a gift never goes to the wrong world after a join': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          const three = { worlds: [kit, w('b', 'Kitty', 0), w('c', 'Iggy', 0)], cur: 'a', gone: {} };
          cloud.saves[KIT + '/jungle-dash'] = { revision: 1, state: { savedAt: 1, data: three } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/jungle-dash/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.goto(url);
          await ready(page);
          await page.click('#makeBtn');
          await page.click('#creator .sw >> nth=2');  // saves; the upload waits
          await page.click('#doneBtn');
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/jungle-dash'] = { revision: 9, state: { savedAt: later, data: { worlds: [kit, w('c', 'Iggy', 0)], cur: 'a', gone: { b: later } } } };
          await page.click('#giftsBtn');
          await page.click('#gItems .sw >> nth=0');
          await page.click('#gWho .sw >> text=Kitty');
          letGo();
          await page.waitForFunction(() => !document.getElementById('gWho').textContent.includes('Kitty'), null, { timeout: 15000 });
          await page.click('#gGive');
          assert.ok((await page.textContent('#gMsg')).includes('pick who'), await page.textContent('#gMsg'));
          await page.waitForTimeout(3000);
          const d = cloud.saves[KIT + '/jungle-dash'].state.data;
          const iggy = d.worlds.find((x) => x.id === 'c');
          assert.ok(!(iggy.inbox && iggy.inbox.length), 'nothing sent to Iggy');
          assert.equal(d.worlds.find((x) => x.id === 'a').bank, 12);
          await context.close();
        },
        // A friend gift code was just made (and paid for) when worlds join in from the iPad: the code stays on screen.
        'a new gift code stays on screen when worlds join': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 1, state: { savedAt: 1, data: { worlds: [kit], cur: 'a', gone: {} } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/jungle-dash/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.goto(url);
          await ready(page);
          await page.click('#giftsBtn');
          await page.click('#gItems .sw >> nth=0');
          await page.click('#gWho .sw >> text=friend');
          await page.click('#gGive');  // makes the code and saves; the upload waits
          const code = await page.textContent('#gCode');
          assert.ok(code.length > 3 && await page.isVisible('#gCodeBox'));
          await page.fill('#gIn', 'HALF-TYP');
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/jungle-dash'] = { revision: 9, state: { savedAt: later, data: { worlds: [kit, w('c', 'Iggy', 4, later)], cur: 'a', gone: {} } } };
          letGo();
          await page.waitForFunction(() => document.getElementById('gWho').textContent.includes('Iggy'), null, { timeout: 15000 });
          assert.ok(await page.isVisible('#gCodeBox'), 'code still shown');
          assert.equal(await page.textContent('#gCode'), code);
          assert.equal(await page.inputValue('#gIn'), 'HALF-TYP');
          await context.close();
        },
        // Kit sends 5 stars to Kitty here while Kitty's world is played further on the iPad: the gift still arrives.
        'a gift sent here survives the other world being played elsewhere': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 1, state: { savedAt: 1, data: { worlds: [kit, w('b', 'Kitty', 0)], cur: 'a', gone: {} } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/jungle-dash/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.goto(url);
          await ready(page);
          await page.click('#giftsBtn');
          await page.click('#gItems .sw >> text=5');
          await page.click('#gWho .sw >> text=Kitty');
          await page.click('#gGive');
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/jungle-dash'] = { revision: 9, state: { savedAt: later, data: { worlds: [kit, w('b', 'Kitty', 50, later)], cur: 'a', gone: {} } } };
          letGo();
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 10 && !r.dirty; }, 'family.save.kid:' + KIT + '.jungle-dash', { timeout: 15000 });
          const d = cloud.saves[KIT + '/jungle-dash'].state.data;
          const kitty = d.worlds.find((x) => x.id === 'b');
          assert.equal(kitty.bank, 50);
          assert.ok(kitty.inbox && kitty.inbox.some((g) => g.id === 's5'), 'gift waiting: ' + JSON.stringify(kitty.inbox));
          assert.equal(d.worlds.find((x) => x.id === 'a').bank, 7);
          await context.close();
        },
        // Kitty opened a 5-star gift on the iPad, but this device changed Kitty later without opening it: the gift
        // stays waiting in the copy that wins, so its stars aren't lost.
        'a gift opened only in the losing copy stays waiting': async ({ browser, url, signedIn }) => {
          const g = { id: 's5', from: 'Kit', gid: 'g1' };
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 2, state: { savedAt: 9, data: { worlds: [kit, Object.assign(w('b', 'Kitty', 5, 9), { got: ['g1'], inbox: [] })], cur: 'a', gone: {} } } };
          const later = Date.now() + 60000;
          const here = { worlds: [kit, Object.assign(w('b', 'Kitty', 0, later), { inbox: [g], hair: 'bun' })], cur: 'a', gone: {} };
          const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.jungle-dash']: JSON.stringify({ data: here, savedAt: 1, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await ready(page);
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, 'family.save.kid:' + KIT + '.jungle-dash', { timeout: 15000 });
          const kitty = cloud.saves[KIT + '/jungle-dash'].state.data.worlds.find((x) => x.id === 'b');
          assert.equal(kitty.bank, 0);
          assert.ok(kitty.inbox.some((x) => x.gid === 'g1'), 'gift still waiting: ' + JSON.stringify(kitty));
          await context.close();
        },
        // The iPad sent Kitty a gift while this device played both worlds (so this device's copies win): the gift
        // still reaches this page, and the next save here doesn't wipe it.
        'a gift from another device survives when this device\'s copies win': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 1, state: { savedAt: 1, data: { worlds: [kit, w('b', 'Kitty', 0)], cur: 'a', gone: {} } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/jungle-dash/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.goto(url);
          await ready(page);
          await page.click('#makeBtn');
          await page.click('#creator .sw >> nth=2');  // Kit changes here; the upload waits
          await page.click('#doneBtn');
          const g = { id: 's5', from: 'Iggy', gid: 'g2' };
          cloud.saves[KIT + '/jungle-dash'] = { revision: 9, state: { savedAt: 9, data: { worlds: [kit, Object.assign(w('b', 'Kitty', 0), { inbox: [g] })], cur: 'a', gone: {} } } };
          letGo();
          const k = 'family.save.kid:' + KIT + '.jungle-dash';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 10 && !r.dirty; }, k, { timeout: 15000 });
          await page.click('#makeBtn');
          await page.click('#creator .sw >> nth=3');  // another change here saves again
          await page.click('#doneBtn');
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 11 && !r.dirty; }, k, { timeout: 15000 });
          const kitty = cloud.saves[KIT + '/jungle-dash'].state.data.worlds.find((x) => x.id === 'b');
          assert.ok(kitty.inbox && kitty.inbox.some((x) => x.gid === 'g2'), 'gift still waiting: ' + JSON.stringify(kitty));
          await context.close();
        },
        // Tapping Play or Worlds before this kid's worlds have loaded does nothing.
        'the menu waits for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/jungle-dash'] = { revision: 1, state: { savedAt: 1, data: { worlds: [kit], cur: 'a', gone: {} } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/jungle-dash/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForSelector('#playBtn');
          await page.$eval('#playBtn', (b) => b.click());
          await page.$eval('#worldsBtn', (b) => b.click());
          assert.equal(await page.isVisible('#creator'), false, 'no hero maker');
          assert.equal(await page.isVisible('#worlds'), false, 'no worlds list');
          letGo();
          await page.waitForFunction(() => document.getElementById('menuStats').textContent.includes('12 stars'), null, { timeout: 15000 });
          await context.close();
        },
      },
    };
  })(),
  // Stars are counted per device, so two devices' stars add up instead of one winning.
  'lo-que-comemos': (() => {
    const stars = (page, n) => page.waitForFunction((x) => document.getElementById('menuScreen').style.opacity === ''
      && document.getElementById('totalStars').textContent === String(x), n, { timeout: 15000 });
    return {
      cloud: { stars: 5, bestStreak: 4, by: { ipad: 5 } },
      shows: (page) => stars(page, 5),
      // Play a round of Emparejar and get everything right: 3 stars.
      earn: async (page) => {
        await page.click('.mode-btn[data-mode="match"]');
        await page.waitForSelector('#gameScreen:not(.hidden)');
        await page.evaluate(() => { score = totalQuestions; endGame(); });
        await page.click('#overlayMenuBtn');
      },
      saved: (d) => d.stars === 8 && d.by.ipad === 5,
      // Meanwhile the iPad earned 4 more.
      conflict: { other: { stars: 9, bestStreak: 6, by: { ipad: 9 } },
        both: (d) => d.stars === 12 && d.by.ipad === 9 && d.bestStreak === 6,
        shows: (page) => stars(page, 12) },
      offline: { here: { stars: 3, bestStreak: 1, by: { here: 3 } },
        cloud: { stars: 9, bestStreak: 6, by: { ipad: 9 } },
        both: (d) => d.stars === 12,
        shows: (page) => stars(page, 12) },
      legacy: { before: { 'lo_que_comemos_save_v2': JSON.stringify({ stars: 7, bestStreak: 2 }) },
        shows: (page) => stars(page, 7) },
      extra: {
        // Tapping a game before this kid's stars have loaded does nothing.
        'games wait for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/lo-que-comemos'] = { revision: 1, state: { savedAt: 1, data: { stars: 5, bestStreak: 4, by: { ipad: 5 } } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/lo-que-comemos/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForSelector('.mode-btn[data-mode="match"]');
          await page.$eval('.mode-btn[data-mode="match"]', (b) => b.click());
          assert.equal(await page.isVisible('#gameScreen'), false, 'no round yet');
          letGo();
          await stars(page, 5);
          await page.click('.mode-btn[data-mode="match"]');
          await page.waitForSelector('#gameScreen:not(.hidden)');
          await context.close();
        },
        // Another tab for the same kid joined newer iPad stars into the saved copy: this tab's next save
        // doesn't send the iPad's older count back.
        'an older tab never lowers another device\'s stars': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/lo-que-comemos'] = { revision: 1, state: { savedAt: 1, data: { stars: 5, bestStreak: 4, by: { ipad: 5 } } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await stars(page, 5);
          const k = 'family.save.kid:' + KIT + '.lo-que-comemos';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          // What the other tab did: joined 9 iPad stars and sent them.
          const nine = { stars: 9, bestStreak: 4, by: { ipad: 9 } };
          cloud.saves[KIT + '/lo-que-comemos'] = { revision: 2, state: { savedAt: 2, data: nine } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, nine]);
          await page.click('.mode-btn[data-mode="match"]');
          await page.waitForSelector('#gameScreen:not(.hidden)');
          await page.evaluate(() => { score = totalQuestions; endGame(); });
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/lo-que-comemos'].state.data;
          assert.equal(d.by.ipad, 9, JSON.stringify(d));
          assert.equal(d.stars, 12);
          await context.close();
        },
        // A new best streak earned by answering here goes online, and is still there when the game opens again.
        'a new best streak goes online': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/lo-que-comemos'] = { revision: 1, state: { savedAt: 1, data: { stars: 5, bestStreak: 4, by: { ipad: 5 } } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await stars(page, 5);
          await page.click('.mode-btn[data-mode="match"]');
          await page.waitForSelector('#gameScreen:not(.hidden)');
          await page.evaluate(() => { streak = 6; handleAnswer(true, null, null, [], 'ok'); });
          const k = 'family.save.kid:' + KIT + '.lo-que-comemos';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/lo-que-comemos'].state.data.bestStreak, 7);
          await page.evaluate(() => localStorage.clear());
          await page.evaluate((s) => { for (const [a, b] of Object.entries(s)) localStorage.setItem(a, b); }, signedIn());
          await page.reload();
          await stars(page, 5);
          assert.equal(await page.textContent('#bestStreak'), '7');
          await context.close();
        },
      },
    };
  })(),
  // Three slots per kid, joined slot by slot like Cloud Castle Mystery's worlds.
  'midnight-milk-run': (() => {
    const g = (night, score, lives = 2) => ({ night, score, lives, best: score, saved: 1 });
    const shows = (page, want) => page.waitForFunction((x) => { const c = document.getElementById('card'); const sl = c.querySelector('.slots');
      return sl && sl.style.opacity === '' && x.every((n) => c.textContent.includes(n)); }, want, { timeout: 20000 });
    const toSlots = async (page) => { await page.keyboard.press('Escape'); await page.click('#card [data-act="quit"]'); };
    return {
      cloud: { slots: [g(3, 500)], t: [5], last: 0 },
      shows: (page) => shows(page, ['Night 3 · 500 pts']),
      // Start a new game in slot 2.
      earn: (page) => page.click('#card .slotbtn[data-slot="1"]'),
      saved: (d) => d.slots[1] && d.slots[1].night === 1 && d.slots[0].score === 500,
      // Meanwhile another device played slot 3.
      conflict: { other: { slots: [g(3, 500), null, g(2, 200)], t: [5, 0, 5], last: 0 },
        both: (d) => d.slots[1] && d.slots[1].night === 1 && d.slots[2] && d.slots[2].score === 200 && d.slots[0].score === 500,
        leave: toSlots,
        shows: (page) => shows(page, ['Night 1 · 0 pts', 'Night 2 · 200 pts']) },
      offline: { here: { slots: [g(3, 500), g(1, 50)], t: [5, 5], last: 0 },
        cloud: { slots: [g(3, 500), null, g(2, 200)], t: [5, 0, 5], last: 0 },
        both: (d) => d.slots[1].score === 50 && d.slots[2].score === 200,
        shows: (page) => shows(page, ['50 pts', '200 pts']) },
      legacy: { before: { 'midnight-milk-saves': JSON.stringify([g(4, 900, 1)]), 'midnight-milk-last': '0' },
        shows: (page) => shows(page, ['Night 4 · 900 pts']) },
      extra: {
        // An erased slot on the iPad stays erased, even though this device still had it.
        'a slot erased on another device stays erased': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 2, state: { savedAt: 9, data: { slots: [g(3, 500), null], t: [5, 9], last: 0 } } };
          const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.midnight-milk-run']: JSON.stringify({ data: { slots: [g(3, 500), g(1, 50)], t: [5, 5], last: 0 }, savedAt: 1, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await shows(page, ['500 pts']);
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.midnight-milk-run')))).dirty, null, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[1], null);
          assert.ok(!(await page.textContent('#card')).includes('50 pts ·'), 'not shown');
          await context.close();
        },
        // Slot 1 was played further on the iPad: starting it here bumps into that, and this device goes back to the
        // slots with the iPad's game, which nothing here overwrites.
        'the same slot played further on another device wins': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 9, state: { savedAt: later, data: { slots: [g(5, 800)], t: [later], last: 0 } } };
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForEvent('load', { timeout: 20000 });
          await shows(page, ['Night 5 · 800 pts']);
          await page.waitForTimeout(5000);
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0].score, 800);
          await context.close();
        },
        // Another tab for the same kid saved a game in slot 2: starting slot 1 in this older tab doesn't send
        // slot 2 back empty.
        'an older tab never undoes another tab\'s slot': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          // What the other tab did: saved Night 2 in slot 2 and sent it.
          const other = { slots: [g(3, 500), g(2, 200)], t: [5, Date.now()], last: 1 };
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/midnight-milk-run'].state.data;
          assert.ok(d.slots[1] && d.slots[1].score === 200, JSON.stringify(d));
          await context.close();
        },
        // Another tab played slot 1 further while this tab is still playing its older copy: this tab's next save
        // doesn't put the older night back; it goes back to the slots instead.
        'an older tab never saves over a slot another tab played further': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          await page.click('#card .slotbtn[data-slot="0"]');
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          const other = { slots: [g(5, 800)], t: [Date.now() + 1000], last: 0 };
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 3, state: { savedAt: 3, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 3; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          const reloaded = page.waitForEvent('load', { timeout: 20000 });
          await page.evaluate(() => window.__game.saveNow());
          await reloaded;
          await shows(page, ['Night 5 · 800 pts']);
          await page.waitForTimeout(3000);
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0].score, 800);
          await context.close();
        },
        // Another tab played slot 1 further while this tab sat on the slots: starting slot 1 here starts from that newer night.
        'starting a slot uses the newest copy from another tab': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          const other = { slots: [g(5, 800)], t: [Date.now()], last: 0 };
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/midnight-milk-run'].state.data;
          assert.equal(d.slots[0].night, 5, JSON.stringify(d));
          assert.equal(d.slots[0].score, 800);
          await context.close();
        },
        // Slot 1 was last played here and then played further in another tab: erasing slot 2 still erases it.
        'erasing a slot works after another tab played a different one': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500), g(2, 200)], t: [5, 5], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts', 'Night 2 · 200 pts']);
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          const other = { slots: [g(5, 800), g(2, 200)], t: [Date.now(), 5], last: 0 };
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#card [data-act="erase"][data-slot="1"]');
          await page.click('#card [data-act="erase-yes"][data-slot="1"]');
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/midnight-milk-run'].state.data;
          assert.equal(d.slots[1], null, JSON.stringify(d));
          assert.equal(d.slots[0].score, 800);
          await context.close();
        },
        // The iPad played slot 1 on to Night 5 (from the same Night 3 this device has open), and this device then
        // starts its older Night 3 a moment later: the iPad's further game is kept, and this device goes back to it.
        'starting an old copy of a slot never undoes nights played on another device': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], v: [{ ipad: 5 }], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          const now = Date.now();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 9, state: { savedAt: now, data: { slots: [g(5, 800)], t: [now], v: [{ ipad: 5, ipad2: now }], last: 0 } } };
          await page.waitForTimeout(20);
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForEvent('load', { timeout: 20000 });
          await shows(page, ['Night 5 · 800 pts']);
          await page.waitForTimeout(4000);
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0].score, 800);
          await context.close();
        },
        // Offline here, slot 1 is started twice from its old Night 3 while the iPad plays it on to Night 5: when the
        // two meet, saving twice here doesn't count as having seen the iPad's game, so Night 5 is kept.
        'saving an old copy twice never undoes nights played on another device': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [100], v: [{ ipad: 100 }], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/midnight-milk-run/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForTimeout(30);
          await toSlots(page);
          await page.click('#card .slotbtn[data-slot="0"]');
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 9, state: { savedAt: 150, data: { slots: [g(5, 800)], t: [150], v: [{ ipad: 150 }], last: 0 } } };
          const reloaded = page.waitForEvent('load', { timeout: 20000 });
          letGo();
          await reloaded;
          await shows(page, ['Night 5 · 800 pts']);
          await page.waitForTimeout(4000);
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0].score, 800);
          await context.close();
        },
        // A slot played here and then erased here stays erased, and a game over here (back to Night 1) stays.
        'erasing or restarting a slot played here sticks': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500), g(4, 600)], t: [5, 5], v: [{ ipad: 5 }, { ipad: 5 }], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts', 'Night 4 · 600 pts']);
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForTimeout(30);
          await toSlots(page);
          await page.click('#card [data-act="erase"][data-slot="0"]');
          await page.click('#card [data-act="erase-yes"][data-slot="0"]');
          await page.click('#card .slotbtn[data-slot="1"]');
          await page.waitForTimeout(30);
          await page.evaluate(() => window.__game.saveNow(1, 0, 3));   // game over: back to Night 1
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          await page.waitForTimeout(2500);
          const d = cloud.saves[KIT + '/midnight-milk-run'].state.data;
          assert.equal(d.slots[0], null, JSON.stringify(d));
          assert.equal(d.slots[1].night, 1, JSON.stringify(d));
          await context.close();
        },
        // A slot already saved in 8 other browsers can still be erased in a new one.
        'a slot saved in many browsers can still be erased in a new one': async ({ browser, url, signedIn }) => {
          const many = {}; for (let n = 1; n <= 8; n++) many['b' + n] = n;
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [8], v: [many], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.click('#card [data-act="erase"][data-slot="0"]');
          await page.click('#card [data-act="erase-yes"][data-slot="0"]');
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0], null);
          await context.close();
        },
        // A game saved offline (Night 5) meets an erase that ten other browsers have saved since but that never saw
        // the offline game: the offline game is kept, not lost behind the erase.
        'a game saved offline is not lost to an erase that never saw it': async ({ browser, url }) => {
          const { context, page } = await device(browser, fakeCloud());
          await page.goto(url);
          const kept = await page.evaluate(() => {
            const many = { b1: 50 }; for (let n = 2; n <= 11; n++) many['b' + n] = n * 100;
            const { fixM, joinM } = window.__game;
            const erased = fixM({ slots: [null], t: [1100], v: [many], last: 0 });
            const offline = fixM({ slots: [{ night: 5, score: 800, lives: 3 }], t: [90], v: [{ b1: 50, offline: 90 }], last: 0 });
            return [joinM(erased, offline).slots[0], joinM(offline, erased).slots[0]];
          });
          assert.equal(kept[0] && kept[0].night, 5);
          assert.equal(kept[1] && kept[1].night, 5);
          await context.close();
        },
        // Both devices' clocks are behind, so both stamp slot 1 with the same time: the iPad's Night 5 still
        // replaces the Night 3 started here (back to the slots), and is what stays online.
        'a game played further elsewhere wins even with the same time': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [100], v: [{ ipad: 100 }], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          await page.evaluate(() => { Date.now = () => 50; });
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 9, state: { savedAt: 101, data: { slots: [g(5, 800)], t: [101], v: [{ ipad: 100, ipad2: 101 }], last: 0 } } };
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForEvent('load', { timeout: 20000 });
          await shows(page, ['Night 5 · 800 pts']);
          await page.waitForTimeout(3000);
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0].score, 800);
          await context.close();
        },
        // Three copies of slot 1: an old Night 5, the game-over restart that came from it (Night 1), and a Night 3
        // played at the same time elsewhere. Whatever order they meet in, the restart beats the old Night 5, and
        // Night 3 (played at once with the restart and further) is shown.
        'three copies of a slot end the same whatever order they meet in': async ({ browser, url }) => {
          const { context, page } = await device(browser, fakeCloud());
          await page.goto(url);
          const got = await page.evaluate(() => {
            const { fixM, joinM } = window.__game;
            const one = (n, t, v) => fixM({ slots: [{ night: n, score: n * 100, lives: 3 }], t: [t], v: [v], last: 0 });
            const old5 = one(5, 1, { a: 1 }), reset = one(1, 2, { a: 2 }), n3 = one(3, 1, { b: 1 });
            const orders = [[old5, n3, reset], [reset, n3, old5], [n3, old5, reset], [old5, reset, n3], [n3, reset, old5], [reset, old5, n3]];
            const r = orders.map(([x, y, z]) => { const m = joinM(joinM(x, y), z); return m.vs[0].map(k => k.g.night).join(','); });
            // A device that never used the slot: joining its empty slot changes nothing, in any order.
            const empty = fixM(null), nights = (m) => m.vs[0].map(k => k.g && k.g.night).join(',');
            const withEmpty = [joinM(joinM(old5, n3), empty), joinM(empty, joinM(old5, n3)), joinM(joinM(old5, empty), n3), joinM(joinM(empty, n3), old5)].map(nights);
            return [...r, ...withEmpty.map((x) => 'e' + x)];
          });
          assert.deepEqual([...new Set(got)], ['3,1', 'e5,3'], JSON.stringify(got));
          await context.close();
        },
        // Seven browsers each play slot 1 offline; then the six furthest restart after a game over. Whether the
        // seven games meet before or after the restarts, the seventh game (the only one not restarted) is shown.
        'many games played at once end the same whatever order they meet in': async ({ browser, url }) => {
          const { context, page } = await device(browser, fakeCloud());
          await page.goto(url);
          const got = await page.evaluate(() => {
            const { fixM, joinM } = window.__game;
            const one = (n, t, v) => fixM({ slots: [{ night: n, score: n * 100, lives: 3 }], t: [t], v: [v], last: 0 });
            const games = [], resets = [];
            for (let k = 1; k <= 7; k++) games.push(one(k + 1, 1, { ['d' + k]: 1 }));
            for (let k = 2; k <= 7; k++) resets.push(one(1, 2, { ['d' + k]: 2 }));
            const all = (list) => list.reduce((m, x) => joinM(m, x));
            const first = all([all(games), ...resets]), later = all([...resets, ...games]);
            return [first.slots[0].night, later.slots[0].night];
          });
          assert.deepEqual(got, [2, 2]);
          await context.close();
        },
        // This device's clock jumps back after a game is saved here: erasing that slot still sticks.
        'an erase sticks even if the clock went back': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], v: [{ ipad: 5 }], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await shows(page, ['Night 3 · 500 pts']);
          const k = 'family.save.kid:' + KIT + '.midnight-milk-run';
          await page.click('#card .slotbtn[data-slot="0"]');
          await page.waitForTimeout(30);
          await toSlots(page);
          await page.evaluate(() => { const real = Date.now; Date.now = () => real() - 3600000; });
          await page.click('#card [data-act="erase"][data-slot="0"]');
          await page.click('#card [data-act="erase-yes"][data-slot="0"]');
          await page.waitForTimeout(2500);
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/midnight-milk-run'].state.data.slots[0], null);
          await context.close();
        },
        // Pressing 1 or tapping a slot before this kid's slots have loaded does nothing.
        'slots wait for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/midnight-milk-run'] = { revision: 1, state: { savedAt: 1, data: { slots: [g(3, 500)], t: [5], last: 0 } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/midnight-milk-run/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForSelector('#card .slotbtn');
          await page.keyboard.press('1');
          await page.$eval('#card .slotbtn[data-slot="0"]', (b) => b.click());
          assert.equal(await page.evaluate(() => window.__game.mode), 'title');
          letGo();
          await shows(page, ['Night 3 · 500 pts']);
          await context.close();
        },
      },
    };
  })(),
  // Six worlds per kid, joined world by world like Golden Stone.
  'starlight-stables': (() => {
    const horse = (name) => ({ name, coat: 'chestnut', mane: 'natural', face: 'blaze', socks: true, pad: 'blue', wrap: 'none', bow: 'none', food: 75, water: 70, clean: 55, happy: 70, energy: 90 });
    const w = (name, horseName, coins) => ({ rider: { name, skin: 0, hair: 1, style: 'ponytail', shirt: 0, helmet: 1 }, horses: [horse(horseName)], cur: 0, coins, earned: 0, ribbons: 1,
      owned: ['pad:blue', 'wrap:none', 'bow:none'], made: 1, day: 1, tod: 0, at: 'stable', bigBarn: false });
    const names = (page, want) => page.waitForFunction((x) => { const g = document.getElementById('slots');
      return g.style.opacity === '' && document.getElementById('startOv').classList.contains('on') && x.every((n) => g.textContent.includes(n)); }, want, { timeout: 20000 });
    return {
      cloud: { worlds: [w('Kit', 'Star', 12)], t: [5] },
      shows: (page) => names(page, ['Kit', 'Star', '12']),
      // Make a new world in the second slot: Kitty and her horse Comet.
      earn: async (page) => {
        await page.click('#slots .slot:nth-child(2) button');
        await page.fill('#rName', 'Kitty');
        await page.click('#sNext');
        await page.fill('#hName', 'Comet');
        await page.click('#sGo');
      },
      saved: (d) => d.worlds[1] && d.worlds[1].rider.name === 'Kitty' && d.worlds[1].horses[0].name === 'Comet' && d.worlds[0].coins === 12,
      // Meanwhile another device made a world in the third slot.
      conflict: { other: { worlds: [w('Kit', 'Star', 12), null, w('Iggy', 'Blaze', 3)], t: [5, 0, 5] },
        both: (d) => d.worlds[1] && d.worlds[1].rider.name === 'Kitty' && d.worlds[2] && d.worlds[2].rider.name === 'Iggy' && d.worlds[0].coins === 12,
        leave: async (page) => { await page.click('#pauseBtn'); await page.click('#pExit'); },
        shows: (page) => names(page, ['Kitty', 'Iggy']) },
      offline: { here: { worlds: [w('Kit', 'Star', 12), w('Kitty', 'Comet', 0)], t: [5, 5] },
        cloud: { worlds: [w('Kit', 'Star', 12), null, w('Iggy', 'Blaze', 3)], t: [5, 0, 5] },
        both: (d) => d.worlds[1].rider.name === 'Kitty' && d.worlds[2].rider.name === 'Iggy',
        shows: (page) => names(page, ['Kitty', 'Iggy']) },
      legacy: { before: { 'starlight-stables-worlds': JSON.stringify({ worlds: [w('Old', 'Pony', 30)] }) },
        shows: (page) => names(page, ['Old', 'Pony']) },
      extra: {
        // This device still has Kitty's world (unsent); the iPad deleted it later.
        'a world deleted on another device stays deleted': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 2, state: { savedAt: 9, data: { worlds: [w('Kit', 'Star', 12), null], t: [5, 9] } } };
          const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.starlight-stables']: JSON.stringify({ data: { worlds: [w('Kit', 'Star', 12), w('Kitty', 'Comet', 0)], t: [5, 5] }, savedAt: 1, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.starlight-stables')))).dirty, null, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/starlight-stables'].state.data.worlds[1], null);
          assert.ok(!(await page.textContent('#slots')).includes('Kitty'), 'not shown');
          await context.close();
        },
        // Kit's world here was played further on the iPad: this device goes back to the worlds with the iPad's copy,
        // and nothing still running here (like the 6-second autosave) puts the older copy back.
        'the same world played further on another device wins': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/starlight-stables'] = { revision: 9, state: { savedAt: later, data: { worlds: [w('Kit', 'Star', 77)], t: [later] } } };
          await page.evaluate(() => save());  // the next autosave bumps into the newer copy
          await page.waitForEvent('load', { timeout: 30000 });
          await names(page, ['77']);
          await page.waitForTimeout(8000);
          assert.equal(cloud.saves[KIT + '/starlight-stables'].state.data.worlds[0].coins, 77);
          await context.close();
        },
        // Another tab for the same kid made Iggy's world in slot 3: saving here (an older tab) doesn't send it back empty.
        'an older tab never undoes another tab\'s world': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          const other = { worlds: [w('Kit', 'Star', 12), null, w('Iggy', 'Blaze', 3)], t: [5, 0, Date.now()] };
          cloud.saves[KIT + '/starlight-stables'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/starlight-stables'].state.data;
          assert.ok(d.worlds[2] && d.worlds[2].rider.name === 'Iggy', JSON.stringify(d.worlds.map(Boolean)));
          await context.close();
        },
        // Another tab played Kit's world further while this tab is still in its older copy: the next save here goes
        // back to the worlds instead of putting the older copy back.
        'an older tab never saves over a world another tab played further': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          const other = { worlds: [w('Kit', 'Star', 77)], t: [Date.now() + 1000] };
          cloud.saves[KIT + '/starlight-stables'] = { revision: 3, state: { savedAt: 3, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 3; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          const reloaded = page.waitForEvent('load', { timeout: 20000 });
          await page.evaluate(() => save());
          await reloaded;
          await names(page, ['77']);
          await page.waitForTimeout(3000);
          assert.equal(cloud.saves[KIT + '/starlight-stables'].state.data.worlds[0].coins, 77);
          await context.close();
        },
        // Another tab played Kit's world further while this tab sat on the worlds: opening it here opens that copy.
        'opening a world uses the newest copy from another tab': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          const other = { worlds: [w('Kit', 'Star', 77)], t: [Date.now()] };
          cloud.saves[KIT + '/starlight-stables'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          assert.equal(await page.evaluate(() => W.coins), 77);
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/starlight-stables'].state.data.worlds[0].coins, 77);
          await context.close();
        },
        // Kit's world was played here (saved a few times), then deleted here: the delete sticks.
        // "Sure?" shown here, then another tab on this device replaces that world with a new one before the second
        // tap: the new world is kept.
        'a delete never removes a world made after it was asked': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5], v: [{ ipad: 5 }] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          await page.$eval('#slots .slot:nth-child(1) .del', (b) => b.click());
          await page.evaluate(([k, g]) => {
            const r = JSON.parse(localStorage.getItem(k)), at = Date.now() - 1000;
            r.data = { worlds: [g], t: [at], v: [{ ipad: 5, [DEV]: at }] }; r.dirty = false; localStorage.setItem(k, JSON.stringify(r));
          }, [k, w('Iggy', 'Blaze', 3)]);
          await page.$eval('#slots .slot:nth-child(1) .del', (b) => b.click());
          await names(page, ['Iggy']);
          await page.evaluate(() => persist());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k, { timeout: 15000 });
          const dd = cloud.saves[KIT + '/starlight-stables'].state.data;
          assert.ok(dd.worlds[0] && dd.worlds[0].rider.name === 'Iggy', JSON.stringify(dd.worlds.map((x) => x && x.rider.name)));
          await context.close();
        },
        // Markup hidden deep inside a saved name is dropped too.
        'a name hidden deep in a save is cleaned': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          let n = '<img src=x onerror=window.__hit=1>'; for (let i = 0; i < 14; i++) n = [n];
          const bad = w('Kit', 'Star', 12); bad.horses[0].name = n;
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [bad], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          assert.ok(!(await page.evaluate(() => JSON.stringify(store.worlds[0]))).includes('<'));
          await context.close();
        },
        'deleting a world played here sticks': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5], v: [{ ipad: 5 }] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          await page.evaluate(() => { save(); save(); });
          await page.click('#pauseBtn'); await page.click('#pExit');
          await page.waitForFunction(() => document.getElementById('startOv').classList.contains('on'));
          // (Clicked in the page: the button changes size as it turns into "Sure?".)
          await page.$eval('#slots .slot:nth-child(1) .del', (b) => b.click());
          await page.$eval('#slots .slot:nth-child(1) .del', (b) => b.click());
          await page.waitForFunction(() => !document.querySelector('#slots .slot:nth-child(1) .del'), null, { timeout: 5000 });
          await page.waitForTimeout(2500);
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k, { timeout: 15000 });
          const dd = cloud.saves[KIT + '/starlight-stables'].state.data;
          assert.equal(dd.worlds[0], null, JSON.stringify({ t: dd.t, v: dd.v, vs: dd.vs && dd.vs[0].map((x) => [!!x.g, x.t, x.v]) }));
          await context.close();
        },
        // Joining copies: any order ends the same, and a world never seen by a delete is kept.
        'worlds join the same whatever order, and a delete never hides a world it did not see': async ({ browser, url }) => {
          const { context, page } = await device(browser, fakeCloud());
          await page.goto(url);
          const got = await page.evaluate((ws) => {
            const one = (x, t, v) => fixStore({ worlds: [x], t: [t], v: [v] });
            const old = one(ws[0], 1, { a: 1 }), after = one(ws[1], 2, { a: 2 }), other = one(ws[2], 1, { b: 1 });
            const orders = [[old, other, after], [after, other, old], [other, old, after], [old, after, other], [other, after, old], [after, old, other]];
            const r = orders.map(([x, y, z]) => joinStores(joinStores(x, y), z).vs[0].map((k) => k.g.coins).join(','));
            const many = { b1: 50 }; for (let n = 2; n <= 11; n++) many['b' + n] = n * 100;
            const gone = fixStore({ worlds: [null], t: [1100], v: [many] }), offline = one(ws[2], 90, { b1: 50, off: 90 });
            // A device that never used the slot: joining its empty slot changes nothing, in any order.
            const empty = fixStore(null), both = (d) => d.vs[0].map((k) => k.g && k.g.coins).join(',');
            const withEmpty = [joinStores(joinStores(old, other), empty), joinStores(empty, joinStores(old, other)), joinStores(joinStores(old, empty), other), joinStores(joinStores(empty, other), old)].map(both);
            return { r, withEmpty, kept: [joinStores(gone, offline).worlds[0], joinStores(offline, gone).worlds[0]].map((x) => x && x.coins) };
          }, [w('Kit', 'Star', 50), Object.assign(w('Kit', 'Star', 5), { ribbons: 0 }), w('Kit', 'Star', 30)]);
          assert.deepEqual([...new Set(got.r)], ['30,5'], JSON.stringify(got.r));
          assert.deepEqual(got.kept, [30, 30]);
          assert.equal(new Set(got.withEmpty).size, 1, JSON.stringify(got.withEmpty));
          assert.equal(got.withEmpty[0].split(',').length, 2, JSON.stringify(got.withEmpty));
          await context.close();
        },
        // A save written by hand with markup in it (or broken entries) shows as plain text and never runs.
        'a crafted save never runs as script': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          const bad = Object.assign(w('Kit', 'Star', 1), { coins: '<img src=x onerror="window.__hit=1">', ribbons: '<img src=x onerror=window.__hit=2>' }); bad.horses[0].name = '<img src=x onerror=window.__hit=3>';
          const broken = Object.assign(w('Bo', 'Nil', 1), { horses: [null] });
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [bad, broken], t: [5, 5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.waitForTimeout(500);
          assert.equal(await page.evaluate(() => window.__hit), undefined);
          assert.equal(await page.$('#slots img'), null);
          await context.close();
        },
        // Kit switches to Addie in the middle of a game: the save made on the way out is Kit's, not Addie's.
        'switching kids never puts one kid\'s worlds in the other\'s save': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: Object.assign(signedIn(), { 'family.kids': JSON.stringify([{ key: 'kid:' + KIT, id: KIT, name: 'Kit' }, { key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }]) }) });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          const reloaded = page.waitForEvent('load', { timeout: 20000 });
          await page.evaluate((a) => Family.choose('kid:' + a), ADDIE);
          await reloaded;
          await page.waitForTimeout(3000);
          const rec = await page.evaluate((a) => localStorage.getItem('family.save.kid:' + a + '.starlight-stables'), ADDIE);
          const mine = rec ? JSON.parse(rec).data : null;
          assert.ok(!(mine && mine.worlds && mine.worlds.some(Boolean)), 'Addie got: ' + rec);
          assert.ok(!(cloud.saves[ADDIE + '/starlight-stables'] && cloud.saves[ADDIE + '/starlight-stables'].state.data.worlds.some(Boolean)), 'online');
          await context.close();
        },
        // Closing the page while a new world is still being made doesn't save it half made.
        'a half-made world is not saved when the page closes': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          await page.click('#slots .slot:nth-child(2) button');
          await page.fill('#rName', 'Kitty');
          await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
          assert.equal(await page.evaluate(() => store.worlds[1]), null);
          await context.close();
        },
        // While a new world is being made in slot 2, another tab makes a world there first. Saves made here while the
        // new world is half-made pick that world up, but finishing the new world here still goes back to the worlds
        // instead of putting this one over it.
        'a world made in the same slot by another tab is never saved over': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          await page.click('#slots .slot:nth-child(2) button');
          await page.fill('#rName', 'Kitty');
          const other = { worlds: [w('Kit', 'Star', 12), w('Iggy', 'Blaze', 3)], t: [5, Date.now()] };
          cloud.saves[KIT + '/starlight-stables'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
          assert.equal(await page.evaluate(() => store.worlds[1] && store.worlds[1].rider.name), 'Iggy', 'picked up');
          await page.$eval('#sNext', (b) => b.click());
          await page.fill('#hName', 'Comet');
          const reload = page.waitForEvent('load', { timeout: 15000 });
          await page.$eval('#sGo', (b) => b.click());
          await reload;
          await names(page, ['Kit', 'Iggy']);
          const d = cloud.saves[KIT + '/starlight-stables'].state.data;
          assert.ok(d.worlds[1] && d.worlds[1].rider.name === 'Iggy', JSON.stringify(d.worlds.map((x) => x && x.rider.name)));
          await context.close();
        },
        // While the world open here is being played, another device adds a world in another slot: the game here
        // carries on (no reload), keeping what changed here since its last save.
        'a change in another slot never interrupts the world being played': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [w('Kit', 'Star', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit']);
          const k = 'family.save.kid:' + KIT + '.starlight-stables';
          await page.click('#slots .slot:nth-child(1) button.green');
          await page.waitForFunction(() => !document.getElementById('startOv').classList.contains('on'));
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/starlight-stables/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.evaluate(() => save());
          const mine = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data, k);
          const other = JSON.parse(JSON.stringify(mine));
          other.vs[2] = [{ g: w('Iggy', 'Blaze', 3), t: 50, v: { ipad: 50 } }];
          cloud.saves[KIT + '/starlight-stables'] = { revision: 9, state: { savedAt: 9, data: other } };
          await page.evaluate(() => { W.coins = 1; });   // spent here since the last save
          let reloads = 0; page.on('load', () => reloads++);
          letGo();
          await page.waitForFunction(() => store.worlds[2], null, { timeout: 15000 });
          await page.waitForTimeout(2000);
          assert.equal(reloads, 0, 'reloaded');
          assert.equal(await page.evaluate(() => W.coins), 1);
          await context.close();
        },
        // Tapping a world before this kid's worlds have loaded does nothing.
        'worlds wait for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/starlight-stables'] = { revision: 1, state: { savedAt: 1, data: { worlds: [null, w('Kit', 'Star', 12)], t: [0, 5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/starlight-stables/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForSelector('#slots .slot button');
          await page.$eval('#slots .slot:nth-child(2) button', (b) => b.click());
          assert.equal(await page.evaluate(() => document.getElementById('setup').classList.contains('on')), false, 'no world maker');
          letGo();
          await names(page, ['Kit']);
          await context.close();
        },
      },
    };
  })(),
  // Four farms per kid, joined farm by farm like Golden Stone's worlds.
  'sunny-acres': (() => {
    const farm = (name, coins) => ({ farm: name, f: { name: 'Kit', skin: '#f2c9a0', hair: '#6b3b1f', style: 'ponytail', hat: 'straw', outfit: '#3b6fd1', shirt: '#e0453a' },
      coins, earned: 0, lvl: 1, animals: [], plots: 4, P: Array.from({ length: 12 }, () => ({ c: null, g: 0, w: false, r: false })), seeds: { carrot: 4 }, basket: {},
      treats: 0, barn: 0, trough: false, sprinkler: false, tractor: false, onTractor: false, gbrush: false, decor: [], day: 1, tod: 0, px: 760, py: 560, nid: 1 });
    const names = (page, want) => page.waitForFunction((x) => { const g = document.getElementById('startIn');
      return document.getElementById('start').classList.contains('on') && g.querySelector('.slot') && g.querySelector('.slot').style.opacity === ''
        && x.every((n) => g.textContent.includes(n)); }, want, { timeout: 20000 });
    return {
      cloud: { worlds: [farm('Kit Farm', 12)], t: [5] },
      shows: (page) => names(page, ['Kit Farm', '🪙 12']),
      // Make a new farm in the second slot.
      earn: async (page) => {
        await page.click('#startIn .slot >> nth=1 >> button');
        await page.fill('#farmIn', 'Moon Farm');
        await page.fill('#meIn', 'Kitty');
        await page.click('#setupIn button.green');
      },
      saved: (d) => d.worlds[1] && d.worlds[1].farm === 'Moon Farm' && d.worlds[0].coins === 12,
      // Meanwhile another device made a farm in the third slot.
      conflict: { other: { worlds: [farm('Kit Farm', 12), null, farm('Iggy Farm', 3)], t: [5, 0, 5] },
        both: (d) => d.worlds[1] && d.worlds[1].farm === 'Moon Farm' && d.worlds[2] && d.worlds[2].farm === 'Iggy Farm' && d.worlds[0].coins === 12,
        leave: (page) => page.evaluate(() => { closePop(); exitWorld(); }),
        shows: (page) => names(page, ['Moon Farm', 'Iggy Farm']) },
      offline: { here: { worlds: [farm('Kit Farm', 12), farm('Moon Farm', 0)], t: [5, 5] },
        cloud: { worlds: [farm('Kit Farm', 12), null, farm('Iggy Farm', 3)], t: [5, 0, 5] },
        both: (d) => d.worlds[1].farm === 'Moon Farm' && d.worlds[2].farm === 'Iggy Farm',
        shows: (page) => names(page, ['Moon Farm', 'Iggy Farm']) },
      legacy: { before: { 'sunny-acres-worlds': JSON.stringify([farm('Old Farm', 30)]) },
        shows: (page) => names(page, ['Old Farm', '🪙 30']) },
      extra: {
        // This device still has Moon Farm (unsent); the iPad deleted it later.
        'a farm deleted on another device stays deleted': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 2, state: { savedAt: 9, data: { worlds: [farm('Kit Farm', 12), null], t: [5, 9] } } };
          const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.sunny-acres']: JSON.stringify({ data: { worlds: [farm('Kit Farm', 12), farm('Moon Farm', 0)], t: [5, 5] }, savedAt: 1, rev: 1, dirty: true }) });
          const { context, page } = await device(browser, cloud, { before });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          await page.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('.sunny-acres')))).dirty, null, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/sunny-acres'].state.data.worlds[1], null);
          assert.ok(!(await page.textContent('#startIn')).includes('Moon Farm'), 'not shown');
          await context.close();
        },
        // Kit's farm here was played further on the iPad: this device goes back to the farms with the iPad's copy,
        // and nothing still running here puts the older copy back.
        'the same farm played further on another device wins': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          const later = Date.now() + 60000;
          cloud.saves[KIT + '/sunny-acres'] = { revision: 9, state: { savedAt: later, data: { worlds: [farm('Kit Farm', 77)], t: [later] } } };
          await page.evaluate(() => save());  // the next autosave bumps into the newer copy
          await page.waitForEvent('load', { timeout: 30000 });
          await names(page, ['🪙 77']);
          await page.waitForTimeout(6000);
          assert.equal(cloud.saves[KIT + '/sunny-acres'].state.data.worlds[0].coins, 77);
          await context.close();
        },
        // Another tab for the same kid made Iggy Farm in slot 3: saving here (an older tab) doesn't send it back empty.
        'an older tab never undoes another tab\'s farm': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          const other = { worlds: [farm('Kit Farm', 12), null, farm('Iggy Farm', 3)], t: [5, 0, Date.now()] };
          cloud.saves[KIT + '/sunny-acres'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          const d = cloud.saves[KIT + '/sunny-acres'].state.data;
          assert.ok(d.worlds[2] && d.worlds[2].farm === 'Iggy Farm', JSON.stringify(d.worlds.map(Boolean)));
          await context.close();
        },
        // Another tab played Kit's farm further while this tab is still in its older copy: the next save here goes
        // back to the farms instead of putting the older copy back.
        'an older tab never saves over a farm another tab played further': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          const other = { worlds: [farm('Kit Farm', 77)], t: [Date.now() + 1000] };
          cloud.saves[KIT + '/sunny-acres'] = { revision: 3, state: { savedAt: 3, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 3; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          const reloaded = page.waitForEvent('load', { timeout: 20000 });
          await page.evaluate(() => save());
          await reloaded;
          await names(page, ['🪙 77']);
          await page.waitForTimeout(3000);
          assert.equal(cloud.saves[KIT + '/sunny-acres'].state.data.worlds[0].coins, 77);
          await context.close();
        },
        // Another tab played Kit's farm further while this tab sat on the worlds: opening it here opens that copy.
        'opening a farm uses the newest copy from another tab': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          const other = { worlds: [farm('Kit Farm', 77)], t: [Date.now()] };
          cloud.saves[KIT + '/sunny-acres'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          assert.equal(await page.evaluate(() => W.coins), 77);
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; }, k, { timeout: 15000 });
          assert.equal(cloud.saves[KIT + '/sunny-acres'].state.data.worlds[0].coins, 77);
          await context.close();
        },
        // Kit's farm was played here (saved a few times), then deleted here: the delete sticks.
        // A delete asked here, then another tab on this device replaces that farm with a new one before "Yes": the new
        // farm is kept.
        'a delete never removes a farm made after it was asked': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5], v: [{ ipad: 5 }] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          await page.click('#startIn .slot >> nth=0 >> .del');
          await page.evaluate(([k, g]) => {
            const r = JSON.parse(localStorage.getItem(k)), at = Date.now() - 1000;
            r.data = { worlds: [g], t: [at], v: [{ ipad: 5, [DEV]: at }] }; r.dirty = false; localStorage.setItem(k, JSON.stringify(r));
          }, [k, farm('Other Farm', 12)]);
          await page.click('#popIn >> text=Yes, delete');
          await names(page, ['Other Farm']);
          await page.evaluate(() => persist());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k, { timeout: 15000 });
          const dd = cloud.saves[KIT + '/sunny-acres'].state.data;
          assert.ok(dd.worlds[0] && dd.worlds[0].farm === 'Other Farm', JSON.stringify(dd.worlds.map((x) => x && x.farm)));
          await context.close();
        },
        'deleting a farm played here sticks': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5], v: [{ ipad: 5 }] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          await page.evaluate(() => { save(); save(); });
          await page.evaluate(() => { closePop(); exitWorld(); });
          await names(page, ['Kit Farm']);
          await page.click('#startIn .slot >> nth=0 >> .del');
          await page.click('#popIn >> text=Yes, delete');
          await page.waitForFunction(() => !document.querySelector('#startIn .del'), null, { timeout: 5000 });
          await page.waitForTimeout(2500);
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k, { timeout: 15000 });
          const dd = cloud.saves[KIT + '/sunny-acres'].state.data;
          assert.equal(dd.worlds[0], null, JSON.stringify({ t: dd.t, v: dd.v, vs: dd.vs && dd.vs[0].map((x) => [!!x.g, x.t, x.v]) }));
          await context.close();
        },
        // Joining copies: any order ends the same, and a world never seen by a delete is kept.
        'farms join the same whatever order, and a delete never hides a farm it did not see': async ({ browser, url }) => {
          const { context, page } = await device(browser, fakeCloud());
          await page.goto(url);
          const got = await page.evaluate((ws) => {
            const one = (x, t, v) => fixFarms({ worlds: [x], t: [t], v: [v] });
            const old = one(ws[0], 1, { a: 1 }), after = one(ws[1], 2, { a: 2 }), other = one(ws[2], 1, { b: 1 });
            const orders = [[old, other, after], [after, other, old], [other, old, after], [old, after, other], [other, after, old], [after, old, other]];
            const r = orders.map(([x, y, z]) => joinFarms(joinFarms(x, y), z).vs[0].map((k) => k.g.coins).join(','));
            const many = { b1: 50 }; for (let n = 2; n <= 11; n++) many['b' + n] = n * 100;
            const gone = fixFarms({ worlds: [null], t: [1100], v: [many] }), offline = one(ws[2], 90, { b1: 50, off: 90 });
            // A device that never used the slot: joining its empty slot changes nothing, in any order.
            const empty = fixFarms(null), both = (d) => d.vs[0].map((k) => k.g && k.g.coins).join(',');
            const withEmpty = [joinFarms(joinFarms(old, other), empty), joinFarms(empty, joinFarms(old, other)), joinFarms(joinFarms(old, empty), other), joinFarms(joinFarms(empty, other), old)].map(both);
            return { r, withEmpty, kept: [joinFarms(gone, offline).worlds[0], joinFarms(offline, gone).worlds[0]].map((x) => x && x.coins) };
          }, [farm('Kit Farm', 50), Object.assign(farm('Kit Farm', 5), { ribbons: 0 }), farm('Kit Farm', 30)]);
          assert.deepEqual([...new Set(got.r)], ['30,5'], JSON.stringify(got.r));
          assert.deepEqual(got.kept, [30, 30]);
          assert.equal(new Set(got.withEmpty).size, 1, JSON.stringify(got.withEmpty));
          assert.equal(got.withEmpty[0].split(',').length, 2, JSON.stringify(got.withEmpty));
          await context.close();
        },
        // A save written by hand with markup in it (or broken entries) shows as plain text and never runs.
        'a crafted save never runs as script': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          const bad = Object.assign(farm('Kit Farm', 1), { coins: '<img src=x onerror="window.__hit=1">', lvl: '<img src=x onerror=window.__hit=2>' });
          const broken = Object.assign(farm('Bo Farm', 1), { animals: [null] });
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [bad, broken], t: [5, 5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          await page.waitForTimeout(500);
          assert.equal(await page.evaluate(() => window.__hit), undefined);
          assert.equal(await page.$('#startIn img'), null);
          await context.close();
        },
        // Markup hidden deep inside a saved animal's name never runs, even when the animal is tapped.
        'a name hidden deep in a save never runs as script': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          let n = '<img src=x onerror=window.__hit=1>'; for (let i = 0; i < 14; i++) n = [n];
          const bad = Object.assign(farm('Kit Farm', 1), { animals: [{ id: 1, t: 'chicken', n, x: 520, y: 760, food: 90, water: 90, love: 80, clean: 90, prod: 0, ready: false }] });
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [bad], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          await page.evaluate(() => selectAnimal(W.animals[0]));
          await page.waitForTimeout(500);
          assert.equal(await page.evaluate(() => window.__hit), undefined);
          assert.equal(await page.evaluate(() => typeof W.animals[0].n), 'string');
          await context.close();
        },
        // A damaged farm (no decorations list, too few plots, an animal the game doesn't know, words for numbers)
        // still opens and plays.
        'a damaged farm still opens and plays': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          const bad = Object.assign(farm('Kit Farm', 12), { decor: null, P: [{ c: 'nope', g: 'x' }], seeds: { carrot: 'lots', zz: 3 }, basket: 7, day: 'today', tod: null,
            animals: [{ id: 1, t: 'dragon', n: 'Smoky' }, { id: 2, t: 'chicken', n: 'Clucky', x: 'here' }] });
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [bad], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
          await page.goto(url);
          await names(page, ['Kit Farm']);
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          const t0 = await page.evaluate(() => W.tod);
          await page.waitForTimeout(1500);
          assert.ok(await page.evaluate((t0) => W.tod > t0, t0), 'the day goes on');
          assert.deepEqual(errors, []);
          assert.equal(await page.evaluate(() => W.animals.length), 1);
          assert.equal(await page.evaluate(() => W.P.length), 12);
          await context.close();
        },
        // Kit switches to Addie in the middle of a game: the save made on the way out is Kit's, not Addie's.
        'switching kids never puts one kid\'s worlds in the other\'s save': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: Object.assign(signedIn(), { 'family.kids': JSON.stringify([{ key: 'kid:' + KIT, id: KIT, name: 'Kit' }, { key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }]) }) });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          const reloaded = page.waitForEvent('load', { timeout: 20000 });
          await page.evaluate((a) => Family.choose('kid:' + a), ADDIE);
          await reloaded;
          await page.waitForTimeout(3000);
          const rec = await page.evaluate((a) => localStorage.getItem('family.save.kid:' + a + '.sunny-acres'), ADDIE);
          const mine = rec ? JSON.parse(rec).data : null;
          assert.ok(!(mine && mine.worlds && mine.worlds.some(Boolean)), 'Addie got: ' + rec);
          assert.ok(!(cloud.saves[ADDIE + '/sunny-acres'] && cloud.saves[ADDIE + '/sunny-acres'].state.data.worlds.some(Boolean)), 'online');
          await context.close();
        },
        // While a new farm is being made in slot 2, another tab makes a farm there first and this page picks it up.
        // Finishing the new farm here goes back to the farms instead of putting this one over it.
        'a farm made in the same slot by another tab is never saved over': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, k);
          await page.click('#startIn .slot >> nth=1 >> button');
          await page.fill('#farmIn', 'New Farm');
          const other = { worlds: [farm('Kit Farm', 12), farm('Iggy Farm', 3)], t: [5, Date.now()] };
          cloud.saves[KIT + '/sunny-acres'] = { revision: 2, state: { savedAt: 2, data: other } };
          await page.evaluate(([k, d]) => { const r = JSON.parse(localStorage.getItem(k)); r.data = d; r.rev = 2; r.dirty = false; localStorage.setItem(k, JSON.stringify(r)); }, [k, other]);
          await page.evaluate(() => persist());
          assert.equal(await page.evaluate(() => worlds[1] && worlds[1].farm), 'Iggy Farm', 'picked up');
          const reload = page.waitForEvent('load', { timeout: 15000 });
          await page.evaluate(() => doneSetup());
          await reload;
          await names(page, ['Kit Farm', 'Iggy Farm']);
          const d = cloud.saves[KIT + '/sunny-acres'].state.data;
          assert.ok(d.worlds[1] && d.worlds[1].farm === 'Iggy Farm', JSON.stringify(d.worlds.map((x) => x && x.farm)));
          await context.close();
        },
        // While the world open here is being played, another device adds a world in another slot: the game here
        // carries on (no reload), keeping what changed here since its last save.
        'a change in another slot never interrupts the world being played': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [farm('Kit Farm', 12)], t: [5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.goto(url);
          await names(page, ['Kit Farm']);
          const k = 'family.save.kid:' + KIT + '.sunny-acres';
          await page.click('#startIn .slot >> nth=0 >> button.green');
          await page.waitForFunction(() => running);
          await page.evaluate(() => save());
          await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; }, k, { timeout: 15000 });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/sunny-acres/state', async (r) => { if (r.request().method() === 'PUT') await held; r.fallback(); });
          await page.evaluate(() => save());
          const mine = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data, k);
          const other = JSON.parse(JSON.stringify(mine));
          other.vs[2] = [{ g: farm('Iggy Farm', 3), t: 50, v: { ipad: 50 } }];
          cloud.saves[KIT + '/sunny-acres'] = { revision: 9, state: { savedAt: 9, data: other } };
          await page.evaluate(() => { W.coins = 1; });   // spent here since the last save
          let reloads = 0; page.on('load', () => reloads++);
          letGo();
          await page.waitForFunction(() => worlds[2], null, { timeout: 15000 });
          await page.waitForTimeout(2000);
          assert.equal(reloads, 0, 'reloaded');
          assert.equal(await page.evaluate(() => W.coins), 1);
          await context.close();
        },
        // Tapping a farm before this kid's farms have loaded does nothing.
        'farms wait for the save to load': async ({ browser, url, signedIn }) => {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/sunny-acres'] = { revision: 1, state: { savedAt: 1, data: { worlds: [null, farm('Kit Farm', 12)], t: [0, 5] } } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          let letGo; const held = new Promise((ok) => { letGo = ok; });
          await context.route('**/games/sunny-acres/state', async (r) => { await held; r.fallback(); });
          await context.addInitScript(() => { window.FAMILY_CONFIG = Object.assign(window.FAMILY_CONFIG || {}, { loadTimeoutMs: 120000 }); });
          await page.goto(url);
          await page.waitForSelector('#startIn .slot button');
          await page.$eval('#startIn .slot button', (b) => b.click());
          assert.equal(await page.evaluate(() => document.getElementById('setup').classList.contains('on')), false, 'no farm maker');
          letGo();
          await names(page, ['Kit Farm']);
          await context.close();
        },
      },
    };
  })(),
};

(async () => {
  const only = process.argv.slice(2);
  const server = await serve();
  const browser = await chromium.launch();
  let passed = 0;
  const test = async (name, fn) => {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) return;   // ONLY=part of a test name runs just those
    try {
      await fn();
      passed++;
      console.log('ok - ' + name);
    } catch (e) {
      console.log('FAIL - ' + name + '\n', e);
      process.exitCode = 1;
    }
  };
  for (const [id, g] of Object.entries(GAMES)) {
    if (only.length && !only.includes(id)) continue;
    const url = `http://127.0.0.1:${server.address().port}/${id}/`;

    await test(id + ': a kid\'s online save loads, and new progress goes back online', async () => {
      const cloud = fakeCloud();
      cloud.saves[KIT + '/' + id] = { revision: 1, state: { savedAt: 1, data: g.cloud } };
      const { context, page } = await device(browser, cloud, { before: signedIn() });
      await page.goto(url);
      await g.shows(page);
      assert.equal(await page.evaluate(() => Family.player().name), 'Kit');
      await g.earn(page);
      await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; },
        'family.save.kid:' + KIT + '.' + id, { timeout: 5000 });
      const up = cloud.saves[KIT + '/' + id];
      assert.ok(up.revision >= 2, 'uploaded');
      assert.ok(g.saved(up.state.data), 'uploaded: ' + JSON.stringify(up.state.data));
      await context.close();
    });

    if (g.conflict) await test(id + ': played on two devices at once: nothing earned on either is lost', async () => {
      const cloud = fakeCloud();
      cloud.saves[KIT + '/' + id] = { revision: 1, state: { savedAt: 1, data: g.cloud } };
      const { context, page } = await device(browser, cloud, { before: signedIn() });
      await page.goto(url);
      await g.shows(page);
      // Meanwhile another device moves the online save on.
      cloud.saves[KIT + '/' + id] = { revision: 2, state: { savedAt: Date.now() + 60000, data: g.conflict.other } };
      await g.earn(page);
      if (g.conflict.leave) await g.conflict.leave(page);  // back on the menu before the upload sorts itself out
      // The first upload bumps into the newer save; the game keeps the best of both and uploads again.
      await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 2 && !r.dirty; },
        'family.save.kid:' + KIT + '.' + id, { timeout: 15000 });
      const up = cloud.saves[KIT + '/' + id];
      assert.ok(g.conflict.both(up.state.data), 'online now: ' + JSON.stringify(up.state.data));
      await g.conflict.shows(page);
      await context.close();
    });

    if (g.conflict) await test(id + ': another device saves first, then this one earns more: both are kept', async () => {
      const cloud = fakeCloud();
      cloud.saves[KIT + '/' + id] = { revision: 1, state: { savedAt: 1, data: g.cloud } };
      const { context, page } = await device(browser, cloud, { before: signedIn() });
      await page.goto(url);
      await g.shows(page);
      // The other device saves now, so this device's next save is the newer one.
      cloud.saves[KIT + '/' + id] = { revision: 2, state: { savedAt: Date.now() - 1000, data: g.conflict.other } };
      await g.earn(page);
      if (g.conflict.leave) await g.conflict.leave(page);
      await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; },
        'family.save.kid:' + KIT + '.' + id, { timeout: 15000 });
      assert.ok(g.conflict.both(cloud.saves[KIT + '/' + id].state.data), 'online now: ' + JSON.stringify(cloud.saves[KIT + '/' + id].state.data));
      await g.conflict.shows(page);
      await context.close();
    });

    if (g.offline) await test(id + ': stars earned offline here and others online elsewhere are joined when the game opens', async () => {
      const cloud = fakeCloud();
      cloud.saves[KIT + '/' + id] = { revision: 2, state: { savedAt: Date.now() + 60000, data: g.offline.cloud } };
      const before = Object.assign(signedIn(), { ['family.save.kid:' + KIT + '.' + id]: JSON.stringify({ data: g.offline.here, savedAt: Date.now() - 60000, rev: 1, dirty: true }) });
      const { context, page } = await device(browser, cloud, { before });
      await page.goto(url);
      await g.offline.shows(page);
      await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && r.rev >= 3 && !r.dirty; },
        'family.save.kid:' + KIT + '.' + id, { timeout: 15000 });
      assert.ok(g.offline.both(cloud.saves[KIT + '/' + id].state.data), 'online now: ' + JSON.stringify(cloud.saves[KIT + '/' + id].state.data));
      await context.close();
    });

    if (g.conflict) await test(id + ': another game page leaves an unsent ' + id + ' save for ' + id + ' to join', async () => {
      const cloud = fakeCloud();
      cloud.saves[KIT + '/' + id] = { revision: 2, state: { savedAt: Date.now() + 60000, data: g.offline.cloud } };
      const k = 'family.save.kid:' + KIT + '.' + id;
      const before = Object.assign(signedIn(), { [k]: JSON.stringify({ data: g.offline.here, savedAt: Date.now() - 60000, rev: 1, dirty: true, joinable: true }) });
      const { context, page } = await device(browser, cloud, { before });
      await page.goto(url.replace('/' + id + '/', '/go-bananas/'));
      await page.waitForTimeout(3500);
      assert.equal(cloud.puts.filter((p) => p.k === KIT + '/' + id).length, 0, 'not sent from another page');
      assert.ok((await ls(page, k)).dirty, 'still waiting on this device');
      // Opening the game itself joins and sends it.
      await page.goto(url);
      await g.offline.shows(page);
      await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, k, { timeout: 15000 });
      assert.ok(g.offline.both(cloud.saves[KIT + '/' + id].state.data));
      await context.close();
    });

    await test(id + ': an old save on this device goes to the first player (Just play, no sign-in)', async () => {
      const { context, page } = await device(browser, null, { key: '', before: g.legacy.before });
      await page.goto(url);
      await page.click('.fam-kid >> text=Just play');
      await g.legacy.shows(page);
      const rec = await ls(page, 'family.save.guest.' + id);
      assert.ok(rec, 'kept under Just play');
      await context.close();
    });

    for (const [name, fn] of Object.entries(g.extra || {})) await test(id + ': ' + name, () => fn({ browser, url, signedIn }));

    if (process.env.SHOTS) {
      await test(id + ': pictures', async () => {
        for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 800 }]]) {
          const cloud = fakeCloud();
          cloud.saves[KIT + '/' + id] = { revision: 1, state: { savedAt: 1, data: g.cloud } };
          const { context, page } = await device(browser, cloud, { before: signedIn() });
          await page.setViewportSize(vp);
          await page.goto(url);
          await g.shows(page);
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(process.env.SHOTS, id + '-' + name + '.png') });
          await context.close();
        }
      });
    }
  }
  console.log('\n' + passed + ' passed');
  await browser.close();
  server.close();
})();
