// Candy Cast: the fishing itself. This file joins everything up:
//   world3d.js makes the place, angler3d.js the angler, fish3d.js the fish, fight.js decides what a fish does,
//   state.js keeps your save, panels.js the menus, hud.js the things on top of the picture, sound.js the noises.
//
// What happens: ready -> charge (hold) -> cast (let go) -> wait (a fish comes, looks, bites) -> fight -> land -> hero (you hold it up) -> card
import * as THREE from '../lib/three.module.min.js';
import { createWorld } from './world3d.js';
import { createAngler, createLine, createBait } from './angler3d.js';
import { createFishFactory } from './fish3d.js';
import { createEncounter, createAmbient } from './fight.js';
import { SPECIES_BY_ID } from './species.js';
import { tackleStats, HOOK_BY_ID } from './tackle.js';
import * as State from './state.js';
import * as panels from './panels.js';
import { createHud } from './hud.js';
import { sound } from './sound.js';
import { createLanding } from './landing-scene.js';

const { S } = State, V3 = THREE.Vector3;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), smooth = (rate, dt) => 1 - Math.exp(-rate * dt);
const rnd = (a, b) => a + Math.random() * (b - a), $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search), FEET = 3.281;
const buzz = (p) => { try { if (navigator.vibrate && !game.isBot) navigator.vibrate(p); } catch (e) { /* no buzzer here */ } };

// ---------- the picture ----------
let canvas = $('gl'); if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'gl'; document.body.prepend(canvas); }
let root = $('play'); if (!root) { root = document.createElement('div'); root.id = 'play'; canvas.after(root); }
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('play.css', import.meta.url).href; document.head.append(css);
const travel = document.createElement('div'); travel.id = 'travel'; document.body.append(travel);
const H = createHud(root); root.hidden = true;
let renderer = null, W, A, F, scene, line, leader, bait, eyeCam, wetCam, landing;

const game = {
  state: 'menu', isBot: false, S, start, goSpot, press, release,
  tackleChanged() { A.setTackle(State.sel()); line.setLine(S.line); leader.setLine(S.line); bait.setHook(S.hook); tackle = tackleStats(State.sel()); baitChanged(); },
  baitChanged, lookChanged() { A.setLook(S.look); },
  setQuality(q) { wantLevel = LEVELS[q] === undefined ? null : LEVELS[q]; res = wantLevel === 0 ? 3 : wantLevel === 2 ? 0 : 1; worst = 0; insetEvery = wantLevel === 0 ? 2 : 1; resize(); const l = wantLevel == null ? 1 : wantLevel; if (l !== level) { level = l; W.quality(l); } },
  settingsChanged() { sound.mute(!S.settings.sound); }, paused(b) { halted = !!b; if (b && holding) release(); },
  busy() { if (game.state === 'wait' && E && E.phase === 'approach') toReady(); return game.state === 'ready' || game.state === 'menu' ? '' : 'Finish this fish first! 🎣'; }, get encounter() { return E; },
};
function baitChanged() { const f = State.FL[S.bait]; if (bait && f) bait.setBait(f.c); }

const LEVELS = { low: 0, high: 2 }; let level = 1;
let tackle = tackleStats(State.sel()), E = null, target = null, extra = null, friends = [], friendsAt = 0, halted = false, forced = null, isTop = false;
let t = 0, stateT = 0, holding = false, tapped = false, downX = 0, steer = 0, steerKey = 0, power = 0, powerDir = 1, slow = 1, slowLeft = 0, jumpFor = 0, swap = false;
const pose = { mode: 'idle', power: 0, castT: 0, bend: 0, aim: 0, lift: .5, reeling: 0, shake: 0, lineTo: null, span: .3 };
const castTo = new V3(0, 0, -15), fromPt = new V3(), baitAt = new V3(), lineEnd = new V3(), entry = new V3(0, 0, -15), fishAt = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), rodTo = new V3();
let aim = 0, castT = 0, flying = false, flyT = 0, flyFor = 1, reelNow = 0, dragSpeed = 0, lastOut = 0, pump = 0, heroSpin = 0, heroBig = false, L = .3;
function setState(s) {
  game.state = s; stateT = 0; const b = document.body.classList;
  b.toggle('fighting', s === 'fight' || s === 'land'); b.toggle('hero', s === 'hero' || s === 'card'); b.toggle('fishing', !(s === 'ready' || s === 'menu'));
}

// ---------- sizes, and keeping it quick ----------
// If the pictures come too slowly we first draw fewer dots, then refresh the lure cam less often.
const RES = [2, 1.6, 1.3, 1.05, .85, .7]; let res = 1, vw = 1, vh = 1, ratio = 1, frameMs = 16, slowFor = 0, fastFor = 0, wantLevel = null, insetEvery = 1, worst = 0;
let snap = null, snapW = 0, snapH = 0, back = null, bw = 0, bh = 0; const inset = { x: 0, y: 0, w: 10, h: 10, on: false, key: '' };
function resize() {
  vw = Math.max(1, innerWidth); vh = Math.max(1, innerHeight); ratio = Math.min(devicePixelRatio || 1, RES[res]); renderer.setPixelRatio(ratio); renderer.setSize(vw, vh, false);
  const tall = vh > vw, w = Math.round(tall ? Math.min(vw * .52, 330) : Math.min(vw * .33, vh * .60, 420)), h = Math.round(w * (tall ? .8 : .72));
  inset.w = w; inset.h = h; inset.x = 12; inset.y = tall ? 126 : 112; if (!tall && vh < 480) inset.y = 58; inset.key = [inset.x, inset.y, w, h].join();
}
function pace(ms) {
  if (ms > 250) return; frameMs = lerp(frameMs, ms, .05); if (wantLevel != null || document.hidden) return;
  if (frameMs > 24) { fastFor = 0; if (++slowFor > 50) { slowFor = 0; frameMs = 17; if (res < RES.length - 1) { res++; worst = res; resize(); } else insetEvery = Math.min(3, insetEvery + 1); } }
  else { slowFor = Math.max(0, slowFor - 1); if (frameMs < 13 && ++fastFor > 900) { fastFor = 0; if (insetEvery > 1) insetEvery--; else if (res > Math.max(1, worst)) { res--; resize(); } } }
}

