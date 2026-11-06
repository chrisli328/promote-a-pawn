// Promote a Pawn — game flow: loading, Battle tab (home), chapter map, deploy, battle, results, Army tab (promote), Camp tab, settings, save.
(function (PP) {
  'use strict';
  const V = PP.view;
  const $ = id => document.getElementById(id);
  const LV = PP.LEVELS;
  const SAVE_KEY = 'pp-save-v1';
  const ARMY_CAP = 12;
  const HIRE_COST = 3;
  const BASE_Y = 0.76;
  const AI_MUL = { easy: 2.2, normal: 1, hard: 0.45 };
  const QS = new URLSearchParams(location.search);
  const AUTO = QS.has('bot');
  const NODE_POS = [[20.26, 73.34], [67.69, 52.25], [50, 26.3]];
  const BPOS = { tower: [82, 35], shrine: [15.4, 42.7], granary: [82.6, 45.9], barracks: [24, 53.9], tent: [56.4, 55.3] };
  const HOME_FOG = [['#9f9281', '#877753'], ['#b0a184', '#a7956d'], ['#ac9e7b', '#8c8364']];
  const ADJ = { charge: 'Charging', shield: 'Shield', bearer: 'Banner', cry: 'Horn' };
  const SHORT = { K: 'Steps 1 any way', Q: 'Slides any way', R: 'Slides straight', B: 'Slides diagonally', N: 'Jumps in an L', P: 'Steps 1, takes diagonally' };

  // Art for the meta screens. tools/process_assets.py rewrites manifest.js, so these register here.
  Object.assign(PP.ASSET_LIST, {
    'bg.home.1': { src: 'assets/meta/bg-home-1.jpg', w: 780, h: 1688 },
    'bg.home.2': { src: 'assets/meta/bg-home-2.jpg', w: 780, h: 1688 },
    'bg.home.3': { src: 'assets/meta/bg-home-3.jpg', w: 780, h: 1688 },
    'bg.meta.map': { src: 'assets/meta/bg-map.jpg', w: 780, h: 1688 },
    'bg.meta.camp': { src: 'assets/meta/bg-camp.jpg', w: 780, h: 1688 },
    'ui.map': { src: 'assets/meta/ic-map.png', w: 160, h: 137 },
    'ui.hammer': { src: 'assets/meta/ic-hammer.png', w: 156, h: 160 },
    'ui.tent': { src: 'assets/meta/ic-tent.png', w: 160, h: 153 }
  });
  for (const k of ['bg.title', 'bg.map', 'bg.camp']) delete PP.ASSET_LIST[k]; // old screens, no longer drawn

  const src = k => (PP.ASSET_LIST[k] ? PP.ASSET_LIST[k].src : '');
  const ic = (k, cls) => `<img ${cls ? `class="${cls}" ` : ''}src="${src(k)}" alt="">`;
  const pieceKey = (side, t, boss) => side === 'n' ? 'piece.n.' + (t === 'N' ? 'N' : 'P') : side === 'e' ? (boss ? 'piece.boss' : 'piece.e.' + t) : 'piece.p.' + t;
  const pieceSrc = (side, t, boss) => src(pieceKey(side, t, boss));
  // an officer's own look, only while they are the piece the look was made for
  const offKey = (t, off) => off && PP.OFFICERS[off] && PP.OFFICERS[off].t === t && PP.ASSET_LIST['piece.p.' + t + '.' + off] ? 'piece.p.' + t + '.' + off : null;
  const unitSrc = (t, off) => src(offKey(t, off) || pieceKey('p', t));
  const spd = () => (save && save.settings.speed) || 1;

  // ---------------- save ----------------
  let save = null;
  function freshSave() {
    return {
      v: 1,
      army: PP.START_ARMY.map((u, i) => Object.assign({ uid: i + 1, type: u.type, traits: [] }, u.officer ? { officer: u.officer } : {})),
      nextUid: PP.START_ARMY.length + 1,
      grain: 0, stars: {}, cleared: {}, unlocked: 1, buildings: [], officersGiven: 1,
      deploySlots: 3, traitBonus: 0, rallyRate: 1,
      tipsSeen: {}, placements: {}, battles: 0, losses: 0,
      settings: { sound: true, speed: 1, ai: 'normal', tilt: 30, hints: true }
    };
  }
  function loadSave() {
    if (QS.has('reset')) { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && s.v === 1) {
        const f = freshSave();
        save = Object.assign(f, s);
        save.settings = Object.assign(freshSave().settings, s.settings || {});
        // saves from before round 19 have no officers: give the first Rook and Knight theirs
        if (!s.officersGiven) {
          for (const o of PP.START_ARMY) if (o.officer && !save.army.some(u => u.officer === o.officer)) {
            const u = save.army.find(a => a.type === o.type && !a.officer);
            if (u) u.officer = o.officer;
          }
        }
        save.officersGiven = 1;
        return;
      }
    } catch (e) { /* ignore */ }
    save = freshSave();
  }
  function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

  // ---------------- assets ----------------
  function loadAssets(onProg) {
    PP.ASSETS = {};
    const keys = Object.keys(PP.ASSET_LIST);
    let done = 0;
    return Promise.all(keys.map(k => new Promise(res => {
      const a = PP.ASSET_LIST[k];
      const img = new Image();
      img.onload = () => { PP.ASSETS[k] = { img, w: img.naturalWidth || a.w, h: img.naturalHeight || a.h, src: a.src }; done++; onProg(done / keys.length); res(); };
      img.onerror = () => { done++; onProg(done / keys.length); res(); };
      img.src = a.src;
    })));
  }
  function fillIcons(root) {
    (root || document).querySelectorAll('img[data-ic]').forEach(im => { const s = src(im.dataset.ic); if (s && im.getAttribute('src') !== s) im.src = s; });
  }

  // ---------------- screens, modal, toast, advisor ----------------
  let screen = 'load';
  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === 'scr-' + name));
    screen = name;
    const tabbed = name === 'home' || name === 'army' || name === 'camp';
    $('tabs').classList.toggle('show', tabbed);
    if (tabbed) {
      document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
      $('tab-army-bd').hidden = !anyPromotable();
    }
    hideAdvisor(true);
    $('toast').classList.remove('show');
    if (name === 'battle') { V.resize(); V.start(); } else V.stop();
  }
  function hostEl() { return screen === 'battle' ? $('board-wrap') : $('scr-' + screen); }

  let modalOpts = {};
  function modal(html, opts) {
    const m = $('modal');
    modalOpts = opts || {};
    m.innerHTML = html;
    m.classList.remove('show'); void m.offsetWidth; m.classList.add('show');
    PP.sfx('page');
    return m;
  }
  function closeModal() { const m = $('modal'); m.classList.remove('show'); m.innerHTML = ''; modalOpts = {}; }
  const modalOpen = () => $('modal').classList.contains('show');

  let toastT = 0;
  function toast(msg, ms) {
    const t = $('toast');
    // over the board in battle; on #app everywhere else so it also shows above an open panel
    const host = screen === 'battle' && !modalOpen() ? $('board-wrap') : $('app');
    if (t.parentNode !== host) host.appendChild(t);
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), ms || 2000);
  }

  const tipQ = [];
  let tipOn = null, tipTimer = 0;
  function tip(id, text, force) {
    if (!force && (!save.settings.hints || save.tipsSeen[id])) return;
    if (tipOn) { if (tipOn.id !== id && !tipQ.find(t => t.id === id)) tipQ.push({ id, text }); return; }
    showTip({ id, text });
  }
  function showTip(t) {
    tipOn = t;
    save.tipsSeen[t.id] = 1; writeSave();
    const el = $('advisor');
    const host = hostEl();
    if (el.parentNode !== host) host.appendChild(el);
    $('adv-txt').innerHTML = t.text;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    PP.sfx('page');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => hideAdvisor(), Math.max(4500, t.text.length * 70));
  }
  function hideAdvisor(all) {
    clearTimeout(tipTimer);
    $('advisor').classList.remove('show');
    tipOn = null;
    if (all) { tipQ.length = 0; return; }
    if (tipQ.length) setTimeout(() => { if (!tipOn && tipQ.length) showTip(tipQ.shift()); }, 260);
  }

  function announce(txt, sub, cls, ms) {
    ms = ms || 1200;
    const a = $('announce');
    a.className = 'announce show ' + (cls || '');
    $('an-txt').textContent = txt;
    $('an-sub').textContent = sub || '';
    a.animate([
      { transform: 'scale(1.7)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1, offset: 0.18 },
      { transform: 'scale(1)', opacity: 1, offset: 0.82 },
      { transform: 'scale(.95)', opacity: 0 }
    ], { duration: ms / spd(), easing: 'ease-out', fill: 'forwards' });
    return V.wait(ms).then(() => a.classList.remove('show'));
  }
  let phaseT = 0;
  function setPhase(text, cls) {
    const ph = $('phase');
    ph.className = 'phase ' + (cls || '');
    ph.firstElementChild.textContent = text;
    void ph.offsetWidth;
    ph.classList.add('pop');
    clearTimeout(phaseT);
    phaseT = setTimeout(() => ph.classList.add('fade'), cls === 'deploy' ? 2600 : 1500);
  }
  function domFloat(text, el, color) {
    const ar = $('app').getBoundingClientRect(), r = el.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'float-txt'; d.textContent = text;
    if (color) d.style.color = color;
    d.style.left = (r.left - ar.left + r.width / 2) + 'px';
    d.style.top = (r.top - ar.top + r.height / 2) + 'px';
    $('fx-layer').appendChild(d);
    const an = d.animate([
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,-230%) scale(1)', opacity: 0 }
    ], { duration: 1000, easing: 'ease-out' });
    an.onfinish = () => d.remove();
  }
  function countUp(el, to, ms) {
    const t0 = performance.now();
    let last = -1;
    (function step(now) {
      const k = Math.min(1, (now - t0) / ms);
      const v = Math.round(to * (1 - Math.pow(1 - k, 2)));
      if (v !== last) { el.textContent = v; if (v > 0) PP.sfx('grain'); last = v; }
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function bump(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  // ---------------- helpers ----------------
  const unitScore = u => PP.PIECES[u.type].value + (u.traits || []).length * 0.5;
  function unitName(u) {
    const n = PP.PIECES[u.type].name;
    if (offKey(u.type, u.officer)) return PP.OFFICERS[u.officer].name + ', ' + n;
    return u.traits && u.traits.length ? ADJ[u.traits[0]] + ' ' + n : n;
  }
  function pieceName(p) {
    if (p.side === 'p' && p.unit != null && save.army[p.unit] && p.t === save.army[p.unit].type) return unitName(save.army[p.unit]);
    return PP.PIECES[p.t].name;
  }
  const traitChance = () => Math.min(0.95, 0.25 + save.traitBonus);
  function armySorted() {
    return save.army.slice().sort((a, b) => PP.PIECES[a.type].value - PP.PIECES[b.type].value || b.traits.length - a.traits.length || a.uid - b.uid);
  }

  // =====================================================================
  //                              BATTLE
  // =====================================================================
  let st = null, lv = null, lvIdx = 0, mode = 'none', busy = false, bid = 0, sel = null, seed = 0;
  let placement = {};
  let joinedIds = new Set();
  let lastBanMet = false;

  function loadPlacement() {
    const slots = save.deploySlots;
    const saved = save.placements[lv.id];
    const valid = new Set(lv.deploy.map(d => d.join(',')));
    const out = {};
    if (saved) {
      let n = 0;
      const used = new Set();
      for (const uid in saved) {
        const u = save.army.find(a => String(a.uid) === String(uid));
        const sq = saved[uid];
        if (!u || u.type === 'K' || !sq || !valid.has(sq.join(',')) || used.has(sq.join(',')) || n >= slots) continue;
        out[u.uid] = sq; used.add(sq.join(',')); n++;
      }
      // fill any newly gained slots with the best unplaced units
      const free = lv.deploy.filter(d => !used.has(d.join(',')));
      const rest = save.army.filter(u => u.type !== 'K' && !out[u.uid]).sort((a, b) => unitScore(b) - unitScore(a));
      while (n < slots && free.length && rest.length) { out[rest.shift().uid] = free.shift(); n++; }
      if (n) return out;
    }
    const units = save.army.filter(u => u.type !== 'K').sort((a, b) => unitScore(b) - unitScore(a));
    units.slice(0, Math.min(slots, lv.deploy.length)).forEach((u, i) => { out[u.uid] = lv.deploy[i]; });
    return out;
  }
  const placedCount = () => Object.keys(placement).length;

  function openBattle(i) {
    closeModal();
    lvIdx = i; lv = LV[i]; homeIdx = i;
    bid++; busy = false; sel = null; joinedIds = new Set(); lastBanMet = false;
    seed = ((Date.now() ^ Math.floor(Math.random() * 1e9)) & 0xffffff) || 1;
    placement = loadPlacement();
    mode = 'deploy';
    show('battle');
    V.clearFx();
    $('scr-battle').classList.add('deploy');
    $('phase').classList.remove('hide');
    $('announce').classList.remove('show');
    rebuild();
    setPhase('Deploy', 'deploy');
    $('btn-battle').classList.add('pulse');
    renderTray(); renderInfo();
    tip('deploy', 'Tap a soldier, then a <b>green square</b>.');
  }
  function rebuild(newUid) {
    const pidx = {};
    save.army.forEach((u, i) => { if (placement[u.uid]) pidx[i] = placement[u.uid]; });
    st = PP.createBattle(lv, save.army, pidx, { seed, rallyRate: save.rallyRate, aiNoiseMul: AI_MUL[save.settings.ai] });
    V.bind(st);
    syncShields();
    deployMarks();
    updateHUD();
    if (newUid) {
      const p = st.pieces.find(q => q.side === 'p' && q.unit != null && save.army[q.unit] && save.army[q.unit].uid === newUid);
      if (p) { V.removeView(p.id); V.dropIn(p, { ms: 260 }); }
    }
  }
  function deployMarks() {
    if (mode !== 'deploy') return;
    const m = { deploy: lv.deploy.map(([c, r]) => ({ c, r, filled: !!PP.pieceAt(st, c, r) })) };
    if (sel && sel.kind === 'dpiece') m.sel = { c: sel.c, r: sel.r };
    V.setMarks(m);
  }
  function syncShields() { for (const p of st.pieces) V.setShieldUp(p.id, !!p.shield); }
  function syncAll() {
    V.sync();
    syncShields();
    V.setThreats(st.phase === 'player' && !st.over && mode === 'battle' ? PP.threatened(st, 'p') : new Set());
    updateHUD();
    renderTray();
  }

  // ---------------- HUD ----------------
  function updateHUD() {
    if (!st) return;
    $('hud-turn').textContent = `${Math.min(st.turn, st.limit)}/${st.limit}`;
    $('turn-medal').classList.toggle('warn', mode === 'battle' && st.limit - st.turn <= 1);
    const camps = lv.objective === 'camps';
    $('hud-pill').classList.toggle('no-camps', !camps);
    if (camps) {
      let a = 0, b = 0;
      for (const row of st.tiles) for (const t of row) if (t.camp) { b++; if (t.camp.side === 'p') a++; }
      $('hud-camps-n').textContent = `${a}/${b}`;
    }
    const n = PP.bannerTiles(st);
    $('rl-ban-n').textContent = n;
    $('rl-ban-g').textContent = lv.bannerGoal;
    const met = n >= lv.bannerGoal;
    $('rl-star').src = src(met ? 'ic.star' : 'ic.star0');
    if (met && !lastBanMet && mode === 'battle') { bump($('rl-ban'), 'met'); PP.sfx('star', 1); }
    $('rl-ban').classList.toggle('met', met);
    lastBanMet = met;
  }

  function renderTray() {
    const tray = $('tray');
    if (!st) { tray.innerHTML = ''; return; }
    if (mode === 'deploy') {
      const units = armySorted().filter(u => u.type !== 'K');
      tray.innerHTML = units.map(u => {
        const cls = ['slot'];
        if (placement[u.uid]) cls.push('used');
        if (sel && sel.kind === 'dres' && sel.uid === u.uid) cls.push('sel');
        return `<button class="${cls.join(' ')}" data-uid="${u.uid}">${trs(u.traits)}<img class="pc" src="${unitSrc(u.type, u.officer)}"></button>`;
      }).join('');
      fitTray();
      return;
    }
    const canRecruit = mode === 'battle' && st.phase === 'player' && !st.recruited && !busy;
    tray.innerHTML = st.reserve.map((r, i) => {
      const cls = ['slot'];
      if (canRecruit) cls.push('free'); else cls.push('locked');
      if (sel && sel.kind === 'res' && sel.idx === i) cls.push('sel');
      return `<button class="${cls.join(' ')}" data-i="${i}">${trs(r.traits)}<img class="pc" src="${unitSrc(r.t, r.off)}"></button>`;
    }).join('');
    fitTray();
  }
  // shrink the medallions (down to 40 px) so a whole army fits beside the Battle! seal; past that the row scrolls
  function fitTray() {
    const tray = $('tray'), n = tray.children.length;
    if (!n || !tray.clientWidth) { tray.style.removeProperty('--slot'); tray.style.removeProperty('gap'); return; }
    const gap = n > 4 ? 8 : 10, room = tray.clientWidth - 12 - gap * (n - 1);
    tray.style.gap = gap + 'px';
    tray.style.setProperty('--slot', Math.max(40, Math.min(54, Math.floor(room / n))) + 'px');
  }
  const trs = list => (list && list.length ? `<div class="trs">${list.map(t => ic('ic.' + PP.TRAITS[t].icon)).join('')}</div>` : '');

  // Round 19: no info strip. Taps only select; pressing and holding a piece or square opens a small bubble (any tap closes it).
  let infoT = 0;
  function renderInfo() { hideInfo(); }
  function hideInfo() { clearTimeout(infoT); $('hud-info').classList.remove('show'); }
  function showInfoHTML(html) {
    const el = $('hud-info');
    el.innerHTML = html;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(infoT);
    infoT = setTimeout(hideInfo, 5000);
  }
  function pieceInfo(p) {
    const P = PP.PIECES[p.t];
    let title, txt, cls = '';
    if (p.side === 'p') {
      title = pieceName(p);
      txt = SHORT[p.t] + (p.t === 'P' ? '. Far edge: Queen.' : '.') + (p.temp ? ' Queen this battle.' : '');
    } else if (p.side === 'e') {
      cls = 'e';
      title = p.warlord ? (p.boss ? 'Iron Warlord' : 'Warlord') : 'Enemy ' + P.name;
      txt = p.hold ? 'Never moves. Hits anything next to him.' + (p.boss ? (p.hp > 1 ? ' Rises once.' : ' One more hit!') : '') : SHORT[p.t] + '.';
    } else { cls = 'n'; title = 'Villager'; txt = 'Banner 2 here wins it over.'; }
    const tr = (p.traits || []).map(t => `<span class="tr">${ic('ic.' + PP.TRAITS[t].icon)}${PP.TRAITS[t].name}</span>`).join('');
    const img = p.side === 'p' ? unitSrc(p.t, p.off) : pieceSrc(p.side, p.t, p.boss);
    showInfoHTML(`<img class="info-pc" src="${img}"><div class="info-txt"><b class="${cls}">${title}</b>${tr}<p>${txt}${p.traits && p.traits.length === 1 && p.side === 'p' ? ' ' + PP.TRAITS[p.traits[0]].text : ''}</p></div>`);
  }
  function tileInfo(g) {
    const t = st.tiles[g.r][g.c];
    let h = '';
    if (t.ter === 'M') h = '<em>Mountain</em> Only Knights leap over.';
    else if (t.ter === 'W') h = '<em>Wall</em> Only Knights leap over.';
    else if (t.ter === 'T') h = '<em>Woods</em> Only Knights leap over.';
    else if (t.camp && t.camp.side === 'e') h = `<em>Enemy camp</em> New Pawn every ${t.camp.every} turns. Step on to take.`;
    else if (t.camp) h = '<em>Your camp</em> Raises Banners each turn.';
    else if (mode === 'deploy' && isDeploySq(g.c, g.r)) h = '<em>Start square</em>';
    else {
      const v = st.banner[g.r][g.c];
      if (v > 0) h = `<em>Your Banner ${v}</em>`;
      else if (v < 0) h = `<em>Enemy Banner ${-v}</em> Stand nearby to push back.`;
      else h = '<em>Open ground</em>';
    }
    showInfoHTML(`<div class="info-txt hint">${h}</div>`);
  }
  function longPress(sx, sy) {
    if (!st || (mode !== 'deploy' && mode !== 'battle')) return false;
    const pk = V.pick(sx, sy);
    const p = pk && PP.pieceAt(st, pk.c, pk.r);
    if (p) { pieceInfo(p); PP.sfx('tap'); return true; }
    const g = groundTile(sx, sy);
    if (g) { tileInfo(g); PP.sfx('tap'); return true; }
    return false;
  }

  // ---------------- deploy input ----------------
  function groundTile(sx, sy) {
    const g = V.unproj(sx, sy);
    const c = Math.floor(g.x), r = Math.floor(g.y);
    return PP.inB(st, c, r) ? { c, r } : null;
  }
  const isDeploySq = (c, r) => lv.deploy.some(d => d[0] === c && d[1] === r);

  function deployTap(sx, sy) {
    const g = groundTile(sx, sy);
    const pk = V.pick(sx, sy);
    let tgt = null;
    if (sel && g && isDeploySq(g.c, g.r)) tgt = g;
    else if (pk) tgt = { c: pk.c, r: pk.r };
    else tgt = g;
    if (!tgt) { sel = null; deployMarks(); renderTray(); renderInfo(); return; }
    const p = PP.pieceAt(st, tgt.c, tgt.r);
    const pu = p && p.side === 'p' && p.t !== 'K' && p.unit != null ? save.army[p.unit] : null;
    const onDeploy = isDeploySq(tgt.c, tgt.r);
    if (sel && sel.kind === 'dres' && onDeploy) {
      if (pu) delete placement[pu.uid];
      else if (placedCount() >= save.deploySlots) { toast(`All ${save.deploySlots} spots used`); PP.sfx('warning'); return; }
      placement[sel.uid] = [tgt.c, tgt.r];
      const uid = sel.uid; sel = null;
      rebuild(uid); renderTray(); renderInfo();
      return;
    }
    if (sel && sel.kind === 'dpiece') {
      if (pu && pu.uid === sel.uid) { delete placement[pu.uid]; sel = null; PP.sfx('deselect'); rebuild(); renderTray(); renderInfo(); return; }
      if (onDeploy && !p) { placement[sel.uid] = [tgt.c, tgt.r]; const uid = sel.uid; sel = null; rebuild(uid); renderTray(); renderInfo(); return; }
      if (onDeploy && pu) { const a = placement[sel.uid]; placement[sel.uid] = placement[pu.uid]; placement[pu.uid] = a; sel = null; PP.sfx('select'); rebuild(); renderTray(); renderInfo(); return; }
    }
    if (pu) { sel = { kind: 'dpiece', uid: pu.uid, c: p.c, r: p.r }; PP.sfx('select'); deployMarks(); renderTray(); renderInfo(p); return; }
    sel = null; deployMarks(); renderTray();
    if (p) { renderInfo(p); PP.sfx('tap'); if (p.side === 'e') V.setMarks(Object.assign({ range: PP.attackSquares(st, p), target: { c: p.c, r: p.r } }, { deploy: lv.deploy.map(([c, r]) => ({ c, r, filled: !!PP.pieceAt(st, c, r) })) })); }
    else renderInfo();
  }
  function deploySlotTap(uid) {
    if (placement[uid]) { delete placement[uid]; if (sel && sel.uid === uid) sel = null; PP.sfx('deselect'); rebuild(); renderTray(); renderInfo(); return; }
    if (sel && sel.kind === 'dres' && sel.uid === uid) { sel = null; PP.sfx('deselect'); }
    else { sel = { kind: 'dres', uid }; PP.sfx('select'); if (placedCount() >= save.deploySlots) toast(`All ${save.deploySlots} spots used`); }
    deployMarks(); renderTray(); renderInfo();
  }

  async function beginBattle() {
    if (mode !== 'deploy' || busy) return;
    const my = bid;
    busy = true; sel = null; mode = 'battle';
    save.placements[lv.id] = placement; writeSave();
    $('scr-battle').classList.remove('deploy');
    $('btn-battle').classList.remove('pulse');
    V.setMarks({});
    hideAdvisor(true);
    renderTray(); renderInfo();
    $('phase').classList.add('hide');
    PP.sfx('drum');
    await announce(lv.boss ? 'Boss Battle!' : 'Battle!', lv.objectiveText, lv.boss ? 'boss' : '', 1300);
    if (my !== bid) return;
    let ev = PP.spreadBanner(st, 'p');
    await playEvents(ev);
    ev = PP.spreadBanner(st, 'e');
    await playEvents(ev);
    if (my !== bid) return;
    syncAll();
    $('phase').classList.remove('hide');
    await startPlayerTurn(my);
  }

  // ---------------- player turn ----------------
  async function startPlayerTurn(my) {
    if (my !== bid) return;
    st.phase = 'player'; st.recruited = false;
    sel = null; V.setMarks({});
    syncAll();
    const left = st.limit - st.turn + 1;
    setPhase(left === 1 ? 'Last Turn!' : 'Your Move', left === 1 ? 'enemy' : '');
    bump($('turn-medal'), 'bump');
    PP.sfx(left <= 2 ? 'warning' : 'yourTurn');
    busy = false;
    renderTray(); renderInfo();
    const threats = PP.threatened(st, 'p');
    const king = st.pieces.find(p => p.side === 'p' && p.t === 'K');
    if (king && threats.has(king.id)) { V.float('Check!', king.c + 0.5, king.r - 0.7, { color: '#ff9c8a', stroke: '#3a0804', size: 0.42 }); toast('King under attack!'); }
    // tips, in teaching order
    if (lv.id === 1 && st.turn === 1) tip('start1', 'Tap a piece, then a gold dot. Capture the <b>Warlord</b>. Hold a piece for info.');
    if (st.turn === 1 && st.reserve.length) tip('reserve', 'One <b>free recruit</b> a turn, next to your King.');
    if (lv.id === 1 && st.turn === 2) tip('hold', 'The Warlord stays put but hits anything <b>next to him</b>.');
    if (lv.id === 2 && st.turn === 1) tip('camps', 'Step onto a red <b>camp</b> to take it.');
    if (lv.id === 3 && st.turn === 1) tip('walls', '<b>Knights</b> leap walls. Others use the gates.');
    if (st.turn === 2 && st.pieces.some(p => p.side === 'n')) tip('neutral', 'Raise your Banner to 2 under <b>villagers</b> to win them.');
    if (threats.size && st.turn > 1) tip('threat', 'Red <b>!</b>: that piece can be captured.');
    if (left === 3) tip('turns', '3 turns left!');
  }

  function boardTap(sx, sy) {
    if (!st) return;
    if (mode === 'deploy') { if (!busy) deployTap(sx, sy); return; }
    if (mode !== 'battle' || busy || st.over) return;
    if (st.phase !== 'player') { toast('Enemy turn'); return; }
    const g = groundTile(sx, sy);
    const pk = V.pick(sx, sy);
    if (sel && sel.kind === 'piece') {
      let m = g && sel.moves.find(mm => mm.c === g.c && mm.r === g.r);
      if (!m && pk) m = sel.moves.find(mm => mm.c === pk.c && mm.r === pk.r);
      if (m) { doMove(sel.id, m.c, m.r); return; }
    }
    if (sel && sel.kind === 'res') {
      let sq = g && sel.squares.find(s => s.c === g.c && s.r === g.r);
      if (!sq && pk) sq = sel.squares.find(s => s.c === pk.c && s.r === pk.r);
      if (sq) { doRecruit(sel.idx, sq.c, sq.r); return; }
    }
    const p = pk && pk.id ? PP.byId(st, pk.id) : (g ? PP.pieceAt(st, g.c, g.r) : null);
    if (!p) { clearSel(!!sel); return; }
    if (sel && sel.kind === 'piece' && sel.id === p.id) { clearSel(true); return; }
    if (p.side === 'p') selectPiece(p);
    else lookAt(p);
  }
  function selectPiece(p) {
    const moves = PP.movesFor(st, p).map(m => Object.assign({}, m, { danger: !m.cap && PP.moveIsDangerous(st, p, m.c, m.r) }));
    sel = { kind: 'piece', id: p.id, moves };
    V.setMarks({ sel: { c: p.c, r: p.r }, moves });
    PP.sfx('select');
    renderTray(); renderInfo(p);
    if (!moves.length) toast('No moves');
    else tip('select', 'Gold dot: move. Red ring: danger. Target: capture.');
  }
  function lookAt(p) {
    sel = { kind: 'look', id: p.id };
    if (p.side === 'e') V.setMarks({ range: PP.attackSquares(st, p), target: { c: p.c, r: p.r } });
    else V.setMarks({ target: { c: p.c, r: p.r } });
    PP.sfx('tap');
    renderTray(); renderInfo(p);
    if (p.side === 'e' && !p.warlord) tip('range', 'Red squares: where it can strike.');
  }
  function clearSel(snd) {
    if (snd && sel) PP.sfx('deselect');
    sel = null;
    V.setMarks({});
    renderTray(); renderInfo();
  }
  function reserveTap(i) {
    if (mode !== 'battle' || busy || st.over) return;
    if (st.phase !== 'player') { toast('Wait for your turn'); return; }
    if (st.recruited) { toast('One recruit per turn'); PP.sfx('warning'); return; }
    if (sel && sel.kind === 'res' && sel.idx === i) { clearSel(true); return; }
    const squares = PP.recruitSquares(st);
    if (!squares.length) { toast('No free square by your King'); PP.sfx('warning'); return; }
    sel = { kind: 'res', idx: i, squares };
    V.setMarks({ recruit: squares });
    PP.sfx('select');
    renderTray(); renderInfo();
  }
  async function doRecruit(idx, c, r) {
    const my = bid;
    busy = true;
    const ev = PP.recruit(st, idx, c, r);
    sel = null; V.setMarks({}); renderTray();
    await playEvents(ev);
    if (my !== bid) return;
    syncAll();
    busy = false;
    renderTray(); renderInfo();
  }
  async function doMove(id, c, r) {
    const my = bid;
    busy = true;
    sel = null; V.setMarks({}); V.setThreats(new Set()); renderTray();
    const ev = PP.applyMove(st, id, c, r);
    await playEvents(ev);
    if (my !== bid) return;
    syncAll();
    if (st.over) return endBattle();
    await endPlayerTurn(my);
  }
  // no End Turn button (round 17/18): a move ends the turn by itself; skipping lives in the pause menu
  const canSkip = () => mode === 'battle' && !busy && st && !st.over && st.phase === 'player';
  function skipMove() {
    if (!canSkip()) return;
    sel = null; V.setMarks({});
    endPlayerTurn(bid);
  }
  async function endPlayerTurn(my) {
    busy = true; sel = null; V.setMarks({}); V.setThreats(new Set()); renderTray();
    let ev = PP.spreadBanner(st, 'p');
    await playEvents(ev);
    if (my !== bid) return;
    syncAll();
    if (ev[0] && ev[0].changed.length) tip('banner', 'Blue squares are your <b>Banners</b>. Enough brings a <b>Rally</b>.');
    ev = PP.rallyStep(st);
    await playEvents(ev);
    if (my !== bid) return;
    syncAll();
    if (st.over) return endBattle();
    await enemyTurn(my);
  }

  // ---------------- enemy turn ----------------
  async function enemyTurn(my) {
    st.phase = 'enemy';
    V.setThreats(new Set());
    renderTray(); renderInfo();
    setPhase('Enemy Move', 'enemy');
    PP.sfx('enemyTurn');
    await V.wait(480);
    if (my !== bid) return;
    let ev = PP.volleyResolve(st);
    if (ev.length) { await playEvents(ev); if (my !== bid) return; syncAll(); if (st.over) return endBattle(); }
    const mv = PP.bestMove(st, 'e', lv.ai.depth, st.aiNoise, st.rng);
    if (mv) {
      const p = PP.byId(st, mv.id);
      V.setMarks({ esel: { c: p.c, r: p.r }, eto: { c: mv.c, r: mv.r } });
      if (window.__evq) window.__evq.push('intent');
      PP.sfx('tap');
      await V.wait(520);
      if (my !== bid) return;
      V.setMarks({});
      ev = PP.applyMove(st, mv.id, mv.c, mv.r);
      await playEvents(ev);
      if (my !== bid) return;
      syncAll();
      if (st.over) return endBattle();
    }
    ev = PP.campStep(st);
    if (ev.length) { await playEvents(ev); if (my !== bid) return; syncAll(); }
    ev = PP.spreadBanner(st, 'e');
    await playEvents(ev);
    if (my !== bid) return;
    syncAll();
    ev = PP.volleyMark(st);
    if (ev.length) { await playEvents(ev); if (my !== bid) return; }
    if (lv.camps && st.turn === 1) tip('campTimer', 'Red tag: turns until the camp sends a soldier.');
    st.turn++;
    if (st.turn > st.limit) { st.turn = st.limit + 1; st.over = { win: false, reason: 'Out of turns' }; return endBattle(); }
    await startPlayerTurn(my);
  }

  // ---------------- event animations ----------------
  async function playEvents(evs) {
    const my = bid;
    for (let i = 0; i < evs.length; i++) {
      if (my !== bid) return;
      const e = evs[i];
      if (window.__evq) window.__evq.push(e.type === 'move' && evs[i + 1] && evs[i + 1].type === 'capture' ? (evs[i + 1].boss ? 'bosshit' : 'capture') : e.type);
      if (e.type === 'move') {
        const nx = evs[i + 1];
        if (e.cap && nx && nx.type === 'capture' && nx.id === e.cap) {
          i++;
          let rev = null;
          if (nx.boss && evs[i + 1] && evs[i + 1].type === 'revive') { rev = evs[i + 1]; i++; }
          await V.slide(e.id, e.to, { jump: e.jump, onArrive: () => playCapture(nx) });
          if (rev) await playRevive(rev);
        } else await V.slide(e.id, e.to, { jump: e.jump });
        continue;
      }
      const h = H[e.type];
      if (h) await h(e);
    }
  }
  async function playCapture(e) {
    const v = V.view(e.id);
    if (!v) return;
    const x = v.x, y = v.y;
    if (e.boss) {
      v.flash = 1;
      PP.sfx('capture');
      await V.wait(140);
      V.chips(x, y - 0.05, 'e', 28, 1.3);
      V.shake(13, 340);
      V.ring('fx.burst', x, y, 0.5, 2.6, 480);
      V.float('Struck!', x, y - 1.5, { color: '#ffb0a0', stroke: '#3a0804', size: 0.44 });
      await V.tween(300, k => { v.alpha = 1 - k; v.flash = 1 - k; });
      return;
    }
    const q = e.piece;
    const big = q && q.t !== 'P';
    if (q && (q.warlord || (q.t === 'K' && q.side === 'p'))) {
      V.setSpeed(spd() * 0.35);
      await V.shatter(e.id, { hitstop: 160, n: 50, power: 1.7, shake: 16 });
      V.ring('fx.burst', x, y, 0.5, 3.2, 700);
      V.sparkles(x, y, 26, { spread: 1.6 });
      await V.wait(240);
      V.setSpeed(spd());
    } else {
      await V.shatter(e.id, { hitstop: big ? 100 : 70, n: big ? 30 : 20, power: big ? 1.25 : 1, shake: big ? 9 : 6 });
    }
    if (!q) return;
    const name = q.warlord ? (q.boss ? 'Iron Warlord' : 'Warlord') : PP.PIECES[q.t].name;
    if (q.side === 'e') V.float(name + '!', x, y - 1.1, { color: '#ffe08a', size: q.warlord ? 0.5 : 0.36 });
    else V.float(name + ' lost', x, y - 1.1, { color: '#ff9c8a', stroke: '#3a0804' });
  }
  async function playRevive(e) {
    const v = V.view(e.id);
    if (!v) return;
    v.x = e.at.c + 0.5; v.y = e.at.r + BASE_Y; v.hp = e.hp;
    await V.wait(260);
    PP.sfx('warning');
    V.ring('fx.ring', v.x, v.y, 0.3, 1.8, 520);
    V.dust(v.x, v.y, 12, '150,60,40');
    await V.tween(400, k => { v.alpha = k; v.z = (1 - k) * 0.7; }, V.ease.outQ);
    v.z = 0;
    V.float('Rises again!', v.x, v.y - 1.6, { color: '#ffb38a', stroke: '#3a0804', size: 0.38 });
    V.shake(5, 200);
    updateHUD();
    tip('boss', 'He got back up! One more hit.');
    await V.wait(300);
  }
  const H = {
    capture: playCapture,
    revive: playRevive,
    async bounce(e) {
      await V.bump(e.id, e.to, async () => {
        PP.sfx('bounce');
        V.flash(e.target, 380);
        const tv = V.view(e.target);
        if (tv) {
          tv.shieldUp = false;
          V.ring('fx.ripple', tv.x, tv.y, 0.5, 1.9, 440);
          V.float('Blocked!', tv.x, tv.y - 1.2, { color: '#bfe2ff', stroke: '#0c2440' });
        }
        V.shake(4, 160);
        await V.wait(140);
      });
    },
    async camp(e) {
      PP.sfx('camp');
      const x = e.at.c + 0.5, y = e.at.r + 0.6;
      V.ring('fx.burst', x, y, 0.4, 2.8, 640);
      V.sparkles(x, y, 28, { spread: 1.3 });
      V.dust(x, y, 14);
      V.float('Camp taken!', x, y - 1.4, { color: '#ffe08a', size: 0.4 });
      V.dirtyGround();
      V.shake(5, 200);
      await V.wait(700);
      updateHUD();
    },
    async promote(e) {
      const v = V.view(e.id);
      if (!v) return;
      PP.sfx('promote');
      V.sparkles(v.x, v.y, 26, { spread: 1.2 });
      V.ring('fx.burst', v.x, v.y, 0.5, 2.3, 560);
      await V.morph(e.id, 'Q', v.side, { ms: 660 });
      V.float('Queen!', v.x, v.y - 1.5, { color: v.side === 'p' ? '#ffe08a' : '#ff9c8a', size: 0.44 });
      if (v.side === 'p') tip('promote', 'Your Pawn became a <b>Queen</b> for this battle!');
      await V.wait(250);
    },
    async charge(e) {
      const v = V.view(e.id);
      if (v) { V.float('Charge!', v.x, v.y - 1.4, { color: '#ffd772', size: 0.42 }); V.ring('fx.burst', v.x, v.y, 0.5, 2.2, 420); }
      for (const k of e.killed) { V.shatter(k.id, { hitstop: 40, n: 16 }); await V.wait(120); }
      await V.wait(260);
    },
    async banner(e) {
      if (!e.changed.length) return;
      PP.sfx('banner');
      const origins = st.pieces.filter(p => p.side === e.side).map(p => ({ c: p.c, r: p.r }));
      await V.bannerWave(e.changed, origins);
      updateHUD();
    },
    async join(e) {
      const v = V.view(e.id);
      if (!v) return;
      const mine = e.side === 'p';
      PP.sfx(mine ? 'join' : 'enemyJoin');
      V.ring('fx.ripple', v.x, v.y, 0.4, 1.9, 480);
      await V.morph(e.id, 'P', e.side, { ms: 560 });
      V.float(mine ? 'Joins you!' : 'Defects!', v.x, v.y - 1.15, mine ? { color: '#fff1a8' } : { color: '#ff9c8a', stroke: '#3a0804' });
      if (mine) {
        joinedIds.add(e.id);
        V.sparkles(v.x, v.y, 14);
        tip('join', 'A villager joined! Keep it alive to keep it.');
      }
      await V.wait(220);
    },
    async rallyGain() {
      // round 19 dropped the Rally bar; the Rally itself still announces when it comes
    },
    async rally(e) {
      PP.sfx('rally');
      const an = announce('Rally!', e.spawned.length ? `+${e.spawned.length} Pawns` : 'No room', 'rally', 1200);
      await V.wait(450);
      for (const id of e.spawned) {
        const p = PP.byId(st, id);
        if (p) { V.dropIn(p); await V.wait(170); }
      }
      await an;
      tip('rally', 'Free <b>Pawns</b> on your Banners.');
    },
    async recruit(e) {
      const p = PP.byId(st, e.id);
      if (!p) return;
      PP.sfx('drum');
      await V.dropIn(p, { ring: 'fx.ring' });
      V.float(pieceName(p), p.c + 0.5, p.r - 0.5, { size: 0.28, color: '#fff1c4' });
    },
    async spawn(e) {
      const p = PP.byId(st, e.id);
      if (!p) return;
      if (e.why === 'camp') {
        if (e.from) { V.dust(e.from.c + 0.5, e.from.r + 0.6, 10, '150,60,40'); V.ring('fx.ripple', e.from.c + 0.5, e.from.r + 0.6, 0.4, 1.6, 420); }
        PP.sfx('spawn');
        await V.popIn(p);
        V.float('Reinforcement', p.c + 0.5, p.r - 0.4, { size: 0.24, color: '#ffb0a0', stroke: '#3a0804' });
        await V.wait(260);
      } else {
        await V.dropIn(p);
        V.float('Rallying Cry!', p.c + 0.5, p.r - 0.4, { size: 0.26, color: '#fff1a8' });
      }
    },
    async volleyMark(e) {
      PP.sfx('volleyMark');
      for (const t of e.tiles) V.float('Aim!', t.c + 0.5, t.r + 0.3, { color: '#ff9c8a', stroke: '#3a0804', size: 0.32 });
      toast('Archers! Leave the red square.');
      tip('volley', 'Marked square gets hit. <b>Move away.</b>');
      await V.wait(600);
    },
    async volley(e) {
      PP.sfx('volley');
      const all = V.volleyArrows(e.hits.map(h => h.at));
      await V.wait(560);
      for (const h of e.hits) {
        if (h.piece) {
          const v = V.view(h.piece.id);
          const x = v ? v.x : h.at.c + 0.5, y = v ? v.y : h.at.r + BASE_Y;
          await V.shatter(h.piece.id, { hitstop: 60, n: 22 });
          V.float(PP.PIECES[h.piece.t].name + ' lost', x, y - 1.1, { color: '#ff9c8a', stroke: '#3a0804' });
        } else if (h.blocked) {
          PP.sfx('bounce');
          V.flash(h.blocked, 320);
          const v = V.view(h.blocked);
          if (v) { v.shieldUp = false; V.float('Blocked!', v.x, v.y - 1.2, { color: '#bfe2ff', stroke: '#0c2440' }); }
        } else {
          V.dust(h.at.c + 0.5, h.at.r + 0.6, 10);
          V.float('Missed!', h.at.c + 0.5, h.at.r + 0.2, { size: 0.28 });
        }
      }
      await all;
    }
  };

  // ---------------- end of battle ----------------
  async function endBattle() {
    const my = bid;
    busy = true;
    const o = st.over;
    mode = 'over';
    sel = null; V.setMarks({}); V.setThreats(new Set());
    renderTray(); renderInfo();
    $('phase').classList.add('hide');
    hideAdvisor(true);
    await V.wait(250);
    if (o.win) {
      PP.sfx('victory');
      for (const p of st.pieces) if (p.side === 'p') V.sparkles(p.c + 0.5, p.r + BASE_Y, 5);
      await announce('Victory!', o.reason, 'win', 1700);
    } else {
      PP.sfx('defeat');
      await announce(o.reason === 'Out of turns' ? 'Out of Time' : 'Defeat', o.reason === 'Out of turns' ? 'The hourglass ran out' : o.reason, 'lose', 1700);
    }
    if (my !== bid) return;
    showResults(settle(o));
  }
  function settle(o) {
    const tiles = PP.bannerTiles(st);
    const turn = Math.min(st.turn, st.limit);
    const got = [!!o.win, !!o.win && st.turn <= lv.par, !!o.win && tiles >= lv.bannerGoal];
    const n = got.filter(Boolean).length;
    const grain = o.win ? 3 + 2 * n + Math.floor(tiles / 5) : 2;
    const prev = save.stars[lv.id] || [false, false, false];
    const newStars = got.filter((g, i) => g && !prev[i]).length;
    save.stars[lv.id] = prev.map((b, i) => b || got[i]);
    const first = !!o.win && !save.cleared[lv.id];
    let recruits = 0;
    if (o.win) {
      save.cleared[lv.id] = true;
      save.unlocked = Math.max(save.unlocked, Math.min(LV.length, lvIdx + 2));
      const alive = st.pieces.filter(p => p.side === 'p' && joinedIds.has(p.id)).length;
      recruits = Math.max(0, Math.min(alive, ARMY_CAP - save.army.length));
      for (let i = 0; i < recruits; i++) save.army.push({ uid: save.nextUid++, type: 'P', traits: [], fresh: true });
    } else save.losses++;
    save.grain += grain;
    save.battles++;
    save.placements[lv.id] = placement;
    writeSave();
    return { win: !!o.win, reason: o.reason, got, newStars, grain, tiles, recruits, first, turn };
  }
  function showResults(R) {
    const goals = ['Win', `By turn ${lv.par}`, `${lv.bannerGoal} Banners`];
    const late = R.reason === 'Out of turns';
    const foe = lv.objective === 'camps' ? 'Red Camps' : lv.boss ? 'Iron Warlord' : 'Warlord';
    const fp = lv.enemies.find(e => e.warlord) || lv.enemies[0];
    const m = modal(`<div class="res${R.win ? '' : ' lose'}">
      <div class="ban r"><i class="o"><img src="${pieceSrc('e', fp.t, fp.boss)}" alt=""></i><div><h4>${foe}</h4><p>${lv.chapterLabel} ${lv.name}</p></div></div>
      <h1>${R.win ? 'Victory!' : late ? 'Out of Time' : 'Defeat'}</h1>
      <div class="rs-stars">${goals.map((g, i) => `<div class="rs-star" data-i="${i}"><div class="st">${ic('ic.star0')}${ic('ic.star', 'on')}</div><small>${g}</small></div>`).join('')}</div>
      <div class="ban g"><i class="o"><img src="${pieceSrc('p', 'K')}" alt=""></i><div><h4>Your Army</h4><p>${R.win ? `Won on turn ${R.turn}` : late ? 'Out of turns' : 'Your King fell'}</p></div>${R.newStars ? `<div class="gain">+${R.newStars}${ic('ic.star')}</div>` : ''}</div>
      <div class="rw-row" id="rs-rw"></div>
      <div class="m-buttons wait" id="rs-btns">${R.win
        ? '<button class="seal" id="rs-go" data-auto><b>Continue</b></button>'
        : '<button class="ribbon-btn" id="rs-army" data-auto>Army</button><button class="seal" id="rs-retry"><b>Retry</b></button>'}</div>
    </div>`);
    const reward = (img, val) => { const el = $('rs-rw'); if (el) el.insertAdjacentHTML('beforeend', `<div class="rw"><i>${img}</i><b>${val}</b></div>`); };
    let t = 380;
    R.got.forEach((g, i) => {
      if (!g) return;
      setTimeout(() => { const s = m.querySelector(`.rs-star[data-i="${i}"]`); if (s) s.classList.add('got'); PP.sfx('star', i); setTimeout(() => PP.sfx('stamp'), 220); }, t);
      t += 460;
    });
    setTimeout(() => { reward(ic('ic.grain'), '+<span id="rs-g">0</span>'); const g = $('rs-g'); if (g) countUp(g, R.grain, 600); }, t);
    t += 640;
    if (R.first) { setTimeout(() => { reward(ic('ui.hammer'), '+1'); PP.sfx('stamp'); }, t); t += 300; }
    if (R.recruits) { setTimeout(() => { reward(`<img src="${pieceSrc('p', 'P')}" alt="">`, `+${R.recruits}`); PP.sfx('join'); }, t); t += 300; }
    setTimeout(() => { const b = $('rs-btns'); if (b) b.classList.remove('wait'); }, t);
    const go = $('rs-go'), retry = $('rs-retry'), army = $('rs-army');
    if (go) go.onclick = () => {
      closeModal();
      // on to the next unbeaten level; with all beaten, stay on the one just played
      const home = () => goHome(LV.every(l => save.cleared[l.id]) ? lvIdx : undefined);
      const after = () => { if (lvIdx === LV.length - 1 && R.first) chapterComplete(home); else home(); };
      if (R.first) buildingChoice(after); else after();
    };
    if (retry) retry.onclick = () => openBattle(lvIdx);
    if (army) army.onclick = () => goArmy();
  }

  let lastBuilt = null;
  function buildingChoice(done) {
    const pool = Object.keys(PP.BUILDINGS).filter(k => !save.buildings.includes(k));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const opts = pool.slice(0, 3);
    if (!opts.length) { done(); return; }
    const m = modal(`<div class="mpanel"><h2>Pick a building</h2>
      <div class="bcards">${opts.map((k, i) => `<button class="bcard" data-b="${k}"${i === 0 ? ' data-auto' : ''}><div class="bm">${ic('ic.' + PP.BUILDINGS[k].icon)}</div><div><b>${PP.BUILDINGS[k].name}</b><span>${PP.BUILDINGS[k].text}</span></div></button>`).join('')}</div></div>`);
    let picked = false;
    m.querySelectorAll('.bcard').forEach(b => {
      b.onclick = () => {
        if (picked) return;
        picked = true;
        b.classList.add('chosen');
        m.querySelectorAll('.bcard').forEach(o => { if (o !== b) o.classList.add('out'); });
        PP.sfx('stamp'); PP.sfx('camp');
        applyBuilding(b.dataset.b);
        setTimeout(() => { closeModal(); done(); }, 950);
      };
    });
  }
  function applyBuilding(k) {
    save.buildings.push(k);
    if (k === 'barracks') save.deploySlots = Math.min(5, save.deploySlots + 1);
    if (k === 'shrine') save.traitBonus += 0.25;
    if (k === 'granary') save.grain += 4;
    if (k === 'tent' && save.army.length < ARMY_CAP) save.army.push({ uid: save.nextUid++, type: 'P', traits: [], fresh: true });
    if (k === 'tower') save.rallyRate = 1.25;
    lastBuilt = k;
    writeSave();
  }
  function chapterComplete(done) {
    PP.sfx('victory');
    modal(`<div class="mpanel cc">${ic('ic.crown', 'cc-crown')}<h2>Chapter Complete!</h2>
      <div class="cc-army">${armySorted().map(u => `<img src="${unitSrc(u.type, u.officer)}" alt="">`).join('')}</div>
      <div class="m-buttons"><button class="seal" id="cc-go" data-auto><b>Continue</b></button></div></div>`);
    $('cc-go').onclick = () => { closeModal(); done(); };
  }

  function leaveBattle() {
    bid++;
    busy = false; mode = 'none'; st = null;
    V.setSpeed(spd());
    V.clearFx();
    closeModal();
    goHome(lvIdx);
  }

  // =====================================================================
  //                          BATTLE TAB (HOME)
  // =====================================================================
  let homeIdx = 0;
  const totalStars = () => LV.reduce((n, l) => n + (save.stars[l.id] || []).filter(Boolean).length, 0);
  function nextLevel() { const n = LV.findIndex(l => !save.cleared[l.id]); return n < 0 ? 0 : n; }
  function goHome(i) {
    closeModal();
    mode = 'home';
    homeIdx = i != null ? i : nextLevel();
    show('home');
    renderHome();
  }
  function renderHome() {
    const l = LV[homeIdx];
    const s = save.stars[l.id] || [false, false, false];
    const sc = $('scr-home');
    sc.style.setProperty('--fog-t', HOME_FOG[homeIdx][0]);
    sc.style.setProperty('--fog-b', HOME_FOG[homeIdx][1]);
    $('home-scene').style.backgroundImage = `url(${src('bg.home.' + (homeIdx + 1))})`;
    $('home-grain').textContent = save.grain;
    $('home-stars').textContent = totalStars();
    $('home-name').innerHTML = `<i>${l.chapterLabel}</i>${l.name}`;
    $('home-boss').hidden = !l.boss;
    $('home-obj').textContent = l.objectiveText;
    $('home-got').innerHTML = s.map(g => ic(g ? 'ic.star' : 'ic.star0')).join('');
    const others = l.enemies.filter(e => !e.warlord).length;
    const foe = l.objective === 'camps' ? `${l.camps.length} Camps + ${others}` : `${l.boss ? 'Iron Warlord' : 'Warlord'} + ${others}`;
    $('home-panel').innerHTML = `<div class="goals">
        <div class="goal foe">${foe}</div>
        <div class="goal${s[0] ? ' got' : ''}">${ic('ic.hourglass')}Win in ${l.limit} turns</div>
      </div>
      <div class="drops"><h3>Drops</h3>${dropsHTML(l)}</div>`;
  }
  // what a win pays: grain every time, a building the first time
  function dropsHTML(l) {
    return `<div class="drop"><i>${ic('ic.grain')}</i><b>5+</b></div>`
      + (save.cleared[l.id] ? '' : `<div class="drop"><i>${ic('ui.hammer')}</i><b>1st</b></div>`);
  }

  // =====================================================================
  //                                 MAP
  // =====================================================================
  function goMap() {
    closeModal();
    mode = 'map';
    show('map');
    renderMap();
  }
  function renderMap() {
    $('map-stars').textContent = totalStars();
    $('map-grain').textContent = save.grain;
    $('map-go-t').textContent = LV[homeIdx].boss ? 'Boss!' : 'Battle!';
    $('map-go-lv').textContent = LV[homeIdx].chapterLabel;
    $('map-drops').innerHTML = `<h3>Boss Drops</h3><div class="drops">${dropsHTML(LV.find(l => l.boss))}</div>`;
    $('map-nodes').innerHTML = LV.map((l, i) => {
      const locked = i + 1 > save.unlocked;
      const on = i === homeIdx;
      const s = save.stars[l.id] || [false, false, false];
      return `<button class="node${locked ? ' locked' : ''}${on ? ' sel' : ''}" data-i="${i}" style="left:${NODE_POS[i][0]}%;top:${NODE_POS[i][1]}%">
        <div class="stn">${l.chapterLabel}</div>${locked ? ic('ic.lock', 'lk') : ''}${on ? `<img class="kg" src="${pieceSrc('p', 'K')}" alt="">` : ''}
        <div class="nst${on ? ' pl' : ''}">${s.map(g => ic(g ? 'ic.star' : 'ic.star0')).join('')}</div><div class="tag">${l.name}</div></button>`;
    }).join('');
  }

  // =====================================================================
  //                             ARMY TAB
  // =====================================================================
  const promotable = u => (PP.PROMOTE[u.type] || []).some(o => save.grain >= o.cost);
  function anyPromotable() { return save.army.some(promotable); }
  function goArmy() {
    closeModal();
    mode = 'army';
    show('army');
    renderArmy();
  }
  function troopName(u) { return offKey(u.type, u.officer) ? PP.OFFICERS[u.officer].name : PP.PIECES[u.type].name; }
  function renderArmy() {
    $('army-grain').textContent = save.grain;
    $('army-count').textContent = save.army.length;
    $('army-cap').textContent = '/' + ARMY_CAP;
    const list = save.army.slice().sort((a, b) => (b.type === 'K') - (a.type === 'K') || PP.PIECES[b.type].value - PP.PIECES[a.type].value || b.traits.length - a.traits.length || a.uid - b.uid);
    const cards = list.map(u => {
      const opts = PP.PROMOTE[u.type] || [];
      const cost = opts.length ? Math.min(...opts.map(o => o.cost)) : null;
      const chip = cost == null ? '' : `<span class="pb${save.grain >= cost ? ' go' : ''}">${ic('ic.grain')}${cost}</span>`;
      return `<button class="ucard${offKey(u.type, u.officer) ? ' hero' : ''}${u.fresh ? ' new' : ''}" data-uid="${u.uid}"><span class="art"><img class="pc" src="${unitSrc(u.type, u.officer)}" alt="">${trs(u.traits)}<span class="band">${troopName(u)}</span></span>${chip}</button>`;
    });
    if (save.army.length < ARMY_CAP) cards.push(`<button class="empt${save.grain < HIRE_COST ? ' off' : ''}" id="btn-hire"><b>+</b>Hire<span>${ic('ic.grain')}${HIRE_COST}</span></button>`);
    $('army').innerHTML = cards.join('');
    const can = anyPromotable();
    $('army-hint').textContent = can ? 'Tap a troop to promote' : '';
    $('tab-army-bd').hidden = !can;
    let any = false;
    for (const u of save.army) if (u.fresh) { delete u.fresh; any = true; }
    if (any) writeSave();
  }

  // where a piece can go, drawn on a small 5x5 board around it
  function moveMarks(t) {
    const d = new Set(), x = new Set();
    const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
    const add = (set, c, r) => { if (c >= 0 && c < 5 && r >= 0 && r < 5) set.add(c + ',' + r); };
    const slide = dirs => dirs.forEach(([a, b]) => { for (let k = 1; k < 3; k++) add(d, 2 + a * k, 2 + b * k); });
    if (t === 'K') ORTH.concat(DIAG).forEach(([a, b]) => add(d, 2 + a, 2 + b));
    if (t === 'N') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => add(d, 2 + a, 2 + b));
    if (t === 'P') { ORTH.forEach(([a, b]) => add(d, 2 + a, 2 + b)); add(x, 1, 1); add(x, 3, 1); }
    if (t === 'R' || t === 'Q') slide(ORTH);
    if (t === 'B' || t === 'Q') slide(DIAG);
    return { d, x };
  }
  function miniBoard(t) {
    const { d, x } = moveMarks(t);
    let h = '';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const k = c + ',' + r;
      h += `<i class="${d.has(k) ? 'd' : x.has(k) ? 'x' : ''}">${c === 2 && r === 2 ? `<img src="${pieceSrc('p', t)}" alt="">` : ''}</i>`;
    }
    return `<div class="mboard">${h}</div>`;
  }
  let pmUid = null, pmPick = null;
  function pmHTML() {
    const u = save.army.find(a => a.uid === pmUid);
    const opts = PP.PROMOTE[u.type] || [];
    const pick = opts.find(o => o.to === pmPick);
    const traits = u.traits.length ? `<div class="pm-trs">${u.traits.map(t => `<span>${ic('ic.' + PP.TRAITS[t].icon)}${PP.TRAITS[t].name}</span>`).join('')}</div>` : '';
    const head = `<button class="chip close m-x" data-pm="x" aria-label="Close"></button><img class="pm-pc" src="${unitSrc(u.type, u.officer)}" alt=""><h2>${troopName(u)}</h2>${traits}`;
    if (!pick) return `${head}${miniBoard(u.type)}<div class="pm-move">${SHORT[u.type]}</div>`;
    const can = save.grain >= pick.cost;
    return `${head}<div class="pm-to">Promote to <b>${PP.PIECES[pick.to].name}</b></div>
      ${miniBoard(pick.to)}
      <div class="opts">${opts.map(o => `<button class="opt${o.to === pick.to ? ' on' : ''}${save.grain < o.cost ? ' no' : ''}" data-to="${o.to}">${PP.PIECES[o.to].name} ${ic('ic.grain')}${o.cost}</button>`).join('')}</div>
      <div class="pm-ch">Bonus trait ${Math.round(traitChance() * 100)}%</div>
      <button class="ribbon-btn${can ? '' : ' off'}" id="btn-promote"${can ? ' data-auto' : ''}>Promote</button>`;
  }
  function openPromote(uid) {
    const u = save.army.find(a => a.uid === uid);
    if (!u) return;
    const opts = PP.PROMOTE[u.type] || [];
    pmUid = uid;
    pmPick = opts.length ? (opts.find(o => save.grain >= o.cost) || opts[0]).to : null;
    modal(`<div class="mpanel pm" id="pm">${pmHTML()}</div>`, { dismiss: true });
  }
  function promoteNow() {
    const u = save.army.find(a => a.uid === pmUid);
    if (!u) return;
    const o = (PP.PROMOTE[u.type] || []).find(x => x.to === pmPick);
    if (!o) return;
    if (save.grain < o.cost) { toast(`Need ${o.cost} Grain`); PP.sfx('warning'); return; }
    save.grain -= o.cost;
    const from = u.type;
    u.type = o.to;
    const pool = Object.keys(PP.TRAITS).filter(t => !u.traits.includes(t));
    const gained = Math.random() < traitChance() && pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (gained) u.traits.push(gained);
    writeSave();
    promoteResult(from, u, gained);
  }
  function promoteResult(from, u, gained) {
    const T = gained && PP.TRAITS[gained];
    modal(`<div class="pr" id="pr">
      <h1 class="pr-h">${PP.PIECES[u.type].name}!</h1>
      <div class="pr-pill">${PP.PIECES[from].name} &#8594; ${PP.PIECES[u.type].name}</div>
      <div class="pr-stage"><img class="pr-burst" id="pr-burst" src="${src('fx.burst')}" alt=""><img id="pr-from" src="${unitSrc(from, u.officer)}" alt=""><img id="pr-to" src="${unitSrc(u.type, u.officer)}" alt="" style="opacity:0"></div>
      <div class="panel pr-rows" id="pr-rows">
        <div><span>Moves</span>${SHORT[u.type]}</div>
        <div><span>Bonus trait</span>${T ? `<div><b>${ic('ic.' + T.icon)}${T.name}</b><br>${T.text}</div>` : 'None'}</div>
      </div>
      <button class="pr-ok" id="pr-ok" data-auto>Tap to continue</button>
    </div>`);
    const fromEl = $('pr-from'), toEl = $('pr-to'), burst = $('pr-burst');
    PP.sfx('promote');
    fromEl.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.08) translateY(-6px)', filter: 'brightness(1.8)' }, { transform: 'scale(1.12) translateY(-8px)', filter: 'brightness(3)' }], { duration: 700, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => {
      if (!$('pr')) return;
      PP.sfx('stamp');
      burst.animate([{ opacity: 0, transform: 'scale(.3) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(40deg)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.5) rotate(90deg)' }], { duration: 900, easing: 'ease-out' });
      fromEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      toEl.animate([{ opacity: 0, transform: 'scale(1.35)', filter: 'brightness(3)' }, { opacity: 1, transform: 'scale(.95)', filter: 'brightness(1.4)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
    }, 700);
    let ready = false;
    setTimeout(() => {
      if (!$('pr')) return;
      ready = true;
      $('pr-rows').classList.add('on');
      $('pr-ok').classList.add('on');
      if (gained) { PP.sfx('star', 2); PP.sfx('join'); }
    }, 1150);
    $('pr').onclick = () => { if (!ready) return; PP.sfx('tap'); closeModal(); renderArmy(); };
  }
  function hire() {
    if (save.army.length >= ARMY_CAP) { toast('Army full'); return; }
    if (save.grain < HIRE_COST) { toast(`Need ${HIRE_COST} Grain`); PP.sfx('warning'); return; }
    save.grain -= HIRE_COST;
    save.army.push({ uid: save.nextUid++, type: 'P', traits: [], fresh: true });
    writeSave();
    PP.sfx('drum');
    renderArmy();
  }

  // =====================================================================
  //                             CAMP TAB
  // =====================================================================
  let campB = null;
  function goCamp() {
    closeModal();
    mode = 'camp';
    show('camp');
    if (lastBuilt || !campB) campB = lastBuilt || save.buildings[save.buildings.length - 1] || Object.keys(PP.BUILDINGS)[0];
    renderCamp();
  }
  function renderCamp() {
    const keys = Object.keys(PP.BUILDINGS);
    $('camp-stars').textContent = totalStars();
    $('camp-built').textContent = save.buildings.length;
    $('camp-total').textContent = '/' + keys.length;
    $('camp-builds').innerHTML = keys.map(k => {
      const on = save.buildings.includes(k);
      return `<button class="bld${on ? '' : ' off'}${k === campB ? ' sel' : ''}${k === lastBuilt ? ' new' : ''}" data-b="${k}" style="left:${BPOS[k][0]}%;top:${BPOS[k][1]}%"><span>${on ? '' : ic('ic.lock')}${PP.BUILDINGS[k].name}</span></button>`;
    }).join('');
    if (lastBuilt) { PP.sfx('camp'); lastBuilt = null; }
    const B = PP.BUILDINGS[campB], on = save.buildings.includes(campB);
    $('camp-panel').innerHTML = `<div class="bm${on ? '' : ' off'}">${ic('ic.' + B.icon)}</div><div class="cp-txt"><b>${B.name}</b><p>${B.text}</p><small class="${on ? '' : 'off'}">${on ? 'Built' : 'Clear a new battle to build'}</small></div>`;
  }

  // =====================================================================
  //                              SETTINGS
  // =====================================================================
  function settings() {
    const s = save.settings;
    const seg = (key, opts) => `<div class="seg" data-k="${key}">${opts.map(([v, label]) => `<button data-v="${v}" class="${String(s[key]) === String(v) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
    const inBattle = screen === 'battle' && st;
    const m = modal(`<div class="mpanel"><button class="chip close m-x" data-x="close" aria-label="Close"></button><h2>Settings</h2>
      <div class="set-row">Sound${seg('sound', [[true, 'On'], [false, 'Off']])}</div>
      <div class="set-row">Speed${seg('speed', [[1, 'Normal'], [1.6, 'Fast']])}</div>
      <div class="set-row">Enemy${seg('ai', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']])}</div>
      <div class="set-row">Tips${seg('hints', [[true, 'On'], [false, 'Off']])}</div>
      <div class="set-acts">${inBattle && canSkip() ? '<button data-x="skip">Skip move</button>' : ''}${inBattle ? '<button data-x="leave">Leave battle</button>' : ''}<button data-x="tips">Show tips again</button><button data-x="unlock">Unlock all</button><button data-x="reset">Reset</button></div></div>`, { dismiss: true });
    m.querySelectorAll('.seg button').forEach(b => {
      b.onclick = () => {
        const k = b.parentNode.dataset.k;
        let v = b.dataset.v;
        v = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v;
        s[k] = v;
        b.parentNode.querySelectorAll('button').forEach(o => o.classList.toggle('on', o === b));
        applySettings();
        if (k === 'ai' && st && lv) st.aiNoise = lv.ai.noise * AI_MUL[v];
        writeSave();
        PP.sfx('tap');
      };
    });
    let resetArmed = false;
    m.querySelectorAll('[data-x]').forEach(b => {
      b.onclick = () => {
        const x = b.dataset.x;
        if (x === 'close') closeModal();
        if (x === 'leave') leaveBattle();
        if (x === 'skip') { closeModal(); skipMove(); }
        if (x === 'tips') { save.tipsSeen = {}; writeSave(); b.textContent = 'Tips reset'; }
        if (x === 'unlock') { save.unlocked = LV.length; save.grain += 30; writeSave(); b.textContent = '+30 Grain'; if (screen === 'map') renderMap(); if (screen === 'home') renderHome(); if (screen === 'army') renderArmy(); }
        if (x === 'reset') {
          if (!resetArmed) { resetArmed = true; b.textContent = 'Tap again to erase'; return; }
          const keep = save.settings;
          save = freshSave(); save.settings = keep; writeSave();
          closeModal(); bid++; st = null; mode = 'none'; goHome();
        }
      };
    });
  }
  function applySettings() {
    const s = save.settings;
    PP.setSound(s.sound);
    V.setSpeed(s.speed);
    V.setTilt(s.tilt);
  }

  // =====================================================================
  //                            INPUT WIRING
  // =====================================================================
  function wire() {
    // Android Chrome opens its image menu on a long press of any <img>; touch-callout does not stop it
    document.addEventListener('contextmenu', e => e.preventDefault());
    const cv = $('board');
    window.addEventListener('resize', fitTray);
    let down = null, lpT = 0;
    const LONG_MS = 450;
    // a tap selects or moves; pressing and holding opens the info bubble instead
    cv.addEventListener('pointerdown', e => {
      hideInfo();
      down = { x: e.clientX, y: e.clientY, lp: false };
      clearTimeout(lpT);
      lpT = setTimeout(() => {
        if (!down) return;
        const r = cv.getBoundingClientRect();
        down.lp = longPress(down.x - r.left, down.y - r.top);
      }, LONG_MS);
    });
    cv.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 16) clearTimeout(lpT); });
    cv.addEventListener('pointercancel', () => { clearTimeout(lpT); down = null; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerup', e => {
      clearTimeout(lpT);
      if (!down) return;
      const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), lp = down.lp;
      down = null;
      if (d > 16 || lp) return;
      const r = cv.getBoundingClientRect();
      boardTap(e.clientX - r.left, e.clientY - r.top);
    });
    $('tray').addEventListener('click', e => {
      const b = e.target.closest('.slot');
      if (!b) return;
      if (mode === 'deploy') deploySlotTap(+b.dataset.uid);
      else if (b.dataset.i != null) reserveTap(+b.dataset.i);
    });
    $('btn-battle').addEventListener('click', beginBattle);
    $('hud-pill').addEventListener('click', () => {
      if (!lv) return;
      PP.sfx('tap');
      tip('obj', `<b>${lv.objectiveText}</b><br>Stars: win, by turn ${lv.par}, ${lv.bannerGoal} Banners`, true);
    });
    $('app').addEventListener('pointerdown', () => { if (tipOn) hideAdvisor(); });
    $('home-go').addEventListener('click', () => { PP.sfx('drum'); openBattle(homeIdx); });
    $('map-go').addEventListener('click', () => { PP.sfx('drum'); openBattle(homeIdx); });
    $('map-nodes').addEventListener('click', e => {
      const n = e.target.closest('.node');
      if (!n) return;
      const i = +n.dataset.i;
      if (i + 1 > save.unlocked) { toast(`Win ${LV[i - 1].name} first`); PP.sfx('warning'); return; }
      PP.sfx('select');
      goHome(i);
    });
    $('army').addEventListener('click', e => {
      if (e.target.closest('#btn-hire')) { hire(); return; }
      const b = e.target.closest('.ucard');
      if (!b) return;
      PP.sfx('select');
      openPromote(+b.dataset.uid);
    });
    $('camp-builds').addEventListener('click', e => {
      const b = e.target.closest('.bld');
      if (!b) return;
      campB = b.dataset.b;
      PP.sfx('tap');
      renderCamp();
    });
    $('tabs').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (!b || b.dataset.tab === screen) return;
      PP.sfx('tap');
      if (b.dataset.tab === 'home') goHome(homeIdx);
      if (b.dataset.tab === 'army') goArmy();
      if (b.dataset.tab === 'camp') goCamp();
    });
    $('modal').addEventListener('click', e => {
      if (e.target === $('modal') && modalOpts.dismiss) { closeModal(); return; }
      const pm = e.target.closest('#pm');
      if (!pm) return;
      if (e.target.closest('[data-pm="x"]')) { PP.sfx('deselect'); closeModal(); return; }
      if (e.target.closest('#btn-promote')) { promoteNow(); return; }
      const o = e.target.closest('.opt[data-to]');
      if (o) { pmPick = o.dataset.to; PP.sfx('select'); pm.innerHTML = pmHTML(); }
    });
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'settings') settings();
      if (act === 'home') { PP.sfx('tap'); goHome(homeIdx); }
      if (act === 'map') { PP.sfx('tap'); goMap(); }
      if (act === 'camp') { PP.sfx('tap'); goCamp(); }
    });
    document.addEventListener('pointerdown', () => PP.audioUnlock(), { once: true });
  }

  // =====================================================================
  //                      AUTOPLAY (testing) + DEBUG
  // =====================================================================
  let autoBusy = false;
  function visibleEl(el) { return el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden' && !el.disabled; }
  async function autoPlayer() {
    const my = bid;
    if (st.reserve.length && !st.recruited) {
      const sq = PP.recruitSquares(st).sort((a, b) => a.r - b.r);
      if (sq.length) {
        let bi = 0;
        st.reserve.forEach((x, i) => { if (PP.PIECES[x.t].value > PP.PIECES[st.reserve[bi].t].value) bi = i; });
        reserveTap(bi);
        await V.wait(350);
        if (my !== bid) return;
        await doRecruit(bi, sq[0].c, sq[0].r);
        await V.wait(250);
      }
    }
    if (my !== bid || busy || st.phase !== 'player') return;
    const mv = PP.bestMove(st, 'p', 2, 0.3, st.rng);
    if (!mv) { skipMove(); return; }
    selectPiece(PP.byId(st, mv.id));
    await V.wait(420);
    if (my !== bid) return;
    await doMove(mv.id, mv.c, mv.r);
  }
  function autoTick() {
    if (autoBusy || screen === 'load' || window.__hold) return;
    if (modalOpen()) {
      const b = Array.from($('modal').querySelectorAll('[data-auto]')).find(visibleEl);
      if (b) b.click();
      return;
    }
    if (tipOn) { hideAdvisor(); return; }
    if (screen === 'home') {
      if (LV.every(l => save.cleared[l.id])) { window.__autoDone = true; return; }
      if (anyPromotable()) { goArmy(); return; }
      homeIdx = nextLevel();
      $('home-go').click();
      return;
    }
    if (screen === 'army') {
      const u = armySorted().reverse().find(promotable);
      if (!u) { goHome(homeIdx); return; }
      openPromote(u.uid);
      pmPick = PP.PROMOTE[u.type].filter(o => save.grain >= o.cost).pop().to;
      $('pm').innerHTML = pmHTML();
      return;
    }
    if (screen === 'map' || screen === 'camp') { goHome(homeIdx); return; }
    if (screen === 'battle' && st) {
      if (mode === 'deploy' && !busy) { beginBattle(); return; }
      if (mode === 'battle' && !busy && st.phase === 'player' && !st.over) {
        autoBusy = true;
        autoPlayer().catch(e => console.error(e)).finally(() => { autoBusy = false; });
      }
    }
  }

  window.__game = {
    get st() { return st; }, get save() { return save; }, get mode() { return mode; }, get screen() { return screen; }, get busy() { return busy; },
    open: openBattle, home: goHome, army: goArmy, camp: goCamp, map: goMap, settings,
    win() { if (st && mode === 'battle' && !busy) { st.over = { win: true, reason: 'Debug win' }; endBattle(); } },
    lose() { if (st && mode === 'battle' && !busy) { st.over = { win: false, reason: 'Out of turns' }; endBattle(); } },
    grain(n) { save.grain += n; writeSave(); }
  };

  // =====================================================================
  //                                BOOT
  // =====================================================================
  async function boot() {
    loadSave();
    if (QS.has('grain')) { save.grain += +QS.get('grain') || 0; writeSave(); }
    if (QS.has('ai')) save.settings.ai = QS.get('ai');
    if (QS.has('fast')) save.settings.speed = +QS.get('fast') || 2;
    if (QS.has('nohints')) save.settings.hints = false;
    V.init($('board'), $('board-wrap'));
    applySettings();
    wire();
    const fonts = document.fonts ? Promise.all([
      document.fonts.load('900 20px Cinzel'), document.fonts.load('700 20px Cinzel'),
      document.fonts.load('600 20px Alegreya'), document.fonts.load('italic 600 20px Alegreya')
    ]).catch(() => {}) : Promise.resolve();
    await loadAssets(k => { $('load-fill').style.width = Math.round(k * 100) + '%'; });
    await fonts;
    fillIcons();
    homeIdx = nextLevel();
    const go = QS.get('go');
    if (go === 'camp') goCamp();
    else if (go === 'army') goArmy();
    else if (go === 'map') goMap();
    else if (go && /^b[123]$/.test(go)) { save.unlocked = Math.max(save.unlocked, +go[1]); openBattle(+go[1] - 1); }
    else goHome();
    if (AUTO) setInterval(autoTick, +(QS.get('tick') || 700));
  }
  boot();
})(window.PP);
