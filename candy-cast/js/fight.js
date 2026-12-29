// How every fish bites, fights and gets away (or gets caught!).
// No pictures in here: only numbers. The game draws whatever E.fish says.
//
// Everything is in meters and seconds. y = 0 is the top of the water.
// The angler stands near x = 0, z = 0 and looks towards -z.
// Forces are measured against the line: 1 means "the line is about to snap".

const PI = Math.PI, TAU = PI * 2, G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (rate, dt) => 1 - Math.exp(-rate * dt);
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const yawTo = (dx, dz) => Math.atan2(-dz, dx); // the yaw that points a nose along (dx, dz)

// Read a value off a list of [x, y] points, joining the dots.
function curve(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return pts[pts.length - 1][1];
}

// ---------- Size classes ----------
export const CLASSES = ['small', 'medium', 'large', 'giant'];
const CLASS_LB = [2.5, 15, 110];
export function sizeClass(species, sizeIn) {
  const lb = species.weightK * sizeIn * sizeIn * sizeIn;
  for (let i = 0; i < 3; i++) if (lb < CLASS_LB[i]) return CLASSES[i];
  return 'giant';
}
// log10 of the weight in pounds -> how hard it pulls, and how long it can keep going
const PULL = [[-1.5, .3], [-1, .36], [0, .52], [.7, .84], [1.2, .98], [1.8, 1.08], [2.5, 1.16], [3.3, 1.24]];
const TIRE = [[-2, 2.6], [-1, 3.4], [-.2, 5.5], [.4, 13], [1, 23], [1.5, 40], [2, 54], [2.6, 72], [3.3, 84]];

// ---------- Adaptive difficulty ----------
// It watches how you do with each size of fish. Lose a few and the next ones are kinder.
// Win a lot and the big ones get smarter. Small fish are always easy.
const CLASS_MAX = { small: .3, medium: 1, large: 1, giant: 1 };
const LABELS = ['Rookie', 'Deckhand', 'Angler', 'Sharp Hook', 'Captain', 'Sea Master', 'Legend'];
export function createSkill(saved) {
  const S = {};
  const src = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  for (const c of CLASSES) {
    const o = src[c] && typeof src[c] === 'object' ? src[c] : {};
    S[c] = {
      lv: clamp(num(o.lv, .12), 0, CLASS_MAX[c]), wins: Math.floor(clamp(num(o.wins, 0), 0, 1e6)), losses: Math.floor(clamp(num(o.losses, 0), 0, 1e6)),
      streak: Math.floor(clamp(num(o.streak, 0), -20, 20)), // below 0 = losses in a row
    };
  }
  let react = clamp(num(src.react, .7), .2, 2);
  const level = (c) => (S[c] ? clamp(S[c].lv / CLASS_MAX[c], 0, 1) : 0);
  const K = {
    level,
    overall() { const g = (S.medium.lv + S.large.lv + S.giant.lv) / 3, n = S.medium.wins + S.large.wins + S.giant.wins; return clamp(g * Math.min(1, .3 + n / 20), 0, 1); },
    label(c) { const v = c ? level(c) : K.overall(); return LABELS[Math.min(LABELS.length - 1, Math.floor(v * LABELS.length))]; },
    forFish(species, sizeIn) {
      const c = sizeClass(species, sizeIn), o = S[c];
      return makeTuning(c, o.lv, Math.max(0, -o.streak), react);
    },
    record(r) {
      if (!r || !r.species) return;
      const c = r.species.weightK ? sizeClass(r.species, num(r.sizeIn, r.species.min)) : 'small', o = S[c], st = r.stats || {};
      const close = clamp(num(st.close, .7), 0, 1), max = CLASS_MAX[c];
      if (num(st.react, 0) > 0) react = lerp(react, clamp(st.react, .2, 2), .2);
      if (r.result === 'landed' || r.result === true || r.result === 'win') {
        o.wins++; o.streak = o.streak > 0 ? o.streak + 1 : 1;
        // a calm, easy win moves you up faster than a lucky one
        o.lv += (.035 + .05 * (1 - close) + (o.streak > 2 ? .025 : 0)) * max;
      } else {
        o.losses++; o.streak = o.streak < 0 ? o.streak - 1 : -1;
        o.lv -= (r.why === 'missed' ? .04 : .09 + .03 * Math.min(3, -o.streak)) * max;
      }
      o.lv = clamp(o.lv, 0, max); o.streak = clamp(o.streak, -20, 20);
    },
    save() {
      const out = { react: +react.toFixed(2) };
      for (const c of CLASSES) out[c] = { lv: +S[c].lv.toFixed(3), wins: S[c].wins, losses: S[c].losses, streak: S[c].streak };
      return out;
    },
  };
  return K;
}
const HARDEST = { small: 1, medium: 1.75, large: 1.22, giant: 1.1 }; // how much stronger they get when you are a Legend
function makeTuning(cls, d, lost, react) {
  const slow = clamp((react - .5) * .6, 0, .6);        // extra time if you take a moment to react
  const kind = lost < 2 ? 0 : Math.min(1, (lost - 1) / 3); // two losses in a row and it gets kinder, step by step
  return {
    cls, d, kind,
    window: lerp(2.6, 1.35, d) + slow + kind,           // seconds to tap when it bites
    grace: lerp(1.35, .55, d) + slow * .5 + kind * .8,  // seconds at full tension before a snap
    ramp: lerp(2.5, 1.35, d) + slow + kind * 1.2,       // seconds of holding on before the line is in trouble
    warn: lerp(.8, .3, d) + slow * .5 + kind * .3,      // time to let go once it jumps
    str: lerp(.95, HARDEST[cls], d) * (1 - kind * .22),
    spd: lerp(.88, 1.06, d) * (1 - kind * .1),
    stam: lerp(.9, 1.12, d) * (1 - kind * .25),
    busy: lerp(.85, 1.35, d) * (1 - kind * .3),         // more moves, shorter rests
    toss: lerp(.55, 1.25, d) * (1 - kind),              // chance of shaking the hook out
    saver: lost > 4,                                    // after five losses in a row the drag never lets the line snap
    second: d < .5 || kind > 0,                         // does it come back if you miss the bite?
  };
}

// ---------- How fish bite ----------
// taps: how many little touches first. tap: how hard they move the bobber.
// take: what the bobber does. from: how far away it starts its final rush, in body lengths.
const B = (tapsMin, tapsMax, tap, take, rush, o) => Object.assign({ lo: tapsMin, hi: tapsMax, tap, take, rush, special: '', gap: .5 }, o);
export const BITES = {
  peck: B(3, 5, .22, 'dunk', .5, { gap: .3 }),
  tap: B(2, 3, .35, 'dunk', .5),
  tinytap: B(1, 1, .14, 'slide', .5),
  sip: B(1, 2, .18, 'dunk', .3, { gap: .7 }),
  slurp: B(2, 3, .15, 'slide', .2, { gap: .9 }),
  suck: B(1, 2, .15, 'slide', .2, { gap: .8 }),
  crunch: B(1, 3, .45, 'dunk', .4),
  lift: B(1, 2, .15, 'lift', .3, { gap: .6 }),
  run: B(1, 2, .3, 'slide', .5),
  inhale: B(0, 1, .25, 'plunge', .6),
  gulp: B(0, 1, .2, 'plunge', .5),
  bump: B(1, 2, .6, 'plunge', .8, { gap: .9 }),
  slam: B(0, 0, .3, 'plunge', 1),
  chase: B(0, 1, .4, 'plunge', 1, { special: 'chase' }),
  follow: B(0, 0, .3, 'plunge', 1, { special: 'follow' }),
  bill: B(2, 3, .55, 'slide', .8, { special: 'bill', gap: .5 }),
  tailslap: B(1, 1, .9, 'plunge', .8, { special: 'slap', gap: .9 }),
  skyrocket: B(0, 0, .3, 'plunge', 1, { special: 'sky' }),
  leapbite: B(0, 1, .2, 'plunge', .8, { special: 'sky' }),
  lure: B(0, 1, .15, 'dunk', .3, { gap: 1.1 }),
};

const JUMPS = { jump: 1, spin: 1, breach: 1, grey: 1, glide: 1, tail: 1 };
const HARD = { run: 1, dive: 1, cover: 1, plane: 1, charge: 1, jump: 1, spin: 1, breach: 1, grey: 1, tail: 1, circle: .8, shake: .8, thrash: .7, roll: .6, stretch: .8, bounce: .8, glide: .8, zap: .4, sulk: .5, hole: .4, drift: .3, cruise: .25, tired: .06 };
const HINT = {
  run: 'Let it run!', dive: 'It is diving! Let it go!', cover: 'It is racing for the ', plane: 'It turned sideways! Easy now!',
  charge: 'It is coming at you! Reel fast!', circle: 'Big circles! Reel gently!', shake: 'Head shakes! Hold steady!', roll: 'It is rolling in the line!',
  sulk: 'Stuck to the bottom! Hold to pull it up!', thrash: 'Splash! Hold steady!', cruise: 'Reel, reel, reel!', tired: 'It is tired! Bring it in!',
  jump: 'It is jumping! Let go!', grey: 'It is leaping away! Let go!', tail: 'Tail walking! Let go!', hole: 'It is in its hole! Hold to pull it out!',
  drift: 'Reel it in!', stretch: 'So streeetchy!', bounce: 'Boing! Reel it in!', glide: 'It is gliding! Let go!', zap: 'Zzzap! Tingly!',
};