// ---------- getting going ----------
async function boot() {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.setClearColor(0x000000, 1);
  scene = new THREE.Scene(); eyeCam = new THREE.PerspectiveCamera(55, 1, .1, 6000); wetCam = new THREE.PerspectiveCamera(58, 1, .02, 400);
  W = createWorld(THREE, renderer, scene); resize(); W.setSpot(S.spot, State.SP[S.spot], boatNow(State.SP[S.spot]));
  F = createFishFactory(THREE, { envMap: W.envMap }); F.setEnv(W.envMap);
  A = createAngler(THREE, { envMap: W.envMap }); scene.add(A.group); landing = createLanding(THREE, { scene, W, A, sound, renderer }); line = createLine(THREE); leader = createLine(THREE); bait = createBait(THREE, { envMap: W.envMap }); scene.add(line.object, leader.object, bait.bobber, bait.candy);
  for (const o of [line, leader]) o.object.layers.set(1); eyeCam.layers.enable(1); wetCam.layers.enable(1); // the water does not mirror the thin line
  game.lookChanged(); game.tackleChanged(); lights();
  panels.initPanels({ game, fish: F, THREE }); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  cut(); if (!qs.has('manual')) requestAnimationFrame(loop);
  game.ready = true;
}
const lights = () => { const pl = State.SP[S.spot], k = { trench: .34, frosty: .9, kelp: .8, night: .4, aurora: .45, sunset: .8, overcast: .88, misty: .92 }[pl.kind === 'deep' ? 'trench' : pl.light || S.spot] || 1; A.setLight(k); line.setLight(k); leader.setLight(k); };
// Which of the old spots does a place sound like?
const placeSound = (p) => (!p.kind ? p.id : p.kind === 'dream' ? 'lagoon' : p.light === 'night' && p.kind === 'lake' ? 'frosty' : { lake: 'dock', river: 'river', jungle: 'amazon', reef: 'reef', flats: 'flats', beach: 'kelp', rocky: 'kelp', harbour: 'reef', fjord: 'reef', ice: 'frosty', ocean: 'ocean', deep: 'trench' }[p.kind]);
// The boat you fish from at a place (an id from the boats-*.js files), or null to stand on the shore.
const boatNow = State.boatNow;
// Called when Let's fish! is tapped. By then the save has been read.
function start() {
  root.hidden = false; sound.unlock(); sound.place(placeSound(State.SP[S.spot])); sound.mute(!S.settings.sound); if (LEVELS[S.settings.quality] !== undefined) game.setQuality(S.settings.quality); if (W.key !== S.spot + '|' + (boatNow(State.SP[S.spot]) || '')) { game.lookChanged(); game.tackleChanged(); return goSpot(S.spot); } game.lookChanged(); game.tackleChanged(); toReady();
}
function toReady() { clearFish(); clearFriends(); setState('ready'); flying = false; swap = false; pose.mode = 'idle'; pose.body = pose.hands = pose.feet = null; }
async function goSpot(id, boatId) { // boatId: only when you want another boat than boatNow says
  if (!State.SP[id]) id = 'dock'; const sp = State.SP[id]; setState('travel'); clearFish(); clearFriends(); H.hint(''); travel.textContent = 'Off to ' + sp.name + '!';
  const sm = document.createElement('small'); sm.textContent = sp.blurb; travel.append(sm, document.createElement('i')); travel.classList.add('show'); sound.play('travel');
  await new Promise((r) => setTimeout(r, qs.has('manual') ? 5 : 330));
  S.spot = id; F.rest([]); if (res >= RES.length - 1 && wantLevel == null && level) { level = 0; S.spot = id; W.quality(0); } W.setSpot(id, sp, boatId === undefined ? boatNow(sp) : boatId); F.setEnv(W.envMap); A.setEnvMap(W.envMap); bait.setEnvMap(W.envMap); lights(); sound.place(placeSound(sp)); State.save(); panels.hud(); root.hidden = false;
  aim = 0; toReady(); arrive = W.boat && !game.isBot && !calm.matches && !qs.has('manual') ? ARRIVE : 0; cut(); frame(1 / 60); await new Promise((r) => setTimeout(r, qs.has('manual') ? 5 : 120)); travel.classList.remove('show');
}

// ---------- fish coming and going ----------
function clearFish() { landing.clear(); if (target) target.dispose(); target = null; E = null; if (extra) { extra.dispose(); extra = null; } W.fishShadows([]); }
function clearFriends() { for (const f of friends) f.M.dispose(); friends = []; ambient = null; }
let ambient = null, friendTicket = 0; const pals = new THREE.Group();
// Other fish that live here, swimming about near your candy.
async function makeFriends() {
  clearFriends(); const mine = ++friendTicket, here = State.spotFish(S.spot).filter((s) => s.max < 60 && s.r <= 3); for (let i = here.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [here[i], here[j]] = [here[j], here[i]]; }
  const some = here.sort((a, b) => (F.hasPhoto(b.id) ? 1 : 0) - (F.hasPhoto(a.id) ? 1 : 0)).slice(0, 5); if (!some.length) return;
  await F.load(some.map((s) => s.id)); if (mine !== friendTicket || !E) return;
  const n = res > 3 ? 7 : 12; ambient = createAmbient(some, n, Math.random, { depth: -W.floorAt(castTo.x, castTo.z), width: 6.5, zNear: castTo.z + 6, zFar: castTo.z - 6 }); scene.add(pals); pals.position.x = castTo.x;
  for (const f of ambient.fish) { const M = F.make(f.species.id, { lite: true }); M.group.scale.setScalar(f.sizeM); M.group.rotation.order = 'YZX'; pals.add(M.group); friends.push({ f, M }); }
}
function moveFriends(dt) {
  if (!ambient) return; ambient.step(dt, t); const on = pals.visible;
  if (on) for (const { f, M } of friends) { const g = M.group; g.position.set(f.x, f.y, f.z); g.rotation.set(f.roll, f.yaw, f.pitch, 'YZX'); g.visible = !(E && E.phase !== 'approach' && Math.hypot(f.x + castTo.x - E.lure.x, f.y - E.lure.y, f.z - E.lure.z) < .5 + f.sizeM + L); M.update(dt, f); }
}

// ---------- the button ----------
function press(x) {
  if (panels.isOpen() || halted) return; if (arrive > 0) { arrive = 0; return; } holding = true; H.down = true; downX = x || 0; steer = 0; sound.unlock();
  const s = game.state;
  if (s === 'ready') {
    if (State.baitLeft() <= 0) { holding = false; panels.toast(`Out of ${State.FL[S.bait].name} candy!<br>Make more in the 🍬 Candy kitchen.`); return; }
    setState('charge'); power = 0; powerDir = 1; sound.play('load');
  } else if (s === 'wait') tapped = true;
  else if (s === 'land') { if (landing.skip()) { holding = false; H.down = false; } }
  else if (s === 'hero' && stateT > 1.1) card();
}
function release() {
  if (!holding) return; holding = false; H.down = false; steer = 0;
  if (game.state === 'charge') {
    const far = clamp(tackle.castMax, 14, 46), d = lerp(8, far, .1 + .9 * power), side = clamp(chargeAim, -1, 1) * .42; castTo.set(Math.sin(side) * d, 0, -Math.cos(side) * d); if (castTo.z > -6) castTo.z = -6;
    setState('cast'); castT = 0; flying = false; sound.play('cast'); makeEncounter();
  }
}
let chargeAim = 0;
function makeEncounter() {
  clearFish(); const r = forced || State.rollFish({ far: power }); const sp = r.species; if (forced && !forced.keep) forced = null;
  E = createEncounter({ species: sp, sizeIn: r.sizeIn, tackle, cast: { x: castTo.x, z: castTo.z }, waterDepth: -W.floorAt(castTo.x, castTo.z), skill: State.skill, tip: A.tip }); E.sp = sp; L = E.fish.sizeM; E.noGood = r.tip || '';
  const mine = E; F.load([sp.id]).then(() => { if (E !== mine) return; target = F.make(sp.id); target.group.rotation.order = 'YZX'; target.group.scale.setScalar(L); isTop = target.view === 'top'; scene.add(target.group); target.group.visible = false; });
  makeFriends();
}
function reelBack() { if (game.state === 'wait' && E.phase !== 'strike') { sound.play('tap'); toReady(); } }

H.act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(e.clientX); });
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (root.hidden) return; press(e.clientX); });
addEventListener('pointermove', (e) => { if (!holding) return; const d = (e.clientX - downX) / Math.min(150, vw * .22); if (game.state === 'charge') chargeAim = clamp(d, -1, 1); else steer = Math.abs(d) < .18 ? 0 : clamp(d, -1, 1); });
addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release);
H.cam.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); swap = !swap; sound.play('tap'); });
H.backBtn.addEventListener('click', reelBack);
const keys = {}; addEventListener('keydown', (e) => { if (root.hidden || panels.isOpen()) return; if (e.code === 'Space' || e.code === 'Enter') { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); if (!e.repeat) press(downX); } if (/^Arrow(Left|Right)$|^Key[AD]$/.test(e.code)) keys[e.code] = 1; if (e.code === 'KeyV' && !e.repeat) swap = !swap; });
addEventListener('keyup', (e) => { delete keys[e.code]; if (e.code === 'Space' || e.code === 'Enter') { if (holding) e.preventDefault(); release(); } });
document.addEventListener('contextmenu', (e) => { if (e.target === canvas || root.contains(e.target)) e.preventDefault(); });

