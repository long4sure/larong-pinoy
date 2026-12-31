/* taguan/config.js - ALL game tuning lives here.
 * World units, seen from above at a slant: y grows towards you. Speeds are units per second.
 * `h` below is the heat, see heat(). */
window.TG = window.TG || {};
TG.CONFIG = {
  title: ['TAGUAN'],
  tagline: 'TAGU-TAGUAN, MALIWANAG ANG BUWAN!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.taguan.best',

  palette: {
    bg: '#3a3a6a', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2', moon: '#fff3b8',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. Everything below uses it. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 60),

  field: { w: 720, far: -960, near: 0 },
  base: { x: 0, y: -455, r: 62 },                      // the poste they want to touch
  spread: (h) => Math.min(1.08, 0.88 + 0.2 * h),        // the street gets bigger: everything stands further apart
  slots: [ // where things can stand, before scene() spreads them out from the base
    [-262, -850], [-20, -862], [258, -838], [-215, -712], [36, -700], [232, -690], [-278, -560], [272, -548],
    [-236, -416], [262, -402], [-268, -274], [-24, -246], [240, -262], [-212, -118], [30, -100], [262, -112],
  ],
  things: ['halaman', 'drum', 'puno', 'sampayan', 'tindahan', 'kahon', 'trike', 'gulong', 'kariton'], // dealt out evenly
  tall: ['puno', 'sampayan', 'tindahan'],              // these never stand in front of another one
  spots: (h) => Math.min(16, Math.round(9 + 7 * h)),   // how many things are out on the street

  taya: { speed: 390, reach: 46, check: 0.1, fooled: 0.55 }, // tag distance, seconds to look behind something, seconds lost on nothing

  hiders: {
    count: (h) => Math.min(9, Math.round(2 + 5.1 * Math.pow(h, 0.8))),
    speed: (h) => 150 + 125 * Math.min(h, 1) + 55 * Math.max(0, h - 1),   // sneaking home
    dare: (h) => [Math.max(1.6, 6.2 - 4 * h), Math.max(3.6, 14 - 7.4 * h)], // seconds before one dares to run
    far: 205,                                          // it waits until you are at least this far away
    warn: (h) => Math.max(0.28, 0.75 - 0.28 * h),      // it steps out for this long before running
    tell: (h) => [0.6 + 0.4 * h, 1.8 + 1.4 * h],         // pause between two tells
    show: (h) => Math.max(0.55, 1.1 - 0.3 * h),        // how long a tell lasts
  },
  cats: (h) => Math.min(4, Math.floor(0.6 + 2.6 * h)), // pusa that rustle just like a kid

  time: (h, n) => Math.max(7, 8.6 + 0.9 * n - 4.2 * Math.min(h, 1) - 8 * Math.max(0, h - 1)), // seconds for a round with n kids
  hurry: 5,                                            // the clock flashes from here
  whistle: { r: 330, every: 6.5 },                     // SIPOL: kids nearby cannot help giggling

  lives: { start: 3, max: 4 },                         // moons. One goes dark when a kid gets home or time runs out.
  perfect: 4,                                          // this many rounds in a row with nobody home: a moon comes back
  points: { find: 100, sakto: 250, clear: 300, second: 25 },
  combo: { window: 4.2, step: 3, bonus: 0.5, maxMul: 5 }, // finds this close together; score x(1 + bonus per `step`)
  sakto: { base: 118, taya: 170, every: 1.5 },         // a kid this close to the base, you this close to the kid: slow motion
  // The bot sees what you see: only tells and running kids. It needs a moment, and it is not always right.
  bot: {
    see: (h) => 0.84 - 0.18 * Math.min(h, 1.6),        // chance it notices a tell
    react: [0.45, 1.2], run: [0.45, 1.1],              // seconds before it acts on a tell / a runner
    cat: 0.3,                                          // chance a pusa fools it
    guess: 1.6,                                        // seconds without a clue before it tries something at random
  },

  night: { from: 0.05, to: 0.52, light: 310 },           // how dark it gets (0..1) and how far your flashlight reaches

  words: {
    count: ['ISA', 'DALAWA', 'TATLO'], ready: ['AREADY NA LAHAT? AMIS!', 'HANAPIN ANG MGA NAGTATAGO'], how: 'PINDUTIN KUNG SAAN MAY GUMAGALAW',
    find: ['NAKITA KITA!', 'HULI KA!', 'ANDIYAN KA PALA!'], sakto: 'SAKTO!', escape: 'NAKATAKAS!', almost: 'HABOL!', none: ['WALA!', 'WALANG TAO!'], cat: 'MIYAW!', giggle: ['HIHIHI!', 'HI HI!', 'PSST!'],
    clear: 'HULI LAHAT!', rest: 'HULI ANG NATIRA!', perfect: '+1 BUWAN', timeout: 'UBOS ANG ORAS!', comboLost: 'PUTOL ANG COMBO', base: 'BASE', round: 'ROUND', found: 'HULI', left: 'NAGTATAGO', lives: 'BUWAN',
    more: ['DUMARAMI SILA!', 'BANTAYAN ANG BASE'], cats: ['MAY MGA PUSA!', 'HINDI LAHAT NG KALUSKOS AY BATA'], dark: ['MADILIM NA!', 'HANAPIN ANG MGA MATA'],
    last: ['ISANG BUWAN NA LANG!', 'WALA NANG MAKAKATAKAS, HA?'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    over: { takas: ['NAKATAKAS', 'SILANG LAHAT!'], oras: ['UBOS', 'ANG ORAS!'] }, overLine: ['IKAW ULIT ANG TAYA, HA!', 'NAUNA PA SILA SA HAPUNAN', 'BUKAS ULIT, PAGLABAS NG BUWAN'],
    where: { halaman: 'SA HALAMAN!', drum: 'SA MAY DRUM!', puno: 'LIKOD NG PUNO!', sampayan: 'SA SAMPAYAN!', tindahan: 'SA TINDAHAN!', kahon: 'SA KAHON!', trike: 'SA TRICYCLE!', gulong: 'SA MGA GULONG!', kariton: 'SA KARITON!' }, andyan: 'ANDIYAN! ',
  },

  music: { bpm: 104, root: 147, bass: [0, null, null, null, null, null, 0, null, 3, null, null, null, null, null, 2, null], lead: [null, null, 12, null, null, 15, null, null, null, null, 14, null, null, 10, null, null] },
};