// ---------- One fish, from the first look to the net ----------
export function createEncounter(opt) {
  const s = opt.species, sizeIn = clamp(num(opt.sizeIn, s.min), .5, 400), F = s.fight, rng = opt.rng || Math.random;
  const depth = Math.max(1, Math.abs(num(opt.waterDepth, 6)));
  const tk = opt.tackle || {};
  const tun = Object.assign(makeTuning(sizeClass(s, sizeIn), .12, 0, .7), opt.skill && opt.skill.forFish ? opt.skill.forFish(s, sizeIn) : opt.skill);
  const rnd = (a, b) => a + (b - a) * rng(), pick = (p) => rng() < p, side = () => (rng() < .5 ? -1 : 1);

  // the fish
  const L = sizeIn * .0254, lb = s.weightK * sizeIn ** 3, lw = Math.log10(lb + 1e-4);
  const big = clamp((lw + 1) / 4, 0, 1);              // 0 = tiny, 1 = as heavy as a horse
  const midL = (s.min + s.max) / 2 * .0254;
  const natural = 5.5 * Math.sqrt(L);
  const topV = (F.speed ? F.speed * clamp((L / midL) ** .4, .7, 1.2) : natural) * tun.spd;
  const power = clamp(num(tk.power, 3), .5, 12), lineLb = Math.max(1, num(tk.lineLb, 10)), dragMax = num(tk.dragMax, lineLb * .4);
  const hookHold = clamp(num(tk.hookHold, .4), 0, 1), abrasion = clamp(num(tk.abrasion, .3), 0, 1), lineCap = Math.max(60, num(tk.lineCap, 150));
  const need = 1 + 2.6 * Math.log10(1 + lb);          // how strong your tackle ought to be
  const pull = curve(PULL, lw) * Math.sqrt(F.strength || 1) * tun.str;
  // Tackle that is too weak makes the fight tougher, but never hopeless.
  const match = clamp((need / power) ** .7 * (Math.max(.3, lb ** .62 * 1.1) / lineLb * 1.6) ** .3, .3, 2.2);
  const R = Math.max(.12, pull * match ** .38);       // its hardest pull, where 1 = the strength of your line
  const tau = lerp(.22, .95, big);                    // seconds to get up to speed
  const mass = Math.max(R * tau / Math.max(1.2, topV), .012);
  const tireT = curve(TIRE, lw) * (F.stamina || 1) * tun.stam * clamp(match, .75, 1.35) ** .5 / clamp(.8 + dragMax / lineLb * .5, .85, 1.25);
  const turnMax = lerp(7, 1.9, Math.sqrt(big)), girth = L * .13;
  const floorY = -depth + Math.max(.05, F.flat || s.swim === 'rajiform' ? L * .06 : girth);
  const topY = -Math.max(.05, girth * 1.1), reelBase = clamp(num(tk.reelSpeed, 1.2), .5, 4);
  const runD = (2.5 + 26 * big ** 1.3) * clamp(topV / natural, .6, 1.5);
  const jumper = !!(F.moves.jump || F.moves.grey || F.moves.tail || F.moves.glide);

  const tip = { x: 0, y: 3, z: -2 };
  const setTip = (t) => { if (t) { tip.x = num(t.x, tip.x); tip.y = num(t.y, tip.y); tip.z = num(t.z, tip.z); } };
  setTip(opt.tip);
  const cx = num(opt.cast && opt.cast.x, 0), cz = Math.min(-3, num(opt.cast && opt.cast.z, -15));
  // Where the bait hangs: near the bottom for bottom fish, just under the top for surface fish.
  const lureY = F.bottom ? -depth + Math.min(depth * .4, .35 + L * .1) : -clamp((s.depth[0] + s.depth[1]) * .15, .7, Math.max(.7, depth * .5));

  const fish = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, mode: 'come', beat: 1, amp: .3, airborne: false, mouthOpen: 0, sizeM: L, puff: 0, lit: 0, fin: 0, turn: 0, gill: 0 };
  const E = {
    phase: 'approach', why: null, species: s, sizeIn, weightLb: lb, cls: tun.cls, fish,
    lure: { x: cx, y: -.05, z: cz }, bobber: { x: cx, z: cz, dunk: 0, tilt: 0, slideX: 0, slideZ: 0, lift: 0 },
    tension: 0, tensionLb: 0, stamina: 1, lineOut: Math.hypot(cx - tip.x, tip.y, cz - tip.z), dragging: false, danger: null, hint: 'Shhh... wait for a bite!',
    steerGood: false, shake: 0, distance: 0, events: [], stats: { seconds: 0, jumps: 0, maxRun: 0, topSpeed: 0, close: 0, react: 0, bows: 0 }, step,
  };
  const ev = (type, size, h) => { E.events.push({ type, x: fish.x, y: fish.y, z: fish.z, size: size === undefined ? splash : size, h: h || 0 }); };
  const splash = clamp(.12 + big * 2.6, .1, 3);

  // where it hides
  const cover = { x: 0, y: floorY, z: 0 }, hasCover = !!F.cover;
  // ---------- steering ----------
  let wantYaw = 0, wantPitch = 0, wantRoll = 0, wantV = 0, turnK = 1, burst = 1, rollSpin = 0;
  let yawRate = 0, pitchRate = 0, rollRate = 0, effort = 0, beatPhase = 0;
  let Tn = 0;                        // line tension now
  let clock = 0, lostTime = 0;

  { // Pick where the fish starts: out in the murk, a little further from the shore than the bait.
    const far = F.flat ? rnd(2.5, 4) + L : F.hole ? rnd(4, 6) + L : clamp(2.6 + topV * .75 + L * 2 + rnd(0, 2), 3, 13);
    const a = rnd(-1.15, 1.15) + (pick(.5) ? 0 : side() * .5);
    fish.x = cx + Math.sin(a) * far; fish.z = Math.min(-3 - L, cz - Math.cos(a) * far);
    fish.y = F.bottom ? floorY + (F.flat ? 0 : .1) : clamp(lureY - rnd(0, 1.5), floorY, topY);
    fish.yaw = yawTo(cx - fish.x, cz - fish.z) + rnd(-.5, .5);
    const ca = rnd(-1, 1);
    cover.x = F.hole ? fish.x : cx + Math.sin(ca) * (6 + 6 * big); cover.z = F.hole ? fish.z : Math.min(-4, cz - Math.cos(ca) * (5 + 6 * big));
    if (F.cover === 'mangroves') { cover.x = cx + side() * (8 + 5 * big); cover.z = Math.min(-4, cz - 1); }
  }

  const depthPitch = (y, look) => Math.atan2(y - fish.y, look);
  function aim(tx, ty, tz, v, stop) {
    const dx = tx - fish.x, dy = ty - fish.y, dz = tz - fish.z, h = Math.hypot(dx, dz), d = Math.hypot(h, dy);
    if (h > .02 + L * .1) wantYaw = yawTo(dx, dz);
    wantPitch = clamp(Math.atan2(dy, Math.max(h, L * .6, .15)), -1.1, 1.1);
    const off = Math.abs(wrap(wantYaw - fish.yaw));
    wantV = Math.min(v, stop ? d * 2.6 : v) * (off > 1.3 ? .35 : 1);
    return d;
  }

  // Move the body one tiny step. The nose leads, and the body follows.
  function swim(dt, Fx, Fy, Fz) {
    const f = fish, cp = Math.cos(f.pitch), nx = Math.cos(f.yaw) * cp, ny = Math.sin(f.pitch), nz = -Math.sin(f.yaw) * cp;
    if (!f.airborne) {
      const strong = E.phase === 'fight' ? .42 + .58 * E.stamina : 1, V = topV * strong;
      let along = f.vx * nx + f.vy * ny + f.vz * nz;
      const go = clamp((wantV / V) * Math.abs(wantV / V) + (wantV - along) / V * 2.5, -.25, 1) * burst;
      effort = Math.abs(go);
      const vv = Math.abs(along) / V, dragF = (vv < 1 ? vv * vv : 1 + (vv - 1) * V * .15) * Math.sign(along);
      const lx = f.vx - along * nx, ly = f.vy - along * ny, lz = f.vz - along * nz, lat = Math.hypot(lx, ly, lz);
      const grab = (anchor > 0 ? 7 : 1) * (.3 / tau + R * (.16 + .06 * lat) / mass * .55);
      const aN = R * strong * (go - dragF) / mass, k = Math.min(grab, 40);
      f.vx += (aN * nx - k * lx + Fx / mass) * dt; f.vy += (aN * ny - k * ly + Fy / mass) * dt; f.vz += (aN * nz - k * lz + Fz / mass) * dt;
    } else {
      f.vy -= G * grav * dt; f.vx += Fx / mass * .25 * dt; f.vz += Fz / mass * .25 * dt;
      effort = .8;
    }
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    // soft edges: the bottom, the top, and the shore
    if (f.y < floorY) { f.y = lerp(f.y, floorY, smooth(25, dt)); if (f.vy < 0) f.vy *= 1 - smooth(20, dt); }
    if (!f.airborne && !(rush && f.y > topY - 3)) {
      const top = flail ? 0 : topY;
      if (f.y > top) { f.y = lerp(f.y, top, smooth(9, dt)); if (f.vy > 0) f.vy *= 1 - smooth(12, dt); }
    }
    const edge = -1.2 - L * .3;
    if (f.z > edge) { f.z = lerp(f.z, edge, smooth(4, dt)); if (f.vz > 0) f.vz *= 1 - smooth(10, dt); }
    // turning: never faster than a real body could
    const tm = turnMax * turnK * (f.airborne ? 1.1 : 1), sp = tm * 9;
    const wy = clamp(wrap(wantYaw - f.yaw) * 6, -tm, tm), wp = clamp((wantPitch - f.pitch) * 6, -tm, tm);
    yawRate += clamp(wy - yawRate, -sp * dt, sp * dt); pitchRate += clamp(wp - pitchRate, -sp * dt, sp * dt);
    f.yaw += yawRate * dt; f.pitch = clamp(f.pitch + pitchRate * dt, -1.45, 1.45);
    let wr;
    if (rollSpin) wr = rollSpin;
    else { const lean = f.airborne || roundFish() ? 0 : clamp(-yawRate * .28, -.6, .6); wr = clamp(wrap(wantRoll + lean - f.roll) * 5, -tm, tm); }
    rollRate += clamp(wr - rollRate, -sp * dt, sp * dt); f.roll += rollRate * dt;
    // looks
    const spd = Math.hypot(f.vx, f.vy, f.vz), slowTail = s.swim === 'rajiform' ? .3 : s.swim === 'mola' ? .35 : s.swim === 'anguilliform' || s.swim === 'gymnotiform' ? .55 : 1;
    const wb = clamp((.5 + Math.max(spd, effort * topV * .7) / (L * .75 + .12)) * slowTail, .3, lerp(11, 3.2, Math.sqrt(big)));
    f.beat = lerp(f.beat, wb, smooth(6, dt)); f.amp = lerp(f.amp, clamp(.18 + effort * .8 + (rush ? .2 : 0), .1, 1), smooth(6, dt));
    f.turn = lerp(f.turn, clamp(yawRate / tm, -1, 1), smooth(12, dt));
    return spd;
  }
  const roundFish = () => F.flat || s.swim === 'rajiform';

  // ---------- before the hook ----------
  const style = BITES[s.bite] || BITES.tap;
  const quick = .85 * (F.school ? .65 : 1) * clamp(1.25 - .6 * num(tk.stealth, .3), .6, 1.25);
  let sub = F.flat || F.hole ? 'wait' : 'come', subT = 0, wait = rnd(.7, 1.5) * quick, looks = pick(.2 + .3 * tun.d) ? 1 : 0, orbit = side(), tapsLeft = Math.round(rnd(style.lo, style.hi)), missed = 0, early = 0;
  let anchor = 0, grav = 1, rush = 0, flail = 0;
  const go = (n) => { sub = n; subT = 0; };
  let dunkGoal = 0, kick = 0, slideV = 0, takeYaw = 0;
  const lureStuck = () => { const c = Math.cos(fish.pitch) * L * .48; lureTo(fish.x + Math.cos(fish.yaw) * c, fish.y + Math.sin(fish.pitch) * L * .48, fish.z - Math.sin(fish.yaw) * c); };
  let stick = 0;
  function lureTo(x, y, z) { E.lure.x = lerp(E.lure.x, x, stick); E.lure.y = lerp(E.lure.y, y, stick); E.lure.z = lerp(E.lure.z, z, stick); }

  function before(dt, input) {
    subT += dt; clock += dt;
    const f = fish, lu = E.lure, hurry = clock > 7, cruise = clamp(topV * .3, .5, 2.6) * (F.stamina && F.stamina < .8 ? .7 : 1) + (sub === 'come' ? .5 : 0);
    turnK = .8; burst = 1; wantRoll = 0; anchor = 0; rollSpin = 0;
    f.mode = sub;
    const holding = E.phase === 'strike';
    if (F.comb || F.lit) f.fin = lerp(f.fin, E.phase === 'approach' ? .2 : 1, smooth(4, dt));
    if (!holding) { // the candy sinks, then hangs and sways
      const fall = Math.max(1.3, depth / 2.2) * dt; lu.y += clamp((lureY - lu.y) * smooth(2.5, dt), -fall, fall); lu.x = lerp(lu.x, cx + Math.sin(clock * .9) * .05, smooth(3, dt)); lu.z = lerp(lu.z, cz + Math.cos(clock * .7) * .05, smooth(3, dt));
    }
    // a spot in front of the candy, on the side the fish is on
    const hx = f.x - lu.x, hz = f.z - lu.z, hd = Math.max(.001, Math.hypot(hx, hz)), nd = Math.max(L * .5, .02);
    const noseD = Math.hypot(f.x + Math.cos(f.yaw) * Math.cos(f.pitch) * nd - lu.x, f.y + Math.sin(f.pitch) * nd - lu.y, f.z - Math.sin(f.yaw) * Math.cos(f.pitch) * nd - lu.z);
    const near = (gap, v) => aim(lu.x + hx / hd * (nd + gap), lu.y, lu.z + hz / hd * (nd + gap), v, true);
    const face = () => { if (hd > L * .3) wantYaw = yawTo(-hx, -hz); wantPitch = clamp(depthPitch(lu.y, Math.max(.3, hd)), -.6, .8); };
    const spookD = L * .5 + clamp(.5 + L, .4, 2.2);
    f.lit = lerp(f.lit, F.lit && sub !== 'come' ? .8 : 0, smooth(2, dt));
    let mouth = .06 + .05 * Math.sin(clock * 3);

    if (E.phase === 'approach') {
      E.hint = clock < 2 ? 'Shhh... wait for a bite!' : 'Something is coming...';
      if (sub === 'wait') { // lying on the sand, or peeking out of a hole
        wantV = 0; anchor = F.flat ? 1 : 0; wantPitch = 0; if (subT > .5) face(); if (F.flat) wantPitch = 0;
        if (subT > wait + .8) go('come');
      } else if (sub === 'come') {
        const d = aim(lu.x + hx / hd * spookD, clamp(lu.y, floorY, topY), lu.z + hz / hd * spookD, Math.max(cruise, F.school ? cruise * 1.5 : 0, Math.min(topV * .45, hd * .6, 4)), false);
        if (!F.flat && !F.hole) wantYaw += Math.sin(clock * 1.1) * .25;
        if (d < .6 + L * .5 || subT > 7) go(style.special === 'follow' ? 'follow' : 'look');
      } else if (sub === 'look') { // circle round and have a good look
        const rr = spookD + .2, a = Math.atan2(hz, hx) + orbit * .9;
        aim(lu.x + Math.cos(a) * rr, clamp(lu.y + Math.sin(clock) * .2, floorY, topY), lu.z + Math.sin(a) * rr, cruise, false);
        f.gill = .3;
        if (subT > wait || hurry) { if (looks > 0 && !hurry) { looks--; go('spook'); ev('spook', splash * .3); orbit = -orbit; } else go('ready'); }
      } else if (sub === 'spook') { // hmm, was that safe? dart away, then come back
        wantYaw = yawTo(hx, hz) + orbit * .5; wantPitch = 0; wantV = topV * .5 * clamp(1 - subT, 0, 1); turnK = 1.3;
        if (subT > .9) { wait *= .5; go('come'); }
      } else if (sub === 'follow') { // pike and muskies: right behind the candy, staring
        if (F.fig && subT > 1.2) { const a = (subT - 1.2) * 1.6; aim(lu.x + Math.sin(a) * (1 + L), lu.y, lu.z - .4 - L * .4 + Math.sin(a * 2) * (.5 + L * .4), cruise * 1.3, false); f.mode = 'figure8'; }
        else { near(.35 + L * .25, cruise); face(); }
        if (subT > (F.fig ? 4.6 : 2.2)) go('ready');
      } else { // line up
        const d = near(clamp(.2 + L * style.rush * .5, .15, 2.5), cruise * 1.4); if (d < .5 + L * .2) face();
        if ((d < .25 + L * .35 && Math.abs(wrap(wantYaw - f.yaw)) < .5) || subT > (hurry ? 1 : 2)) { E.phase = 'nibble'; if (hurry) tapsLeft = Math.min(tapsLeft, 1); go(tapsLeft > 0 ? 'back' : 'take'); }
      }
    } else if (E.phase === 'nibble') {
      E.hint = early > 1 ? 'Not yet! Wait for the big pull!' : 'Wait for it...';
      if (input.set && sub !== 'take') { early++; if (early < 3) go('back'); }
      if (sub === 'back') { // drift back and stare, then come in for another touch
        near(.12 + L * .3, cruise); face(); f.gill = .5;
        if (subT > style.gap * (.6 + .5 * looks) + .25) go(tapsLeft > 0 ? 'touch' : 'take');
      } else if (sub === 'touch') {
        const sp = style.special;
        if (sp === 'slap') { // the thresher turns and cracks its tail at the bait
          if (subT < .5) { near(.3, cruise * 2); } else { wantYaw = yawTo(-hx, -hz) + PI * .75 * orbit; wantV = cruise * 2; turnK = 2.2; wantPitch = -.5; }
          if (subT > 1.1) { tapsLeft--; kick = 1; ev('tailslap', splash * .4); go('back'); }
        } else if (sp === 'bill') { // swish, swish with the bill
          near(-.05, topV * .3); face(); wantYaw += Math.sin(subT * 13) * .55; f.lit = lerp(f.lit, 1, smooth(6, dt)); f.mode = 'billswipe';
          if (noseD < .3 + L * .2 && subT > .55 || subT > 1.6) { tapsLeft--; kick = style.tap; ev('nibble', style.tap); go('back'); }
        } else {
          near(-.02, Math.max(cruise, topV * .35)); face(); mouth = .4;
          if (noseD < .06 + L * .12 || subT > 1.4) { tapsLeft--; kick = style.tap; ev('nibble', style.tap); go('back'); }
        }
      } else if (sub === 'take') { // here it comes!
        const v = style.rush >= .8 ? topV * .75 : Math.max(cruise * 1.5, topV * .4);
        const off = Math.abs(wrap(yawTo(-hx, -hz) - f.yaw));
        near(-nd * .1, v); face(); wantV = (off > .5 ? Math.min(v, .5 + L) * .4 : Math.min(v, .8 + noseD * 5)); turnK = 2;
        mouth = clamp(1.3 - noseD / (.15 + L * .5), .1, 1); f.gill = mouth; turnK = 1.3;
        if (noseD < .07 + L * .16 || (subT > 1.6 && noseD < .15 + L * .2) || subT > 5) {
          E.phase = 'strike'; go('held'); stick = 0; takeYaw = f.yaw + orbit * rnd(.7, 1.6); ev('strike', style.take === 'plunge' ? splash : splash * .4);
          E.window = tun.window * (.85 + .4 * num(tk.sensitivity, .3)); E.windowMax = E.window;
          if (style.special === 'sky' && depth > 1) { skyT = 1; }
        }
      }
    } else { // it has the candy! tap now!
      E.window -= dt; E.hint = 'NOW! Tap to set the hook!';
      stick = Math.min(1, stick + dt * 5); lureStuck();
      const away = yawTo(f.x - tip.x, f.z - tip.z);
      wantYaw = subT < .3 ? f.yaw : lerp(0, wrap(away + orbit * .7 - takeYaw), clamp(subT, 0, 1)) + takeYaw;
      wantPitch = clamp(depthPitch(clamp(lureY + (style.take === 'lift' ? .5 : -.3), floorY, topY), 1.2 + L), -.5, .5);
      wantV = style.take === 'slide' || style.take === 'plunge' ? topV * .22 : topV * .12;
      mouth = subT < .25 ? 1 : .15; f.gill = subT < .5 ? 1 : 0;
      if (skyT > 0) skyrocket(dt);
      if (input.set) { E.stats.strikeReact = subT; startFight(); return; }
      if (E.window <= 0) {
        if (tun.second && !missed) { missed = 1; E.phase = 'nibble'; tapsLeft = 1; looks = 1; go('back'); ev('spat', .2); }
        else { finish('escaped', 'missed'); return; }
      }
    }
    f.mouthOpen = lerp(f.mouthOpen, mouth, smooth(14, dt));
    swim(dt, 0, 0, 0);
    if (f.airborne && f.y < topY && f.vy < 0) { f.airborne = false; ev('land', splash); }
    if (F.hole && sub === 'wait') { f.x = lerp(f.x, cover.x, smooth(2, dt)); f.z = lerp(f.z, cover.z, smooth(2, dt)); }

    // the bobber
    const b = E.bobber; kick *= 1 - smooth(5, dt);
    const h = E.phase === 'strike', t = style.take;
    dunkGoal = h ? (t === 'plunge' ? 1 : t === 'dunk' ? .85 : t === 'slide' ? .45 : 0) : clamp(kick * .9, 0, .8);
    b.dunk = lerp(b.dunk, dunkGoal, smooth(h ? 10 : 16, dt)); b.lift = lerp(b.lift, h && t === 'lift' ? 1 : 0, smooth(5, dt));
    b.tilt = lerp(b.tilt, h ? (t === 'lift' ? 1.4 : .6) : Math.sin(clock * 31) * kick * .6 + Math.sin(clock * 1.7) * .05, smooth(12, dt));
    slideV = lerp(slideV, h && t !== 'lift' ? 1 : 0, smooth(3, dt));
    const drag = Math.hypot(lu.x - b.x, lu.z - b.z);
    if (drag > .2 && slideV > .01) { const k = Math.min(1, slideV * dt * 4); b.x += (lu.x - b.x) * k; b.z += (lu.z - b.z) * k; }
    b.slideX = b.x - cx; b.slideZ = b.z - cz;
    if (style.special === 'slap' && kick > .1) lu.x += orbit * kick * dt * 2;
    E.tension = lerp(E.tension, h ? .22 : kick * .1, smooth(8, dt)); E.tensionLb = E.tension * lineLb;
    E.lineOut = Math.hypot(b.x - tip.x, tip.y, b.z - tip.z);
  }
  let skyT = 0;
  function skyrocket(dt) { // king mackerel fly out of the water with the bait
    if (skyT === 1) { rush = 1; wantPitch = 1.15; wantYaw = takeYaw; wantV = Math.max(topV * .6, Math.sqrt(2 * G * (F.jumpH || 1) * .7) * 1.2); burst = 3; turnK = 2;
      if (fish.y > 0 && fish.vy > 1) { fish.airborne = true; grav = 1; skyT = 2; E.stats.jumps++; ev('jump', splash, F.jumpH); } else if (subT > 1.6) { skyT = 0; rush = 0; }
    } else if (skyT === 2) { rush = 0; wantPitch = Math.atan2(fish.vy, 2 + Math.hypot(fish.vx, fish.vz)); if (!fish.airborne) skyT = 0; }
  }

  // ---------- the fight ----------
  let mode = 'cruise', mT = 0, mDur = 1, rest = 1, last = '', last2 = '', dir = 1, stage = 0, hops = 0, hopH = 1, airT = 0, airPull = 0, holdT = 0, line = 0, startLine = 10, slackT = 0, overT = 0, idleT = 0;
  let boatUsed = 0, boatCool = 0, holeP = 0, tossN = 0, runStart = 0, ft = 0, zapT = 0, shakeT = 0, jolt = 0, alarmT = 0, thumpT = 0, opened = false, seen = false, calm = 0, opening = false, holes = 0, jumpYaw = 0, gearV = 1, flankIn = 0, spin = 0;

  function startFight() {
    E.phase = 'fight'; ft = 0; line = Math.hypot(fish.x - tip.x, fish.y - tip.y, fish.z - tip.z) + .15; startLine = line; ev('hooked'); stick = Math.max(stick, .3);
    E.hint = 'Got it! Hold to reel!'; dir = side();
    if (fish.airborne) { mode = 'jump'; stage = 1; mDur = 4; mT = 0; opened = true; hops = 1; jumpYaw = fish.yaw; airT = airPull = 0; E.stats.jumps = Math.max(1, E.stats.jumps); }
    else { rush = 0; begin('cruise', .25); }
  }
  function begin(m, dur) {
    if (m !== 'cruise') { last2 = last; last = m; } mode = m; mT = 0; stage = 0; anchor = 0; rollSpin = 0; rush = 0; flail = 0; burst = 1; thumpT = 0;
    if (pick(.5)) dir = -dir;
    // heading for the middle is safer than swimming off the edge of the world
    if (Math.abs(fish.x) > 3 - fish.z * .22 && (m === 'run' || m === 'plane' || m === 'circle' || JUMPS[m])) dir = Math.sign(fish.x);
    const st = E.stamina, slow = lerp(.75, 1.25, big); mDur = dur;
    if (dur === undefined) {
      if (m === 'run') { mDur = clamp(runD * (.6 + .5 * st) * (opening ? (F.far || 1.25) : 1) / (topV * .7), .7, opening ? 6 : 5); ev('run'); }
      else if (m === 'dive') { mDur = clamp(rnd(1, 1.6) * slow * 1.5, .7, 3.2); ev('dive'); }
      else if (m === 'shake') mDur = rnd(1.1, 2) * slow;
      else if (m === 'circle') mDur = rnd(2.2, 4) * slow;
      else if (m === 'roll') { mDur = rnd(1.4, 2.4) * slow; ev('roll', splash * .5); }
      else if (m === 'sulk') mDur = rnd(3, 5);
      else if (m === 'cover') { mDur = clamp(18 / topV, 2.2, 6); if (!F.hole || holes) { cover.x = clamp(fish.x - dir * rnd(1.5, 4), -22, 22); cover.z = Math.min(-4, fish.z - rnd(.5, 3)); } ev('run'); }
      else if (m === 'charge') { mDur = clamp((dist() - 6) / (topV * .6), .8, 2.2); ev('charge'); }
      else if (m === 'thrash') { mDur = rnd(1.2, 2.2) * slow; }
      else if (m === 'plane') { mDur = rnd(1.6, 2.8); ev('run'); }
      else if (JUMPS[m]) { mDur = 9; hops = m === 'grey' ? 2 + Math.round(rnd(0, 1.2) + st * .8) : m === 'jump' && F.moves.jump >= 5 ? 1 + Math.round(rnd(0, 1.3)) : 1; }
      else if (m === 'drift') mDur = rnd(2, 4);
      else if (m === 'zap') { mDur = 1; ev('zap', 1); zapT = 1; }
      else if (m === 'bounce') mDur = 2.2;
      else if (m === 'stretch') mDur = 3;
      else if (m === 'glide') mDur = 9;
      else mDur = 2;
    }
    if (JUMPS[m]) {
      if (m === 'glide') { hops = 1; }
      const frac = clamp(Math.sqrt(sizeIn / s.max) * 1.1, .6, 1.05);
      hopH = Math.max(.12, (F.jumpH || .5) * (m === 'grey' ? .32 : m === 'tail' ? .3 : rnd(.55, 1)) * (.65 + .35 * st) * frac); if (F.jumpH >= 5 && !stage && pick(.35)) hopH = F.jumpH * frac;
      jumpYaw = yawTo(fish.x - tip.x, fish.z - tip.z) + dir * (m === 'grey' ? rnd(.7, 1.3) : rnd(.4, 1.5)); airT = airPull = 0; spin = m === 'spin' ? 9 * dir : 0;
    }
  }
  const dist = () => Math.hypot(fish.x - tip.x, fish.z - tip.z);
  const bag = [];
  for (const k in F.moves) bag.push(k);
  if (!bag.length) bag.push('run');
  function choose() {
    // a rest after every big move, and longer rests as it gets tired
    opening = false;
    if (HARD[mode] > .3) { rest = rnd(1.2, 2.1) * lerp(1.7, 1, E.stamina) * lerp(.4, 1.7, big) / tun.busy; return begin('cruise', rest); }
    if (!opened) {
      opened = true;
      const o = F.open || (F.bottom ? (F.moves.dive ? 'dive' : 'run') : null);
      if (o === 'easy') return begin('cruise', rnd(3, 5));
      if (o) { opening = !JUMPS[o]; return begin(o); }
    }
    let sum = 0; const deep = fish.y < -9;
    for (const k of bag) sum += weight(k, deep);
    let r = rng() * sum;
    for (const k of bag) { r -= weight(k, deep); if (r <= 0) return begin(k); }
    begin('cruise', 1);
  }
  function weight(k, deep) {
    let w = F.moves[k]; if (k === last) w *= k === 'jump' && w > 4 ? .55 : .25; else if (k === last2) w *= .7;
    if (JUMPS[k] && deep) w *= .15; if (JUMPS[k] && E.stamina < .2) w *= .4;
    if (k === 'charge' && dist() < 14) w = 0; if (k === 'cover' && dist() < 7) w *= .2;
    if (k === 'sulk' && (dist() < 8 || fish.y > floorY + 6)) w = 0;
    if ((k === 'dive' || k === 'sulk') && fish.y < floorY + .3 && k === 'dive') w *= .4;
    if (k === 'circle' && dist() < 12) w *= 1.6;
    return w;
  }

  function think(dt, input, reeling) {
    const f = fish, st = E.stamina, D = Math.max(.01, dist()), away = yawTo(f.x - tip.x, f.z - tip.z), V = topV * (.45 + .55 * st);
    mT += dt; turnK = 1; wantRoll = 0; rollSpin = 0; burst = 1; grav = 1; anchor = 0; flail = 0; rush = 0;
    const cruiseY = F.bottom ? floorY + .3 : jumper ? clamp(-1.2 - L, floorY, topY) : clamp(-depth * .45, Math.max(floorY, -14), topY);
    const level = (y) => { wantPitch = clamp(depthPitch(clamp(y, floorY, topY), 2 + L * 1.5), -.7, .7); };

    if (st <= .1 && (dist() < 9 + L * 2 || lb < 2 || ft > tireT * 1.5) && mode !== 'tired' && !f.airborne && mode !== 'hole') { begin('tired', 99); ev('tired', splash * .4); }
    // It sees you! One last try.
    const seeD = 5 + L * 1.5;
    boatCool -= dt;
    if (D < seeD && st > .16 && boatCool <= 0 && boatUsed < (big > .55 ? 1 + Math.round(tun.busy) : 1) && !f.airborne && !JUMPS[mode] && mode !== 'tired' && ft > 3 && lb > .8) {
      boatUsed++; boatCool = 5; opened = true; opening = false;
      const bm = F.boat || (F.bottom || F.moves.dive >= 4 ? 'dive' : F.moves.jump >= 5 ? 'jump' : F.moves.circle >= 5 ? 'circle' : F.moves.run >= 2 ? 'run' : null);
      if (bm && !(F.stamina < .8)) { begin(bm); ev('surge'); E.surge = 1.6; }
    }
    if (mT > mDur && !f.airborne) { if (mode === 'cover' && hasCover && stage < 1) { stage = 0; } choose(); }

    switch (mode) {
      case 'run': wantYaw = away + dir * .5 + Math.sin(mT * 1.3) * .35 * dir; level(F.bottom ? floorY + .2 : cruiseY); wantV = V * clamp((mDur - mT) * 2, .4, 1); break;
      case 'dive':
        wantYaw = away + dir * .8 * Math.min(1, mT); wantPitch = f.y > floorY + .5 + L * .6 ? -1.2 : depthPitch(floorY + .1, 1.5 + L); wantV = V;
        if (stage === 0 && f.y < floorY + .5) { stage = 1; ev('thump', splash * .5); }
        break;
      case 'shake': case 'zap': { // big slow wags for big fish, buzzing for small ones
        const hz = lerp(4.2, 1.7, big), w = Math.sin(mT * TAU * hz); wantYaw = away + dir * .5 + w * .75; turnK = 1.7; level(F.bottom ? floorY + .4 : f.y - .4); wantV = V * .35;
        shakeT += dt * hz * 2; if (shakeT > 1) { shakeT = 0; jolt = Math.max(jolt, .1 * R); ev('headshake', splash * .5); } break; }
      case 'jump': case 'spin': case 'breach': case 'grey': case 'glide': case 'tail': jump(dt, V, input, reeling); break;
      case 'circle': { // round and round on its side
        const rr = lerp(1.2, 6, big); if (stage === 0) { stage = 1; jumpYaw = away + dir * 1.5; } jumpYaw += dir * dt * V * .55 / rr; wantYaw = jumpYaw; wantRoll = roundFish() ? dir * -.35 : dir * -.6;
        level(F.moves.dive >= 5 ? clamp(f.y - 1, floorY, -2) : cruiseY - .5); wantV = V * .6; break; }
      case 'roll': wantYaw = away + dir * 1.2 + Math.sin(mT * 2) * .4; level(cruiseY); wantV = V * .3; rollSpin = dir * lerp(8, 4, big) * clamp((mDur - mT) * 3, .1, 1); break;
      case 'sulk': // stuck down like a plunger. A steady pull lifts it off
        wantYaw = f.yaw; wantV = 0; if (f.y > floorY + .15) { wantPitch = -.8; wantYaw = away; wantV = V * .7; mT = Math.min(mT, .5); if (ft > tireT * 1.6) mT = mDur; } else { wantPitch = 0; anchor = 1; stage += dt * (Tn > .4 ? 1 : .15); if (stage > 1.6 / (.7 + .5 * tk_pull)) { ev('unstuck', splash * .5); begin('cruise', rest); } }
        break;
      case 'cover': { const d = aim(cover.x, cover.y, cover.z, V, false); if (d < .8 + L * .7 && D > 5) { if (ft > 5) { begin('hole', 99); holeP = .45; holes++; ev('hole', splash * .4); } else begin('cruise', 1); } break; }
      case 'hole': { // tucked in tight: hold to pull it out
        wantV = 0; anchor = 1; wantYaw = away + PI * .85; wantPitch = 0;
        const can = holes > 1 || tun.d > .4, out = reeling > .3 ? 1 : 0;
        holeP += dt * (out ? -(.24 + .16 * abrasion) : (can ? .11 : .05) * (1 - tun.kind * .6));
        if (holeP <= 0) { ev('unstuck', splash * .6); E.stamina = Math.max(0, st - .06); begin('cruise', rest + 1); } else if (holeP >= 1) return finish('escaped', 'rocks');
        break; }
      case 'charge': wantYaw = away + PI + dir * .25; level(cruiseY); wantV = V * .7; break;
      case 'thrash': flail = 1; wantYaw = away + dir + Math.sin(mT * lerp(15, 6, big)) * 1.1; wantPitch = depthPitch(0, 1 + L) * .8 + Math.sin(mT * 9) * .2; wantRoll = Math.sin(mT * 7) * .9; wantV = V * .4; turnK = 1.6;
        if (f.y > -.4 - L * .2) { thumpT += dt; if (thumpT > .28) { thumpT = 0; ev('splash', splash * rnd(.3, .8)); } } break;
      case 'plane': // turns its flat side to the pull and races sideways in a curve
        wantYaw = away + dir * (1.35 + .4 * Math.sin(mT * 1.4)); wantRoll = -dir * .75; level(cruiseY); wantV = V * .95; break;
      case 'drift': wantYaw = away + PI * (reeling > .2 ? 1 : .5) + Math.sin(mT * .9) * .6; level(clamp(f.y, floorY + .1, topY)); wantV = V * .15; break;
      case 'bounce': wantYaw = away + dir * .6; level(cruiseY + Math.sin(mT * 6) * .5); wantV = V * Math.max(-.2, Math.sin(mT * 5.7)); turnK = 1.4; break;
      case 'stretch': if (mT < 2) { wantYaw = away + dir * .3; wantV = V * .8; } else { wantYaw = away + PI; wantV = V * .5; } level(cruiseY); break;
      case 'tired': { // worn out, lying on its side
        const flop = Math.sin(mT * 1.7) > .8 ? 1 : 0; wantYaw = away + PI + Math.sin(mT * 1.1) * .35; wantRoll = roundFish() ? 0 : dir * (1.35 - flop * .5); level(topY + .02); wantV = V * (.05 + flop * .12); turnK = .6; break; }
      default: { // cruise: the line leads its head around, so it comes in zigzagging
        const w = Math.sin(ft * lerp(1.7, .8, big) + dir) * (.35 + .6 * st);
        if (reeling > .2) { wantYaw = away + PI + w; wantV = Math.min(V * .2, gearV * .4); } else { wantYaw = away + dir * .9 + w * .5; wantV = V * .25; }
        level(st < .35 || (D < 7 && ft > 4) ? topY : cruiseY); }
    }
  }

  // Keep the fight where you can see it: far out to one side, it bends back to the middle.
  function stayInView() {
    const lim = 4 - fish.z * .3, past = Math.abs(fish.x) - lim;
    if (past > 0 && Math.cos(wantYaw) * fish.x > 0) wantYaw += wrap(PI / 2 + Math.sign(fish.x) * .5 - wantYaw) * Math.min(1, past / 5);
  }

  function jump(dt, V, input, reeling) {
    const f = fish, up = Math.sqrt(2 * G * hopH);
    if (stage === 0) { // rush for the top
      rush = 1; flail = 1; turnK = 1.7; burst = 3.2; wantYaw = jumpYaw;
      wantPitch = mode === 'grey' ? .6 : mode === 'glide' ? .45 : mode === 'breach' || hopH > 3 ? 1.25 : 1.05;
      wantV = Math.max(f.y < -2.5 ? V * .7 : 0, up / Math.sin(wantPitch) * 1.04 + .25);
      if (f.y > -1.5 && f.vy > up * 1.03) f.vy = lerp(f.vy, up * 1.03, smooth(14, dt)); // just enough to jump as high as it wants
      if (f.y > -.02 && f.vy > .5) {
        f.airborne = true; stage = 1; airT = airPull = 0; E.stats.jumps++; hops--; flankIn = pick(.5) && mode !== 'glide' ? 1 : 0; ev('jump', splash, hopH); E.stamina = Math.max(.02, E.stamina - .55 / tireT);
      } else if (mT > 2.6 + depth * .06) begin('thrash', 1.2);
    } else if (stage === 1) {
      airT += dt; if (reeling > .3 && !input.bow) airPull += dt;
      const hv = Math.hypot(f.vx, f.vz), q = lerp(17, 7, big);
      if (mode === 'glide') { // wings out!
        grav = airT < 2.2 ? (f.vy > 0 ? .9 : 0) : .6; if (airT < 2.2) f.vy = lerp(f.vy, f.vy > 0 ? f.vy : -.3, smooth(3, dt)); wantPitch = .08; wantRoll = Math.sin(airT * 3) * .15;
      } else if (mode === 'tail') { // standing up and dancing on its tail
        const T = .9 + 1.3 * E.stamina; turnK = 1.4;
        if (airT < T) {
          grav = 0; const yT = L * .3 + Math.abs(Math.sin(airT * 5)) * L * .16; f.vy += ((yT - f.y) * 40 - f.vy * 8) * dt; wantPitch = 1.2 + Math.sin(airT * 8) * .15; wantYaw = jumpYaw + Math.sin(airT * q) * .5; wantRoll = Math.sin(airT * 6) * .35;
          const sp = clamp(V * .35, 1.5, 5); f.vx = lerp(f.vx, Math.cos(jumpYaw) * sp, smooth(3, dt)); f.vz = lerp(f.vz, -Math.sin(jumpYaw) * sp, smooth(3, dt));
          thumpT += dt; if (thumpT > .16) { thumpT = 0; ev('splash', splash * .45); }
        } else { wantPitch = -.1; wantRoll = dir * 1.3; }
      } else {
        const climb = Math.atan2(f.vy, Math.max(.8, hv));
        wantPitch = climb + (f.vy > 0 ? .2 : flankIn ? .35 : -.1); turnK = 1.5;
        wantYaw = jumpYaw + (mode === 'grey' ? 0 : Math.sin(airT * q) * .8);           // shake that head!
        wantRoll = flankIn && f.vy < 0 ? dir * 1.35 : Math.sin(airT * q * .7) * .45; if (spin) rollSpin = spin;
        if (F.rattle) { thumpT += dt; if (thumpT > .18) { thumpT = 0; ev('rattle', .6); } f.gill = Math.abs(Math.sin(airT * 16)); }
      }
      f.mouthOpen = lerp(f.mouthOpen, .7, smooth(10, dt));
      if (f.y < -.03 && f.vy < 0) { // splash!
        f.airborne = false; spin = 0; ev('land', splash * (flankIn ? 1.25 : 1), hopH); f.vy *= .5;
        const long = Math.max(.12, airT), late = tun.warn + .1, bad = clamp((airPull - late * .5) / (long * .6 + .15), 0, 1);
        if (airPull < long * .45) { E.stats.bows++; ev('bow', .5); E.stamina = Math.max(.02, E.stamina - .4 / tireT); }
        else if (bad > 0) {
          jolt = Math.max(jolt, (tun.saver ? .02 : .3) * bad); tossN++;
          if (ft > 6 && rng() < bad * tun.toss * .2 * R * (1.25 - hookHold * .7) / (1 + tossN * .25)) return finish('escaped', 'threw');
        }
        if (hops > 0) { stage = 0; mT = 0; hopH *= rnd(.75, 1); if (mode !== 'grey') jumpYaw += dir * rnd(.4, 1.3); else jumpYaw += dir * rnd(0, .35); airT = airPull = 0; }
        else begin('cruise', (rest = rnd(1, 1.8) / tun.busy * lerp(.7, 1.3, big)));
      }
    }
  }
  const tk_pull = clamp(power / need, .5, 1.5);

  function fight(dt, input) {
    ft += dt; const f = fish, D = dist(), reeling = clamp(num(input.reel, 0), 0, 1), bow = !!input.bow;
    E.stats.seconds = ft;
    think(dt, input, reeling);
    if (E.phase !== 'fight') return;
    if (mode !== 'hole' && mode !== 'sulk') stayInView();
    // ----- the line -----
    const nd = L * .48, cp = Math.cos(f.pitch), mx = f.x + Math.cos(f.yaw) * cp * nd - tip.x, my = f.y + Math.sin(f.pitch) * nd - tip.y, mz = f.z - Math.sin(f.yaw) * cp * nd - tip.z;
    const d = Math.max(.05, Math.hypot(mx, my, mz)), give = 1.5 + clamp(num(tk.stretch, .3), 0, 1) * Math.min(d, 60) * .05 + (F.moves.stretch || F.moves.bounce ? 2 : 0);
    const kk = 1 / give;
    const held = reeling > .15 && !bow;
    // The drag lets line slip out. Holding the button clamps down on it, harder and harder.
    const load = Tn > .5 ? 1 : -.8;
    holdT = held ? clamp(holdT + dt * (load > 0 ? 1 : -.5), 0, tun.ramp * 1.6) : Math.max(0, holdT - dt * 4);
    const setDrag = input.drag === undefined || input.drag === null ? .5 : clamp(num(input.drag, .5), 0, 1), dk = .7 + .6 * setDrag;
    let thr = held ? Math.min(lerp(.62, 1.14, clamp(holdT / tun.ramp, 0, 1)) * dk, tun.saver ? .97 : 9) : (bow ? .12 : .3) * dk;
    if (mode === 'sulk' || mode === 'hole' || mode === 'tired') thr = Math.min(thr, .86);
    if (ft < 5) thr = Math.min(thr, .96);
    if (opening) thr = Math.min(thr, .5); // nobody stops that first run: listen to the reel sing!
    if (f.airborne && !held) thr = Math.min(thr, .12);
    // The reel. When little time is left, it winds in bigger loops, so a far cast never drags on.
    const wantGear = clamp(Math.max(line, startLine * .8) / Math.max(lerp(2.6, 8, big), tireT * .8 - ft), Math.max(reelBase * 1.1, mode === 'tired' ? 3.6 : 0), Math.max(reelBase * 1.4, lb < 1 ? 6 : 4.4) * (1 + clamp(ft / tireT - 1.1, 0, 1))); gearV = lerp(gearV, wantGear, smooth(1.5, dt));
    const before2 = line;
    if (held) line -= gearV * reeling * Math.max(0, 1 - Tn / thr) * dt * (f.airborne ? .3 : 1);
    else if (mode === 'charge' || Tn < .02) { /* loose line stays loose */ }
    line = Math.max(line, 1);
    let T = (d - line) * kk;
    if (T > thr) { line = d - thr / kk; T = thr; }
    const out = (line - before2) / dt; calm = lerp(calm, out, smooth(8, dt));
    const wasDrag = E.dragging; E.dragging = calm > .5 || (wasDrag && calm > .15);
    if (E.dragging && !wasDrag) runStart = line; if (E.dragging) E.stats.maxRun = Math.max(E.stats.maxRun, line - runStart);
    T = Math.max(0, T); Tn = T;
    jolt *= 1 - smooth(7, dt);
    const ux = -mx / d, uy = -my / d, uz = -mz / d;
    // Swing the rod against its run and it has to work much harder.
    const steer = clamp(num(input.steer, 0), -1, 1), sideV = f.vx * -uz + f.vz * ux; // + means it is going to our right
    E.steerGood = Math.abs(steer) > .2 && Math.abs(sideV) > .5 && steer * sideV < 0;
    const sf = steer * T * .35;
    const spd = swim(dt, T * ux + sf * -uz, T * uy * (f.airborne ? 0 : .8), T * uz + sf * ux);
    if (T > .15 && !f.airborne && mode !== 'hole') yawRate += clamp(wrap(yawTo(ux, uz) - f.yaw), -1, 1) * T * (1.2 - E.stamina) * 2.2 * dt; // the line turns its head
    if (HARD[mode] >= .3) E.stats.topSpeed = Math.max(E.stats.topSpeed, Math.min(spd, topV * 1.05)); // its own speed, not the reel's

    // ----- how tired is it? -----
    const work = .32 + .55 * effort * (HARD[mode] || .3) + .95 * Math.min(1, T) + (E.steerGood ? .45 * Math.abs(steer) : 0) + (ft > tireT * 1.5 ? .8 : 0);
    const lazy = !held && T < .1 ? .35 : 1;
    // far from you, it always keeps a little fight for later
    const floor = D < 9 + L * 2 || lb < 2 || ft > tireT * 1.5 ? (boatUsed || lb < .8 || ft > tireT * 1.5 ? 0 : Math.min(E.stamina, .2)) : Math.min(E.stamina, .2 + .2 * clamp((D - 9) / 25, 0, 1));
    E.stamina = clamp(E.stamina - work * lazy * dt / tireT, floor, 1);

    // ----- what the player sees and feels -----
    const show = clamp(T + jolt, 0, 1); E.tension = lerp(E.tension, show, smooth(show > E.tension ? 22 : 9, dt)); if (show >= .995 && E.tension > .97) E.tension = 1;
    E.tensionLb = E.tension * lineLb; E.lineOut = line; E.distance = D;
    E.stats.close = Math.max(E.stats.close, E.tension);
    zapT = Math.max(0, zapT - dt); E.shake = zapT > 0 ? .5 + .5 * Math.abs(Math.sin(ft * 40)) : 0; E.surge = Math.max(0, (E.surge || 0) - dt);
    const over = E.tension > .78;
    if (over && held) { alarmT += dt; } else { if (alarmT > .15 && !held) E.stats.react = E.stats.react ? lerp(E.stats.react, alarmT, .4) : alarmT; alarmT = 0; }
    f.mode = mode; f.lit = lerp(f.lit, F.lit ? (mode === 'tired' ? .35 : HARD[mode] > .5 ? 1 : .6) : 0, smooth(3, dt));
    if (F.puff) { if (!seen && (D < 7 || E.stamina < .4) && f.y > -2.5) { seen = true; ev('puff', .6); } f.puff = lerp(f.puff, seen ? 1 : 0, smooth(2.2, dt)); }
    if (F.comb || F.lit) f.fin = lerp(f.fin, mode === 'tired' ? .2 : HARD[mode] > .5 ? 1 : .5, smooth(4, dt));
    if (F.grunt) { thumpT += dt; if (thumpT > 1.4) { thumpT = 0; ev('grunt', .5); } }
    if (!f.airborne) { f.mouthOpen = lerp(f.mouthOpen, mode === 'shake' ? .5 + .3 * Math.sin(ft * 9) : mode === 'tired' ? .3 + .2 * Math.sin(ft * 2.5) : .18, smooth(8, dt)); f.gill = lerp(f.gill, mode === 'tired' ? .5 : .2, smooth(4, dt)); }
    stick = Math.min(1, stick + dt * 3); lureStuck();
    const b = E.bobber; b.dunk = lerp(b.dunk, f.y > -.6 ? .3 : 1, smooth(5, dt)); b.x = E.lure.x + ux * Math.min(1.2, d * .3); b.z = E.lure.z + uz * Math.min(1.2, d * .3); b.slideX = b.x - cx; b.slideZ = b.z - cz; b.lift = 0; b.tilt = lerp(b.tilt, .9, smooth(4, dt));
    if (F.air && f.y > -.4 && mode === 'cruise' && thumpT < .5) { thumpT += dt; if (thumpT >= .5) ev('gulp', .5); }

    // ----- ways to lose -----
    const safe = ft < 6;
    overT = E.tension >= 1 && !safe ? overT + dt : Math.max(0, overT - dt * 2);
    slackT = T < .01 && !f.airborne && mode !== 'tired' ? slackT + dt : Math.max(0, slackT - dt * 3);
    idleT = held ? 0 : idleT + dt;
    E.danger = overT > 0 || E.tension > .82 ? 'snap' : rushing() || f.airborne ? 'jump' : line > lineCap * .8 ? 'spool' : mode === 'hole' ? 'rocks' : mode === 'cover' ? 'cover' : slackT > 2.5 || idleT > 9 ? 'slack' : null;
    E.hint = E.danger === 'snap' ? 'Too tight! Let go!' : E.danger === 'jump' ? HINT[mode] || HINT.jump : E.danger === 'spool' ? 'Your line is running out! Reel!' : mode === 'cover' ? HINT.cover + F.cover + '!' : E.danger === 'slack' ? 'The line is loose! Reel!'
      : ft < 1.2 ? 'Got it! Hold to reel!' : E.surge > 0 ? 'It saw you! Here it goes again!' : HINT[mode] || HINT.jump;
    if (overT > tun.grace) return finish('escaped', 'snapped');
    if (!safe && (slackT > lerp(9, 5, tun.d) + tun.kind * 4 || idleT > 16)) return finish('escaped', 'threw');
    if (!safe && line > lineCap) return finish('escaped', 'spooled');
    // ----- in the net! -----
    const reach = 1.8 + L * .55;
    if (!f.airborne && D < reach + 1 && f.y > -.9 - L * .15 && ft > 1.5 && (E.stamina < .3 || lb < .8 || (big < .5 && boatCool <= 0))) finish('landed');
    if (ft > tireT * 1.15) E.stamina = Math.max(0, E.stamina - dt * .03);
  }
  const rushing = () => JUMPS[mode] && stage === 0;

  function finish(phase, why) {
    E.phase = phase; E.why = why || null; lostTime = 0; ev(phase); E.dragging = false; E.danger = null;
    E.hint = phase === 'landed' ? 'You caught it!' : why === 'missed' ? 'It swam away! Tap faster next time!' : why === 'snapped' ? 'Snap! Let go when it pulls hard!' : why === 'threw' ? 'It shook the hook out!' : why === 'spooled' ? 'It took all your line!' : 'It got away in the ' + (F.cover || 'rocks') + '!';
  }
  function after(dt) { // swims off home, or waits by the net
    lostTime += dt; const f = fish; anchor = 0; rollSpin = 0; rush = 0; flail = 0; burst = 1; grav = 1;
    if (E.phase === 'landed') { wantV = 0; wantYaw = f.yaw; wantPitch = 0; wantRoll = roundFish() ? 0 : dir * 1.2; f.mode = 'landed'; }
    else { wantYaw = yawTo(f.x - tip.x, f.z - tip.z) + orbit * .4; wantPitch = f.y > floorY + .5 ? -.45 : 0; wantV = topV * .6; wantRoll = 0; turnK = 1.2; f.mode = 'flee'; f.puff = lerp(f.puff, 0, smooth(1, dt)); }
    if (f.airborne && f.y < 0 && f.vy < 0) { f.airborne = false; ev('land'); }
    f.mouthOpen = lerp(f.mouthOpen, .1, smooth(4, dt)); f.lit = lerp(f.lit, 0, smooth(1, dt));
    if (E.phase === 'escaped' && f.airborne) wantPitch = clamp(Math.atan2(f.vy, 2), -1.2, 1.2);
    swim(dt, 0, 0, 0); E.tension = lerp(E.tension, 0, smooth(6, dt)); E.tensionLb = E.tension * lineLb;
  }

  const noInput = { reel: 0, steer: 0 };
  const sub1 = { reel: 0, steer: 0, bow: false, drag: undefined, set: false };
  function step(dt, input) {
    E.events.length = 0; input = input || noInput; setTip(input.tip);
    dt = clamp(num(dt, 0), 0, .1); if (dt <= 0) return E;
    const n = Math.ceil(dt * 120), h = dt / n;
    sub1.reel = input.reel; sub1.steer = input.steer; sub1.bow = input.bow; sub1.drag = input.drag; sub1.set = !!input.set;
    for (let i = 0; i < n; i++) {
      if (E.phase === 'fight') fight(h, sub1); else if (E.phase === 'landed' || E.phase === 'escaped') after(h); else before(h, sub1);
      sub1.set = false;
    }
    return E;
  }
  return E;
}