// ---------- one moment of the game ----------
const input = { reel: 0, steer: 0, bow: false, drag: undefined, set: false, tip: null };
const JUMPY = { jump: 1, grey: 1, tail: 1, spin: 1, breach: 1, glide: 1 };
const top = (x, z) => W.waterHeight(x, z), lift = (y, h) => y + h * clamp(1 + y / 2.5); // near the top everything rides on the waves

function step(dt) {
  t += dt; stateT += dt; H.tick(dt); if (game.isBot) robot(dt);
  steerKey = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const s = game.state, wantSlow = jumpFor > .25 && E && E.fish.airborne && slowLeft > 0 ? .3 : 1; slow += (wantSlow - slow) * smooth(9, dt); if (slow < .6) slowLeft -= dt; const g = dt * slow;
  W.update(g, null); // the waves move first, so the boat, the bobber and the fish all sit on the same water
  if (!landing.active && s !== 'hero' && s !== 'card') landing.at.multiplyScalar(1 - smooth(5, dt)); // walk back from the edge
  A.group.position.set(landing.at.x, W.standY + W.standPose.y + landing.at.y, landing.at.z); A.group.rotation.set(W.standPose.pitch, 0, W.standPose.roll);
  if (s === 'charge') { if (steerKey) chargeAim = clamp(chargeAim + steerKey * dt * 1.6, -1, 1); power += powerDir * dt * .95; if (power > 1) { power = 1; powerDir = -1; } if (power < .02 && powerDir < 0) powerDir = 1; }
  else if (s === 'cast') cast(g); else if (s === 'wait' || s === 'fight' || s === 'land' || s === 'lost') encounter(g, dt); else if (s === 'hero') { if (stateT > (game.isBot ? 2.6 : 3.4)) card(); }
  if (s === 'lost' && stateT > 1.9) toReady();
  posing(g); if (landing.active) landing.step(g, pose); A.update(g, pose); if (landing.active) landing.late(g); tackleBits(g); moveFriends(g); if (s !== 'ready' && s !== 'charge') chargeAim *= 1 - smooth(3, dt);
  if (E && target && !landing.active && (s === 'wait' || s === 'fight' || s === 'land' || s === 'lost')) showFish(g);
  if (s === 'hero' || s === 'card') showHero(g);
  sound.update(dt, { reel: s === 'fight' ? reelNow : 0, drag: s === 'fight' ? dragSpeed : 0, tension: s === 'fight' && E ? E.tension : 0, under: swap && insetOn() });
  hud();
}

function cast(dt) {
  castT += dt / 1.15; if (!flying && castT > .2) { flying = true; flyT = 0; fromPt.copy(A.tip); flyFor = .55 + castTo.length() * .024; }
  if (flying) { flyT += dt / flyFor; if (flyT >= 1) { flying = false; W.splash(castTo.x, castTo.z, .16); W.ripple(castTo.x, castTo.z, .4); sound.play('plop'); setState('wait'); tapped = false; } }
}

function encounter(dt, real) {
  const s = game.state, f = E.fish, was = E.phase; if (dt <= 0) return;
  input.reel = holding && s === 'fight' ? 1 : 0; input.steer = steerKey || steer; input.bow = false; input.set = tapped; tapped = false; input.tip = A.tip;
  input.drag = S.settings.autoDrag === false ? H.dragInput.value / 100 : undefined; E.step(dt, input);
  dragSpeed = lerp(dragSpeed, E.dragging ? Math.max(.6, (E.lineOut - lastOut) / dt) : 0, smooth(10, dt)); lastOut = E.lineOut; reelNow = lerp(reelNow, input.reel && !E.dragging ? 1 : 0, smooth(8, dt));
  for (const e of E.events) happen(e);
  if (E.phase === 'fight' && s === 'wait') { setState('fight'); State.useBait(); panels.hud(); lastOut = E.lineOut; slowLeft = 1.5; }
  if (E.phase === 'landed' && s === 'fight') { setState('land'); slow = 1; if (target) { W.fishShadows([]); landing.begin(E, target, isGiant(), { quick: calm.matches }); } State.recordFight({ species: E.sp, sizeIn: E.sizeIn, result: 'landed', why: null, stats: E.stats }); buzz([40, 40, 90]); }
  if (E.phase === 'escaped' && was !== 'escaped') lost();
  if (s === 'wait' && target && stateT > .4 && !landing.plan) landing.prepare(E, target, isGiant()); // make the net now, while it is quiet
  if (s === 'land' && (landing.active ? landing.done : stateT > 1.05)) hero();
  // is it (nearly) in the air? then the camera rushes in
  const up = E.phase === 'fight' && (f.airborne || (E.danger === 'jump' && f.y > -2.2) || (JUMPY[f.mode] && f.y > -.4)); if (up) jumpFor += real; else jumpFor = Math.max(0, Math.min(jumpFor, .5) - real); if (jumpFor <= 0 && slowLeft < 1.1) slowLeft = Math.min(1.1, slowLeft + real * .16);
  if (E.shake > 0) buzz(30);
}
const isGiant = () => L > 1.32 || E.weightLb > 48, calm = matchMedia('(prefers-reduced-motion: reduce)');
const HOPS = { jump: 1, land: 1 };
function happen(e) {
  const near = e.y > -1.3, sz = clamp(e.size || .2, .1, 3);
  switch (e.type) {
    case 'jump': W.splash(e.x, e.z, sz, { vx: E.fish.vx * .3, vz: E.fish.vz * .3 }); sound.play('jump', { size: sz }); sound.play('splash', { size: sz * .7 }); buzz(35); break;
    case 'land': W.splash(e.x, e.z, clamp(sz * 1.15, .15, 3)); sound.play('splash', { size: sz }); buzz(50); break;
    case 'splash': case 'surface': if (near) { W.splash(e.x, e.z, sz * .6); sound.play('splash', { size: sz * .6 }); } break;
    case 'tailslap': W.splash(e.x, e.z, sz); sound.play('splash', { size: sz }); sound.play('thump'); buzz(60); break;
    case 'nibble': sound.play('nibble'); W.ripple(E.bobber.x, E.bobber.z, .3); buzz(20); break;
    case 'strike': sound.play('strike'); W.splash(E.bobber.x, E.bobber.z, clamp(sz * .5, .12, 1.4)); W.ripple(E.bobber.x, E.bobber.z, .7); buzz([60, 40, 60]); break;
    case 'hooked': sound.play('hooked'); buzz(80); break;
    case 'headshake': case 'thump': case 'rattle': sound.play(e.type === 'rattle' ? 'rattle' : 'thump'); buzz(25); if (near) W.splash(e.x, e.z, sz * .3); break;
    case 'zap': sound.play('zap'); H.flash(.6); buzz([20, 20, 20, 20, 60]); break;
    case 'puff': sound.play('puff'); break; case 'grunt': sound.play('grunt'); break; case 'gulp': sound.play('gulp'); W.splash(e.x, e.z, .3); break;
    case 'roll': case 'thrash': if (near) { W.splash(e.x, e.z, sz * .5); sound.play('splash', { size: sz * .5 }); } break;
    case 'run': case 'dive': case 'surge': W.trail(e.x, e.y, e.z, 6, 0, .3, 0); break;
    case 'landed': W.splash(e.x, e.z, clamp(sz * .7, .2, 1.8)); sound.play('splash', { size: sz * .7 }); break;
  }
}

