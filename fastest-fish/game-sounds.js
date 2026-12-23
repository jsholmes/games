// game-sounds.js — Enhanced game sound effects for Fish Top Trumps
// Web Audio API oscillator synthesis — NO external audio files
// Shares mute state with sounds.js via localStorage key 'fish-sound-muted'

(function() {
  let _ctx = null;

  function _ensureCtx() {
    if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (_ctx.state === 'suspended') _ctx.resume();
    return _ctx;
  }

  function _isMuted() {
    return localStorage.getItem('fish-sound-muted') === 'true';
  }

  function _play(fn) {
    if (_isMuted()) return;
    try { fn(_ensureCtx()); } catch(e) { /* swallow audio errors */ }
  }

  function _vibrate(pattern) {
    if (!_isMuted() && navigator.vibrate) navigator.vibrate(pattern || [30]);
  }

  // Card flip — quick whoosh sweep
  window.playCardFlip = function() {
    _vibrate([30]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      for (var i = 0; i < 3; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(180 + i * 160, t);
        o.frequency.exponentialRampToValueAtTime(850 + i * 220, t + 0.09);
        o.frequency.exponentialRampToValueAtTime(70, t + 0.2);
        g.gain.setValueAtTime(0.045, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g).connect(ctx.destination);
        o.start(t); o.stop(t + 0.25);
      }
    });
  };

  // Drumroll — building tension with accelerating hits
  window.playDrumroll = function() {
    _vibrate([20, 30, 20, 30, 20, 30, 20]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      var duration = 1.0;
      var hits = 16;
      for (var i = 0; i < hits; i++) {
        var progress = i / hits;
        // Accelerating spacing: hits get closer together
        var offset = duration * (1 - Math.pow(1 - progress, 1.5));
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        var freq = 100 + Math.random() * 30 + progress * 40;
        o.frequency.setValueAtTime(freq, t + offset);
        o.frequency.exponentialRampToValueAtTime(70, t + offset + 0.04);
        g.gain.setValueAtTime(0.05 + progress * 0.1, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.05);
        o.connect(g).connect(ctx.destination);
        o.start(t + offset); o.stop(t + offset + 0.06);
      }
      // Final hit
      var oh = ctx.createOscillator();
      var gh = ctx.createGain();
      oh.type = 'triangle';
      oh.frequency.setValueAtTime(160, t + duration);
      oh.frequency.exponentialRampToValueAtTime(60, t + duration + 0.08);
      gh.gain.setValueAtTime(0.18, t + duration);
      gh.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.1);
      oh.connect(gh).connect(ctx.destination);
      oh.start(t + duration); oh.stop(t + duration + 0.12);
    });
  };

  // Win round — bright ascending C5-E5-G5
  window.playWin = function() {
    _vibrate([30]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      var notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach(function(freq, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.1);
        g.gain.setValueAtTime(0.2, t + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.3);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.35);
        // Harmonic shimmer
        var o2 = ctx.createOscillator();
        var g2 = ctx.createGain();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(freq * 2, t + i * 0.1);
        g2.gain.setValueAtTime(0.06, t + i * 0.1);
        g2.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.25);
        o2.connect(g2).connect(ctx.destination);
        o2.start(t + i * 0.1); o2.stop(t + i * 0.1 + 0.3);
      });
    });
  };

  // Lose round — descending E4-C4
  window.playLose = function() {
    _vibrate([50]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      var notes = [329.63, 261.63]; // E4, C4
      notes.forEach(function(freq, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.18);
        g.gain.setValueAtTime(0.15, t + i * 0.18);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.18 + 0.4);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.18); o.stop(t + i * 0.18 + 0.45);
      });
    });
  };

  // Tie — neutral sustained tone
  window.playTie = function() {
    _vibrate([20]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(440, t);
      o.frequency.linearRampToValueAtTime(450, t + 0.2);
      o.frequency.linearRampToValueAtTime(440, t + 0.4);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.55);
    });
  };

  // Game win — triumphant 5-note ascending fanfare
  window.playGameWin = function() {
    _vibrate([30, 50, 30, 50, 80]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
      notes.forEach(function(freq, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = i < 3 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.13);
        g.gain.setValueAtTime(0.2, t + i * 0.13);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.13 + 0.4);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.13); o.stop(t + i * 0.13 + 0.45);
        // Octave doubling on last two notes
        if (i >= 3) {
          var o2 = ctx.createOscillator();
          var g2 = ctx.createGain();
          o2.type = 'sine';
          o2.frequency.setValueAtTime(freq / 2, t + i * 0.13);
          g2.gain.setValueAtTime(0.1, t + i * 0.13);
          g2.gain.exponentialRampToValueAtTime(0.001, t + i * 0.13 + 0.35);
          o2.connect(g2).connect(ctx.destination);
          o2.start(t + i * 0.13); o2.stop(t + i * 0.13 + 0.4);
        }
      });
    });
  };

  // Game lose — slow descending sad melody
  window.playGameLose = function() {
    _vibrate([100]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      var notes = [392, 349.23, 311.13, 261.63, 196]; // G4 F4 Eb4 C4 G3
      notes.forEach(function(freq, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.22);
        g.gain.setValueAtTime(0.14 - i * 0.015, t + i * 0.22);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.22 + 0.45);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.22); o.stop(t + i * 0.22 + 0.5);
      });
    });
  };

  // Splash — underwater bubble sounds
  window.playSplash = function() {
    _vibrate([15, 20, 15]);
    _play(function(ctx) {
      var t = ctx.currentTime;
      for (var i = 0; i < 8; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'sine';
        var startFreq = 400 + Math.random() * 900;
        var delay = i * 0.045 + Math.random() * 0.03;
        o.frequency.setValueAtTime(startFreq, t + delay);
        o.frequency.exponentialRampToValueAtTime(55 + Math.random() * 45, t + delay + 0.13);
        g.gain.setValueAtTime(0.07 + Math.random() * 0.05, t + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.14);
        o.connect(g).connect(ctx.destination);
        o.start(t + delay); o.stop(t + delay + 0.18);
      }
    });
  };

})();
