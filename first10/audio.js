window.PP = window.PP || {};
(function (PP) {
  let ctx = null, master = null, enabled = true;
  let noiseBuf = null;
  let shown = -1e9; document.addEventListener('visibilitychange', () => { if (!document.hidden) shown = performance.now(); });
  function ensure() {
    if (ctx) { if (ctx.state !== 'running' && performance.now() - shown > 1000) ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function env(g, t, a, peak, dcy) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }
  function tone(freq, t, opt) {
    opt = opt || {};
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + (opt.glide || opt.d || 0.2));
    env(g, t, opt.a || 0.005, opt.v || 0.3, opt.d || 0.2);
    o.connect(g);
    if (opt.filter) {
      const f = ctx.createBiquadFilter();
      f.type = opt.filter; f.frequency.value = opt.fq || 1200; f.Q.value = opt.q || 1;
      g.connect(f); f.connect(master);
    } else g.connect(master);
    o.start(t); o.stop(t + (opt.a || 0.005) + (opt.d || 0.2) + 0.05);
  }
  function noise(t, opt) {
    opt = opt || {};
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = opt.type || 'bandpass';
    f.frequency.setValueAtTime(opt.f || 1500, t);
    if (opt.fto) f.frequency.exponentialRampToValueAtTime(opt.fto, t + (opt.d || 0.2));
    f.Q.value = opt.q || 1;
    const g = ctx.createGain();
    env(g, t, opt.a || 0.003, opt.v || 0.3, opt.d || 0.15);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.5); s.stop(t + (opt.a || 0.003) + (opt.d || 0.15) + 0.05);
  }
  const S = {
    tap() { const t = ctx.currentTime; tone(1800, t, { type: 'triangle', v: 0.08, d: 0.04 }); },
    select() {
      const t = ctx.currentTime;
      noise(t, { f: 2600, q: 4, v: 0.25, d: 0.05 });
      tone(660, t, { type: 'triangle', v: 0.12, d: 0.09 });
    },
    deselect() { const t = ctx.currentTime; tone(420, t, { type: 'triangle', v: 0.08, d: 0.07 }); },
    slide() { const t = ctx.currentTime; noise(t, { type: 'bandpass', f: 500, fto: 1600, q: 0.8, v: 0.16, a: 0.04, d: 0.22 }); },
    hop() { const t = ctx.currentTime; noise(t, { f: 900, fto: 2400, q: 1.2, v: 0.14, a: 0.03, d: 0.18 }); },
    clack() {
      const t = ctx.currentTime;
      noise(t, { f: 1900, q: 6, v: 0.5, d: 0.06 });
      tone(300, t, { type: 'sine', to: 140, v: 0.35, d: 0.12 });
    },
    capture() {
      const t = ctx.currentTime;
      noise(t, { f: 1400, q: 1.5, v: 0.7, d: 0.09 });
      noise(t + 0.02, { type: 'lowpass', f: 900, v: 0.5, d: 0.25 });
      tone(170, t, { type: 'sine', to: 55, v: 0.55, d: 0.28 });
      for (let i = 0; i < 5; i++) noise(t + 0.05 + i * 0.035, { f: 2500 + Math.random() * 2000, q: 8, v: 0.18, d: 0.03 });
    },
    bounce() {
      const t = ctx.currentTime;
      tone(1200, t, { type: 'square', v: 0.12, d: 0.08, filter: 'lowpass', fq: 3000 });
      tone(1800, t + 0.02, { type: 'sine', v: 0.18, d: 0.35 });
      tone(2700, t + 0.02, { type: 'sine', v: 0.08, d: 0.3 });
    },
    banner() {
      const t = ctx.currentTime;
      noise(t, { type: 'highpass', f: 1200, v: 0.07, a: 0.08, d: 0.35 });
      tone(880, t + 0.05, { type: 'sine', v: 0.05, d: 0.3 });
    },
    join() {
      const t = ctx.currentTime;
      [784, 988, 1319].forEach((f, i) => tone(f, t + i * 0.07, { type: 'triangle', v: 0.16, d: 0.35 }));
    },
    enemyJoin() {
      const t = ctx.currentTime;
      [523, 415, 330].forEach((f, i) => tone(f, t + i * 0.07, { type: 'triangle', v: 0.14, d: 0.3 }));
    },
    drum() {
      const t = ctx.currentTime;
      tone(110, t, { type: 'sine', to: 50, v: 0.6, d: 0.3 });
      noise(t, { type: 'lowpass', f: 400, v: 0.3, d: 0.15 });
    },
    enemyTurn() {
      const t = ctx.currentTime;
      [0, 0.18].forEach(dt => { tone(90, t + dt, { type: 'sine', to: 45, v: 0.55, d: 0.32 }); noise(t + dt, { type: 'lowpass', f: 300, v: 0.25, d: 0.12 }); });
    },
    yourTurn() {
      const t = ctx.currentTime;
      tone(587, t, { type: 'triangle', v: 0.13, d: 0.18 });
      tone(880, t + 0.09, { type: 'triangle', v: 0.13, d: 0.3 });
    },
    rally() {
      const t = ctx.currentTime;
      [0, 0.12, 0.24].forEach(dt => tone(120, t + dt, { type: 'sine', to: 60, v: 0.5, d: 0.2 }));
      [392, 523, 659, 784].forEach((f, i) => tone(f, t + 0.3 + i * 0.06, { type: 'sawtooth', v: 0.07, d: 0.5, filter: 'lowpass', fq: 1800 }));
    },
    spawn() { const t = ctx.currentTime; tone(240, t, { type: 'sine', to: 120, v: 0.35, d: 0.12 }); noise(t, { f: 700, v: 0.2, d: 0.08 }); },
    promote() {
      const t = ctx.currentTime;
      for (let i = 0; i < 8; i++) tone(700 * Math.pow(1.122, i), t + i * 0.045, { type: 'sine', v: 0.1, d: 0.4 });
      tone(1400, t + 0.4, { type: 'triangle', v: 0.14, d: 0.8 });
    },
    camp() {
      const t = ctx.currentTime;
      tone(392, t, { type: 'sawtooth', v: 0.08, d: 0.25, filter: 'lowpass', fq: 1500 });
      tone(523, t + 0.12, { type: 'sawtooth', v: 0.08, d: 0.25, filter: 'lowpass', fq: 1500 });
      tone(659, t + 0.24, { type: 'sawtooth', v: 0.09, d: 0.6, filter: 'lowpass', fq: 1500 });
      this.drum();
    },
    volleyMark() {
      const t = ctx.currentTime;
      tone(1500, t, { type: 'square', v: 0.05, d: 0.06 }); tone(1500, t + 0.12, { type: 'square', v: 0.05, d: 0.06 });
    },
    volley() {
      const t = ctx.currentTime;
      for (let i = 0; i < 4; i++) noise(t + i * 0.06, { f: 3000, fto: 800, q: 3, v: 0.15, a: 0.02, d: 0.3 });
      noise(t + 0.4, { f: 1200, v: 0.4, d: 0.1 });
    },
    warning() { const t = ctx.currentTime; tone(330, t, { type: 'square', v: 0.06, d: 0.12, filter: 'lowpass', fq: 1200 }); tone(311, t + 0.14, { type: 'square', v: 0.06, d: 0.16, filter: 'lowpass', fq: 1200 }); },
    victory() {
      const t = ctx.currentTime;
      const seq = [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.46]];
      seq.forEach(([f, dt]) => { tone(f, t + dt, { type: 'sawtooth', v: 0.1, d: 0.5, filter: 'lowpass', fq: 2400 }); tone(f / 2, t + dt, { type: 'triangle', v: 0.1, d: 0.5 }); });
      [523, 659, 784].forEach(f => tone(f, t + 0.7, { type: 'triangle', v: 0.1, d: 1.4 }));
      tone(110, t + 0.46, { type: 'sine', to: 50, v: 0.5, d: 0.4 });
    },
    defeat() {
      const t = ctx.currentTime;
      [[392, 0], [349, 0.25], [311, 0.5], [262, 0.8]].forEach(([f, dt]) => tone(f, t + dt, { type: 'triangle', v: 0.13, d: 0.6 }));
    },
    star(i) { const t = ctx.currentTime; tone(880 * Math.pow(1.26, i), t, { type: 'triangle', v: 0.2, d: 0.5 }); noise(t, { f: 4000, q: 2, v: 0.15, d: 0.1 }); },
    grain() { const t = ctx.currentTime; noise(t, { f: 3200, q: 5, v: 0.12, d: 0.025 }); },
    dial() { const t = ctx.currentTime; tone(2200, t, { type: 'square', v: 0.03, d: 0.02 }); },
    stamp() { const t = ctx.currentTime; tone(140, t, { type: 'sine', to: 60, v: 0.5, d: 0.18 }); noise(t, { type: 'lowpass', f: 800, v: 0.4, d: 0.1 }); },
    page() { const t = ctx.currentTime; noise(t, { type: 'highpass', f: 2000, v: 0.08, a: 0.03, d: 0.18 }); }
  };
  PP.sfx = function (name, arg) {
    if (!enabled) return;
    if (!ensure()) return;
    try { S[name] && S[name](arg); } catch (e) {  }
  };
  PP.audioUnlock = function () { ensure(); };
  PP.setSound = function (on) { enabled = on; };
})(window.PP);