// ---------- it got away ----------
const WHY = {
  missed: ['Too slow! It swam off.', 'Tap as soon as you see TAP! Your candy is safe.'], snapped: ['Snap! The line broke.', 'When the gauge goes red, let go. A stronger line helps too.'],
  threw: ['It shook the hook out!', 'Keep winding whenever the line is loose, and let go when it jumps.'], spooled: ['It took all your line!', 'Hold to reel between the runs. A bigger reel holds more line.'], rocks: ['It hid and broke the line!', 'Reel hard when it races for its hiding place. Tough lines last longer there.'],
};
function lost() {
  const w = WHY[E.why] || WHY.threw, big = E.cls === 'giant' || E.cls === 'large', name = E.sp.name, seen = E.why !== 'missed'; State.recordFight({ species: E.sp, sizeIn: E.sizeIn, result: 'escaped', why: E.why, stats: E.stats });
  setState('lost'); sound.play(E.why === 'snapped' || E.why === 'rocks' ? 'snap' : 'lost'); if (seen) sound.play('lost'); slow = 1; jumpFor = 0;
  H.away(w[0], (seen && big ? `That was a huge ${name}! ` : '') + w[1]);
}

// ---------- you caught it! ----------
let halfH = .1, heldFish = null, photo = null;
function hero() {
  W.fishShadows([]); setState('hero'); heroSpin = 0; heroBig = isGiant(); clearFriends(); sound.play('win', { big: E.cls === 'giant' || E.sp.r >= 4 ? 1 : 0 });
  const box = target && target.body.geometry; if (box) { if (!box.boundingBox) box.computeBoundingBox(); halfH = clamp((box.boundingBox.max.y - box.boundingBox.min.y) / 2, .03, .32) * L; if (isTop) halfH = clamp((box.boundingBox.max.z - box.boundingBox.min.z) / 2, .1, .5) * L; }
  const smoothly = landing.active && !landing.skipped; heldFish = smoothly && !heroBig ? target : null; photo = null; if (landing.active && !heroBig) landing.settle(pose); // the landing has already put it in your hands
  const sz = State.sizeText ? State.sizeText(E.sizeIn) : E.sizeIn + ' in', lb = State.weightText ? State.weightText(E.sp, E.sizeIn) : ''; H.got(`${E.sp.name}!<small>${sz}${lb ? ' · ' + lb : ''}</small>`); if (!smoothly) cut();
}
const still = { beat: .5, amp: .16, turn: 0, mouthOpen: .1, puff: 0, lit: .5, sail: 1, pec: .6, airborne: false };
function showHero(dt) {
  heroSpin += dt; if (!target || landing.active) return; // (landing.js looks after the giants, which stay in the water)
  const g = target.group; g.visible = true; still.puff = E.sp.fight.puff ? clamp(heroSpin) : 0; still.mouthOpen = .1 + .12 * Math.max(0, Math.sin(heroSpin * 2.2)); still.turn = Math.sin(heroSpin * .9) * .12; still.amp = .12 + .5 * Math.max(0, Math.sin(heroSpin * 1.7) - .8) * 3; still.beat = 1.2;
  if (heroBig) { // too big to lift: it rests at the side of the boat, half out of the water
    const z = -2.35 - L * .1, h = top(0, z); g.position.set(0, h + halfH * (isTop ? .2 : .52) + Math.sin(heroSpin * 1.6) * .02, z); if (isTop) g.rotation.set(-.45, 0, 0, 'YZX'); else g.rotation.set(-.62 + Math.sin(heroSpin * 1.3) * .05, 0, .03, 'YZX');
  } else {
    if (heldFish !== target) { heldFish = target; A.holdFish(target, L, { puff: E.sp.fight.puff ? 1 : 0 }); A.update(0, pose); } // bend the fingers round this very fish
    A.placeHeld(g); still.amp *= .3; still.turn *= .25; if (E.sp.fight.puff) still.puff = 1; } // it rests in your hands
  target.setWet(1); target.update(dt, still);
}
function card() {
  if (game.state !== 'hero') return; setState('card'); H.got(''); const c = E; holding = false; H.down = false;
  panels.showCatch({ species: c.sp, sizeIn: c.sizeIn, stats: c.stats, photo: () => photo, onDone: () => { if (game.state === 'card') { toReady(); panels.hud(); } } });
}

// ---------- where everything goes ----------
function showFish(dt) {
  const f = E.fish, g = target.group, h = top(f.x, f.z); g.visible = true; g.position.set(f.x, f.y > 0 ? f.y + h : lift(f.y, h), f.z); if (game.state === 'land') g.position.y = lerp(g.position.y, h + L * .05 + Math.sin(t * 9) * L * .012, ease(clamp(stateT * 2.2))); g.rotation.set(f.roll, f.yaw, f.pitch, 'YZX'); fishAt.copy(g.position);
  f.sail = E.sp.fight.lit || E.sp.fight.comb ? f.fin : undefined; target.update(dt, f); target.setWet(f.y > -.15 ? 1 : 0);
  if (f.airborne && Math.random() < dt * 40) W.trail(g.position.x + rnd(-.4, .2) * L, g.position.y, g.position.z, 1 + (L > 1 ? 1 : 0), f.vx * .5, f.vy * .3, f.vz * .5);
  else if (E.phase === 'fight' && !f.airborne && f.y > -3 && Math.hypot(f.vx, f.vz) > 2.5 && Math.random() < dt * 12) W.trail(g.position.x, g.position.y, g.position.z, 1, 0, .2, 0);
  if (E.phase === 'fight' && f.y > -.55 && !f.airborne && Math.random() < dt * 5) W.ripple(f.x, f.z, clamp(L, .2, 1.1));
  shade[0].x = f.x; shade[0].y = f.y; shade[0].z = f.z; shade[0].yaw = f.yaw; shade[0].sizeM = L; W.fishShadows(shade);
}
const shade = [{ x: 0, y: 0, z: 0, yaw: 0, sizeM: 1 }];

function posing(dt) {
  const s = game.state, p = pose; p.shake = 0; p.lineTo = null; p.reeling = 0; p.power = power; let want = 0;
  if (s === 'charge') { p.mode = 'charge'; want = -chargeAim * .42; p.bend = .15; }
  else if (s === 'cast') { p.mode = 'cast'; p.castT = castT; p.bend = .2; want = A.aimAt(castTo.x, castTo.z); }
  else if (s === 'wait') { const hit = E.phase === 'strike'; p.mode = hit ? 'fight' : 'wait'; p.lift = .45; want = A.aimAt(E.bobber.x, E.bobber.z); p.bend = hit ? .4 + .1 * Math.sin(t * 24) : clamp(E.tension * 1.2, 0, .4); rodTo.set(E.bobber.x, 0, E.bobber.z); p.lineTo = hit ? rodTo : null; p.shake = E.phase === 'nibble' ? E.bobber.dunk * .6 : hit ? .3 : 0; }
  else if (s === 'fight' || s === 'land') {
    const f = E.fish; p.mode = stateT < .5 && s === 'fight' ? 'strike' : 'fight'; want = clamp(A.aimAt(entry.x, entry.z), -1.2, 1.2) - (steerKey || steer) * .55; p.bend = clamp(.12 + E.tension * .95); rodTo.copy(lineEnd); p.lineTo = rodTo;
    pump += dt * (holding && !E.dragging ? 1.5 : 0); const jump = f.airborne || E.danger === 'jump'; p.lift = jump && !holding ? .08 : E.dragging ? .55 : holding ? .62 + .3 * Math.sin(pump) : .5; p.reeling = E.dragging ? -clamp(dragSpeed / 5, .15, 1) : reelNow * (.55 + .45 * Math.max(0, -Math.cos(pump)));
    p.shake = clamp(E.shake + (f.mode === 'shake' || f.mode === 'thrash' ? .35 : 0) + (E.tension > .85 ? .25 : 0));
  } else if (s === 'hero' || s === 'card') { p.mode = heroBig ? 'fight' : 'hold'; p.bend = .1; p.lift = .55; p.lineTo = null; want = 0; }
  else p.mode = 'idle';
  aim += (want - aim) * smooth(5, dt); p.aim = aim;
}

