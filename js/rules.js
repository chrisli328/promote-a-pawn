// Promote a Pawn — rules engine (no DOM). Board, moves, banners, rally, camps, boss, AI.
(function (PP) {
  const OPP = { p: 'e', e: 'p' };
  const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const K8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const CROSS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function rngFrom(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  PP.rngFrom = rngFrom;

  function inB(st, c, r) { return c >= 0 && r >= 0 && c < st.cols && r < st.rows; }
  function walkable(st, c, r) { return inB(st, c, r) && !st.tiles[r][c].ter; }
  function pieceAt(st, c, r) {
    for (const p of st.pieces) if (p.c === c && p.r === r) return p;
    return null;
  }
  function byId(st, id) { for (const p of st.pieces) if (p.id === id) return p; return null; }
  PP.inB = inB; PP.walkable = walkable; PP.pieceAt = pieceAt; PP.byId = byId;

  function inKeep(st, p, c, r) {
    if (!(p.warlord && p.side === 'e' && st.lv.keep)) return true;
    const k = st.lv.keep;
    return c >= k.c0 && c <= k.c1 && r >= k.r0 && r <= k.r1;
  }

  // ---------- creation ----------
  PP.createBattle = function (lv, army, placement, opts) {
    opts = opts || {};
    const st = {
      lv, cols: PP.COLS, rows: PP.ROWS,
      tiles: [], banner: [], pieces: [], reserve: [],
      turn: 1, limit: opts.limit || lv.limit, phase: 'player',
      rally: 0, rallyMax: lv.rallyMax, rallyRate: opts.rallyRate || 1,
      recruited: false, volley: [], over: null, nextId: 1,
      stats: { captured: 0, lost: 0, joined: 0, rallies: 0, campsTaken: 0 },
      rng: rngFrom(opts.seed || (Date.now() & 0xffffff)),
      aiNoise: (lv.ai.noise) * (opts.aiNoiseMul == null ? 1 : opts.aiNoiseMul)
    };
    for (let r = 0; r < st.rows; r++) {
      st.tiles.push([]); st.banner.push([]);
      for (let c = 0; c < st.cols; c++) {
        const ch = lv.map[r][c];
        st.tiles[r].push({ ter: ch === 'M' ? 'M' : ch === 'W' ? 'W' : ch === 'T' ? 'T' : null, deco: ch === 'g' ? 'g' : ch === 'r' ? 'r' : null, camp: null });
        st.banner[r].push(0);
      }
    }
    for (const cp of (lv.camps || [])) st.tiles[cp.r][cp.c].camp = { side: 'e', every: cp.every, timer: cp.every };
    for (const e of lv.enemies) {
      st.pieces.push({ id: st.nextId++, t: e.t, side: 'e', c: e.c, r: e.r, traits: [], warlord: !!e.warlord, boss: !!e.boss, hold: !!e.hold, hp: e.hp || 1, home: { c: e.c, r: e.r }, shield: false });
    }
    for (const n of lv.neutrals) st.pieces.push({ id: st.nextId++, t: n.t, side: 'n', c: n.c, r: n.r, traits: [], hp: 1 });
    // player army: placement = { unitIndex: [c,r] } ; king always at kingStart
    army.forEach((u, i) => {
      if (u.type === 'K') {
        st.pieces.push(mkPlayer(st, u, i, lv.kingStart.c, lv.kingStart.r));
      } else if (placement[i]) {
        st.pieces.push(mkPlayer(st, u, i, placement[i][0], placement[i][1]));
      } else {
        st.reserve.push({ unit: i, t: u.type, traits: (u.traits || []).slice(), off: u.officer || null });
      }
    });
    // starting banners under the player king and under enemies
    return st;
  };
  function mkPlayer(st, u, i, c, r) {
    const traits = (u.traits || []).slice();
    return { id: st.nextId++, t: u.type, side: 'p', c, r, traits, unit: i, off: u.officer || null, hp: 1, shield: traits.includes('shield') };
  }

  // ---------- moves ----------
  function movesFor(st, p) {
    const res = [];
    if (p.side === 'n') return res;
    const dir = p.side === 'p' ? -1 : 1;
    const opp = OPP[p.side];
    const tryAdd = (c, r) => {
      if (!walkable(st, c, r)) return false;
      if (!inKeep(st, p, c, r)) return false;
      const q = pieceAt(st, c, r);
      if (!q) { res.push({ c, r, cap: null }); return true; }
      if (q.side === opp) res.push({ c, r, cap: q.id });
      return false;
    };
    if (p.t === 'P') {
      // owner rule 1A (2026-11-05): steps 1 square up, down, left or right; captures 1 diagonally forward
      const r1 = p.r + dir;
      for (const [dc, dr] of ORTH) {
        const c = p.c + dc, r = p.r + dr;
        if (walkable(st, c, r) && !pieceAt(st, c, r)) res.push({ c, r, cap: null });
      }
      for (const dc of [-1, 1]) {
        const q = inB(st, p.c + dc, r1) ? pieceAt(st, p.c + dc, r1) : null;
        if (q && q.side === opp && walkable(st, p.c + dc, r1)) res.push({ c: p.c + dc, r: r1, cap: q.id });
      }
    } else if (p.t === 'N') {
      for (const [dc, dr] of KN) tryAdd(p.c + dc, p.r + dr);
    } else if (p.t === 'K') {
      for (const [dc, dr] of K8) tryAdd(p.c + dc, p.r + dr);
    } else {
      const dirs = p.t === 'R' ? ORTH : p.t === 'B' ? DIAG : ORTH.concat(DIAG);
      for (const [dc, dr] of dirs) {
        let c = p.c + dc, r = p.r + dr;
        while (inB(st, c, r)) {
          if (!walkable(st, c, r)) break;
          const q = pieceAt(st, c, r);
          if (q) { if (q.side === opp) res.push({ c, r, cap: q.id }); break; }
          res.push({ c, r, cap: null });
          c += dc; r += dr;
        }
      }
    }
    // a "holding" Warlord never leaves his square, but still strikes anything that steps next to him
    if (p.hold) return res.filter(m => m.cap);
    return res;
  }
  PP.movesFor = movesFor;

  function allMoves(st, side) {
    const out = [];
    for (const p of st.pieces) if (p.side === side) for (const m of movesFor(st, p)) out.push({ id: p.id, c: m.c, r: m.r, cap: m.cap });
    return out;
  }
  PP.allMoves = allMoves;

  // Which of `side`'s pieces can be captured by the opponent right now
  PP.threatened = function (st, side) {
    const ids = new Set();
    for (const m of allMoves(st, OPP[side])) if (m.cap) ids.add(m.cap);
    return ids;
  };
  // is square dangerous for piece p if it moved there?
  PP.moveIsDangerous = function (st, p, c, r) {
    const s2 = cloneSim(st);
    simApply(s2, p.id, c, r);
    if (s2.over) return false;
    const me = byId(s2, p.id);
    if (!me) return true;
    for (const m of allMoves(s2, OPP[p.side])) if (m.cap === p.id) return true;
    return false;
  };
  PP.attackSquares = function (st, p) {
    // squares an enemy piece could capture on (for showing its reach)
    if (p.t === 'P') {
      const dir = p.side === 'p' ? -1 : 1;
      return [[p.c - 1, p.r + dir], [p.c + 1, p.r + dir]].filter(([c, r]) => walkable(st, c, r)).map(([c, r]) => ({ c, r }));
    }
    return movesFor(st, p).map(m => ({ c: m.c, r: m.r }));
  };

  // ---------- applying a move ----------
  function removePiece(st, q) { st.pieces.splice(st.pieces.indexOf(q), 1); }

  function respawnSquare(st, p) {
    const h = p.home;
    const cands = [];
    for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
      if (walkable(st, c, r) && !pieceAt(st, c, r) && inKeep(st, p, c, r)) cands.push({ c, r, d: Math.abs(c - h.c) + Math.abs(r - h.r) });
    }
    cands.sort((a, b) => a.d - b.d);
    return cands[0] || null;
  }

  // full apply with events (for real play). returns events array.
  PP.applyMove = function (st, pid, c, r) {
    const ev = [];
    const p = byId(st, pid);
    const from = { c: p.c, r: p.r };
    const q = pieceAt(st, c, r);
    if (q && q.side === OPP[p.side]) {
      if (q.shield) {
        q.shield = false;
        ev.push({ type: 'bounce', id: p.id, target: q.id, from, to: { c, r } });
        return ev;
      }
      if (q.boss && q.hp > 1) {
        q.hp--;
        p.c = c; p.r = r; // the attacker takes the square first, so the boss can't respawn underneath it
        const spot = (function () { const old = { c: q.c, r: q.r }; q.c = -9; q.r = -9; const s = respawnSquare(st, q); q.c = old.c; q.r = old.r; return s; })();
        ev.push({ type: 'move', id: p.id, from, to: { c, r }, jump: p.t === 'N', cap: q.id });
        ev.push({ type: 'capture', id: q.id, by: p.id, at: { c, r }, boss: true });
        if (spot && !(spot.c === c && spot.r === r)) { q.c = spot.c; q.r = spot.r; }
        else { q.c = q.home.c; q.r = q.home.r; }
        ev.push({ type: 'revive', id: q.id, at: { c: q.c, r: q.r }, hp: q.hp });
        st.stats.captured += p.side === 'p' ? 1 : 0;
        afterLand(st, p, ev);
        return ev;
      }
      removePiece(st, q);
      if (p.side === 'p') st.stats.captured++; else st.stats.lost++;
      p.c = c; p.r = r;
      ev.push({ type: 'move', id: p.id, from, to: { c, r }, jump: p.t === 'N', cap: q.id });
      ev.push({ type: 'capture', id: q.id, by: p.id, at: { c, r }, piece: q });
      if (q.t === 'K' && q.side === 'p') { st.over = { win: false, reason: 'Your King has fallen' }; }
      if (q.warlord) { st.over = { win: true, reason: q.boss ? 'The Iron Warlord is defeated!' : 'The Warlord is defeated!' }; }
    } else {
      p.c = c; p.r = r;
      ev.push({ type: 'move', id: p.id, from, to: { c, r }, jump: p.t === 'N' });
    }
    afterLand(st, p, ev);
    return ev;
  };

  function afterLand(st, p, ev) {
    const tile = st.tiles[p.r][p.c];
    if (tile.camp && tile.camp.side === 'e' && p.side === 'p') { // a taken camp stays yours
      tile.camp.side = p.side; tile.camp.timer = tile.camp.every;
      if (p.side === 'p') st.stats.campsTaken++;
      ev.push({ type: 'camp', at: { c: p.c, r: p.r }, side: p.side });
    }
    if (p.t === 'P' && ((p.side === 'p' && p.r === 0) || (p.side === 'e' && p.r === st.rows - 1))) {
      p.t = 'Q'; p.temp = true;
      ev.push({ type: 'promote', id: p.id });
    }
    if (p.traits && p.traits.includes('charge')) {
      const killed = [];
      for (const [dc, dr] of ORTH) {
        const q = inB(st, p.c + dc, p.r + dr) ? pieceAt(st, p.c + dc, p.r + dr) : null;
        if (q && q.side === OPP[p.side] && q.t === 'P') {
          if (q.shield) { q.shield = false; continue; }
          removePiece(st, q); killed.push(q);
          if (p.side === 'p') st.stats.captured++; else st.stats.lost++;
        }
      }
      if (killed.length) ev.push({ type: 'charge', id: p.id, killed });
    }
    checkObjectives(st);
  }

  function checkObjectives(st) {
    if (st.over) return;
    if (st.lv.objective === 'camps') {
      let all = true, any = false;
      for (const row of st.tiles) for (const t of row) if (t.camp) { any = true; if (t.camp.side !== 'p') all = false; }
      if (any && all) st.over = { win: true, reason: 'Both camps are yours!' };
    }
  }
  PP.checkObjectives = checkObjectives;

  // ---------- recruit ----------
  PP.recruitSquares = function (st) {
    const k = st.pieces.find(p => p.side === 'p' && p.t === 'K');
    if (!k) return [];
    const out = [];
    for (const [dc, dr] of K8) {
      const c = k.c + dc, r = k.r + dr;
      if (walkable(st, c, r) && !pieceAt(st, c, r) && !st.tiles[r][c].camp) out.push({ c, r });
    }
    return out;
  };
  PP.recruit = function (st, reserveIdx, c, r) {
    const res = st.reserve.splice(reserveIdx, 1)[0];
    const p = { id: st.nextId++, t: res.t, side: 'p', c, r, traits: res.traits, unit: res.unit, off: res.off || null, hp: 1, shield: res.traits.includes('shield') };
    st.pieces.push(p);
    st.recruited = true;
    const ev = [{ type: 'recruit', id: p.id, at: { c, r } }];
    if (p.traits.includes('cry')) {
      const spots = [];
      for (const [dc, dr] of K8) {
        const cc = c + dc, rr = r + dr;
        if (walkable(st, cc, rr) && !pieceAt(st, cc, rr) && rr > 0) spots.push({ c: cc, r: rr });
      }
      if (spots.length) {
        const s = spots[Math.floor(st.rng() * spots.length)];
        const np = { id: st.nextId++, t: 'P', side: 'p', c: s.c, r: s.r, traits: [], hp: 1, shield: false };
        st.pieces.push(np);
        ev.push({ type: 'spawn', id: np.id, at: s, why: 'cry' });
      }
    }
    return ev;
  };

  // ---------- banners ----------
  PP.spreadBanner = function (st, side) {
    const sign = side === 'p' ? 1 : -1;
    const inc = [];
    for (let r = 0; r < st.rows; r++) inc.push(new Array(st.cols).fill(0));
    const srcs = [];
    for (const p of st.pieces) if (p.side === side) srcs.push({ c: p.c, r: p.r, amt: p.traits && p.traits.includes('bearer') ? 2 : 1 });
    for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
      const cp = st.tiles[r][c].camp;
      if (cp && cp.side === side) srcs.push({ c, r, amt: 1 });
    }
    for (const s of srcs) for (const [dc, dr] of CROSS) {
      const c = s.c + dc, r = s.r + dr;
      if (walkable(st, c, r)) inc[r][c] = Math.max(inc[r][c], s.amt);
    }
    const changed = [];
    for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
      if (!inc[r][c]) continue;
      const before = st.banner[r][c];
      const after = Math.max(-3, Math.min(3, before + sign * inc[r][c]));
      if (after !== before) { st.banner[r][c] = after; changed.push({ c, r, v: after, before }); }
    }
    const ev = [{ type: 'banner', side, changed }];
    // neutral pawns join whoever holds level 2+ on their square
    for (const p of st.pieces) {
      if (p.side !== 'n') continue;
      const v = st.banner[p.r][p.c];
      if (v >= 2) { p.side = 'p'; st.stats.joined++; ev.push({ type: 'join', id: p.id, side: 'p' }); }
      else if (v <= -2) { p.side = 'e'; ev.push({ type: 'join', id: p.id, side: 'e' }); }
    }
    return ev;
  };
  PP.bannerTiles = function (st) {
    let n = 0;
    for (const row of st.banner) for (const v of row) if (v >= 1) n++;
    return n;
  };
  PP.bannerScore = function (st) {
    let n = 0;
    for (const row of st.banner) for (const v of row) if (v > 0) n += v;
    return n;
  };

  // ---------- rally ----------
  PP.rallyStep = function (st) {
    const gain = Math.round(PP.bannerTiles(st) * st.rallyRate);
    const before = st.rally;
    st.rally += gain;
    const ev = [{ type: 'rallyGain', before, after: Math.min(st.rally, st.rallyMax), gain }];
    if (st.rally >= st.rallyMax) {
      st.rally -= st.rallyMax;
      st.stats.rallies++;
      let cands = [];
      for (let lvl = 2; lvl >= 1 && cands.length < 2; lvl--) {
        cands = [];
        for (let r = 1; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
          if (st.banner[r][c] >= lvl && walkable(st, c, r) && !pieceAt(st, c, r) && !st.tiles[r][c].camp) cands.push({ c, r });
        }
      }
      // luck: shuffle, but lean towards the front line
      cands.forEach(x => { x.k = st.rng() + (st.rows - x.r) * 0.08; });
      cands.sort((a, b) => b.k - a.k);
      const spawned = [];
      for (const s of cands.slice(0, 2)) {
        const np = { id: st.nextId++, t: 'P', side: 'p', c: s.c, r: s.r, traits: [], hp: 1, shield: false };
        st.pieces.push(np); spawned.push(np.id);
      }
      ev.push({ type: 'rally', spawned, after: st.rally });
    }
    return ev;
  };

  // ---------- camps & boss ----------
  PP.campStep = function (st) {
    const ev = [];
    for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
      const cp = st.tiles[r][c].camp;
      if (!cp || cp.side !== 'e') continue;
      if (pieceAt(st, c, r) && pieceAt(st, c, r).side === 'p') continue;
      cp.timer--;
      if (cp.timer > 0) continue;
      cp.timer = cp.every;
      const order = [[0, 1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, 0]];
      for (const [dc, dr] of order) {
        const cc = c + dc, rr = r + dr;
        if (walkable(st, cc, rr) && !pieceAt(st, cc, rr) && rr < st.rows - 1) {
          const np = { id: st.nextId++, t: 'P', side: 'e', c: cc, r: rr, traits: [], hp: 1, shield: false };
          st.pieces.push(np);
          ev.push({ type: 'spawn', id: np.id, at: { c: cc, r: rr }, from: { c, r }, why: 'camp' });
          break;
        }
      }
    }
    return ev;
  };
  PP.volleyResolve = function (st) {
    if (!st.volley.length) return [];
    const ev = [];
    const hit = [];
    for (const t of st.volley) {
      const q = pieceAt(st, t.c, t.r);
      if (q && q.side === 'p') {
        if (q.shield) { q.shield = false; hit.push({ at: t, blocked: q.id }); continue; }
        removePiece(st, q); st.stats.lost++;
        hit.push({ at: t, piece: q });
        if (q.t === 'K') st.over = { win: false, reason: 'Your King has fallen' };
      } else hit.push({ at: t });
    }
    ev.push({ type: 'volley', hits: hit });
    st.volley = [];
    return ev;
  };
  PP.volleyMark = function (st) {
    const boss = st.pieces.find(p => p.boss);
    if (!boss || !st.lv.volleyEvery) return [];
    if (st.turn % st.lv.volleyEvery !== 2 % st.lv.volleyEvery) return [];
    const targets = st.pieces.filter(p => p.side === 'p' && p.t !== 'K')
      .map(p => ({ p, k: PP.PIECES[p.t].value + st.rng() * 0.5 }))
      .sort((a, b) => b.k - a.k).slice(0, st.lv.volleyCount || 2);
    st.volley = targets.map(x => ({ c: x.p.c, r: x.p.r }));
    return st.volley.length ? [{ type: 'volleyMark', tiles: st.volley.slice() }] : [];
  };

  // ---------- AI ----------
  function cloneSim(st) {
    return {
      lv: st.lv, cols: st.cols, rows: st.rows,
      tiles: st.tiles.map(row => row.map(t => (t.camp ? { ter: t.ter, camp: { side: t.camp.side, every: t.camp.every, timer: t.camp.timer } } : t))),
      pieces: st.pieces.map(p => ({ id: p.id, t: p.t, side: p.side, c: p.c, r: p.r, traits: p.traits, warlord: p.warlord, boss: p.boss, hold: p.hold, hp: p.hp, home: p.home, shield: p.shield })),
      over: st.over, stats: { captured: 0, lost: 0, joined: 0, rallies: 0, campsTaken: 0 }
    };
  }
  function simApply(s, pid, c, r) {
    const p = byId(s, pid);
    const q = pieceAt(s, c, r);
    if (q && q.side === OPP[p.side]) {
      if (q.shield) { q.shield = false; return; }
      if (q.boss && q.hp > 1) { q.hp--; q.c = q.home.c; q.r = q.home.r; if (q.c === c && q.r === r) { q.c = -5; q.r = -5; } }
      else {
        removePiece(s, q);
        if (q.t === 'K' && q.side === 'p') s.over = { win: false };
        if (q.warlord) s.over = { win: true };
      }
    }
    p.c = c; p.r = r;
    const tile = s.tiles[r][c];
    if (tile.camp && tile.camp.side === 'e' && p.side === 'p') tile.camp.side = 'p';
    if (p.t === 'P' && ((p.side === 'p' && r === 0) || (p.side === 'e' && r === s.rows - 1))) p.t = 'Q';
    if (p.traits && p.traits.length && p.traits.includes('charge')) {
      for (const [dc, dr] of ORTH) {
        const q2 = inB(s, c + dc, r + dr) ? pieceAt(s, c + dc, r + dr) : null;
        if (q2 && q2.side === OPP[p.side] && q2.t === 'P' && !q2.shield) removePiece(s, q2);
      }
    }
    if (!s.over) checkObjectives(s);
  }
  PP.cloneSim = cloneSim;
  PP.simApply = simApply;

  function material(s, side) {
    let m = 0;
    for (const p of s.pieces) if (p.side === side) m += p.boss ? 100 + p.hp * 25 : PP.PIECES[p.t].value;
    return m;
  }
  function evalFor(s, side) {
    if (s.over) {
      const sideWins = (s.over.win && side === 'p') || (!s.over.win && side === 'e');
      return sideWins ? 10000 : -10000;
    }
    const opp = OPP[side];
    let v = material(s, side) - material(s, opp);
    // objective pressure (weights tunable per side; the balance sim plays the player side harder)
    const W = PP.AI_TUNE || {};
    // pawns advancing (1A pawns can step back, so this weight keeps soldiers marching instead of turtling)
    const wAdv = W.adv != null ? W.adv : 0.06;
    for (const p of s.pieces) if (p.t === 'P' && p.side !== 'n') {
      const adv = p.side === 'p' ? (s.rows - 1 - p.r) : p.r;
      v += (p.side === side ? 1 : -1) * adv * wAdv;
    }
    const wPress = (W.press && W.press[side] != null) ? W.press[side] : 0.18;
    const wCamp = (W.camp && W.camp[side] != null) ? W.camp[side] : 0.15;
    const warlord = s.pieces.find(p => p.warlord);
    if (warlord) {
      let best = 99, sum = 0, n = 0;
      for (const p of s.pieces) if (p.side === 'p' && p.t !== 'K') {
        const d = Math.max(Math.abs(p.c - warlord.c), Math.abs(p.r - warlord.r));
        best = Math.min(best, d);
        if (p.t !== 'P') { sum += d; n++; }
      }
      v += (side === 'p' ? -1 : 1) * (best + (n ? sum / n : 0) * 0.5) * wPress;
    }
    let pc = 0, total = 0;
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
      const t = s.tiles[r][c];
      if (!t.camp) continue;
      total++;
      if (t.camp.side === 'p') { pc++; continue; }
      let best = 99;
      for (const p of s.pieces) if (p.side === 'p' && p.t !== 'K') best = Math.min(best, Math.max(Math.abs(p.c - c), Math.abs(p.r - r)));
      v += (side === 'p' ? -1 : 1) * best * wCamp;
    }
    if (total) v += (side === 'p' ? 1 : -1) * pc * 7;
    // side to move gets its best immediate capture (tiny quiescence)
    let bestCap = 0;
    for (const m of allMoves(s, side)) if (m.cap) {
      const q = byId(s, m.cap);
      const val = q.warlord ? (q.boss && q.hp > 1 ? 25 : 500) : (q.t === 'K' ? 500 : PP.PIECES[q.t].value);
      if (!q.shield) bestCap = Math.max(bestCap, val);
    }
    v += bestCap * 0.6;
    return v;
  }
  PP.evalFor = evalFor;

  PP.bestMove = function (st, side, depth, noise, rng) {
    const moves = allMoves(st, side);
    if (!moves.length) return null;
    const opp = OPP[side];
    let best = null, bestScore = -Infinity;
    for (const m of moves) {
      const s2 = cloneSim(st);
      simApply(s2, m.id, m.c, m.r);
      let score;
      if (s2.over || depth < 2) score = evalFor(s2, side);
      else {
        let worst = Infinity;
        const replies = allMoves(s2, opp);
        if (!replies.length) worst = evalFor(s2, side);
        for (const rp of replies) {
          const s3 = cloneSim(s2);
          simApply(s3, rp.id, rp.c, rp.r);
          const sc = s3.over ? evalFor(s3, side) : -evalFor(s3, opp);
          if (sc < worst) worst = sc;
        }
        score = worst;
      }
      score += (rng() - 0.5) * 2 * noise;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    return best;
  };

  PP.OPP = OPP;
})(window.PP);
