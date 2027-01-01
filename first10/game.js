(() => {
const C = CHESS, U = C.U, L = LV.L, G = GEO, CO = 6, RO = 8, $ = s => document.querySelector(s);
Object.assign(C.BRAIN, LV.BRAINS);
const wait = ms => new Promise(r => setTimeout(r, window.FAST ? 1 : ms));
const TOK = ['N', 'R', 'B'], sum = a => a.reduce((s, u) => s + (u === 'king' ? 0 : U[u].v), 0), MAPN = m => [+m.match(/\d+/)[0], m.endsWith('r')];
const NEWAT = {}; L.forEach((l, i) => { if (l.nu) NEWAT[l.nu] = i + 1; });
const scr = $('#scr'), pcs = $('#pcs'), cells = $('#cells'), hud = $('#hud'), cardEl = $('#card'), hand = $('#hand'), view = $('#view'), ov = $('#ov'), fightEl = $('#fight'), dots = document.createElement('div'); dots.id = 'dots'; pcs.after(dots);
const SW = '<img class="sw" src="page/u/swords.webp" alt="">';
const BAND = '<img class="bd" src="page/u/bandage.webp" alt="">';
const FILM = '<svg class="fm" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="4" fill="#5a3413"/><path d="M10 8.5v7l6-3.5z" fill="#fbe6b4"/></svg>';
const LOCK = '<img class="lk" src="page/u/lock.webp" alt="">', COIN = '<img class="ic" src="page/u/i-coin.webp" alt="gold">', GEM = '<img class="ic" src="page/u/i-gem.webp" alt="gems">';
const tk = c => `<img class="tk" src="page/u/t-${c}.webp" alt="${U[LV.BASE[c]].en} piece">`;
const src = (u, e) => `page/p/${u}${e ? '-e' : ''}.webp`, num = n => n.toLocaleString('en-US');
const pic = (u, e, h, k, mw) => { const [w, t] = DIM[u], b = Math.min(h / t, (mw || h * 1.05) / w); return `<img class="pi ${k || ''}" src="${src(u, e)}" style="width:${(w * b).toFixed(1)}px;height:${(t * b).toFixed(1)}px" alt="" draggable="false">`; };
const lay = (u, h) => { const k = 'h-' + u; if (DIM[k]) { const [w, t] = DIM[k], b = Math.min(h / t, h / w); return `<i class="hp"><img src="page/p/${k}.webp" style="width:${(w * b).toFixed(1)}px;height:${(t * b).toFixed(1)}px" alt="">${BAND}</i>`; } return `<i class="hp t">${pic(u, 0, h)}${BAND}</i>`; };
function cellsOf(u) {
  const d = U[u], m = new Map(), k = (c, r) => c + ',' + r; (d.mo || []).forEach(([c, r]) => m.set(k(c, r), 'g')); (d.ca || []).forEach(([c, r]) => m.set(k(c, r), m.has(k(c, r)) ? 'b' : 'x')); (d.st || []).forEach(([c, r]) => m.set(k(c, r), 'b')); (d.c2 || []).forEach(([c, r]) => { if (!m.has(k(2 * c, 2 * r))) m.set(k(2 * c, 2 * r), 'x'); }); (d.sl || []).forEach(([c, r]) => { m.set(k(c, r), 'b'); m.set(k(2 * c, 2 * r), 's'); }); return m;
}
function mv(u, z, o = {}) {
  const A = cellsOf(u), f = o.foe ? -1 : 1, ink = o.foe ? '#b8301f' : '#3f8a30', G = window.MG, im = (n, x, y, w, a) => `<image href="${G[n]}" x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}"${a ? ` transform="rotate(${a.toFixed(1)} ${x} ${y})"` : ''}/>`; let g = G ? `<image href="${G.b}" width="100" height="100"/>` : '';
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) {
    const q0 = A.get(c + ',' + r * f), q = q0 === 'b' && o.foe && u === 'king' ? 'x' : q0, x = (c + 2) * 20, y = (r + 2) * 20;
    if (G) { const e = o.foe ? 'r' : 'g', X = x + 10, Y = y + 10; if (q) g += (o.foe && q !== 'g' ? im('t', X, Y, 19.4) : '') + (q === 'b' ? im(e + 'd', X, Y, 12) : q === 'g' ? im(e + 'o', X, Y, 11) : q === 'x' ? im('x', X, Y, 17) : im(e + 'a', X, Y, 13, Math.atan2(c, -r) * 57.3)); continue; }
    g += `<rect x="${x + .6}" y="${y + .6}" width="18.8" height="18.8" rx="2.6" fill="${o.foe && q && q !== 'g' ? '#dfa084' : (r + c) & 1 ? '#d3b985' : '#e6d3a6'}"/>`;
    if (q === 'b') g += `<circle cx="${x + 10}" cy="${y + 10}" r="5" fill="${ink}" stroke="#fff" stroke-width="1.6"/>`; else if (q === 'g') g += `<circle cx="${x + 10}" cy="${y + 10}" r="3.6" fill="#fff" stroke="${ink}" stroke-width="2.4"/>`; else if (q === 'x') g += `<rect x="${x + 3}" y="${y + 3}" width="14" height="14" rx="2" fill="rgba(222,50,36,.28)" stroke="#d8321f" stroke-width="2.6"/>`; else if (q === 's') g += `<path d="M-5.4 5L0-6.4 5.4 5z" transform="translate(${x + 10} ${y + 10}) rotate(${Math.atan2(c, -r) * 57.3})" fill="${ink}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  return `<svg class="mv" viewBox="0 0 100 100" width="${z}" height="${z}" role="img" aria-label="${U[u].en} moves">${g}${G ? im("c", 50, 50, 18) : `<circle cx="50" cy="50" r="7.4" fill="#fff8e6" stroke="#2a1c0c" stroke-width="2.6"/><circle cx="50" cy="50" r="2.6" fill="#2a1c0c"/>`}</svg>`;
}
const HOME = C.HOME;
const fresh = () => ({ lv: 1, men: [0, 1, 2].map(i => ({ id: 'M' + i, u: 'footman' })), lay: { K0: [...HOME.K0], M0: [...HOME.P0], M1: [...HOME.P1], M2: [...HOME.P2] }, tok: { N: 0, R: 0, B: 0 }, gold: 0, bank: 0, gem: 0, cas: 0, met: new Set(['king', 'footman']), hurt: {}, free: 0, first: 0, v: 2, rev: 0, next: null, duel: null, fin: 0, sec: 0, told: new Set(), mvd: {}, skew: 0, pat: 0, day: null, ci: { n: 0, d: 0 }, card: { a: 0, b: 0, c: 0 }, cd: { a: 0, b: 0, c: 0 }, buy1: 0, usd: 0, pas: { on: 0, f: 0, p: 0 }, el: 1, nt: 1, en: { best: 0, d: 0, n: 0 }, run: null, jmp: 0, log: { id: Math.random().toString(36).slice(2, 8), t0: Date.now(), ev: [] } });
let S = fresh(), F = null, run = 0, screen = '';
const ids = () => S.men.map(m => m.id), man = id => S.men.find(m => m.id === id), unit = id => id === 'K0' ? 'king' : man(id).u, mine = () => S.men.map(m => m.u), past = n => S.lv > n;
const base = u => LV.BASE[U[u].cls] === u, full = u => LV.full(mine(), u), fee = u => LV.price(mine(), u) || {}, opened = u => past(NEWAT[u]), purse = k => k === 'g' ? S.gold : S.tok[k];
const prog = u => Math.min(1, ...Object.entries(fee(u)).map(([k, n]) => purse(k) / n)), can = u => opened(u) && !full(u) && prog(u) >= 1, ready = () => S.men.find(m => ways(m.id).some(can));
const SEE = { pikeman: 10, queen: 20 }, ways = id => { const w = (LV.NEXT[unit(id)] || []).filter(u => past(SEE[u] || 0)), a = w.filter(u => !full(u)); return w.length > 3 ? a : w; };
const rest = k => Object.keys(LV.COST).reduce((s, v) => { for (let i = LV.made(mine(), v); i < LV.MAX[LV.CLS[v]]; i++) s += LV.COST[v][i][k] || 0; return s; }, 0), useful = c => rest(c) > S.tok[c];
const goal = c => { const a = [...new Set(S.men.flatMap(m => LV.NEXT[m.u] || []))].filter(u => opened(u) && !full(u)).map(u => fee(u)[c]).filter(Boolean); return a.length ? Math.min(...a) : 0; };
const pick = c => useful(c) ? c : TOK.filter(useful).sort((a, b) => rest(b) - S.tok[b] - rest(a) + S.tok[a])[0], give = (c, k, R) => { c = pick(c); if (!c) { S.gold += 200 * k; R.gold = (R.gold || 0) + 200 * k; return; } S.tok[c] += k; const x = R.tok.find(t => t.c === c); x ? x.k += k : R.tok.push({ c, k }); };
const spend = u => Object.entries(fee(u)).forEach(([k, n]) => { if (k === 'g') S.gold -= n; else S.tok[k] -= n; });
const at = (c, r) => Object.keys(S.lay).find(k => S.lay[k][0] === c && S.lay[k][1] === r), mapOf = n => n > 100 ? stg(n).m : L[Math.min(n || S.lv, LAST) - 1].m, area = n => C.win(mapOf(n)), inside = (c, n) => { const { c0, W } = area(n); return c >= c0 && c < c0 + W; }, spot = c => Object.keys(HOME).find(k => k[0] === c && inside(HOME[k][0]) && !at(...HOME[k])), seat = (u, n) => [...HOME[C.seatIn(mapOf(n), U[u].cls, (c, r) => !!at(c, r))]];
const settle = n => { const o = S.out || {}; for (const k in o) { const [a, b] = o[k]; if (!S.lay[k] || S.lay[k].join() !== b.join()) delete o[k]; else if (inside(a[0], n) && !at(...a)) { S.lay[k] = a; delete o[k]; } } ['K0', ...ids()].forEach(k => { if (!inside(S.lay[k][0], n)) { const a = S.lay[k]; S.lay[k] = seat(unit(k), n); o[k] = [a, [...S.lay[k]]]; } }); S.out = o; };
const slot = () => { const x = LV.SHOP[S.cas]; return x ? { lv: x[0], g: x[1] } : null; }, isSlot = () => { const s = slot(); return !!s && past(s.lv) && S.gold >= s.g; };
const nextNew = () => { for (let n = S.lv; n <= LAST; n++) if (L[n - 1].nu) return { n, u: L[n - 1].nu }; return null; };
function show(s) { lock(); if (s !== screen) { calm(); $('#tip').className = ''; } screen = s; uncam(); fightEl.classList.toggle('on', s === 'fight'); view.classList.toggle('on', s !== 'fight'); view.className = view.classList.contains('on') ? 'on v-' + s : ''; point(); save(); }
let toT; const toast = (t, red, ms, top) => { const e = $('#tip'); e.textContent = t; e.style.cssText = top ? `top:${top.toFixed(0)}px!important;transition:opacity .2s` : ''; e.className = 'on' + (red ? ' red' : ''); clearTimeout(toT); toT = setTimeout(() => e.className = '', ms || 1700); };
let PT = null;
function point(f) {
  PT = f || null; const p = f && f(); if (!p) { hand.setAttribute('class', ''); return; }
  const hx = p[0] + 43 > 390 ? -1 : 1, hy = p[1] + 69 > (window.LAY ? LAY.H : 844) ? -1 : 1, s = hand.style; s.transition = hand.getAttribute('class') ? '' : 'opacity .15s';
  s.setProperty('--hx', hx); s.setProperty('--hy', hy); s.left = (hx < 0 ? p[2] : p[0]) + 'px'; s.top = (hy < 0 ? p[3] : p[1]) + 'px'; hand.setAttribute('class', 'on');
}
addEventListener('resize', () => PT && point(PT));
const pointAt = q => { const f = () => { const e = typeof q === 'string' ? $(q) : q; if (!e || !e.isConnected) return; const a = e.getBoundingClientRect(), b = scr.getBoundingClientRect(), k = b.width / 390, X = f => (a.left + a.width * f - b.left) / k, Y = f => (a.top + a.height * f - b.top) / k; return [X(.55), Y(.6), X(.45), Y(.16)]; }; point(f); setTimeout(() => PT === f && point(f), 420); };
const fr = () => G.fr[MAPN(F.l.m)[0]], fx = x => fr()[1] + fr()[0] * x, fyy = y => fr()[2] + fr()[0] * y;
const cx = c => G.BX + G.CW * (c + .5), fy = r => G.BY + G.CH * (r + .88), BS = 36.7;
function skin(o) { const [w, h, x] = DIM[o.u], im = o.el.lastChild; im.src = src(o.u, o.e); im.style.cssText = `width:${w * BS}px;height:${h * BS}px;left:${-w * BS * x}px;top:${-h * BS}px`; o.el.style.setProperty('--w', w * BS * (o.u === 'elephant' ? .62 : .98) + 'px'); o.el.style.setProperty('--h', h * BS + 'px'); o.w = w * BS; o.h = h * BS; o.x = x; }
function put(o, c, r, now) { o.c = c; o.r = r; if (now) o.el.style.transition = 'none'; o.el.style.transform = `translate(${cx(c)}px,${fy(r)}px)`; o.el.style.zIndex = 100 + Math.round((r + .88) * 10); if (now) { o.el.offsetWidth; o.el.style.transition = ''; } }
function mk(u, e, c, r, id) { const d = document.createElement('div'); d.className = 'pc' + (e ? ' foe' : '') + (e && u === 'king' ? ' thr' : ''); d.innerHTML = `${e && u === 'king' ? '<img class="dais" src="page/u/dais.webp" alt="" draggable="false">' : ''}<i></i><img alt="" draggable="false">`; pcs.append(d); const o = { el: d, u, e, c, r, id }; skin(o); put(o, c, r, 1); return o; }
const foeCells = l => C.foeCells(l.m, l.f);
function fight(n, sv) { mend(); lock(120); if (n > LAST && n < 100) return home();
  run++; ov.hidden = true; if (!sv) settle(n); const l = stg(n), M = C.MAPS[l.m], w = C.wallOf(l.m), [g, fl] = MAPN(l.m), [zk, zx, zy] = G.fr[g];
  F = { n, l, P: new C.Pos(w, C.win(l.m).r0), els: [], sel: -1, info: -1, LM: [], last: null, lost: [], busy: true, s0: {}, s1: {}, rng: C.rngFrom(Date.now() % 1e9 + n), phase: 'play', took: 0, mv: 0, sec: S.sec, sub: new Set(ill()) }; F.P.hold = true; if (sv) F.sub = new Set(sv.sub); else S.duel = null;
  show('fight'); const gd = $('#gd'); gd.removeAttribute('srcset'); gd.src = `page/i/g${g}.webp`; gd.className = fl ? 'fl' : ''; pcs.innerHTML = ''; [cells, pcs, dots].forEach(e => { e.style.transform = `translate(${zx}px,${zy}px) scale(${zk})`; });
  F.obs = G.obs[g].map(([x, y, w, f, , h], i) => { const im = new Image(), X = fl ? 390 - x - w : x; im.alt = ''; im.draggable = false; im.src = `page/i/o${g}-${i}.webp`; im.className = 'ob' + (fl ? ' fl' : ''); im.style.cssText = `left:${X}px;top:${y}px;width:${w}px;z-index:${100 + Math.round(f * 10)}`; pcs.append(im); return { el: im, x: X, y, w, h, f }; });
  const add = (u, e, c, r, id) => { F.els[F.P.add(u, e, r * CO + c)] = mk(u, e, c, r, id); };
  add('king', 1, ...M.ek); add('king', 0, ...S.lay.K0, 'K0'); foeCells(l).forEach(([u, c, r]) => add(u, 1, c, r)); squad(n).forEach(id => add(F.sub.has(id) ? 'footman' : unit(id), 0, ...S.lay[id], id)); if (sv) revive(sv); else track('fight', n);
  $('#quit').hidden = n < 2; bar(); card(); marks(); intro(sv);
}
async function intro(sv) {
  const me = run, nw = F.els.findIndex(o => o.e && !S.met.has(o.u)); const wk = WALK; F.els.forEach(o => S.met.add(o.u)); await wait(wk ? 720 : 350); if (me !== run) return; if (sv && F.P.alone()) { F.P.over = 1; return bow(); } if (!sv && F.l.boss) { await bossBand(); if (me !== run) return; } F.busy = false; if (inCheck(0)) toast('Check!', 1); else if (!S.wet && C.MAPS[F.l.m].map.some(r => r.includes('~'))) { S.wet = 1; toast('Horses jump over water', 0, 3200); } keep();
  if (nw >= 0) { F.info = nw; card(1); marks(); F.els[nw].el.classList.add('hi'); } hint();
}
function bar() { let a = 0, b = 0; F.P.pt.forEach((t, i) => { if (F.P.pq[i] < 0 || C.NAMES[t] === 'king') return; if (F.P.ps[i]) b += C.VAL[t]; else a += C.VAL[t]; }); hud.innerHTML = `<div class="pill${F.l.boss ? ' boss' : ''}"><b class="m${MD(F.n)}">${nm(F.n, 1)}</b>${F.n >= 7 ? `<hr>${pic('footman', 0, 29)}<span>${a}</span>${SW}<span>${b}</span>${pic('footman', 1, 29)}` : ''}</div>`; }
const inCheck = side => { const P = F.P, k = side ? P.wk : P.pk, b = P.gen(1 - side, [], true); for (let i = 0; i < b.length; i += 3) if (b[i + 2] === k) return true; return false; };
function legal() { const P = F.P, b = P.gen(0, [], false), o = []; for (let k = 0; k < b.length; k += 3) { const u = P.make(b[k], b[k + 1], b[k + 2]), bad = !P.over && inCheck(0); P.undo(u); if (!bad) o.push([b[k], b[k + 1], b[k + 2]]); } return o; }
function risky(m) { const P = F.P, u = P.make(m[0], m[1], m[2]); let x = false; if (!P.over) { const b = P.gen(1, [], true); for (let i = 0; i < b.length; i += 3) if (b[i + 1] === m[1]) { x = true; break; } } P.undo(u); return x; }
function reach(i) {
  const P = F.P, d = U[F.els[i].u], s = P.pq[i], c0 = s % CO, r0 = (s / CO) | 0, f = P.ps[i] ? -1 : 1, o = new Set(), at = (c, r) => c < 0 || c >= CO || r < 0 || r >= RO ? -1 : r * CO + c;
  for (const [c, r] of [...(d.ca || []), ...(d.st || [])]) { const q = at(c0 + c, r0 + r * f); if (q >= 0 && !P.wall[q]) o.add(q); }
  for (const [c, r] of d.c2 || []) { const a = at(c0 + c, r0 + r * f), b = at(c0 + 2 * c, r0 + 2 * r * f); if (a >= 0 && b >= 0 && !P.wall[a] && P.bd[a] < 0 && !P.wall[b]) o.add(b); }
  for (const [c, r] of d.sl || []) for (let x = c0 + c, y = r0 + r * f; ; x += c, y += r * f) { const q = at(x, y); if (q < 0 || P.wall[q]) break; o.add(q); if (P.bd[q] >= 0) break; }
  return o;
}
function veil() {
  for (const b of F.obs) b.el.classList.toggle('thin', F.els.some(o => { if (o.gone || o.r + .88 >= b.f - .02) return false; const w = Math.min(cx(o.c) + o.w * .4, b.x + b.w * .9) - Math.max(cx(o.c) - o.w * .4, b.x + b.w * .1), h = Math.min(fy(o.r), b.y + b.h) - Math.max(fy(o.r) - o.h, b.y + b.h * .14); return w > 9 && h > o.h * .2; }));
}
function marks() {
  const P = F.P, box = (s, k) => `<i class="${k}" style="left:${G.BX + G.CW * (s % CO)}px;top:${G.BY + G.CH * ((s / CO) | 0)}px;width:${G.CW}px;height:${G.CH}px"></i>`; let h = '', t = '';
  if (F.last) h += box(F.last[0], 'lm') + box(F.last[1], 'lm'); if (P.pq[P.wk] >= 0 && !P.over) h += box(P.pq[P.wk], F.n <= 3 ? 'goal now' : 'goal');
  if (F.info >= 0 && F.els[F.info].e) { h += box(P.pq[F.info], 'sqr'); reach(F.info).forEach(q => { h += box(q, 'rd'); }); }
  if (F.sel >= 0) { h += box(P.pq[F.sel], 'sq'); for (const m of F.LM) if (m[0] === F.sel) { if (m[2] >= 0) h += box(m[1], 'cap'); else t += box(m[1], risky(m) ? 'dot rk' : 'dot'); } } if (F.phase === 'play' && P.pq[P.pk] >= 0 && inCheck(0)) h += box(P.pq[P.pk], 'chk');
  cells.innerHTML = h; dots.innerHTML = t; F.els.forEach((o, i) => o.el.classList.toggle('sel', i === F.sel || i === F.info)); veil();
}
const info = (u, e, nw) => `<div class="cp">${pic(u, e, 114, '', 88)}</div><div class="ct">${nw ? '<em>NEW</em>' : ''}<b${/\w{9}/.test(U[u].en) ? ' class="lg"' : ''}>${U[u].en}</b>${u === 'king' ? '' : `<span>${SW}${U[u].v}</span>`}${U[u].cls === 'P' ? '<small>Far edge: Queen</small>' : e && u === 'king' ? '<small>Only moves to take</small>' : ''}</div>${mv(u, 130, { foe: e })}`;
function card(nw) { const o = F.info >= 0 && F.els[F.info]; cardEl.className = o ? 'on' + (o.e ? ' foe' : F.sel === F.info ? ' own' : '') : ''; if (o) cardEl.innerHTML = info(o.u, o.e, nw); }
function find(x, y) {
  const c = Math.floor((x - G.BX) / G.CW), r = Math.floor((y - G.BY) / G.CH), at = c >= 0 && c < CO && r >= 0 && r < RO ? r * CO + c : -1, on = F.els.map((o, i) => [o, i]).filter(([o]) => !o.gone && x > cx(o.c) - o.w * o.x - 2 && x < cx(o.c) + o.w * (1 - o.x) + 2 && y > fy(o.r) - o.h && y < fy(o.r) + 6).sort((a, b) => b[0].r - a[0].r).map(a => a[1]); const i = at >= 0 ? F.P.bd[at] : -1; return { at, on, i: i >= 0 ? i : on.length ? on[0] : -1 };
}
function tap(x, y) {
  if (F.busy || F.phase !== 'play') return; const h = find(x, y);
  if (F.sel >= 0) { const m = F.LM.find(m => m[0] === F.sel && m[1] === h.at) || F.LM.find(m => m[0] === F.sel && m[2] >= 0 && h.on.includes(m[2])); if (m) return go(m); }
  const i = h.i, o = F.els[i], lp = F.lp; F.lp = -1; if (i < 0 || i === F.info && (o.e || i !== lp)) { F.sel = F.info = -1; } else if (o.e) { F.sel = -1; F.info = i; } else { sfx('select'); F.LM = legal(); F.info = i; F.sel = i; if (!F.LM.some(m => m[0] === i)) { F.sel = -1; toast(inCheck(0) ? 'Save your king' : 'No moves', inCheck(0)); } }
  marks(); card(); hint();
}
const xy = e => { const q = scr.getBoundingClientRect(), k = q.width / 390; return [((e.clientX - q.left) / k - fx(0)) / fr()[0], ((e.clientY - q.top) / k + DY() - fyy(0)) / fr()[0]]; }; let lp, lpd = false;
$('#board').addEventListener('pointerdown', e => { lpd = false; clearTimeout(lp); const [x, y] = xy(e); lp = setTimeout(() => { if (!F || F.busy || F.phase !== 'play') return; const h = find(x, y); if (h.i >= 0) { lpd = true; F.sel = -1; F.info = F.lp = h.i; marks(); card(); } }, 420); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(k => $('#board').addEventListener(k, () => clearTimeout(lp)));
$('#board').addEventListener('click', e => { if (lpd) { lpd = false; return; } tap(...xy(e)); }); $('#board').addEventListener('contextmenu', e => e.preventDefault());
async function act(m) {
  const [i, t, q] = m, P = F.P, me = run, o = F.els[i], from = P.pq[i], was = P.pt[i], ate = q >= 0 && F.els[q]; P.make(i, t, q); if (ate && !ate.e && ate.u !== 'king') { F.lost.push(ate); F.ask && F.ask(); } F.last = [from, t]; F.sel = F.info = -1; point(); if (!F.els[i].e) F.mv++; const hit = ate && MO(); o.c0 = o.c; o.r0 = o.r; sfx('slide'); put(o, t % CO, (t / CO) | 0); o.el.style.zIndex = 400; if (hit) lift(o, 340); marks(); card(); await wait(hit ? 340 : 240); if (me !== run) return; o.el.style.zIndex = 100 + Math.round((o.r + .88) * 10); if (!ate && F.sk && F.sk[0] === o.e) F.sk = null;
  if (q >= 0) { const v = F.els[q], soft = !v.e && hits().includes(v.id); v.gone = 1; sfx('capture'); if (hit) { squash(o); flash(v, soft); await wait(45); if (me !== run) return; } boom(v, o, streak(o.e), soft); if (hit && !soft) v.el.classList.add('sm'); if (!v.e) setTimeout(() => { if (me === run) sfx('hurt'); }, 120); if (v.e) { F.took++; if (v.u === 'king') stay(v); v.el.classList.add('ko'); } else { v.el.classList.add(hits().includes(v.id) ? 'hurt' : 'ko'); if (v.el.classList.contains('hurt')) v.el.style.transform = `translate(${(46 + F.lost.length * 36 - fx(0)) / fr()[0]}px,${(820 - fyy(0)) / fr()[0]}px) scale(.8) rotate(-14deg)`; } setTimeout(() => v.el.remove(), 480); } else sfx('clack');
  if (P.pt[i] !== was) { sfx('promote'); o.u = C.NAMES[P.pt[i]]; skin(o); o.el.classList.add('hi'); setTimeout(() => o.el.classList.remove('hi'), 1200); } bar(); marks();
}
const note = (sd) => { const k = F.P.bd.join(), s = sd ? F.s1 : F.s0; s[k] = (s[k] || 0) + 1; };
async function go(m) {
  const me = run; F.busy = true; F.hm = null; clearTimeout(F.ht); await act(m); if (me !== run) return; note(0); if (F.P.over) return F.P.pq[F.P.wk] >= 0 ? bow() : end(1); if (bare()) return end(-1); await wait(380); if (me !== run) return;
  const k = C.choose(F.P, 1, C.BRAIN[F.l.b] || C.BRAIN.foe, F.rng, F.s1); if (k) { await act(k); if (me !== run) return; note(1); if (F.P.over || bare()) return end(-1); }
  F.LM = legal(); if (!F.LM.length) { if (inCheck(0)) { const b = F.P.gen(1, [], true); for (let z = 0; z < b.length; z += 3) if (b[z + 2] === F.P.pk) { await wait(300); if (me !== run) return; await act([b[z], b[z + 1], b[z + 2]]); if (me !== run) return; break; } } return end(-1); }
  F.busy = false; if (inCheck(0)) { toast('Check!', 1); setTimeout(() => { if (me === run) sfx('warning'); }, window.FAST ? 0 : 260); } keep(); hint();
}
function hint() {
  if (!F || F.n > 3 || F.phase !== 'play' || F.busy) return point(); clearTimeout(F.ht); point(); const me = run, d = window.FAST ? 5 : F.n === 1 && !F.took ? 260 : F.n === 1 ? 2600 : 5500;
  F.ht = setTimeout(() => { if (me !== run || F.busy || F.phase !== 'play' || screen !== 'fight') return; if (!F.hm) { const l = legal(); let m = C.choose(F.P, 0, { d: 2, q: 2, n: .02, miss: 0, nk: 1 }, F.rng, F.s0); if (!m || !l.some(x => x[0] === m[0] && x[1] === m[1])) m = l[0]; F.hm = m; } if (!F.hm) return; const s = F.sel === F.hm[0] ? F.hm[1] : F.P.pq[F.hm[0]]; if (!ov.hidden) return; const on = F.sel === F.hm[0], cy = f => fyy(G.BY + G.CH * (((s / CO) | 0) + f)) - DY(), c0 = () => fx(cx(s % CO)); point(() => [c0() + 4, cy(on ? .55 : .35), c0() - 4, cy(on ? .35 : .1)]); }, d);
}
async function end(w, q) {
  const me = run; F.phase = 'end'; clearTimeout(F.ht); point(); await wait(q ? 60 : 520); if (me !== run) return; $('#tip').className = ''; const n = F.n, hurt = hits(); wound(hurt); S.duel = null; track('end', n, w, F.mv, S.sec - F.sec, F.lost.length); window.lastEnd = w; if (w > 0) did('win'); lock(420); sfx(w > 0 ? 'victory' : 'defeat');
  if (n > 300) return waveEnd(w); if (w > 0) { const R = payout(n); S.next = { n, R, h: hurt }; save(); await winCut(); if (me !== run) return; winPanel(n, R, hurt); } else { losePanel(n, hurt); save(); }
}
$('#quit').onclick = leave;
const rnd = a => a[Math.floor(Math.random() * a.length)];
function payout(n) {
  if (n > 100) return payX(n); const R = { tok: [], gold: 0, gem: 0 }; if (n !== S.lv) { S.gold += R.gold = LV.loseGold(n); return R; } S.lv++; S.bank += LV.winGold(n); if (n >= 3) { S.gold += R.gold = S.bank; S.bank = 0; } S.gem += R.gem = LV.gems(n);
  const g = LV.GIVE[n] || {}; for (const k in g) give(k, g[k], R); if (n === 6) S.free = R.free = LV.PULL.n; if (L[n - 1].nu && !base(L[n - 1].nu)) R.big = L[n - 1].nu; return R;
}
const bars = (v, n) => `<u class="rg"><i style="width:${n ? Math.min(1, v / n) * 100 : 100}%"></i><b>${n ? `${num(v)}/${num(n)}` : 'MAX'}</b></u>`, tokbar = c => goal(c) || !useful(c) ? bars(S.tok[c], goal(c)) : `<u class="rg"><b>${num(S.tok[c])}</b></u>`;
const chip = (a, b, k) => `<div class="cr ${k || ''}"><i>${a}</i><b>${b}</b></div>`;
const hurtRow = () => ill().length ? `${row(ill())}<button class="btn sm" id="oh">Heal now<span>${GEM}<b id="hg">${price()}</b></span></button>${vids() ? `<button class="btn sm" id="ohv">${FM()}Free</button>` : ''}</div>` : '';
const heal = () => { const h = $('#oh'), hv = $('#ohv'); if (h) h.onclick = () => { if (!healAll('end')) return; healed(); }; if (hv) hv.onclick = () => watch(() => { S.hurt = {}; save(); sfx('join'); healed(); }); };
const healed = () => { const h = $('#oh'); if (!h) return; if (ill().length) { h.closest('.hw').outerHTML = hurtRow(); heal(); return; } ov.querySelectorAll('.hr .bd,.hu>b').forEach(e => e.remove()); const hv = $('#ohv'); if (hv) hv.remove(); h.outerHTML = '<p class="ok">All healed</p>'; };
function winPanel(n, R, hurt) {
  const it = R.tok.map(g => `<div class="cr"><i>${tk(g.c)}</i><b>+${g.k}</b>${tokbar(g.c)}</div>`).join('') + (R.free ? chip('<img src="page/u/i-writ.webp" class="bi" alt="recruit">', '×' + R.free) : '') + (R.gold ? chip(COIN, '+' + num(R.gold)) : '') + (R.gem ? chip(GEM, '+' + R.gem) : '');
  ov.className = 'win'; ov.innerHTML = `<h3>Victory!</h3><img class="ch" src="page/u/chest-open.webp" alt=""><div class="its${it.split('class="cr').length > 4 ? " n4" : ""}">${it}</div>${hurtRow(hurt)}<button class="btn" id="oa">Continue</button>`; ov.hidden = false; heal(); const dt = openChest(); drops(dt + 60);
  const oa = $('#oa'); oa.onclick = () => { oa.onclick = null; lock(); after(n, R); };
  if (n === 1) setTimeout(() => !ov.hidden && $('#oa') && pointAt('#oa'), window.FAST ? 1 : 700 + dt);
}
function losePanel(n, hurt) {
  const g = n >= 4 ? LV.loseGold(n > 100 ? n % 100 + 10 : n) : 0; S.gold += g; ov.className = 'lose'; ov.innerHTML = `<h3>Defeat</h3>${g ? `<div class="its">${chip(COIN, '+' + num(g))}</div>` : ''}${hurtRow(hurt)}<div class="two">${n > 1 ? '<button class="btn b" id="oc">Castle</button>' : ''}<button class="btn" id="oa">Try again</button></div>`; ov.hidden = false; heal(); drops(200); $('#oa').onclick = () => fight(n); const c = $('#oc'); if (c) c.onclick = () => { ov.hidden = true; castle(); };
}
const reveal = (u, o = {}) => new Promise(ok => { S.met.add(u); save(); point(); sfx(o.em ? 'promote' : 'join'); ov.className = 'rv' + (o.from && MO() ? ' up2' : ''); ov.innerHTML = `<em>${o.em || 'NEW'}</em><h4${U[u].en.length > 11 ? ' class="lg"' : ''}>${U[u].en}</h4><div class="big">${o.from ? upHtml(o.from, u) : pic(u, 0, 196, '', 176)}</div><div class="its mp">${mv(u, 160)}${o.sub || ''}</div><p>Tap to continue</p>`; ov.hidden = false; if (o.from) upTick(u); const t0 = Date.now(); ov.onclick = () => { if (Date.now() - t0 < (window.FAST ? 0 : 350)) return; ov.onclick = null; ok(); }; });
const top = () => S.lv > 3 ? `<div class="hb"><span>${COIN}<b>${num(S.gold)}</b></span>${S.lv > 6 ? `<hr><span>${GEM}<b>${num(S.gem)}</b></span>` : ''}</div>` : '';
const TABS = [['shop', 'Shop', META.open.shop, 'u/i-shop'], ['castle', 'Castle', 1, 'u/i-castle'], ['home', 'Battle', 1, 'p/king'], ['summon', 'Recruit', 6, 'u/i-writ']];
const nav = on => { const t = TABS.filter(x => past(x[2])); if (t.length < 2) return ''; const dot = { castle: isSlot() || ready(), summon: S.free > 0 || S.gem >= LV.PULL.many, shop: DOT.shop(), home: on !== 'home' && SIDE.some(s => past(s[1]) && DOT[s[4]] && DOT[s[4]]()) }; return `<nav class="nv">${t.map(x => `<button data-t="${x[0]}" class="${x[0] === on ? 'on' : ''}"><img src="page/${x[3]}.webp" alt=""><b>${x[1]}</b>${dot[x[0]] ? '<u></u>' : ''}</button>`).join('')}</nav>`; };
const go2 = { shop: () => shop(), home: () => home(), castle: () => castle(), summon: () => summon() }, wire = () => view.querySelectorAll('.nv button').forEach(b => b.onclick = () => go2[b.dataset.t]());
const SQZ = [.9, .98, 1, .98, .9, .82, .8], HK = .93, sqz = y => { y = Math.max(0, Math.min(5.99, y)); const a = y | 0; return SQZ[a] + (SQZ[a + 1] - SQZ[a]) * (y - a); }, isle = (x, y) => [197 + (x - 3) * 51 * sqz(y - .5), 224 + y * 52];
const std = (u, e, k, cl) => { const [w, t, ax] = DIM[u], b = BS * k; return `<i style="width:${(w * b * 1.16).toFixed(1)}px"></i><img src="${src(u, e)}" class="${cl || ''}" style="width:${(w * b).toFixed(1)}px;height:${(t * b).toFixed(1)}px;left:${(-w * b * (ax ?? .5)).toFixed(1)}px" alt="" draggable="false">`; };
const VT = { A: 38, P: 900, O: 96 }, RAD = Math.PI / 180; let LENS = null;
function cam3(t, y1, L) {
  const a = VT.A * t * RAD, s = 1 + (L.S - 1) * t, ty = L.Y * t - LAY.dy * (1 - t), ca = Math.cos(a), sa = Math.sin(a);
  return [`translateY(${ty.toFixed(2)}px) rotateX(${(VT.A * t).toFixed(3)}deg) scale(${s.toFixed(4)})`, (x, y) => { const u = (x - 195) * s, v = (y - y1) * s, f = VT.P / (VT.P - v * sa); return [195 + u * f, VT.O + (y1 + v * ca + ty - VT.O) * f, s * f]; }];
}
function lensOf(pts, y1, top) {
  const lo = top, hi = LAY.H - 212, box = L => { const p = cam3(1, y1, L)[1]; let a = 1e9, b = -1e9, l = 1e9, r = -1e9; pts.forEach(([x, y, h, w, e]) => { const [X, Y, s] = p(x, y); a = Math.min(a, Y - h * s); b = Math.max(b, Y); if (e) { l = Math.min(l, X - w * s); r = Math.max(r, X + w * s); } }); return [a, b, l, r]; };
  for (let S = 1.3; ; S -= .01) { const L = { S, Y: 0 }; for (let i = 0; i < 6; i++) { const [a, b] = box(L); L.Y += (lo + Math.max(0, hi - lo - b + a) * .42 - a) * .9; } const [a, b, l, r] = box(L); if (S < .8 || b <= hi + 2 && l >= 12 && r <= 378) return L; }
}
function field(n) {
  const l = stg(n), M = C.MAPS[l.m], [g, fl] = MAPN(l.m), [zk, zx, zy] = G.fr[g], a = [['king', ...M.ek], ...foeCells(l)], seen = {}, img = `page/i/g${g}.webp`, y1 = zy + zk * (G.BY + G.CH * 8), pts = [];
  const ob = G.obs[g].map(([x, y, w, f, , h], i) => { const X = fl ? 390 - x - w : x, hid = a.some(([u, c, r]) => { if (r + .88 >= f - .02) return false; const W = DIM[u][0] * BS, H = DIM[u][1] * BS, q = Math.min(cx(c) + W * .4, X + w * .9) - Math.max(cx(c) - W * .4, X + w * .1), p = Math.min(fy(r), y + h) - Math.max(fy(r) - H, y + h * .14); return q > 9 && p > H * .2; }); pts.push([zx + zk * (X + w / 2), zy + zk * (y + h), h * zk, 0]); return `<i class="bb" data-x="${zx + zk * (X + w / 2)}" data-y="${zy + zk * (y + h)}" style="z-index:${100 + Math.round(f * 10)}"><img class="ob${fl ? ' fl' : ''}${hid ? ' thin' : ''}" src="page/i/o${g}-${i}.webp" style="width:${(w * zk).toFixed(1)}px;left:${(-w * zk / 2).toFixed(1)}px" alt=""></i>`; }).join('');
  const bk = (c, r) => a.some(([, x, y]) => x === c && y === r - 1), foe = a.map(([u, c, r]) => { const nw = u !== 'king' && !S.met.has(u) && !seen[u] && (!bk(c, r) || a.every(([v, x, y]) => v !== u || bk(x, y))); if (nw) seen[u] = 1; pts.push([zx + zk * cx(c), zy + zk * fy(r), (DIM[u][1] * BS + (nw ? 16 : 0)) * zk, DIM[u][0] * BS * zk / 2, 1]); return `<button class="sp bb${u === 'king' ? ' kg' : ''}" data-u="${u}" data-x="${zx + zk * cx(c)}" data-y="${zy + zk * fy(r)}" style="z-index:${100 + Math.round((r + .88) * 10)};--h:${(DIM[u][1] * BS * zk).toFixed(1)}px;--w:${(DIM[u][0] * BS * zk).toFixed(1)}px;--z:${zk}" aria-label="Enemy ${U[u].en}">${std(u, 1, zk)}${nw ? '<em>NEW</em>' : ''}</button>`; }).join('');
  LENS = { n, y1, pts, top: n >= 7 ? 142 : 124 };
  const gi = k => `<img class="g${k}${fl ? ' fl' : ''}" src="${img}" alt="">`;
  return `<div class="wld fld"><div class="pl" style="transform-origin:195px ${y1}px"><b>${gi('b')}${gi('l')}${gi('r')}</b>${gi('l')}${gi('r')}${gi('c')}</div><i class="mist"></i><div class="bbs">${ob}${foe}</div></div>`;
}
const aim = t => { const f = view.querySelector('.fld'); if (!f || !LENS) return; if (!LENS.L || LENS.h !== LAY.H) { LENS.L = lensOf(LENS.pts, LENS.y1, LENS.top); LENS.h = LAY.H; } const [m, p] = cam3(t, LENS.y1, LENS.L); f.style.perspective = VT.P + 'px'; f.style.perspectiveOrigin = `195px ${VT.O}px`; f.querySelector('.pl').style.transform = m; f.querySelector('.mist').style.opacity = t; f.querySelectorAll('.bb').forEach(e => { const [x, y, s] = p(+e.dataset.x, +e.dataset.y); e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})`; }); };
addEventListener('resize', () => screen === 'home' && !view.classList.contains('go') && aim(1));
async function walkIn(n, ok) {
  lock(760); view.classList.add('go'); const t0 = performance.now(), D = 540, e = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  await new Promise(done => { const s = now => { const k = Math.min(1, Math.max(0, (now - t0) / D)); if (!ok()) return done(); aim(1 - e(k)); k < 1 ? requestAnimationFrame(s) : done(); }; requestAnimationFrame(s); });
  if (!ok()) { view.classList.remove('go'); if (screen === 'home') aim(1); return; } WALK = 1; fight(n); WALK = 0;
  F.els.forEach(o => { if (o.e) return; const d = (7 - o.r) * 60 + Math.abs(o.c - F.els.find(x => !x.e && x.u === 'king').c) * 34; [o.el.lastChild, o.el.querySelector('i')].forEach((x, i) => x && x.animate([{ transform: 'translateY(210px)', opacity: 0 }, { transform: 'translateY(150px)', opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: d, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })); });
}
let WALK = 0;
let CS = {};
const HL = { K: .935, W: 60, T: 334, B: 470 }, hlS = v => 1 / (1 / HL.K + (1 - 1 / HL.K) * v / 2), hlY = v => HL.T + (HL.B - HL.T) * v / 2 * hlS(v), hlX = (c, v) => 195 + HL.W * (c - area().c0 - area().W / 2) * hlS(v);
const hallN = () => S.cas < 2 ? 1 : S.cas < 6 ? 2 : 3, hallI = (k, w) => `${[' up', '', ' dn'].map(m => `<img class="hwl${m}" src="page/s/hall${k}.webp" alt="">`).join('')}${w ? `<img class="inl" src="page/s/inl${w}.webp" alt="">` : ''}`;
function castle(o) { if (hold('castle', () => castle(o))) return; mend(); settle();
  if (o) CS = o; else { const m = ready(); CS = m ? { id: m.id } : isSlot() ? { slot: 1 } : { id: CS.id }; } if (CS.slot ? !slot() : CS.id !== 'K0' && !man(CS.id)) CS = { id: (S.men.find(m => m.u === 'footman') || S.men[0]).id };
  if (!CS.slot) { const w = ways(CS.id), v = u => can(u) ? 9 : opened(u) && !full(u) ? 1 + prog(u) : 0; if (!w.includes(CS.to)) CS.to = [...w].sort((a, b) => v(b) - v(a))[0]; }
  show('castle'); const s = slot(), cell = ([c, r]) => { const v = r - 6, m = v + .5; return `left:${hlX(c, m).toFixed(1)}px;top:${hlY(v).toFixed(1)}px;width:${(HL.W * hlS(m)).toFixed(1)}px;height:${(hlY(v + 1) - hlY(v)).toFixed(1)}px`; };
  const yard = ['K0', ...ids()].map(id => { const p = S.lay[id], u = unit(id), h = S.hurt[id]; return `<button class="yc${CS.id === id ? ' on' : ''}" data-id="${id}" style="${cell(p)};z-index:${p[1]}" aria-label="${U[u].en}">${h ? lay(u, 46) + `<em data-heal="${id}">${left(id)}</em>` : `<span class="ft" style="--w:${(DIM[u][0] * BS * HK).toFixed(1)}px">${std(u, 0, HK)}</span>`}${ways(id).some(can) ? UPA : ''}</button>`; }).join('') + (s && past(3) ? `<button class="yc add${CS.slot ? ' on' : ''}" data-s="1" style="${cell(seat('footman'))}" aria-label="Add a Footman">${past(s.lv) ? '<b>+</b>' : LOCK}</button>` : '');
  view.innerHTML = `<div class="wld hall">${hallI(hallN(), area().W)}<div class="yd">${yard}</div></div>${top()}${ill().length ? `<button class="btn sm" id="hl">Heal all<span>${GEM}<b id="hg">${price()}</b></span></button>${vids() ? `<button class="btn sm" id="hv">${FM()}Free</button>` : ''}` : ''}<div class="sh">${CS.slot ? slotSheet() : sheet()}</div>${nav('castle')}`; wire();
  view.querySelectorAll('.yc').forEach(drag); view.querySelectorAll('.fm3[data-to]').forEach(e => e.onclick = () => { sfx('select'); castle({ id: CS.id, to: e.dataset.to }); }); const b = $('#up'), h = $('#hl'); if (h) h.onclick = () => { if (healAll('castle')) castle(CS); }; const hv = $('#hv'); if (hv) hv.onclick = () => watch(() => { S.hurt = {}; save(); sfx('join'); castle(CS); }); if (hv) h.classList.add('l');
  if (b) b.onclick = () => b.classList.contains('n') ? (sfx('deselect'), shake(b)) : CS.slot ? hire() : promote(CS.id, CS.to);
  const go = b && !b.classList.contains('n'), end = !go && S.lv <= 4 && !ready() && !isSlot(); if (go && S.lv <= 7 || end) setTimeout(() => screen === 'castle' && ov.hidden && pointAt(end ? '.nv [data-t=home]' : '#up'), window.FAST ? 1 : 700);
}
const UPA = '<svg class="upa" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l9 10h-5.2v8.5H8.2v-8.5H3z"/></svg>', shine = id => { const y = view.querySelector(`[data-id="${id}"]`); if (y) y.classList.add('hi'); };
function hire() { const s = slot(), id = 'M' + S.men.length; S.gold -= s.g; S.lay[id] = seat('footman'); S.men.push({ id, u: 'footman' }); S.cas++; track('slot', S.cas); save(); sfx('camp'); castle(ready() ? undefined : { id }); shine(id); }
async function promote(id, to) {
  const c = U[to].cls, m = man(id), fu = m.u, q = m.u === 'footman' && c !== 'P' && !S.mvd[id] && spot(c); spend(to); m.u = to; delete S.hurt[id]; if (q) S.lay[id] = [...HOME[q]]; S.met.add(to); track('up', to, S.lv); save(); await reveal(to, { em: 'PROMOTED', from: fu }); ov.hidden = true; castle(ready() || isSlot() ? undefined : { id }); shine(id);
}
const shake = b => { b.classList.remove('sk'); b.offsetWidth; b.classList.add('sk'); };
function slotSheet() { const s = slot(); return `<div class="one">${pic('footman', 0, 118)}<div><b>+1 Footman</b>${mv('footman', 112)}</div></div>${past(s.lv) ? `<button class="btn ${S.gold >= s.g ? 'g' : 'n'}" id="up">Add<span class="${S.gold < s.g ? 'no' : ''}">${COIN}${num(s.g)}</span></button>` : `<button class="btn n" id="up">Win Level ${s.lv}</button>`}`; }
function sheet() {
  const u = unit(CS.id), w = ways(CS.id), to = CS.to; if (!w.length) return `<div class="one">${pic(u, 0, 118)}<div><b>${U[u].en}</b>${mv(u, 112)}</div></div>`;
  const foot = u === 'footman', l = foot ? w : LV.LINE[U[u].cls], c = Object.entries(fee(to)), g = fee(to).g, a = c.filter(x => x[0] !== 'g'), k = U[to].cls, m = a.length > 1 || a.length && g;
  return `<div class="ln3 n${l.length}">${l.map(x => { const op = x === u || opened(x) || !foot && LV.RANK[x] < LV.RANK[u], n = S.men.filter(m => m.u === x).length; return `<button class="fm3${x === to ? ' now' : ''}"${w.includes(x) ? ` data-to="${x}"` : ''} aria-label="${U[x].en}">${op ? `<span class="q">${pic(x, 0, 88)}${n ? `<s>×${n}</s>` : ''}</span><b>${U[x].en}</b>${mv(x, 82)}` : `<span class="q">${pic(x, 0, 88, 'sil')}</span><b>Win Level ${NEWAT[x]}</b>${LOCK}`}</button>`; }).join('')}</div><div class="ur${m ? ' m' : a.length || full(to) && LV.BASE[k] ? '' : ' s'}">${full(to) ? LV.BASE[k] ? tk(k) + bars(1, 0) : '' : m ? `<div class="cl">${a.map(([k, n]) => `<span>${tk(k)}${bars(S.tok[k], n)}</span>`).join('')}</div>` : a.map(([k, n]) => tk(k) + bars(S.tok[k], n)).join('')}<button class="btn ${can(to) ? 'g' : 'n'}" id="up">${!opened(to) ? `Win Level ${NEWAT[to]}` : full(to) ? `Max ${LV.MAX[k]}` : `Promote${g ? `<span class="${S.gold < g ? 'no' : ''}">${COIN}${num(g)}</span>` : ''}`}</button></div>`;
}
function drag(b) {
  let x0, y0, mvd = false; const k = () => scr.getBoundingClientRect().width / 390; b.onpointerdown = e => { x0 = e.clientX; y0 = e.clientY; mvd = false; b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (x0 === undefined || b.dataset.s) return; const dx = (e.clientX - x0) / k(), dy = (e.clientY - y0) / k(); if (Math.hypot(dx, dy) > 9) mvd = true; if (mvd) { b.style.transform = `translate(${dx}px,${dy}px)`; b.style.zIndex = 50; b.classList.add('lift'); } };
  b.onpointerup = e => { const was = mvd; x0 = undefined; if (b.dataset.s) return castle({ slot: 1 }); const id = b.dataset.id; if (!was) return castle({ id }); const y = $('.yd').getBoundingClientRect(), X = (e.clientX - y.left) / k(), Y = (e.clientY - y.top) / k(), r = Y < hlY(0) - 30 ? 5 : Y < hlY(1) ? 6 : Y < hlY(2) + 24 ? 7 : 8, c = Math.floor((X - hlX(0, r - 5.5)) / HL.W / hlS(r - 5.5)); if (inside(c) && r >= 6 && r < 8) { const o = at(c, r); if (o !== id) { if (o) { S.lay[o] = S.lay[id]; S.mvd[o] = 1; } S.lay[id] = [c, r]; S.mvd[id] = 1; } } castle(CS); }; b.onpointercancel = () => { x0 = undefined; castle(CS); };
}
function draw(n) {
  let gold = 0; const out = Array.from({ length: n }, (_, i) => { const p = TOK.filter(useful); if (!p.length) { gold += 200; return 'g'; } const c = pick(S.first ? rnd(p) : LV.FIRST[i % LV.FIRST.length]); S.tok[c]++; return c; }); S.first = 1; if (gold) { S.gold += gold; setTimeout(() => toast(`+${num(gold)} gold`), 60); } return out;
}
const KB = { x: [81, 197, 313], y: 498, w: 96, h: 176, lx: 196, ly: 186 };
const forge = c => { const a = [...new Set(S.men.flatMap(m => LV.NEXT[m.u] || []))].filter(u => fee(u)[c] && !full(u)), o = a.filter(opened).sort((x, y) => fee(x)[c] - fee(y)[c])[0], u = o || a.sort((x, y) => NEWAT[x] - NEWAT[y])[0]; return u ? { u, n: fee(u)[c], lk: !o } : { u: LV.LINE[c][LV.LINE[c].length - 1], n: 0 }; };
const JAG = [0, -3.4, 1.8, -2.2, 3.2, -1.4, 2.6, -3, .8], jag = (f, up) => { const k = Math.min(1, f * 9, (1 - f) * 9), o = f >= 1; return `polygon(${o ? -40 : -10}% 125%,${JAG.map((j, i) => `${o ? i * 22.5 - 40 : i * 15 - 10}% ${f <= 0 ? 125 : o ? -40 : (100 - f * 100 + j * k - up).toFixed(2)}%`).join(',')},${o ? 140 : 110}% 125%)`; };
const cellIn = (c, v) => { const { u, n, lk } = forge(c), f = n ? Math.min(1, v / n) : 1, [w, t] = DIM[u], b = Math.min(KB.w / w, KB.h / t), W = (w * b).toFixed(1), H = (t * b).toFixed(1), im = (k, s) => `<img class="${k}" src="${src(u, 0)}" style="width:${W}px;height:${H}px${s || ''}" alt="" draggable="false">`; return `<span class="pz" style="width:${W}px;height:${H}px">${im('dk')}${im('gw', `;clip-path:${jag(f, 1.6)}`)}${im('fi', `;clip-path:${jag(f, 0)}`)}</span>${lk ? LOCK : n && f >= 1 ? UPA : ''}<b class="kn">${tk(c)}${n ? `${num(v)}/${num(n)}` : 'MAX'}</b>`; };
const cellOk = (c, v) => { const q = forge(c); return !q.lk && v >= q.n; }, heir = u => (S.men.find(m => ways(m.id).includes(u)) || S.men.find(m => m.u === u) || {}).id;
function summon(res) {
  if (hold('summon', () => summon(res))) return;
  show('summon'); const f = S.free, P = LV.PULL, n = res ? res.length : 0, row = Math.min(5, n), z = n === 1 ? 92 : n > 5 ? 50 : 58, got = {}, mv = res && MO(); if (mv) res.forEach(c => { if (c !== 'g') got[c] = (got[c] || 0) + 1; });
  view.innerHTML = `<div class="wld kit"><img class="kb" src="page/s/box.webp" alt="">${TOK.map((c, i) => { const v = S.tok[c] - (got[c] || 0); return `<button class="kc${cellOk(c, v) ? ' ok' : ''}" data-c="${c}" style="left:${KB.x[i]}px;top:${KB.y}px" aria-label="${U[forge(c).u].en}">${cellIn(c, v)}</button>`; }).join('')}${res ? res.map((c, i) => { const r = Math.floor(i / 5), m = Math.min(5, n - r * 5), x = KB.lx + (i % 5 - (m - 1) / 2) * (z + 4), y = KB.ly + z / 2 + (n > 5 ? (r - .5) * (z + 2) : 0); return `<div class="rp${mv ? ' fl' : ''}" style="--fd:${460 + i * 140}ms;left:${x}px;top:${y}px;--w:${z}px;animation-delay:${window.FAST ? 0 : i * 90}ms"><img class="tk" src="page/u/${c === 'g' ? 'i-coin' : 't-' + c}.webp" style="width:${z}px;height:${z}px;left:${-z / 2}px" alt="${c === 'g' ? 'gold' : U[LV.BASE[c]].en + ' piece'}">${mv ? `<em style="width:${z}px;height:${z}px;left:${-z / 2}px"></em>` : ''}</div>`; }).join('') : ''}</div>${top()}<div class="sh rc bare"><div class="two${!f && vpull() ? ' t3' : ''}">${f ? `<button class="btn g" id="p10">Free ×${f}</button>` : `${vpull() ? `<button class="btn g" id="pv">${FM()}<span>×${vpull()}</span></button>` : ''}<button class="btn" id="p1">×1<span>${GEM}${P.one}</span></button><button class="btn" id="p10">×${P.n}<span>${GEM}${P.many}</span></button>`}</div></div>${nav('summon')}`; wire();
  view.querySelectorAll('.kc').forEach(b => b.onclick = () => { const id = heir(forge(b.dataset.c).u); if (id) { castle({ id, to: forge(b.dataset.c).u }); shine(id); } });
  const pay = (k, g) => { if (S.free) { const n = S.free; S.free = 0; did('pull'); track('pull', n, 0); sfx('star', 1); return summon(draw(n)); } if (S.gem < g) return toast('Not enough gems', 1); S.gem -= g; did('pull'); track('pull', k, g); sfx('star', 1); summon(draw(k)); }, a = $('#p1'), b = $('#p10'); if (a) a.onclick = () => pay(1, P.one); const pv = $('#pv'); if (pv) pv.onclick = () => watch(() => { today().vp++; did('pull'); track('pull', 1, 0); sfx('star', 1); summon(draw(1)); }); b.onclick = () => pay(P.n, P.many);
  if (mv) tokFly(res, got); if (mv) res.forEach((c, i) => setTimeout(() => { if (screen === 'summon' && ov.hidden) sfx('select'); }, 460 + i * 140)); if (S.lv === 7 && (f || res && ready())) setTimeout(() => screen === 'summon' && ov.hidden && pointAt(S.free ? '#p10' : '.nv [data-t=castle]'), window.FAST ? 1 : f ? 700 : MO() ? 1100 + n * 250 : 1100);
}
const LAST = 10, HEAL = () => cardOn('a') ? 150e3 : 300e3, HGEM = 5, KEY = 'pap-first10', MAPV = 4, now = () => Date.now() + (window.SKEW || 0) + (S.skew || 0), sfx = (n, a) => { if (!window.FAST) PP.sfx(n, a); };
for (const t of [LV.NEXT, LV.LINE]) for (const k in t) t[k] = t[k].filter(u => NEWAT[u] <= LAST);
for (const u in LV.COST) if (!(NEWAT[u] <= LAST)) delete LV.COST[u]; else if (LV.RANK[u] > 1) LV.COST[u][1] = { ...LV.COST[u][0] };
LV.SHOP.splice(LV.SHOP.filter(x => x[0] <= LAST).length);
const DY = () => window.LAY ? LAY.dy : 0;
let canSave = true, mute = false;
const pack = o => JSON.stringify(o, (k, v) => v instanceof Set ? { $: [...v] } : v), unpack = t => JSON.parse(t, (k, v) => v && Array.isArray(v.$) ? new Set(v.$) : v);
let seen = null; const theirs = () => { try { const t = localStorage.getItem(KEY); return t !== null && t !== seen; } catch (e) { return false; } };
let own = false, drop = null, read = false; const bc = window.BroadcastChannel ? new BroadcastChannel(KEY) : null;
if (bc) bc.onmessage = () => { if (!own) return; save(); own = false; mute = true; if (drop) drop(); };
const claim = () => new Promise(ok => {
  const free = () => { own = true; mute = false; ok(); }; if (!navigator.locks) return free();
  let dead = false; const hold = () => { if (dead) return; free(); return new Promise(r => { drop = r; }); };
  const lost = e => { if (e && e.name !== 'AbortError') return free(); dead = true; own = false; mute = true; ok(); };
  const grab = () => navigator.locks.request(KEY, { steal: true }, () => new Promise(r => setTimeout(r, 250)).then(hold)).catch(lost);
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 700);
  navigator.locks.request(KEY, { signal: ac.signal }, () => { clearTimeout(t); return hold(); }).catch(e => { clearTimeout(t); own ? lost(e) : grab(); });
  if (bc) bc.postMessage('take');
});
function save() { if (mute || !own) return; if (theirs()) { mute = true; return; } S.rev++; try { const t = pack(S); localStorage.setItem(KEY, t); seen = t; canSave = true; } catch (e) { canSave = false; } }
const catchUp = () => { if (!read || !mute && !theirs()) return false; mute = true; location.reload(); return true; };
function load() {
  read = true;
  try {
    const t = seen = localStorage.getItem(KEY); if (!t) return null; const o = unpack(t), int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    const all = ['footman', ...Object.values(LV.NEXT).flat()], seats = ['K0', ...o.men.map(m => m.id)].map(k => o.lay[k]);
    if (o.v !== 2 || !int(o.lv, 1, LAST + 1) || !int(o.cas, 0, LV.SHOP.length) || o.men.length !== o.cas + 3 || !o.men.every((m, i) => m.id === 'M' + i && all.includes(m.u)) || !seats.every(p => int(p[0], 0, 5) && int(p[1], 6, 7)) || new Set(seats.map(String)).size !== seats.length || !TOK.every(c => int(o.tok[c], 0, 1e6)) || !(o.met instanceof Set) || !(o.gold >= 0) || !(o.gem >= 0)) return null;
    const r = Object.assign(fresh(), o); for (const k in r.hurt) if (!(r.hurt[k] > 0) || !r.men.some(m => m.id === k)) delete r.hurt[k]; if (!r.log || !Array.isArray(r.log.ev)) r.log = fresh().log; if (r.next && !(r.next.R && Array.isArray(r.next.R.tok))) r.next = null; const d = r.duel; if (d && !(d.g === MAPV && okn(d.n, r) && [d.pt, d.pq, d.lost, d.sub].every(Array.isArray) && d.s0 && d.s1)) r.duel = null; return r;
  } catch (e) { return null; }
}
addEventListener('storage', e => { if (e.key === KEY && own && theirs()) mute = true; });
document.addEventListener('visibilitychange', () => { document.hidden ? save() : catchUp(); });
addEventListener('pageshow', e => { if (e.persisted) catchUp(); });
addEventListener('pointerdown', e => { if (catchUp()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener('pagehide', () => save());
function track(k, ...a) { const t = Math.round((Date.now() - S.log.t0) / 1000); if (S.log.ev.length < 600) S.log.ev.push([t, k, ...a]); if (window.PAP_LOG) try { navigator.sendBeacon(window.PAP_LOG, JSON.stringify({ id: S.log.id, t, k, a, lv: S.lv })); } catch (e) { } }
setInterval(() => { if (!document.hidden) S.sec += 5; }, 5000);
function stats() {
  const e = S.log.ev, f = e.filter(x => x[1] === 'end'), tries = Array.from({ length: Math.min(LAST, S.lv) }, (_, i) => f.filter(x => x[2] === i + 1).length + e.filter(x => x[1] === 'quit' && x[2] === i + 1).length), w5 = e.find(x => x[1] === 'end' && x[2] === 5 && x[3] > 0), up = e.filter(x => x[1] === 'up');
  return { won: Math.min(S.lv - 1, LAST), fights: f.length, lost: f.filter(x => x[3] < 0).length, quits: e.filter(x => x[1] === 'quit').length, min: Math.max(1, Math.round(S.sec / 60)), tries, won5: !!w5, ups: up.length, up5: !!w5 && up.some(x => x[0] >= w5[0]), more: (e.filter(x => x[1] === 'more').pop() || [])[2] };
}
const past0 = g => Array.isArray(g.old) ? g.old.filter(o => Array.isArray(o) && o.length === 5 && o.every(Number.isFinite)) : [];
const result = () => { const s = stats(); return `Promote a Pawn test\nLevels won: ${s.won} of ${LAST}\nBattles: ${s.fights}, lost ${s.lost}, left ${s.quits}\nTries per level: ${s.tries.join(' ')}\nPromotions: ${s.ups}, after Level 5: ${s.up5 ? 'yes' : 'no'}\nTime: ${s.min} min${s.more === undefined ? '' : `\nMore levels: ${s.more ? 'yes' : 'no'}`}${past0(S.log).map(o => `\nEarlier run: won ${o[0]}, ${o[1]} battles, after Level 5: ${o[2] ? 'yes' : 'no'}, ${o[3]} min${o[4] < 0 ? '' : `, more: ${o[4] ? 'yes' : 'no'}`}`).join('')}\nID: ${S.log.id}`; };
async function send() { const t = result(); track('send'); if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { ov.className = 'ask'; ov.innerHTML = `<textarea readonly>${t}</textarea><button class="btn" id="ono">Close</button>`; ov.hidden = false; $('#ono').onclick = () => { ov.hidden = true; }; ov.querySelector('textarea').select(); } }
let till = 0; const lock = ms => { till = Date.now() + (window.FAST ? 0 : ms || 320); };
['pointerdown', 'pointerup', 'click'].forEach(k => scr.addEventListener(k, e => { if (Date.now() < till) { e.stopImmediatePropagation(); e.preventDefault(); } }, true));
scr.addEventListener('click', e => { if (e.target.closest('.btn,.nv button,.si,.seal,.sp,.yc,.tp,#mn,#quit')) sfx(e.target.closest('.nv button') ? 'tab' : 'tap'); }, true);
const ill = () => Object.keys(S.hurt).sort((a, b) => S.hurt[a] - S.hurt[b]), stand = id => S.hurt[id] ? 'footman' : unit(id);
function mend() { const t = now(); let ch = 0; ill().forEach((id, i) => { S.hurt[id] = Math.min(S.hurt[id], t + HEAL() * (i + 1)); if (S.hurt[id] <= t) { delete S.hurt[id]; ch = 1; } }); return ch; }
const hits = () => F.n >= 7 && F.n < 300 ? F.lost.filter(o => o.id && o.id !== 'K0' && !F.sub.has(o.id) && unit(o.id) !== 'footman').map(o => o.id) : [];
function wound(a) { mend(); let t = Math.max(now(), ...Object.values(S.hurt)); a.forEach(id => { S.hurt[id] = t += HEAL(); }); }
const clock = at => { const s = Math.max(1, Math.ceil((at - now()) / 1000)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; }, left = id => clock(S.hurt[id]), price = () => ill().length * HGEM;
const healAll = w => { const g = price(); if (!g) return true; if (S.gem < g) { toast('Not enough gems', 1); return false; } S.gem -= g; track('heal', ill().length, w); S.hurt = {}; save(); sfx('join'); return true; };
setInterval(() => { const ch = mend(); if (ch && !document.hidden) save(); document.querySelectorAll('[data-heal]').forEach(e => { const id = e.dataset.heal; if (S.hurt[id]) e.textContent = left(id); }); if (ch && ov.hidden && !view.querySelector('.lift')) { if (screen === 'castle') castle(CS); else if (screen === 'home') home(HM); } if (ch && !ov.hidden) healed(); }, 1000);
function keep() { if (!F || F.phase !== 'play') return; const P = F.P; S.duel = { g: MAPV, n: F.n, pt: [...P.pt], pq: [...P.pq], lost: F.lost.map(o => o.id), sub: [...F.sub], s0: F.s0, s1: F.s1, last: F.last, took: F.took, mv: F.mv, sec: F.sec }; save(); }
function revive(d) {
  const P = F.P; if (d.pt.length !== P.pt.length) return false; P.bd.fill(-1); d.pt.forEach((t, i) => { P.pt[i] = t; P.pq[i] = d.pq[i]; const o = F.els[i]; o.u = C.NAMES[t]; if (d.pq[i] < 0) { o.gone = 1; o.el.remove(); } else { P.bd[d.pq[i]] = i; skin(o); put(o, d.pq[i] % CO, (d.pq[i] / CO) | 0, 1); } });
  F.lost = F.els.filter(o => o.id && d.lost.includes(o.id)); F.sub = new Set(d.sub); F.s0 = d.s0; F.s1 = d.s1; F.last = d.last; F.took = d.took; F.mv = d.mv; F.sec = d.sec; return true;
}
const bare = () => F.els.every((o, i) => o.u === 'king' || F.P.pq[i] < 0);
const row = a => { if (!a.length) return ''; const many = a.length > 2, z = a[a.length - 1], due = {}; let q = Math.max(now(), ...Object.values(S.hurt)); a.forEach(id => { if (!S.hurt[id]) due[id] = q += HEAL(); }); const tm = id => `<b data-heal="${id}">${S.hurt[id] ? left(id) : clock(due[id])}</b>`;
  return `<div class="hw${many ? ' many' : ''}"><div class="hr">${a.map(id => `<span class="hu">${lay(unit(id), many ? 36 : 52)}${many ? '' : tm(id)}</span>`).join('')}</div>${many ? `<span class="hu">${tm(z)}</span>` : ''}`; };
function leave() {
  if (!F || F.phase !== 'play') return; const me = run; point(); lock(); ov.className = 'ask'; F.ask = () => { const a = hits(), b = $('#lh'); if (b) b.innerHTML = a.length ? row(a) + '</div>' : ''; }; ov.innerHTML = `<h3>Leave?</h3><div id="lh"></div><div class="two"><button class="btn b" id="oye">Leave</button><button class="btn" id="ono">Stay</button></div>`; ov.hidden = false; F.ask();
  $('#ono').onclick = () => { ov.hidden = true; lock(); hint(); }; $('#oye').onclick = () => { if (me !== run || F.phase !== 'play') return; run++; clearTimeout(F.ht); track('quit', F.n, F.mv); wound(hits()); S.duel = null; if (F.n > 300) { F.phase = 'end'; return endRun(); } const md = MD(F.n); F.phase = 'end'; clouds(() => home(md)); };
}
async function after(n, R) {
  if (n > 100) return clouds(() => { S.next = null; ov.hidden = true; home(MD(n)); }); const me = run; if (R.big) await reveal(R.big, { sub: `<div class="tb">${Object.entries(fee(R.big)).map(([k, n]) => k === 'g' ? `${COIN}<b>${num(n)}</b>` : tk(k) + bars(S.tok[k], n)).join('')}</div>` }); if (me !== run) return;
  clouds(() => { S.next = null; ov.hidden = true; S.free ? summon() : ready() || isSlot() ? castle() : home(); });
}
const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke-width="2.8" stroke-linecap="round" fill="none"/></svg>';
const mn = document.createElement('button'); mn.id = 'mn'; mn.setAttribute('aria-label', 'Menu'); mn.innerHTML = GEAR; view.after(mn);
addEventListener('pointerdown', () => PP.audioUnlock(), true);
mn.onclick = menu;
function over() { lock(); ov.className = 'ask'; ov.hidden = false; ov.innerHTML = '<h3>Start over?</h3><p>You lose all pieces</p><div class="two"><button class="btn b" id="oye">Start over</button><button class="btn" id="ono">Keep</button></div>'; $('#ono').onclick = () => { ov.hidden = true; lock(); if (screen === 'fight') hint(); }; $('#oye').onclick = () => { run++; if (F) clearTimeout(F.ht); const g = S.log, s = stats(), v = S.rev; if (s.fights || s.quits) g.old = [...past0(g), [s.won, s.fights, s.up5 ? 1 : 0, s.min, s.more === undefined ? -1 : s.more]].slice(-5); g.ev = []; S = fresh(); S.log = g; S.rev = v; track('reset'); CS = {}; enter(1, 1); }; }
const got = new Map(), late = new Map();
const pull = (u, ms) => {
  if (got.has(u)) return got.get(u).p; const g = { t: Date.now() }; got.set(u, g);
  g.p = new Promise(ok => {
    let n = 0; g.end = v => { if (g.over) return; g.over = 1; if (v) g.ok = 1; else if (got.get(u) === g) got.delete(u); ok(v); };
    const go = () => { if (g.over) return; const im = g.im = new Image(); im.onload = () => g.end(1); im.onerror = () => { if (n++ < 2) setTimeout(go, 600 * n); else g.end(0); }; im.src = u; }; ms ? setTimeout(go, ms) : go();
  });
  return g.p;
};
const redo = (u, now) => {
  const g = got.get(u), k = late.get(u) || 0; if (!g || g.ok || !now && Date.now() - g.t < 15e3 * 2 ** k) return;
  const im = g.im, w = [...document.images].filter(e => !e.complete && e.getAttribute('src') === u); late.set(u, k + 1); w.forEach(e => e.removeAttribute('src')); if (im) { im.onload = im.onerror = null; im.removeAttribute('src'); }
  g.end(0); pull(u, 80); setTimeout(() => w.forEach(e => e.hasAttribute('src') || (e.src = u)), 90);
};
const UI = ['swords', 'bandage', 'lock', 'i-coin', 'i-gem', 'chest-open', 'i-chest', 'i-castle', 'i-writ', 'ribbon', 'seal', 'dais', 'star', 'chest', 't-N', 't-R', 't-B'].map(u => `page/u/${u}.webp`);
function art(n) { const l = stg(n), [g] = MAPN(l.m); return [`page/i/g${g}.webp`, ...G.obs[g].map((_, i) => `page/i/o${g}-${i}.webp`), src('king'), src('king', 1), src('footman'), src('footman', 1), src('queen'), src('queen', 1), ...new Set([...l.f.map(u => src(u, 1)), ...mine().map(u => src(u))])]; }
async function pullAll(a, cb) { let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < a.length) { await pull(a[i++]); cb && cb(); } })); }
const have = u => (got.get(u) || {}).ok, nap = ms => new Promise(k => setTimeout(k, ms));
async function need(must, o) {
  let a = [...must, ...(o.extra || [])];
  for (;;) {
    await Promise.race([Promise.all([pullAll(a, o.cb), o.also]), nap(o.ms || 15000)]); if (o.off && o.off()) return 0;
    a = must.filter(u => !have(u)); const e = o.box.querySelector('.net'); if (!a.length) { e && e.remove(); return 1; }
    const now = await new Promise(go => {
      const n = e || o.box.appendChild(document.createElement('div')); if (!e) { n.className = 'net'; n.innerHTML = `<p></p><div class="two">${o.shut ? '<button class="btn b" id="nc">Close</button>' : ''}<button class="btn" id="nr">Try again</button></div>`; }
      n.firstChild.textContent = a.some(u => !got.has(u)) ? 'No connection' : 'Slow connection';
      const h = setTimeout(go, 4000), x = () => { clearTimeout(h); n.remove(); go(1); }; n.querySelector('#nr').onclick = x; addEventListener('online', x, { once: true }); if (o.shut) n.querySelector('#nc').onclick = () => { o.shut(); x(); };
    });
    if (o.off && o.off()) return 0; a.forEach(u => redo(u, now));
  }
}
let trip = 0;
const calm = () => { trip++; document.body.classList.remove('wait'); const e = $('#wt .net'); if (e) e.remove(); };
const SCN = { castle: () => [`page/s/hall${hallN()}.webp`, `page/s/inl${area().W}.webp`], summon: () => ['page/s/box.webp', 'page/s/tbl.webp'], end: () => ['page/s/hall3.webp'] };
function hold(k, go) {
  const a = SCN[k]().filter(u => !have(u)); if (!a.length || window.FAST) return 0;
  const me = ++trip, r = run, shut = !screen || screen === 'fight' && k === 'end' ? 0 : screen === 'fight' ? () => { calm(); home(); } : calm;
  document.body.classList.add('wait'); need(a, { box: $('#wt'), off: () => me !== trip, shut, ms: 8000 }).then(v => { if (!v) return; document.body.classList.remove('wait'); if (r === run) go(); }); return 1;
}
async function enter(n, only) {
  const me = ++trip, r = run, a = art(n).filter(u => !have(u));
  if (a.length && !window.FAST) { document.body.classList.add('wait'); if (!await need(a, { box: $('#wt'), off: () => me !== trip, shut: only ? 0 : calm })) return; document.body.classList.remove('wait'); if (r !== run) return; }
  const ok = () => me === trip && r === run; if (screen === 'home' && MO() && !only && LENS && LENS.n === n && view.querySelector('.fld')) return walkIn(n, ok);
  clouds(() => { if (ok()) fight(n); });
}
async function boot() {
  await claim();
  const bar = $('#lb'), o = load(); if (o) { S = o; mend(); } if (/[?&]reset\b/.test(location.search)) { S = fresh(); history.replaceState(null, '', location.pathname); } const n = S.duel ? S.duel.n : S.lv, menu1 = n > 1 || S.next;
  const must = [...art(n), ...(menu1 ? ['page/h/isl.webp'] : []), ...(S.lv > LAST ? SCN.end() : [])], all = [...must, ...UI];
  await need(must, { box: $('#ld'), extra: UI, ms: 20000, cb: () => { bar.style.width = all.filter(have).length / all.length * 100 + '%'; }, also: document.fonts ? Promise.all([document.fonts.load('800 20px Cin'), document.fonts.load('800 20px Ale')]).catch(() => 0) : 0 });
  PP.setKit('wood'); track(o ? 'back' : 'start', innerWidth, innerHeight); try { resume(); } catch (e) { S.next = S.duel = null; S.lv === 1 ? fight(1) : home(); } $('#ld').classList.add('off'); setTimeout(() => $('#ld').remove(), 500); if (!canSave) toast('This browser cannot save', 1);
  const rest = ['page/h/cloud-l.webp', 'page/h/cloud-r.webp', 'page/h/isl.webp', `page/s/hall${hallN()}.webp`, `page/s/inl${area().W}.webp`, 'page/s/box.webp', 'page/s/tbl.webp', src('h-lighthorse'), src('h-tower')]; for (let k = Math.min(S.lv, LAST); k <= Math.min(LAST, S.lv + 9); k++) { rest.push(...art(k)); } rest.push(...['hall1', 'hall2', 'hall3', 'inl4', 'inl5', 'inl6', 'tbl'].map(u => `page/s/${u}.webp`)); Object.values(LV.LINE).flat().forEach(u => rest.push(src(u))); let i = 0; const m = [...new Set(rest)]; (async () => { while (i < m.length) await pull(m[i++]); })();
}
function resume() { if (S.next) { const x = S.next; home(MD(x.n)); winPanel(x.n, x.R, x.h); } else if (S.duel) { if (!fight(S.duel.n, S.duel)) return; } else if (S.lv === 1) fight(1); else home(); }
const MD = n => n > 300 ? 3 : n > 200 ? 2 : n > 100 ? 1 : 0, WV = META.endless.wave, HD = META.hard;
const baseOf = n => n > 300 ? WV[Math.min(n - 300, WV.length) - 1] : n > 100 ? n % 100 + HD.from : Math.min(n, LAST);
const stg = n => { const l = L[baseOf(n) - 1], m = MD(n); if (!m) return l; const k = m === 3 ? Math.min(2, Math.max(0, n - 300 - WV.length)) : m; return { m: META.wide[l.m] || l.m, f: l.f.map(u => META.up(u, k)), b: m === 3 ? l.b : m === 2 ? 'night' : 'foe', boss: m < 3 && n % 10 === 0 }; };
const NMS = ['Level', 'Elite', 'Nightmare', 'Wave'], nm = n => NMS[MD(n)] + ' ' + (MD(n) ? n % 100 : n);
const okn = (n, r) => Number.isInteger(n) && (n >= 1 && n <= LAST || (MD(n) === 1 || MD(n) === 2) && n % 100 >= 1 && n % 100 <= HD.n || n > 300 && n < 400 && !!(r && r.run));
const squad = n => ids().filter(id => n < 300 || !S.run || !S.run.dead.includes(id));
const cardOn = k => k === 'c' ? !!S.card.c : S.card[k] > now(), skips = () => META.cards.reduce((s, c) => s + (cardOn(c.id) ? c.skip : 0), 0);
const dayNo = () => { const d = new Date(now()); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
const today = () => { const d = dayNo(); if (!S.day || S.day.d !== d) S.day = { d, in: 1, win: 0, pull: 0, pat: 0, vid: 0, got: 0, box: 0, vp: 0, fast: 0, vb: 0, en: 0 }; return S.day; }, did = k => { today()[k]++; };
const span = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)); return m >= 1440 ? `${Math.ceil(m / 1440)} days` : m >= 60 ? `${(m / 60) | 0}h ${m % 60}m` : `${m}m`; };
const dayLeft = () => { const t = new Date(now()), e = new Date(t); e.setHours(24, 0, 0, 0); return span(e - t); };
const im = (n, k) => `<img class="${k || ''}" src="page/u/${n}.webp" alt="">`, DOTU = '<u class="dt"></u>', pay2 = (k, v) => { if (k === 'gold') S.gold += v; else S.gem += v; }, CG = k => k === 'gold' ? COIN : GEM;
let gnT; function gain(a, t) { let e = $('#gn'); if (!e) { e = document.createElement('div'); e.id = 'gn'; scr.append(e); } e.innerHTML = `${t ? `<b>${t}</b>` : ''}<div>${a.map(([k, v]) => `<span>${k === 'gold' || k === 'gem' ? CG(k) : tk(k)}+${num(v)}</span>`).join('')}</div>`; e.className = ''; e.offsetWidth; e.className = 'on'; clearTimeout(gnT); gnT = setTimeout(() => { e.className = ''; }, window.FAST ? 30 : 1300); sfx('coins'); }
const vids = () => past(META.open.tasks) && today().vid < META.video.max, vpull = () => vids() ? Math.max(0, META.video.pull - today().vp) : 0, FM = () => FILM;
function watch(ok) {
  if (!vids()) return toast('No videos left today', 1); if ($('#ad')) return; const done = sk => { today().vid++; track('video', today().vid); save(); ok(sk); };
  if (today().vid < skips()) return done(1);
  const e = document.createElement('div'); e.id = 'ad'; e.innerHTML = `${FILM}<b>Test video</b><p>No real ad here</p><i><s></s></i>`; scr.append(e); setTimeout(() => { e.remove(); done(0); }, window.FAST ? 1 : 3000);
}
function buy(t, usd, ok) {
  const was = ov.hidden ? null : { c: ov.className, h: [...ov.childNodes] }; lock(); point(); if (was) was.h.forEach(x => x.remove()); ov.className = 'ask'; ov.hidden = false;
  ov.innerHTML = `<h3 class="bt">${t}</h3><p>Test buy, no real money</p><div class="two"><button class="btn b" id="ono">Cancel</button><button class="btn g" id="oye">$${usd}</button></div>`;
  const back = () => { lock(); ov.innerHTML = ''; ov.hidden = !was; if (was) { ov.className = was.c; ov.append(...was.h); } }; $('#ono').onclick = back; $('#oye').onclick = () => { back(); S.usd = Math.round((S.usd + usd) * 100) / 100; track('buy', t, usd); sfx('star', 2); ok(); save(); };
}
const KND = ['N', 'R', 'B'];
const hx = n => { const m = MD(n), i = n % 100, z = m === 2 ? HD.x : HD.e, b = i % 10 === 0; return { c: pick(KND[(i - 1) % 3]), k: b ? z.bossK : z.k, gem: b ? z.bossGem : z.gem, gold: z.gold * LV.winGold(i + HD.from) }; };
function payX(n) {
  const i = n % 100, q = MD(n) === 2 ? 'nt' : 'el', R = { tok: [], gold: 0, gem: 0 }; if (i !== S[q]) { S.gold += R.gold = LV.loseGold(i + HD.from); return R; }
  S[q]++; const x = hx(n); S.gold += R.gold = x.gold; S.gem += R.gem = x.gem; give(x.c, x.k, R); return R;
}
const steps = () => Math.min(META.pass.steps, ((S.lv - 1 + S.el - 1 + S.nt - 1) / META.pass.per) | 0), hrs = () => S.pat ? Math.max(0, Math.min(cardOn('b') ? META.patrol.cap2 : META.patrol.cap, (now() - S.pat) / 36e5)) : 0, rate = () => META.patrol.rate[0] + META.patrol.rate[1] * Math.min(LAST, S.lv - 1);
const tval = k => today()[k], pts = () => { let p = 0; META.tasks.forEach((_, i) => { if (today().got >> i & 1) p += 20; }); return p; }, nEn = () => META.endless.per + (cardOn('b') ? 1 : 0) - today().en;
const tdot = () => ({ day: META.tasks.some(([k, , n], i) => !(today().got >> i & 1) && tval(k) >= n) || META.box.some(([p], i) => !(today().box >> i & 1) && pts() >= p), ci: S.ci.d < dayNo(), pat: hrs() >= 1 });
const cardDue = c => cardOn(c.id) && S.cd[c.id] < dayNo(), boxDue = i => !(today().vb >> i & 1) && today().vid >= META.video.box[i][0];
const DOT = {
  tasks: () => { const d = tdot(); return d.day || d.ci || d.pat; }, pass: () => steps() > S.pas.f || S.pas.on && steps() > S.pas.p, endless: () => !!S.run || nEn() > 0,
  shop: () => past(META.open.shop) && (!S.told.has('in-shop') || META.cards.some(cardDue) || META.video.box.some((_, i) => boxDue(i)))
};
const SIDE = [['r', META.open.tasks, 'Tasks', im('i-book'), 'tasks'], ['l', META.open.pass, 'Pass', im('star'), 'pass'], ['b', META.open.endless, 'Endless', im('glass'), 'endless'], ['a', META.open.elite, 'Elite', () => pic('elephant', 1, 42), 'elite'], ['a', META.open.night, 'Nightmare', () => pic('warqueen', 1, 50), 'night']];
const SYS = [['tasks', META.open.tasks, 'Tasks', () => im('i-book', 'bg'), 'Free gold and gems every day', '[data-s=tasks]'], ['shop', META.open.shop, 'Shop', () => im('i-shop', 'bg'), 'Gems, gold and cards', '.nv [data-t=shop]'], ['pass', META.open.pass, 'Pass', () => im('star', 'bg'), 'A prize every 2 wins', '[data-s=pass]'], ['elite', META.open.elite, 'Elite', () => pic('elephant', 1, 186, '', 170), 'Harder battles, more pieces', '[data-s=elite]'], ['endless', META.open.endless, 'Endless', () => im('glass', 'bg'), 'Fight wave after wave', '[data-s=endless]'], ['night', META.open.night, 'Nightmare', () => pic('warqueen', 1, 196, '', 176), 'The hardest battles', '[data-s=night]']];
const TO = { tasks: () => tasks(), pass: () => pass(), endless: () => endless(), elite: () => home(1), night: () => home(2), norm: () => home(0) };
let HM = 0;
function home(m) {
  if (S.lv > LAST) return finale();
  HM = m === 1 && past(META.open.elite) ? 1 : m === 2 && past(META.open.night) ? 2 : 0; mend(); if (past(META.open.tasks) && !S.pat) S.pat = now() - META.patrol.start * 36e5;
  const at = HM === 2 ? S.nt : S.el, won = HM ? at > HD.n : S.lv > LAST, n = HM ? HM * 100 + Math.min(at, HD.n) : Math.min(S.lv, LAST), i = n % 100, l = stg(n), x = HM ? null : nextNew(), sick = ill().length; ov.hidden = true; ov.onclick = null; show('home');
  const sd = k => SIDE.filter(s => s[0] === k && past(s[1])).map(s => { const me = HM === 1 && s[4] === 'elite' || HM === 2 && s[4] === 'night', q = me ? ['', '', 'Normal', () => pic('footman', 1, 44), 'norm'] : s, d = DOT[q[4]]; return `<button class="si" data-s="${q[4]}"><i>${typeof q[3] === 'function' ? q[3]() : q[3]}</i><b>${q[2]}</b>${d && d() ? DOTU : ''}</button>`; }).join('');
  const path = x ? Array.from({ length: x.n - n + 1 }, (_, i) => `<i class="${i ? '' : 'me'}"></i>`).join('') : '', q = HM && !won ? hx(n) : null;
  view.innerHTML = `${field(n)}${top()}<h2 class="${won ? 'won' : l.boss ? 'boss' : ''}${S.lv > 3 ? '' : ' hi1'} m${HM}">${NMS[HM]} <b>${i}</b></h2>${n >= 7 ? `<div class="vs">${pic('footman', 0, 30)}<span>${sum(ids().map(stand))}</span>${sick ? BAND : ''}${SW}<span>${sum(l.f)}</span>${pic('footman', 1, 30)}</div>` : ''}<div class="sl">${sd('l')}</div><div class="sr">${sd('r')}</div><div class="sa">${sd('a')}</div><div class="sb2">${sd('b')}</div>${x ? `<div class="rd"><i class="nx">${pic(x.u, 0, 47, S.met.has(x.u) ? '' : 'sil', 43)}</i><div><b>Win Level ${x.n}</b><div class="ln">${path}</div></div><img src="page/u/i-chest.webp" alt=""></div>` : ''}${q ? `<div class="rd"><i class="nx">${q.c ? tk(q.c) : COIN}</i><div><b>First win</b><div class="fw"><span>${q.c ? `${tk(q.c)}×${q.k}` : `${COIN}${num(200 * q.k)}`}</span><span>${GEM}${q.gem}</span>${q.gold ? `<span>${COIN}${num(q.gold)}</span>` : ''}</div></div><img src="page/u/i-chest.webp" alt=""></div>` : ''}<button class="seal" id="bt">Battle</button>${nav('home')}<div id="hc"></div>`;
  aim(1); $('#bt').onclick = () => enter(n); wire(); view.querySelectorAll('.sp').forEach(b => b.onclick = () => { const h = $('#hc'), u = b.dataset.u, same = h.dataset.u === u; h.dataset.u = same ? '' : u; h.className = same ? '' : 'on foe'; h.innerHTML = same ? '' : info(u, 1); }); $('#hc').onclick = e => { e.currentTarget.className = ''; e.currentTarget.dataset.u = ''; }; view.querySelectorAll('.si').forEach(b => b.onclick = () => TO[b.dataset.s]());
  if (n === 2) setTimeout(() => screen === 'home' && ov.hidden && pointAt('#bt'), window.FAST ? 1 : 900); if (!S.next) newSys();
}
function newSys() {
  const s = SYS.find(s => past(s[1]) && !S.told.has(s[0])); if (!s) return; sfx('promote'); ov.className = 'rv t2 sy'; ov.innerHTML = `${s[0] === 'fin' ? '' : '<em>NEW</em>'}<h4${s[2].length > 9 ? ' class="lg"' : ''}>${s[2]}</h4><div class="big">${s[3]()}</div><p class="on">${s[4]}</p><p>Tap to continue</p>`; ov.hidden = false; const t0 = Date.now();
  ov.onclick = () => { if (Date.now() - t0 < (window.FAST ? 0 : 350)) return; ov.onclick = null; S.told.add(s[0]); save(); ov.hidden = true; lock(); if (SYS.some(s => past(s[1]) && !S.told.has(s[0]))) return newSys(); if (s[5]) pointAt(s[5]); };
}
const TTB = [['day', 'Daily'], ['ci', 'Check-in'], ['pat', 'Patrol']]; let TT = 'day';
const pn = (t, body, tabs) => { ov.className = 'pnl'; ov.onclick = null; ov.innerHTML = `<div class="pn"><h3>${t}</h3><button class="px tp" id="px" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg></button><div class="pb">${body}</div></div>${tabs || ''}`; ov.hidden = false; $('#px').onclick = () => { ov.hidden = true; lock(); home(HM); }; };
function tasks(t) {
  const d = tdot(), D = today(); point(); if (ov.hidden) lock(); TT = t || (d.ci ? 'ci' : d.day ? 'day' : d.pat ? 'pat' : 'day'); let h = '';
  if (TT === 'day') {
    const p = pts(); h = `<div class="bx"><i style="width:${p}%"></i>${META.box.map(([k, g, v], i) => { const o = D.box >> i & 1, r = !o && p >= k; return `<button class="tp ${o ? 'o' : r ? 'r' : ''}" data-b="${i}" style="left:${k}%">${im(o ? 'chest-open' : 'chest')}<b>${k}</b>${r ? DOTU : ''}</button>`; }).join('')}</div>` + META.tasks.map(([k, t, n], i) => { const v = Math.min(n, tval(k)), o = D.got >> i & 1; return `<div class="tr${o ? ' o' : ''}"><i>${im('star')}<b>20</b></i><div><b>${t}</b><u class="rg"><i style="width:${v / n * 100}%"></i><b>${v}/${n}</b></u></div>${o ? '<span class="ck">✓</span>' : v >= n ? `<button class="btn sm g" data-c="${i}">Collect</button>` : `<button class="btn sm b" data-g="${k}">Go</button>`}</div>`; }).join('') + `<p class="tl">New tasks in ${dayLeft()}</p>`;
  } else if (TT === 'ci') {
    const n = S.ci.n % 7, can = S.ci.d < dayNo(), on = can || n ? n : 7; h = `<div class="wk">${META.week.map(([k, v], i) => { const o = i < on, r = can && i === n; return `<button class="tp ${o ? 'o' : r ? 'r' : ''}" data-d="${i}"><b>Day ${i + 1}</b>${CG(k)}<span>${num(v)}</span>${o ? '<s>✓</s>' : ''}${r ? DOTU : ''}</button>`; }).join('')}</div><p class="tl">${can ? 'Tap to collect' : `Next in ${dayLeft()}`}</p>`;
  } else {
    const q = hrs(), cap = cardOn('b') ? META.patrol.cap2 : META.patrol.cap, g = Math.floor(q * rate()), me = [...new Set(mine())].sort((a, b) => U[b].v - U[a].v).slice(0, 4), fast = !D.fast && vids();
    h = `<div class="ps"><img class="tn" src="page/h/tent.webp" alt="">${me.map((u, i) => `<span style="left:${[37, 60, 80, 17][i]}%;top:${[83, 91, 82, 93][i]}%;--w:${(DIM[u][0] * BS).toFixed(1)}px">${std(u, 0, 1.05)}</span>`).join('')}</div><div class="pg">${COIN}<b>${num(g)}</b><span>${COIN}${num(rate())} an hour</span></div><u class="rg"><i style="width:${q / cap * 100}%"></i><b>${q >= cap ? `Full, ${cap}h` : `${span(q * 36e5)} of ${cap}h`}</b></u><div class="two"><button class="btn b${fast ? '' : ' n'}" id="pf">${FILM}+${META.patrol.fast}h</button><button class="btn${g ? ' g' : ' n'}" id="pc">Collect</button></div>`;
  }
  pn('Tasks', h, `<div class="tbs">${TTB.map(([k, t]) => `<button class="tp${k === TT ? ' on' : ''}" data-t="${k}"><b>${t}</b>${d[k] ? DOTU : ''}</button>`).join('')}</div>`);
  const on = (q, f) => ov.querySelectorAll(q).forEach(b => b.onclick = () => f(b)), again = () => { save(); tasks(TT); };
  on('.tbs button', b => tasks(b.dataset.t)); on('[data-c]', b => { D.got |= 1 << +b.dataset.c; sfx('star', 1); again(); });
  on('[data-b]', b => { const i = +b.dataset.b, [k, g, v] = META.box[i]; if (D.box >> i & 1) return; if (pts() < k) return toast(`${g === 'gold' ? '+' + v + ' gold' : '+' + v + ' gems'} at ${k}`); D.box |= 1 << i; pay2(g, v); track('box', k); gain([[g, v]]); again(); });
  on('[data-g]', b => { const k = b.dataset.g; ov.hidden = true; lock(); if (k === 'pat') return tasks('pat'); if (k === 'win') return home(0); k === 'vid' && past(META.open.shop) ? shop('of') : summon(); });
  on('[data-d]', b => { if (+b.dataset.d !== S.ci.n % 7 || S.ci.d >= dayNo()) return; const [k, v] = META.week[S.ci.n % 7]; S.ci.n++; S.ci.d = dayNo(); pay2(k, v); track('checkin', S.ci.n); gain([[k, v]]); again(); });
  on('#pc', b => { const g = Math.floor(hrs() * rate()); if (!g) return shake(b); S.gold += g; S.pat = now(); did('pat'); track('patrol', g); gain([['gold', g]]); again(); });
  on('#pf', b => { if (b.classList.contains('n')) { shake(b); return toast(D.fast ? 'Once a day' : 'No videos left today', 1); } watch(() => { const g = META.patrol.fast * rate(); today().fast++; S.gold += g; did('pat'); gain([['gold', g]]); again(); }); });
}
let ST = 'of';
const CIC = { a: 'bandage', b: 'i-map', c: 'medal' }, perk = c => c.id === 'a' ? ['Heal 2× faster'] : c.id === 'b' ? ['Patrol holds 24h', 'Endless +1 a day'] : [];
function shop(t) {
  if (t) ST = t; const keep = screen === 'shop' && view.querySelector('.sy2') ? view.querySelector('.sy2').scrollTop : 0, D = today(); S.told.add('in-shop'); ov.hidden = true; ov.onclick = null; show('shop'); const F1 = META.first, usd = u => `$${u}`;
  const of = () => (S.buy1 ? '' : `<div class="sc w o"><div><h5>First purchase</h5><div class="sb">${tk(pick(F1.c) || F1.c)}<b>×${F1.k}</b>${COIN}<b>${num(F1.gold)}</b></div></div><button class="btn sm g" id="sf">${usd(F1.usd)}</button></div>`)
    + `<div class="sc w v"><h5>Free gems</h5><div class="bx"><i style="width:${Math.min(100, D.vid / META.video.max * 100)}%"></i>${META.video.box.map(([k, v], i) => { const o = D.vb >> i & 1, r = boxDue(i); return `<button class="tp ${o ? 'o' : r ? 'r' : ''}" data-v="${i}" style="left:${k / META.video.max * 100}%">${im(o ? 'chest-open' : 'chest')}<b>${k}</b>${r ? DOTU : ''}</button>`; }).join('')}</div><button class="btn sm${vids() ? '' : ' n'}" id="sv">${FILM}Watch</button></div>`
    + META.cards.map(c => { const on = cardOn(c.id), due = cardDue(c); return `<div class="sc w cd${on ? ' o' : ''}"><i class="ci">${im(CIC[c.id])}</i><div><h5>${c.t}</h5>${perk(c).map(t => `<p>${t}</p>`).join('')}<p>Skip ${c.skip} videos a day</p><p class="gg">${GEM}<b>${num(c.now)}</b> now, <b>${c.day}</b> a day</p></div><div class="cb">${on ? due ? `<button class="btn sm g" data-cd="${c.id}">Collect</button>` : '<span class="ck">✓</span>' : `<button class="btn sm" data-ck="${c.id}">${usd(c.usd)}</button>`}<small>${on ? c.days ? `${span(S.card[c.id] - now())} left` : 'Forever' : c.days ? `${c.days} days` : 'Forever'}</small>${on && due ? DOTU : ''}</div></div>`; }).join('');
  const st = () => `<h5>Gems</h5><div class="g3">${META.gems.map(([g, u], i) => `<div class="sc">${GEM}<h5>${num(g)}</h5><button class="btn sm" data-gm="${i}">${usd(u)}</button></div>`).join('')}</div><h5>Gold</h5><div class="g3">${META.gold.map(([g, c], i) => `<div class="sc">${COIN}<h5>${num(g)}</h5><button class="btn sm" data-gd="${i}">${GEM}${num(c)}</button></div>`).join('')}</div>`;
  view.innerHTML = `<div class="wld stl"><i class="wl"></i><img class="aw" src="page/s/awn.webp" alt=""></div>${top()}<div class="sh shp"><div class="s2">${[['of', 'Offers'], ['st', 'Store']].map(([k, t]) => `<button class="tp${k === ST ? ' on' : ''}" data-s2="${k}">${t}</button>`).join('')}</div><div class="sy2">${ST === 'of' ? of() : st()}</div></div>${nav('shop')}`; wire(); view.querySelector('.sy2').scrollTop = t ? 0 : keep;
  const on = (q, f) => view.querySelectorAll(q).forEach(b => b.onclick = () => f(b)), again = () => { save(); shop(); };
  on('[data-s2]', b => shop(b.dataset.s2)); on('#sf', () => buy('First purchase', F1.usd, () => { S.buy1 = 1; S.gold += F1.gold; const R = { tok: [], gold: F1.gold }; give(F1.c, F1.k, R); gain([...R.tok.map(t => [t.c, t.k]), ['gold', R.gold]]); again(); }));
  on('#sv', b => vids() ? watch(() => again()) : (shake(b), toast('No videos left today', 1))); on('[data-v]', b => { const i = +b.dataset.v; if (!boxDue(i)) return D.vb >> i & 1 ? 0 : toast(`Watch ${META.video.box[i][0]} videos`); D.vb |= 1 << i; S.gem += META.video.box[i][1]; gain([['gem', META.video.box[i][1]]]); again(); });
  on('[data-ck]', b => { const c = META.cards.find(c => c.id === b.dataset.ck); buy(c.t, c.usd, () => { S.card[c.id] = c.days ? Math.max(now(), S.card[c.id]) + c.days * 864e5 : 1; S.gem += c.now; gain([['gem', c.now]]); again(); }); });
  on('[data-cd]', b => { const c = META.cards.find(c => c.id === b.dataset.cd); if (!cardDue(c)) return; S.cd[c.id] = dayNo(); S.gem += c.day; gain([['gem', c.day]]); again(); });
  on('[data-gm]', b => { const [g, u] = META.gems[+b.dataset.gm]; buy(`${num(g)} gems`, u, () => { S.gem += g; gain([['gem', g]]); again(); }); }); on('[data-gd]', b => { const [g, c] = META.gold[+b.dataset.gd]; if (S.gem < c) { shake(b); return toast('Not enough gems', 1); } S.gem -= c; S.gold += g; track('gold', g); gain([['gold', g]]); again(); });
}
function pass() {
  const P = META.pass, n = steps(), w = S.lv - 1 + S.el - 1 + S.nt - 1; ov.hidden = true; ov.onclick = null; show('pass'); const cell = (k, i) => { const g = k === 'f' ? P.free : P.paid, o = i <= S.pas[k], r = !o && i <= n && (k === 'f' || S.pas.on); return `<button class="tp pc2 ${k}${o ? ' o' : r ? ' r' : ''}" data-p="${k}">${GEM}<b>${g}</b>${o ? '<s>✓</s>' : k === 'p' && !S.pas.on ? LOCK : ''}</button>`; };
  view.innerHTML = `${field(Math.min(S.lv, LAST))}${top()}<div class="sh psp"><div class="p3"><b>Free</b><u class="rg"><i style="width:${n >= P.steps ? 100 : w % P.per / P.per * 100}%"></i><b>${n >= P.steps ? 'Done' : `${w % P.per}/${P.per} wins`}</b></u><b>Pass${S.pas.on ? '' : LOCK}</b></div><div class="sy2">${Array.from({ length: P.steps }, (_, j) => `<div class="pr${j + 1 <= n ? ' on' : ''}">${cell('f', j + 1)}<i>${im('medal')}<b>${j + 1}</b></i>${cell('p', j + 1)}</div>`).join('')}</div></div><div class="pf"><button class="btn b" id="pk" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" fill="none" stroke="#f5e9c8" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>${S.pas.on ? '' : `<button class="btn g" id="py">Get Pass $${P.usd}</button>`}</div>`;
  aim(1); const y = view.querySelector('.sy2'), a = Math.min(S.pas.f, S.pas.on ? S.pas.p : 99, n); y.scrollTop = Math.max(0, a * 63 - 66); $('#pk').onclick = () => home(HM); const b = $('#py'); if (b) b.onclick = () => buy('Pass', P.usd, () => { S.pas.on = 1; save(); pass(); });
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const k = b.dataset.p, q = n - S.pas[k]; if (k === 'p' && !S.pas.on) return $('#py').click(); if (q <= 0) return; const g = q * (k === 'f' ? P.free : P.paid); S.pas[k] = n; S.gem += g; track('pass', k, n); gain([['gem', g]]); save(); pass(); });
}
const from = () => Math.max(1, S.en.best - META.endless.near);
function endless() {
  const E = META.endless, r = S.run, w = r ? r.w : from(), k = nEn(), skip = w - 1, live = squad(300 + w); point(); if (ov.hidden) lock();
  pn('Endless', `<div class="eb"><div><span>Best</span><b>${S.en.best || '–'}</b></div><div><span>${r ? 'Now' : 'Start'}</span><b>${w}</b></div></div><div class="er">${im('i-chest')}<span>Every wave</span>${COIN}<b>${E.gold}</b>${GEM}<b>${E.gem}</b></div><div class="el">${live.map(id => `<span>${pic(stand(id), 0, 40, '', 36)}</span>`).join('')}</div><p class="tl">${r ? `${live.length} pieces left` : `${META.endless.back} lost pieces return each wave`}${!r && skip > 0 ? `<br>Waves 1 to ${skip} pay at once` : ''}</p><button class="btn${r || k > 0 ? ' g' : ' n'}" id="eg">${r ? 'Continue' : k > 0 ? 'Start' : `Next in ${dayLeft()}`}</button>`); ov.querySelector('.pn').classList.add('sm');
  $('#eg').onclick = e => { if (S.run) return enter(300 + S.run.w); if (nEn() <= 0) return shake(e.currentTarget); today().en++; S.run = { w, dead: [], gold: skip * E.gold, gem: skip * E.gem }; S.gold += skip * E.gold; S.gem += skip * E.gem; track('endless', w); save(); enter(300 + w); };
}
function waveEnd(w) {
  const E = META.endless, r = S.run, k = F.n - 300; F.lost.forEach(o => { if (o.id && o.id !== 'K0' && !r.dead.includes(o.id)) r.dead.push(o.id); }); if (w <= 0) return endRun();
  r.w = k + 1; r.gold += E.gold; r.gem += E.gem; S.gold += E.gold; S.gem += E.gem; S.en.best = Math.max(S.en.best, k); const back = r.dead.slice().sort((a, b) => U[stand(b)].v - U[stand(a)].v).slice(0, E.back); r.dead = r.dead.filter(x => !back.includes(x)); save(); const live = squad(301), all = ids(); if (!live.length) return endRun();
  ov.className = 'win'; ov.innerHTML = `<h3>Wave ${k}</h3><div class="its">${chip(COIN, '+' + E.gold)}${chip(GEM, '+' + E.gem)}</div><div class="el">${all.map(id => `<span class="${back.includes(id) ? 'bk' : r.dead.includes(id) ? 'gn' : ''}">${pic(stand(id), 0, 40, '', 36)}</span>`).join('')}</div>${back.length ? `<p class="tl">${back.length === 1 ? '1 piece returns' : back.length + ' pieces return'}</p>` : ''}<div class="two"><button class="btn b" id="oc">Stop</button><button class="btn" id="oa">Next wave</button></div>`; ov.hidden = false; drops(160); $('#oa').onclick = () => enter(300 + r.w); $('#oc').onclick = endRun;
}
function endRun() {
  const r = S.run; if (!r) return home(0); S.run = null; S.duel = null; const k = r.w - 1, nb = k > 0 && k >= S.en.best; track('run', k); save(); ov.className = 'win'; ov.innerHTML = `<h3>${k} wave${k === 1 ? '' : 's'}</h3>${nb ? '<em class="nb">BEST</em>' : ''}<div class="its">${r.gold ? chip(COIN, num(r.gold)) + chip(GEM, num(r.gem)) : '<p>No wave won</p>'}</div><button class="btn" id="oa">Continue</button>`; ov.hidden = false; $('#oa').onclick = () => { ov.hidden = true; lock(); home(0); };
}
const again = () => { mend(); save(); if (screen === 'castle') castle(CS); else if (screen === 'summon') summon(); else if (screen === 'shop') shop(); else if (screen === 'pass') pass(); else if (screen === 'home') home(HM); };
function menu() {
  if (!ov.hidden || screen === 'fight' && F.phase !== 'play') return; point(); lock(); const inF = screen === 'fight', shut = () => { ov.hidden = true; lock(); if (inF) hint(); };
  ov.className = 'ask'; ov.hidden = false; ov.innerHTML = `<h3>Menu</h3><div class="mu"><button class="btn b" id="m2">Send result</button><button class="btn b" id="m3">Start over</button></div><button class="btn" id="ono">Close</button>`;
  const on = (q, f) => { const e = $(q); if (e) e.onclick = f; }; on('#ono', shut); on('#m2', send); on('#m3', over);
}
function jump(n) {
  run++; const k = { skew: S.skew, log: S.log, sec: S.sec, rev: S.rev, usd: S.usd, jmp: 1 }; S = Object.assign(fresh(), k); track('jump', n);
  if (n > 1) { const p = LV.typical(Math.min(n, LAST)); S.men = []; S.lay = { K0: [...HOME.K0] }; p.men.forEach((u, i) => { S.lay['M' + i] = seat(u, n); S.men.push({ id: 'M' + i, u }); }); Object.assign(S, { lv: n, tok: p.tok, gold: n > 3 ? p.gold : 0, bank: n > 3 ? 0 : p.gold, gem: n > 6 ? p.gem : 0, cas: Math.max(0, p.men.length - 3), first: n > 6 ? 1 : 0 }); for (let i = 1; i < n; i++) L[i - 1].f.forEach(u => S.met.add(u)); mine().forEach(u => S.met.add(u)); }
  S.el = Math.min(HD.n + 1, Math.max(1, n - META.open.elite)); S.nt = Math.min(HD.n + 1, Math.max(1, n - META.open.night)); const op = SYS.filter(s => past(s[1])); op.slice(0, -1).forEach(s => S.told.add(s[0])); if (op.length && op[op.length - 1][1] !== n - 1) S.told.add(op[op.length - 1][0]); if (S.told.has('shop')) S.told.add('in-shop');
  ov.hidden = true; ov.onclick = null; HM = 0; CS = {}; if (F) clearTimeout(F.ht); S.next = S.duel = null; window.SETUP && SETUP(S); n === 1 ? fight(1) : home(0);
}
const RM = matchMedia('(prefers-reduced-motion:reduce)'), MO = () => !window.FAST && !RM.matches, rn = (a, b) => a + Math.random() * (b - a);
const layers = () => [$('#gd'), cells, pcs, dots]; let CAM = [];
const camV = (e, s, P, x, y) => { const o = getComputedStyle(e).transformOrigin.split(' ').map(parseFloat), k = 1 - s; return { translate: `${((P[0] - e.offsetLeft - o[0]) * k + x).toFixed(2)}px ${((P[1] - e.offsetTop - o[1]) * k + y).toFixed(2)}px`, scale: String(s) }; };
const spotOf = (c, r, up) => [fx(cx(c)), fyy(fy(r) - (up || 0)) + cells.offsetTop];
const uncam = () => { CAM.forEach(a => a.cancel()); CAM = []; fightEl.classList.remove('cine'); ['#vt', '#vg'].forEach(k => { const v = $(k); if (v) v.remove(); }); };
function jolt(a, P) { const z = 1 + Math.max(.012, a * .0026); layers().forEach(e => { const k = (s, x, y) => camV(e, s, P, x, y); e.animate([k(1, 0, 0), { ...k(z, -a * .3, -a), offset: .2 }, { ...k(z, a * .26, a * .4), offset: .48 }, { ...k(1 + (z - 1) * .5, -a * .1, -a * .16), offset: .74 }, k(1, 0, 0)], { duration: 190 + a * 17, easing: 'ease-out' }); }); }
function lift(o, ms) {
  const b = '50% 100%'; o.el.querySelectorAll('img').forEach(i => i.animate([{ translate: '0 0', scale: '1' }, { translate: '0 -15px', scale: '1.05', offset: .36, easing: 'linear' }, { translate: '0 -19px', scale: '1.06', offset: .77, easing: 'cubic-bezier(.7,0,1,.6)' }, { translate: '0 0', scale: '1' }].map(k => ({ ...k, transformOrigin: b })), { duration: ms, easing: 'cubic-bezier(.2,.8,.4,1)' }));
  o.el.firstElementChild.animate([{ scale: '1', opacity: 1 }, { scale: '.74', opacity: .5, offset: .36 }, { scale: '.7', opacity: .45, offset: .77 }, { scale: '1', opacity: 1 }], { duration: ms });
}
const squash = o => o.el.querySelectorAll('img').forEach(i => i.animate([{ scale: '1.09 .9' }, { scale: '.97 1.04', offset: .45 }, { scale: '1 1' }].map(k => ({ ...k, transformOrigin: '50% 100%' })), { duration: 190, easing: 'ease-out' }));
const MASK = new Map(); const solid = im => { const k = im.src; if (!MASK.has(k)) { let d = null; try { const c = document.createElement('canvas'); c.width = 20; c.height = 36; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 20, 36); d = x.getImageData(0, 0, 20, 36).data; } catch (e) {} MASK.set(k, d); } const d = MASK.get(k); return (x, y) => !d || d[(Math.min(35, y * 36 | 0) * 20 + Math.min(19, x * 20 | 0)) * 4 + 3] > 90; };
function cut(im, nc, nr) {
  const at = solid(im), g = Array.from({ length: nr + 1 }, (_, j) => Array.from({ length: nc + 1 }, (_, i) => [i / nc + (i && i < nc ? rn(-.32, .32) / nc : 0), j / nr + (j && j < nr ? rn(-.32, .32) / nr : 0)])), out = [];
  const add = p => { const m = [0, 1].map(k => p.reduce((a, b) => a + b[k], 0) / p.length); if (at(m[0], m[1])) out.push([p, m]); };
  for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const [a, b, c, d] = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]; if (Math.random() < .42) { if (Math.random() < .5) { add([a, b, c]); add([a, c, d]); } else { add([a, b, d]); add([b, c, d]); } } else add([a, b, c, d]); }
  return out;
}
const RB = 24;
function boom(v, o, lv, soft) {
  if (!MO()) return; const king = v.u === 'king', im = v.el.lastChild, W = v.w, H = v.h, X = cx(v.c), Y = fy(v.r), dx = o ? Math.sign(v.c - (o.c0 === undefined ? v.c : o.c0)) : 0, dy = o ? Math.sign(v.r - (o.r0 === undefined ? v.r : o.r0)) : 0;
  const box = document.createElement('div'); box.className = 'brk'; box.style.transform = `translate(${X}px,${Y}px)`; pcs.append(box);
  let a = cut(im, king ? 4 : 3, (king ? 6 : 4) + (lv > 2 ? 1 : 0)); if (soft) a = a.sort(() => Math.random() - .5).slice(0, 5); let keep = soft ? 1 : king ? 6 : 2 + (lv > 1 ? 1 : 0); const pw = 1 + Math.min(lv, 4) * .09 + (king ? .28 : 0), G = 1050;
  a.forEach(([p, m], n) => {
    const e = document.createElement('i'), s0 = soft ? .55 : 1, h0 = (1 - m[1]) * H, q0 = m[0] - .5 + rn(-.14, .14), vx = (Math.sign(q0) * 78 + q0 * 250 + dx * 60) * pw, vg = (rn(-46, 62) + dy * 34) * pw, vh = rn(70, 235) * pw * (soft ? .8 : 1), t1 = (vh + Math.sqrt(vh * vh + 2 * G * h0)) / G, u = (G * t1 - vh) * .26, t2 = 2 * u / G, T = t1 + t2 + .16, w = rn(-520, 520), K = 16, f = [];
    for (let k = 0; k <= K; k++) { const t = T * k / K; let x, g, h, r; if (t < t1) { x = vx * t; g = vg * t; h = h0 + vh * t - G * t * t / 2; r = w * t; } else { const q = Math.min(t - t1, t2); x = vx * (t1 + q * .42); g = vg * (t1 + q * .42); h = u * q - G * q * q / 2; r = w * (t1 + q * .5); } const s = s0 * (1.08 - .3 * Math.min(1, t / t1)); f.push({ transform: `translate(${x.toFixed(1)}px,${(g - Math.max(0, h) + h0).toFixed(1)}px) rotate(${r.toFixed(0)}deg) scale(${s.toFixed(3)})`, opacity: t > t1 + t2 ? 1 - (t - t1 - t2) / .16 : 1 }); }
    e.style.cssText = `left:${-W * v.x}px;top:${-H}px;width:${W}px;height:${H}px;background-image:url("${im.src}");clip-path:polygon(${p.map(q => `${(q[0] * 100).toFixed(1)}% ${(q[1] * 100).toFixed(1)}%`).join(',')});transform-origin:${(m[0] * 100).toFixed(1)}% ${(m[1] * 100).toFixed(1)}%`; box.append(e); e.animate(f, { duration: T * 1000, fill: 'forwards' });
    if (keep && n % 3 === 0) { keep--; const z = e.cloneNode(), q = p.length > 3 ? .3 : .38, sx = (Math.random() < .5 ? -1 : 1) * rn(13, 20), sy = rn(-5, 7); z.className = 'rb'; z.style.transform = `translate(${(X + sx - (m[0] - v.x) * W).toFixed(1)}px,${(Y + sy + h0).toFixed(1)}px) rotate(${rn(0, 360).toFixed(0)}deg) scale(${q})`; const me = run; setTimeout(() => { if (me !== run) return; pcs.append(z); const all = pcs.querySelectorAll('.rb'); if (all.length > RB) all[0].remove(); }, t1 * 1000); }
  });
  for (let i = 0, n = soft ? 4 : 8; i < n; i++) { const e = document.createElement('u'), t = 6.28 * i / n + rn(-.3, .3), d = rn(20, 36) * pw, q = (k, z) => `translate(${(Math.cos(t) * d * k).toFixed(1)}px,${(Math.sin(t) * d * .45 * k - 5 * k).toFixed(1)}px) scale(${z.toFixed(2)},${(z * .62).toFixed(2)})`, z = rn(.8, 1.15) * (soft ? .7 : 1); box.prepend(e); e.animate([{ transform: q(.15, z * .4), opacity: 1 }, { transform: q(.72, z * .85), opacity: .95, offset: .22 }, { transform: q(1, z * 1.15), opacity: 0 }], { duration: rn(460, 700), easing: 'ease-out', fill: 'forwards' }); }
  setTimeout(() => box.remove(), 1500); jolt((soft ? 3 : 4.5) + Math.min(lv, 4) * 1.1 + (king ? 4 : 0), spotOf(v.c, v.r));
}
const flash = (v, soft) => v.el.lastChild.animate([{ filter: 'brightness(1) contrast(1)' }, { filter: 'brightness(2.6) contrast(.7)', offset: .5 }, { filter: 'brightness(2.2) contrast(.8)' }], { duration: 60, fill: soft ? 'none' : 'forwards' });
const streak = e => { F.sk = F.sk && F.sk[0] === e ? [e, F.sk[1] + 1] : [e, 1]; return F.sk[1]; };
const tapped = ms => new Promise(ok => { const c = new AbortController(), t = Date.now(), done = () => { c.abort(); ok(); }; addEventListener('pointerdown', () => { if (Date.now() - t > 350) done(); }, { capture: true, signal: c.signal }); setTimeout(done, ms); });
async function winCut() {
  if (!MO() || !F.last && !(F.eye >= 0)) return; const t = F.eye >= 0 ? F.eye : F.last[1], P = spotOf(t % CO, (t / CO) | 0, 24), S1 = 1.36, H = window.LAY ? LAY.H : 844, g = $('#gd'), L0 = g.offsetLeft, T0 = g.offsetTop, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const x = lim(195 - P[0], 390 - P[0] - S1 * (L0 + g.offsetWidth - P[0]), -P[0] - S1 * (L0 - P[0])), y = lim(H * .53 - P[1], H - P[1] - S1 * (T0 + g.offsetHeight - P[1]), -P[1] - S1 * (T0 - P[1]));
  lock(1500); fightEl.classList.add('cine'); CAM = layers().map(e => e.animate([camV(e, 1, P, 0, 0), camV(e, S1, P, x, y)], { duration: 640, easing: 'cubic-bezier(.25,.7,.2,1)', fill: 'forwards' }));
  const g0 = document.createElement('div'), v = document.createElement('div'); g0.id = 'vg'; g0.style.cssText = `left:${P[0] + x}px;top:${P[1] + y - 30}px`; fightEl.append(g0); v.id = 'vt'; v.style.top = lim(P[1] + y - 142, 78, H * .34) + 'px'; v.innerHTML = '<b>Victory!</b>'; scr.append(v); await tapped(1150); lock(420);
}
function stay(v) { const d = v.el.querySelector('.dais'), b = document.createElement('div'); if (!d) return; b.className = 'pc thr'; b.style.cssText = `transition:none;transform:translate(${cx(v.c)}px,${fy(v.r)}px);z-index:${99 + Math.round((v.r + .88) * 10)}`; b.append(d); pcs.append(b); }
const TIP = 106;
async function bow() {
  const me = run, k = F.P.wk, q = F.P.pq[k], o = F.els[k], im = o.el.lastChild, W = o.w, H = o.h; F.phase = 'end'; F.busy = true; F.eye = q; F.hm = null; clearTimeout(F.ht); point(); marks(); card();
  const nw = !S.told.has('bow'), say = () => { S.told.add('bow'); toast('The enemy king gives up', 0, 4000, spotOf(c, o.r, H + 22)[1] < 92 ? spotOf(c, o.r, -24)[1] : 0); };
  const c = q % CO, X = fx(cx(c)), z = fr()[0], free = d => (d > 0 ? 390 - X : X) < H * .74 * z ? -1 : c + d < 0 || c + d >= CO ? .4 : F.P.bd[q + d] >= 0 ? 0 : F.P.wall[q + d] ? .3 : 1, d = free(1) === free(-1) ? (X < 195 ? 1 : -1) : free(1) > free(-1) ? 1 : -1;
  const back = -d * H * .3, piv = back + d * W * .45, lie = `translate(${(piv + d * H * .42).toFixed(1)}px,1px) scale(${(H / W).toFixed(2)},.9)`, at = (r, x, e, t) => ({ transform: `translate(${(x * back).toFixed(1)}px,${(x * 3).toFixed(1)}px) rotate(${(d * r).toFixed(1)}deg)`, offset: t, easing: e || 'ease-in-out' }); im.style.transformOrigin = `${((o.x + d * .45) * 100).toFixed(1)}% 94%`; im.style.transition = 'none';
  if (!MO()) { im.style.transform = at(TIP, 1).transform; o.el.querySelector('i').style.transform = lie; if (nw) { say(); await wait(1400); if (me !== run) return; } return end(1, 1); }
  if (nw) say(); await wait(300); if (me !== run) return; const T = 1180, t1 = .6;
  im.animate([at(0, 0, 0, 0), at(-5, 0, 0, .1), at(4, 0, 0, .19), at(-6, 0, 0, .29), at(-5, 0, 'cubic-bezier(.6,0,.95,.55)', .34), at(TIP, 1, 'ease-out', t1), at(TIP - 13, 1, 'ease-in', .73), at(TIP, 1, 'ease-out', .85), at(TIP - 4, 1, 'ease-in', .92), at(TIP, 1, 0, 1)], { duration: T, fill: 'forwards' });
  o.el.querySelector('i').animate([{ transform: 'none', offset: 0 }, { transform: 'none', offset: .4, easing: 'ease-in' }, { transform: lie, offset: t1 }, { transform: lie, offset: 1 }], { duration: T, fill: 'forwards' });
  await wait(T * t1); if (me !== run) return; sfx('clack'); jolt(6, spotOf(c, o.r)); setTimeout(() => { if (me === run) sfx('clack'); }, T * .25);
  const b = document.createElement('div'); b.className = 'brk'; b.style.cssText = `transform:translate(${cx(c) + piv}px,${fy(o.r) + 1}px);z-index:${o.el.style.zIndex - 1}`; pcs.append(b);
  for (let i = 0; i < 10; i++) { const u = i / 9, e = document.createElement('u'), x = d * H * (u * .98 - .06), v = (.34 + .3 * u) * rn(.8, 1.2), g = (k, a) => `translate(${(x + d * (u - .42) * 34 * k).toFixed(1)}px,${(-2 - 15 * k * v * rn(.7, 1.3)).toFixed(1)}px) scale(${(a * v * 1.15).toFixed(2)},${(a * v * .85).toFixed(2)})`; b.append(e); e.animate([{ transform: g(0, .4), opacity: 0 }, { transform: g(.35, .9), opacity: .85, offset: .18 }, { transform: g(.75, 1.2), opacity: .55, offset: .55 }, { transform: g(1, 1.5), opacity: 0 }], { duration: rn(520, 820), delay: (1 - u) * 60, easing: 'ease-out', fill: 'both' }); } setTimeout(() => b.remove(), 1000);
  await wait(T * (1 - t1) + (nw ? 700 : 120)); if (me !== run) return; return end(1, 1);
}
function flyTitle() {
  const v = $('#vt'), h = ov.querySelector('h3'); if (!v || !h) return; const a = v.firstElementChild; a.getAnimations().forEach(x => x.finish());
  const k = scr.getBoundingClientRect().width / scr.offsetWidth || 1, p = a.getBoundingClientRect(), q = h.getBoundingClientRect(), z = parseFloat(getComputedStyle(h).fontSize) / parseFloat(getComputedStyle(a).fontSize), end = () => { h.style.opacity = ''; v.remove(); }; h.style.opacity = 0;
  a.animate([{ transform: 'none' }, { transform: `translate(${((q.left + q.width / 2 - p.left - p.width / 2) / k).toFixed(1)}px,${((q.top + q.height / 2 - p.top - p.height / 2) / k).toFixed(1)}px) scale(${z.toFixed(3)})` }], { duration: 360, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }).finished.then(end, end);
}
function deal(ms) { if (!MO()) return; ov.classList.add('dl'); const c = new AbortController(); let t = 0; const done = () => { clearTimeout(t); c.abort(); ov.classList.remove('dl'); }; t = setTimeout(done, ms); ov.addEventListener('pointerdown', () => { ov.getAnimations({ subtree: true }).forEach(a => { try { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); } catch (e) {} }); done(); }, { signal: c.signal }); }
function drops(at) { if (!MO()) return; const me = run; ov.querySelectorAll('.its>.cr').forEach((e, i) => { const d = at + i * 190, h = e.innerHTML, k = h.includes('i-coin') ? 'coins' : h.includes('i-gem') ? 'star' : 'join'; e.style.setProperty('--dl', d + 'ms'); e.classList.add('dp'); setTimeout(() => { if (me === run && e.isConnected && !ov.hidden && (!ov.classList.contains('win') || ov.classList.contains('dl') || !i)) sfx(k, k === 'star' ? 1 : undefined); }, d + 210); }); }
function openChest() { if (MO()) ov.classList.add('dl'); flyTitle(); const c = ov.querySelector('.ch'); if (!MO() || !c) return 0; const me = run, w = document.createElement('div'); w.className = 'chw'; c.replaceWith(w); w.innerHTML = '<u></u><img class="c0" src="page/u/chest.webp" alt=""><img class="c1" src="page/u/chest-open.webp" alt="">'; setTimeout(() => { if (me === run && w.isConnected && !ov.hidden) sfx('chest'); }, 60); deal(980 + 190 * ov.querySelectorAll('.its>.cr').length); return 640; }
const upHtml = (a, z) => { const p = u => pic(u, 0, 196, '', 176), b = v => S.lv >= 7 ? `<b class="pw">${SW}<span>${v}</span></b>` : ''; return MO() ? `<s></s><span class="o0">${p(a)}</span><span class="o1">${p(z)}</span>${b(U[a].v)}` : p(z) + b(U[z].v); };
const tokFly = (res, left) => {
  const el = [...view.querySelectorAll('.kit>.rp')], t0 = 460 + (res.length - 1) * 140 + 420;
  res.forEach((c, i) => setTimeout(() => { const e = el[i]; if (!e || !e.isConnected) return;
    const k = view.querySelector(`.kc[data-c="${c}"]`), x = parseFloat(e.style.left), y = parseFloat(e.style.top), z = parseFloat(e.style.getPropertyValue('--w')), X = k ? parseFloat(k.style.left) : KB.lx, Y = k ? KB.y - 60 : -60, s = k ? 46 / z : .4;
    e.style.zIndex = 9; const a = e.animate([{ transform: 'none' }, { transform: `translate(${(X - x) * .3}px,-26px) scale(1.08)`, offset: .32, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${X - x}px,${Y - y}px) scale(${s})` }], { duration: 400, easing: 'ease-out', fill: 'forwards' });
    a.onfinish = () => { if (!e.isConnected) return; e.remove(); if (!k) return; left[c]--; const was = k.classList.contains('ok'), v = S.tok[c] - left[c], q = document.createElement('div'); q.innerHTML = cellIn(c, v); const N = q.querySelectorAll('.pz img'), O = k.querySelectorAll('.pz img');
      O.forEach((o, j) => o.style.clipPath = N[j].style.clipPath); k.querySelector('.kn').replaceWith(q.querySelector('.kn')); k.classList.remove('hop'); void k.offsetWidth; k.classList.add('hop');
      if (!was && cellOk(c, v)) { k.classList.add('ok'); k.insertAdjacentHTML('beforeend', UPA); if (screen === 'summon' && ov.hidden) sfx('join'); } };
  }, t0 + i * 110));
};
const upTick = z => { const e = ov.querySelector('.pw span'); if (e && MO()) setTimeout(() => { if (e.isConnected) { e.textContent = U[z].v; e.className = 'up'; } }, 430); };
async function bossBand() { if (!MO()) return; const me = run, d = document.createElement('div'); d.id = 'bb'; d.innerHTML = `<div><span>${pic('king', 1, 92)}</span><b>${[...'BOSS'].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')}</b></div>`; scr.append(d); setTimeout(() => { if (me === run) sfx('warning'); }, 180); await tapped(1500); d.classList.add('off'); setTimeout(() => d.remove(), 260); }
const CLOUD = ['page/h/cloud-l.webp', 'page/h/cloud-r.webp']; let CLN = 0;
async function clouds(fn, load) {
  if (!MO() || !CLOUD.every(have)) { if (load && await load() === false) return; return fn(); } const me = ++CLN; let c = $('#cl'); if (!c) { c = document.createElement('div'); c.id = 'cl'; c.innerHTML = CLOUD.map(u => `<b><img src="${u}" alt=""><img class="m" src="${u}" alt=""></b>`).join(''); scr.append(c); } lock(900); c.className = ''; c.offsetWidth; c.className = 'in';
  await wait(330); if (me !== CLN) return; if (load && await load() === false) { c.className = 'out'; return; } if (me !== CLN) return; fn(); await wait(90); if (me !== CLN) return; c.className = 'out'; await wait(520); if (me === CLN) c.className = '';
}
function finale() {
  if (hold('end', finale)) return;
  ov.hidden = true; show('end'); const s = stats(), a = ids(), pawn = x => unit(x) === 'footman', back = ['K0', ...a.filter(x => !pawn(x))], front = a.filter(pawn), at = i => { const r = i < back.length ? 0 : 1, l = r ? front : back, k = r ? i - back.length : i, w = l.map(x => DIM[unit(x)][0] * BS * z), W = w.reduce((a, b) => a + b, 0), g = Math.min(13 * z, (358 - W) / (l.length - 1 || 1)); return [195 - (W + g * (l.length - 1)) / 2 + w.slice(0, k).reduce((a, b) => a + b + g, 0) + w[k] * (DIM[unit(l[k])][2] ?? .5), yb - (r || !front.length ? 0 : 72 * z)]; }, d = Math.max(0, 844 - LAY.H) * .25, z = LAY.H > 740 ? 1.18 : 1, yb = LAY.H - 249 + d - Math.max(13, (LAY.H - 524 + d - 160 * z) / 2); while (back.length > 6) front.push(back.pop());
  back.splice(back.length >> 1, 0, back.shift());
  const men = [...back, ...front].map((id, i) => { const u = unit(id), [x, y] = at(i); return `<div class="rp" style="left:${x}px;top:${y}px;z-index:${Math.round(y)};--w:${(DIM[u][0] * BS * z).toFixed(1)}px;animation-delay:${window.FAST ? 0 : i * 70}ms">${std(u, 0, z)}</div>`; }).join('');
  const st = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  view.innerHTML = `<div class="wld hall">${hallI(3)}${men}</div>${top()}<h2>All <b>10</b> won!</h2><div class="sh fin"><div class="st">${st(s.fights, 'battles')}${st(s.lost, 'lost')}${st(s.min, 'minutes')}</div>${s.more === undefined ? '<b class="qq">Want more levels?</b><div class="two"><button class="btn b" id="q0">No</button><button class="btn" id="q1">Yes</button></div>' : '<b class="qq">Thank you!</b><div class="two"><button class="btn b" id="q3">Start over</button><button class="btn" id="q2">Send result</button></div>'}</div>${nav('home')}`; wire();
  const say = v => () => { track('more', v); save(); finale(); }, on = (q, f) => { const e = $(q); if (e) e.onclick = f; }; on('#q0', say(0)); on('#q1', say(1)); on('#q2', send); on('#q3', over); if (!S.fin) { S.fin = 1; track('done'); save(); sfx('victory'); }
}
window.GAME = { jump, have, fight, home, castle, summon, boot, reveal, save, load, finale, enter, shop, tasks, pass, endless, watch, stg, payX, today, waveEnd, endRun, dayNo, steps, DOT, META, squad, can, full, fee, rest, ways, slot, give, menu, art, stats, result, resume, mend, wound, pay: payout, draw, finish: end, tap, xyOf: s => [fx(cx(s % CO)), fyy(G.BY + G.CH * (((s / CO) | 0) + .5)) - DY()], legal: () => legal(), get S() { return S; }, get F() { return F; }, get screen() { return screen; }, pic, mv, lay, U, L, NEWAT, ready, hire, promote };
})();
