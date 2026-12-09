// ---------- vertebrate body builder: the player's lineage and every fish and tetrapod share it ----------
const VPROF = {   // rows: [t along body, width, height] as fractions of body length
  lancelet: [[0, 0.014, 0.018], [0.04, 0.055, 0.05], [0.12, 0.085, 0.085], [0.3, 0.105, 0.11], [0.6, 0.098, 0.10], [0.85, 0.055, 0.06], [1, 0.006, 0.012]],
  jawless: [[0, 0.02, 0.03], [0.035, 0.07, 0.075], [0.1, 0.105, 0.12], [0.25, 0.125, 0.16], [0.5, 0.105, 0.145], [0.75, 0.05, 0.08], [0.88, 0.024, 0.045], [1, 0.006, 0.02]],
  fish: [[0, 0.025, 0.035], [0.04, 0.075, 0.09], [0.12, 0.115, 0.15], [0.3, 0.135, 0.195], [0.55, 0.11, 0.165], [0.78, 0.048, 0.085], [0.88, 0.024, 0.05], [1, 0.006, 0.025]],
  lobe: [[0, 0.03, 0.035], [0.04, 0.085, 0.085], [0.12, 0.125, 0.135], [0.3, 0.14, 0.17], [0.55, 0.12, 0.15], [0.78, 0.055, 0.085], [0.9, 0.026, 0.05], [1, 0.006, 0.02]],
  fishapod: [[0, 0.045, 0.022], [0.04, 0.11, 0.045], [0.11, 0.155, 0.062], [0.175, 0.115, 0.065], [0.26, 0.15, 0.09], [0.45, 0.145, 0.1], [0.6, 0.095, 0.085], [0.8, 0.04, 0.055], [1, 0.006, 0.015]],
  tetrapod: [[0, 0.05, 0.025], [0.04, 0.115, 0.05], [0.11, 0.16, 0.068], [0.17, 0.12, 0.07], [0.26, 0.155, 0.095], [0.44, 0.155, 0.105], [0.56, 0.105, 0.085], [0.78, 0.042, 0.055], [1, 0.005, 0.012]],
  walker: [[0, 0.045, 0.028], [0.04, 0.105, 0.055], [0.1, 0.14, 0.075], [0.155, 0.105, 0.07], [0.24, 0.15, 0.105], [0.42, 0.16, 0.115], [0.54, 0.105, 0.085], [0.76, 0.035, 0.04], [1, 0.004, 0.006]],
  amniote: [[0, 0.028, 0.024], [0.035, 0.062, 0.044], [0.085, 0.082, 0.056], [0.135, 0.06, 0.046], [0.22, 0.095, 0.075], [0.4, 0.105, 0.082], [0.5, 0.075, 0.062], [0.72, 0.026, 0.026], [1, 0.003, 0.004]],
  shark: [[0, 0.02, 0.02], [0.05, 0.075, 0.06], [0.14, 0.115, 0.11], [0.32, 0.13, 0.15], [0.55, 0.1, 0.125], [0.78, 0.04, 0.06], [0.9, 0.02, 0.035], [1, 0.005, 0.02]],
  placoderm: [[0, 0.08, 0.06], [0.04, 0.16, 0.13], [0.12, 0.2, 0.19], [0.26, 0.2, 0.2], [0.36, 0.15, 0.17], [0.55, 0.1, 0.12], [0.8, 0.04, 0.06], [1, 0.005, 0.015]],
  eel: [[0, 0.012, 0.014], [0.03, 0.03, 0.032], [0.1, 0.04, 0.045], [0.5, 0.042, 0.05], [0.85, 0.028, 0.04], [1, 0.003, 0.008]],
};
const GRADE_PROF = ['lancelet', 'jawless', 'fish', 'fish', 'lobe', 'fishapod', 'tetrapod', 'walker', 'amniote'];

