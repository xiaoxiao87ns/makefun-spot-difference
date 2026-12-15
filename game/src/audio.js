// Synthesized sound: Web Audio bleeps only, no audio files. Fully guarded
// so headless tests (no AudioContext) can toggle mute and fire cues safely.
(function (g) {
  'use strict';
  var TT = g.TT = g.TT || {};

  var ctx = null, master = null, unlocked = false;

  function ensureCtx() {
    if (ctx) return ctx;
    if (!unlocked) return null; // browsers require a user gesture first
    var AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, when) {
    var c = ensureCtx();
    if (!c || TT.audioMuted) return;
    var t0 = c.currentTime + (when || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, when) {
    var c = ensureCtx();
    if (!c || TT.audioMuted) return;
    var t0 = c.currentTime + (when || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buf;
    var gain = c.createGain();
    gain.gain.value = vol || 0.12;
    src.connect(gain); gain.connect(master);
    src.start(t0);
  }

  TT.audioMuted = false;
  TT.setMuted = function (m) {
    TT.audioMuted = !!m;
    if (master) master.gain.value = m ? 0 : 0.5;
    return TT.audioMuted;
  };
  TT.toggleMute = function () { return TT.setMuted(!TT.audioMuted); };

  TT.sfx = function (name, arg) {
    if (TT.audioMuted) return;
    try {
      if (name === 'find') {
        var step = Math.min(arg || 0, 9);
        tone(620 + step * 55, 0.12, 'square', 0.11);
        tone(930 + step * 55, 0.14, 'triangle', 0.1, null, 0.06);
      } else if (name === 'wrong') {
        tone(170, 0.2, 'sawtooth', 0.15, 90);
        noiseBurst(0.14, 0.12);
      } else if (name === 'lens') {
        [880, 1174, 1568].forEach(function (f, i) { tone(f, 0.16, 'sine', 0.12, null, i * 0.07); });
      } else if (name === 'bank') {
        tone(990, 0.12, 'square', 0.12);
        tone(1480, 0.2, 'square', 0.12, null, 0.09);
      } else if (name === 'win') {
        [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, null, i * 0.12); });
      } else if (name === 'click') {
        tone(660, 0.07, 'square', 0.08);
      } else if (name === 'already') {
        tone(440, 0.09, 'sine', 0.08);
      }
    } catch (e) { /* audio is decoration; never break play */ }
  };

  TT.unlockAudio = function () {
    unlocked = true;
    var c = ensureCtx();
    if (c && c.state === 'suspended') c.resume();
    return !!c;
  };
})(typeof window !== 'undefined' ? window : globalThis);
