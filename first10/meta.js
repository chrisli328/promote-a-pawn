(function (g) {
  const META = {
    wide: { m14: 'm12r', m31: 'm26r' },
    open: { tasks: 9, shop: 11, pass: 13, elite: 16, endless: 21, night: 31 },
    tasks: [['in', 'Log in', 1], ['win', 'Win 3 battles', 3], ['pull', 'Recruit once', 1], ['pat', 'Collect patrol', 1], ['vid', 'Watch 3 videos', 3]],
    box: [[20, 'gold', 200], [40, 'gem', 20], [60, 'gold', 300], [80, 'gem', 30], [100, 'gem', 50]],
    week: [['gold', 300], ['gem', 20], ['gold', 500], ['gem', 30], ['gold', 700], ['gem', 50], ['gem', 400]],
    patrol: { rate: [100, 2], cap: 8, cap2: 24, fast: 8, start: 1 },
    video: { max: 20, pull: 5, box: [[3, 50], [7, 50], [11, 50], [16, 50], [20, 50]] },
    first: { usd: 0, c: 'N', k: 5, gold: 4000 },
    cards: [
      { id: 'a', t: 'Healer card', k: 'Heal 2× faster', usd: 0, now: 500, day: 20, days: 30, skip: 5 },
      { id: 'b', t: 'Patrol card', k: 'Patrol holds 24 h', usd: 0, now: 1000, day: 50, days: 30, skip: 10 },
      { id: 'c', t: 'Forever card', k: 'Yours forever', usd: 0, now: 4000, day: 100, days: 0, skip: 20 }
    ],
    gems: [[70, 0], [350, 0], [1050, 0], [2100, 0], [3500, 0], [7000, 0]],
    gold: [[500, 0], [5000, 0], [50000, 0]],
    pass: { usd: 0, per: 2, steps: 50, free: 50, paid: 200 },
    hard: { n: 30, from: 10, e: { gem: 10, k: 3, bossGem: 100, bossK: 15, gold: 0 }, x: { gem: 20, k: 5, bossGem: 200, bossK: 15, gold: 0 } },
    endless: { per: 1, gold: 100, gem: 10, back: 2, near: 3, wave: [5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39] }
  };
  const UP = { footman: 'pikeman', pikeman: 'guard', lighthorse: 'heavyhorse', heavyhorse: 'elephant', monk: 'priest', priest: 'archbishop', tower: 'siege', siege: 'chariot', queen: 'warqueen' };
  META.up = (u, k) => { while (k-- > 0) u = UP[u] || u; return u; };
  if (typeof module !== 'undefined') module.exports = META; else g.META = META;
})(typeof window !== 'undefined' ? window : globalThis);
for (const k in META.open) META.open[k] = 99;
