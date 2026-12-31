/* luksong-tinik/config.js - ALL game tuning lives here.
 * World units: x runs along the street with the tinik at 0; heights are measured up
 * from the ground. Time is in seconds. `h` below is the heat, see heat(). */
window.LT = window.LT || {};
LT.CONFIG = {
  title: ['LUKSONG', 'TINIK'],
  tagline: 'BUWELO, TALON, HUWAG SUMABIT!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.luksong-tinik.best',

  palette: {
    bg: '#8f8a84', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 60),

  run: { speed: (h) => 365 + 95 * Math.min(h, 1) + 60 * Math.max(0, h - 1), from: 545, turn: 0.3 }, // run-up speed, where it starts, turning round
  jump: {
    gravity: 2300, low: 430, high: 1185,    // take-off speed at no power / full power
    charge: 0.55, keep: 0.4, tire: 0.6, weak: 0.3, // seconds to fill the bar, stay full, sag again; how low it sags
  },
  tuck: { lift: 36, time: 0.4 },            // tiklop: press again in the air to pull your feet up

  tinik: {
    start: 34, rise: 330, slow: 36,          // first height; it climbs towards start + rise, slower and slower
    half: (h) => 15 + 9 * Math.min(1.5, h),  // half its width: it gets thicker
    sway: (h) => Math.max(0, h - 0.5) * 22,  // later the hands bob up and down
    swayRate: 5.2,
    graze: [-6, 16],                          // clearance that counts as DAPLIS; lower than this is a sablay
  },
  cm: 0.75, // centimetres per unit, for the score board
  /** What the two players do at each height: `from` is the height that starts it. */
  stages: [
    { from: 0, pose: 'upo', name: 'PAA SA PAA' }, { from: 58, pose: 'upo', name: 'DANGKAL SA DANGKAL' }, { from: 104, pose: 'luhod', name: 'NAKALUHOD NA!' },
    { from: 142, pose: 'tayo', name: 'NAKATAYO NA!' }, { from: 184, pose: 'tingkayad', name: 'NAKATINGKAYAD NA!' }, { from: 218, pose: 'bangkito', name: 'MAY BANGKITO NA!' }, { from: 262, pose: 'patong', name: 'PATONG-PATONG NA!' },
  ],

  lives: { start: 3, max: 3, everyClean: 9 }, // a clean stretch wins one back
  points: { clear: 100, daplis: 200, high: 60 },
  combo: { step: 5, bonus: 0.5, maxMul: 5 },   // score x(1 + bonus per `step` clears in a row)
  slowmoEvery: 1.4,

  // The demo bot: knows where to jump from, but its timing gets shakier as it tires.
  bot: {
    timing: (h) => 0.05 + 0.025 * h,    // take-off mistakes, seconds
    power: (h) => 0.03 + 0.02 * h,      // charging mistakes, seconds
    spare: 38,                          // how much higher than the tinik it tries to go
    tuck: (h) => 0.9 - 0.25 * h,        // chance it notices it needs a tiklop
  },

  // Where and when it is played: looks only (engine/scenery.js). Remove the line for the plain kanto.
  scene: { setting: 'probinsya', time: 'umaga', props: ['taho', 'tricycle', 'cat'] },

  // The afternoon wears on: a tint laid over the street
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 90, tint: '#ffd98a', a: 0.05 }, { at: 140, tint: '#ff9d4a', a: 0.15 },
    { at: 180, tint: '#c8508a', a: 0.24 }, { at: 215, tint: '#4a3a8a', a: 0.34 },
  ],

  words: {
    clear: ['LAGPAS!', 'AYOS!', 'SWABE!', 'LIPAD!'], daplis: 'DAPLIS!', tuck: 'TIKLOP!', huli: 'SABLAY!', early: 'ANG AGA!', late: 'NAHULI KA!',
    high: 'TINIK NA MATAAS!', great: 'GALING!', up: 'TAAS PA!', sway: ['UMAALOG NA!', 'GUMAGALAW ANG TINIK!'], comboLost: 'PUTOL ANG COMBO', life: '+1 BUHAY',
    round: 'TALON', lives: 'BUHAY', tall: 'TAAS', start: ['HANDA NA?', 'PINDUTIN NANG MATAGAL, BITAWAN PARA TUMALON!'], release: 'BITAW!',
    last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['TALON!', 'KAYA MO YAN!', 'TAASAN PA!', 'BUWELO!', 'GALING!', 'WOOO!', 'WAG SUMABIT!'],
    over: ['SABLAY!', 'TAYA KA NA!'], overLine: ['IKAW NAMAN ANG UUPO', 'SUMABIT SA DALIRI', 'BUKAS ULIT, PAGKATAPOS NG KLASE'],
    how: 'PINDUTIN NANG MATAGAL AT BITAWAN  -  TIKLOP SA ERE!',
  },

  music: { bpm: 132, root: 165, bass: [0, null, null, 0, 7, null, 5, null, 0, null, null, 0, 5, null, 7, null], lead: [12, null, 16, null, 19, 16, null, 14, 12, null, 14, 16, null, 12, null, null] },
};
