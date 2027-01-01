window.CHESS=(()=>{const D={},C={};const req=n=>{n=n.replace("./","");if(C[n])return C[n].exports;const m=C[n]={exports:{}};D[n](m,req);return m.exports;};
D["measured.json"]=m=>{m.exports={"footman": 1, "pikeman": 2, "lighthorse": 3, "guard": 3, "monk": 3, "priest": 5, "tower": 5, "siege": 7, "heavyhorse": 7, "queen": 9, "archbishop": 9, "chariot": 10, "elephant": 10, "warqueen": 12}};
D["units.js"]=(module,require)=>{
const ORTH = [[0, -1], [0, 1], [-1, 0], [1, 0]], DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]], K8 = ORTH.concat(DIAG);
const KN = [[1, -2], [-1, -2], [2, -1], [-2, -1], [2, 1], [-2, 1], [1, 2], [-1, 2]];
const D2 = [[-2, -2], [2, -2], [-2, 2], [2, 2]], O2 = [[0, -2], [0, 2], [-2, 0], [2, 0]];
const FD = [[-1, -1], [1, -1]];
const U = {
  king:      { cls: 'K', v: 100, zh: '王', en: 'King', st: K8 },
  footman:   { cls: 'P', tier: 'b', v: 1, zh: '步兵', en: 'Footman', mo: ORTH, ca: FD, next: 'pikeman' },
  pikeman:   { cls: 'P', tier: 'p', v: 3, zh: '長槍兵', en: 'Pikeman', mo: ORTH, ca: FD.concat([[0, -1]]), c2: [[0, -1]], next: 'guard' },
  guard:     { cls: 'P', tier: 'o', v: 5, zh: '近衛', en: 'Royal Guard', st: K8, c2: [[0, -1]] },
  lighthorse:{ cls: 'N', tier: 'b', v: 3, zh: '輕騎', en: 'Light Horse', st: KN, next: 'heavyhorse' },
  heavyhorse:{ cls: 'N', tier: 'p', v: 6, zh: '重騎', en: 'Heavy Horse', st: KN.concat(K8), next: 'elephant' },
  elephant:  { cls: 'N', tier: 'o', v: 9, zh: '戰象', en: 'War Elephant', st: KN.concat(K8, D2, O2) },
  monk:      { cls: 'B', tier: 'b', v: 3, zh: '侍僧', en: 'Acolyte', sl: DIAG, next: 'priest' },
  priest:    { cls: 'B', tier: 'p', v: 5, zh: '祭司', en: 'Priest', sl: DIAG, st: ORTH, next: 'archbishop' },
  archbishop:{ cls: 'B', tier: 'o', v: 8, zh: '大主教', en: 'Archbishop', sl: DIAG, st: ORTH.concat(KN) },
  tower:     { cls: 'R', tier: 'b', v: 5, zh: '塔', en: 'Tower', sl: ORTH, next: 'siege' },
  siege:     { cls: 'R', tier: 'p', v: 7, zh: '攻城塔', en: 'Siege Tower', sl: ORTH, st: DIAG, next: 'chariot' },
  chariot:   { cls: 'R', tier: 'o', v: 10, zh: '戰車', en: 'Chariot', sl: ORTH, st: DIAG.concat(KN) },
  queen:     { cls: 'Q', tier: 'p', v: 9, zh: '后', en: 'Queen', sl: K8, next: 'warqueen' },
  warqueen:  { cls: 'Q', tier: 'o', v: 12, zh: '戰后', en: 'Warrior Queen', sl: K8, st: KN }
};
const F = ['mo', 'ca', 'st', 'm2', 'c2', 'sl', 'cn'];
try { const m = require('./measured.json'); for (const k of Object.keys(m)) if (U[k]) U[k].v = m[k]; } catch (e) { }
module.exports = { U, ORTH, DIAG, K8, KN, D2, O2, F };
};
D["engine.js"]=(module,require)=>{
const { U, K8 } = require('./units.js');
const NAMES = Object.keys(U), IDX = {}; NAMES.forEach((n, i) => IDX[n] = i);
const CO = 6, RO = 8, N = 48;
const colOf = new Int8Array(N), rowOf = new Int8Array(N);
for (let s = 0; s < N; s++) { colOf[s] = s % CO; rowOf[s] = (s / CO) | 0; }
const VAL = new Float64Array(NAMES.length), ISP = new Uint8Array(NAMES.length), ISK = new Uint8Array(NAMES.length);
NAMES.forEach((n, i) => { VAL[i] = U[n].v; ISP[i] = U[n].cls === 'P' ? 1 : 0; ISK[i] = U[n].cls === 'K' ? 1 : 0; });
const DIST = new Int8Array(N * N);
for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) DIST[a * N + b] = Math.max(Math.abs(colOf[a] - colOf[b]), Math.abs(rowOf[a] - rowOf[b]));
const T = { mo: [], ca: [], st: [], m2: [], c2: [], sl: [], cn: [] };
function off(s, dc, dr, side) { const c = colOf[s] + dc, r = rowOf[s] + (side ? -dr : dr); return c < 0 || r < 0 || c >= CO || r >= RO ? -1 : r * CO + c; }
for (const f of Object.keys(T)) for (let u = 0; u < NAMES.length; u++) {
  const d = U[NAMES[u]][f] || []; T[f].push([[], []]);
  for (let side = 0; side < 2; side++) for (let s = 0; s < N; s++) {
    if (f === 'mo' || f === 'ca' || f === 'st') T[f][u][side].push([...new Set(d.map(x => off(s, x[0], x[1], side)).filter(x => x >= 0))]);
    else if (f === 'm2' || f === 'c2') T[f][u][side].push(d.map(x => [off(s, x[0], x[1], side), off(s, 2 * x[0], 2 * x[1], side)]).filter(x => x[0] >= 0 && x[1] >= 0));
    else T[f][u][side].push(d.map(x => { const ray = []; let q = s; while ((q = off(q, x[0], x[1], side)) >= 0) ray.push(q); return ray; }).filter(x => x.length));
  }
}
function rngFrom(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const WAY = {};
function wayOf(wall) {
  const k = wall.join(''); if (WAY[k]) return WAY[k]; const w = new Int8Array(N * N).fill(12);
  for (let a = 0; a < N; a++) { if (wall[a]) continue; w[a * N + a] = 0; const q = [a]; for (let i = 0; i < q.length; i++) for (const [dc, dr] of K8) { const t = off(q[i], dc, dr, 0); if (t >= 0 && !wall[t] && w[a * N + t] === 12) { w[a * N + t] = w[a * N + q[i]] + 1; q.push(t); } } }
  return WAY[k] = w;
}
class Pos {
  constructor(wall, top) { this.wall = wall; this.top = top || 0; this.way = wayOf(wall); this.bd = new Int8Array(N).fill(-1); this.pt = []; this.ps = []; this.pq = []; this.over = 0; this.wk = -1; this.hold = true; }
  add(name, side, s) { const i = this.pt.length; this.pt.push(IDX[name]); this.ps.push(side); this.pq.push(s); this.bd[s] = i; if (side === 1 && name === 'king') this.wk = i; if (side === 0 && name === 'king') this.pk = i; return i; }
  gen(side, out, capsOnly) {
    const { wall, bd, pt, ps, pq } = this;
    for (let i = 0; i < pt.length; i++) {
      if (ps[i] !== side || pq[i] < 0) continue;
      const s = pq[i], u = pt[i], held = i === this.wk && this.hold;
      const quiet = !capsOnly && !held;
      if (quiet) { const a = T.mo[u][side][s]; for (let k = 0; k < a.length; k++) { const t = a[k]; if (!wall[t] && bd[t] < 0) out.push(i, t, -1); } }
      { const a = T.ca[u][side][s]; for (let k = 0; k < a.length; k++) { const t = a[k], q = bd[t]; if (q >= 0 && ps[q] !== side) out.push(i, t, q); } }
      { const a = T.st[u][side][s]; for (let k = 0; k < a.length; k++) { const t = a[k]; if (wall[t]) continue; const q = bd[t]; if (q < 0) { if (quiet) out.push(i, t, -1); } else if (ps[q] !== side) out.push(i, t, q); } }
      if (quiet) { const a = T.m2[u][side][s]; for (let k = 0; k < a.length; k++) { const x = a[k]; if (!wall[x[0]] && bd[x[0]] < 0 && !wall[x[1]] && bd[x[1]] < 0) out.push(i, x[1], -1); } }
      { const a = T.c2[u][side][s]; for (let k = 0; k < a.length; k++) { const x = a[k]; if (!wall[x[0]] && bd[x[0]] < 0) { const q = bd[x[1]]; if (q >= 0 && ps[q] !== side) out.push(i, x[1], q); } } }
      { const a = T.sl[u][side][s]; for (let k = 0; k < a.length; k++) { const ray = a[k]; for (let z = 0; z < ray.length; z++) { const t = ray[z]; if (wall[t]) break; const q = bd[t]; if (q >= 0) { if (ps[q] !== side) out.push(i, t, q); break; } if (quiet) out.push(i, t, -1); } } }
      { const a = T.cn[u][side][s]; for (let k = 0; k < a.length; k++) { const ray = a[k]; let scr = 0; for (let z = 0; z < ray.length; z++) { const t = ray[z], q = bd[t]; if (!scr) { if (wall[t] || q >= 0) { scr = 1; continue; } if (quiet) out.push(i, t, -1); } else { if (wall[t]) break; if (q >= 0) { if (ps[q] !== side) out.push(i, t, q); break; } } } } }
    }
    return out;
  }
  make(i, t, q) {
    const from = this.pq[i], ot = this.pt[i], oo = this.over;
    this.bd[from] = -1;
    if (q >= 0) { this.pq[q] = -1; if (ISK[this.pt[q]]) this.over = this.ps[q] === 1 ? 1 : -1; else if (this.ps[q] === 1 && this.alone()) this.over = 1; }
    this.bd[t] = i; this.pq[i] = t;
    if (ISP[ot] && rowOf[t] === (this.ps[i] === 0 ? this.top : RO - 1)) this.pt[i] = IDX.queen;
    return [i, from, t, q, ot, oo];
  }
  alone() { if (!this.hold) return false; for (let k = 0; k < this.pt.length; k++) if (this.ps[k] === 1 && k !== this.wk && this.pq[k] >= 0) return false; return true; }
  undo(m) { const [i, from, t, q, ot, oo] = m; this.bd[t] = -1; this.pt[i] = ot; this.pq[i] = from; this.bd[from] = i; if (q >= 0) { this.pq[q] = t; this.bd[t] = q; } this.over = oo; }
}
const capBuf = [];
const W_ADV = 0.06, W_PRESS = [0, 0.18];
function evalFor(p, side) {
  if (p.over) return (p.over === 1) === (side === 0) ? 10000 : -10000;
  const { pt, ps, pq } = p; let v = 0;
  const ws = p.pq[p.wk]; let best = 99, sum = 0, n = 0;
  for (let i = 0; i < pt.length; i++) {
    const s = pq[i]; if (s < 0) continue;
    const u = pt[i], sg = ps[i] === side ? 1 : -1;
    v += sg * VAL[u];
    if (ISP[u]) v += sg * (ps[i] === 0 ? RO - 1 - rowOf[s] : rowOf[s]) * W_ADV;
    if (ps[i] === 0 && !ISK[u]) { const d = DIST[s * N + ws]; if (d < best) best = d; if (!ISP[u]) { sum += d; n++; } }
  }
  v += (side === 0 ? -1 : 1) * (best + (n ? sum / n : 0) * 0.5) * W_PRESS[side];
  capBuf.length = 0; p.gen(side, capBuf, true); let bc = 0;
  for (let k = 0; k < capBuf.length; k += 3) { const u = pt[capBuf[k + 2]]; const x = ISK[u] ? 500 : VAL[u]; if (x > bc) bc = x; }
  return v + bc * 0.6;
}
function plan(p) {
  let b = 0, d0 = 99, d1 = 99; const ws = p.pq[p.wk];
  for (let i = 0; i < p.pt.length; i++) { if (p.ps[i] !== 0 || p.pq[i] < 0 || ISK[p.pt[i]]) continue; const d = DIST[p.pq[i] * N + ws] * (ISP[p.pt[i]] ? 1.6 : 1); if (d < d0) { d1 = d0; d0 = d; } else if (d < d1) d1 = d; }
  b -= (d0 === 99 ? 8 : d0) * 0.55 + (d1 === 99 ? 8 : d1) * 0.25;
  const k = p.pq[p.pk]; if (k >= 0 && rowOf[k] < 5) b -= (5 - rowOf[k]) * 0.4;
  return b;
}
function simEval(p, side) { const v = evalFor(p, side); return p.over ? v : v + (side === 0 ? 1 : -1) * plan(p); }
function ordered(p, side) {
  const b = p.gen(side, [], false), caps = [], rest = [];
  for (let k = 0; k < b.length; k += 3) (b[k + 2] >= 0 ? caps : rest).push([b[k], b[k + 1], b[k + 2]]);
  if (caps.length > 1) caps.sort((x, y) => VAL[p.pt[y[2]]] - VAL[p.pt[x[2]]]);
  return caps.concat(rest);
}
function search(p, side, d, a, b) {
  if (p.over) { const v = simEval(p, side); return v > 0 ? v + 100 * d : v - 100 * d; }
  if (d === 0) return simEval(p, side);
  const ms = ordered(p, side); if (!ms.length) return simEval(p, side);
  let best = -Infinity;
  for (const m of ms) { const un = p.make(m[0], m[1], m[2]); const v = -search(p, 1 - side, d - 1, -b, -a); p.undo(un); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
  return best;
}
function playerMove(p, depth, noise, rng) {
  const ms = ordered(p, 0); let best = null, bv = -Infinity;
  for (const m of ms) { const un = p.make(m[0], m[1], m[2]);
    const v = -search(p, 1, depth - 1, -Infinity, -(bv - 2 * noise) ) + (rng() - 0.5) * 2 * noise; p.undo(un); if (v > bv) { bv = v; best = m; } }
  return best;
}
function enemyMove(p, noise, rng, depth) {
  const ms = ordered(p, 1); let best = null, bs = -Infinity;
  if (depth && depth > 2) { for (const m of ms) { const un = p.make(m[0], m[1], m[2]); const v = -search(p, 0, depth - 1, -Infinity, -(bs - 2 * noise)) + (rng() - 0.5) * 2 * noise; p.undo(un); if (v > bs) { bs = v; best = m; } } return best; }
  for (const m of ms) {
    const un = p.make(m[0], m[1], m[2]); let sc;
    if (p.over) sc = evalFor(p, 1);
    else { let worst = Infinity; const rs = ordered(p, 0); if (!rs.length) worst = evalFor(p, 1);
      for (const r of rs) { const u2 = p.make(r[0], r[1], r[2]); const x = p.over ? evalFor(p, 1) : -evalFor(p, 0); p.undo(u2); if (x < worst) { worst = x; if (worst < bs - 2 * noise) break; } } sc = worst; }
    p.undo(un); sc += (rng() - 0.5) * 2 * noise; if (sc > bs) { bs = sc; best = m; }
  }
  return best;
}
const OPEN = '.=';
const MAPS = {
  m1: { map: ['      ', '      ', '      ', ' .... ', ' .... ', ' ...T ', ' .... ', ' .... '], ek: [2, 3], at: { P: [[3, 4]] } },
  m2: { map: ['      ', '      ', '      ', '..... ', '..... ', 'T...T ', '..... ', '..... '], ek: [2, 3] },
  m3: { map: ['      ', '      ', '..... ', 'M.... ', 'MM..M ', '..... ', '..... ', '..... '], ek: [3, 2] },
  m4: { map: ['      ', '..... ', '..... ', '..... ', 'WW..W ', '..... ', '..... ', '..... '], ek: [2, 1] },
  m5: { map: ['      ', '      ', '......', '......', '..~~~.', 'T..~~T', '......', '......'], ek: [3, 2] },
  m6: { map: ['      ', '......', '......', 'M.....', '~==~=~', 'T.....', '......', '......'], ek: [3, 1] },
  m7: { map: ['      ', '......', '......', 'TT..MM', '......', 'T...TT', '......', '......'], ek: [3, 1] },
  m8: { map: ['......', '......', '~=~..T', '..~...', 'T.~~=~', '......', '......', '......'], ek: [3, 0] },
  m9: { map: ['......', '...~..', 'MM.=.M', '...~..', '...~..', 'M..~=~', '......', '......'], ek: [2, 0] },
  m10: { map: ['......', '......', 'WW..W.', '~~==~=', '......', '.M..T.', '......', '......'], ek: [3, 0] },
};
for (const k of Object.keys(MAPS)) { const m = MAPS[k]; MAPS[k + 'r'] = Object.assign({ map: m.map.map(r => [...r].reverse().join('')), ek: [5 - m.ek[0], m.ek[1]] }, m.at ? { at: Object.fromEntries(Object.entries(m.at).map(([c, a]) => [c, a.map(([x, y]) => [5 - x, y])])) } : {}); }
for (const k in MAPS) MAPS[k].pk = [2, 7];
const WIN = {};
function win(m) { if (WIN[m]) return WIN[m]; const g = MAPS[m].map, r0 = g.findIndex(r => r.trim()), c0 = g[7].search(/\S/); return WIN[m] = { c0, W: g[7].trim().length, r0, H: RO - r0 }; }
function wallOf(m) { const w = new Uint8Array(N), g = MAPS[m].map; for (let i = 0; i < N; i++) w[i] = OPEN.includes(g[(i / CO) | 0][i % CO]) ? 0 : 1; return w; }
const clsRank = { Q: 0, R: 1, B: 2, N: 3, P: 9 };
function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function setup(mapName, pArmy, eArmy, rng) {
  const M = MAPS[mapName], wall = wallOf(mapName), p = new Pos(wall, win(mapName).r0);
  p.add('king', 0, M.pk[1] * CO + M.pk[0]); p.add('king', 1, M.ek[1] * CO + M.ek[0]);
  const put = (army, side) => {
    const t = win(mapName).r0, rows = side === 0 ? [7, 6, 5] : [t, t + 1, t + 2];
    const free = r => { const o = []; for (let c = 0; c < CO; c++) { const s = r * CO + c; if (!wall[s] && p.bd[s] < 0) o.push(s); } return o; };
    const back = shuffle(free(rows[0]), rng), front = shuffle(free(rows[1]), rng), extra = shuffle(free(rows[2]), rng);
    const big = army.filter(u => U[u].cls !== 'P').sort((a, b) => U[b].v - U[a].v), small = army.filter(u => U[u].cls === 'P');
    for (const u of big) { const s = back.length ? back.pop() : front.length ? front.pop() : extra.pop(); if (s != null) p.add(u, side, s); }
    for (const u of small) { const s = front.length ? front.pop() : back.length ? back.pop() : extra.pop(); if (s != null) p.add(u, side, s); }
  };
  put(pArmy, 0); put(eArmy, 1);
  return p;
}
const HOME = { K0: [2, 7], Q0: [3, 7], B0: [1, 7], B1: [4, 7], R0: [0, 7], R1: [5, 7], N0: [0, 6], N1: [5, 6], P0: [1, 6], P1: [2, 6], P2: [3, 6], P3: [4, 6] };
function foeCells(mapName, foe) {
  const M = MAPS[mapName], { c0, W, r0 } = win(mapName), z = c0 + W - 1, used = new Set([M.ek.join()]), out = [], k = M.ek[0], k2 = k + (k - c0 >= W / 2 ? -1 : 1);
  const S = Object.assign({ Q: [[k2, r0]], B: [[c0 + 1, r0], [z - 1, r0]], R: [[c0, r0], [z, r0]], N: [[c0, r0 + 1], [z, r0 + 1]], P: [[k, r0 + 1], [k2, r0 + 1], [c0 + 1, r0 + 1], [z - 1, r0 + 1]] }, M.at);
  const free = (c, r) => c >= c0 && c <= z && r >= r0 && r < r0 + 3 && OPEN.includes(M.map[r][c]) && !used.has(c + ',' + r), cnt = {};
  for (const u of foe.slice().sort((a, b) => 'QBRNP'.indexOf(U[a].cls) - 'QBRNP'.indexOf(U[b].cls))) {
    const c = U[u].cls, w = S[c][(cnt[c] = (cnt[c] || 0) + 1) - 1] || [k, r0 + 1]; let s = free(...w) ? w : null, d = 99;
    if (!s) for (let r = r0; r < r0 + 3; r++) for (let x = c0; x <= z; x++) if (free(x, r)) { const e = Math.abs(x - w[0]) + Math.abs(r - w[1]) * 1.4 + (r === r0 && c === 'P' ? 2 : 0); if (e < d) { d = e; s = [x, r]; } }
    used.add(s.join()); out.push([u, ...s]);
  }
  return out;
}
function seatIn(mapName, cls, taken) { const { c0, W } = win(mapName), ok = k => HOME[k][0] >= c0 && HOME[k][0] < c0 + W && !taken(...HOME[k]), ks = Object.keys(HOME); return ks.find(k => k[0] === cls && ok(k)) || ks.find(k => k[0] === 'P' && ok(k)) || ks.find(ok); }
function setupFix(mapName, mine, foe) {
  const M = MAPS[mapName], p = new Pos(wallOf(mapName), win(mapName).r0); p.add('king', 0, HOME.K0[1] * CO + HOME.K0[0]); p.add('king', 1, M.ek[1] * CO + M.ek[0]);
  for (const u of mine) { const h = HOME[seatIn(mapName, U[u].cls, (c, r) => p.bd[r * CO + c] >= 0)]; p.add(u, 0, h[1] * CO + h[0]); }
  for (const [u, c, r] of foeCells(mapName, foe)) p.add(u, 1, r * CO + c);
  return p;
}
const SKILL = { newbie: { depth: 2, noise: 2.5 }, normal: { depth: 3, noise: 1.0 }, good: { depth: 3, noise: 0.3 } };
function play(mapName, pArmy, eArmy, seed, o) {
  o = o || {}; const rng = rngFrom(seed * 7919 + 13), rE = rngFrom(seed * 31 + 7); const p = setup(mapName, pArmy, eArmy, rng);
  if (o.hold === false) p.hold = false;
  const sk = SKILL[o.skill || 'normal'], limit = o.limit || 20, en = o.enoise == null ? 1.3 : o.enoise; let t = 1, why = '';
  const mine = pArmy.length, startIdx = []; for (let i = 0; i < p.pt.length; i++) if (p.ps[i] === 0 && i !== p.pk) startIdx.push(i);
  for (; ;) {
    const m = playerMove(p, sk.depth, sk.noise, rng); if (m) p.make(m[0], m[1], m[2]); if (p.over) break;
    const e = enemyMove(p, en, rE, o.edepth); if (e) p.make(e[0], e[1], e[2]); if (p.over) break;
    if (++t > limit) { why = 'turns'; break; }
  }
  let hurt = 0, hurtV = 0; for (const i of startIdx) if (p.pq[i] < 0) { hurt++; hurtV += VAL[IDX[pArmy[startIdx.indexOf(i)]]] || 0; }
  return { win: p.over === 1, why: p.over === -1 ? 'king' : why, turn: Math.min(t, limit), hurt, n: mine };
}
function rate(mapNames, pArmy, eArmy, n, o) {
  let w = 0, tw = 0, hw = 0, hl = 0, turns = 0, king = 0, ta = 0; const hist = {};
  for (let s = 1; s <= n; s++) { const r = play(mapNames[s % mapNames.length], pArmy, eArmy, (o && o.seed0 || 0) + s * 977, o); ta += r.turn; if (r.win) { w++; tw += r.turn; hw += r.hurt; hist[r.hurt] = (hist[r.hurt] || 0) + 1; } else { hl += r.hurt; if (r.why === 'turns') turns++; else king++; } }
  return { n, win: w / n, turnW: w ? tw / w : null, turnA: ta / n, hurtW: w ? hw / w : null, hurtL: n - w ? hl / (n - w) : null, turns, king, hist };
}
const pts = a => a.reduce((s, u) => s + U[u].v, 0);
module.exports = { HOME, foeCells, seatIn, setupFix, win, wallOf, OPEN, U, NAMES, IDX, VAL, Pos, play, rate, setup, pts, MAPS, SKILL, rngFrom, N, CO, RO, evalFor, plan, simEval, search, playerMove, enemyMove };
};
D["chess.js"]=(module,require)=>{
const E = require('./engine.js'); const { U, VAL, NAMES, IDX, N, CO, RO } = E;
const ISP = NAMES.map(n => U[n].cls === 'P'), ISK = NAMES.map(n => U[n].cls === 'K');
const col = s => s % CO, row = s => (s / CO) | 0;
const DIST = new Int8Array(N * N); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) DIST[a * N + b] = Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b)));
const MATE = 1000; const b0 = [], b1 = [];
function evalAll(p) {
  let v = 0; const k0 = p.pq[p.pk], k1 = p.pq[p.wk], way = p.way; let m0 = 0, m1 = 0;
  for (let i = 0; i < p.pt.length; i++) if (p.pq[i] >= 0 && !ISK[p.pt[i]]) { if (p.ps[i] === 0) m0 += VAL[p.pt[i]]; else m1 += VAL[p.pt[i]]; }
  const w0 = 0.07 + 0.3 * Math.max(0, m0 - m1) / (m0 + m1 + 4), w1 = 0.07 + 0.3 * Math.max(0, m1 - m0) / (m0 + m1 + 4);
  for (let i = 0; i < p.pt.length; i++) {
    const s = p.pq[i]; if (s < 0) continue; const u = p.pt[i], sg = p.ps[i] === 0 ? 1 : -1; if (ISK[u]) continue;
    v += sg * VAL[u];
    v += sg * (7 - way[s * N + (p.ps[i] === 0 ? k1 : k0)]) * (p.ps[i] === 0 ? w0 : w1);
    if (ISP[u]) { const adv = p.ps[i] === 0 ? RO - 1 - row(s) + p.top : row(s); v += sg * adv * adv * 0.02; }
  }
  b0.length = 0; b1.length = 0; p.gen(0, b0, false); p.gen(1, b1, false);
  v += (b0.length - b1.length) / 3 * 0.03;
  let r0 = 0, r1 = 0; for (let k = 1; k < b0.length; k += 3) if (DIST[b0[k] * N + k1] <= 1) r0++; for (let k = 1; k < b1.length; k += 3) if (DIST[b1[k] * N + k0] <= 1) r1++;
  return v + (r0 - r1) * 0.12;
}
const sideEval = (p, side) => p.over ? ((p.over === 1) === (side === 0) ? MATE : -MATE) : (side === 0 ? 1 : -1) * evalAll(p);
function caps(p, side) { const b = p.gen(side, [], true), o = []; for (let k = 0; k < b.length; k += 3) o.push([b[k], b[k + 1], b[k + 2], (ISK[p.pt[b[k + 2]]] ? 500 : VAL[p.pt[b[k + 2]]] * 10) - VAL[p.pt[b[k]]]]); return o.length > 1 ? o.sort((x, y) => y[3] - x[3]) : o; }
function quiesce(p, side, d, a, b) {
  if (p.over) return sideEval(p, side) * (1 + d * 0.01);
  const cs = caps(p, side); if (cs.length && cs[0][3] > 300) return MATE * (1 + d * 0.01);
  let best = sideEval(p, side); if (best >= b || d <= 0) return best; if (best > a) a = best;
  for (const m of cs) { const un = p.make(m[0], m[1], m[2]); const v = -quiesce(p, 1 - side, d - 1, -b, -a); p.undo(un); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
  return best;
}
function ordered(p, side) { const b = p.gen(side, [], false), c = [], r = []; for (let k = 0; k < b.length; k += 3) (b[k + 2] >= 0 ? c : r).push([b[k], b[k + 1], b[k + 2]]); if (c.length > 1) c.sort((x, y) => VAL[p.pt[y[2]]] * 10 - VAL[p.pt[y[0]]] - VAL[p.pt[x[2]]] * 10 + VAL[p.pt[x[0]]]); return c.concat(r); }
function search(p, side, d, q, a, b) {
  if (p.over) return sideEval(p, side) * (1 + d * 0.01 + 0.05);
  if (d <= 0) return quiesce(p, side, q, a, b);
  const ms = ordered(p, side); if (!ms.length) return sideEval(p, side); let best = -Infinity;
  for (const m of ms) { const un = p.make(m[0], m[1], m[2]); const v = -search(p, 1 - side, d - 1, q, -b, -a); p.undo(un); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
  return best;
}
const kingHit = (p, side) => { const k = side === 0 ? p.pk : p.wk, b = p.gen(1 - side, [], true); for (let i = 0; i < b.length; i += 3) if (b[i + 2] === k) return true; return false; };
function choose(p, side, br, rng, seen) {
  let ms = ordered(p, side); if (!ms.length) return null;
  const win = ms.find(m => m[2] >= 0 && ISK[p.pt[m[2]]]); if (win) return win;
  const ok = ms.filter(m => { const un = p.make(m[0], m[1], m[2]); const h = !p.over && kingHit(p, side); p.undo(un); return !h; }); if (ok.length) ms = ok; if (br.nk && !kingHit(p, side)) { const z = ms.filter(m => m[0] !== p.pk || m[2] >= 0); if (z.length) ms = z; }
  const lazy = br.miss && rng() < br.miss; let live = 0; for (let i = 0; i < p.pq.length; i++) if (p.pq[i] >= 0) live++;
  const d = lazy ? 0 : br.d - 1 + (live <= 7 && br.d > 1 ? 1 : 0), q = lazy ? 0 : br.q; let best = null, bv = -Infinity;
  for (const m of ms) {
    const un = p.make(m[0], m[1], m[2]); let v = lazy ? sideEval(p, side) : -search(p, 1 - side, d, q, -Infinity, -(bv - 2 * br.n - 1));
    if (seen) { const k = p.bd.join(','); if (seen[k]) v -= 1.2 * seen[k]; }
    p.undo(un); v += (rng() - 0.5) * 2 * br.n; if (v > bv) { bv = v; best = m; }
  }
  return best;
}
const BRAIN = { newbie: { d: 1, q: 1, n: 1.6, miss: 0.3 }, normal: { d: 2, q: 2, n: 0.9, miss: 0.12 }, good: { d: 3, q: 3, n: 0.3, miss: 0 }, foe: { d: 2, q: 2, n: 0.9, miss: 0.12 }, easy: { d: 1, q: 1, n: 1.4, miss: 0.25 }, hard: { d: 2, q: 3, n: 0.3, miss: 0 } };
function play(map, mine, foe, seed, o) {
  o = o || {}; const rng = E.rngFrom(seed * 7919 + 13), rE = E.rngFrom(seed * 104729 + 7), p = o.shuffle ? E.setup(map, mine, foe, rng) : E.setupFix(map, mine, foe); p.hold = !!o.hold;
  const a = typeof o.me === 'object' ? o.me : BRAIN[o.me || 'normal'], b = typeof o.foe === 'object' ? o.foe : BRAIN[o.foe || 'foe'], cap = o.cap || 60, s0 = {}, s1 = {}; let t = 1, first = o.foeFirst ? 1 : 0;
  const ids = []; for (let i = 0; i < p.pt.length; i++) if (p.ps[i] === 0 && i !== p.pk) ids.push(i); const fid = []; for (let i = 0; i < p.pt.length; i++) if (p.ps[i] === 1 && i !== p.wk) fid.push(i);
  const mvs = (sd, br, r, sn) => { const m = choose(p, sd, br, r, sn); if (m) p.make(m[0], m[1], m[2]); const k = p.bd.join(','); sn[k] = (sn[k] || 0) + 1; };
  for (; ;) { mvs(first, first ? b : a, first ? rE : rng, first ? s1 : s0); if (p.over) break; mvs(1 - first, first ? a : b, first ? rng : rE, first ? s0 : s1); if (p.over) break; if (t >= cap) break; t++; }
  let mm = 0, em = 0; for (let i = 0; i < p.pq.length; i++) if (p.pq[i] >= 0 && !ISK[p.pt[i]]) { if (p.ps[i] === 0) mm += VAL[p.pt[i]]; else em += VAL[p.pt[i]]; }
  return { r: p.over, mm, em, t, hurt: ids.filter(i => p.pq[i] < 0).length, n: ids.length, ehurt: fid.filter(i => p.pq[i] < 0).length };
}
function rate(maps, mine, foe, n, o) {
  const z = { n, w: 0, l: 0, d: 0, tw: 0, ta: 0, hw: 0, hl: 0, ts: [] };
  for (let s = 1; s <= n; s++) { const r = play(maps[s % maps.length], mine, foe, (o && o.seed0 || 0) + s, o); z.ts.push(r.t); if (r.r === 1) { z.w++; z.hw += r.hurt; z.tw += r.t; } else { if (r.r === -1) z.l++; else z.d++; z.hl += r.hurt; } }
  z.ts.sort((x, y) => x - y); return { win: z.w / n, lose: z.l / n, draw: z.d / n, med: z.ts[n >> 1], p90: z.ts[Math.floor(n * 0.9)], hw: z.w ? z.hw / z.w : 0, hl: n - z.w ? z.hl / (n - z.w) : 0 };
}
const fmt = r => r;
module.exports = Object.assign({}, E, { BRAIN, play, rate, fmt, choose, evalAll });
};
D["levels.js"]=(module,require)=>{
const T = (u, n) => Array(n).fill(u), P = 'footman', K = 'pikeman', G = 'guard', N = 'lighthorse', H = 'heavyhorse', E = 'elephant', B = 'monk', S = 'priest', A = 'archbishop', R = 'tower', I = 'siege', X = 'chariot', Q = 'queen', Y = 'warqueen';
const L = [
  { m: 'm1', f: [P], b: 'sleepy', nu: N },
  { m: 'm2', f: T(P, 2), b: 'tut', nu: R },
  { m: 'm3', f: [...T(P, 2), N], b: 'tut' },
  { m: 'm4', f: [...T(P, 3), R], b: 'tut' },
  { m: 'm5', f: [...T(P, 3), N, B], b: 'tut', nu: B },
  { m: 'm6', f: [...T(P, 2), N, R], b: 'mid' },
  { m: 'm7', f: [...T(P, 3), N, R, B], b: 'mid' },
  { m: 'm8', f: [...T(P, 4), H, R], b: 'mid', nu: H },
  { m: 'm9', f: [...T(P, 4), H, R, B], b: 'mid' },
  { m: 'm10', f: [...T(P, 4), E, N, R], b: 'boss', nu: E, boss: 1 },
];
const SHOP = [[3, 300], [4, 1000], [6, 1500], [8, 2000], [11, 3000], [14, 4000], [17, 5000], [21, 6000]];
const MAX = { P: 4, N: 2, R: 2, B: 2, Q: 1 }, BASE = { N, R, B }, LINE = { P: [K, G], N: [N, H, E], R: [R, I, X], B: [B, S, A], Q: [Q, Y] };
const NEXT = { footman: [N, R, B, Q, K], pikeman: [G], lighthorse: [H], heavyhorse: [E], tower: [I], siege: [X], monk: [S], priest: [A], queen: [Y] };
const each = (k, a) => a.map(n => Array.isArray(n) ? { [k]: n[0], g: n[1] } : { [k]: n });
const COST = {
  lighthorse: each('N', [1, 3]), tower: each('R', [1, 3]), monk: each('B', [1, 3]),
  heavyhorse: each('N', [4, [10, 2000]]), elephant: each('N', [5, [25, 8000]]),
  siege: each('R', [6, [15, 5000]]), chariot: each('R', [20, [40, 20000]]),
  priest: each('B', [10, [20, 8000]]), archbishop: each('B', [30, [50, 25000]]),
  queen: [{ R: 15, B: 15 }], warqueen: [{ R: 50, B: 50, g: 40000 }],
  pikeman: each('g', [2000, 3000, 4000, 5000]), guard: each('g', [12000, 16000, 20000, 25000])
};
const GIVE = { 1: { N: 1 }, 2: { R: 1 }, 4: { N: 1 }, 5: { B: 1 }, 7: { R: 1 }, 8: { N: 2 }, 9: { N: 2 }, 10: { N: 5 } }, FIRST = ['N', 'R', 'B', 'R', 'N'];
const PULL = { n: 5, one: 50, many: 225 }, gems = n => n < 6 ? 0 : n === 6 ? 60 : n % 10 ? 10 : 210;
const winGold = n => 100 * n + 150, loseGold = n => 30 * n;
const BRAINS = { sleepy: { d: 1, q: 0, n: 5, miss: 0.85 }, tut: { d: 1, q: 0, n: 3, miss: 0.7 }, easy: { d: 1, q: 1, n: 1.8, miss: 0.4 }, mid: { d: 1, q: 2, n: 1.2, miss: 0.25 }, boss: { d: 1, q: 2, n: 0.9, miss: 0.15 }, night: { d: 2, q: 2, n: 0.6, miss: 0.05 } };
const CLS = { footman: 'P', pikeman: 'P', guard: 'P', lighthorse: 'N', heavyhorse: 'N', elephant: 'N', tower: 'R', siege: 'R', chariot: 'R', monk: 'B', priest: 'B', archbishop: 'B', queen: 'Q', warqueen: 'Q' }, RANK = { pikeman: 1, guard: 2, lighthorse: 1, heavyhorse: 2, elephant: 3, tower: 1, siege: 2, chariot: 3, monk: 1, priest: 2, archbishop: 3, queen: 1, warqueen: 2, footman: 0 };
const OPEN = {}; L.forEach((l, i) => { if (l.nu) OPEN[l.nu] = i + 1; });
const made = (men, v) => men.filter(u => CLS[u] === CLS[v] && RANK[u] >= RANK[v]).length;
const full = (men, v) => made(men, v) >= MAX[CLS[v]];
const price = (men, v) => COST[v][made(men, v)] || null;
const TYP = {"1":[["footman","footman","footman"],[0,0,0],0,0],"2":[["lighthorse","footman","footman"],[0,0,0],250,0],"3":[["tower","lighthorse","footman"],[0,0,0],600,0],"4":[["tower","lighthorse","footman","footman"],[0,0,0],750,0],"5":[["tower","lighthorse","footman","footman","footman"],[1,0,0],300,0],"6":[["tower","lighthorse","monk","footman","footman"],[1,0,0],950,0],"7":[["tower","lighthorse","lighthorse","monk","footman","footman"],[0,2,1],200,60],"8":[["tower","tower","lighthorse","lighthorse","monk","footman"],[0,0,1],1050,70],"9":[["tower","tower","lighthorse","lighthorse","monk","footman","footman"],[2,0,1],0,80],"10":[["heavyhorse","tower","tower","lighthorse","monk","footman","footman"],[0,0,1],1850,190],"11":[["elephant","tower","tower","lighthorse","monk","monk","footman"],[1,1,0],3000,175]};
const typical = n => { const [m, t, gold, gem] = TYP[Math.min(40, n)]; return { men: [...m], tok: { N: t[0], R: t[1], B: t[2] }, gold, gem }; }, army = s => s.men;
module.exports = { typical, army, L, SHOP, MAX, BASE, LINE, NEXT, COST, GIVE, FIRST, PULL, gems, winGold, loseGold, BRAINS, CLS, RANK, OPEN, made, full, price };
};
window.LV=req("./levels.js");return req("./chess.js");})();
