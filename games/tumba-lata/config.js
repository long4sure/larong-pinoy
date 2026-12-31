/* tumba-lata/config.js - ALL game tuning lives here.
 * World units: the street is about 600 wide; y = 0 is the safe line and the cans
 * stand up the street (negative y). Time is in seconds. */
window.TL = window.TL || {};
TL.CONFIG = {
  title: ['TUMBA', 'LATA'],
  tagline: 'IHAGIS, KUNIN, TAKBO!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.tumba-lata.best',

  palette: {
    bg: '#8f8a84', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a',
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. Everything below uses it. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 80),

  field: { w: 600, home: 60, far: -790, base: -560 }, // safe standing spot, back of the court, usual can spot

  cans: {
    // One entry per throw you got away with (the last repeats): base = cans in the bottom row, move = how far the spot wanders
    stacks: [{ base: 2, move: 0 }, { base: 2, move: 60 }, { base: 3, move: 60 }, { base: 3, move: 110 }, { base: 3, move: 150 }, { base: 3, move: 170 }, { base: 4, move: 170 }, { base: 4, move: 190 }],
    value: 50,        // per can; each row up is worth this much more
    gold: 0.35, goldValue: 400, // chance the top can is golden, and its price
    w: 42, h: 46, // size of one can
  },

  throw: {
    range: [260, 880], time: 0.42, perUnit: 0.0005, arc: 125, skid: 95, // distance at zero / full power, flight time, height
    pull: 210, spread: 0.75,       // drag length for full power, widest angle
    charge: 0.95, turn: 0.85,      // keyboard: seconds to full power, turning speed
    sabog: 0.4,                    // this close to dead centre (0..1) and every can flies
    limit: (h) => Math.max(2.6, 7 - 3.2 * h),   // seconds to aim before your hand slips
    sway: (h) => 0.012 + 0.03 * h,              // how much the aim wavers
    show: (h) => Math.max(0.45, 1 - 0.5 * h),   // how much of the arc you can see
  },

  player: { speed: 395, burst: 1.65, burstTime: 0.3, burstCool: 2.4, grab: 36 },

  /** Seconds the taya need to stand every can up again: your safe window. */
  window: { base: (h) => Math.max(1, 3.6 - 1.85 * h) + 0.8 * Math.max(0, 1 - h * 6), sabog: 1.2, partial: 0.8 },

  taya: {
    speed: (h) => 295 + 70 * Math.min(h, 1) + 80 * Math.max(0, h - 1),
    smart: (h) => Math.min(1, 0.15 + 0.75 * h), // how well they run to where you are going
    count: (h) => 1 + (h > 0.3 ? 1 : 0) + (h > 0.66 ? 1 : 0) + (h > 1.05 ? 1 : 0) + (h > 1.4 ? 1 : 0),
    reach: 34, room: 84, // touching distance; how far apart they keep
    lunge: { from: 118, wind: 0.17, speed: 620, time: 0.22, rest: 0.62, reach: 42 },
  },
  /** Leave your pamato lying about this long (once the cans are up) and the taya keep it. */
  patience: (h) => Math.max(5, 11 - 5 * h),

  lives: { start: 3, max: 3, everyClean: 9 }, // a clean stretch wins one back
  points: { grab: 200, sabog: 300, lusot: 250 },
  lusot: { margin: 46, line: 74, slowmoEvery: 1.2 }, // daylight between you and their hand; or how close they were as you crossed
  combo: { step: 4, bonus: 0.5, maxMul: 5 },         // score x(1 + bonus per `step` clean grabs); a tag resets it

  // The demo bot: aims like a kid who plays every day, reads the taya, and slowly tires.
  bot: {
    pause: [0.35, 0.8],                 // seconds to size up a throw
    angle: (h) => 0.14 + 0.05 * h,     // aiming mistakes, radians
    power: (h) => 0.18 + 0.08 * h,      // and share of full power
    react: [0.1, 0.7],                  // seconds before it runs
    think: 6,                           // update steps between decisions
    fear: (h) => 95 - 45 * h,           // how much room it likes from a taya
  },

  // Where and when it is played: looks only (engine/scenery.js). Remove the line for the plain kanto.
  scene: { setting: 'eskinita', time: 'gabi+ulan', props: ['fishball', 'softdrinks', 'balut', 'cat', 'laundry'], signs: ['8-12', 'bubuyum', 'yelo'] },

  // The afternoon wears on: a tint laid over the street
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 90, tint: '#ffd98a', a: 0.05 }, { at: 140, tint: '#ff9d4a', a: 0.17 },
    { at: 180, tint: '#c8508a', a: 0.26 }, { at: 215, tint: '#4a3a8a', a: 0.36 },
  ],

  brands: [ // invented, of course
    ['SARDINAS', '#e63946'], ['GATAS', '#4aa8e8'], ['KAPE', '#8a4a2a'], ['BISKWIT', '#ffd23f'], ['KARNE', '#3aa655'], ['PINYA', '#ff8c1a'],
  ],

  words: {
    tumba: ['TUMBA!', 'KALABOG!', 'TAMA!'], sabog: 'SABOG ANG LATA!', miss: ['MINTIS!', 'SAYANG!', 'LAMPAS!'], golden: 'GINTONG LATA!',
    go: 'KUNIN MO NA!', back: 'TAKBO PABALIK!', up: 'NAKATAYO NA!', lusot: ['LUSOT!', 'MUNTIK NA!', 'HANGIN LANG!', 'ANG DULAS MO!'],
    huli: 'HULI KA!', taken: 'NAKUHA ANG TSINELAS!', slow: 'DULAS KAMAY!', safe: 'LIGTAS!', comboLost: 'PUTOL ANG COMBO', life: '+1 BUHAY',
    round: 'TIRA', lives: 'BUHAY', cans: 'LATA', start: 'HILAHIN, ASINTAHIN, BITAWAN!', taller: 'MAS MATAAS NA LATA!', extra: 'DAGDAG TAYA!', faster: 'MAS MABILIS NA SILA!',
    last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['TIRA NA!', 'ASINTA!', 'TAKBO!', 'DALI!', 'GALING!', 'YUNG TSINELAS MO!', 'WOOO!'],
    over: ['HULI KA HABANG KINUKUHA', 'ANG TSINELAS MO!'], overTaken: ['HINDI MO NA NAKUHA', 'ANG TSINELAS MO!'],
    overLine: ['UUWI KANG NAKAPAA', 'IKAW NAMAN ANG TAYA', 'BUKAS ULIT, PAGKATAPOS NG KLASE'],
    home: 'LIGTAS DITO',
  },

  music: { bpm: 126, root: 147, bass: [0, null, 0, null, 5, null, 5, null, 7, null, 7, null, 5, null, 4, 2], lead: [12, null, 12, 16, null, 19, null, 16, 17, null, 14, null, 16, 14, 12, null] },
};
