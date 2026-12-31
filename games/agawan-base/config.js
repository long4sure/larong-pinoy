/* agawan-base/config.js - ALL game tuning lives here.
 * World units: the street is about 600 wide; y = 0 is the edge of your base and the
 * other team's base is up the street (negative y). Time is in seconds. `h` is the heat. */
window.AB = window.AB || {};
AB.CONFIG = {
  title: ['AGAWAN', 'BASE'],
  tagline: 'SUGOD, AGAW, TAKBO PAUWI!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.agawan-base.best',

  palette: {
    bg: '#8f8a84', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. Everything below uses it. */
  heat: (t) => (t < 180 ? Math.pow(t / 180, 1.6) : 1 + (t - 180) / 50),

  field: { w: 600, home: 62, far: -790 },       // width, where you stand in your base, back of the street
  base: { x: 0, y: -640, grab: 60, zone: 118 }, // their post: how close you must get, and the circle that keeps them fresh

  player: { speed: 430, burst: 1.7, burstTime: 0.32, burstCool: 2.2 },

  /** THE RULE: whoever left their base last can tag the other. */
  taya: {
    count: (h) => 2 + (h > 0.25 ? 1 : 0) + (h > 0.7 ? 1 : 0) + (h > 1.02 ? 1 : 0) + (h > 1.12 ? 1 : 0) + (h > 1.22 ? 1 : 0),
    out: (n) => Math.floor(n / 2),             // of n, how many wait out in the street; the rest circle the post
    gasp: (h) => Math.max(0.1, 0.45 - 0.25 * h), // those freeze this long when you dash out: now they can be tagged
    orbit: (h) => 0.75 + 0.5 * h,              // how fast they circle their post
    speed: (h) => 140 + 65 * Math.min(h, 1) + 180 * Math.max(0, h - 1),
    turn: (h) => Math.max(0.1, 0.4 - 0.25 * h), // back at base, they need this long to turn on you
    flee: 0.86,                                // caught out, they run home a little tired: catch them!
    smart: (h) => Math.min(1, 0.1 + 0.6 * h) , // how well they run to where you are going
    sees: (h) => 110 + 110 * h,                // they come for you from this far
    reach: 33, room: 84,                       // touching distance; how far apart they keep
    lunge: { from: 116, wind: 0.26, speed: 560, time: 0.22, rest: 0.62, reach: 41 },
    shock: (h) => Math.max(0.12, 0.75 - 0.4 * h), // they freeze this long when you grab the base
    sit: 6,                                    // seconds out of the game after you tag one
  },
  /** Hide at home this long and one of them comes for YOUR base. */
  patience: (h) => Math.max(3, 6 - 2.5 * h),
  raider: { speed: 300 },

  lives: { start: 3, max: 3, everyClean: 5 }, // a clean stretch wins one back
  points: { agaw: 300, home: 200, tag: 150, lusot: 250 },
  lusot: { margin: 20, line: 52, slowmoEvery: 1.2 }, // daylight between you and their hand; or how close they were as you got home
  combo: { step: 3, bonus: 0.5, maxMul: 5 },         // score x(1 + bonus per `step` clean raids); a tag resets it

  // The demo bot: reads who can tag it, picks a gap, and gets sloppier as the day goes on.
  bot: {
    nerve: 3.5,                 // seconds out there until it just goes for it
    rest: [0.25, 0.8],          // seconds it catches its breath at home
    think: 4,                   // update steps between decisions
    fear: (h) => 125 - 35 * h,  // how much room it likes from a taya
  },

  // The afternoon wears on: a tint laid over the street
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 90, tint: '#ffd98a', a: 0.05 }, { at: 140, tint: '#ff9d4a', a: 0.17 },
    { at: 180, tint: '#c8508a', a: 0.26 }, { at: 215, tint: '#4a3a8a', a: 0.36 },
  ],

  words: {
    agaw: 'AGAW!', back: 'BALIK SA BASE!', safe: 'LIGTAS!', lusot: ['LUSOT!', 'DAPLIS!', 'MUNTIK NA!', 'ANG DULAS MO!'], huli: 'HULI KA!', got: 'NAHULI MO!',
    lost: 'NAAGAW ANG BASE MO!', raid: ['BANTAY!', 'SUSUGOD SILA SA BASE MO!'], go: 'SUGOD NA!', comboLost: 'PUTOL ANG COMBO', life: '+1 BUHAY',
    lives: 'BUHAY', count: 'AGAW', ours: 'BASE NATIN', theirs: 'BASE NILA', extra: 'DAGDAG BANTAY!',
    start: ['SUGOD!', 'HAWAKAN ANG BASE NILA, TAPOS UWI!'], last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['SUGOD!', 'TAKBO!', 'BALIK NA!', 'DALI!', 'GALING!', 'SA LIKOD MO!', 'WOOO!'],
    over: ['NAHULI KA', 'SA BASE NILA!'], overLost: ['NAAGAW', 'ANG BASE MO!'], overLine: ['PRESO KA MUNA DOON', 'KAPOS SA HININGA', 'BUKAS ULIT, PAGKATAPOS NG KLASE'],
    how: 'PULA: IWASAN  -  BERDE: PWEDE MONG HULIHIN!',
  },

  music: { bpm: 138, root: 147, bass: [0, null, 0, 0, null, 7, null, 5, 0, null, 0, 0, null, 3, 5, 7], lead: [12, null, null, 15, null, 17, 19, null, null, 17, null, 15, 12, null, 10, null] },
};
