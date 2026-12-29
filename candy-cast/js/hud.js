// What you see on top of the picture while you fish: hints, the line gauge, the bite ring and the big button.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
// Only touch the page when something really changed. That keeps the game quick.
const text = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
const show = (e, on) => { on = !!on; if (e._s !== on) { e._s = on; e.classList.toggle('show', on); } };
const cls = (e, c) => { if (e._c !== c) { e._c = c; e.className = c; if (e._s) e.classList.add('show'); } };

export function createHud(root) {
  root.innerHTML = '';
  const edge = el('div', 'edge', '', root), flash = el('div', 'flash', '', root), hint = el('div', 'hint', '', root), cam = el('div', 'cam', '<b>Under water</b><i>⇄</i>', root);
  const gauge = el('div', 'gauge', '', root), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 112');
  const AR = 'M 16 104 A 84 84 0 0 1 184 104', path = (c, w, d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d || AR); p.setAttribute('fill', 'none'); p.setAttribute('stroke', c); p.setAttribute('stroke-width', w); p.setAttribute('stroke-linecap', 'round'); svg.appendChild(p); return p; };
  path('none', 0, 'M 16 104 A 84 84 0 0 1 184 104 Z').setAttribute('fill', 'rgba(8,22,34,.55)');  path('rgba(255,255,255,.75)', 19); path('#10283a', 15); path('#d4283a', 15).setAttribute('stroke-dasharray', '40 400'); const red = svg.lastChild; red.setAttribute('stroke-dashoffset', '-224'); red.setAttribute('stroke-linecap', 'butt'); red.setAttribute('opacity', '.55');
  const arc = path('#4cd06a', 11); arc.setAttribute('stroke-dasharray', '0 400'); gauge.appendChild(svg);
  const out = el('div', 'out', '<span>0 ft</span><small>line out</small>', gauge), outN = out.firstChild, bar = el('div', 'fishbar', '<u></u><s>Fish energy</s>', gauge), stam = bar.firstChild, barT = bar.lastChild;
  const bite = el('div', 'bite', '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" fill="rgba(210,20,45,.45)" stroke="rgba(255,255,255,.35)" stroke-width="7"/><circle cx="50" cy="50" r="43" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="271 271"/></svg><b>TAP!</b>', root), ring = bite.querySelectorAll('circle')[1];
  const power = el('div', 'power', '<u></u>', root), back = el('button', 'back', '↩ Reel in', root), act = el('button', 'act', 'Hold to cast', root), drag = el('label', 'drag', 'Reel brake<input type="range" min="0" max="100" value="50" aria-label="Reel brake">', root);
  const steer = el('div', 'steer', '', root), got = el('div', 'got', '', root), away = el('div', 'away', '', root);
  let flashT = 0, awayT = 0;
  const H = {
    root, act, backBtn: back, cam, dragInput: drag.lastChild,
    hint(t, kind) { if (t) text(hint, t); show(hint, t); const c = 'hint' + (kind ? ' ' + kind : ''); cls(hint, c); },
    button(label, c) { text(act, label); cls(act, 'act' + (c ? ' ' + c : '') + (H.down ? ' down' : '')); },
    power(v) { show(power, v >= 0); if (v >= 0) power.firstChild.style.height = v * 100 + '%'; },
    back(on) { show(back, on); }, drag(on) { show(drag, on); },
    bite(left) { show(bite, left > 0); if (left > 0) ring.setAttribute('stroke-dashoffset', (1 - left) * 271); },
    // t: how tight, 0..1. feet of line out. stamina 0..1 of the fish
    gauge(on, t, feet, stamina, danger, name) {
      show(gauge, on); edge.style.opacity = on && danger === 'snap' ? .35 + .45 * Math.abs(Math.sin(performance.now() / 90)) : 0; if (!on) return;
      arc.setAttribute('stroke-dasharray', Math.max(.1, t * 264).toFixed(1) + ' 400'); arc.setAttribute('stroke', `hsl(${Math.round(138 - 138 * Math.pow(Math.max(0, t - .25) / .75, .9))} 82% ${t > .8 ? 55 : 50}%)`);
      const s = Math.max(0, t - .7) * 14; svg.style.transform = s > .05 ? `translate(${(Math.random() - .5) * s}px,${(Math.random() - .5) * s}px)` : '';
      text(outN, Math.max(0, Math.round(feet)) + ' ft'); stam.style.width = Math.round(stamina * 100) + '%'; text(barT, stamina < .12 ? 'It is tired out!' : name);
    },
    steer(dir, good) { steer.style.opacity = dir ? (good ? 1 : .6) : 0; if (dir) { text(steer, dir > 0 ? '➡' : '⬅'); steer.style.transform = `translateX(${dir > 0 ? 90 : -190}%)`; steer.style.color = good ? '#8dff9a' : '#fff'; } },
    got(html) { if (html) got.innerHTML = html; show(got, html); },
    away(title, tip) { if (title) { away.textContent = ''; away.append(title); el('small', '', '', away).textContent = tip; awayT = 3.6; } show(away, title); },
    flash(k = .7) { flashT = k; },
    camBox(r, label) { const s = cam.style; if (cam._k !== r.key) { cam._k = r.key; s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px'; } show(cam, r.on); text(cam.firstChild, label); },
    tick(dt) { if (flashT > 0 || flash._o) { flashT = Math.max(0, flashT - dt * 2.5); flash._o = flashT; flash.style.opacity = flashT; } if (awayT > 0 && (awayT -= dt) <= 0) show(away, false); },
  };
  return H;
}