function phenoFromGenome(g, ov) {
  const st = computeStats(g), s = g.s, I = g.i, gr = st.grade, hue = LOOKS.hues[g.hue || 0];
  const fins = I.pairedfins ? s.fins : 0, jaw = I.jaws ? s.jaw : 0, arm = (I.shield || I.bone) ? s.armour : 0;
  const ph = {
    grade: gr, len: st.len, girth: st.girth, profile: VPROF[GRADE_PROF[gr]],
    flat: gr >= 5 ? 0.45 : gr >= 1 ? 0.12 : 0, keel: gr < 5 ? (gr === 0 ? 0.1 : 0.28) : 0, sq: gr >= 5 ? 2.5 : 2,
    eye: I.cranium ? 0.0125 + 0.0026 * s.eyes : 0, eyeT: gr >= 5 ? 0.085 : 0.07, eyeTop: gr >= 8 ? 0.5 : gr >= 5 ? 0.95 : 0.3, lids: !!I.eyelids,
    tentacles: gr === 0, gills: gr === 0 ? 0 : gr < 2 ? 6 : gr < 3 ? 3 : gr < 6 ? 1 : 0,
    jaw: I.jaws ? 0.55 + 0.085 * jaw : 0, teeth: I.fangs ? 2 : I.crushers ? 3 : I.jaws ? 1 : 0,
    headW: 1 + (I.crushers ? 0.14 : 0) + 0.018 * jaw, barbels: !!I.smell, nostrils: !!I.lung,
    tail: { type: ['fold', 'hypo', 'hetero', 'hetero', 'hetero', 'diphy', 'paddle', 'none', 'none'][gr], size: 0.5 + 0.12 * s.tail },
    fold: gr === 0 ? 1 : gr === 1 ? 0.45 : 0,
    dorsal: gr === 0 || gr >= 5 ? [] : gr === 1 ? [[0.5, 0.66, 0.045]] : gr === 2 ? [[0.36, 0.55, 0.085]] : [[0.34, 0.48, 0.08], [0.6, 0.72, 0.07]],
    anal: gr >= 2 && gr <= 4,
    paired: !I.pairedfins ? null : { type: gr <= 3 ? 'fin' : gr === 4 ? 'lobe' : gr === 5 ? 'limbfin' : 'limb', size: 0.72 + 0.085 * fins, digits: gr === 6 ? 7 : 5, strong: gr >= 7, claws: gr >= 8 },
    shield: I.shield ? 0.27 + 0.012 * arm : 0, shieldThick: 1 + 0.025 * arm, scutes: (I.shield || I.bone) ? Math.max(0, arm - 2) / 6 : 0,
    spines: !!I.spines, lateral: !!I.lateral, ear: !!I.ears, belly: I.clutch ? 1 : 0, muscle: (I.burst ? 0.55 : 0) + s.metab * 0.035, tongue: !!I.tongue,
    skin: (I.dryskin || gr >= 8) ? 'scales' : gr >= 6 ? 'warty' : I.bone ? 'scales' : 'smooth', dry: !!I.dryskin,
    pal: { top: gr === 0 ? mix3(hue.top, [0.86, 0.66, 0.58], 0.6) : hue.top, bot: hue.bot, mark: hue.mark, fin: mix3(hue.top, [0.85, 0.72, 0.5], 0.5), eye: [0.8, 0.62, 0.22], bone: mix3(hue.top, [0.62, 0.56, 0.44], 0.7) },
    pat: I.camo ? (g.pat || 1) : (g.pat || (gr === 0 ? 4 : 0)), patStr: I.camo ? 1 : 0.55, patScale: I.camo ? 2.0 : 3.4,
    waveK: gr === 0 ? 7.5 : gr < 5 ? 5.6 : 4.4, waveHead: gr === 0 ? 0.3 : gr < 5 ? 0.12 : 0.22, waveAmp: gr === 0 ? 0.1 : gr < 5 ? 0.085 : 0.06,
  };
  if (ov) Object.assign(ph, ov);
  return ph;
}

