/* Tumbleyard — audio: tiny WebAudio synth for thuds, clicks, booms.
   No audio files: every sound is synthesized. Silent until the first
   user gesture (browser autoplay rules), and safe to call headless. */
(function () {
  'use strict';
  var TY = window.TY = window.TY || {};

  function makeAudio() {
    return { ctx: null, master: null, muted: false, lastThud: 0 };
  }

  function ensure(a) {
    if (a.ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      a.ctx = new AC();
      a.master = a.ctx.createGain();
      a.master.gain.value = 0.4;
      a.master.connect(a.ctx.destination);
    } catch (e) { return false; }
    return true;
  }

  function noiseBuffer(ctx, seconds) {
    var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function thud(a, speed) {
    if (!ensure(a) || a.muted) return;
    var now = a.ctx.currentTime;
    if (now - a.lastThud < 0.03) return;
    a.lastThud = now;
    var vol = Math.min(0.5, speed / 1400);
    var src = a.ctx.createBufferSource();
    src.buffer = noiseBuffer(a.ctx, 0.12);
    var filt = a.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 300 + Math.min(900, speed);
    var g = a.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filt); filt.connect(g); g.connect(a.master);
    src.start(now); src.stop(now + 0.13);
    var osc = a.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120 + speed * 0.08, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.1);
    var g2 = a.ctx.createGain();
    g2.gain.setValueAtTime(vol * 0.7, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g2); g2.connect(a.master);
    osc.start(now); osc.stop(now + 0.12);
  }

  function click(a) {
    if (!ensure(a) || a.muted) return;
    var now = a.ctx.currentTime;
    var osc = a.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 880;
    var g = a.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g); g.connect(a.master);
    osc.start(now); osc.stop(now + 0.06);
  }

  function shatterSound(a) {
    if (!ensure(a) || a.muted) return;
    var now = a.ctx.currentTime;
    var src = a.ctx.createBufferSource();
    src.buffer = noiseBuffer(a.ctx, 0.2);
    var filt = a.ctx.createBiquadFilter();
    filt.type = 'highpass'; filt.frequency.value = 2400;
    var g = a.ctx.createGain();
    g.gain.setValueAtTime(0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(filt); filt.connect(g); g.connect(a.master);
    src.start(now); src.stop(now + 0.21);
  }

  function boomSound(a) {
    if (!ensure(a) || a.muted) return;
    var now = a.ctx.currentTime;
    var src = a.ctx.createBufferSource();
    src.buffer = noiseBuffer(a.ctx, 0.5);
    var filt = a.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 500;
    var g = a.ctx.createGain();
    g.gain.setValueAtTime(0.6, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    src.connect(filt); filt.connect(g); g.connect(a.master);
    src.start(now); src.stop(now + 0.51);
    var osc = a.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.4);
    var g2 = a.ctx.createGain();
    g2.gain.setValueAtTime(0.5, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g2); g2.connect(a.master);
    osc.start(now); osc.stop(now + 0.43);
  }

  function fanfare(a) {
    if (!ensure(a) || a.muted) return;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      var now = a.ctx.currentTime + i * 0.09;
      var osc = a.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = notes[i];
      var g = a.ctx.createGain();
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g); g.connect(a.master);
      osc.start(now); osc.stop(now + 0.23);
    }
  }

  TY.Audio = {
    makeAudio: makeAudio, ensure: ensure, thud: thud, click: click,
    shatterSound: shatterSound, boomSound: boomSound, fanfare: fanfare
  };
})();
