/* survivor-arena/config.js - ALL game tuning lives here.
 * Gabi ng Aswang: a night of Filipino folk horror. The folder keeps its first
 * name, survivor-arena, so links, tools and saved records still work.
 * To remix: change the palette, enemies, waves and upgrades below, then redraw
 * the shapes in art.js. play.js rarely needs touching.
 * Units: view units (short screen side = 720), seconds, hit points. */
window.SA = window.SA || {};
SA.CONFIG = {
  title: ['GABI NG', 'ASWANG'],
  tagline: 'TATAGAL KA BA NG 3 MINUTO?',
  goalTime: 180, // reach this and you "survived"; overtime then ramps until death
  storageKey: 'daily-arcade.survivor-arena.best',

  palette: {
    bg: '#060b16', moon: '#fff3cf', wall: '#8fb4e8',
    player: '#ffc861', bullet: '#eef6ff', text: '#ffffff', dim: '#a9b8d6',
    xp: '#8dff6a', hp: '#ff4b5f', gold: '#ffd23d', danger: '#ff3326', enemyBullet: '#ff8a2b',
  },

  zoom: 1.25, // camera closeness; bigger = chunkier characters on small screens

  arena: { w: 1920, h: 1920 },

  player: {
    radius: 16, speed: 225, maxHp: 100, invuln: 0.55,
    damage: 12, fireInterval: 0.36, projectiles: 1, pierce: 0, crit: 0.05, critMul: 2.2,
    bulletSpeed: 760, bulletRadius: 6, range: 560, spread: 0.13, knockback: 120,
    magnet: 120, regen: 0,
  },

  /** XP needed to go from level n to n+1. */
  xpForLevel: (n) => Math.round(4 + n * 2.6 + n * n * 0.26),

  // The keys are internal; `folk` is who each one is in the story.
  // ai: chase | shooter | boss.  xp = gem value.  weight = knockback resistance.
  enemies: {
    drone:    { hp: 13,   speed: 94,  radius: 17, damage: 9,  xp: 1,  score: 10,   weight: 1,   color: '#ff5468', ai: 'chase', folk: 'Aswang' },
    runner:   { hp: 9,    speed: 172, radius: 14, damage: 7,  xp: 1,  score: 15,   weight: 0.8, color: '#ff9a3d', ai: 'chase', folk: 'Manananggal' },
    tank:     { hp: 74,   speed: 56,  radius: 29, damage: 18, xp: 5,  score: 50,   weight: 4,   color: '#b48cff', ai: 'chase', folk: 'Tikbalang' },
    splitter: { hp: 30,   speed: 78,  radius: 22, damage: 11, xp: 2,  score: 25,   weight: 1.5, color: '#7fd45a', ai: 'chase', folk: 'Nuno sa Punso', splitInto: 'mini', splitCount: 3 },
    mini:     { hp: 7,    speed: 138, radius: 11, damage: 6,  xp: 1,  score: 8,    weight: 0.6, color: '#c9f078', ai: 'chase', folk: 'Tiyanak' },
    shooter:  { hp: 24,   speed: 82,  radius: 18, damage: 9,  xp: 3,  score: 30,   weight: 1.2, color: '#a8dcff', ai: 'shooter', folk: 'White Lady', keepAway: 330, shotEvery: 2.8, shotSpeed: 215, shotDamage: 10 },
    boss:     { hp: 2300, speed: 74,  radius: 74, damage: 28, xp: 60, score: 5000, weight: 60,  color: '#ff4a24', ai: 'boss', folk: 'Kapre', name: 'HARING KAPRE' },
  },
  elite: { hp: 8, radius: 1.65, speed: 0.92, damage: 1.5, score: 8, xp: 14 }, // multipliers (xp is flat)

  // Difficulty drift on top of the wave table. t = seconds.
  scaling: {
    hp: (t) => 1 + t / 95 + Math.max(0, t - 180) / 12,
    speed: (t) => 1 + t / 400 + Math.max(0, t - 180) / 90,
    damage: (t) => 1 + t / 170 + Math.max(0, t - 180) / 20,
    rate: (t) => 1 + Math.max(0, t - 180) / 25,
  },

  waves: [
    { at: 0,   name: 'MAY KUMAKALUSKOS', rate: 2.2, max: 40,  mix: { drone: 1 } },
    { at: 20,  name: 'DUMARAGSA NA', rate: 2.8, max: 60,  mix: { drone: 5, runner: 3 } },
    { at: 40,  name: 'TIKBALANG!', rate: 3.1, max: 80,  mix: { drone: 6, runner: 2, tank: 1 } },
    { at: 60,  name: 'TABI-TABI PO', rate: 3.6, max: 100, mix: { drone: 5, runner: 2, splitter: 3, tank: 0.6 } },
    { at: 80,  name: 'WHITE LADY', rate: 4.0, max: 120, mix: { drone: 5, runner: 3, splitter: 2, shooter: 1.4 } },
    { at: 105, name: 'NAPALIBUTAN KA', rate: 4.8, max: 140, mix: { drone: 5, runner: 4, splitter: 2, shooter: 1, tank: 1 } },
    { at: 130, name: 'PULANG BUWAN', rate: 6.0, max: 170, mix: { drone: 5, runner: 5, splitter: 3, shooter: 1.2, tank: 1.6 } },
    { at: 150, name: 'HARING KAPRE', rate: 5.5, max: 190, mix: { drone: 6, runner: 5, splitter: 2, shooter: 0.8, tank: 1 }, boss: true },
    { at: 180, name: 'ALAS-TRES NA', rate: 9.0, max: 260, mix: { drone: 5, runner: 6, splitter: 3, shooter: 1.5, tank: 2.5 } },
  ],

  // One-off set pieces. kind: elite | ring | rush | boss
  events: [
    { at: 33,  kind: 'rush', type: 'runner', count: 10 },
    { at: 52,  kind: 'elite', type: 'drone' },
    { at: 73,  kind: 'ring', type: 'drone', count: 20 },
    { at: 92,  kind: 'elite', type: 'splitter' },
    { at: 107, kind: 'ring', type: 'drone', count: 30 },
    { at: 120, kind: 'rush', type: 'runner', count: 18 },
    { at: 132, kind: 'elite', type: 'tank' },
    { at: 141, kind: 'ring', type: 'runner', count: 24 },
    { at: 150, kind: 'boss', type: 'boss' },
    { at: 166, kind: 'elite', type: 'runner' },
    { at: 173, kind: 'ring', type: 'drone', count: 34 },
    { at: 184, kind: 'elite', type: 'tank' },
    { at: 190, kind: 'ring', type: 'tank', count: 20 },
    { at: 202, kind: 'ring', type: 'runner', count: 44 },
    { at: 214, kind: 'ring', type: 'tank', count: 30 },
    { at: 226, kind: 'ring', type: 'runner', count: 60 },
  ],

  words: {
    wave: 'YUGTO', elite: 'BIGATIN!', comboLost: 'PUTOL ANG COMBO',
    boss: ['BABALA!', 'NARITO NA ANG HARING KAPRE'], bossDown: ['TUMBA ANG KAPRE!', '+5000 PUNTOS'],
    survived: ['BUHAY KA PA!', 'OVERTIME - HANGGANG KAILAN KA TATAGAL?'],
    level: ['LEBEL UP!', 'PILIIN:'], fresh: 'BAGO',
    won: 'NAKALIGTAS KA!', lost: 'NAHULI KA!', short: 'SEGUNDO NA LANG SANA',
    lostLine: 'ISANG KALULUWA NA NAMAN ANG KINUHA NG GABI', wonLine: 'KUWENTO MO ITO SA BUONG BARYO',
  },

  drops: { heartChance: 0.012, heartHeal: 25, eliteHeart: true, eliteMagnet: true },
  combo: { window: 1.5, step: 50, bonus: 0.5, maxMul: 5 }, // score x(1 + bonus per `step` kills); getting hit resets it

  // apply(stats, level) mutates the stats copied from `player`; level = 1..max.
  upgrades: [
    { id: 'damage', name: 'BAWANG',      max: 6, weight: 10, color: '#ff5470', desc: () => '+30% LAKAS',            apply: (s, l) => { s.damage *= 1 + 0.3 * l; s.bulletRadius += l * 0.8; } },
    { id: 'rate',   name: 'BILIS-KAMAY', max: 6, weight: 10, color: '#ffd23d', desc: () => '+18% BILIS NG HAGIS',         apply: (s, l) => { s.fireInterval /= 1 + 0.18 * l; } },
    { id: 'multi',  name: 'DAKOT NG ASIN',max: 4, weight: 7,  color: '#25f4ff', desc: () => '+1 HAGIS NG ASIN',          apply: (s, l) => { s.projectiles += l; } },
    { id: 'pierce', name: 'PATALIM',     max: 3, weight: 6,  color: '#9dfcff', desc: () => 'TAGOS SA +1 KALABAN',  apply: (s, l) => { s.pierce += l; } },
    { id: 'crit',   name: 'ANTING-ANTING',max: 4, weight: 6,  color: '#ff8a3d', desc: () => '+12% TSANSANG KRITIKAL',       apply: (s, l) => { s.crit += 0.12 * l; } },
    { id: 'speed',  name: 'TSINELAS',    max: 4, weight: 7,  color: '#5dff5a', desc: () => '+10% BILIS NG TAKBO',        apply: (s, l) => { s.speed *= 1 + 0.1 * l; } },
    { id: 'magnet', name: 'BATO-BALANI', max: 3, weight: 6,  color: '#3dffa2', desc: () => '+45% LAYO NG HIGOP',      apply: (s, l) => { s.magnet *= 1 + 0.45 * l; } },
    { id: 'hp',     name: 'LUGAW',       max: 4, weight: 6,  color: '#ff3b6b', desc: () => '+25 MAX HP, +40 HP AGAD', apply: (s, l) => { s.maxHp += 25 * l; }, healOnPick: 40 },
    { id: 'regen',  name: 'LANGIS',      max: 3, weight: 5,  color: '#7dffcf', desc: () => '+0.7 HP BAWAT SEGUNDO',   apply: (s, l) => { s.regen += 0.7 * l; } },
    { id: 'orbit',  name: 'KRUSIPIHO',   max: 5, weight: 9,  color: '#ff4fd8', desc: (l) => (l === 1 ? '2 KRUS ANG UMIIKOT SA IYO' : '+1 KRUS, MAS MALAKAS'),       apply: (s, l) => { s.orbit = { count: 1 + l, damage: 9 + 4 * l, radius: 82 + 6 * l, spin: 3 + 0.2 * l }; } },
    { id: 'nova',   name: 'HOLY WATER',  max: 5, weight: 8,  color: '#7a9bff', desc: (l) => (l === 1 ? 'WISIK BAWAT 3.6 SEGUNDO' : 'MAS MALAWAK, MAS MADALAS'),    apply: (s, l) => { s.nova = { every: 3.9 - 0.32 * l, radius: 130 + 28 * l, damage: 14 + 10 * l }; } },
    { id: 'chain',  name: 'BUNTOT PAGI',  max: 5, weight: 8, color: '#c79bff', desc: (l) => (l === 1 ? 'HAGUPIT SA 3 KALABAN' : '+1 TAMA, MAS MALAKAS'), apply: (s, l) => { s.chain = { every: 2.0 - 0.16 * l, jumps: 2 + l, damage: 13 + 7 * l, range: 190 }; } },
  ],

  // The demo bot: how much it wants each upgrade when offered.
  bot: {
    likes: { damage: 9, rate: 9, multi: 10, orbit: 8, nova: 7, chain: 8, pierce: 6, speed: 5, hp: 5, crit: 5, magnet: 4, regen: 4 },
    pickDelay: 1.35, // long enough for viewers to read the cards
    thinkEvery: 8,   // update steps between decisions (human-ish reactions)
    sloppiness: 20,  // random noise in decisions; higher = plays worse
  },

  music: {
    bpm: 128,
    bass: [0, 0, 12, 0, 0, 0, 12, 0, 3, 3, 15, 3, 5, 5, 17, 7],
    arp: [0, 7, 12, 15, 19, 15, 12, 7],
    root: 55,
  },
};
