// Promote a Pawn — static game data (pieces, traits, buildings, levels).
window.PP = window.PP || {};
(function (PP) {
  PP.COLS = 6;
  PP.ROWS = 8;

  PP.PIECES = {
    K: { name: 'King', value: 100, how: 'Steps 1 square in any direction. Lose him and you lose the battle.' },
    Q: { name: 'Queen', value: 9, how: 'Slides any distance in any straight line. Stops at mountains and walls.' },
    R: { name: 'Rook', value: 5, how: 'Slides any distance up, down, left or right. Stops at mountains and walls.' },
    B: { name: 'Bishop', value: 3, how: 'Slides any distance diagonally. Stops at mountains and walls.' },
    N: { name: 'Knight', value: 3, how: 'Jumps in an L. Leaps over mountains, walls and pieces.' },
    P: { name: 'Pawn', value: 1, how: 'Steps 1 square up, down or sideways. Captures 1 diagonally forward. Reaching the far edge makes it a Queen.' }
  };

  PP.TRAITS = {
    charge: { name: 'Charge', icon: 'swords', text: 'Shatters Pawns next to it after moving' },
    shield: { name: 'Shield', icon: 'shield', text: 'Blocks the first capture' },
    bearer: { name: 'Banner Bearer', icon: 'flag', text: 'Banners rise 2 at a time' },
    cry: { name: 'Rallying Cry', icon: 'horn', text: 'Recruit brings a free Pawn' }
  };

  PP.BUILDINGS = {
    barracks: { name: 'Barracks', icon: 'swords', text: '+1 start slot' },
    shrine: { name: 'Shrine', icon: 'star', text: '+25% trait chance' },
    granary: { name: 'Granary', icon: 'grain', text: '+4 Grain' },
    tent: { name: 'Recruit Tent', icon: 'flag', text: '+1 Pawn' },
    tower: { name: 'Watchtower', icon: 'horn', text: 'Rally 25% faster' }
  };

  PP.PROMOTE = {
    P: [{ to: 'N', cost: 4 }, { to: 'B', cost: 4 }, { to: 'R', cost: 5 }],
    N: [{ to: 'Q', cost: 8 }],
    B: [{ to: 'Q', cost: 8 }],
    R: [{ to: 'Q', cost: 8 }],
    Q: [],
    K: []
  };

  // Map legend: . ground, M mountain, W wall, C enemy camp, g grass (deco), r rocks (deco)
  // Pieces: uppercase list entries {t, side, c, r}
  PP.LEVELS = [
    {
      id: 1,
      name: 'Pine Pass',
      chapterLabel: '1-1',
      objective: 'warlord',
      objectiveText: 'Defeat the Warlord',
      limit: 14,
      par: 8,
      bannerGoal: 22,
      rallyMax: 60,
      ai: { depth: 2, noise: 1.6 },
      map: [
        'g.....',
        '......',
        '.....T',
        'MM.M..',
        '...g..',
        '......',
        '.g....',
        '......'
      ],
      keep: { c0: 2, c1: 4, r0: 0, r1: 1 },
      enemies: [
        { t: 'K', c: 3, r: 0, warlord: true, hold: true },
        { t: 'P', c: 2, r: 1 },
        { t: 'P', c: 4, r: 1 },
        { t: 'N', c: 1, r: 1 },
        { t: 'P', c: 4, r: 3 }
      ],
      neutrals: [{ t: 'P', c: 1, r: 5 }, { t: 'P', c: 5, r: 4 }],
      kingStart: { c: 2, r: 7 },
      deploy: [[4, 7], [3, 7], [2, 6], [1, 7], [3, 6], [1, 6], [4, 6]],
      intro: 'A Warlord holds the pass. Break through the mountains and take his crown.'
    },
    {
      id: 2,
      name: 'Twin Camps',
      chapterLabel: '1-2',
      objective: 'camps',
      objectiveText: 'Capture both camps',
      limit: 14,
      par: 9,
      bannerGoal: 22,
      rallyMax: 60,
      ai: { depth: 2, noise: 1.2 },
      map: [
        '......',
        '..MM..',
        '.C..C.',
        'T....M',
        '..M...',
        '....T.',
        'g.....',
        '......'
      ],
      camps: [{ c: 1, r: 2, every: 4 }, { c: 4, r: 2, every: 4 }],
      enemies: [
        { t: 'B', c: 5, r: 0 },
        { t: 'N', c: 0, r: 0 },
        { t: 'P', c: 1, r: 1 },
        { t: 'P', c: 4, r: 1 },
        { t: 'P', c: 3, r: 3 }
      ],
      neutrals: [{ t: 'P', c: 0, r: 4 }, { t: 'P', c: 5, r: 4 }, { t: 'P', c: 2, r: 5 }],
      kingStart: { c: 2, r: 7 },
      deploy: [[1, 7], [3, 7], [4, 7], [0, 6], [1, 6], [2, 6], [3, 6], [5, 6]],
      intro: 'Two enemy camps keep sending soldiers. Step onto a camp to burn it. Once taken, it stays yours.'
    },
    {
      id: 3,
      name: 'Iron Fort',
      chapterLabel: '1-3',
      boss: true,
      objective: 'warlord',
      objectiveText: 'Defeat the Iron Warlord',
      limit: 15,
      par: 10,
      bannerGoal: 24,
      rallyMax: 56,
      ai: { depth: 2, noise: 1.3 },
      map: [
        '......',
        '......',
        'W.WW.W',
        '......',
        '.M..M.',
        '......',
        '...g..',
        '......'
      ],
      keep: { c0: 1, c1: 4, r0: 0, r1: 1 },
      camps: [{ c: 5, r: 3, every: 4 }],
      enemies: [
        { t: 'K', c: 3, r: 0, warlord: true, boss: true, hold: true, hp: 2 },
        { t: 'R', c: 5, r: 1 },
        { t: 'P', c: 4, r: 1 },
        { t: 'N', c: 2, r: 3 }
      ],
      neutrals: [{ t: 'P', c: 0, r: 5 }, { t: 'P', c: 5, r: 5 }],
      kingStart: { c: 3, r: 7 },
      deploy: [[1, 7], [2, 7], [4, 7], [1, 6], [2, 6], [3, 6], [4, 6]],
      volleyEvery: 4,
      volleyCount: 1,
      intro: 'The Iron Warlord hides behind his walls. Slip through a gate, or leap the wall with a Knight. He rises once after falling, and his archers mark a target every few turns.'
    }
  ];

  // officers (round 18, owner 「2A」): one look per officer, still the piece's shape. Their look shows while they are that piece.
  PP.OFFICERS = { aldric: { name: 'Sir Aldric', t: 'R' }, cael: { name: 'Cael', t: 'N' }, lena: { name: 'Lena', t: 'P' }, bran: { name: 'Bran', t: 'B' }, mira: { name: 'Mira', t: 'Q' } };
  PP.START_ARMY = [
    { type: 'K' }, { type: 'R', officer: 'aldric' }, { type: 'N', officer: 'cael' }, { type: 'P' }, { type: 'P' }, { type: 'P' }
  ];
})(window.PP);
