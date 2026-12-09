// ---------- invertebrate models, part B: nautiloids, sea scorpions, ammonoids, and the land arthropods ----------
// straight-shelled nautiloid: banded cone, eyes, a crown of arms
MODELS.orthocone = (d, o) => {
  o = o || {}; const b = new GB(), sc = o.shell || [0.9, 0.84, 0.7], band = o.band || [0.62, 0.3, 0.16], body = o.body || [0.78, 0.45, 0.28], zA = 0.14, wA = o.wide || 0.2;
  b.part({ rough: 0.28, mark: 0 });
  b.loft({ rings: 22, seg: 12, vLen: 1, fn: s => ({ z: lerp(-0.5, zA, s), w: wA * Math.pow(s, 0.85) + 0.004, h: wA * 0.95 * Math.pow(s, 0.85) + 0.004 }),
    col: (s, up, side) => { const k = Math.sin(s * 46 + Math.abs(side) * 5.5) > 0.15 ? 1 : 0; return mix3(sc, band, k * smooth(-0.5, 0.4, up) * 0.85); } });
  b.part({ rough: 0.4, mark: 0.5 });
  b.loft({ rings: 6, seg: 10, vLen: 0.2, fn: s => ({ z: lerp(zA - 0.02, zA + 0.1, s), w: wA * (0.9 - 0.25 * s), h: wA * (0.85 - 0.25 * s) }), col: (s, up) => mix3(mul3(body, 1.15), body, smooth(-0.3, 0.4, up)) });
  for (const mx of [1, -1]) { b.mx = mx; gbEye(b, [wA * 0.4, 0.01, zA + 0.04], wA * 0.14, [1, 0.3, 0.1], [0.85, 0.8, 0.55]); }
  const na = 10; for (let i = 0; i < na; i++) { const a = TAU * i / na + 0.3, r = wA * 0.26, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.8, L = 0.26 + 0.06 * Math.sin(i * 2.1);
    b.part({ rough: 0.4, mark: 0, mode: Math.abs(Math.cos(a)) > 0.6 ? 5 : 4, amp: (Math.abs(Math.cos(a)) > 0.6 ? Math.sign(x) : Math.sign(y)) * -0.32, phase: i * 1.3, pivot: [x, y, zA + 0.08], t: 0.3 });
    b.tube([[x, y, zA + 0.08], [x * 1.5, y * 1.5, zA + 0.08 + L * 0.4], [x * 1.7, y * 1.7 - 0.01, zA + 0.08 + L * 0.75], [x * 1.3, y * 1.3 - 0.02, zA + 0.08 + L]], [wA * 0.085, wA * 0.07, wA * 0.045, 0.002], 5, u => mul3(body, 1 - 0.3 * u)); }
  return { geo: b.build(), look: { skin: 'smooth', bump: 0.25, rough: 0.28, waveAmp: 0.0, env: 0.9, aux: 2.2 } };
};
// coiled ammonoid, shown tilted so the spiral reads from above
MODELS.ammonoid = (d) => {
  const b = new GB(), sc = [0.86, 0.74, 0.56], band = [0.55, 0.3, 0.18], body = [0.8, 0.5, 0.32], ux = 0.82, uy = 0.57;
  const pts = [], rad = [], n = 44; for (let i = 0; i <= n; i++) { const th = -i / n * TAU * 2.1, r = 0.36 * Math.exp(th * 0.2); pts.push([Math.sin(th) * r * ux, Math.sin(th) * r * uy + 0.1, Math.cos(th) * r - 0.05]); rad.push(r * 0.36 + 0.004); }
  b.part({ rough: 0.25, mark: 0, t: 0.4 });
  b.tube(pts.slice().reverse(), rad.slice().reverse(), 9, u => mix3(sc, band, (Math.sin(u * 150) > 0.3 ? 0.8 : 0)), [uy, -ux, 0]);
  const p0 = pts[0]; b.part({ rough: 0.4, mark: 0, t: 0.2 }); b.ball([p0[0], p0[1], p0[2] + 0.03], rad[0] * 0.95, [1, 1, 1.1], body, 5, 8);
  for (const mx of [1, -1]) { gbEye(b, [p0[0] + mx * rad[0] * 0.7 * uy, p0[1] - mx * rad[0] * 0.7 * ux, p0[2] + 0.06], rad[0] * 0.3, [mx * uy, -mx * ux, 0.2], [0.85, 0.8, 0.5]); }
  for (let i = 0; i < 8; i++) { const a = TAU * i / 8, r = rad[0] * 0.5, x = p0[0] + Math.cos(a) * r * uy, y = p0[1] - Math.cos(a) * r * ux + Math.sin(a) * r * 0.5, z = p0[2] + 0.1;
    b.part({ rough: 0.4, mark: 0, mode: 4, amp: 0.3, phase: i, pivot: [x, y, z], t: 0.1 }); b.tube([[x, y, z], [x, y - 0.01, z + 0.1], [x, y - 0.03, z + 0.19]], [rad[0] * 0.2, rad[0] * 0.13, 0.002], 4, mul3(body, 0.9)); }
  const g = b.build(); g.userData.halfW = 0.3;
  return { geo: g, look: { skin: 'smooth', bump: 0.2, rough: 0.25, waveAmp: 0, env: 1.0, aux: 2 } };
};
// sea scorpions and true scorpions. o: {col, claws: 0|1|2 (2 = great grasping claws), paddles, sting (curled tail), spinyArms, telson: 'spike'|'fan'}
MODELS.eurypterid = (d, o) => {
  o = o || {}; const b = new GB(), c = o.col || [0.42, 0.34, 0.2], c2 = mul3(c, 1.3), dark = mul3(c, 0.6), wid = o.wide || 0.3, zc = 0.22;
  b.part({ rough: 0.34, mark: 0.5 });
  b.dome([0, 0.0, zc], { rings: 4, seg: 14, a0: 0, a1: Math.PI, h: 0.085, pw: 2.4, outline: th => { const cx = Math.cos(th), s = Math.sin(th); return hyp(cx * wid * 0.5, s * 0.2) / (hyp(cx, s) || 1); }, col: (r) => mul3(c, 0.9 + 0.25 * (1 - r)) });
  for (const mx of [1, -1]) { b.part({ rough: 0.12, mark: 0, mx, t: 0.2 }); b.ball([wid * 0.26, 0.06, zc + 0.1], 0.028, [0.7, 0.7, 1.6], [0.04, 0.03, 0.02], 4, 6); }
  const nPre = 7, nPost = 5, zPre = -0.12, zEnd = o.sting ? -0.26 : -0.36, segs = nPre + nPost;
  b.part({ rough: 0.34, mark: 0.5 });
  b.loft({ rings: nPre * 2, seg: 12, arc: [0, Math.PI], vLen: 0.35, fn: s => ({ z: lerp(zc, zPre, s), w: wid * (1.0 + 0.12 * Math.sin(Math.PI * s) - 0.25 * s), h: 0.15 * (1 - 0.2 * s), sq: 2.5 }), col: ringCol(c, nPre, 0.6) });
  if (!o.sting) { b.loft({ rings: nPost * 2, seg: 10, vLen: 0.3, fn: s => ({ z: lerp(zPre, zEnd, s), y: 0.03, w: wid * (0.74 - 0.5 * s), h: 0.075 * (1 - 0.4 * s), sq: 2.4 }), col: ringCol(c, nPost, 0.6) });
    b.part({ rough: 0.3, mark: 0 }); if (o.telson === 'fan') b.fin([[0.03, 0.03, zEnd], [0, 0.03, zEnd], [-0.03, 0.03, zEnd]], [[0.075, 0.03, zEnd - 0.12], [0, 0.03, zEnd - 0.15], [-0.075, 0.03, zEnd - 0.12]], { c0: c, c1: c2, rows: 2, rays: 2, thick: 0.008, axis: [0, 1, 0] });
    else b.cone([0, 0.03, zEnd + 0.01], [0, 0.03, -0.5], 0.022, dark, 5); }
  else { // scorpion tail: arches up and forward, ending in a sting
    const pts = []; for (let i = 0; i <= 7; i++) { const u = i / 7, a = u * 2.5; pts.push([0, 0.04 + 0.2 * (1 - Math.cos(a)) * 0.9, zPre - 0.2 * Math.sin(a) * (1 + 0.3 * u) - 0.02]); }
    b.part({ rough: 0.34, mark: 0.3, mode: 4, amp: -0.25, pivot: [0, 0.04, zPre], t: 0.7 }); b.tube(pts, u => 0.04 * (1 - 0.45 * u), 6, u => mul3(c, Math.abs((u * 6) % 1 - 0.5) > 0.4 ? 0.6 : 1));
    const e = pts[7]; b.ball(e, 0.036, [1, 1, 1.2], c2, 4, 6); b.cone([e[0], e[1], e[2] + 0.02], [e[0], e[1] - 0.05, e[2] + 0.09], 0.012, [0.15, 0.08, 0.05], 4); }
  for (const mx of [1, -1]) {
    const nl = o.sting ? 4 : 4; for (let i = 0; i < nl; i++) { const z = zc + 0.09 - i * 0.045, a = lerp(0.9, -0.5, i / (nl - 1)), L = (o.sting ? 0.26 : 0.2) * (0.8 + 0.12 * i), dx = Math.cos(a), dz = Math.sin(a);
      b.part({ rough: 0.34, mark: 0, mode: 1, amp: 0.32, phase: i * 1.6 + (mx > 0 ? 0 : Math.PI), pivot: [wid * 0.3, 0, z], t: 0.25, mx });
      b.tube([[wid * 0.3, 0.02, z], [wid * 0.3 + dx * L * 0.5, 0.07, z + dz * L * 0.5], [wid * 0.3 + dx * L, -0.07, z + dz * L]], [0.015, 0.012, 0.004], 4, dark);
      if (o.spinyArms && i === 0) for (let k = 0; k < 4; k++) { const u = 0.4 + k * 0.15; b.cone([wid * 0.3 + dx * L * u, 0.04, z + dz * L * u], [wid * 0.3 + dx * L * u - dz * 0.05, 0.0, z + dz * L * u + dx * 0.06], 0.006, dark, 3); } }
    if (o.paddles) { const z = zc - 0.03; b.part({ rough: 0.34, mark: 0.3, mode: 5, amp: 0.5, phase: 0, pivot: [wid * 0.32, 0, z], t: 0.3, mx });
      b.tube([[wid * 0.32, 0.01, z], [wid * 0.32 + 0.12, 0.0, z - 0.06]], [0.018, 0.015], 5, dark);
      b.fin([[wid * 0.32 + 0.11, 0.0, z - 0.03], [wid * 0.32 + 0.11, 0.0, z - 0.09]], [[wid * 0.32 + 0.24, 0.0, z - 0.06], [wid * 0.32 + 0.2, 0.0, z - 0.17]], { c0: c, c1: c2, rows: 2, rays: 2, thick: 0.01, axis: [0, 1, 0] }); }
    if (o.claws) { const big = o.claws > 1, L = big ? 0.3 : o.sting ? 0.2 : 0.1, piv = [big ? 0.04 : wid * 0.22, 0.0, zc + 0.16], a = big ? 0.25 : o.sting ? 0.75 : 0.4, dx = Math.sin(a), dz = Math.cos(a);
      b.part({ rough: 0.3, mark: 0, mode: 5, amp: big ? 0.35 : 0.3, phase: mx * 0.7, pivot: piv, t: 0.1, mx });
      const E = [piv[0] + dx * L * 0.55, 0.02, piv[2] + dz * L * 0.55], H = [piv[0] + dx * L * 0.7 - (o.sting ? 0.03 : 0), 0.02, piv[2] + dz * L * 0.9];
      b.tube([piv, E, H], [0.02, 0.022, big ? 0.03 : 0.034], 5, c); b.ball(H, big ? 0.035 : 0.04, [1, 0.6, 1.5], c2, 4, 6);
      b.cone([H[0] + 0.012, 0.02, H[2] + 0.02], [H[0] + 0.03, 0.02, H[2] + (big ? 0.14 : 0.1)], 0.014, dark, 4); b.cone([H[0] - 0.012, 0.02, H[2] + 0.02], [H[0] - 0.02, 0.02, H[2] + (big ? 0.13 : 0.09)], 0.012, dark, 4); }
  }
  const g = b.build(); g.userData.groundY = -0.07;
  return { geo: g, look: { skin: 'plate', bump: 0.7, bumpRep: [4, 4], rough: 0.34, pat: 1, patScale: 2, patStr: 0.3, mark: dark, waveAmp: o.sting ? 0.004 : 0.02, waveK: 3.5, waveHead: 0.2, env: 0.8, aux: 5, legsAlways: true } };
};
// millipedes and Arthropleura. o: {segs, wide, col, edge}
MODELS.myriapod = (d, o) => {
  o = o || {}; const b = new GB(), n = o.segs || 18, wid = o.wide || 0.09, c = o.col || [0.3, 0.2, 0.14], edge = o.edge || mul3(c, 1.5);
  b.part({ rough: 0.36, mark: 0.4 });
  b.loft({ rings: n * 2, seg: 10, arc: [-0.25, Math.PI + 0.25], vLen: 1, fn: s => ({ z: 0.46 - s * 0.94, w: wid * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.06))) * (1 + 0.07 * Math.sin(s * n * TAU)), h: wid * (o.flat ? 0.34 : 0.75), sq: o.flat ? 3 : 2.2 }),
    col: (s, up, side) => mul3(mix3(edge, c, smooth(0.5, 0.95, 1 - Math.abs(side) * (o.flat ? 1 : 0))), Math.abs((s * n) % 1 - 0.5) > 0.4 ? 0.55 : 1) });
  b.ball([0, 0.0, 0.47], wid * 0.36, [1.1, 0.7, 1], mul3(c, 1.1), 5, 8);
  for (const mx of [1, -1]) { b.part({ rough: 0.4, mark: 0, mode: 5, amp: 0.3, phase: mx, pivot: [0.01, 0, 0.5], t: 0, mx }); b.tube([[wid * 0.12, 0.01, 0.5], [wid * 0.5, 0.02, 0.56], [wid * 0.8, 0.0, 0.6]], [wid * 0.05, wid * 0.04, 0.001], 4, c);
    const legs = Math.min(n, 30); for (let i = 0; i < legs; i++) { const z = 0.42 - (i + 0.5) / legs * 0.86, k = 0.55 + 0.45 * Math.sin(Math.PI * (i + 0.5) / legs), x0 = wid * 0.4 * k, L = wid * (o.flat ? 0.42 : 0.7) * k;
      b.part({ rough: 0.36, mark: 0, mode: 1, amp: 0.4, phase: i * 0.9 + (mx > 0 ? 0 : 0.6), pivot: [x0, 0, z], t: 0.5 - z, mx });
      b.tube([[x0, -wid * 0.05, z], [x0 + L * 0.6, 0.0, z], [x0 + L, -wid * (o.flat ? 0.2 : 0.4), z - 0.004]], [wid * 0.045, wid * 0.035, wid * 0.012], 3, mul3(c, 0.8)); } }
  const g = b.build(); g.userData.groundY = -wid * (o.flat ? 0.2 : 0.4);
  return { geo: g, look: { skin: 'plate', bump: 0.6, bumpRep: [3, 8], rough: 0.36, waveAmp: 0.012, waveK: 9, waveHead: 0.6, env: 0.7, legsAlways: true } };
};
// spider-like trigonotarbid
MODELS.trigonotarbid = (d) => {
  const b = new GB(), c = [0.3, 0.2, 0.14], c2 = [0.45, 0.3, 0.2];
  b.part({ rough: 0.35, mark: 0.3 }); b.ball([0, 0.1, 0.2], 0.17, [1, 0.6, 1.1], c2, 5, 8);
  b.loft({ rings: 12, seg: 10, vLen: 0.5, fn: s => ({ z: lerp(0.08, -0.48, s), y: 0.11, w: 0.36 * Math.sin(Math.PI * (0.12 + s * 0.8)), h: 0.2 * Math.sin(Math.PI * (0.12 + s * 0.8)) }), col: ringCol(c, 7, 0.62) });
  for (const mx of [1, -1]) { b.part({ rough: 0.2, mark: 0, mx, t: 0.2 }); b.ball([0.05, 0.18, 0.3], 0.02, [1, 1, 1], [0.03, 0.02, 0.02], 3, 5);
    for (let i = 0; i < 4; i++) { const a = lerp(0.95, -0.75, i / 3), L = 0.42, dx = Math.cos(a), dz = Math.sin(a), z = 0.26 - i * 0.05;
      b.part({ rough: 0.35, mark: 0, mode: 1, amp: 0.35, phase: i * 1.6 + (mx > 0 ? 0 : Math.PI), pivot: [0.1, 0.1, z], t: 0.3, mx });
      b.tube([[0.1, 0.1, z], [0.1 + dx * L * 0.5, 0.24, z + dz * L * 0.5], [0.1 + dx * L, 0.0, z + dz * L]], [0.022, 0.018, 0.005], 4, c); } }
  const g = b.build(); g.userData.groundY = 0.0;
  return { geo: g, look: { skin: 'plate', bump: 0.6, rough: 0.35, waveAmp: 0.0, env: 0.6, legsAlways: true } };
};
// roach-like insect
MODELS.roachoid = (d) => {
  const b = new GB(), c = [0.36, 0.22, 0.12], w = [0.5, 0.34, 0.18];
  b.part({ rough: 0.3, mark: 0.2 });
  b.dome([0, 0.02, 0.25], { rings: 3, seg: 12, h: 0.08, outline: th => { const cx = Math.cos(th), s = Math.sin(th); return hyp(cx * 0.2, s * 0.16) / (hyp(cx, s) || 1); }, col: (r) => mul3(c, 1.2 - 0.3 * r) });
  for (const mx of [1, -1]) { b.part({ rough: 0.25, mark: 0.2, fin: 0, mx }); const base = [], tip = []; for (let i = 0; i <= 5; i++) { const u = i / 5; base.push([0.0, 0.07 - 0.03 * u, 0.2 - u * 0.62]); tip.push([0.2 * Math.sin(Math.PI * (0.15 + u * 0.8)), 0.03, 0.18 - u * 0.66]); }
    b.fin(base, tip, { c0: w, c1: mul3(w, 0.75), rays: 9, rows: 3 });
    b.part({ rough: 0.4, mark: 0, mode: 5, amp: 0.3, phase: mx, pivot: [0.03, 0.03, 0.4], t: 0, mx }); b.tube([[0.03, 0.03, 0.4], [0.16, 0.05, 0.62], [0.3, 0.03, 0.82]], [0.008, 0.006, 0.001], 3, c);
    for (let i = 0; i < 3; i++) { const a = lerp(0.8, -0.8, i / 2), L = 0.3, dx = Math.cos(a), dz = Math.sin(a), z = 0.22 - i * 0.11;
      b.part({ rough: 0.35, mark: 0, mode: 1, amp: 0.4, phase: i * 2.1 + (mx > 0 ? 0 : Math.PI), pivot: [0.08, 0.02, z], t: 0.3, mx });
      b.tube([[0.08, 0.02, z], [0.08 + dx * L * 0.5, 0.08, z + dz * L * 0.5], [0.08 + dx * L, -0.04, z + dz * L]], [0.016, 0.012, 0.004], 3, mul3(c, 0.8)); } }
  const g = b.build(); g.userData.groundY = -0.04;
  return { geo: g, look: { skin: 'plate', bump: 0.4, rough: 0.3, waveAmp: 0, env: 0.9, legsAlways: true } };
};
// giant griffinfly
MODELS.meganeura = (d) => {
  const b = new GB(), c = [0.2, 0.3, 0.22], c2 = [0.4, 0.5, 0.25], wing = [0.82, 0.85, 0.75];
  b.part({ rough: 0.3, mark: 0.3 });
  b.loft({ rings: 16, seg: 8, vLen: 1, fn: s => ({ z: lerp(0.2, -0.5, s), w: 0.045 * (1 - 0.5 * s) + 0.03 * (1 - smooth(0, 0.25, s)), h: 0.045 * (1 - 0.5 * s) + 0.035 * (1 - smooth(0, 0.25, s)) }), col: ringCol(c, 10, 0.6) });
  b.ball([0, 0.01, 0.25], 0.06, [1.1, 1, 1.1], c2, 5, 8); b.ball([0, 0.01, 0.34], 0.045, [1.2, 0.9, 0.9], c, 4, 8);
  for (const mx of [1, -1]) { b.mx = mx; gbEye(b, [0.04, 0.025, 0.36], 0.038, [1, 0.5, 0.4], [0.3, 0.5, 0.45]);
    for (let k = 0; k < 2; k++) { const z = 0.27 - k * 0.09, L = k ? 0.5 : 0.55; b.part({ rough: 0.15, mark: 0, fin: 1, mode: 2, amp: 0.5, phase: k * 0.9, pivot: [0.03, 0.04, z], t: 0.25, mx });
      const base = [], tip = []; for (let i = 0; i <= 6; i++) { const u = i / 6; base.push([0.03 + L * u, 0.045, z + 0.02 + 0.01 * Math.sin(u * 3)]); tip.push([0.03 + L * u, 0.045, z - 0.02 - 0.085 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08))]); }
      b.fin(base, tip, { c0: wing, c1: wing, rays: 26, rows: 2 }); }
    for (let i = 0; i < 3; i++) { b.part({ rough: 0.4, mark: 0, t: 0.25, mx }); b.tube([[0.03, -0.02, 0.28 - i * 0.04], [0.07, -0.07, 0.3 - i * 0.03], [0.05, -0.11, 0.34 - i * 0.03]], [0.008, 0.006, 0.002], 3, c); } }
  const g = b.build(); g.userData.groundY = -0.11; g.userData.halfW = 0.2;
  return { geo: g, look: { skin: 'plate', bump: 0.3, rough: 0.3, waveAmp: 0.004, waveK: 3, env: 1.0, aux: 34, finAlpha: 0.55 } };
};