// ---------- Fish just living their lives ----------
// Schools turn together, hunters cruise, groupers and morays stay by their holes,
// flatfish lie still and then scoot, triggerfish hover, and sharks go on patrol.
export function createAmbient(list, n, rng, opt) {
  rng = rng || Math.random; opt = opt || {};
  const depth = Math.max(1, Math.abs(num(opt.depth, 6))), X = num(opt.width, 26), Z0 = num(opt.zNear, -4), Z1 = num(opt.zFar, -34);
  const rnd = (a, b) => a + (b - a) * rng(), out = [], gangs = [];
  const A = { fish: out, step };
  if (!list || !list.length) return A;
  let guard = 0;
  while (out.length < n && guard++ < n * 4) {
    const s = list[Math.floor(rng() * list.length) % list.length], F = s.fight, big = s.max > 60;
    const way = F.flat || (F.bottom && s.swim === 'rajiform') ? 'lie' : F.hole ? 'hole' : F.school ? 'school' : big ? 'patrol' : s.swim === 'balistiform' || s.swim === 'ostraciiform' || s.swim === 'labriform' ? 'hover' : 'cruise';
    const many = way === 'school' ? Math.min(n - out.length, Math.round(rnd(5, 12))) : 1;
    const inch = rnd(s.min, lerp(s.min, s.max, .7)), L0 = inch * .0254, lo = -depth + .08 + L0 * .13, hi = -Math.min(depth * .5, .3 + L0 * .3);
    const y = way === 'lie' || way === 'hole' || F.bottom ? lo + (way === 'lie' ? 0 : .15) : rnd(Math.min(lo, hi), hi);
    const g = { way, x: rnd(-X, X), y, z: rnd(Z1, Z0), hx: 0, hz: 0, yaw: rnd(-PI, PI), turn: 0, wait: rnd(1, 6), v: clamp(L0 * 1.1, .12, 1.5) * (way === 'patrol' ? .8 : 1), lo, hi, wy: y };
    g.hx = g.x; g.hz = g.z; gangs.push(g);
    for (let i = 0; i < many; i++) {
      const L = L0 * rnd(.88, 1.1), r = L * 1.6 * Math.cbrt(many);
      const f = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: g.yaw, pitch: 0, roll: 0, mode: way, beat: 1.5, amp: .3, airborne: false, mouthOpen: 0, sizeM: L, puff: 0, lit: 0, fin: 0, turn: 0, gill: 0, species: s, g, ox: i ? rnd(-r, r) : 0, oy: i ? rnd(-r, r) * .5 : 0, oz: i ? rnd(-r, r) : 0, ph: rnd(0, 9), scale: s.swim === 'rajiform' || s.swim === 'mola' ? .35 : 1 };
      f.x = g.x + f.ox; f.y = clamp(g.y + f.oy, lo, -.1); f.z = g.z + f.oz; out.push(f);
    }
  }
  let time = 0;
  function step(dt) {
    dt = clamp(num(dt, 0), 0, .1); time += dt;
    for (let i = 0; i < gangs.length; i++) {
      const g = gangs[i]; g.wait -= dt; let v = g.v;
      if (g.way === 'lie') { // still as sand, then a quick scoot
        if (g.wait < 0) { g.wait = rnd(6, 16); g.go = rnd(.8, 1.6); g.ty = Math.atan2(g.z - g.hz, g.hx - g.x) + rnd(-1.5, 1.5); }
        g.go = Math.max(0, (g.go || 0) - dt); v = g.go > 0 ? .3 + g.v * 1.5 : 0; g.wy = g.go > .3 ? g.lo + .25 : g.lo;
      } else if (g.way === 'hole' || g.way === 'hover') { // pottering about at home
        if (g.wait < 0) { g.wait = rnd(2, 6); g.ty = Math.atan2(g.z - g.hz, g.hx - g.x) + rnd(-1, 1); g.wy = clamp(g.y + rnd(-.3, .3), g.lo, g.hi); g.still = rng() < .55; }
        v *= g.still ? .08 : .5;
      } else {
        if (g.wait < 0) { g.wait = rnd(3, 8); g.ty = g.yaw + rnd(-1.4, 1.4) * (g.way === 'patrol' ? .6 : 1); g.wy = clamp(g.y + rnd(-1, 1), g.lo, Math.max(g.lo, g.hi)); }
        v *= 1.3;
        if (g.x > X || g.x < -X || g.z > Z0 || g.z < Z1) g.ty = Math.atan2(g.z - (Z0 + Z1) / 2, -g.x);
      }
      if (g.ty === undefined) g.ty = g.yaw;
      const lim = g.way === 'patrol' ? .5 : 1.4;
      g.turn = lerp(g.turn, clamp(wrap(g.ty - g.yaw) * 1.5, -lim, lim), smooth(3, dt)); g.yaw += g.turn * dt;
      g.sp = lerp(g.sp || 0, v, smooth(2.5, dt)); g.x += Math.cos(g.yaw) * g.sp * dt; g.z -= Math.sin(g.yaw) * g.sp * dt; g.y = lerp(g.y, g.wy, smooth(.5, dt));
    }
    for (let i = 0; i < out.length; i++) {
      const f = out[i], g = f.g, one = f.ox === 0, w = one ? 0 : 1;
      const tx = g.x + f.ox + w * Math.sin(time * .7 + f.ph) * f.sizeM * .5, ty = clamp(g.y + f.oy + Math.sin(time * .9 + f.ph) * f.sizeM * (g.way === 'lie' ? 0 : .12), g.lo, -.08), tz = g.z + f.oz + w * Math.cos(time * .6 + f.ph) * f.sizeM * .5;
      const k = smooth(one ? 8 : 2.2, dt), px = f.x, py = f.y, pz = f.z;
      f.x = lerp(f.x, tx, k); f.y = lerp(f.y, ty, k); f.z = lerp(f.z, tz, k);
      if (dt > 0) { f.vx = (f.x - px) / dt; f.vy = (f.y - py) / dt; f.vz = (f.z - pz) / dt; }
      // each one turns a moment after its neighbor, like a real school
      const o = clamp(wrap(g.yaw - f.yaw) * (3 + w * Math.sin(f.ph)), -3, 3); f.turn = lerp(f.turn, clamp(o / 2, -1, 1), smooth(6, dt)); f.yaw += o * dt;
      f.pitch = lerp(f.pitch, clamp(Math.atan2(f.vy, g.sp + .25), -.4, .4), smooth(2, dt)); f.roll = lerp(f.roll, g.way === 'lie' ? 0 : clamp(-o * .25, -.4, .4), smooth(4, dt));
      f.beat = lerp(f.beat, clamp((.5 + g.sp / (f.sizeM * .7)) * f.scale, .3, 6), smooth(3, dt)); f.amp = lerp(f.amp, g.way === 'lie' && g.sp < .05 ? .03 : .25 + Math.min(.4, Math.abs(o) * .3), smooth(3, dt));
      f.mouthOpen = g.way === 'hole' ? .25 + .2 * Math.sin(time * 1.6 + f.ph) : .06;
    }
  }
  return A;
}
