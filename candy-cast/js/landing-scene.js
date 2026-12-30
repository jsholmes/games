// The landing: the few seconds between winning the fight and holding your fish.
// landing.js says how this fish is landed, landing-gear.js makes the net, and this file acts it out:
//   it comes in -> the net (or a hand) goes under it -> up it comes, dripping -> into your arms.
//
//   const T = createLanding(THREE, { scene, W, A, sound, renderer });
//   T.look()                 measure what you are standing on (once for each place)
//   T.prepare(E, fish, big)  make the net early, while you are still fighting, so nothing stutters
//   T.begin(...)             start.   T.step(dt, pose) before the angler moves, T.late(dt) after.
//   T.done                   true when the fish is in your hands
import * as THREE from '../lib/three.module.min.js';
import { landingFor } from './landing.js';
import { Cords, createNet, createGrip, createMat, fishShape } from './landing-gear.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (a, b, v) => Math.sin(clamp((v - a) / (b - a)) * PI);

export function createLanding(_T, { scene, W, A, sound, renderer }) {
  let spotNow = null, stand = null, plan = null, gear = null, tool = null, mat = null, key = '', u = 0, len = 5, t1 = 1, t2 = 2, t3 = 3, t4 = 4, L = .3, fish = null, shape = null, E = null, os = -1, zs = 0, dy = 0, walkT = 1, clock = 0, fast = 1, dripT = 0, unhook = 9, pulls = 0, half = .1, cutAt = 0, fired = 0, waterY = 0, shotNow = 0, gearDrop = 0, wasUp = 0, billed = false, tipped = false;
  const hands = { R: { w: 0, at: new V3(), along: new V3(0, 1, 0), slope: 0, flat: 0 }, L: { w: 0, at: new V3(), along: new V3(0, 1, 0), slope: 0, flat: 0 } }, feet = { R: { y: 0, z: 0 }, L: { y: 0, z: 0 } }, body = {}, a1 = new V3(), a2 = new V3(), a3 = new V3(), q1 = new Q4(), q2 = new Q4(), m1 = new THREE.Matrix4();
  const S0 = new V3(), P = new V3(), C1 = new V3(), base = new V3(), baseQ = new Q4(), startQ = new Q4(), ringAt = new V3(), ringQ = new Q4(), grip = new V3(), dir = new V3(), yoke = new V3(), mouth = new V3(), shift0 = new V3(), heldAt = new V3(), heldQ = new Q4(), eyeAt = new V3(), hold = new V3(), prevMouth = new V3(), hang = new V3(), slideAt = new V3(), dropFrom = new V3(), dropQ = new Q4(), flatQ = new Q4(), camMid = new V3(), near = new V3(), lineEnd = new V3();
  let lead = null, sTop = .7, sLow = .1; // lead: the thick last bit of line, that you can hold in your hand
  const col = { pos: new V3(), quat: new Q4(), L: 1, turn: 0, shape: null }, still = { beat: .6, amp: .16, turn: 0, mouthOpen: .1, puff: 0, lit: .3, sail: .3, pec: .5, airborne: false };
  const T = { active: false, done: false, big: false, at: new V3(), mouth, lineEnd, lineOn: false, hint: '', get way() { return plan && plan.way; }, get plan() { return plan; }, get stand() { return stand; }, get u() { return u; }, get marks() { return [t1, t2, t3, t4]; }, look, prepare, begin, step, late, shot, photo, skip, clear, settle, get gear() { return gear; } };
  const toW = (x, y, z, out) => out.set(x, y, z).applyMatrix4(A.group.matrixWorld), top = (x, z) => W.waterHeight(x, z);

  // ---------- what are we standing on? ----------
  // Drop a plumb line every 10 cm in front of your toes: that finds the edge, a rail, or a slope into the water.
  function look() {
    if (spotNow === W.key && stand) return stand; spotNow = W.key; const ms = [], box = new THREE.Box3(), strip = new THREE.Box3(new V3(-.1, -3, -3.7), new V3(.1, 6, .3)), ray = new THREE.Raycaster(), h = [];
    const D = W.boat && scene.getObjectByName('deck'), dy0 = D ? D.position.y : 0, rx = D ? D.rotation.x : 0, rz = D ? D.rotation.z : 0; if (D) { D.position.y = 0; D.rotation.set(0, 0, 0); } // hold the boat still while we measure
    for (const n of ['deck', 'above']) { const g = scene.getObjectByName(n); if (!g) continue; g.updateMatrixWorld(true); g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.isSprite || o.userData.lid || !o.geometry || !o.geometry.attributes.position || (o.material && o.material.isShaderMaterial)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (box.intersectsBox(strip)) ms.push(o); }); }
    const lift = D ? 0 : W.standPose.y || 0; for (let i = 0; i <= 36; i++) { ray.set(a1.set(.02, W.standY + 1.5 + lift, .1 - i * .1), a2.set(0, -1, 0)); let hit = ray.intersectObjects(ms, false)[0]; if (!hit) { ray.ray.origin.z -= .035; hit = ray.intersectObjects(ms, false)[0]; } /* not down the gap between two planks */ let y = hit ? hit.point.y - lift : -9; if (D) for (const q of [.034, .067]) { ray.ray.origin.z = .1 - i * .1 - q; const e = ray.intersectObjects(ms, false)[0]; if (e && e.point.y > y + .2) y = e.point.y; } /* a thin rail counts too */ h.push(y); }
    if (D) { D.position.y = dy0; D.rotation.set(rx, 0, rz); D.updateMatrixWorld(true); }
    const zAt = (i) => .1 - i * .1, deck = h[1] > -1 ? h[1] : W.standY, S = stand = { type: 'ledge', high: W.standY, edge: -1.1, r0: 0, r1: 0, rail: 0, h, deck, ground(z) { const i = clamp((.1 - z) / .1, 0, 35.99), k = Math.floor(i); return h[k] < -5 || h[k + 1] < -5 ? h[Math.round(i)] : lerp(h[k], h[k + 1], i - k); } };
    let i = 1; while (i < 36 && h[i] > .03 && h[i] < deck + .26) i++;
    if (h[i] >= deck + .26) { S.type = 'rail'; S.r0 = zAt(i) + .05; S.rail = h[i]; while (i < 36 && h[i] > .3) { S.rail = Math.max(S.rail, h[i]); i++; } S.r1 = S.edge = zAt(i) + .05; S.high = S.rail; return S; }
    S.edge = zAt(i) + .05; const near = h[Math.max(1, i - 2)]; if (!W.boat && near < .30 && h[i] > -1) { S.type = 'bank'; S.high = deck; } else S.high = near;
    return S;
  }

  // ---------- get ready ----------
  function prepare(e, target, big) {
    const k = e.sp.id + e.sizeIn + W.key; if (key === k) return; clear(); key = k; look(); const pl = W.place || { id: W.spot };
    plan = landingFor(e.sp, e.sizeIn, { id: pl.id, kind: pl.kind, stand: stand.type, high: stand.high }); T.big = plan.big = big; L = e.fish.sizeM; shape = fishShape(target); os = A.rodHand === 'R' ? -1 : 1; half = (shape.top ? shape.tall : shape.fat) * L;
    const env = W.envMap; if (plan.net) { const [a, b] = plan.ring; gear = createNet(plan.net, a, b, os, env, stand.type === 'rail' ? 2.3 : stand.type === 'bank' ? 1.15 : 1.75); gear.rope = !!plan.net.rope; gear.group.visible = false; scene.add(gear.group); }
    if (plan.way === 'grip') { tool = createGrip(env); tool.group.visible = false; scene.add(tool.group); }
    if (plan.way === 'slide') { const r = stand, d = W.standY, ix = r.r0, ox = r.r1; mat = createMat([[-.16, ox - .52], [.10, ox - .36], [r.rail * .55, ox - .16], [r.rail - .05, ox - .045], [r.rail + .03, (ix + ox) / 2], [r.rail - .06, ix + .06], [d + .32, ix + .15], [d + .05, ix + .26]], clamp(L * .98, .62, 1.15), env); mat.group.visible = false; scene.add(mat.group); sTop = 0; let hy = -9; for (let i = 0; i <= 60; i++) { mat.curve.getPointAt(i / 60, a1); if (a1.y > hy) { hy = a1.y; sTop = i / 60; } } }
    if (plan.way === 'slide' || plan.way === 'leader' || plan.way === 'bill') { lead = new Cords(2, '#e6f0ea', false); lead.mesh.visible = false; scene.add(lead.mesh); }
    if (!big) A.holdFish(target, L, { puff: e.sp.fight.puff ? 1 : 0, keep: true });
    if (renderer.compile && (gear || tool || mat)) for (const g of [gear, tool, mat]) if (g) { g.group.visible = true; try { renderer.compile(g.group, scene.userData.cam || new THREE.PerspectiveCamera(), scene); } catch (err) { /* it will be made ready when it is first seen */ } g.group.visible = false; }
  }

  function begin(e, target, big, { quick = false } = {}) {
    prepare(e, target, big); E = e; fish = target; T.active = true; T.done = false; T.lineOn = true; u = 0; fired = 0; dripT = 0; gearDrop = 0; wasUp = 0; shotNow = 0; cutAt = 0; fast = quick ? 2.6 : 1; T.skipped = false; len = plan.seconds; pulls = 0; billed = false; near.set(0, 0, 0);
    const w = plan.way; t1 = len * (w === 'swing' || w === 'over' ? .27 : .31); t2 = len * (w === 'drop' || w === 'deep' ? .44 : w === 'cradle' ? .54 : .50); t3 = len * (w === 'swing' ? .74 : .77); t4 = len; if (big) { t2 = len * .58; t3 = len * .8; } unhook = big ? 99 : t3 - .1;
    // where you walk to, and where the fish ends up in the water
    const b = plan.ring[1], net = !!gear; let zp;
    if (stand.type === 'bank') { let z = stand.edge; while (z > -3.4 && stand.ground(z) > (big ? -.28 : -.12)) z -= .05; zp = z - (net && w !== 'cradle' ? .06 : big ? half * .6 : 0); if (w === 'beach' && !big) { zp = stand.edge + .12; } zs = zp + (big ? .62 + half * .5 : w === 'beach' ? .48 : w === 'scoop' ? .68 : net ? .70 : .45); }
    else if (stand.type === 'rail') { zs = stand.r0 + .30; zp = stand.r1 - .30 - (net ? b : half + .04) - (big ? .06 : 0); if (w === 'slide') zp = stand.r1 - .50; }
    else { zs = stand.edge + .40; zp = stand.edge - .20 - (net ? b : half + .06); if (gear && gear.rope && w !== 'cradle') zp = stand.edge - .16 - b; if (w === 'over' || w === 'swing') zp = stand.edge - .35; }
    const zs0 = zs; if (W.boat) while (zs < .04 && W.boat.wide(zs - .1) < .27) zs += .05; // a canoe is too narrow for two boots right at the tip
    tipped = zs - zs0 > .25; // then the fish comes a little further in
    zs = Math.min(.05, zs); dy = stand.type === 'bank' ? stand.ground(zs) - stand.ground(0) : 0; P.set(os * (w === 'swing' || w === 'lip' || w === 'grip' || w === 'glove' ? .12 : w === 'scoop' ? .14 : .03), 0, zp); walkT = clamp(t1 * .85, .5, 1.3);
    if (big) P.x = -L * .16; // so its head is near your hands
    fish.group.getWorldPosition(S0); startQ.copy(fish.group.quaternion); const d = Math.hypot(S0.x - P.x, S0.z - P.z); if (d > 3.4) { S0.x = P.x + (S0.x - P.x) * 3.4 / d; S0.z = P.z + (S0.z - P.z) * 3.4 / d; }
    C1.set(P.x - .7 - L * .7, 0, P.z - .25 - L * .25); ringAt.set(os * .5, W.standY + .5, zs - .55); base.copy(S0); baseQ.copy(startQ); if (gear) { gear.group.visible = false; } if (plan.glove) A.glove(os > 0 ? 'R' : 'L', plan.glove);
    if (w === 'eel' && e.sp.fight.zap) A.glove(os > 0 ? 'R' : 'L', '#1f8a5a'); for (const s of ['R', 'L']) { hands[s].w = 0; hands[s].flat = 0; hands[s].slope = 0; } sound.play('ready');
  }
  const at = (n, time, fn) => { const bit = 1 << n; if (u >= time && !(fired & bit)) { fired |= bit; fn(); } };

  // ---------- the free swim: gliding in, getting tired, rolling on its side ----------
  function floating(outP, outQ) {
    const k = soft(0, t1 * .96, u), i = 1 - k, h = top(P.x, P.z); outP.set(i * i * S0.x + 2 * i * k * C1.x + k * k * P.x, 0, i * i * S0.z + 2 * i * k * C1.z + k * k * P.z); const tx = 2 * i * (C1.x - S0.x) + 2 * k * (P.x - C1.x), tz = 2 * i * (C1.z - S0.z) + 2 * k * (P.z - C1.z), yaw = Math.atan2(-tz, tx) * (1 - k * k);
    const lie = shape.top ? 0 : (T.big ? .55 : plan.way === 'tail' || plan.way === 'beach' ? .5 : 1.12) * soft(t1 * .25, t1 * .95, u), roll = lie + Math.sin(clock * 1.7) * .07; const y = h + (shape.top ? half * .35 : lerp(shape.tall * L * .15, half * .35, clamp(lie))) + Math.sin(clock * 2.3) * .008; outP.y = lerp(Math.min(S0.y, y), y, soft(0, .5, u));
    q1.setFromAxisAngle(Y, yaw); q2.setFromAxisAngle(X, roll); q1.multiply(q2); q2.setFromAxisAngle(Z, T.big ? .05 : .05 * k); q1.multiply(q2); outQ.copy(startQ).slerp(q1, soft(0, .45, u));
  }
  // Where a point on the fish (in fish lengths) is in the world.
  const onFish = (x, y, z, out, p = base, q = baseQ) => out.set(x * L, y * L, z * L).applyQuaternion(q).add(p);

  // ---------- your body ----------
  function posture(pose) {
    const w = plan.way, rail = stand.type === 'rail', bank = stand.type === 'bank', go = soft(.05, walkT, u), up = soft(t2, t3, u), ready = soft(t1 * .35, t1 * .95, u), back = T.big ? 0 : soft(t2 + (t3 - t2) * .15, t3, u), low = ready * (1 - back), air = w === 'swing' || w === 'over', rope = gear && gear.rope;
    // walk to the edge, one foot after the other
    const D = zs, n = Math.abs(D) > .12 ? (Math.abs(D) > .62 ? 4 : 2) : 0, gz = D * go; T.at.set(0, dy * go, gz); const hsFirst = os > 0 ? 'L' : 'R'; for (const s of ['R', 'L']) { const f = feet[s]; f.y = f.z = 0; if (!n) continue; const first = s === hsFirst; let zf = 0; for (let k = 0; k < n; k++) if ((k % 2 === 0) === first) { const a = k / n * .92, b2 = (k + 1) / n * .92 + .08, q = clamp((go - a) / (b2 - a)), to = k >= n - 2 ? D : D * (k + 1.5) / n; zf = lerp(zf, to, q); if (q > 0 && q < 1) f.y = Math.sin(q * PI) * .07; } f.z = zf - gz; }
    let kneel = 0, lean = .05, hz = 0, nod = .18 + .22 * ready, hy = -.02;
    if (rail) { lean = lerp(.06, w === 'slide' ? .42 : .62, low); hz = -.10 * low; hy = -.03 - .03 * low; } else if (air) { lean = lerp(.05, .20, low); hy = -.03; } else if (rope && w !== 'cradle') { lean = .05 + .32 * low; hy = -.03 - .05 * low; } else { kneel = low; lean = lerp(.05, w === 'scoop' ? .80 : w === 'tail' || w === 'beach' ? 1.08 : bank ? .72 : .85, low); if (w === 'cradle') lean = .05 + low * .55; hy = lerp(-.02, -.335, kneel); hz = w === 'tail' || w === 'beach' || w === 'scoop' ? -.10 * low : 0; }
    if (T.big && !rail) { kneel = ready; lean = lerp(.05, bank ? .70 : .88, ready); hy = lerp(-.02, -.335, kneel); }
    body.kneel = kneel; body.hy = hy; body.lean = lean; body.hz = hz; body.nod = nod + lean * .35 * (1 - .3 * up); body.look = clamp(-(P.x) * .5 + os * -.06, -.5, .5); body.yaw = -os * .10 * ready; body.twist = -os * .10 * low; body.side = 0; body.step = 0;
    // the rod: high in the other hand, bent over by the fish. Afterwards it leans against your side.
    const hs = -os, stow = T.big ? 0 : rope ? soft(t1 * .55, t1 * 1.05, u) : soft(t2 + (t3 - t2) * .30, t3 * .97, u); body.stow = stow; body.off = 1; const belly = A.belly;
    body.gx = belly ? hs * .10 : hs * lerp(.19, .27, ready); body.gy = (belly ? .84 : lerp(.98, 1.10, ready)) + hy * .92 - (belly ? 0 : lean * .10); body.gz = belly ? -.16 : lerp(-.24, -.16 - lean * .16, ready); body.pitch = lerp(.95, T.big ? .92 : 1.12, ready); body.ryaw = lerp(A.aimAt(P.x, P.z), -hs * .16, ready); if (air) body.pitch = lerp(.95, 1.30, soft(t1 * .6, t2, u));
    const grab = T.big ? 0 : soft(t3, t3 + (t4 - t3) * .30, u); body.open = grab; pose.mode = 'land'; pose.fast = 9; pose.body = body; pose.hands = hands; pose.feet = n && go < 1 ? feet : null; pose.aim = 0; pose.shake = u < t2 ? .12 : 0; pose.reeling = u < t1 * .7 ? .7 * (1 - go) : 0; pose.lineTo = T.lineOn ? mouth : null; pose.bend = T.lineOn ? (T.big ? .42 : air ? .5 : lerp(.55, .18, soft(t2, t2 + .4, u))) * (1 - stow) : .02; if (grab > .7) pose.lineTo = null;
  }
  const hand = (s, w, slope = 0) => { const h = hands[s]; h.w = w; h.slope = slope; h.flat = 0; return h; };

  // ---------- one moment ----------
  function step(dt, pose) {
    if (!T.active) return; dt *= T.done ? 1 : fast; u += dt; clock += dt; waterY = top(P.x, P.z); posture(pose); A.group.position.x = T.at.x; A.group.updateMatrixWorld(true);
    const me = os > 0 ? 'R' : 'L', it = os > 0 ? 'L' : 'R', w = plan.way, k1 = clamp(u / t1), take = soft(t1, t2, u), up = soft(t2, t3, u); T.hint = plan.words[u < t1 * .92 ? 0 : u < t2 ? 1 : u < t3 ? 2 : 3];
    still.airborne = false; still.puff = plan.habit === 'puff' ? soft(t2, t3 - .2, u) : E.sp.fight.puff ? soft(t2, t3, u) : 0; still.mouthOpen = .08 + .10 * Math.max(0, Math.sin(clock * 3)); still.lit = plan.habit === 'flash' ? .55 + .45 * Math.sin(clock * 7) : plan.lit ? .8 : .35; still.sail = E.sp.fight.lit || E.sp.fight.comb ? .4 + .6 * soft(t2, t3, u) : undefined; still.beat = lerp(2.2, .8, k1); still.amp = lerp(.45, .16, k1); still.turn = Math.sin(clock * 1.9) * .15;
    floating(base, baseQ); habit(dt);
    if (T.big) giant(me, it, take); else if (w === 'swing' || w === 'over' || w === 'lip' || w === 'grip' || w === 'glove') onLine(me, it, w, take, up); else if (w === 'tail' || w === 'beach') byHand(w, take, up); else if (w === 'slide') slide(me, it, take, up); else if (gear.rope) roped(me, it, w, take, up); else netted(me, it, w, take, up);
    // from wherever it is into your two hands
    if (!T.big && w !== 'tail' && w !== 'beach') { if (u < t3) { a1.copy(base); A.group.worldToLocal(a1); shift0.copy(a1).sub(A.held ? A.held.pos : a1); shift0.y = clamp(shift0.y, -.62, .12); shift0.z = clamp(shift0.z, -.30, .05); shift0.x = clamp(shift0.x, -.16, .16); } A.heldShift.copy(shift0).multiplyScalar(1 - soft(t3 + (t4 - t3) * .30, t4, u)); reachIn(1 - soft(t3 + (t4 - t3) * .30, t4, u)); }
    mouthNow(); at(9, unhook, () => { T.lineOn = false; sound.play('unhook'); }); if (u >= t4 && !T.done) { T.done = true; }
    if (T.done && !T.big && gear && u > t4 + 2.5) gear.group.visible = false;
  }
  function mouthNow() { onFish(shape.lip[0], shape.lip[1], 0, mouth, fish.group.position, fish.group.quaternion); }

  // ---------- last habits ----------
  function habit(dt) {
    const h = plan.habit, k = bump(t1 * .55, t1 * 1.02, u), sz = clamp(L * .75, .08, 1.3), go = (n, time, s = 1, name = 'splash') => at(n, time, () => { onFish(-.35, 0, 0, a1); if (T.big || a1.z > -9) { W.splash(a1.x, a1.z, sz * s); W.ripple(a1.x, a1.z, clamp(L, .2, 1.2)); sound.play(name, { size: sz * s }); } });
    if (h === 'thrash') { still.amp += k * 1.0; still.beat += k * 5; still.mouthOpen += k * .6; go(1, t1 * .62); go(2, t1 * .84, .8); } else if (h === 'shake') { still.mouthOpen += k * .9; q1.setFromAxisAngle(Y, Math.sin(u * 26) * .24 * k); baseQ.multiply(q1); still.turn += Math.sin(u * 26 + 1) * .5 * k; go(1, t1 * .66, .8); go(2, t1 * .82, .5); } else if (h === 'gulp') { still.mouthOpen += k; base.y += k * L * .05; at(1, t1 * .66, () => { W.splash(base.x, base.z, sz * .5); sound.play('gulp'); }); } else if (h === 'wriggle') { still.turn = Math.sin(u * 6.5) * .9; still.amp = .8; still.beat = 1.8; go(1, t1 * .8, .5); } else if (h === 'flash') { still.amp += k * .7; still.beat += k * 4; go(1, t1 * .74, .7); } else if (h === 'puff') { at(1, t2 + .15, () => sound.play('puff')); go(2, t1 * .8, .4); } else if (h === 'sing') { at(1, t1 * .7, () => sound.play('grunt')); at(2, t2 + .4, () => sound.play('grunt')); } else if (h === 'sparkle') { go(1, t1 * .8, .5); at(2, t2, () => sound.play('twinkle')); } else if (h === 'splash') go(1, t1 * .74, .7); else if (h === 'flick') go(1, t1 * .8, .45);
    if (u < t1 && Math.random() < dt * 7) W.ripple(base.x, base.z, clamp(L * .8, .12, .9));
  }
  // It flaps a few times when it leaves the water, then goes quiet.
  function flap(k = 1) { const f = (Math.max(0, Math.sin((u - t2) * 7.5)) ** 2) * (1 - soft(t3 - .25, t3 + .3, u)) * k * (plan.habit === 'still' ? .25 : 1); still.beat = 1 + f * 7; still.amp = .10 + f * .75; still.turn += f * Math.sin(u * 23) * .5; if (f > .85 && !wasUp) { wasUp = 1; sound.play('flap', { size: clamp(L, .1, 1.4) }); } if (f < .2) wasUp = 0; return f; }
  function drips(dt, from, many = 1) { dripT -= dt * many * 26; let n = 0; while (dripT < 0 && n++ < 3) { dripT += 1; from(a1); if (a1.y > waterY + .05) W.trail(a1.x, a1.y, a1.z, 1, 0, -.25, 0); } }

  // ---------- a net on a handle ----------
  function netted(me, it, w, take, up) {
    const g = gear, k = g.ring, end = plan.net.shape === 'drop', deep = g.deepFor(L * .47), fall = soft(t3 + .10, t3 + .62, u), rail = stand.type === 'rail', b = g.b, lay = deep - half - .012, f = u > t1 && u < t3 + .3 ? flap() : 0;
    // the path of the ring: beside you, down into the water, under the fish, up, and home
    toW(os * .46, rail ? .98 : .60, rail ? -.62 : -.66, a1); a2.set(P.x, waterY - lay - .05 - half, P.z + (1 - take) * .10); const dip = soft(t1 * .30, t1 * .92, u); ringAt.lerpVectors(a1, a2, dip); ringAt.y += Math.sin(dip * PI) * .10; ringAt.x += os * Math.sin(dip * PI) * .12;
    ringAt.y = lerp(ringAt.y, waterY + .055, soft(t1 + (t2 - t1) * .15, t2, u)); toW(os * .03, rail ? .90 : .74 + lay * .35, rail && !tipped ? Math.min(-.50, stand.r0 - zs - b * .55) : -.36 - b * .82, a3); const high = soft(t2, t2 + (t3 - t2) * .62, u), over = soft(t2 + (t3 - t2) * (rail ? .38 : .10), t3 * .985, u); ringAt.y = lerp(ringAt.y, a3.y + (rail ? .05 : 0) * bump(t2, t3, u), high) - f * .022; ringAt.x = lerp(ringAt.x, a3.x, over); ringAt.z = lerp(ringAt.z, a3.z, over);
    const tilt = lerp(-.55, -.02, soft(t1 * .8, t1 + (t2 - t1) * .8, u)) * dip - .20 * soft(t2, t3, u) + Math.sin(u * 15) * .02 * f; ringQ.setFromAxisAngle(X, tilt); if (end) { q2.setFromAxisAngle(Y, os * -.42); ringQ.premultiply(q2); }
    if (end && u > t1 * .3 && u < t1 && A.miss[me] > .01) { P.x += A.short[me].x * .12; P.z += A.short[me].z * .12; } // the net is short, so guide the fish to where you can reach
    // the hand on the handle slides up towards the ring as it lifts
    k.position.copy(ringAt); k.quaternion.copy(ringQ); yoke.copy(g.joint).applyQuaternion(ringQ).add(ringAt); if (end) toW(os * .40, lerp(.40, .72, up), lerp(-.38, -.24, up), grip); else toW(os * lerp(.24, .28, up), rail ? lerp(.98, .92, up) : lerp(.50, .70, up) + (1 - soft(0, t1 * .5, u)) * .3, rail ? lerp(-.66, -.24, up) : lerp(-.50, -.16, up), grip);
    dir.subVectors(grip, yoke); const far = dir.length(); dir.normalize(); const far2 = lerp(.60, .32, up), reach = end ? far2 : Math.min(far, lerp(far, .16, soft(t2 + .1, t3, u))); grip.copy(yoke).addScaledVector(dir, reach); if (end) { const s = clamp(far - far2, 0, 9); ringAt.addScaledVector(dir, s * (1 - .0)); if (u < t2) ringAt.addScaledVector(dir, -s * dip * .85); k.position.copy(ringAt); yoke.copy(g.joint).applyQuaternion(ringQ).add(ringAt); grip.copy(yoke).addScaledVector(dir, far2); }
    g.stick.position.copy(yoke); g.stick.quaternion.setFromUnitVectors(Y, dir);
    const h = hand(me, soft(t1 * .05, t1 * .35, u) * (1 - soft(t3 + .34, t3 + .50, u))); h.at.copy(grip); h.along.copy(dir).negate(); if (!g.group.visible && u > t1 * .06) { g.group.visible = true; g.reset(); }
    // the other hand takes the far side of the ring once the rod is put down
    const o = hand(it, soft(t2 + (t3 - t2) * .62, t3 * .97, u) * (1 - soft(t3 + .34, t3 + .50, u))); a1.set((end ? -os : -os) * g.a * .78, 0, b * .55).applyQuaternion(ringQ).add(ringAt); o.at.copy(a1); o.along.set(1, 0, os * -.55).applyQuaternion(ringQ);
    // the fish floats until the net lifts it
    const y = ringAt.y - lay * (1 - .10 * f); if (u > t1 * .9) { const inNet = soft(t1 + (t2 - t1) * .45, t2, u); a1.set(0, -lay, 0).applyQuaternion(ringQ).add(ringAt); base.x = lerp(base.x, a1.x, inNet); base.z = lerp(base.z, a1.z, inNet); base.y = Math.max(base.y, y); q1.setFromAxisAngle(X, shape.top ? tilt * .8 : 1.22 + tilt * .6 + f * .12); if (end) { q2.setFromAxisAngle(Y, os * -.42); q1.premultiply(q2); } baseQ.slerp(q1, inNet); still.turn = lerp(still.turn, .62 + still.turn * .4, inNet) ; base.y += Math.max(0, f) * .012; if (plan.habit === 'wriggle') still.turn += Math.sin(u * 7) * .5 * inNet; }
    at(5, t1 * .72, () => { sound.play('dip'); W.splash(ringAt.x, ringAt.z, .22); W.ripple(ringAt.x, ringAt.z, .5); }); at(6, t2 - .12, () => { W.splash(P.x, P.z, clamp(L * .55, .16, .8)); sound.play('netsplash', { size: L }); }); at(7, t2 + .22, () => { W.ripple(P.x, P.z, .8); sound.play('drip'); });
    if (fall > 0) letGo(fall);
  }
  // Your hands are on the fish now, so the net drops beside your boots.
  function letGo(k) { if (!gearDrop) { gearDrop = 1; dropFrom.copy(ringAt); dropQ.copy(gear.stick.quaternion); } const g = gear, fy = A.group.position.y + .03; toW(os * (.46 + g.b), 0, .10, a1); a1.y = fy; const q = k * k; g.ring.position.lerpVectors(dropFrom, a1, k); g.ring.position.y = lerp(dropFrom.y, fy, q); q1.setFromAxisAngle(Z, os * -.03); g.ring.quaternion.copy(ringQ).slerp(q1, k); yoke.copy(g.joint).applyQuaternion(g.ring.quaternion).add(g.ring.position); g.stick.position.copy(yoke); if (!g.rope) { a2.set(os * .12, .0, 1).normalize(); if (plan.net.shape === 'drop') a2.set(os * .9, .02, .4).normalize(); flatQ.setFromUnitVectors(Y, a2); g.stick.quaternion.copy(dropQ).slerp(flatQ, k); } at(12, t3 + .5, () => sound.play('thump')); }

  // ---------- a net or a sling on ropes ----------
  function roped(me, it, w, take, up) {
    const g = gear, sling = w === 'cradle', rail = stand.type === 'rail', b = g.b, deep = g.deepFor(L * .47), lay = deep - half - .012, f = u > t1 && u < t3 + .3 ? flap(sling ? .6 : 1) : 0, deckY = A.group.position.y, safe = (rail ? stand.rail + W.standPose.y : deckY) + (sling ? g.D * .8 : lay) + .10;
    const out = Math.min(P.z, stand.edge - b - .10); toW(0, rail ? .86 : .72, sling ? -.44 : -.42 - b * .35, a3); if (rail && !tipped) a3.z = Math.min(a3.z, (stand.r0 + stand.r1) / 2);
    const drop = soft(t1 * .22, t1 * .92, u), haul = clamp((u - t2) / (t3 - t2) * 1.22), hy = haul * haul * (3 - 2 * haul), pull = hy + .035 * Math.sin(hy * PI * 6) * (1 - hy); a1.set(P.x, safe + .02, out); a2.set(P.x, waterY - lay - half - .06, P.z); ringAt.lerpVectors(a1, a2, drop); ringAt.y = lerp(ringAt.y, waterY + (sling ? .045 : .05), soft(t1, t2, u));
    const rise = Math.max(safe, a3.y); if (stand.type === 'bank') { ringAt.y = lerp(ringAt.y, a3.y, hy); ringAt.z = lerp(ringAt.z, a3.z, hy); } else { ringAt.y = lerp(ringAt.y, rise, clamp(pull * 1.35)); ringAt.z = lerp(ringAt.z, a3.z, soft(.72, 1, haul)); ringAt.y = lerp(ringAt.y, a3.y, soft(.8, 1, haul)); } ringAt.x = lerp(ringAt.x, a3.x, hy); ringAt.y -= f * .02;
    const sway = Math.sin(u * 3.1) * .05 * (hy > 0 && hy < 1 ? 1 : .2); ringQ.setFromAxisAngle(X, sway - .10 * hy); q2.setFromAxisAngle(Z, Math.sin(u * 2.3) * .04 * bump(t2, t3, u)); ringQ.multiply(q2); g.ring.position.copy(ringAt); g.ring.quaternion.copy(ringQ);
    const rel = 1 - soft(t3 + .34, t3 + .50, u), on = soft(t1 * .10, t1 * .45, u) * rel, cyc = haul > 0 && haul < 1 ? hy * 3 : 0, tri = (v) => { v = v - Math.floor(v); return v < .62 ? v / .62 : 1 - (v - .62) / .38; }, z0 = rail ? clamp(stand.r1 - zs + .06, -.58, -.40) : -.46, y0 = rail ? 1.0 : stand.type === 'bank' && sling ? .55 + .45 * up : lerp(.92, 1.0, up);
    if (sling) { // a hand at each end
      for (const s of ['R', 'L']) { const x = s === 'R' ? 1 : -1, h = hand(s, s === it ? on * soft(t1 * .7, t1 * 1.1, u) : on); toW(x * .24, y0 + (tri(cyc + (x > 0 ? .5 : 0)) - .4) * .16 * (cyc ? 1 : 0), z0, h.at); a1.copy(ringAt).addScaledVector(X, x * g.a * .5); h.along.copy(h.at).sub(a1).normalize(); } const r = hands.R, l = hands.L; g.hand.copy(r.at); g.knot.copy(l.at);
      if (hands[it].w < .5) (it === 'R' ? g.hand : g.knot).copy(hands[me].at);
    } else { const h = hand(me, on), o = hand(it, on * soft(t1 * .8, t1 * 1.1, u)); toW(os * .03, y0 - .06 + tri(cyc) * .24 * (cyc ? 1 : .3), z0, h.at); toW(os * .03, y0 + .10 + tri(cyc + .5) * .24 * (cyc ? 1 : .3), z0, o.at); g.knot.set(ringAt.x, ringAt.y + Math.max(.20, g.a * .85), ringAt.z); a1.copy(o.at).sub(g.knot).normalize(); h.along.copy(a1); o.along.copy(a1); if (g.knot.y > h.at.y - .12) { h.at.copy(g.knot).addScaledVector(Y, .10); o.at.copy(g.knot).addScaledVector(Y, .22); } g.hand.copy(o.at); g.tail = .35 + .5 * hy; }
    if (!g.group.visible && u > t1 * .10) { g.group.visible = true; g.reset(); }
    if (u > t1 * .9) { const inNet = soft(t1 + (t2 - t1) * .4, t2, u), y = ringAt.y - (sling ? g.D * .82 - (shape.top ? half : half * 1.25) : lay); base.x = lerp(base.x, ringAt.x, inNet); base.z = lerp(base.z, ringAt.z, inNet); base.y = lerp(base.y, y, inNet); q1.setFromAxisAngle(X, shape.top ? 0 : (sling ? .75 : 1.2) + f * .12); baseQ.slerp(q1, inNet); still.turn = lerp(still.turn, sling ? still.turn * .4 : .6 + still.turn * .3, inNet); }
    at(5, t1 * .84, () => { sound.play('dip'); W.splash(P.x, P.z, .3); W.ripple(P.x, P.z, .7); }); at(6, t2 + .1, () => { W.splash(P.x, P.z, clamp(L * .5, .16, .8)); sound.play('netsplash', { size: L }); }); at(7, t2 + .45, () => sound.play('drip')); at(8, t2 + (t3 - t2) * .5, () => sound.play('drip'));
    const fall = soft(t3 + .10, t3 + .62, u); if (fall > 0) { g.rope = fall < .05; letGo(fall); }
  }

  // ---------- up on the line, or by the lip ----------
  function onLine(me, it, w, take, up) {
    const swing = w === 'swing', over = w === 'over', rail = stand.type === 'rail', bank = stand.type === 'bank', lipX = shape.lip[0], lipY = shape.lip[1], f = u > t1 ? flap(swing ? 1.2 : .7) : 0, len2 = lipX + .5;
    onFish(lipX, lipY, 0, hang); // start from where its mouth is in the water
    // three places for the mouth: just out of the water, in reach, and in front of your tummy
    if (swing || over) { toW(os * .02, .98 + L * (over ? .42 : .30), -.74 - L * .1, a2); if (rail) a2.y = Math.max(a2.y, stand.rail + W.standPose.y + L * 1.05 + .12); } else toW(os * .10, bank ? .30 : rail ? .86 : .22, bank ? -.62 : rail ? -.72 : -.60, a2);
    toW(os * .06, lerp(1.12, 1.04, 0) + L * .14, -.50, a3); if (!swing && !over) a3.y = A.group.position.y + clamp(.80 + L * .42, .8, 1.22);
    const lift = soft(t1 * .96, over || swing ? t2 + .2 : t2, u); a1.copy(hang); a1.lerp(a2, lift); a1.y += Math.sin(lift * PI) * .05; const sw = (swing || over) ? Math.sin((u - t2) * 5.2) * Math.exp(-(u - t2) * 1.7) * (u > t2 - .2 ? 1 : 0) * .16 : 0; a1.z += sw * 1.2 * lift; a1.lerp(a3, up); hang.copy(a1); if (!swing && !over) hang.y = Math.max(hang.y, waterY + .02);
    // hanging: nose up, side to the camera
    const tip = soft(t1 * .98, t1 + (t2 - t1) * .85, u), pitch = tip * (over || swing ? 1.38 : 1.22) * (1 - .22 * up), q = q1.setFromAxisAngle(Z, pitch); q2.setFromAxisAngle(X, sw * 1.6 + (shape.top ? -1.2 : 0) * tip); q.premultiply(q2); q2.setFromAxisAngle(Y, Math.sin(u * 2.2) * .22 * (swing || over ? 1 : .4) * tip * (1 - up)); q.premultiply(q2); baseQ.slerp(q, tip); a2.set(lipX * L, lipY * L, 0).applyQuaternion(baseQ); base.copy(hang).sub(a2); still.pec = .8;
    const rel = 1 - soft(t3 + .34, t3 + .50, u), h = hand(me, soft(over || swing ? t2 - .15 : t1 * .55, over || swing ? t2 + .35 : t2 * .97, u) * rel); void len2; void f;
    if (swing || over) { h.at.copy(hang).addScaledVector(Y, .055 + L * .03); h.along.set(0, 1, 0); if (over) { const o = hand(it, soft(t2 + (t3 - t2) * .55, t3, u) * rel); onFish(-.10, -shape.tall * .8, 0, o.at); o.at.y -= .02; o.along.set(1, .2, 0); } }
    else { // reach down to meet it
      const meet = soft(t1 + (t2 - t1) * .45, t2, u); toW(os * .22, bank ? .30 : .42, -.50, a1); h.at.copy(a1).lerp(hang, meet); if (tool) { h.at.y += lerp(.06, tool.reach, meet); h.along.set(0, 1, 0); tool.group.visible = h.w > .8 && u < t3 + .35; tool.group.position.copy(h.at); tool.group.quaternion.identity(); const k = soft(t3, t3 + .22, u); tool.group.position.y -= k * .3; tool.group.scale.setScalar(Math.max(.01, 1 - k)); // back in your pocket
      } else { h.at.y -= .004; h.along.set(0, 0, 1); a1.set(.75, .35, 0).multiplyScalar(os); h.along.copy(w === 'glove' ? a1.set(.25 * os, .1, 1).normalize() : a1.set(.15 * os, 0, 1).normalize()); }
      const o = hand(it, soft(t2 + (t3 - t2) * .55, t3, u) * rel); onFish(-.06, -shape.tall * .9, 0, o.at); o.at.y -= .012; o.along.set(1, .25, 0).normalize(); }
    at(5, t1 + .12, () => { W.splash(P.x, P.z, clamp(L * .6, .12, .7)); sound.play('splash', { size: clamp(L * .6, .1, .8) }); }); at(6, t2 + .1, () => { W.ripple(P.x, P.z, .5); sound.play('drip'); });
  }

  // ---------- by hand: round the tail and under the tummy, or off the wet sand ----------
  function byHand(w, take, up) {
    const beach = w === 'beach', H = A.held, grab = soft(t1 + (t2 - t1) * .10, t1 + (t2 - t1) * .75, u); if (!H) return;
    if (beach && u > t1 * .4) { const k = soft(t1 * .55, t1 * 1.05, u), gy = stand.ground(P.z) + (shape.top ? half : lerp(half, shape.tall * L, .35)); base.y = Math.max(lerp(base.y, gy, k), gy); at(5, t1 * .55, () => { W.splash(P.x - .3, P.z - .25, .7); W.splash(P.x + .5, P.z - .2, .5); sound.play('wave'); }); q1.setFromAxisAngle(X, shape.top ? 0 : 1.12); baseQ.slerp(q1, k); still.amp *= 1 - k * .5; }
    a1.copy(P); a1.y = beach ? Math.max(waterY, stand.ground(P.z)) + half + .035 : waterY + .015; A.group.worldToLocal(a1); shift0.set(clamp(a1.x - H.pos.x, -.05, .05), a1.y - H.pos.y, a1.z - H.pos.z); A.heldShift.copy(shift0); A.heldShift.y += .10 * (1 - grab); A.heldShift.multiplyScalar(1 - soft(t2, t3 + (t4 - t3) * .35, u)); A.heldShift.y += .05 * bump(t2, t3, u);
    body.open = Math.max(body.open, grab); reachIn(1 - soft(t2, t3, u)); body.stow = Math.max(body.stow, soft(t1 * .5, t1 + (t2 - t1) * .3, u)); const f = u > t1 && u < t3 ? flap(.8) : 0; still.amp *= .5; void f; unhook = t2 + .1;
    at(6, t1 + .1, () => { W.splash(P.x - L * .3, P.z, clamp(L * .5, .2, .8)); sound.play('splash', { size: L * .6 }); }); at(7, t2 + .15, () => { W.splash(P.x, P.z, clamp(L * .4, .15, .6)); sound.play('drip'); W.ripple(P.x, P.z, .8); });
  }

  // If your arms are too short, the line brings the fish the last little bit.
  function reachIn(k) { if (body.open > .6 && u < t3 + .4) { const m = Math.max(A.miss.R, A.miss.L); if (m > .012) { near.addScaledVector(A.short.R, .18).addScaledVector(A.short.L, .18); } } A.heldShift.addScaledVector(near, k); }

  // ---------- over the side of the boat on a wet mat ----------
  function slide(me, it, take, up) {
    mat.group.visible = u > .02 && !T.gone; mat.group.position.y = W.standPose.y; const c = mat.curve, k = soft(t1 * .95, t3, u), s0 = (() => { for (let i = 1; i < 30; i++) if (c.getPointAt(i / 60, a1).y + W.standPose.y > waterY + .04) return i / 60; return .3; })(); sLow = u < t1 * 1.1 ? s0 : Math.max(sLow, u < t2 ? s0 : 0); const s = lerp(sLow, sTop, k * k * (1.6 - .6 * k)); c.getPointAt(clamp(s), slideAt); slideAt.y += mat.group.position.y; c.getTangentAt(clamp(s), a2); const ang = Math.atan2(a2.y, a2.z), on = soft(t1 * .85, t1 + (t2 - t1) * .35, u), f = u > t1 ? flap(1.1) : 0;
    a1.set(0, 0, 0); const ny = Math.cos(ang), nz = -Math.sin(ang), hh = shape.top ? half : half * .92; a1.set(P.x, slideAt.y + Math.abs(ny) * (hh + mat.th) + Math.abs(ang > PI / 2 ? 0 : 0), slideAt.z + nz * (hh + mat.th) * (ny < 0 ? -1 : 1)); a1.y += f * .02; if (tipped) { toW(0, .84, -.44, a3); a1.lerp(a3, soft(t2 + (t3 - t2) * .45, t3 - .28, u)); } /* (a narrow bow: the line swings it in to you) */ base.lerp(a1, on);
    // it lies on its side on the mat, back towards you, and tips over the rail with the slope
    q1.setFromAxisAngle(X, (shape.top ? 0 : PI / 2) - ang + f * .10); baseQ.slerp(q1, on); still.turn = still.turn * .5 + .12; still.lit = Math.max(still.lit, plan.habit === 'flash' ? .6 : 0);
    const rel = 1 - soft(t3 + .34, t3 + .50, u), h = hand(me, soft(t1 * .3, t1 * .9, u) * rel), o = hand(it, soft(t2 + (t3 - t2) * .55, t3, u) * rel); onFish(shape.lip[0], shape.lip[1], 0, a1); toW(os * .20, .86, -.50, a2); a3.subVectors(a2, a1).normalize(); h.at.copy(a1).addScaledVector(a3, Math.min(.5, a2.distanceTo(a1) * .75)); if (h.at.y < stand.rail + .12) h.at.copy(a2); h.along.copy(a3); onFish(-.30, 0, 0, o.at); o.at.z += .05; o.along.set(1, 0, 0);
    at(5, t1 + .05, () => { W.splash(P.x, P.z, clamp(L * .8, .3, 1.2)); sound.play('splash', { size: L }); }); at(6, t2 + .1, () => { sound.play('flap', { size: L }); sound.play('drip'); }); at(7, t3 - .2, () => sound.play('thump')); if (u > t3 + .9) T.gone = 0;
  }

  // ---------- a giant: it never leaves the water ----------
  function giant(me, it, take) {
    const w = plan.way, rail = stand.type === 'rail', bank = stand.type === 'bank', settle2 = soft(t1, t2, u), bill = w === 'bill'; still.beat = .9; still.amp = lerp(still.amp, .13, settle2); still.sail = .75;
    const pitch = lerp(.08, bank ? .05 : shape.top ? .12 : .17, settle2), roll = shape.top ? .32 : lerp(.55, .42, settle2) + Math.sin(clock * 1.1) * .05; q1.setFromAxisAngle(X, roll); q2.setFromAxisAngle(Z, pitch + Math.sin(clock * .8) * .02); q1.premultiply(q2); if (u > t1 * .7) baseQ.slerp(q1, soft(t1 * .7, t1 * 1.1, u)); base.y = waterY + (shape.top ? half * .1 : shape.tall * L * .30) + Math.sin(clock * 1.5) * .015; if (bank) base.y = Math.max(base.y, stand.ground(P.z) + (shape.top ? half : lerp(half, shape.tall * L, .5)));
    const h = hand(me, soft(t1 * .55, t1 * 1.15, u)); hand(it, 0);
    if (gear) { // the long sling floats round it
      const g = gear, k = soft(t1 * .7, t2, u); if (!g.group.visible && u > t1 * .12) { g.group.visible = true; g.reset(); } g.ring.position.set(P.x, waterY + lerp(-.20, .035, k), P.z); q1.setFromAxisAngle(X, Math.sin(clock * 1.2) * .03); g.ring.quaternion.copy(q1); base.y = Math.max(base.y - .02, waterY - g.D * .5); toW(os * .22, rail ? .84 : bank ? .34 : .22, rail ? -.70 : -.62, h.at); a1.set(P.x + L * .16, waterY, P.z); h.along.copy(h.at).sub(a1).normalize(); A.handAt(me, g.hand); g.knot.copy(g.hand); at(5, t1 * .8, () => { W.splash(P.x, P.z, .5); sound.play('dip'); }); }
    else { onFish(shape.lip[0], shape.lip[1], 0, a1); onFish(shape.tip - .07, bill ? lerp(shape.lip[1], 0, .5) : 0, 0, a2); toW(os * .16, rail ? .80 : bank ? .16 : .13, rail ? -.74 : -.62, a3);
      if (bill && a2.distanceTo(a3) < .30) { h.at.copy(a2); h.along.set(1, 0, 0).applyQuaternion(baseQ); billed = true; } else if (bank && !bill) { onFish(.24, shape.top ? half / L : 0, shape.top ? 0 : -shape.fat * .9, a2); a2.y += .02; h.flat = 0; h.at.copy(a2); h.along.set(1, 0, .2).normalize(); billed = true; } else { billed = false; h.at.copy(a3); h.along.copy(a3).sub(a1).normalize(); } }
    at(6, t1 * 1.02, () => { W.splash(P.x - L * .3, P.z, clamp(L * .5, .4, 1.6)); sound.play('splash', { size: L * .7 }); }); at(7, t2 + .2, () => { W.ripple(P.x, P.z, 1.2); sound.play('drip'); }); at(8, t3 + .1, () => { W.splash(P.x - L * .42, P.z, clamp(L * .3, .2, .8)); sound.play('splash', { size: L * .4 }); });
  }

  // ---------- after the angler has moved ----------
  function late(dt) {
    if (!T.active) return; const g = fish.group; g.visible = true; const w = plan.way, hb = T.big ? 0 : w === 'tail' || w === 'beach' ? soft(t1 + (t2 - t1) * .45, t2, u) : soft(t3 + .06, t3 + (t4 - t3) * .50, u); if (hb > 0) { A.placeHeld(g); heldAt.copy(g.position); heldQ.copy(g.quaternion); still.turn *= 1 - hb * .8; still.amp *= 1 - hb * .55; g.position.lerpVectors(base, heldAt, hb); g.quaternion.copy(baseQ).slerp(heldQ, hb); } else { g.position.copy(base); g.quaternion.copy(baseQ); }
    fish.setWet(1); fish.update(dt * fast, still); mouthNow(); lineEnd.copy(mouth); if (lead) { const s = os > 0 ? 'R' : 'L', h = hands[s], on = h.w > .5 && !billed && T.lineOn; lead.mesh.visible = on; if (on) { A.handAt(s, lineEnd); lead.start(); lead.add(lineEnd.x, lineEnd.y, lineEnd.z, mouth.x, mouth.y, mouth.z, .0034); lead.done(clock); } }
    const wet = 1 - soft(t3, t4, u) * .8;
    if (gear && gear.group.visible) { col.pos.copy(g.position); col.quat.copy(g.quaternion); col.L = L; col.turn = fish.uniforms.uTurn.value; col.shape = shape; const fallen = u > t3 + .12; gear.step(Math.min(dt * fast, .05), !fallen && u > t1 * .9 ? col : null, waterY, u > t3 && !T.big ? A.group.position.y : -99); gear.draw(clock); if (u > t2 - .25 && u < t4) drips(dt, (o) => gear.drip(o), wet * (u < t3 ? 1.3 : .5)); }
    if (u > (T.big ? 99 : t2 - .1) && u < t4 + .4) drips(dt, (o) => onFish(Math.random() - .5, -shape.tall * .7, 0, o, g.position, g.quaternion), (gear ? .35 : .8) * wet);
    if (T.big && u > t2 && Math.random() < dt * 1.6) W.ripple(g.position.x + (Math.random() - .5) * L, g.position.z, .5);
  }

  // ---------- the camera: over your shoulder while it comes in, then from out on the water ----------
  function shot(want, tall, aspect) {
    const cut = u > t1 * .74 && shotNow === 0; if (cut) shotNow = 1; const face = A.group.position.y + 1.36 + body.hy - (body.lean || 0) * .16, faceZ = zs - (body.lean || 0) * .30;
    if (shotNow === 0) { want.eye.set(-os * (tall ? .34 : .62), A.group.position.y + (tall ? 2.05 : 1.78), T.at.z + (tall ? 2.2 : 1.45)); want.look.set(lerp(fish.group.position.x, P.x, .5) * (tall ? .3 : 1), Math.max(0, A.group.position.y - .3) * .75, lerp(fish.group.position.z, P.z, .45)); want.fov = tall ? 58 : 50; want.k = 4.2; return false; }
    // everything that must be in the picture: the fish, the net and your face
    const g = fish.group.position, in1 = T.big ? 0 : soft(t3 - .15 - clamp(.45 - L) * 1.6, t4, u) /* sooner for a tiny fish */, wide = Math.max(L, gear ? plan.ring[0] * 2 : 0) * (T.big ? .92 : 1) + .34, lo = Math.min(g.y, lerp(waterY + .45, g.y, soft(t2, t3, u))) - (T.big ? .42 : .13), hi1 = lerp(stand.high < 1.35 ? face + .16 : Math.max(waterY + .75, Math.min(face, (hands[os > 0 ? 'R' : 'L'].w > .3 ? hands[os > 0 ? 'R' : 'L'].at.y : face) + .16)), face + .16, T.big ? soft(t1, t2, u) : stand.type === 'rail' ? 1 : soft(t2 - .1, t2 + (t3 - t2) * .7, u)), hi = hi1 + (hi1 - lo) * .32 /* room for the words at the top */, fov = T.big ? 54 : tall ? 50 : 42, tan = Math.tan(fov * PI / 360), r = Math.max((hi - lo) / 2 / tan, wide / 2 / (tan * aspect)) * 1.04 + (T.big ? half : .15), az = (T.big ? .50 : .60) + .10 * Math.sin(u * .5), el = T.big ? .20 : stand.type === 'rail' ? .26 : .34;
    camMid.set(T.big ? P.x * .55 : lerp(P.x, 0, .5), (lo + hi) / 2, lerp(P.z, faceZ, T.big ? .12 : .45)); want.eye.set(camMid.x - os * Math.sin(az) * Math.cos(el) * r, camMid.y + Math.sin(el) * r, camMid.z - Math.cos(az) * Math.cos(el) * r); want.look.copy(camMid); want.fov = fov; want.k = 5;
   
    if (in1 > 0) { const p = A.holdPoint, a = -.12, r2 = clamp(.62 + L * (tall ? 1.75 : 1.12), .72, 3), up = clamp(L * .55, .12, .36); a1.set(p.x + Math.sin(a) * r2, p.y + .12 + up * .5, p.z - Math.cos(a) * r2); a2.set(p.x, p.y + up * (L > .5 ? .35 : .8), p.z + .1); want.eye.lerp(a1, in1); want.look.lerp(a2, in1); want.fov = lerp(want.fov, 44, in1); want.k = 7; }
    return cut;
  }
  // For giants the photo is taken from here, because the fish stays in the water.
  function photo(cam) { const face = A.group.position.y + 1.36 + (body.hy || 0) - (body.lean || 0) * .16, lo = waterY - .22, hi = face + .16, tan = Math.tan(21 * PI / 180), r = Math.max((hi - lo) / 2 / tan, (L * .92 + .3) / 2 / (tan * 4 / 3)) * 1.05 + half; a1.set(P.x * .55, (lo + hi) / 2, lerp(P.z, zs, .4)); cam.position.set(a1.x - os * .30 * r, a1.y + .30 * r, a1.z - .91 * r); cam.lookAt(a1); cam.fov = 42; }

  function skip() { if (!T.active || T.done || u < .6) return false; u = t4 + .1; T.done = T.skipped = true; T.lineOn = T.big; if (gear && !T.big) gear.group.visible = false; return true; }
  // The fish is held up now: the net and the walk stay as they are, everything else is up to the angler again.
  function settle(pose) { A.heldShift.set(0, 0, 0); pose.body = pose.feet = pose.hands = null; if (tool) tool.group.visible = false; if (lead) lead.mesh.visible = false; for (const s of ['R', 'L']) hands[s].w = 0; T.active = false; T.lineOn = false; A.glove(null, null); }
  // Put everything away again.
  function clear() { key = ''; T.active = T.done = T.big = T.lineOn = false; for (const g of [gear, tool, mat]) if (g) g.dispose(); if (lead) { scene.remove(lead.mesh); lead.geometry.dispose(); } gear = tool = mat = lead = null; plan = null; A.heldShift.set(0, 0, 0); A.glove(null, null); }
  return T;
}
