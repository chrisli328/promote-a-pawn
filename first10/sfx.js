(function (PP) {
  const LIST = {"wood":{"v":"532a2d5c","f":{"camp":["camp"],"capture":["capture1","capture2","capture3"],"chest":["chest"],"clack":["clack1","clack2","clack3","clack4"],"close":["close"],"coins":["coins"],"defeat":["defeat"],"deselect":["deselect"],"fill":["fill"],"hurt":["hurt"],"join":["join"],"open":["open"],"promote":["promote"],"select":["select1","select2","select3"],"slide":["slide1","slide2","slide3"],"star":["star1","star2"],"tab":["tab"],"tap":["tap"],"victory":["victory"],"warning":["warning"]}}}, BASE = (document.currentScript && document.currentScript.src || '').replace(/sfx\.js.*$/, 'sfx/');
  const ALIAS = { now: { coins: 'join', tab: 'tap' } }, VAR = { clack: .02, slide: .025, select: .02, capture: .015 }, LOUD = new Set(['promote', 'victory', 'defeat', 'star', 'chest', 'coins', 'join', 'camp']);
  const bank = {}, last = {}; let ctx, bus, kit, on = true, streak = 0, hitAt = -1e9, loudAt = -1e9;
  function ensure() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A();
      const c = ctx.createDynamicsCompressor(); c.threshold.value = -4; c.knee.value = 3; c.ratio.value = 14; c.attack.value = .002; c.release.value = .12; bus = ctx.createGain(); bus.gain.value = 1; bus.connect(c); c.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume(); return true;
  }
  const dec = b => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; new O(2, 1, 44100).decodeAudioData(b, ok, no); });
  function load(k) {
    if (!LIST[k]) return Promise.resolve(false); const B = bank[k] = bank[k] || { buf: {} }, got = x => (B.buf[x.n] || [])[x.i]; if (B.all) return B.all; const L = Object.entries(LIST[k].f).flatMap(([n, a]) => a.map((f, i) => ({ n, f, i }))).filter(x => !got(x));
    const one = async (x, t = 0) => { try { const r = await fetch(`${BASE}${k}/${x.f}.flac?v=${LIST[k].v}`); if (!r.ok) throw Error(x.f); const b = await dec(await r.arrayBuffer()); (B.buf[x.n] = B.buf[x.n] || [])[x.i] = b; } catch (e) { if (t < 2) { await new Promise(r => setTimeout(r, 1500 * (t + 1))); return one(x, t + 1); } } };
    return B.all = Promise.all(L.filter(x => !LOUD.has(x.n)).map(x => one(x))).then(() => Promise.all(L.filter(x => LOUD.has(x.n)).map(x => one(x)))).then(() => { B.ok = L.every(got); B.at = performance.now(); if (!B.ok) B.all = 0; return B.ok; });
  }
  const again = w => { const B = bank[kit]; if (B && !B.ok && !B.all && performance.now() - B.at > w) load(kit); }; addEventListener('online', () => again(0));
  function pick(n, a, arg, now) {
    if (n === 'star') return a[Math.min(a.length, Math.max(1, arg || 1)) - 1];
    if (n === 'capture' && kit === 'casual') { streak = now - hitAt < 6 ? Math.min(a.length - 1, streak + 1) : 0; hitAt = now; return a[streak]; }
    let i = (Math.random() * a.length) | 0; if (a.length > 1 && i === last[n]) i = (i + 1) % a.length; last[n] = i; return a[i];
  }
  PP.sfx = function (n, arg, dt) {
    if (!on || !kit || !bank[kit] || !ensure()) return 0; again(4000); const m = (ALIAS[kit] || {})[n] || n, a = bank[kit].buf[m]; if (!a || !a.length) return 0;
    const t = ctx.currentTime + (dt || 0), b = pick(m, a, arg, t) || a.find(Boolean); if (!b) return 0; const s = ctx.createBufferSource(), v = VAR[m]; s.buffer = b; if (v && kit !== 'now') s.playbackRate.value = 1 + (Math.random() * 2 - 1) * v; s.connect(bus); s.start(t); live.add(s); s.onended = () => live.delete(s); if (LOUD.has(m)) loudAt = performance.now() + (dt || 0) * 1000; return b.duration;
  };
  const live = new Set(); PP.hush = () => { live.forEach(s => { try { s.stop(); } catch (e) {} }); live.clear(); streak = 0; hitAt = -1e9; };
  PP.audioUnlock = ensure; PP.setSound = v => { on = v; }; PP.kit = () => kit; PP.has = (k, n) => !!(LIST[k] && LIST[k].f[(ALIAS[k] || {})[n] || n]); PP.kits = () => Object.keys(LIST);
  PP.setKit = k => { if (!LIST[k]) return Promise.resolve(false); kit = k; return load(k); };
  PP.audioTime = () => ctx ? ctx.currentTime : 0;
  PP.watchPop = o => { let was = o.hidden; new MutationObserver(() => { if (o.hidden === was) return; was = o.hidden; if (window.FAST) return; const n = was ? 'close' : 'open'; setTimeout(() => { if (o.hidden === was && performance.now() - loudAt > 180) PP.sfx(n); }, 30); }).observe(o, { attributes: true, attributeFilter: ['hidden'] }); };
})(window.PP = window.PP || {});
