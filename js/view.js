// Promote a Pawn — battle board renderer: baked top-down board (round 10 layers, round 11 method), upright sprites, particles, tweens.
// The map (ground, stains, the grid on the 6x8 board only, trees and rocks around it) and the obstacles are generated art
// baked by tools/board/bake_board.py. Here they are only placed: B space = baked map pixels, origin at the map's top-left
// corner; the 6x8 board starts at (BD.px0, BD.py0). Round 19: the map fills the screen, no table and no wooden rail.
(function (PP) {
  const V = PP.view = {};
  const BD = PP.BOARD;
  const BASE_Y = BD.foot;       // where a piece stands inside its square (0 top .. 1 bottom)
  const HEADROOM = 0.9;         // squares of room above the board for the top row's tall pieces and the Warlord's crown
  const SIDE_SQ = 0.12;         // a sliver of map shows at each side so the board's edge is visible
  const BOT_BAND = 92;          // px kept free under the board for the reserve medallions
  const FOOT_SQ = 0.6;          // foot rings are seen slightly from the front, like the pieces' bases

  let cv, ctx, wrap, dpr = 1, CW = 0, CH = 0, floatTop = 0;
  let T = 50, S = 0.4, bx0 = 0, by0 = 0;   // T = screen px per square, S = screen px per B px, (bx0, by0) = B origin on screen
  const cosT = 1;
  let groundDirty = true;
  let gScreen = null, gsCtx = null;
  let imp = null;               // stains and paper grain of the current level, printed onto pieces where they stand
  let st = null;
  const pv = new Map();
  let particles = [], floaters = [], rings = [], arrows = [];
  let marks = {};
  let threats = new Set();
  let bannerShown = null;
  let shakeAmp = 0, shakeT = 0;
  let speed = 1;
  let running = false, lastNow = 0;
  let tweens = [];
  let decoSeed = 1;
  let hiddenTiles = new Set();

  const A = (k) => (PP.ASSETS && PP.ASSETS[k]) || null;
  V.asset = A;

  // ---------------- tweens ----------------
  const E = {
    lin: k => k,
    inQ: k => k * k,
    outQ: k => 1 - (1 - k) * (1 - k),
    io: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    outBack: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
    outEl: k => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI) / 3) + 1)
  };
  V.ease = E;
  function tween(ms, fn, ease) {
    return new Promise(res => {
      tweens.push({ t0: performance.now(), dur: Math.max(1, ms / speed), fn, ease: ease || E.io, res });
    });
  }
  function wait(ms) { return tween(ms, () => {}, E.lin); }
  V.tween = tween; V.wait = wait;
  V.setSpeed = s => { speed = s; };

  // ---------------- projection (straight top-down ground, upright sprites) ----------------
  function proj(x, y) {
    return { x: bx0 + (BD.px0 + x * BD.sqw) * S, y: by0 + (BD.py0 + y * BD.sqh) * S, f: 1 };
  }
  function unproj(sx, sy) {
    return { x: ((sx - bx0) / S - BD.px0) / BD.sqw, y: ((sy - by0) / S - BD.py0) / BD.sqh };
  }
  V.proj = proj; V.unproj = unproj;
  V.tileCenter = (c, r) => proj(c + 0.5, r + 0.5);
  V.tileBase = (c, r) => proj(c + 0.5, r + BASE_Y);

  // ---------------- setup / layout ----------------
  V.init = function (canvas, wrapper) {
    cv = canvas; wrap = wrapper; ctx = cv.getContext('2d');
    gScreen = document.createElement('canvas'); gsCtx = gScreen.getContext('2d');
    window.addEventListener('resize', () => V.resize());
  };
  V.setTilt = function () { };  // the board is seen from straight above now; kept so old saves and calls do no harm
  V.resize = function () {
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    CW = r.width; CH = r.height;
    cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr);
    cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
    // the map fills the screen; the 6x8 board sits between the top pill (turns, banners) and the reserve medallions
    const pill = document.getElementById('hud-pill');
    const band = pill && pill.offsetHeight ? pill.offsetTop + pill.offsetHeight + 4 : 52;
    floatTop = band + 22;   // words near the top of the board stop under the pill and its turn line
    const hb = 8 * BD.sqh / BD.sqw;   // board height in squares
    T = Math.min(CW / (6 + 2 * SIDE_SQ), (CH - band - BOT_BAND) / (hb + HEADROOM));
    S = T / BD.sqw;
    // spare height goes 40% above the board, 60% below (the reserve row follows the board's bottom edge)
    const top = band + HEADROOM * T + Math.max(0, (CH - band - BOT_BAND - (hb + HEADROOM) * T) * 0.4);
    bx0 = (CW - 6 * T) / 2 - BD.px0 * S;
    by0 = top - BD.py0 * S;
    wrap.style.setProperty('--bb', Math.round(top + hb * T) + 'px');
    gScreen.width = cv.width; gScreen.height = cv.height;
    groundDirty = true;
  };
  V.tileSize = () => T;
  V.hasImprint = () => !!imp;

  // ---------------- battle binding ----------------
  V.bind = function (state) {
    st = state;
    pv.clear(); particles = []; floaters = []; rings = []; arrows = []; marks = {}; threats = new Set(); hiddenTiles = new Set();
    bannerShown = st.banner.map(row => row.slice());
    decoSeed = st.lv.id * 7919;
    for (const p of st.pieces) pv.set(p.id, mkView(p));
    LB = BD.levels[st.lv.id] || null;
    if (!LB) console.warn('[view] no baked board for level', st.lv.id, '- run tools/board/bake_board.py');
    imp = LB ? readImprint(LB) : null;
    groundDirty = true;
  };
  let LB = null;
  // the level's stain multiplier and the shared paper grain, read once so pieces can carry them where they stand
  function readImprint(lb) {
    const m = A(lb.mul), g = A(BD.grain);
    if (!m || !g) { console.warn('[view] board imprint images missing'); return null; }
    try {
      // both images cover only the area around the board (BD.imp), the only place pieces stand or fly
      const I = BD.imp, c = document.createElement('canvas'); c.width = I.w; c.height = I.h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(m.img, 0, 0); const mul = x.getImageData(0, 0, I.w, I.h).data;
      x.clearRect(0, 0, I.w, I.h); x.drawImage(g.img, 0, 0); const grain = x.getImageData(0, 0, I.w, I.h).data;
      return { mul, grain };
    } catch (e) {
      console.warn('[view] cannot read board pixels (open the page from the local server, not as a file); pieces drawn without the ground imprint', e);
      return null;
    }
  }
  const basePix = new Map();
  function spritePixels(key, a) {
    let d = basePix.get(key);
    if (d) return d;
    const c = document.createElement('canvas'); c.width = a.w; c.height = a.h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(a.img, 0, 0);
    d = x.getImageData(0, 0, a.w, a.h); basePix.set(key, d);
    return d;
  }
  // a piece sprite with the ground's stains and paper grain printed on it at its B position (owner 1A, round 11)
  function printed(v, key) {
    const a = A(key);
    if (!imp || !a) return null;
    const bx = Math.round(BD.px0 + v.x * BD.sqw - a.w / 2) - BD.imp.x, by = Math.round(BD.py0 + v.y * BD.sqh - a.h) - BD.imp.y;
    if (v._pc && v._pk === key && v._pbx === bx && v._pby === by) return v._pc;
    let src;
    try { src = spritePixels(key, a); } catch (e) { imp = null; return null; }
    const out = new ImageData(new Uint8ClampedArray(src.data), a.w, a.h);
    const d = out.data, M = imp.mul, G = imp.grain, W = BD.imp.w, H = BD.imp.h;
    for (let j = 0; j < a.h; j++) {
      const Y = by + j; if (Y < 0 || Y >= H) continue;
      for (let i = 0; i < a.w; i++) {
        const k = (j * a.w + i) * 4;
        if (d[k + 3] === 0) continue;
        const X = bx + i; if (X < 0 || X >= W) continue;
        const o = (Y * W + X) * 4, gr = G[o] - 128;
        d[k] = d[k] * M[o] / 255 + gr; d[k + 1] = d[k + 1] * M[o + 1] / 255 + gr; d[k + 2] = d[k + 2] * M[o + 2] / 255 + gr;
      }
    }
    const c = v._pc || document.createElement('canvas');
    if (c.width !== a.w || c.height !== a.h) { c.width = a.w; c.height = a.h; }
    c.getContext('2d').putImageData(out, 0, 0);
    v._pc = c; v._pk = key; v._pbx = bx; v._pby = by;
    return c;
  }
  // sprite height in squares (sprites are baked at board scale)
  const spriteH = key => (A(key) ? A(key).h : BD.sqh) / BD.sqw;
  function mkView(p) {
    return { id: p.id, t: p.t, side: p.side, x: p.c + 0.5, y: p.r + BASE_Y, z: 0, sx: 1, sy: 1, sc: 1, alpha: 1, flash: 0, glow: 0, morph: null, boss: !!p.boss, warlord: !!p.warlord, off: p.off || null, traits: p.traits || [], hp: p.hp || 1, bob: Math.random() * 6 };
  }
  V.view = id => pv.get(id);
  V.addView = function (p, opts) {
    const v = mkView(p); Object.assign(v, opts || {}); pv.set(p.id, v); return v;
  };
  V.removeView = id => pv.delete(id);
  V.sync = function () {
    if (!st) return;
    const ids = new Set();
    for (const p of st.pieces) {
      ids.add(p.id);
      let v = pv.get(p.id);
      if (!v) { v = mkView(p); pv.set(p.id, v); }
      v.t = p.t; v.side = p.side; v.x = p.c + 0.5; v.y = p.r + BASE_Y; v.z = 0; v.sx = v.sy = v.sc = 1; v.alpha = 1; v.morph = null;
      v.hp = p.hp; v.traits = p.traits || []; v.off = p.off || null;
    }
    for (const id of Array.from(pv.keys())) if (!ids.has(id)) pv.delete(id);
  };
  V.setMarks = function (m) { marks = m || {}; };
  V.setThreats = function (s) { threats = s || new Set(); };
  V.dirtyGround = function () { groundDirty = true; };
  V.setBannerShown = function (c, r, v) { bannerShown[r][c] = v; groundDirty = true; };
  V.bannerShownAt = (c, r) => bannerShown[r][c];

  // ---------------- picking ----------------
  V.pick = function (sx, sy) {
    if (!st) return null;
    // sprites first (front-most = larger y)
    const list = Array.from(pv.values()).filter(v => v.alpha > 0.5).sort((a, b) => b.y - a.y);
    for (const v of list) {
      const a = A(spriteKey(v));
      const p = proj(v.x, v.y);
      const h = spriteH(spriteKey(v)) * T;
      const w = a ? h * a.w / a.h : h * 0.6;
      if (sx > p.x - w * 0.42 && sx < p.x + w * 0.42 && sy < p.y + T * 0.1 && sy > p.y - h * 0.95) {
        return { c: Math.floor(v.x), r: Math.floor(v.y), id: v.id };
      }
    }
    const q = unproj(sx, sy);
    const c = Math.floor(q.x), r = Math.floor(q.y);
    if (c < 0 || r < 0 || c >= 6 || r >= 8) return null;
    return { c, r, id: null };
  };

  // ---------------- ground texture ----------------
  function hash(c, r, k) {
    let h = (c * 374761393 + r * 668265263 + (k || 0) * 2147483647 + decoSeed) | 0;
    h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16);
    return ((h >>> 0) % 10000) / 10000;
  }
  // the baked ground (layers 1-5 plus obstacle shadows) at screen size, with the game's own overlays on top:
  // banner clouds, the keep zone and banner numerals. Redrawn only when something on the ground changes.
  function renderGround() {
    const g = gsCtx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, gScreen.width, gScreen.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingQuality = 'high';
    groundDirty = false;
    if (!st || !LB) return;
    const gi = A(LB.ground);
    if (!gi) return;
    // the map fills the screen; its own ground colour shows only past its edge on unusually wide screens
    g.fillStyle = BD.table; g.fillRect(0, 0, CW, CH);
    g.drawImage(gi.img, bx0, by0, BD.bw * S, BD.bh * S);
    const U = T, o = proj(0, 0);
    const ox = o.x, oy = o.y, UH = BD.sqh * S;
    // banner clouds
    const cb = A('fx.cloud.b'), cr = A('fx.cloud.r');
    g.save(); g.globalCompositeOperation = 'multiply';
    g.beginPath(); g.rect(ox, oy, 6 * U, 8 * UH); g.clip();   // banner washes stay on the board
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      if (st.tiles[r][c].ter) continue;
      const v = bannerShown[r][c];
      if (Math.abs(v) < 0.02) continue;
      const a = Math.min(1, Math.abs(v) / 3);
      const img = v > 0 ? cb : cr;
      const rot = hash(c, r, 1) * Math.PI * 2;
      const s = 1.45 + hash(c, r, 2) * 0.3;
      g.globalAlpha = 0.24 + a * 0.56;
      g.save();
      g.translate(ox + (c + 0.5) * U, oy + (r + 0.5) * UH); g.rotate(rot);
      if (img) g.drawImage(img.img, -s * U / 2, -s * U * 0.45, s * U, s * U * 0.9);
      g.restore();
    }
    g.restore();
    g.globalAlpha = 1;
    // keep zone (like the general's palace)
    if (st.lv.keep) {
      const k = st.lv.keep;
      const x0 = ox + k.c0 * U, y0 = oy + k.r0 * UH, x1 = ox + (k.c1 + 1) * U, y1 = oy + (k.r1 + 1) * UH;
      g.save();
      g.strokeStyle = 'rgba(150,30,20,0.55)'; g.lineWidth = U * 0.035; g.setLineDash([U * 0.12, U * 0.08]);
      g.strokeRect(x0 + U * 0.05, y0 + U * 0.05, x1 - x0 - U * 0.1, y1 - y0 - U * 0.1);
      g.setLineDash([]); g.lineWidth = U * 0.02; g.strokeStyle = 'rgba(150,30,20,0.32)';
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1, y0); g.lineTo(x0, y1); g.stroke();
      g.restore();
    }
    // banner numerals
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `italic 600 ${Math.round(U * 0.36)}px Alegreya, serif`;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      if (st.tiles[r][c].ter) continue;
      const v = Math.round(bannerShown[r][c]);
      if (!v) continue;
      g.fillStyle = v > 0 ? 'rgba(28,52,96,0.62)' : 'rgba(118,26,18,0.55)';
      g.fillText(String(Math.abs(v)), ox + (c + 0.5) * U, oy + (r + 0.36) * UH);
    }
    g.restore();
  }

  // ---------------- sprite helpers ----------------
  function spriteKey(v) {
    if (v.side === 'n') return 'piece.n.' + v.t;
    if (v.side === 'e') return v.boss ? 'piece.boss' : 'piece.e.' + v.t;
    // an officer keeps their own look while they are the piece their look was made for (owner 2026-11-05 「2A」)
    if (v.off && BD.sprites['piece.p.' + v.t + '.' + v.off]) return 'piece.p.' + v.t + '.' + v.off;
    return 'piece.p.' + v.t;
  }
  V.spriteKey = spriteKey;
  V.pieceSrc = function (side, t, boss) {
    const a = A(side === 'n' ? 'piece.n.' + t : side === 'e' ? (boss ? 'piece.boss' : 'piece.e.' + t) : 'piece.p.' + t);
    return a ? a.src : '';
  };

  function drawSprite(key, x, y, z, hTiles, opt) {
    const a = A(key);
    const p = proj(x, y);
    opt = opt || {};
    const h = hTiles * T * p.f * (opt.sc || 1);
    let w = a ? h * a.w / a.h : h * 0.7;
    if (opt.maxW && w > opt.maxW * T * p.f) { const k = opt.maxW * T * p.f / w; w *= k; }
    const hh = opt.maxW && a && w < h * a.w / a.h ? w * a.h / a.w : h;
    const sx = opt.sx || 1, sy = opt.sy || 1;
    const dw = w * sx, dh = hh * sy;
    const dx = p.x - dw / 2, dy = p.y - dh - z * T * p.f;
    ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
    if (opt.flip) {
      ctx.save(); ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.translate(-p.x, 0);
    }
    if (a) ctx.drawImage(opt.img || a.img, dx, dy, dw, dh);
    else placeholder(key, dx, dy, dw, dh);
    if (opt.flip) ctx.restore();
    ctx.globalAlpha = 1;
    return { x: p.x, y: dy, w: dw, h: dh, f: p.f, baseY: p.y - z * T * p.f };
  }
  function placeholder(key, x, y, w, h) {
    const side = key.split('.')[1];
    ctx.fillStyle = key.startsWith('piece') ? (side === 'e' || key === 'piece.boss' ? '#a8322a' : side === 'n' ? '#8a8a85' : '#d8b880') : key.startsWith('ter.mtn') ? '#6c7468' : '#8d7a63';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.6, w * 0.4, h * 0.42, 0, 0, 7); ctx.fill();
    if (key.startsWith('piece')) {
      ctx.fillStyle = '#222'; ctx.font = `700 ${Math.round(h * 0.35)}px Cinzel, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(key.slice(-1) === 's' ? 'K' : key.slice(-1), x + w / 2, y + h * 0.6);
    }
  }

  function groundEllipse(x, y, rx, ry, fill, stroke, lw) {
    const p = proj(x, y);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx * T * p.f, ry * T * p.f * cosT, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function groundShadow(key, x, y, alpha, sc) {
    const m = BD.sprites[key], a = A(key), sh = m && A(m.shadow);
    if (!sh || !a || alpha <= 0.01) return;
    const p = proj(x, y);
    const k = S * (sc || 1);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sh.img, p.x + (m.sdx - a.w / 2) * k, p.y + (m.sdy - a.h) * k, m.sw * k, m.sh * k);
    ctx.restore();
  }
  // an effect image laid flat on the ground; sq = how much it is squashed (foot rings sit under the pieces' bases)
  function groundImage(key, x, y, sizeTiles, alpha, comp, rot, sq) {
    const a = A(key);
    const p = proj(x, y);
    sq = sq == null ? FOOT_SQ : sq;
    const w = sizeTiles * T, h = w * (a ? a.h / a.w : 1);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (comp) ctx.globalCompositeOperation = comp;
    ctx.translate(p.x, p.y);
    ctx.scale(1, sq);
    if (rot) ctx.rotate(rot);
    if (a) ctx.drawImage(a.img, -w / 2, -h / 2, w, h);
    else { ctx.strokeStyle = 'rgba(255,220,120,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, w / 2.4, h / 2.4, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  function tileQuad(c, r, inset) {
    inset = inset || 0;
    return [proj(c + inset, r + inset), proj(c + 1 - inset, r + inset), proj(c + 1 - inset, r + 1 - inset), proj(c + inset, r + 1 - inset)];
  }
  function fillQuad(q, fill) {
    ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); for (let i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  }
  function brackets(c, r, color, pulse, lw) {
    const q = tileQuad(c, r, 0.08 - pulse * 0.03);
    const L = 0.28;
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = lw || Math.max(2, T * 0.06); ctx.lineCap = 'round';
    ctx.shadowColor = color; ctx.shadowBlur = T * 0.15;
    for (let i = 0; i < 4; i++) {
      const p = q[i], a = q[(i + 1) % 4], b = q[(i + 3) % 4];
      ctx.beginPath();
      ctx.moveTo(p.x + (a.x - p.x) * L, p.y + (a.y - p.y) * L);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x + (b.x - p.x) * L, p.y + (b.y - p.y) * L);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------- marks (move dots etc.) ----------------
  function drawMarks(now) {
    const pulse = (Math.sin(now / 260) + 1) / 2;
    if (marks.keepHint && st && st.lv.keep) {
      const k = st.lv.keep;
      for (let r = k.r0; r <= k.r1; r++) for (let c = k.c0; c <= k.c1; c++) fillQuad(tileQuad(c, r, 0.02), `rgba(200,40,30,${0.08 + pulse * 0.08})`);
    }
    if (marks.deploy) for (const d of marks.deploy) {
      fillQuad(tileQuad(d.c, d.r, 0.06), `rgba(90,220,90,${0.12 + pulse * 0.08})`);
      brackets(d.c, d.r, d.filled ? 'rgba(140,255,140,0.55)' : 'rgba(120,255,110,0.95)', pulse);
    }
    if (marks.recruit) for (const d of marks.recruit) {
      fillQuad(tileQuad(d.c, d.r, 0.06), `rgba(90,220,90,${0.15 + pulse * 0.12})`);
      brackets(d.c, d.r, 'rgba(120,255,110,0.95)', pulse);
    }
    if (marks.range) for (const d of marks.range) {
      fillQuad(tileQuad(d.c, d.r, 0.1), `rgba(210,40,30,${0.16 + pulse * 0.1})`);
    }
    if (marks.sel) {
      const s = marks.sel;
      fillQuad(tileQuad(s.c, s.r, 0.03), 'rgba(255,214,90,0.22)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      groundImage('fx.ring', s.c + 0.5, s.r + BASE_Y - 0.02, 1.0 + pulse * 0.08, 0.95, 'lighter');
      ctx.restore();
    }
    if (marks.moves) for (const m of marks.moves) {
      if (m.cap) continue;
      const cxp = m.c + 0.5, cyp = m.r + 0.5;
      if (m.danger) {
        groundEllipse(cxp, cyp, 0.2, 0.2, 'rgba(255,190,80,0.5)', 'rgba(200,40,30,0.9)', Math.max(2, T * 0.05));
      } else {
        const a = A('fx.dot');
        if (a) groundImage('fx.dot', cxp, cyp, 0.62 + pulse * 0.06, 1, 'lighter', 0, 1);
        else groundEllipse(cxp, cyp, 0.16, 0.16, 'rgba(255,205,80,0.9)', 'rgba(120,70,10,0.8)', 2);
      }
    }
    if (marks.moves) for (const m of marks.moves) {
      if (!m.cap) continue;
      groundImage('fx.reticle', m.c + 0.5, m.r + BASE_Y - 0.08, 1.05 + pulse * 0.1, 1, 'lighter', now / 1400);
    }
    if (marks.target) {
      const m = marks.target;
      brackets(m.c, m.r, 'rgba(255,215,90,0.95)', pulse);
    }
    // enemy intent: which piece moves and where
    if (marks.esel) {
      const s = marks.esel;
      fillQuad(tileQuad(s.c, s.r, 0.03), `rgba(220,40,30,${0.22 + pulse * 0.12})`);
      brackets(s.c, s.r, 'rgba(255,90,70,0.95)', pulse);
    }
    if (marks.eto) {
      const t = marks.eto;
      if (marks.esel) {
        const a = proj(marks.esel.c + 0.5, marks.esel.r + 0.5), b = proj(t.c + 0.5, t.r + 0.5);
        ctx.save();
        ctx.strokeStyle = 'rgba(200,30,20,0.85)'; ctx.lineWidth = Math.max(3, T * 0.08);
        ctx.setLineDash([T * 0.16, T * 0.1]); ctx.lineDashOffset = -now / 30; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.restore();
      }
      fillQuad(tileQuad(t.c, t.r, 0.06), `rgba(230,40,30,${0.25 + pulse * 0.15})`);
      groundImage('fx.reticle', t.c + 0.5, t.r + BASE_Y - 0.08, 1.1 + pulse * 0.1, 1, 'lighter', now / 1000);
    }
    // volley targets
    if (st && st.volley && st.volley.length) for (const t of st.volley) {
      fillQuad(tileQuad(t.c, t.r, 0.04), `rgba(230,30,20,${0.18 + pulse * 0.16})`);
      groundImage('fx.reticle', t.c + 0.5, t.r + 0.5, 1.15 + pulse * 0.12, 1, 'lighter', -now / 900, 1);
    }
  }

  // ---------------- main draw ----------------
  function drawScene(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    let sx = 0, sy = 0;
    if (shakeAmp > 0.2) { sx = (Math.random() - 0.5) * 2 * shakeAmp; sy = (Math.random() - 0.5) * 2 * shakeAmp; }
    ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
    if (!st) return;
    if (groundDirty) renderGround();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, sx * dpr, sy * dpr); ctx.drawImage(gScreen, 0, 0); ctx.restore();
    drawMarks(now);
    // ground rings (shockwaves, ripples)
    for (const g of rings) {
      const k = g.k;
      ctx.save(); ctx.globalCompositeOperation = g.comp || 'lighter';
      groundImage(g.key, g.x, g.y, g.s0 + (g.s1 - g.s0) * k, (1 - k) * (g.a || 1), g.comp || 'lighter');
      ctx.restore();
    }
    // build sprite list: baked obstacles, camp tents and pieces, drawn back to front by where they stand
    const list = [];
    if (LB) for (const o of LB.obstacles) {
      const a = A(o.key);
      if (!a) continue;
      list.push({ y: (o.fy - BD.py0) / BD.sqh, draw: () => ctx.drawImage(a.img, bx0 + o.x * S, by0 + o.y * S, o.w * S, o.h * S) });
    }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      const t = st.tiles[r][c];
      if (t.camp) {
        const key = t.camp.side === 'p' ? 'ter.tent.p' : 'ter.tent.e';
        const fy = r + BD.tentFoot;
        groundShadow(key, c + 0.5, fy, 1, 1);
        list.push({ y: fy, draw: () => drawSprite(key, c + 0.5, fy, 0, spriteH(key)) });
      }
    }
    // grounded shadows taken from each sprite's own silhouette (multiplied onto the ground, drawn before any sprite)
    for (const v of pv.values()) {
      if (v.alpha <= 0.02) continue;
      const k = Math.max(0.3, 1 - v.z * 0.45);
      groundShadow(spriteKey(v), v.x, v.y, v.alpha * k, v.sc || 1);
    }
    for (const v of pv.values()) {
      if (v.alpha <= 0.01) continue;
      list.push({ y: v.y, piece: true, draw: () => drawPieceView(v, now) });
    }
    list.sort((a, b) => a.y - b.y);
    for (const s of list) s.draw();
    // particles
    drawParticles();
    // arrows
    for (const a of arrows) {
      const p = proj(a.x, a.y);
      const hgt = a.z * T * p.f;
      const img = A('bit.arrow');
      const w = 0.32 * T * p.f, h = 0.9 * T * p.f;
      ctx.globalAlpha = Math.min(1, a.life * 3);
      if (img) ctx.drawImage(img.img, p.x - w / 2, p.y - hgt - h, w, h);
      else { ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt - h); ctx.lineTo(p.x, p.y - hgt); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    // overheads: threat badges, labels, hp, camp timers
    drawOverheads(now);
    drawFloaters();
  }

  function drawPieceView(v, now) {
    const key = spriteKey(v);
    if (v.warlord && v.side === 'e' && v.alpha > 0.3) {
      // the target: a red ring round the Warlord's base (round 18 look), drawn before the piece so it covers the back half
      const p = proj(v.x, v.y - 0.02), rx = 0.36 * T * p.f, ry = rx * FOOT_SQ;
      const pulse = (Math.sin(now / 320) + 1) / 2;
      ctx.save(); ctx.globalAlpha = v.alpha;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 7);
      ctx.strokeStyle = `rgba(255,60,40,${0.28 + pulse * 0.14})`; ctx.lineWidth = T * 0.09; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,92,70,0.95)'; ctx.lineWidth = Math.max(1.5, T * 0.028); ctx.stroke();
      ctx.restore();
    }
    if (v.glow > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      groundImage('fx.ring', v.x, v.y - 0.02, 1.25, v.glow, 'lighter');
      ctx.restore();
    }
    const sel = marks.sel && Math.floor(v.x) === marks.sel.c && Math.floor(v.y) === marks.sel.r;
    const lift = v.z + (sel ? 0.14 + Math.sin(now / 220) * 0.03 : 0);
    const opt = { sx: v.sx, sy: v.sy, sc: v.sc, alpha: v.alpha };
    if (v.morph) {
      const k = v.morph.k;
      const from = v.morph.fromKey;
      drawSprite(from, v.x, v.y, lift, spriteH(from), Object.assign({}, opt, { alpha: v.alpha * (1 - k) }));
      drawSprite(key, v.x, v.y, lift, spriteH(key), Object.assign({}, opt, { alpha: v.alpha * k }));
    } else {
      opt.img = printed(v, key);
      const r = drawSprite(key, v.x, v.y, lift, spriteH(key), opt);
      if (v.flash > 0.01 && A(key)) {
        ctx.save();
        ctx.globalAlpha = v.flash;
        ctx.globalCompositeOperation = 'lighter';
        ctx.filter = 'brightness(2.2) saturate(0)';
        ctx.drawImage(A(key).img, r.x - r.w / 2, r.y, r.w, r.h);
        ctx.restore();
      }
      v._top = r.y; v._sx = r.x; v._base = r.baseY; v._f = r.f;
    }
    if (!v._top) { const p = proj(v.x, v.y); v._top = p.y - spriteH(key) * T; v._sx = p.x; v._base = p.y; v._f = p.f; }
  }

  function tag(text, x, y, opt) {
    opt = opt || {};
    const fs = Math.round((opt.size || 0.2) * T);
    ctx.font = `${opt.weight || 700} ${fs}px ${opt.font || 'Alegreya'}, serif`;
    const w = ctx.measureText(text).width + fs * 1.0, h = fs * 1.45;
    const x0 = x - w / 2, y0 = y - h / 2;
    ctx.save();
    ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = fs * 0.4; ctx.shadowOffsetY = fs * 0.12;
    const gr = ctx.createLinearGradient(0, y0, 0, y0 + h);
    gr.addColorStop(0, opt.top || '#f6e8c4'); gr.addColorStop(1, opt.bot || '#dcc290');
    ctx.fillStyle = gr;
    roundRect(x0, y0, w, h, fs * 0.25); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = opt.edge || '#6b4a24'; ctx.lineWidth = Math.max(1, fs * 0.09); ctx.stroke();
    ctx.fillStyle = opt.color || '#3a2410';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + fs * 0.06);
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  V.roundRect = roundRect;

  function drawOverheads(now) {
    for (const v of pv.values()) {
      if (v.alpha < 0.3) continue;
      const p = proj(v.x, v.y);
      const ph = spriteH(spriteKey(v)) * T;
      const top = p.y - ph - v.z * T;
      if (v.side === 'p' && threats.has(v.id)) {
        const bob = Math.sin(now / 200 + v.bob) * T * 0.04;
        const a = A('bit.alert');
        const s = T * 0.42 * p.f;
        if (a) ctx.drawImage(a.img, p.x - s / 2 + T * 0.12, top - s * 0.75 + bob, s, s * a.h / a.w);
        else { ctx.fillStyle = '#c62818'; ctx.beginPath(); ctx.arc(p.x + T * 0.12, top - s * 0.3 + bob, s / 2.4, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${s * 0.6}px Cinzel`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', p.x + T * 0.12, top - s * 0.28 + bob); }
      }
      if (v.warlord && v.side === 'e') {
        // a gold crown floats over the Warlord's head: the piece to take (no name tag, round 18 look)
        const cr = A('ic.crown'), cw = T * 0.36 * p.f, cy = top - T * 0.06 + Math.sin(now / 420 + v.bob) * T * 0.025;
        if (cr) ctx.drawImage(cr.img, p.x - cw / 2, cy - cw * cr.h / cr.w, cw, cw * cr.h / cr.w);
        if (v.boss) {
          // the Iron Warlord's lives: two shields either side of the crown
          const n = v.hp;
          for (let i = 0; i < 2; i++) {
            const hx = p.x + (i - 0.5) * T * 0.62, hy = cy - cw * 0.3;
            const ic = A(i < n ? 'ic.shield' : 'ic.shield');
            const s = T * 0.24;
            ctx.globalAlpha = i < n ? 1 : 0.25;
            if (ic) ctx.drawImage(ic.img, hx - s / 2, hy - s / 2, s, s * ic.h / ic.w);
            else { ctx.fillStyle = '#c33'; ctx.beginPath(); ctx.arc(hx, hy, s / 3, 0, 7); ctx.fill(); }
            ctx.globalAlpha = 1;
          }
        }
      }
      if (v.side === 'p' && v.traits && v.traits.length) {
        // tiny trait icons under the base
        let i = 0;
        for (const tr of v.traits) {
          const ic = A('ic.' + (PP.TRAITS[tr] ? PP.TRAITS[tr].icon : 'star'));
          const s = T * 0.24 * p.f;
          const x = p.x + (i - (v.traits.length - 1) / 2) * s * 1.05, y = p.y + T * 0.12 * p.f;
          if (ic) ctx.drawImage(ic.img, x - s / 2, y - s / 2, s, s * ic.h / ic.w);
          i++;
        }
      }
      if (v.shieldUp) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + Math.sin(now / 300) * 0.1;
        const gr = ctx.createRadialGradient(p.x, top + ph * 0.5, 2, p.x, top + ph * 0.5, T * 0.6);
        gr.addColorStop(0, 'rgba(120,200,255,0)'); gr.addColorStop(0.75, 'rgba(120,200,255,0.25)'); gr.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, top + ph * 0.5, T * 0.6, 0, 7); ctx.fill();
        ctx.restore();
      }
    }
    // camp timers
    if (st) for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      const cp = st.tiles[r][c].camp;
      if (!cp) continue;
      const p = proj(c + 0.5, r + 0.5);
      if (cp.side === 'e') {
        const occupied = PP.pieceAt(st, c, r);
        if (!occupied) tag(cp.timer === 1 ? 'Next turn' : 'In ' + cp.timer, p.x, p.y + T * 0.3, { size: 0.15, top: '#a8322a', bot: '#7c1f18', color: '#fbe7c6', edge: '#3a1008' });
      }
    }
  }

  // ---------------- floaters (text) ----------------
  V.float = function (text, x, y, opt) {
    opt = opt || {};
    // stack above a word still showing at the same spot (CAPTURE + CHARGE!), so two floats never print on top of each other
    if (!opt.tag) for (let i = 0; i < 3; i++) {
      const o = floaters.find(o => !o.tag && Math.abs(o.x - x) < 0.9 && o.t < o.delay + o.dur * 0.7 && Math.abs((o.y - o.rise * E.outQ(Math.max(0, Math.min(1, (o.t - o.delay) / o.dur)))) - y) < 0.44);
      if (!o) break;
      y = o.y - o.rise * E.outQ(Math.max(0, Math.min(1, (o.t - o.delay) / o.dur))) - 0.48;
    }
    const f = { text, x, y, t: 0, dur: (opt.dur || 1100), color: opt.color || '#fff4d6', stroke: opt.stroke || '#2a1606', size: opt.size || 0.34, rise: opt.rise == null ? 0.7 : opt.rise, pop: opt.pop !== false, tag: opt.tag, delay: opt.delay || 0 };
    floaters.push(f);
  };
  function drawFloaters() {
    const held = [];   // words held under the pill this frame: a later one sits below instead of printing over them
    for (const f of floaters) {
      if (f.t < f.delay) continue;
      const k = Math.min(1, (f.t - f.delay) / f.dur);
      const p = proj(f.x, f.y);
      const y = p.y - f.rise * T * E.outQ(k);
      const s = f.pop ? (k < 0.15 ? E.outBack(k / 0.15) : 1) : 1;
      const a = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      if (f.tag) { ctx.save(); ctx.translate(p.x, y); ctx.scale(s, s); tag(f.text, 0, 0, Object.assign({ alpha: a, size: f.size }, f.tag)); ctx.restore(); continue; }
      const fs = Math.round(f.size * T * s);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${fs}px Cinzel, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // keep long words (REINFORCEMENT) inside the board edge
      const hw = ctx.measureText(f.text).width / 2 + fs * 0.25;
      const x = Math.max(hw + 2, Math.min(CW - hw - 2, p.x));
      const top = floatTop + f.size * T * 0.6;
      let ty = Math.max(top, y);
      if (y < top) {
        const h = f.size * T;
        for (const o of held) if (Math.abs(o.x - x) < o.hw + hw && Math.abs(o.ty - ty) < (o.h + h) * 0.55) ty = o.ty + (o.h + h) * 0.55;
        held.push({ x, ty, hw, h });
      }
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, fs * 0.2); ctx.strokeStyle = f.stroke; ctx.strokeText(f.text, x, ty);
      ctx.fillStyle = f.color; ctx.fillText(f.text, x, ty);
      ctx.restore();
    }
  }

  // ---------------- particles ----------------
  function spawnParticle(o) { particles.push(Object.assign({ z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, life: 1.2, max: 1.2, size: 0.18, rest: false, alpha: 1, grav: 14, comp: null, ground: true }, o)); }
  V.chips = function (x, y, side, n, power) {
    power = power || 1;
    const keys = side === 'e' ? ['bit.red.0', 'bit.red.1', 'bit.red.2', 'bit.chip.0', 'bit.chip.1'] : ['bit.chip.0', 'bit.chip.1', 'bit.chip.2', 'bit.chip.3'];
    if (side === 'n' || side === 'stone') keys.splice(0, keys.length, 'bit.shard.0', 'bit.shard.1');
    if (side === 'wall') keys.splice(0, keys.length, 'bit.shard.0', 'bit.shard.1', 'bit.chip.2');
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = (1.2 + Math.random() * 2.6) * power;
      const life = 2.4 + Math.random() * 2.4;
      spawnParticle({ key: keys[i % keys.length], x, y, z: 0.25 + Math.random() * 0.6, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.8, vz: 3 + Math.random() * 4.5 * power, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 22, life, max: life, size: 0.12 + Math.random() * 0.12 });
    }
  };
  V.sparkles = function (x, y, n, opt) {
    opt = opt || {};
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = Math.random() * 1.4 * (opt.spread || 1);
      const life = 0.6 + Math.random() * 0.7;
      spawnParticle({ key: opt.key || 'fx.sparkle', x: x + (Math.random() - 0.5) * 0.3, y, z: (opt.z || 0.4) + Math.random() * 0.8, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.6, vz: 1 + Math.random() * 2.5, grav: -0.6, life, max: life, size: 0.12 + Math.random() * 0.2, comp: 'lighter', ground: false, vr: (Math.random() - 0.5) * 4 });
    }
  };
  V.dust = function (x, y, n, color) {
    for (let i = 0; i < (n || 8); i++) {
      const ang = Math.random() * Math.PI * 2, sp = 0.7 + Math.random() * 1.2;
      const life = 0.45 + Math.random() * 0.35;
      spawnParticle({ kind: 'dust', color: color || '170,140,95', x, y, z: 0.05, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.7, vz: 0.4 + Math.random(), grav: 0.5, life, max: life, size: 0.18 + Math.random() * 0.16, ground: false });
    }
  };
  V.ring = function (key, x, y, s0, s1, ms, opt) {
    const g = Object.assign({ key, x, y, s0, s1, k: 0 }, opt || {});
    rings.push(g);
    return tween(ms, k => { g.k = k; }, E.outQ).then(() => { rings.splice(rings.indexOf(g), 1); });
  };
  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      if (p.rest) continue;
      p.vz -= p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
      if (p.ground && p.z <= 0) {
        p.z = 0;
        if (Math.abs(p.vz) < 1.4) { p.rest = true; p.vx = p.vy = 0; }
        else { p.vz = -p.vz * 0.32; p.vx *= 0.5; p.vy *= 0.5; p.vr *= 0.5; }
      }
      if (p.x < -0.4 || p.x > 6.4 || p.y < -0.4 || p.y > 8.4) { if (p.ground && p.z <= 0.01) p.life = Math.min(p.life, 0.2); }
    }
    particles = particles.filter(p => p.life > 0);
    for (const f of floaters) f.t += dt * 1000 * speed;
    floaters = floaters.filter(f => f.t < f.dur + f.delay);
  }
  function drawParticles() {
    for (const p of particles) {
      const pr = proj(p.x, p.y);
      const a = Math.min(1, p.life / Math.min(0.5, p.max * 0.4)) * p.alpha;
      const sy = pr.y - p.z * T * pr.f;
      if (p.kind === 'dust') {
        const k = 1 - p.life / p.max;
        const r = p.size * T * pr.f * (0.6 + k * 1.2);
        ctx.fillStyle = `rgba(${p.color},${0.35 * a})`;
        ctx.beginPath(); ctx.arc(pr.x, sy, r, 0, 7); ctx.fill();
        continue;
      }
      const img = A(p.key);
      const s = p.size * T * pr.f;
      ctx.save();
      ctx.globalAlpha = a;
      if (p.comp) ctx.globalCompositeOperation = p.comp;
      ctx.translate(pr.x, sy); ctx.rotate(p.rot);
      if (img) ctx.drawImage(img.img, -s / 2, -s / 2 * img.h / img.w, s, s * img.h / img.w);
      else { ctx.fillStyle = p.comp ? '#ffd770' : (p.key.indexOf('red') >= 0 ? '#9c2a1f' : '#c9a066'); ctx.fillRect(-s / 2, -s / 3, s, s * 0.66); }
      ctx.restore();
    }
  }

  V.shake = function (amp, ms) {
    shakeAmp = Math.max(shakeAmp, amp);
    const a0 = shakeAmp;
    return tween(ms || 260, k => { shakeAmp = a0 * (1 - k); }, E.lin);
  };

  // ---------------- piece animations ----------------
  V.lift = function (id, on) {
    const v = pv.get(id); if (!v) return;
  };
  V.slide = async function (id, to, opt) {
    const v = pv.get(id); if (!v) return;
    opt = opt || {};
    const x0 = v.x, y0 = v.y, x1 = to.c + 0.5, y1 = to.r + BASE_Y;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if (opt.jump) {
      PP.sfx('hop');
      await tween(70, k => { v.sy = 1 - 0.14 * k; v.sx = 1 + 0.08 * k; }, E.outQ);
      await tween(300 + dist * 40, k => {
        v.x = x0 + (x1 - x0) * k; v.y = y0 + (y1 - y0) * k;
        v.z = Math.sin(Math.PI * k) * (0.75 + dist * 0.12);
        v.sy = 1 + 0.1 * Math.sin(Math.PI * k); v.sx = 1 - 0.05 * Math.sin(Math.PI * k);
      }, E.io);
    } else {
      PP.sfx('slide');
      await tween(60, k => { v.z = 0.18 * k; }, E.outQ);
      await tween(160 + dist * 55, k => { v.x = x0 + (x1 - x0) * k; v.y = y0 + (y1 - y0) * k; }, E.io);
    }
    v.x = x1; v.y = y1;
    if (opt.onArrive) await opt.onArrive();
    await tween(70, k => { v.z = v.z * (1 - k); v.sy = 1 - 0.16 * Math.sin(Math.PI * k); v.sx = 1 + 0.1 * Math.sin(Math.PI * k); }, E.outQ);
    v.z = 0; v.sx = v.sy = 1;
    PP.sfx('clack');
    V.dust(x1, y1, opt.jump ? 10 : 6);
  };
  V.shatter = async function (id, opt) {
    const v = pv.get(id); if (!v) return;
    opt = opt || {};
    v.flash = 1;
    PP.sfx('capture');
    await wait(opt.hitstop == null ? 70 : opt.hitstop);
    pv.delete(id);
    const mat = v.side === 'e' ? 'e' : v.side === 'n' ? 'n' : 'p';
    V.chips(v.x, v.y - 0.05, mat, opt.n || 22, opt.power || 1);
    V.dust(v.x, v.y, 10, mat === 'e' ? '150,60,40' : '170,140,95');
    V.ring('fx.ring', v.x, v.y, 0.4, 1.9, 380, { a: 0.9 });
    V.shake(opt.shake || 7, 260);
    return v;
  };
  V.dropIn = async function (p, opt) {
    opt = opt || {};
    const v = V.addView(p, { z: 4.5, alpha: 0 });
    await tween(opt.ms || 330, k => { v.z = 4.5 * (1 - k); v.alpha = Math.min(1, k * 3); }, E.inQ);
    v.z = 0;
    PP.sfx('spawn');
    V.dust(v.x, v.y, 10);
    V.ring(opt.ring || 'fx.ripple', v.x, v.y, 0.4, 1.4, 420, { a: 0.9 });
    await tween(140, k => { v.sy = 1 - 0.18 * Math.sin(Math.PI * k); v.sx = 1 + 0.12 * Math.sin(Math.PI * k); }, E.outQ);
    v.sx = v.sy = 1;
    return v;
  };
  V.popIn = async function (p, opt) {
    const v = V.addView(p, { sc: 0.01 });
    await tween(320, k => { v.sc = Math.max(0.01, E.outBack(k)); }, E.lin);
    v.sc = 1;
    return v;
  };
  V.morph = async function (id, toT, toSide, opt) {
    const v = pv.get(id); if (!v) return;
    opt = opt || {};
    const fromKey = spriteKey(v), fromT = v.t;
    v.t = toT; v.side = toSide;
    v.morph = { fromKey, fromT, k: 0 };
    await tween(opt.ms || 520, k => { v.morph.k = k; v.glow = Math.sin(Math.PI * k); v.sc = 1 + 0.12 * Math.sin(Math.PI * k); }, E.io);
    v.morph = null; v.glow = 0; v.sc = 1;
  };
  V.bump = async function (id, to, back) {
    const v = pv.get(id); if (!v) return;
    const x0 = v.x, y0 = v.y, x1 = to.c + 0.5, y1 = to.r + BASE_Y;
    await tween(180, k => { v.x = x0 + (x1 - x0) * 0.55 * k; v.y = y0 + (y1 - y0) * 0.55 * k; v.z = 0.2 * k; }, E.inQ);
    if (back) await back();
    await tween(240, k => { v.x = x0 + (x1 - x0) * 0.55 * (1 - k); v.y = y0 + (y1 - y0) * 0.55 * (1 - k); v.z = 0.2 * (1 - k); }, E.outQ);
    v.x = x0; v.y = y0; v.z = 0;
  };
  V.flash = function (id, ms) {
    const v = pv.get(id); if (!v) return;
    return tween(ms || 300, k => { v.flash = 1 - k; }, E.outQ);
  };
  V.glowPulse = function (id, ms) {
    const v = pv.get(id); if (!v) return;
    return tween(ms || 600, k => { v.glow = Math.sin(Math.PI * k); }, E.io);
  };
  V.volleyArrows = function (tiles) {
    const out = [];
    for (const t of tiles) {
      for (let i = 0; i < 5; i++) {
        const a = { x: t.c + 0.3 + Math.random() * 0.4, y: t.r + 0.35 + Math.random() * 0.4, z: 6 + Math.random() * 2, life: 1 };
        arrows.push(a);
        out.push(tween(380 + i * 70, k => { a.z = (6 + i) * (1 - k); }, E.inQ).then(() => { a.z = 0; return tween(700, k => { a.life = 1 - k; }, E.lin); }).then(() => { arrows.splice(arrows.indexOf(a), 1); }));
      }
    }
    return Promise.all(out);
  };
  V.setShieldUp = function (id, on) { const v = pv.get(id); if (v) v.shieldUp = on; };

  // banner wave: animate shown values to targets with stagger by distance from origin set
  V.bannerWave = function (changed, origins) {
    if (!changed.length) return Promise.resolve();
    const ps = [];
    for (const ch of changed) {
      let d = 0;
      if (origins && origins.length) { d = 99; for (const o of origins) d = Math.min(d, Math.abs(o.c - ch.c) + Math.abs(o.r - ch.r)); }
      const from = bannerShown[ch.r][ch.c], to = ch.v;
      ps.push(wait(d * 70).then(() => tween(380, k => { bannerShown[ch.r][ch.c] = from + (to - from) * k; groundDirty = true; }, E.outQ)));
    }
    return Promise.all(ps).then(() => { for (const ch of changed) bannerShown[ch.r][ch.c] = ch.v; groundDirty = true; });
  };

  // ---------------- loop ----------------
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (lastNow || now)) / 1000) * speed;
    lastNow = now;
    // tweens
    const done = [];
    for (const tw of tweens) {
      const k = Math.min(1, (now - tw.t0) / tw.dur);
      try { tw.fn(tw.ease(k)); } catch (e) { console.error(e); }
      if (k >= 1) done.push(tw);
    }
    if (done.length) { tweens = tweens.filter(t => done.indexOf(t) < 0); for (const d of done) d.res(); }
    updateParticles(dt);
    try { drawScene(now); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  V.start = function () { if (running) return; running = true; lastNow = 0; requestAnimationFrame(frame); };
  V.stop = function () { running = false; };
  V.isRunning = () => running;
  V.busy = () => tweens.length > 0;
  V.clearFx = function () { particles = []; floaters = []; rings = []; arrows = []; };
})(window.PP);