function buildVertebrate(ph, detail) {
  const b = new GB(), P = ph.profile, pal = ph.pal, hi = detail > 1;
  const bell = t => smooth(0.08, 0.26, t) * (1 - smooth(0.58, 0.9, t));
  const headK = t => 1 - smooth(0.12, 0.24, t);
  const W = t => prof(P, t, 1) * (1 + (ph.girth - 1) * bell(t)) * (1 + (ph.headW - 1) * headK(t)) * (1 + 0.45 * ph.muscle * smooth(0.6, 0.74, t) * (1 - smooth(0.86, 0.97, t)));
  const H = t => prof(P, t, 2) * (1 + (ph.girth - 1) * 0.8 * bell(t)) * (1 + (ph.jaw ? 0.1 * (ph.jaw - 0.55) : 0) * headK(t)) * (1 + 0.12 * ph.belly * smooth(0.28, 0.4, t) * (1 - smooth(0.52, 0.66, t)))
    * (1 + (ph.nostrils ? 0.1 : 0) * smooth(0.06, 0.12, t) * (1 - smooth(0.18, 0.26, t))) * (1 + 0.4 * ph.muscle * smooth(0.6, 0.74, t) * (1 - smooth(0.86, 0.97, t)));
  const flatAt = t => ph.flat * (1 - 0.5 * smooth(0.6, 0.95, t));
  const keelAt = t => ph.keel * smooth(0.12, 0.3, t);
  const cs = (up, k) => mul3(mix3(pal.bot, pal.top, smooth(-0.45, 0.3, up)), k || 1);
  // point on the body surface at spine t and section angle a (0 = right side, pi/2 = top)
  const surf = (t, a, out) => { const cx = Math.cos(a), sy = Math.sin(a), e = 2 / ph.sq; let x = Math.sign(cx) * Math.pow(Math.abs(cx), e) * W(t) * 0.5, y = Math.sign(sy) * Math.pow(Math.abs(sy), e) * H(t) * 0.5;
    if (sy < 0) y *= 1 - flatAt(t); if (sy > 0) x *= 1 - keelAt(t) * sy; const o = out || 1; return [x * o, y * o, 0.5 - t]; };
  // ---- trunk ----
  b.part({ rough: ph.dry ? 0.62 : 0.4 });
  b.loft({ rings: hi ? 40 : 28, seg: hi ? 16 : 12, uRep: 1, vLen: 1,
    fn: t => ({ z: 0.5 - t, w: W(t), h: H(t), flat: flatAt(t), keel: keelAt(t), sq: ph.sq }),
    col: (t, up, side) => { let c = cs(up, 1 - 0.12 * headK(t)); if (up > 0.92) c = mul3(c, 0.86); return c; } });
  // ---- head shield and scutes ----
  if (ph.shield) {
    const cov = ph.shield, k = 1.05 * ph.shieldThick;
    b.part({ rough: 0.62, mark: 0.25 });
    b.loft({ rings: 9, seg: hi ? 16 : 12, s0: 0.004, s1: cov, vLen: 1,
      fn: t => ({ z: 0.5 - t, y: 0.004, w: W(t) * k * (1 + 0.1 * smooth(0.02, 0.1, t)) + 0.006, h: H(t) * k + 0.006, flat: flatAt(t) * 0.6, keel: keelAt(t) * 0.6, sq: ph.sq + 0.5 }),
      col: (t, up, side) => { const seam = (Math.abs(((t / cov) * 3) % 1 - 0.5) > 0.44) || Math.abs(side) < 0.07 ? 0.62 : 1; return mul3(mix3(pal.bot, pal.bone, smooth(-0.5, 0.1, up)), seam * (0.9 + 0.1 * up)); } });
  }
  if (ph.scutes > 0.01) {
    b.part({ rough: 0.6, mark: 0.2 }); const t0 = Math.max(0.24, ph.shield + 0.02), n = 7;
    for (let r = -1; r <= 1; r++) for (let i = 0; i < n; i++) { const t = lerp(t0, 0.8, i / (n - 1)), a = Math.PI / 2 + r * 0.62, p = surf(t, a, 1.0), sz = (0.012 + 0.01 * ph.scutes) * (1 - 0.5 * i / n) * (r === 0 ? 1.2 : 1);
      b.ball(p, sz, [1, 0.5, 1.5], mul3(pal.bone, 0.9), 3, 6); }
  }
  // ---- eyes, lids, ears ----
  if (ph.eye) {
    const a = lerp(0.15, 1.25, ph.eyeTop), sh = ph.shield ? 1.06 : 1;
    for (const mx of [1, -1]) {
      b.mx = mx; const p = surf(ph.eyeT, a, 0.9 * sh), d = [Math.cos(a), Math.sin(a) * 0.9 + 0.15, 0.25];
      p[0] += d[0] * ph.eye * 0.35; p[1] += d[1] * ph.eye * 0.35;
      b.mx = mx; gbEye(b, p, ph.eye, d, pal.eye);
      if (ph.lids) { b.part({ rough: 0.5, mark: 0, mx, t: ph.eyeT }); b.ball([p[0] - d[0] * ph.eye * 0.2, p[1] + ph.eye * 0.28, p[2] - ph.eye * 0.1], ph.eye * 1.05, [1.05, 0.8, 1.15], cs(1, 0.8), 4, 8); }
      if (ph.ear) { b.part({ rough: 0.3, mark: 0, mx, t: ph.eyeT + 0.05 }); const q = surf(ph.eyeT + 0.055, a * 0.7, 1.0); b.ball(q, ph.eye * 0.75, [0.5, 1, 1.2], [0.07, 0.05, 0.04], 4, 8); }
    }
  }
  // ---- mouth: tentacles, barbels, nostrils, jaw, teeth, tongue ----
  if (ph.tentacles) { b.part({ rough: 0.45, mark: 0, mode: 5, amp: 0.25, pivot: [0, 0, 0.49], t: 0 });
    for (const mx of [1, -1]) { b.mx = mx; b.tube([[0.006, 0.004, 0.492], [0.02, 0.008, 0.52], [0.032, 0.004, 0.545]], [0.004, 0.003, 0.0006], 4, cs(0.6)); } }
  if (ph.barbels) { for (const mx of [1, -1]) { b.part({ rough: 0.45, mark: 0, mode: 5, amp: 0.2, phase: 1, pivot: [0.03, -0.01, 0.47], t: 0.03, mx });
    b.tube([[0.03, -0.012, 0.47], [0.06, -0.03, 0.475], [0.085, -0.045, 0.45]], [0.005, 0.0035, 0.0008], 4, cs(-0.3)); b.tube([[0.02, -0.02, 0.485], [0.035, -0.045, 0.5], [0.045, -0.06, 0.485]], [0.004, 0.003, 0.0006], 4, cs(-0.3)); } }
  if (ph.nostrils) { b.part({ rough: 0.2, mark: 0, t: 0.02 }); for (const mx of [1, -1]) { b.mx = mx; const p = surf(0.03, 1.1, 1.0); b.ball(p, 0.0065, [1, 0.5, 1.3], [0.03, 0.025, 0.02], 3, 6); } }
  if (ph.jaw) {
    const jl = 0.085 + 0.05 * ph.jaw, zh = 0.5 - jl, yh = -H(jl) * 0.2;
    b.part({ rough: 0.4, mode: 3, amp: 0.55, pivot: [0, yh, zh], t: jl * 0.5 });
    b.loft({ rings: 6, seg: 8, s0: 0.0, s1: 1, arc: [Math.PI * 1.0, TAU], vLen: jl,
      fn: s => { const t = lerp(jl, -0.008 * ph.jaw, s); return { z: 0.5 - t, y: -H(Math.max(t, 0.004)) * 0.1, w: W(Math.max(t, 0.012)) * 1.04 + 0.004, h: H(Math.max(t, 0.012)) * 0.9 + 0.012, flat: flatAt(t) * 0.5, sq: ph.sq }; },
      col: (s, up) => cs(up + 0.2, 0.95) });
    if (ph.teeth) { const nT = ph.teeth === 2 ? 5 : 7, tl = ph.teeth === 2 ? 0.03 : ph.teeth === 3 ? 0.008 : 0.014;
      for (const mx of [1, -1]) for (let i = 0; i < nT; i++) { const t = lerp(0.012, jl * 0.75, i / (nT - 1)), x = W(t) * 0.46, y = -H(t) * 0.12;
        b.part({ rough: 0.25, mark: 0, mode: 3, amp: 0.55, pivot: [0, yh, zh], t: t, mx }); b.cone([x, y - 0.004, 0.5 - t], [x * 0.96, y + tl, 0.5 - t], ph.teeth === 3 ? 0.008 : 0.0045, [0.9, 0.88, 0.8], 4);
        b.part({ rough: 0.25, mark: 0, t: t, mx }); b.cone([x * 0.98, y + tl * 0.8, 0.5 - t - 0.004], [x * 0.94, y - tl * 0.5, 0.5 - t - 0.004], ph.teeth === 3 ? 0.008 : 0.004, [0.9, 0.88, 0.8], 4); } }
  }
  if (ph.tongue) { b.part({ rough: 0.25, mark: 0, mode: 6, amp: 0.32, pivot: [0, 0, 0.4], t: 0.02 }); b.tube([[0, -0.008, 0.3], [0, -0.008, 0.4], [0, -0.006, 0.47]], [0.008, 0.009, 0.012], 5, [0.85, 0.45, 0.45]); }
  // ---- gills ----
  if (ph.gills > 1) { b.part({ rough: 0.3, mark: 0 }); for (const mx of [1, -1]) { b.mx = mx; for (let i = 0; i < ph.gills; i++) { const t = 0.15 + i * (ph.gills > 4 ? 0.022 : 0.03), p = surf(t, 0.25 - (ph.shield ? 0.5 : 0), 1.0);
    if (ph.gills > 4) b.ball(p, 0.0065, [0.5, 1, 1], [0.05, 0.02, 0.02], 3, 6); else b.tube([surf(t, -0.5, 1.01), surf(t - 0.006, 0.1, 1.012), surf(t, 0.7, 1.01)], 0.004, 4, [0.07, 0.03, 0.03]); } } }
  else if (ph.gills === 1) { for (const mx of [1, -1]) { b.part({ rough: 0.35, mark: 0.3, mx, mode: 5, amp: -0.05, phase: 0, pivot: [W(0.14) * 0.5, 0, 0.36], t: 0.19 });
    const pts = []; for (let i = 0; i <= 6; i++) { const a = lerp(-1.0, 1.15, i / 6); pts.push(surf(0.2 - 0.03 * Math.sin(Math.PI * i / 6), a, 1.015)); } b.tube(pts, 0.0045, 4, mul3(pal.top, 0.35)); } }
  // ---- lateral line ----
  if (ph.lateral) { b.part({ rough: 0.3, mark: 0 }); for (const mx of [1, -1]) { b.mx = mx; for (let i = 0; i < 11; i++) { const t = lerp(0.22, 0.84, i / 10); b.ball(surf(t, 0.42, 1.0), 0.0048, [0.7, 0.7, 1.8], [0.92, 0.9, 0.78], 3, 5); } } }
  // ---- unpaired fins ----
  const finC0 = mul3(pal.fin, 0.8), finC1 = mul3(pal.fin, 1.15);
  if (ph.fold) { const f = ph.fold, ts = ph.tail.size; b.part({ rough: 0.35, mark: 0.3, fin: 1 });
    for (const sg of [1, -1]) { const base = [], tip = [], n = hi ? 16 : 12; for (let i = 0; i < n; i++) { const t = lerp(sg > 0 ? 0.3 : 0.45, 1.0, i / (n - 1));
      const fh = f * (0.012 + 0.05 * ts * smooth(0.6, 0.9, t) * (1 - 0.85 * smooth(0.9, 1.0, t))) * (sg > 0 ? 1 : 0.8);
      base.push([0, sg * H(t) * 0.42, 0.5 - t]); tip.push([0, sg * (H(t) * 0.5 + fh), 0.5 - t - 0.02]); }
      b.fin(base, tip, { c0: finC0, c1: finC1, rays: 30, rows: 2, thick: 0.004 }); } }
  for (const d of (ph.dorsal || [])) { const [t0, t1, h] = d, n = 7, base = [], tip = []; b.part({ rough: 0.35, mark: 0.4, fin: 1 });
    for (let i = 0; i < n; i++) { const u = i / (n - 1), t = lerp(t0, t1, u), k = d[3] ? Math.sin(Math.PI * Math.pow(u, 0.8)) * 0.9 + 0.1 : Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.8) * (1 - 0.45 * u);
      base.push([0, H(t) * 0.46, 0.5 - t]); tip.push([0, H(t) * 0.5 + h * k, 0.5 - t - h * (d[3] ? 0.08 : 0.55) * k]); }
    b.fin(base, tip, { c0: finC0, c1: finC1, rays: d[3] ? 14 : 9, rows: 3, thick: d[3] ? 0.006 : 0.005 });
    if (ph.spines) { b.part({ rough: 0.35, mark: 0 }); b.cone([0, H(t0) * 0.42, 0.5 - t0 + 0.012], [0, H(t0) * 0.5 + h * 1.05, 0.5 - t0 - h * 0.45], 0.008, mul3(pal.bone, 1.15), 5); } }
  if (ph.spines && !(ph.dorsal || []).length) { b.part({ rough: 0.35, mark: 0 }); for (let i = 0; i < 4; i++) { const t = 0.3 + i * 0.1; b.cone([0, H(t) * 0.42, 0.5 - t], [0, H(t) * 0.5 + 0.045, 0.5 - t - 0.035], 0.007, mul3(pal.bone, 1.15), 5); } }
  if (ph.anal) { const n = 5, base = [], tip = []; b.part({ rough: 0.35, mark: 0.4, fin: 1 });
    for (let i = 0; i < n; i++) { const u = i / (n - 1), t = lerp(0.62, 0.73, u), k = Math.sin(Math.PI * Math.pow(u, 0.6)) * (1 - 0.4 * u); base.push([0, -H(t) * 0.4 * (1 - flatAt(t)), 0.5 - t]); tip.push([0, -H(t) * 0.5 - 0.06 * k, 0.5 - t - 0.04 * k]); }
    b.fin(base, tip, { c0: finC0, c1: finC1, rays: 7, rows: 2, thick: 0.004 }); }
  // ---- tail fin ----
  { const ty = ph.tail.type, sz = ph.tail.size; if (ty !== 'fold' && ty !== 'none') {
      b.part({ rough: 0.35, mark: 0.5, fin: 1 });
      const tp = ty === 'diphy' || ty === 'paddle' ? 0.62 : 0.86, n = hi ? 13 : 11, base = [], tip = [], zp = 0.5 - tp;
      for (let i = 0; i < n; i++) { const u = i / (n - 1), a = lerp(-1, 1, u);      // a: -1 lower edge .. +1 upper edge
        if (ty === 'diphy' || ty === 'paddle') { const k = ty === 'paddle' ? 0.6 : 1;   // long low fringe around the tail tip
          const t = lerp(tp, 1.0, 1 - Math.abs(a)), hh = H(t) * 0.5; base.push([0, Math.sign(a || 1) * hh * 0.8, 0.5 - t]);
          const fr = sz * k * 0.075 * Math.sin(Math.PI * Math.min(1, (1 - Math.abs(a)) * 0.9 + 0.1)); tip.push([0, Math.sign(a || 1) * (hh + fr * (1 - 0.6 * (1 - Math.abs(a)))), 0.5 - t - fr * 0.9 - (Math.abs(a) < 0.01 ? 0.02 : 0)]); }
        else { const hb = H(tp) * 0.5; base.push([0, a * hb, zp - 0.02 * (1 - a * a)]);
          const up = ty === 'hetero' ? 1.25 : ty === 'hypo' ? 0.75 : 1, lo = ty === 'hetero' ? 0.7 : ty === 'hypo' ? 1.2 : 1;
          const lobe = (a > 0 ? up : lo) * (0.42 + 0.58 * Math.pow(Math.abs(a), 1.4)), R = 0.17 * sz * lobe, ang = a * 1.02;
          tip.push([0, Math.sin(ang) * R * 1.05, zp - 0.03 - Math.cos(ang) * R]); } }
      b.fin(base, tip, { c0: finC0, c1: finC1, rays: 16, rows: 3, thick: Math.max(0.006, W(tp) * 0.42) });
    } }
  // ---- paired fins and limbs ----
  let groundY = -H(0.35) * 0.5 * (1 - ph.flat);
  const pf = ph.paired;
  if (pf) {
    const fan = (O, D, len, bl, a0, a1, n, rays, o) => { const base = [], tip = [], dl = hyp(D[0], D[1], D[2]), d = [D[0] / dl, D[1] / dl, D[2] / dl];
      for (let i = 0; i < n; i++) { const u = i / (n - 1), a = lerp(a0, a1, u), k = 0.5 + 0.5 * Math.sin(Math.PI * Math.pow(u, 0.75)), c = Math.cos(a), s = Math.sin(a);
        base.push([O[0], O[1], O[2] + bl * (0.5 - u)]); tip.push([O[0] + d[0] * c * len * k, O[1] + d[1] * c * len * k - 0.01 * u, O[2] + (d[2] * c - s) * len * k]); }
      b.fin(base, tip, Object.assign({ c0: finC0, c1: finC1, rays, rows: 3 }, o || {})); };
    const sets = pf.type === 'limb' || pf.type === 'limbfin' ? [[0.24, 1, 0], [0.5, 0.9, 1]] : [[0.225, 1, 0], [0.53, 0.62, 1]];
    if (pf.arms) sets.length = 1;
    for (const [t, k, hind] of sets) for (const mx of [1, -1]) {
      const sz = pf.size * k, a = pf.type === 'fin' ? -0.45 : -0.3, S = surf(t, a, 0.92), ph0 = (hind ? Math.PI : 0) + (mx > 0 ? 0 : Math.PI);
      if (pf.arms) {       // jointed bony pectoral appendages (antiarch placoderms)
        b.part({ rough: 0.6, mark: 0.2, mode: 5, amp: 0.25, phase: mx > 0 ? 0 : 2, pivot: S, t, mx });
        b.tube([S, [S[0] + 0.1 * sz, S[1] - 0.01, S[2] - 0.05 * sz], [S[0] + 0.14 * sz, S[1] - 0.02, S[2] - 0.2 * sz]], [0.022, 0.016, 0.002], 5, pal.bone);
      } else if (pf.type === 'fin') {
        b.part({ rough: 0.35, mark: 0.4, fin: 1, mode: 2, amp: 0.22, phase: hind ? 1.5 : 0, pivot: S, t, mx });
        fan(S, [1, -0.32, -0.25], 0.15 * sz, 0.055 * sz, -0.35, 1.15, 7, 9);
        if (ph.spines) { b.part({ rough: 0.35, mark: 0, mode: 2, amp: 0.22, phase: hind ? 1.5 : 0, pivot: S, t, mx }); b.cone([S[0], S[1], S[2] + 0.03 * sz], [S[0] + 0.13 * sz, S[1] - 0.045 * sz, S[2] + 0.0], 0.008, mul3(pal.bone, 1.15), 5); }
      } else if (pf.type === 'lobe') {
        const E = [S[0] + 0.07 * sz, S[1] - 0.025 * sz, S[2] - 0.05 * sz];
        b.part({ rough: 0.42, mode: 2, amp: 0.2, phase: hind ? 1.5 : 0, pivot: S, t, mx });
        b.tube([S, mix3(S, E, 0.5), E], [0.024 * sz, 0.02 * sz, 0.012 * sz], 6, u => cs(0.4 - u * 0.3));
        b.part({ rough: 0.35, mark: 0.4, fin: 1, mode: 2, amp: 0.2, phase: hind ? 1.5 : 0, pivot: S, t, mx });
        fan(mix3(S, E, 0.75), [1, -0.3, -0.7], 0.105 * sz, 0.045 * sz, -0.7, 1.1, 7, 10);
      } else {
        const strong = pf.strong ? 1.28 : 1, lf = pf.type === 'limbfin', L1 = (lf ? 0.062 : 0.075) * sz * strong, L2 = (lf ? 0.05 : 0.07) * sz * strong;
        const gy = -H(0.35) * 0.5 * (1 - ph.flat) - (pf.strong ? 0.035 * sz : lf ? 0.0 : 0.012);
        if (gy < groundY) groundY = gy;
        const E = hind ? [S[0] + L1 * 0.8, S[1] + 0.004, S[2] + L1 * 0.5] : [S[0] + L1 * 0.85, S[1] + 0.004, S[2] - L1 * 0.4];
        const F = hind ? [E[0] + L2 * 0.4, gy + 0.008, E[2] - L2 * 0.55] : [E[0] + L2 * 0.3, gy + 0.008, E[2] + L2 * 0.7];
        const r1 = (lf ? 0.02 : 0.019) * sz * (pf.strong ? 1.15 : 1);
        b.part({ rough: ph.dry ? 0.6 : 0.42, mode: 1, amp: lf ? 0.3 : 0.5, phase: ph0, pivot: S, t, mx });
        b.tube([S, mix3(S, E, 0.6), E, mix3(E, F, 0.6), F], [r1 * 1.15, r1, r1 * 0.85, r1 * 0.7, r1 * 0.6], 6, u => cs(0.5 - u * 0.5));
        if (lf) { b.part({ rough: 0.35, mark: 0.4, fin: 1, mode: 1, amp: 0.3, phase: ph0, pivot: S, t, mx }); fan(F, hind ? [1, -0.05, -0.5] : [1, -0.05, 0.5], 0.06 * sz, 0.03 * sz, -0.9, 0.9, 6, 8); }
        else { const nd = pf.digits, fd = hind ? [0.8, 0, 0.6] : [0.55, 0, 0.83];
          b.ball(F, r1 * 0.95, [1.2, 0.5, 1.2], cs(0.2), 4, 6);
          for (let i = 0; i < nd; i++) { const a = lerp(-0.95, 0.95, nd > 1 ? i / (nd - 1) : 0.5), c = Math.cos(a), s = Math.sin(a), dx = fd[0] * c - fd[2] * s, dz = fd[0] * s + fd[2] * c, dl = (0.034 - 0.008 * Math.abs(a)) * sz * strong;
            b.cone([F[0], gy + 0.006, F[2]], [F[0] + dx * dl, gy + 0.002, F[2] + dz * dl], 0.0065 * sz, pf.claws ? (u => u > 0.6 ? [0.12, 0.1, 0.08] : cs(0.2)) : cs(0.1), 4); } }
      }
    }
  }
  b.mx = 1;
  const geo = b.build();
  geo.userData.groundY = groundY; geo.userData.halfW = W(0.3) * 0.5; geo.userData.halfH = H(0.3) * 0.5;
  return geo;
}
function vertebrateLook(ph) {
  return { skin: ph.skin, bump: ph.skin === 'scales' ? 0.9 : ph.skin === 'warty' ? 0.9 : 0.45, bumpRep: ph.skin === 'scales' ? [3, 9] : [3, 6], rough: ph.dry ? 0.6 : 0.4,
    pat: ph.pat, patScale: ph.patScale, patStr: ph.patStr, mark: ph.pal.mark, waveK: ph.waveK, waveHead: ph.waveHead, waveAmp: ph.waveAmp, env: ph.dry ? 0.3 : 0.6 };
}
