// ---------- narration: a documentary voice-over, queued, subtitled, and silent where no recording exists ----------
// NARR_LINES ({id, text}) comes from narration.json and NARR_HAVE (ids with an mp3 in dist/audio) from the build.
// Only files known to exist are requested: any request for a missing file would log an error in the browser console.
const NARR = {}; NARR_LINES.forEach(l => NARR[l.id] = l.text);
const Narr = {
  q: [], cur: null, done: {}, el: null, unlocked: false, timer: 0, have: {}, played: [],
  init() { NARR_HAVE.forEach(id => this.have[id] = 1); if (/[?&]audio=all\b/.test(location.search)) NARR_LINES.forEach(l => this.have[l.id] = 1);      // ?audio=all: assume every recording is present (no rebuild needed)
    const first = () => { if (this.unlocked) return; this.unlocked = true; try { this.el = new Audio(); this.el.preload = 'auto'; } catch (e) { this.el = null; } this.prime(); if (G.state === 'title') this.say('title'); this.pump(); };
    window.addEventListener('pointerdown', first, true); window.addEventListener('keydown', first, true);
    document.addEventListener('visibilitychange', () => { if (!this.el || !this.cur) return; try { if (document.hidden) this.el.pause(); else if (this.playing) this.el.play().catch(() => { }); } catch (e) { } }); },
  // play a moment of silence inside the first tap, so phones that only allow sound started by a touch let later lines play
  prime() { if (!this.el || !Object.keys(this.have).length) return; try { const n = 400, b = new Uint8Array(44 + n), dv = new DataView(b.buffer), W = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
      W(0, 'RIFF'); dv.setUint32(4, 36 + n, true); W(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); W(36, 'data'); dv.setUint32(40, n, true); b.fill(128, 44);
      this.el.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); const p = this.el.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { } },
  // once: say a line only the first time in a lineage (the default)
  say(id, again) { if (!G.settings.narr || !NARR[id] || Game.botOn) return; if (!again && this.done[id]) return; this.done[id] = 1; if (this.cur === id || this.q.includes(id)) return; if (this.q.length >= 3) this.q.shift(); this.q.push(id); this.pump(); },
  pump() {
    if (this.cur || !this.q.length || !this.unlocked) return; const id = this.q.shift(), text = NARR[id]; this.cur = id; this.played.push(id); if (this.played.length > 40) this.played.shift();
    const s = $('#subs'); s.textContent = text; s.className = ''; this.top_ = null; this.place(); Audio_.duck(true);
    const est = 1400 + text.split(' ').length * 380; let ended = false;
    const finish = () => { if (ended) return; ended = true; clearTimeout(this.timer); this.playing = false; this.cur = null; this.top_ = null; s.classList.add('hidden'); document.body.classList.remove('subs-on'); Audio_.duck(false); setTimeout(() => this.pump(), 450); };
    this.finish = finish;
    if (this.have[id] && this.el) { const a = this.el; try { a.onended = finish; a.onerror = () => { this.have[id] = 0; this.timer = setTimeout(finish, est); }; a.src = 'audio/' + id + '.mp3'; a.volume = clamp(G.settings.narrVol, 0, 1); this.playing = true;
        const p = a.play(); if (p && p.catch) p.catch(() => { this.playing = false; clearTimeout(this.timer); this.timer = setTimeout(finish, est); }); this.timer = setTimeout(finish, est * 2 + 9000); } catch (e) { this.timer = setTimeout(finish, est); } }
    else this.timer = setTimeout(finish, est);
  },
  // subtitles sit above the controls in play, and in a band at the top of every other screen
  place() { if (!this.cur) return; const top = G.state !== 'play' || G.paused || Guide.isOpen; if (top === this.top_) return; this.top_ = top; $('#subs').classList.toggle('top', top); document.body.classList.toggle('subs-on', top); },
  apply() { if (this.el) this.el.volume = clamp(G.settings.narrVol, 0, 1); if (!G.settings.narr) { this.q.length = 0; if (this.el) { try { this.el.pause(); } catch (e) { } } if (this.finish && this.cur) this.finish(); } },
};
