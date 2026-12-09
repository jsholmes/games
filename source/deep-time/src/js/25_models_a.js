// ---------- invertebrate models, part A: Cambrian animals (all procedural) ----------
// Each returns { geo, look }. Unit body length along z, head at +z.
const MODELS = {};
const ringCol = (c, n, dark) => (s, up) => { const k = (Math.abs((s * n) % 1 - 0.5) > 0.4 ? (dark || 0.62) : 1) * (0.72 + 0.28 * smooth(-0.6, 0.5, up)); return mul3(c, k); };

MODELS.trilobite = (d, o) => {
  o = o || {}; const b = new GB(), c = o.col || [0.36, 0.25, 0.16], c2 = mul3(c, 1.25), wid = o.wide || 0.62, segs = o.segs || 9;
  const zc = 0.2, zp = -0.24;
  // cephalon (head shield)
  b.part({ rough: 0.42, mark: 0.5 });
  b.dome([0, 0.0, zc], { rings: 4, seg: 14, a0: 0, a1: Math.PI, h: 0.1, pw: 2.2, outline: th => { const cx = Math.cos(th), s = Math.sin(th); return hyp(cx * wid * 0.5, s * 0.3) / (hyp(cx, s) || 1); }, col: (r, th) => mul3(c, 0.85 + 0.25 * (1 - r)) });
  b.ball([0, 0.07, zc + 0.1], 0.085, [1, 0.7, 1.5], c2, 5, 8);       // glabella
  for (const mx of [1, -1]) { b.part({ rough: 0.15, mark: 0, mx }); b.ball([0.15, 0.075, zc + 0.08], 0.035, [0.7, 0.8, 1.5], [0.05, 0.04, 0.03], 4, 6);
    b.part({ rough: 0.42, mark: 0.3, mx }); if (!o.noSpines) b.cone([wid * 0.47, 0.01, zc + 0.02], [wid * 0.5, 0.0, zc - 0.3], 0.03, c, 4);
    b.part({ rough: 0.4, mark: 0, mode: 5, amp: 0.3, phase: mx, pivot: [0.05, 0, 0.48], t: 0, mx }); b.tube([[0.05, 0.02, 0.47], [0.14, 0.03, 0.62], [0.26, 0.02, 0.78]], [0.008, 0.006, 0.001], 4, mul3(c, 0.8)); }
  // thorax: wide pleural lobes with a raised axis, ringed by segment
  b.part({ rough: 0.42, mark: 0.5 });
  b.loft({ rings: segs * 2, seg: 12, s0: 0, s1: 1, arc: [0, Math.PI], vLen: 0.4, fn: s => ({ z: lerp(zc, zp, s), w: wid * (1 - 0.22 * s) * (1 + 0.03 * Math.sin(s * segs * TAU)), h: 0.17 * (1 - 0.3 * s), sq: 2.6 }), col: ringCol(c, segs, 0.6) });
  b.loft({ rings: segs * 2, seg: 8, arc: [0, Math.PI], vLen: 0.4, fn: s => ({ z: lerp(zc + 0.01, zp, s), y: 0.03, w: 0.2 * (1 - 0.35 * s), h: 0.2 * (1 - 0.3 * s) }), col: ringCol(c2, segs, 0.65) });
  // pygidium (tail shield)
  b.dome([0, 0, zp], { rings: 3, seg: 12, a0: Math.PI, a1: TAU, h: 0.07, outline: th => { const cx = Math.cos(th), s = Math.sin(th); return hyp(cx * wid * 0.39, s * (o.tail || 0.26)) / (hyp(cx, s) || 1); }, col: (r, th) => mul3(c, 0.8 + 0.3 * (1 - r)) });
  b.ball([0, 0.04, zp - 0.07], 0.06, [1, 0.6, 1.8], c2, 4, 6);
  return { geo: b.build(), look: { skin: 'plate', bump: 0.8, bumpRep: [4, 4], rough: 0.42, pat: 1, patScale: 2, patStr: 0.35, mark: mul3(c, 0.5), waveAmp: 0.004, waveK: 3, env: 0.7 } };
};
MODELS.marrella = (d) => {
  const b = new GB(), c = [0.55, 0.42, 0.22], c2 = [0.75, 0.55, 0.25];
  b.part({ rough: 0.3, mark: 0.3 });
  b.ball([0, 0.02, 0.33], 0.12, [1.25, 0.6, 1.3], c, 5, 8);              // wedge head shield
  b.loft({ rings: 12, seg: 6, vLen: 0.6, fn: s => ({ z: lerp(0.28, -0.42, s), w: 0.12 * (1 - 0.8 * s), h: 0.08 * (1 - 0.8 * s) }), col: ringCol(mul3(c, 0.8), 12) });
  for (const mx of [1, -1]) {
    b.part({ rough: 0.25, mark: 0, mx, t: 0.2 });
    b.tube([[0.1, 0.03, 0.3], [0.26, 0.06, 0.1], [0.3, 0.05, -0.2], [0.24, 0.03, -0.5]], [0.022, 0.018, 0.012, 0.001], 4, c2);          // lateral spine
    b.tube([[0.05, 0.06, 0.28], [0.12, 0.13, 0.0], [0.11, 0.12, -0.3], [0.07, 0.08, -0.55]], [0.02, 0.016, 0.01, 0.001], 4, c2);        // median spine
    b.part({ rough: 0.4, mark: 0, mode: 5, amp: 0.3, phase: mx, pivot: [0.04, 0, 0.42], t: 0, mx }); b.tube([[0.04, 0.0, 0.42], [0.16, 0.0, 0.6], [0.34, 0.0, 0.72]], [0.008, 0.006, 0.001], 4, c);
    for (let i = 0; i < 8; i++) { const z = lerp(0.2, -0.3, i / 7), l = 0.16 * (1 - 0.5 * i / 7);       // feathery gill limbs
      b.part({ rough: 0.4, mark: 0, fin: 1, mode: 2, amp: 0.45, phase: i * 0.8, pivot: [0.04, 0, z], t: 0.5 - z, mx });
      b.fin([[0.04, -0.01, z + 0.02], [0.04, -0.01, z - 0.02]], [[0.04 + l, -0.04, z - 0.0], [0.04 + l * 0.9, -0.04, z - 0.07]], { c0: [0.5, 0.25, 0.15], c1: [0.8, 0.5, 0.3], rays: 3, rows: 2 }); }
  }
  return { geo: b.build(), look: { skin: 'plate', bump: 0.4, rough: 0.3, waveAmp: 0.01, waveK: 3, env: 0.9, aux: 9 } };
};
MODELS.hallucigenia = (d) => {
  const b = new GB(), c = [0.5, 0.36, 0.34];
  b.part({ rough: 0.45 });
  b.loft({ rings: 16, seg: 8, vLen: 1, fn: s => ({ z: 0.5 - s, y: 0.02 * Math.sin(s * Math.PI), w: 0.07 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, s * 1.2 + 0.08))) + 0.02 * (1 - smooth(0, 0.2, s)), h: 0.075 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, s * 1.2 + 0.08))) }), col: ringCol(c, 20, 0.8) });
  for (const mx of [1, -1]) for (let i = 0; i < 7; i++) { const z = lerp(0.22, -0.3, i / 6);
    b.part({ rough: 0.25, mark: 0, mx, t: 0.5 - z }); b.cone([0.022, 0.035, z], [0.1, 0.2, z - 0.03], 0.016, u => mix3([0.3, 0.2, 0.15], [0.12, 0.08, 0.06], u), 4);
    b.part({ rough: 0.45, mark: 0, mode: 1, amp: 0.4, phase: i * 1.1 + (mx > 0 ? 0 : Math.PI), pivot: [0.02, -0.02, z], t: 0.5 - z, mx });
    b.tube([[0.02, -0.02, z], [0.06, -0.08, z + 0.01], [0.075, -0.16, z + 0.02]], [0.011, 0.008, 0.002], 4, mul3(c, 0.9)); }
  for (const mx of [1, -1]) { b.part({ rough: 0.45, mark: 0, mode: 5, amp: 0.3, phase: mx, pivot: [0.01, 0, 0.36], t: 0.1, mx }); b.tube([[0.012, -0.01, 0.36], [0.05, -0.04, 0.42], [0.07, -0.08, 0.46]], [0.006, 0.004, 0.001], 4, c); }
  const g = b.build(); g.userData.groundY = -0.16;
  return { geo: g, look: { skin: 'smooth', bump: 0.5, rough: 0.45, waveAmp: 0.012, waveK: 5, waveHead: 0.5, env: 0.5 } };
};
MODELS.wiwaxia = (d) => {
  const b = new GB(), c = [0.3, 0.33, 0.3];
  b.part({ rough: 0.3, mark: 0.6 });
  b.dome([0, 0, 0], { rings: 5, seg: 16, h: 0.22, pw: 2.4, uRep: 3, vRep: 2, outline: th => { const cx = Math.cos(th), s = Math.sin(th); return hyp(cx * 0.3, s * 0.5) / (hyp(cx, s) || 1); },
    col: (r, th) => { const k = 0.7 + 0.5 * Math.abs(Math.sin(th * 9 + r * 14)); return mix3(mul3(c, k), [0.2, 0.4, 0.42], 0.25 * k); } });
  for (const mx of [1, -1]) for (let i = 0; i < 7; i++) { const z = lerp(0.3, -0.32, i / 6), l = 0.22 + 0.14 * Math.sin(Math.PI * i / 6);
    b.part({ rough: 0.2, mark: 0, mx, t: 0.5 - z }); b.fin([[0.09, 0.16, z + 0.025], [0.09, 0.16, z - 0.025]], [[0.14 + l * 0.5, 0.18 + l, z - 0.03], [0.14 + l * 0.5, 0.18 + l, z - 0.04]], { c0: [0.25, 0.3, 0.3], c1: [0.45, 0.6, 0.55], rays: 1, rows: 2, thick: 0.012, axis: [0, 0, 1] }); }
  const g = b.build(); g.userData.groundY = -0.0;
  return { geo: g, look: { skin: 'scales', bump: 1.0, bumpRep: [5, 3], rough: 0.3, waveAmp: 0, env: 1.0 } };
};
MODELS.opabinia = (d) => {
  const b = new GB(), c = [0.52, 0.36, 0.26], c2 = [0.72, 0.5, 0.36];
  b.part({ rough: 0.4 });
  b.loft({ rings: 20, seg: 10, vLen: 0.8, fn: s => ({ z: lerp(0.3, -0.36, s), w: 0.14 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.12))), h: 0.11 * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.12))), flat: 0.3 }), col: ringCol(c, 15, 0.72) });
  b.ball([0, 0.01, 0.33], 0.075, [1, 0.8, 1.1], c, 5, 8);
  for (let i = 0; i < 5; i++) { const a = lerp(-0.9, 0.9, i / 4), x = Math.sin(a) * 0.055, z = 0.33 + Math.cos(a) * 0.03 - (i === 2 ? 0.045 : 0);     // five stalked eyes
    b.part({ rough: 0.4, mark: 0, t: 0.15 }); b.tube([[x * 0.7, 0.05, z], [x, 0.1, z]], [0.012, 0.01], 4, c2); gbEye(b, [x, 0.105, z], 0.02, [Math.sin(a) * 0.5, 1, 0.3], [0.15, 0.1, 0.05]); }
  b.part({ rough: 0.4, mark: 0, mode: 5, amp: 0.4, phase: 0, pivot: [0, 0, 0.38], t: 0.05 });     // the clawed trunk
  b.tube([[0, -0.01, 0.38], [0.0, -0.03, 0.5], [0.0, -0.035, 0.62], [0, -0.02, 0.72]], [0.022, 0.018, 0.015, 0.014], 6, u => mul3(c2, Math.abs((u * 12) % 1 - 0.5) > 0.4 ? 0.7 : 1));
  for (const mx of [1, -1]) { b.part({ rough: 0.3, mark: 0, mode: 5, amp: 0.4, phase: 0, pivot: [0, 0, 0.38], t: 0.05, mx }); b.cone([0.008, -0.02, 0.72], [0.035, -0.02, 0.8], 0.012, [0.3, 0.2, 0.14], 4); }
  for (const mx of [1, -1]) for (let i = 0; i < 14; i++) { const z = lerp(0.24, -0.3, i / 13), l = 0.13 * (0.55 + 0.45 * Math.sin(Math.PI * (i + 1.5) / 16));       // side lobes
    b.part({ rough: 0.4, mark: 0.3, fin: 1, mode: 2, amp: 0.4, phase: -i * 0.55, pivot: [0.05, 0, z], t: 0.5 - z, mx });
    b.fin([[0.05, 0.0, z + 0.028], [0.05, 0.0, z - 0.028]], [[0.05 + l, -0.015, z - 0.01], [0.05 + l * 0.85, -0.015, z - 0.065]], { c0: mul3(c, 0.9), c1: c2, rays: 2, rows: 2 }); }
  for (const mx of [1, -1]) for (let i = 0; i < 3; i++) { const z = -0.33 - i * 0.04; b.part({ rough: 0.4, mark: 0.3, fin: 1, mx, t: 0.85 });
    b.fin([[0.012, 0.01, z + 0.02], [0.012, 0.01, z - 0.02]], [[0.1, 0.1 - i * 0.02, z - 0.06], [0.08, 0.09 - i * 0.02, z - 0.12]], { c0: mul3(c, 0.9), c1: c2, rays: 2, rows: 2 }); }
  return { geo: b.build(), look: { skin: 'smooth', bump: 0.5, rough: 0.4, pat: 1, patScale: 3, patStr: 0.3, mark: mul3(c, 0.5), waveAmp: 0.02, waveK: 4, waveHead: 0.3, env: 0.6, aux: 5, finAlpha: 1 } };
};
MODELS.anomalocaris = (d) => {
  const b = new GB(), c = [0.5, 0.26, 0.16], c2 = [0.82, 0.55, 0.36], bel = [0.85, 0.75, 0.62];
  b.part({ rough: 0.36 });
  b.loft({ rings: 26, seg: 14, vLen: 1, fn: s => ({ z: lerp(0.36, -0.36, s), w: 0.2 * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, s * 0.88 + 0.1))), h: 0.12 * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.1))), flat: 0.35, sq: 2.3 }),
    col: (s, up) => mul3(mix3(bel, c, smooth(-0.4, 0.3, up)), Math.abs((s * 13) % 1 - 0.5) > 0.42 ? 0.72 : 1) });
  b.loft({ rings: 6, seg: 12, vLen: 0.2, fn: s => ({ z: lerp(0.46, 0.3, s), w: 0.15 * Math.sin(Math.PI * (0.18 + s * 0.6)) + 0.03, h: 0.1 * Math.sin(Math.PI * (0.2 + s * 0.6)) + 0.02, flat: 0.3 }), col: (s, up) => mix3(bel, mul3(c, 0.9), smooth(-0.4, 0.3, up)) });   // head
  for (const mx of [1, -1]) {
    b.part({ rough: 0.4, mark: 0, mx, t: 0.1 }); b.tube([[0.06, 0.03, 0.36], [0.115, 0.055, 0.37]], [0.018, 0.016], 5, c);
    b.mx = mx; gbEye(b, [0.135, 0.06, 0.372], 0.036, [1, 0.35, 0.2], [0.35, 0.25, 0.1]);
    // great frontal appendage: segmented, curling down and in, with spines
    const piv = [0.045, -0.01, 0.44]; b.part({ rough: 0.32, mark: 0.2, mode: 4, amp: 0.7, phase: mx * 0.6, pivot: piv, t: 0.03, mx });
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8, a = u * 2.3; pts.push([0.045 + 0.02 * u, -0.01 + 0.08 * (1 - Math.cos(a)) * -1 + 0.0, 0.44 + 0.19 * Math.sin(a) * (1 - 0.25 * u) + 0.02 * u]); }
    b.tube(pts, u => 0.03 * (1 - 0.72 * u), 6, u => mul3(c2, Math.abs((u * 11) % 1 - 0.5) > 0.38 ? 0.6 : 1));
    for (let i = 1; i < 8; i++) { const p = pts[i]; b.cone([p[0], p[1], p[2]], [p[0] - 0.012, p[1] - 0.045 * (1 - i / 10), p[2] - 0.035], 0.007, [0.3, 0.14, 0.08], 3); }
    // swimming flaps
    for (let i = 0; i < 12; i++) { const z = lerp(0.24, -0.27, i / 11), l = 0.2 * (0.5 + 0.5 * Math.sin(Math.PI * (i + 2.2) / 15));
      b.part({ rough: 0.36, mark: 0.4, fin: 1, mode: 2, amp: 0.42, phase: -i * 0.6, pivot: [0.07, 0, z], t: 0.5 - z, mx });
      b.fin([[0.07, 0.0, z + 0.04], [0.07, 0.0, z - 0.0], [0.07, 0.0, z - 0.04]], [[0.07 + l * 0.9, -0.02, z + 0.0], [0.07 + l, -0.025, z - 0.045], [0.07 + l * 0.7, -0.02, z - 0.09]], { c0: mul3(c, 0.95), c1: c2, rays: 4, rows: 2 }); }
    for (let i = 0; i < 3; i++) { const z = -0.31 - i * 0.035; b.part({ rough: 0.36, mark: 0.3, fin: 1, mx, t: 0.85 });
      b.fin([[0.015, 0.02, z + 0.03], [0.015, 0.02, z - 0.02]], [[0.12 - i * 0.02, 0.12, z - 0.07], [0.09 - i * 0.02, 0.11, z - 0.15]], { c0: mul3(c, 0.9), c1: c2, rays: 3, rows: 2 }); }
  }
  return { geo: b.build(), look: { skin: 'plate', bump: 0.5, bumpRep: [3, 5], rough: 0.36, pat: 1, patScale: 2.4, patStr: 0.35, mark: mul3(c, 0.45), waveAmp: 0.022, waveK: 4, waveHead: 0.25, env: 0.7, aux: 4.5 } };
};
MODELS.ottoia = (d) => {
  const b = new GB(), c = [0.62, 0.42, 0.36];
  b.part({ rough: 0.42 });
  b.loft({ rings: 22, seg: 10, vLen: 1, fn: s => ({ z: 0.42 - s * 0.92, w: 0.15 * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.12))), h: 0.15 * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.12))) }), col: ringCol(c, 34, 0.78) });
  b.part({ rough: 0.35, mark: 0, mode: 6, amp: 0.06, pivot: [0, 0, 0.4] });
  b.loft({ rings: 5, seg: 10, vLen: 0.1, fn: s => ({ z: 0.5 - s * 0.1, w: 0.035 + 0.06 * s, h: 0.035 + 0.06 * s }), col: (s) => mix3([0.8, 0.6, 0.5], c, s) });
  for (let i = 0; i < 10; i++) { const a = TAU * i / 10; b.cone([Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0.45], [Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0.485], 0.007, [0.25, 0.15, 0.1], 3); }
  return { geo: b.build(), look: { skin: 'smooth', bump: 0.6, rough: 0.42, waveAmp: 0.03, waveK: 6, waveHead: 0.4, env: 0.5 } };
};
MODELS.jellyfish = (d) => {
  const b = new GB(), c = [0.75, 0.7, 0.85];
  b.part({ rough: 0.2, mark: 0, fin: 1, t: 0 });
  b.dome([0, 0, 0], { rings: 5, seg: 16, h: 0.3, pw: 2.0, uRep: 16, vRep: 0.5, outline: () => 0.5, col: (r) => mix3([0.95, 0.9, 1.0], c, r) });
  b.part({ rough: 0.3, mark: 0, t: 0 }); b.ball([0, 0.12, 0], 0.16, [1, 0.6, 1], [0.9, 0.6, 0.7], 4, 8);
  for (let i = 0; i < 14; i++) { const a = TAU * i / 14, x = Math.cos(a), z = Math.sin(a);
    b.part({ rough: 0.3, mark: 0, t: 0, mode: 2, amp: 0.25, phase: i * 1.7, pivot: [x * 0.45, 0, z * 0.45] });
    b.tube([[x * 0.46, 0.0, z * 0.46], [x * 0.56, -0.12, z * 0.56], [x * 0.6, -0.3, z * 0.6]], [0.012, 0.008, 0.002], 3, [0.9, 0.75, 0.85]); }
  return { geo: b.build(), look: { skin: 'smooth', bump: 0.1, rough: 0.2, waveAmp: 0, env: 1.0, finAlpha: 0.75, aux: 2 } };
};
