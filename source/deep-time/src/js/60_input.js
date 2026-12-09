// ---------- input: keyboard, mouse and multi-touch ----------
const Input = {
  mx: 0, mz: 0, sprint: false, mode: null, keys: {}, q: {}, held: {}, stick: null, mouse: null, enabled: false, auto: null,
  take(n) { if (this.q[n]) { this.q[n] = false; return true; } return false; },
  setMode(m) { if (this.mode === m) return; this.mode = m; document.body.classList.toggle('touch', m === 'touch'); document.body.classList.toggle('keys', m === 'keys'); Bus.emit('inputmode', m); },
  init() {
    const K = this.keys, map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'bite', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyE: 'use', Enter: 'use' };
    window.addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (Quiz.cur) { Quiz.key(e.code); e.preventDefault(); return; } if (Clutch.open_ && Clutch.key(e.code)) { e.preventDefault(); return; }
      if (e.repeat) { if (map[e.code]) e.preventDefault(); return; }
      this.setMode('keys'); const k = map[e.code];
      if (k) { K[k] = true; if (k === 'bite' || k === 'use') this.q[k] = true; e.preventDefault(); }
      if (e.code === 'Escape' || e.code === 'KeyP') Bus.emit('key', 'pause'); else if (e.code === 'KeyM') Bus.emit('key', 'mute'); else if (e.code === 'KeyG') Bus.emit('key', 'guide');
    });
    window.addEventListener('keyup', e => { const k = map[e.code]; if (k) K[k] = false; });
    window.addEventListener('blur', () => { for (const k in K) K[k] = false; this.stick = null; this.mouse = null; this.held = {}; });
    window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') this.setMode('touch'); }, true);
    if (matchMedia && matchMedia('(pointer: coarse)').matches) this.setMode('touch');
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('gesturestart', e => e.preventDefault());
  },
  // called by the UI once the touch layer exists
  bindTouch(layer, stickEl, buttons) {
    this.stickEl = stickEl; this.knob = stickEl.firstElementChild; const home = () => { stickEl.style.left = ''; stickEl.style.top = ''; stickEl.style.bottom = ''; stickEl.style.opacity = ''; this.knob.style.transform = ''; };
    layer.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') { if (e.button !== 0) return; this.mouse = { x: e.clientX, y: e.clientY }; layer.setPointerCapture(e.pointerId); return; }
      this.setMode('touch'); e.preventDefault();
      if (this.stick || e.clientX > Gfx.w * 0.6) return;
      this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 };
      stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; stickEl.style.bottom = 'auto'; stickEl.style.opacity = '0.9'; try { layer.setPointerCapture(e.pointerId); } catch (er) { }
    });
    layer.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { if (this.mouse) { this.mouse.x = e.clientX; this.mouse.y = e.clientY; } return; }
      const s = this.stick; if (!s || s.id !== e.pointerId) return; const R = 52; let dx = e.clientX - s.ox, dy = e.clientY - s.oy; const d = hyp(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; } s.x = dx / R; s.y = dy / R; this.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    const up = e => { if (e.pointerType === 'mouse') { this.mouse = null; return; } if (this.stick && this.stick.id === e.pointerId) { this.stick = null; home(); } };
    layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
    for (const name in buttons) { const b = buttons[name];
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType !== 'mouse') this.setMode('touch'); this.held[name] = true; this.q[name] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er) { } });
      const rel = e => { this.held[name] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('lostpointercapture', rel); }
  },
  update() {
    const K = this.keys; let x = 0, z = 0;
    if (this.auto) { x = this.auto.x; z = this.auto.z; this.sprint = !!this.auto.sprint; if (this.auto.bite) this.q.bite = true; if (this.auto.use) this.q.use = true; this.mx = x; this.mz = z; return; }
    if (K.left) x -= 1; if (K.right) x += 1; if (K.up) z -= 1; if (K.down) z += 1;
    if (x || z) { const d = hyp(x, z); x /= d; z /= d; }
    else if (this.stick) { x = this.stick.x; z = this.stick.y; const d = hyp(x, z); if (d < 0.12) { x = 0; z = 0; } }
    else if (this.mouse) { const dx = this.mouse.x - Gfx.w / 2, dy = this.mouse.y - Gfx.h / 2, d = hyp(dx, dy), R = Math.min(Gfx.w, Gfx.h) * 0.22; if (d > 14) { const k = Math.min(1, d / R) / d; x = dx * k; z = dy * k; } }
    this.mx = x; this.mz = z; this.sprint = !!(K.sprint || this.held.sprint);
    if (K.bite || this.held.bite) this.q.bite = true;
  },
};
