// Checks that each game saves through family.js: a kid's save comes down from
// the (pretend) cloud, new progress goes back up, and an old save made on this
// device before family.js is handed to the first player.
// Run from the repo root:  node family/test/games.test.js [game ...]
// SHOTS=<folder> also saves a phone and a desktop picture of each game's menu.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const { KIT, serve, fakeCloud, device, ls } = require('./helpers');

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
  },
};

(async () => {
  const only = process.argv.slice(2);
  const server = await serve();
  const browser = await chromium.launch();
  let passed = 0;
  const test = async (name, fn) => {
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
      assert.equal(up.revision, 2);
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