// the line, the bobber and the candy
function tackleBits(dt) {
  const s = game.state, far = (p) => clamp(p.distanceTo(eyeCam.position) / 5.5, 1, 4.5), B = bait.bobber, C = bait.candy, tip = A.tip; let tight = 0, wy = 0; leader.object.visible = false; if (landing.active) { B.visible = C.visible = false; line.object.visible = landing.lineOn; if (landing.lineOn) line.update(tip, landing.lineEnd, .42, lineOpt(false, dt)); return; } line.object.visible = B.visible = C.visible = true; B.rotation.set(0, 0, 0); let split = false;
  const hang = s === 'ready' || s === 'menu' || s === 'charge' || (s === 'cast' && !flying) || s === 'travel';
  if (hang) { const sw = Math.sin(t * 1.9) * .03, k = s === 'cast' ? .2 : .42; baitAt.set(tip.x + sw, tip.y - k, tip.z + Math.cos(t * 1.5) * .03 + (s === 'charge' ? .12 : 0)); C.position.copy(baitAt); B.position.set(baitAt.x, baitAt.y + .13, baitAt.z); C.scale.setScalar(1.25); B.scale.setScalar(1); lineEnd.copy(baitAt); tight = .3; wy = false; }
  else if (s === 'cast') { const k = clamp(flyT), high = 1.2 + castTo.length() * .13; baitAt.lerpVectors(fromPt, castTo, k); baitAt.y += Math.sin(k * Math.PI) * high; const z = far(baitAt); C.position.copy(baitAt); B.position.set(baitAt.x, baitAt.y + .06 * z, baitAt.z + .05); C.scale.setScalar(z); B.scale.setScalar(z); C.rotation.z = t * 6; lineEnd.copy(baitAt); tight = .12; wy = false; }
  else if ((s === 'wait' || s === 'lost') && E.phase !== 'fight' && !(s === 'lost' && E.why !== 'missed')) {
    const b = E.bobber, h = top(b.x, b.z), z = far(v1.set(b.x, 0, b.z)); B.scale.setScalar(z); B.position.set(b.x, h + (.012 - b.dunk * .11 + b.lift * .035) * z, b.z); B.rotation.set(b.tilt * .5, 0, b.tilt * .8); lineEnd.copy(B.position); lineEnd.y += .02 * z; wy = h; tight = E.tension; split = true;
    C.rotation.z = Math.sin(t * 1.3) * .12; C.position.set(E.lure.x, lift(E.lure.y, h), E.lure.z); C.scale.setScalar(1.3); C.visible = E.phase !== 'strike'; if (s === 'lost') C.visible = false;
  } else if (E && (s === 'fight' || s === 'land')) {
    const h = top(E.lure.x, E.lure.z); lineEnd.set(E.lure.x, E.lure.y > 0 ? E.lure.y + h : lift(E.lure.y, h), E.lure.z); wy = lineEnd.y > h ? false : h; tight = E.tension; C.position.copy(lineEnd); C.scale.setScalar(1); C.visible = false; v1.subVectors(tip, lineEnd); const d = v1.length(); v1.multiplyScalar(Math.min(.9, d * .3) / d); B.position.copy(lineEnd).add(v1); B.scale.setScalar(1.3); B.rotation.z = .8; B.visible = !E.fish.airborne && jumpFor <= 0;
    // where the line cuts into the water: the camera and the rod look there
    const k = lineEnd.y < h ? clamp((tip.y - h) / Math.max(.05, tip.y - lineEnd.y)) : 1; v2.lerpVectors(tip, lineEnd, k); entry.lerp(v2, smooth(6, dt)); entry.y = h; if (k < 1 && s === 'fight' && Math.random() < dt * (2 + E.tension * 8)) W.ripple(v2.x, v2.z, .12 + E.tension * .15);
  } else { line.object.visible = B.visible = C.visible = false; return; }
  if (s === 'wait') entry.set(E.bobber.x, 0, E.bobber.z);
  line.update(tip, lineEnd, tight, lineOpt(wy, dt)); if (split && C.visible) { leader.object.visible = true; v3.copy(B.position); leader.update(v3, C.position, .5, lineOpt(false, dt)); }
}
const lo = { waterY: 0, dt: 0, wind: .1 }; const lineOpt = (y, dt) => { lo.waterY = y; lo.dt = dt; return lo; };

