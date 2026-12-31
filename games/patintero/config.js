/* patintero/config.js - ALL game tuning lives here.
 * World units: the court is about 600 wide; y = 0 is the starting base and the
 * court runs upwards (negative y). Time is in seconds. */
window.PT = window.PT || {};
PT.CONFIG = {
  title: ['PATIN', 'TERO'],
  tagline: 'TAKBO, BAGO KA MATAYA!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.patintero.best',

  palette: {
    bg: '#8f8a84', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a',
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. Everything below uses it. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 70),

  court: {
    // One entry per round (the last repeats): guhit = lines to cross, w = court width, row = box depth
    rounds: [
      { guhit: 3, w: 600, row: 200 }, { guhit: 3, w: 600, row: 200 }, { guhit: 4, w: 600, row: 180 }, { guhit: 4, w: 590, row: 178 },
      { guhit: 4, w: 580, row: 176 }, { guhit: 5, w: 580, row: 164 }, { guhit: 5, w: 570, row: 162 }, { guhit: 5, w: 560, row: 160 },
      { guhit: 6, w: 560, row: 150 }, { guhit: 6, w: 545, row: 150 }, { guhit: 6, w: 530, row: 150 },
    ],
  },

  player: {
    walk: 250,       // sidestep speed inside a box
    dashTime: 0.36,  // seconds to run across one line
    dashReach: 150,  // how far sideways a dash can be aimed
    rest: 0.1,       // breath between dashes
    invuln: 1.5,     // after being tagged
  },

  guard: {
    reach: 46, // arm's length: closer than this and you are caught
    speed: (h) => 135 + 190 * Math.min(h, 1) + 120 * Math.max(0, h - 1),
    lunge: (h) => 170 + 250 * Math.min(h, 1) + 160 * Math.max(0, h - 1), // speed when you dash at their line
    react: (h) => Math.max(0.03, 0.2 - 0.1 * h),  // seconds before they lunge
    smart: (h) => Math.min(0.85, 0.08 + 0.5 * h), // 0 = just patrols, 1 = mirrors you
    feint: (h) => 0.12 + 0.5 * h,                 // sudden turns per second
  },
  patotot: { fromRound: 2, speed: 0.62 }, // runs the centre line, at this share of guard speed
  extra: (h) => Math.max(0, Math.floor((h - 0.42) * 6)), // lines that get a second taya

  /** Stand still longer than this and nearby taya start leaning into your box. */
  linger: { limit: (h) => Math.max(1.3, 4.2 - 1.9 * h), grow: 1.3, lean: 62 },

  lives: { start: 3, max: 3, everyRounds: 4 }, // a clean stretch of rounds wins one back
  points: { line: 100, lusot: 250, round: 1000 },
  lusot: { margin: 24, daplis: 9, slowmoEvery: 1.4 }, // units of daylight between you and their fingers
  combo: { step: 10, bonus: 0.5, maxMul: 5 }, // score x(1 + bonus per `step`); a tag resets it

  // The demo bot: sees where the taya are heading, but misjudges and gets impatient.
  bot: {
    think: 4,                 // update steps between decisions
    pause: [0.12, 0.5],       // seconds to size up each new box
    error: (h) => 14 + 13 * h, // how wrong its guesses are, in units
    dare: [2, 34],            // daylight it wants before going; low = daring
  },

  // The afternoon wears on: a tint laid over the street
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 90, tint: '#ffd98a', a: 0.05 }, { at: 140, tint: '#ff9d4a', a: 0.17 },
    { at: 180, tint: '#c8508a', a: 0.26 }, { at: 215, tint: '#4a3a8a', a: 0.36 },
  ],

  words: {
    lusot: ['LUSOT!', 'MUNTIK NA!', 'ILAG!'], daplis: ['DAPLIS LANG!', 'HANGIN LANG!', 'ANG DULAS MO!'],
    sakto: 'SAKTO!', huli: 'HULI KA!', turn: 'BALIK NA!', round: 'IKOT', lives: 'BUHAY',
    start: 'TAWID SA DULO, TAPOS BALIK', guhit: 'GUHIT', patotot: 'MAY PATOTOT SA GITNA!', extra: 'DAGDAG TAYA!', faster: 'MAS MABILIS NA SILA!',
    linger: 'DALI! NAIINIP NA SILA!', comboLost: 'PUTOL ANG COMBO', life: '+1 BUHAY', last: ['HULING BUHAY!', 'INGAT, BES'],
    dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['TAKBO!', 'DALI!', 'GALING!', 'KAYA MO YAN!', 'SA KABILA!', 'ILAG!', 'WOOO!'],
    over: ['HULI KA,', 'TAYA KA NA!'], overLine: ['BUKAS ULIT, PAGKATAPOS NG KLASE', 'HINDI KA PWEDENG UMAYAW', 'SINO ANG SUSUNOD?'],
    duskLine: ['NAUNA PA ANG DILIM SA IYO', 'HINUGASAN MO NA BA ANG PAA MO?'],
    base: 'SIMULA', far: 'DULO',
  },

  music: { bpm: 132, root: 131, bass: [0, null, null, 0, 7, null, null, 7, 5, null, null, 5, 7, null, 4, null], lead: [12, null, 16, 19, null, 16, 12, null, 14, null, 17, 21, 19, null, 16, null] },
};
