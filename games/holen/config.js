/* holen/config.js - ALL game tuning lives here.
 * World units, seen from above: the chalk line you shoot from is y = 0 and the ring lies up
 * the lot (negative y). Speeds are units per second. `h` below is the heat, see heat(). */
window.HL = window.HL || {};
HL.CONFIG = {
  title: ['HOLEN'],
  tagline: 'ASINTA, PITIK, PALABASIN SA BILOG!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.holen.best',

  palette: {
    bg: '#b98a5c', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },
  marbles: [ // [glass, swirl, second swirl]
    ['#2a7de0', '#ffd23f', '#ffffff'], ['#e63946', '#ffffff', '#ffb3a0'], ['#2fa56a', '#ffd23f', '#d8ffd0'], ['#8a4fd0', '#ff86bd', '#ffffff'],
    ['#ff8c1a', '#7a2a1a', '#ffe9a0'], ['#25b7c4', '#ffffff', '#0b5f86'], ['#ff6fae', '#ffffff', '#b3246e'],
  ],

  /** 0 at the start, 1 at three minutes, then climbing fast. Everything below uses it. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 60),

  field: { w: 500, far: -610 },   // the lot: marbles that leave it are gone; back of the lot
  ring: { y: -335, r: (h) => 192 - 44 * Math.min(h, 1) - 14 * Math.max(0, h - 1) }, // it is drawn smaller every time

  physics: {
    friction: 520, rough: 2.6,    // rolling slows by this much every second; this many times more outside the ring
    bounce: 0.94,                 // how lively the clack is (1 = loses nothing)
    pamato: { r: 23, mass: 1.75, roll: 0.62 }, // your shooter is bigger, heavier, and rolls on (share of the friction)
    step: 7,                      // never move further than this between collision checks
  },
  flick: {
    speed: [470, 1420],           // at no power / full power
    pull: 185, spread: 0.72,      // drag length for full power, widest angle
    charge: 0.95, turn: 0.6,      // keyboard: seconds to full power, turning speed
    limit: (h) => Math.max(2.1, 7 - 3.6 * h),    // seconds before your thumb slips
    sway: (h) => 0.003 + 0.012 * h,              // how much the hand shakes
    show: (h) => Math.max(0.42, 1 - 0.55 * h),   // how much of the path you can see
    walk: (h) => 60 + 100 * Math.min(1, h),      // how far along the line the next shot starts
  },

  /** What is in the ring. count and size change with the heat; each shape needs `from` heat. */
  rings: {
    count: (h) => Math.min(12, Math.round(5 + 5.5 * h)),
    size: (h) => 20 - 3.6 * Math.min(h, 1) - 1.2 * Math.max(0, h - 1),
    shapes: { kumpol: { from: 0, w: 3 }, krus: { from: 0.05, w: 2 }, bilog: { from: 0.12, w: 2 }, hanay: { from: 0.2, w: 2 }, kalat: { from: 0.35, w: 3 } },
    gold: 0.4,                                   // chance one of them is golden
    spin: { from: 0.38, chance: (h) => 0.25 + 0.35 * h, speed: (h) => 0.35 + 0.35 * h }, // UMIIKOT: the whole set turns until you hit it
    slope: { from: 0.22, chance: (h) => 0.25 + 0.45 * h, pull: (h) => 70 + 110 * h },    // HILIG: the ground leans, everything rolling curves
  },

  lives: { start: 3, max: 4 },  // holens in your bag. Knock nothing out: lose one. Clear a ring
                                // cleanly (no SABLAY, pamato never left inside): win one.
  points: { out: 100, gold: 500, clear: 500 },
  combo: { step: 4, bonus: 0.5, maxMul: 5 },     // score x(1 + bonus per `step` good flicks in a row)
  daplis: 16,                   // daylight between pamato and target that counts as a near miss (so does a thin brush)
  slowmoEvery: 1.4,

  // The demo bot: plays every flick in its head first, then its thumb is a little off.
  bot: {
    think: [0.4, 0.85], pull: 0.4, tries: 6, // seconds to look, seconds to draw back, flicks imagined per step
    angle: (h) => 0.029 + 0.055 * Math.min(h, 1) + 0.08 * Math.max(0, h - 1),  // aiming mistakes, radians
    power: (h) => 0.05 + 0.05 * h,                                            // and share of full power
  },

  // The afternoon wears on: a tint laid over the lot
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 90, tint: '#ffd98a', a: 0.05 }, { at: 140, tint: '#ff9d4a', a: 0.15 },
    { at: 180, tint: '#c8508a', a: 0.24 }, { at: 215, tint: '#4a3a8a', a: 0.34 },
  ],

  words: {
    out: ['LABAS!', 'TAMA!', 'AYOS!'], multi: { 2: 'DOBLE!', 3: 'TRIPLE!', 4: 'APATAN!', 5: 'LIMAHAN!' }, mega: 'SABOG LAHAT!', gold: 'GINTONG HOLEN!',
    miss: 'SABLAY!', daplis: 'DAPLIS!', edge: ['MUNTIK NA!', 'SAYANG!'], stuck: 'NAIWAN SA LOOB!', slow: 'DULAS DALIRI!', clear: ['UBOS ANG BILOG!', 'MALINIS! +1 HOLEN'],
    comboLost: 'PUTOL ANG COMBO', ring: 'BILOG', won: 'KUHA', lives: 'HOLEN', start: ['BILOG 1', 'HILAHIN PABALIK, ASINTAHIN, BITAWAN!'], line: 'DITO TITIRA',
    spin: ['UMIIKOT SILA!', 'ABANGAN ANG TIYEMPO'], slope: ['HILIG ANG LUPA!', 'LILIKO ANG GULONG'], small: ['MAS MALIIT NA!', 'DAHAN-DAHAN SA ASINTA'], next: ['ISA PANG BILOG!', 'MAS MARAMI NA SILA'],
    last: ['HULING HOLEN!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['PITIK NA!', 'ASINTA!', 'DAHAN-DAHAN!', 'YUNG GITNA!', 'GALING!', 'WOOO!', 'AKIN YUNG PULA!'],
    over: ['UBOS ANG', 'HOLEN MO!'], overLine: ['TALO KA! BALATO NAMAN DIYAN', 'BIBILI ULIT KAY ALING BEBANG', 'BUKAS ULIT, PAGKATAPOS NG KLASE'],
    how: 'HILAHIN PABALIK AT BITAWAN PARA PUMITIK',
  },

  music: { bpm: 118, root: 175, bass: [0, null, null, 7, 0, null, 5, null, 3, null, null, 7, 5, null, 7, null], lead: [12, null, 15, null, 19, null, 17, 15, 12, null, 10, null, 12, 15, null, null] },
};