// ---------- the cameras ----------
// Every camera wish is: where the eye is, what it looks at and how much it zooms. The real camera glides after the wish.
const want = { eye: new V3(), look: new V3(), fov: 55, k: 4 }, eye = new V3(0, 3, 3), look = new V3(0, 1, -9); let fov = 55, orbit = 0, jumpSide = 1, jumpYaw = 0, wasJump = false, shakeIt = 0, camAim = 0;
function shoulder(px, pz, py, near, wide = 1) { // from behind the angler, looking the way the rod points
  const tall = vh > vw, a = camAim, fx = -Math.sin(a), fz = -Math.cos(a), backBy = tall ? 3.1 : 2.55, side = (tall ? .30 : .95) * wide, y = W.standY + W.standPose.y * .7 + (tall ? 2.05 : 1.86);
  want.eye.set(-fx * backBy - fz * side, y, -fz * backBy + fx * side); const d = Math.max(3, Math.hypot(px - want.eye.x, pz - want.eye.z)), pitch = lerp(tall ? -.17 : -.115, Math.atan2(py - y, d), near);
  v1.set(px - want.eye.x, 0, pz - want.eye.z).normalize().lerp(v2.set(fx, 0, fz), .35).normalize(); want.look.copy(want.eye).addScaledVector(v1, 10); want.look.y += Math.tan(pitch) * 10; want.fov = tall ? 60 : 50; want.k = 3.2;
}
// Look at the whole boat from the water. a: 0 is behind it, 1.6 beside it, 3.1 in front
const ARRIVE = 2.6; let arrive = 0; const a2 = new V3(), b2 = new V3();
function round(b, a, r, up) {
  const z = (Math.max(b.front, -3) + b.back) / 2; want.eye.set(Math.sin(a) * r, W.standY + up, z + Math.cos(a) * r); want.eye.y = Math.max(want.eye.y, W.floorAt(want.eye.x, want.eye.z) + 1.3); want.look.set(0, W.standY + .55, z * (vh > vw && z > 1.5 ? .5 : .85)); // (on a phone held upright, keep the angler in the picture)
}
function direct(dt) {
  const s = game.state, tall = vh > vw; let jumping = false;
  if (arrive > 0 && s !== 'ready') arrive = 0;
  if (s === 'menu' && W.boat) { orbit += dt; const b = W.boat, len = b.back - b.front; round(b, 2.2 + Math.sin(orbit * .07) * .5, (len * .55 + 3) * (tall ? 1.5 : 1), .9 + len * .08); want.fov = tall ? 58 : 46; want.k = 2; }
  else if (s === 'menu') { orbit += dt; const a = Math.sin(orbit * .07) * .28 + .1; want.eye.set(Math.sin(a) * 4.4, W.standY + 1.9, Math.cos(a) * 4.4); want.look.set(0, W.standY + 1.0, -4); want.fov = tall ? 62 : 50; want.k = 2; }
  else if (landing.active) { if (landing.shot(want, tall, vw / vh)) { eye.copy(want.eye); look.copy(want.look); fov = want.fov; } if (s === 'card' && !tall) want.fov *= 1.32; }
  else if (s === 'hero' || s === 'card') {
    const a = -.12 + Math.sin(heroSpin * .55) * .34;
    if (heroBig) { const r = tall ? 2.4 + L * 1.9 : 1.75 + L * 1.1, z0 = -2.4; want.eye.set(Math.sin(a - .3) * r, .95 + L * .22, z0 - Math.cos(a - .3) * r); want.look.set(0, .14 + W.standY * .22, z0 + .3); want.fov = 50; }
    else { const p = A.holdPoint, r = clamp(.62 + L * (tall ? 1.75 : 1.12), .72, 3), up = clamp(L * .55, .12, .36); want.eye.set(p.x + Math.sin(a) * r, p.y + .12 + up * .5, p.z - Math.cos(a) * r); want.look.set(p.x, p.y + up * (L > .5 ? .35 : .8), p.z + .1); want.fov = 44; }
    if (s === 'card' && !tall) { want.fov *= 1.32; } want.k = 6;
  } else if (arrive > 0) { // you have just got here: sail once round your boat, then step up behind the angler
    arrive -= dt; const u = clamp(1 - arrive / ARRIVE), b = W.boat, len = b.back - b.front, e = ease(clamp((u - .5) / .5)); shoulder(0, -14, 0, 0); a2.copy(want.eye); b2.copy(want.look); const f = want.fov;
    round(b, lerp(2.35, 1.35, u), (len * .62 + 3.2) * (tall ? 1.5 : 1), 1.3 + len * .12); want.eye.lerp(a2, e); b2.sub(a2).multiplyScalar(.5).add(a2); want.look.lerp(b2, e); want.fov = lerp(tall ? 58 : 46, f, e); eye.copy(want.eye); look.copy(want.look); fov = want.fov; if (arrive <= 0) look.copy(b2).sub(a2).multiplyScalar(2).add(a2);
  } else {
    const fighting = s === 'fight' || s === 'land', goal = fighting ? clamp(A.aimAt(entry.x, entry.z), -1.15, 1.15) * .82 : s === 'wait' || s === 'cast' ? A.aimAt(castTo.x, castTo.z) * .8 : -chargeAim * .3; camAim += (goal - camAim) * smooth(2.4, dt);
    if (fighting && jumpFor > .08 && target && fishAt.y > -1.6) { // it is jumping! rush in close, just above the water
      // from the side, so you see the whole fish. It keeps the side it started on, and leans a little towards you.
      jumping = true; const d2 = Math.hypot(fishAt.x, fishAt.z) || 1, tx = -fishAt.x / d2, tz = -fishAt.z / d2;
      if (!wasJump) { jumpYaw = E.fish.yaw; jumpSide = Math.sin(jumpYaw) * tx + Math.cos(jumpYaw) * tz >= 0 ? 1 : -1; } else jumpYaw += Math.sin(E.fish.yaw - jumpYaw) * smooth(1.6, dt);
      const r = Math.min((.8 + L * 2) * (tall ? 1.35 : 1), Math.max(1.6, d2 * .8)), h = top(fishAt.x, fishAt.z), sx = Math.sin(jumpYaw) * jumpSide + tx * .22, sz = Math.cos(jumpYaw) * jumpSide + tz * .22;
      want.eye.set(fishAt.x + sx * r, h + .3 + r * .08, fishAt.z + sz * r);
      if (want.eye.z > -1.9 && Math.abs(want.eye.x) < 2.6) want.eye.y = Math.max(want.eye.y, W.standY + 1.2); want.look.set(fishAt.x + E.fish.vx * .06, Math.max(fishAt.y * .94, h + .1), fishAt.z + E.fish.vz * .06); want.fov = 46; want.k = 7.5;
    } else if (s === 'cast') { const p = flying ? baitAt : castTo; shoulder(p.x, p.z, flying ? baitAt.y * .5 : 0, flying ? .55 : .3); want.fov -= flying ? 14 * ease(clamp(flyT * 1.4)) : 0; want.k = 4; }
    else if (s === 'wait') { const b = E.bobber, d = Math.hypot(b.x, b.z), z = E.phase === 'approach' ? .35 : E.phase === 'nibble' ? .8 : 1; shoulder(b.x, b.z, 0, .35 + z * .25, 1.06 - z * .36); want.fov = lerp(want.fov, clamp(520 / (d + 6), 20, 44), z * .85); want.k = E.phase === 'strike' ? 5 : 1.7; }
    else if (s === 'land') { const sd = fishAt.x > .4 ? -1 : 1, r = .5 + L * 1.35; want.eye.set(fishAt.x + sd * r * .75, .8 + L * .75 + W.standY * .3, Math.min(fishAt.z + r * .25, -1.4)); want.look.set(fishAt.x, 0, fishAt.z); want.fov = tall ? 58 : 48; want.k = 4.5; }
    else if (s === 'fight') { shoulder(entry.x, entry.z, 0, .42); const d = Math.hypot(entry.x, entry.z); want.fov -= clamp((d - 12) * .45, 0, 12); if (stateT < .8) want.k = 5; }
    else shoulder(-Math.sin(camAim) * 14, -Math.cos(camAim) * 14, 0, 0);
  }
  if (W.boat && s !== 'menu' && !(arrive > 0)) { const close = landing.active ? want.eye.z < -1 : s === 'hero' || s === 'card'; W.clearEye(want.eye, close || jumping ? want.look : v1.set(0, W.standY + 1.35, -.1), close || jumping); }
  if (wasJump && !jumping) want.k = 4.2; wasJump = jumping;
  const k = smooth(want.k, dt); eye.lerp(want.eye, k); look.lerp(want.look, k); fov += (want.fov - fov) * k;
  const floor = top(eye.x, eye.z) + .22; if (eye.y < floor) eye.y = floor;
  shakeIt = lerp(shakeIt, s === 'fight' ? clamp((E.tension - .7) * 2.2) * .012 + E.shake * .03 : 0, smooth(8, dt)); const c = eyeCam; c.position.copy(eye); ride += ((s === 'hero' || s === 'card' || landing.active ? 0 : 1) - ride) * k; c.position.y += W.standPose.y * .3 * ride; c.lookAt(look); c.rotation.z += Math.sin(t * 43) * shakeIt; c.rotation.x += Math.sin(t * 57) * shakeIt * .7; c.fov = fov;
  shift += ((s === 'card' ? (tall ? .22 : .24) : 0) - shift) * smooth(5, dt);
}
let ride = 1, shift = 0; // when the catch card is up, slide the picture up so you still see your fish
function cut() { direct(0); eye.copy(want.eye); look.copy(want.look); fov = want.fov; direct(0); }

