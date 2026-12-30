// The whole outdoors for Candy Cast: sky, sun, water and scenery for all ten fishing spots, seen from
// above and from below the water. See createWorld at the bottom of this comment for how to use it:
//
//   const W = createWorld(THREE, renderer, scene);
//   W.setSpot('dock');                      // builds the place (and frees the last one)
//   W.setSpot('dock', null, 'canoe');       // the same place, but now you stand in a boat (see world-afloat.js)
//   every frame:
//     W.update(dt, camera);                 // camera = the main above-water camera, already moved
//     renderer.render(scene, camera);
//     W.setUnderwater(true, lureCamera);    // before drawing the lure cam
//     renderer.render(scene, lureCamera);
//     W.setUnderwater(false);               // put things back
import * as THREE from '../lib/three.module.min.js';
import { G, Baker, patchThree } from './world-shaders.js';
import { Sky } from './world-sky.js';
import { Water, NS } from './world-water.js';
import { Fx } from './world-fx.js';
import { SPOTS } from './world-spots.js';
import { placeScene } from './world-places.js';
import { Kit } from './world-kit.js';
import * as Afloat from './world-afloat.js';

export function createWorld(_THREE, renderer, scene) {
  patchThree();
  renderer.toneMapping = THREE.CustomToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  scene.fog = new THREE.FogExp2(0xffffff, 1); // our own haze and water fog hang on this switch

  const B = new Baker(renderer), sky = new Sky(B, scene), water = new Water(B, scene, sky), fx = new Fx(scene, water, sky), kit = new Kit(B);
  const sun = new THREE.DirectionalLight(0xffffff, 3), lamp = new THREE.PointLight(0xffc890, 0, 30, 1.6);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .025; sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 60 });
  scene.add(sun, sun.target, lamp);

  let level = 1, spot = null, S = null, under = false, bag = null, t = 20;
  let flat = []; // flat things lying on the water, which need no mirror picture
  let mir = null, bedRT = null; const mirCam = new THREE.PerspectiveCamera();
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null; // one picture of the sky for reflections, kept for good and repainted per spot
  const pose = { y: 0, pitch: 0, roll: 0, x: 0, z: 0 }, buf = new THREE.Vector2();
  const size = () => level >= 2 ? 2048 : level === 1 ? 1536 : 1024;

  const setG = (i, a, w) => { G[i * 4] = a[0]; G[i * 4 + 1] = a[1]; G[i * 4 + 2] = a[2]; if (w !== undefined) G[i * 4 + 3] = w; };

  function bakeEnv() {
    const es = new THREE.Scene(), old = sky.mesh.parent; es.add(sky.mesh); sky.u.uEnv.value = 1;
    const rt = pmrem.fromScene(es, 0, .1, 10); sky.u.uEnv.value = 0; old.add(sky.mesh);
    if (!envRT) { envRT = rt; W.envMap = rt.texture; scene.environment = rt.texture; return; }
    B.run('uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,vUv); }', { t: { value: rt.texture } }, envRT); rt.dispose();
  }

  // look straight down at the sea bed once and keep the picture: colour, with height in the alpha
  function photographBed(b) {
    const N = b.px || (level ? 1024 : 768), r = b.rect; // rect: x0, z0, width, depth
    if (!bedRT || bedRT.width !== N) { bedRT?.dispose(); bedRT = B.rt(N, N, { half: true, mips: true, depth: true, wrap: THREE.MirroredRepeatWrapping }); bedRT.texture.anisotropy = 4; }
    const cam = new THREE.OrthographicCamera(-r[2] / 2, r[2] / 2, r[3] / 2, -r[3] / 2, .1, 200);
    cam.position.set(r[0] + r[2] / 2, 60, r[1] + r[3] / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const hide = [sky.mesh, water.mesh, fx.snow, fx.rays, bag.above, bag.both, bag.deck], was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); bag.under.visible = true;
    const others = scene.children.filter((o) => o.visible && !o.isLight && !bag.all.includes(o)); others.forEach((o) => { o.visible = false; });
    bag.under.traverse((o) => { if (o.userData.noBed) { o.userData.v = o.visible; o.visible = false; } });
    G[27] = 1; const sh = sun.castShadow; const cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc); renderer.setClearColor(0x000000, b.floor ?? S.floorY);
    renderer.setRenderTarget(bedRT); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    renderer.setClearColor(cc, ca);
    G[27] = 0; bag.under.traverse((o) => { if (o.userData.noBed) o.visible = o.userData.v; }); hide.forEach((o, i) => { o.visible = was[i]; }); others.forEach((o) => { o.visible = true; });
    const u = water.u; u.tBed.value = bedRT.texture; u.uRect.value.set(r[0], r[1] + r[3], 1 / r[2], -1 / r[3]); u.uBedOn.value.set(1, b.see ?? 40, b.caustics ?? .8);
  }

  function free() {
    if (!bag) return; for (const g of bag.all) { scene.remove(g); g.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
    bag.junk.forEach((d) => d.dispose()); bag = null;
  }

  // id: one of the spots in world-spots.js, or any other place in the world if you also give its record.
  // boatId: a boat from the boats-*.js files to stand in, or nothing to stand where the place puts you.
  let place = null, boat = null, bob = null; const boatNight = (s) => !!(s.night || s.sky.night || s.lamp), noRoom = { D: 0, back: (z) => z };
  function setSpot(id, p = null, boatId = null) {
    const afloat = boatId && Afloat.BUILD[boatId] ? boatId : null; boat = null;
    place = SPOTS[id] ? null : p; S = SPOTS[id] || (p && placeScene(p)) || SPOTS.dock; if (afloat) S = Object.assign({}, S, { floorFn: null }); spot = SPOTS[id] || p ? id : 'dock'; W.place = p || { id: spot }; free(); fx.clear();
    const mk = (n) => { const g = new THREE.Group(); g.name = n; scene.add(g); return g; };
    bag = { above: mk('above'), under: mk('under'), both: mk('both'), deck: mk('deck'), junk: [], all: null, tick: [] }; bag.all = [bag.above, bag.under, bag.both, bag.deck];
    kit.begin(bag.junk); let shore = noRoom;
    if (afloat) { boat = Afloat.buildBoat(afloat, { THREE, B, kit, bag, deck: bag.deck, S, water, level }, { seed: ((p && p.seed) | 0) || afloat.length * 7 + 3, night: boatNight(S) }); boat.wide = (z) => Afloat.wide(boat, z); Afloat.addLid(boat, bag.deck, bag.junk); S.standY = boat.standY; if (S.lamp) S.lamp = Object.assign({}, S.lamp, { at: boat.lamp || [-1.1, boat.standY + 1.6, .5] }); }
    bob = boat ? boat.bob : S.bob; pose.set = 0; if (!bob) { bag.deck.position.y = 0; bag.deck.rotation.set(0, 0, 0); }
    W.floorAt = (x, z) => (S.floorFn ? S.floorFn(x, shore.back(z)) : S.floorY); W.standY = S.standY; W.floorY = S.floorY; W.spot = spot; W.boat = boat; W.key = spot + '|' + (afloat || '');
    const s = S.sky, sd = new THREE.Vector3(...s.sun).normalize();
    setG(0, [sd.x, sd.y, sd.z], t); setG(1, S.sunGlow || S.sun, 0); setG(4, S.deep, 0); setG(5, S.k, S.caustics ?? .8); setG(6, S.up, 0); setG(7, [S.dim ?? .5, S.rays ?? 1, S.floorY], 0); setG(9, S.lamp ? S.lamp.at : [0, 0, 0], S.lamp ? 1 : 0); setG(10, S.lamp ? S.lamp.glow : [0, 0, 0], 0);
    const hz = sky.bake(s, size()); // haze takes its colour from the sky it is in front of
    setG(2, hz.side, S.haze ?? .0004); setG(3, hz.sun.map((v, k) => Math.max(0, v - hz.side[k])), S.hazeH ?? 400);
    renderer.toneMappingExposure = S.exposure ?? 1; bakeEnv();
    sun.color.setRGB(...S.sun); sun.intensity = 1; sun.color.multiplyScalar(1); sun.target.position.set(0, S.standY, -.5); { const w = boat ? Math.min(8.5, Math.max(5.5, (boat.back + 2) * .62)) : 5.5, q = sun.shadow.camera; sun.target.position.z = w - 6; if (q.right !== w) { q.left = q.bottom = -w; q.right = q.top = w; q.updateProjectionMatrix(); } } /* long boats need a wider shadow */ sun.position.copy(sd).multiplyScalar(30).add(sun.target.position); if (sd.y < .12) sun.position.y += 3;
    if (S.lamp) { lamp.position.set(...S.lamp.at); lamp.color.setRGB(...S.lamp.color); lamp.intensity = S.lamp.power; lamp.distance = S.lamp.far || 25; } else lamp.intensity = 0;
    water.set(S.water); if (boat) water.setHull(boat, S.water.h); G[34] = S.net ?? 1.25; fx.skyA.set(...S.spray); fx.snowU.uSnow.value.set(...(S.snow || [.01, .5, .5, 0])); fx.rayU.uLen.value = S.rayLen || 14;
    const u = water.u; u.uBedOn.value.set(0, 40, 0); u.tAux.value = water.blank;
    // in a boat, the dock (or whatever the place puts under your feet) is built into a box that we throw away
    const spare = boat ? new THREE.Group() : null, ctx = { THREE, B, kit, bag, above: bag.above, under: bag.under, both: bag.both, deck: spare || bag.deck, S, water, level, floorY: S.floorY, standY: S.standY, afloat: !!boat };
    S.build(ctx);
    if (boat) {
      spare.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); const land = [bag.above, bag.both, bag.under];
      shore = Afloat.makeRoom(boat, S.floorFn, [bag.above, bag.both]); const r0 = ctx.bed ? ctx.bed.rect : [-32, -58, 64, 64]; Afloat.moveShore(shore, land, kit);
      if (shore.D) { if (ctx.aux) Afloat.moveMap(shore, ctx.aux, r0); ctx.wet = [r0[0], r0[1], r0[2], r0[3] + shore.D]; if (ctx.bed) ctx.bed = Object.assign({}, ctx.bed, { rect: ctx.wet }); }
      for (const g of land) g.updateMatrixWorld(true); Afloat.clearHull(boat, shore, land, W.floorAt, kit);
    }
    flat = []; for (const g of [bag.above, bag.deck]) g.traverse((o) => { if (o.userData.noMirror) flat.push(o); });
    bag.above.updateMatrixWorld(true); bag.under.updateMatrixWorld(true);
    if (ctx.bed) photographBed(ctx.bed);
    if (ctx.aux) { u.tAux.value = ctx.aux; const r = ctx.bed ? ctx.bed.rect : ctx.wet || [-32, -58, 64, 64]; u.uRect.value.set(r[0], r[1] + r[3], 1 / r[2], -1 / r[3]); }
    renderer.shadowMap.needsUpdate = true; under = true; setUnderwater(false); 
  }

  function setUnderwater(on, camera) {
    if (camera) { camera.updateMatrixWorld(); water.follow(camera); renderer.getSize(buf); fx.snowU.uPx.value = buf.y * renderer.getPixelRatio() * .8; if (on) { kit.cull(camera, S.seeUnder || 24); if (S.lure && under) lure(camera); } }
    if (on === under) return; under = on; G[7] = on ? 1 : 0; setG(5, on ? (S.kUnder || S.k) : S.k); renderer.toneMappingExposure = (S.exposure ?? 1) * (on ? (S.exposureUnder ?? 1) : 1);
    bag.above.visible = !on; bag.under.visible = on; water.mesh.material = on ? water.bot : water.over; fx.show(on, S);
    if (S.lure) lure(on && camera);
    if (!on && W._cam) water.follow(W._cam);
  }

  // down in the dark the lure camera carries its own torch
  function lure(cam) {
    const L = S.lure; if (cam) { const e = cam.matrixWorld.elements; lamp.position.set(e[12] + e[4] * .5 + e[0] * .5, e[13] + e[5] * .5 + e[1] * .5, e[14] + e[6] * .5 + e[2] * .5); lamp.color.setRGB(L[0], L[1], L[2]); lamp.intensity = L[3]; lamp.distance = 0; lamp.decay = 1.15; G[36] = lamp.position.x; G[37] = lamp.position.y; G[38] = lamp.position.z; }
    else { const q = S.lamp; lamp.position.set(q.at[0], q.at[1] + pose.y, q.at[2]); lamp.color.setRGB(...q.color); lamp.intensity = q.power; lamp.distance = q.far; lamp.decay = 1.6; }
  }

  // draw the upside-down world the water mirrors
  const pl = new THREE.Plane(), v4 = new THREE.Vector4(), q4 = new THREE.Vector4(), v = new THREE.Vector3(), f = new THREE.Vector3(), up = new THREE.Vector3(), nrm = new THREE.Vector3(0, 1, 0);
  function mirror(camera) {
    const u = water.u; if (level < 1 || S.mirror === false) { u.uMir.value = 0; return; }
    renderer.getDrawingBufferSize(buf); const k = level > 1 ? .5 : .36, w = Math.max(64, buf.x * k | 0), h = Math.max(64, buf.y * k | 0);
    if (!mir || mir.width !== w || mir.height !== h) { mir?.dispose(); mir = B.rt(w, h, { half: true, mips: true, depth: true }); mir.texture.anisotropy = 1; u.tMir.value = mir.texture; }
    const e = camera.matrixWorld.elements; v.set(e[12], e[13], e[14]); if (v.y < .05) { u.uMir.value = 0; return; }
    f.set(-e[8], -e[9], -e[10]); up.set(e[4], e[5], e[6]); mirCam.position.set(v.x, -v.y, v.z); mirCam.up.set(up.x, -up.y, up.z); v.set(e[12] + f.x, -(e[13] + f.y), e[14] + f.z); mirCam.lookAt(v); mirCam.updateMatrixWorld(); mirCam.matrixWorldInverse.copy(mirCam.matrixWorld).invert(); mirCam.projectionMatrix.copy(camera.projectionMatrix);
    u.uFov.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    // cut away everything below the water line
    pl.setFromNormalAndCoplanarPoint(nrm, v.set(0, -.02, 0)).applyMatrix4(mirCam.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = mirCam.projectionMatrix, p = P.elements;
    q4.set((Math.sign(v4.x) + p[8]) / p[0], (Math.sign(v4.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); v4.multiplyScalar(2 / v4.dot(q4)); p[2] = v4.x; p[6] = v4.y; p[10] = v4.z + 1; p[14] = v4.w; mirCam.projectionMatrixInverse.copy(P).invert();
    const a = water.mesh.visible, b = sky.mesh.visible, d = fx.drops.mesh.visible, m = fx.mist.mesh.visible, c = fx.crown.mesh.visible; water.mesh.visible = sky.mesh.visible = fx.drops.mesh.visible = fx.mist.mesh.visible = fx.crown.mesh.visible = false;
    for (let i = 0; i < flat.length; i++) flat[i].visible = false;
    const old = renderer.getRenderTarget(), ca = renderer.getClearAlpha(); renderer.setClearAlpha(0); const sb = scene.background; scene.background = null;
    renderer.setRenderTarget(mir); renderer.clear(); renderer.render(scene, mirCam); renderer.setRenderTarget(old); renderer.setClearAlpha(ca); scene.background = sb; u.uMir.value = 1;
    for (let i = 0; i < flat.length; i++) flat[i].visible = true;
    water.mesh.visible = a; sky.mesh.visible = b; fx.drops.mesh.visible = d; fx.mist.mesh.visible = m; fx.crown.mesh.visible = c;
  }

  let shT = 0;
  function update(dt, camera) {
    if (!S) return; t += Math.min(dt || 0, .1); G[3] = t; if (under) setUnderwater(false);
    sky.u.uDrift.value = (t - 20) * (S.drift ?? .0006); fx.update(t, dt); fx.show(false, S);
    // boats ride the swell
    if (bob) { const h = (x, z) => water.height(x, z), b = bob, a = h(0, -1.6), c = h(0, 1.6), l = h(-1.2, 0), r = h(1.2, 0), e = 1 - Math.exp(-(dt || 0) * 2.2);
      const y = (a + c + l + r) / 4 * b.heave, pi = Math.atan2(a - c, 3.2) * b.tip, ro = Math.atan2(r - l, 2.4) * b.tip; if (!pose.set) { pose.y = y; pose.pitch = pi; pose.roll = ro; pose.set = 1; }
      pose.y += (y - pose.y) * e; pose.pitch += (pi - pose.pitch) * e; pose.roll += (ro - pose.roll) * e; bag.deck.position.y = pose.y; bag.deck.rotation.set(pose.pitch, 0, pose.roll);
    } else { pose.y = pose.pitch = pose.roll = 0; }
    for (let i = 0; i < bag.tick.length; i++) bag.tick[i](t, dt);
    if (S.lamp) { G[36] = S.lamp.at[0]; G[37] = S.lamp.at[1] + pose.y; G[38] = S.lamp.at[2]; }
    renderer.shadowMap.needsUpdate = true;
    if (camera) { W._cam = camera; camera.updateMatrixWorld(); water.follow(camera); mirror(camera); }
  }

  // tell the water about up to 8 fish near the top, so they show as dark shapes from above
  function fishShadows(list, n = list.length) {
    const u = water.u; let k = 0; for (let i = 0; i < n && k < NS; i++) { const a = list[i]; if (!a || a.y > .2 || a.y < -9) continue; u.uFish.value[k].set(a.x, a.y, a.z, a.sizeM || .5); u.uFishD.value[k].set(Math.cos(a.yaw || 0), -Math.sin(a.yaw || 0)); k++; } u.uFishes.value = k;
  }

  function quality(l) { if (l === level) return; level = l; fx.dens = [.45, .8, 1][l]; sun.castShadow = l > 0; const N = l > 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== N) { sun.shadow.mapSize.set(N, N); sun.shadow.map?.dispose(); sun.shadow.map = null; } if (spot) setSpot(spot, place, boat && boat.id); }

  const W = { setSpot, update, setUnderwater, quality, fishShadows, boat: null, key: '', clearEye: (eye, see, onlyFree) => Afloat.clearEye(boat, eye, see, pose.y, onlyFree), splash: (x, z, s, o) => fx.splash(x, z, s, o), ripple: (x, z, s) => fx.ripple(x, z, s), trail: (x, y, z, n, vx, vy, vz) => fx.trail(x, y, z, n, vx, vy, vz),
    waterHeight: (x, z) => water.height(x, z), standY: .6, floorY: -5, standPose: pose, envMap: null, spots: Object.keys(SPOTS), spot: null, sun, lamp, sky, water, fx, get time() { return t; }, set time(x) { t = x; } };
  return W;
}