// The lure cam: looks at the candy from the side, then keeps with the fish.
const wEye = new V3(), wLook = new V3(), wWant = new V3(), wSee = new V3(); let wetNew = true, wetSide = 1;
const insetOn = () => (game.state === 'wait' && stateT > .1) || game.state === 'fight' || (game.state === 'land' && stateT < .5 && !landing.active);
function directWet(dt) {
  const f = E.fish, lure = E.lure, fight = E.phase !== 'approach' && E.phase !== 'nibble', fl = W.floorAt; let r, ax, az;
  if (!fight) { // see the candy and, when it is close, whoever is looking at it
    const dx = f.x - lure.x, dy = f.y - lure.y, dz = f.z - lure.z, d = Math.hypot(dx, dy, dz), see = clamp(1.7 - d / (3 + L * 2)); wSee.set(lure.x + dx * .5 * see, lure.y + dy * .5 * see, lure.z + dz * .5 * see); r = clamp(.34 + L * .95 + d * .55 * see, .38, 7);
    const h = Math.hypot(dx, dz) || 1; ax = -dz / h; az = dx / h;
  } else { wSee.set(f.x, Math.min(f.y, -.1), f.z); r = clamp(.14 + L * 1.5, .26, 7.5); ax = Math.sin(f.yaw); az = Math.cos(f.yaw); }
  const cx = wEye.x - wSee.x, cz = wEye.z - wSee.z; if (wetNew) wetSide = az * 1 + ax * .3 > 0 ? 1 : -1; else if ((cx * ax + cz * az) * wetSide < -.25 * r) wetSide = -wetSide;
  wWant.set(wSee.x + ax * wetSide * r, wSee.y + r * (fight ? .02 : .1), wSee.z + az * wetSide * r); wWant.y = clamp(wWant.y, fl(wWant.x, wWant.z) + .16 + r * .06, Math.min(-.14, top(wWant.x, wWant.z) - .2)); wWant.z = Math.min(wWant.z, W.boat ? Math.min(-1.3, W.boat.front - .5) : -1.3);
  if (isTop && f.y > fl(f.x, f.z) - .1) wWant.y = Math.min(-.14, wWant.y + r * .55);
  const k = wetNew ? 1 : smooth(fight ? clamp(2.6 + 1.4 / L, 3, 11) : 1.9, dt), q = wetNew ? 1 : smooth(fight ? clamp(6 + 2 / L, 7, 18) : 4, dt); wEye.lerp(wWant, k); wLook.lerp(wSee, q); wetNew = false; wEye.y = Math.min(wEye.y, -.12);
  wetCam.position.copy(wEye); wetCam.lookAt(wLook);
}

// ---------- drawing ----------
// The small picture is drawn first in a corner, copied, and then laid over the big one with round corners.
const card2 = new THREE.PlaneGeometry(2, 2), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Scene();
const VS = 'uniform vec4 uBox; varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(uBox.xy+uv*uBox.zw,0.,1.); }';
const insetMat = new THREE.ShaderMaterial({ uniforms: { tPic: { value: null }, uBox: { value: new THREE.Vector4() }, uPx: { value: new THREE.Vector3() } }, vertexShader: VS, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  fragmentShader: 'uniform sampler2D tPic; uniform vec3 uPx; varying vec2 vUv; void main(){ vec2 h=uPx.xy*.5, p=abs((vUv-.5)*uPx.xy)-h+uPx.z; float d=length(max(p,0.))+min(max(p.x,p.y),0.)-uPx.z; vec3 c=texture2D(tPic,vUv).rgb; c*=1.-.28*smoothstep(.35,.75,length(vUv-.5)); gl_FragColor=vec4(c,1.-smoothstep(-1.2,.2,d)); }' });
// A soft, out-of-focus background, like a real portrait camera makes.
const blurMat = new THREE.ShaderMaterial({ uniforms: { tPic: { value: null }, uBox: { value: new THREE.Vector4(-1, -1, 2, 2) }, uStep: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false,
  fragmentShader: 'uniform sampler2D tPic; uniform vec2 uStep; varying vec2 vUv; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<30;i++){ float f=float(i), r=sqrt((f+.5)/30.), a=f*2.39996; vec3 s=texture2D(tPic,clamp(vUv+vec2(cos(a),sin(a))*r*uStep,.002,.998)).rgb; float k=1.+3.*dot(s,s); c+=s*k; w+=k; } gl_FragColor=vec4(c/w,1.); }' });
const insetMesh = new THREE.Mesh(card2, insetMat), blurMesh = new THREE.Mesh(card2, blurMat); insetMesh.frustumCulled = blurMesh.frustumCulled = false; sheet.add(insetMesh, blurMesh);
const origin = new THREE.Vector2(), hiddenNow = [];
function picture(old, w, h) { if (old && old.image.width === w && old.image.height === h) return old; if (old) old.dispose(); const p = new THREE.FramebufferTexture(w, h); p.minFilter = p.magFilter = THREE.LinearFilter; p.generateMipmaps = false; return p; }
function area(w, h) { renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); renderer.clear(); }
function shootDry(w, h) { eyeCam.aspect = w / h; eyeCam.updateProjectionMatrix(); A.group.visible = true; pals.visible = false; renderer.render(scene, eyeCam); }
function shootWet(w, h) { wetCam.aspect = w / h; wetCam.updateProjectionMatrix(); A.group.visible = false; pals.visible = true; W.setUnderwater(true, wetCam); renderer.render(scene, wetCam); W.setUnderwater(false); A.group.visible = true; }
function paste(mesh) { insetMesh.visible = mesh === insetMesh; blurMesh.visible = mesh === blurMesh; renderer.render(sheet, flat); }

let tick = 0;
function draw() {
  tick++; const s = game.state, wet = insetOn() && E && target && (swap || !(jumpFor > .22 && E.fish.airborne)); if (!insetOn()) wetNew = true;
  const g = renderer.info; g.autoReset = false; g.reset();
  eyeCam.aspect = vw / vh; eyeCam.updateProjectionMatrix(); eyeCam.updateMatrixWorld(); W.update(0, eyeCam); inset.on = !!wet;
  if (shift > .002) { const wide = vw > vh && vh <= 520; eyeCam.setViewOffset(vw, vh, wide ? shift * vw : 0, wide ? 0 : shift * vh, vw, vh); } /* on a phone held sideways the card is at the side */ else if (eyeCam.view) eyeCam.clearViewOffset();
  if ((s === 'hero' || s === 'card') && !photo && target && heroSpin > .8) photo = takePhoto();
  if (s === 'hero' || s === 'card') { portrait(); inset.on = false; H.camBox(inset, ''); return; }
  if (wet) {
    const w = inset.w, h = inset.h, pw = Math.floor(w * ratio), ph = Math.floor(h * ratio), fresh = !snap || snapW !== pw || snapH !== ph;
    if (fresh || insetEvery === 1 || tick % insetEvery === 0) { snap = picture(snap, pw, ph); snapW = pw; snapH = ph; area(w, h); if (swap) shootDry(w, h); else shootWet(w, h); renderer.copyFramebufferToTexture(origin, snap); }
  }
  area(vw, vh); if (wet && swap) shootWet(vw, vh); else shootDry(vw, vh);
  if (wet) { insetMat.uniforms.tPic.value = snap; insetMat.uniforms.uBox.value.set(inset.x / vw * 2 - 1, 1 - (inset.y + inset.h) / vh * 2, inset.w / vw * 2, inset.h / vh * 2); insetMat.uniforms.uPx.value.set(inset.w, inset.h, 18); renderer.clearDepth(); paste(insetMesh); }
  H.camBox(inset, swap ? 'Above water' : 'Under water');
}
// Say cheese! A photo of you and your fish for the Fish Book, taken with a camera of its own.
function takePhoto() {
  const c = eyeCam, cv = renderer.domElement, was = [vw, vh, c.position.clone(), c.quaternion.clone(), c.fov], W4 = 480, H3 = 360; let w = Math.min(W4 / ratio, vw), h = w * .75; if (h > vh) { h = vh; w = h / .75; }
  if (landing.active) landing.photo(c);
  else if (heroBig) { const r = 1.3 + L * .8, z = -2.35 - L * .1; A.group.position.z -= .5; A.group.position.y += .2; /* on tiptoes, to see over the side */ c.position.set(-r * .3, 1.75 + L * .1, z - r);
    // tip the camera so your hat and the fish both fit
    const y = c.position.y, up = Math.atan2(A.group.position.y + 1.45 - y, r - z - .5), down = Math.atan2(-.15 - y, r * 1.04 - .25); c.lookAt(0, y + Math.tan((up + down) / 2) * -c.position.z, 0); c.fov = clamp((up - down) * 57.3 * 1.18, 40, 70); }
  else { const p = A.holdPoint, r = Math.max(.82, L * 1.25 + .42); c.position.set(p.x + r * .16, p.y + .16, p.z - r); c.lookAt(p.x, p.y + (L < .4 ? .13 : .07), p.z + .1); c.fov = 40; }
  vw = Math.floor(w); vh = Math.floor(h); if (c.view) c.clearViewOffset(); c.aspect = vw / vh; c.updateProjectionMatrix(); c.updateMatrixWorld(); W.update(0, c); portrait();
  const p = document.createElement('canvas'); p.width = W4; p.height = H3; p.getContext('2d').drawImage(cv, 0, cv.height - vh * ratio, vw * ratio, vh * ratio, 0, 0, W4, H3);
  if (heroBig && !landing.active) { A.group.position.z += .5; A.group.position.y -= .2; } [vw, vh] = was; c.position.copy(was[2]); c.quaternion.copy(was[3]); c.fov = was[4]; c.aspect = vw / vh; c.updateProjectionMatrix(); c.updateMatrixWorld(); W.update(0, c);
  return new Promise((ok) => p.toBlob(ok, 'image/jpeg', .86));
}
function portrait() { // 1: the place on its own, small and blurry. 2: you and your fish, sharp, on top.
  const w = Math.ceil(vw / 2), h = Math.ceil(vh / 2), pw = Math.floor(w * ratio), ph = Math.floor(h * ratio); pals.visible = false; if (!back || bw !== pw || bh !== ph) { back = picture(back, pw, ph); bw = pw; bh = ph; }
  const mine = [A.group, target && target.group]; for (const m of mine) if (m) m.visible = false; if (!heroBig) { area(w, h); eyeCam.aspect = w / h; eyeCam.updateProjectionMatrix(); renderer.render(scene, eyeCam); renderer.copyFramebufferToTexture(origin, back); }
  area(vw, vh); for (const m of mine) if (m) m.visible = true;
  if (heroBig) { renderer.render(scene, eyeCam); return; } // half in the water, so it needs the real sea around it
  blurMat.uniforms.tPic.value = back; const b = vh > vw ? .020 : .013; blurMat.uniforms.uStep.value.set(b, b * vw / vh).multiplyScalar(clamp(heroSpin * 1.6)); paste(blurMesh); renderer.clearDepth();
  hiddenNow.length = 0; for (const o of scene.children) if (o.visible && !o.isLight && !mine.includes(o)) { hiddenNow.push(o); o.visible = false; } renderer.render(scene, eyeCam); for (const o of hiddenNow) o.visible = true;
}

// ---------- words and gauges ----------
function hud() {
  const s = game.state, f = E && E.fish; let label = 'Hold to cast', c = '', hint = '', kind = '';
  if (arrive > 0) { label = 'Skip'; c = 'calm'; }
  else if (s === 'ready') { hint = stateT > .5 && !panels.isOpen() ? 'Hold the button, then let go to cast!' : ''; if (S.xp > 0 || S.lvl > 1) hint = stateT > 5 ? hint : ''; }
  else if (s === 'charge') { label = 'Let go!'; hint = power > .85 ? 'Faaar! Let go!' : 'Slide left or right to aim'; }
  else if (s === 'cast') { label = 'Wheee!'; c = 'calm'; }
  else if (s === 'wait') { const hit = E.phase === 'strike'; label = hit ? 'TAP!' : E.phase === 'nibble' ? 'Get ready...' : 'Waiting...'; c = hit ? 'hot' : 'calm'; hint = hit ? '' : E.hint; }
  else if (s === 'fight') { const jump = E.danger === 'jump', bad = E.danger === 'snap'; hint = E.hint; kind = bad ? 'bad' : jump ? 'jump' : ''; label = bad || (jump && holding) ? 'Let go!' : jump ? 'Wait...' : holding ? 'Reeling!' : 'Hold to reel'; c = bad || (jump && holding) ? 'hot' : 'go'; }
  else if (s === 'land') { hint = landing.active ? landing.hint : 'You caught it!'; label = landing.active && stateT > .7 ? 'Skip' : 'Yes!'; c = 'calm'; }
  else if (s === 'lost') { label = '...'; c = 'calm'; }
  H.hint(hint, kind); H.button(label, c); H.act.style.visibility = s === 'hero' || s === 'card' || s === 'menu' || s === 'travel' ? 'hidden' : ''; H.power(s === 'charge' ? power : -1); H.back(s === 'wait' && E.phase === 'approach' && stateT > 1);
  H.bite(s === 'wait' && E.phase === 'strike' ? Math.max(.01, E.window / E.windowMax) : 0); H.drag(s === 'fight' && S.settings.autoDrag === false);
  H.gauge(s === 'fight', E ? E.tension : 0, E ? E.lineOut * FEET : 0, E ? E.stamina : 0, E ? E.danger : null, 'Fish energy'); const st = steerKey || steer; H.steer(s === 'fight' ? Math.sign(st) : 0, E && E.steerGood);
}

// ---------- a robot that can play (for tests and for the little film on the home page) ----------
let rest = 0;
function robot(dt) {
  rest -= dt; const s = game.state;
  if (s === 'ready' && stateT > .5 && !panels.isOpen()) { if (S.candy[S.bait] < 5) S.candy[S.bait] = 20; press(); }
  else if (s === 'charge' && power > (game.botPower || .5)) release();
  else if (s === 'wait') { holding = false; if (E.phase === 'strike' && E.windowMax - E.window > .35) { press(); } }
  else if (s === 'fight') { const up = E.danger === 'jump' || E.fish.airborne; if (up || E.tension > .74) { if (holding) release(); rest = up ? .1 : .3; } else if (!holding && rest <= 0 && E.tension < .5) press(); steer = clamp(-Math.sign(E.fish.vx) * (Math.abs(E.fish.vx) > .8 ? .7 : 0), -1, 1); }
  else if (s === 'card' && stateT > 1.4) { const b = document.querySelector('#modal.show button, #catch.show [data-k]'); if (b) b.click(); }
}

// ---------- round and round ----------
let last = 0, gone = false;
function frame(dt) { dt = Math.min(dt, .05); step(dt); direct(dt * (slow < .9 ? .75 : 1)); if (insetOn() && E && target) directWet(dt * slow); draw(); }
function loop(now) {
  if (gone) return; requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0) return;
  if (document.hidden || ((halted || panels.isOpen()) && game.state !== 'menu' && game.state !== 'card' && game.state !== 'travel')) { sound.update(ms / 1000, { reel: 0, drag: 0, tension: 0, under: false, quiet: true }); return; }
  pace(ms); frame(ms / 1000);
}

// For tests and for tools/record-clips.js.
window.__game = {
  get S() { return S; }, game, get state() { return game.state; }, get encounter() { return E; }, get W() { return W; }, get A() { return A; }, get F() { return F; }, get landing() { return landing; }, get renderer() { return renderer; }, press, release, startGame: start, goSpot, arrive(sec) { arrive = sec ?? ARRIVE; cut(); }, get cam() { return eyeCam; }, step(dt) { frame(dt); }, sim(dt) { step(dt); direct(dt); if (insetOn() && E && target) directWet(dt); }, draw,
  bot(on, o = {}) { game.isBot = !!on; Object.assign(game, o); }, force(o) { forced = o ? { species: typeof o.species === 'string' ? SPECIES_BY_ID[o.species] : o.species, sizeIn: o.sizeIn, keep: o.keep } : null; }, loadInto: State.loadInto, setInput(o) { if (o.steer !== undefined) steer = o.steer; }, get slow() { return slow; }, set swap(v) { swap = v; }, get hook() { return HOOK_BY_ID[S.hook]; },
};
export { game };

boot().catch((e) => { console.error(e); const m = document.createElement('div'); m.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;background:#123a52;color:#fff;font:800 22px system-ui'; m.textContent = 'Oh no! This device could not start the 3D fishing picture. Try closing other tabs and opening the game again.'; document.body.append(m); });
