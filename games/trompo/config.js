/* trompo/config.js - ALL game tuning lives here.
 * World units, the ring seen from above with its middle at 0,0. You throw from below (positive y).
 * Speeds are units per second, spin goes from 0 to 100. `h` below is the heat, see heat(). */
window.TR = window.TR || {};
TR.CONFIG = {
  title: ['TROMPO'],
  tagline: 'IHAGIS, PAIKUTIN, PALABASIN SILA!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.trompo.best',
  // Where and when it is played: looks only (engine/scenery.js). Remove the line for a plain floor.
  scene: { setting: 'plaza', time: 'hapon', props: ['sorbetes', 'soda@-250', 'cat'] },

  palette: {
    bg: '#b98a5c', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. Everything below uses it. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 60),

  ring: { r: (h) => Math.max(185, 290 - 62 * Math.min(h, 1) - 26 * Math.max(0, h - 1)) }, // it is drawn smaller every round
  view: { squash: 0.84, far: -330 }, // the floor leans back a little; far = where the plaza floor ends

  physics: {
    drag: 1.5,                   // share of the speed lost every second: tops glide
    lip: 550,  lipWide: 34,      // the chalk is a groove: it brakes whatever slides outwards over the last bit
    bounce: 0.92,                // how lively a clack is (1 = loses nothing)
    kick: 150,                   // spinning tops throw each other off by at least this much
    twist: 0.22,                 // and a little sideways, the way they turn
    weak: 0.45,                  // a top that hardly spins weighs this share of its real weight
    cost: 0.008,                 // spin lost per unit of impact speed
    hitter: 0.45,                // the one that rams pays only this share of it
    step: 8,                     // never move further than this between collision checks
  },

  launch: {
    charge: 0.85,                // seconds of winding to a full string; hold on and it slackens again
    sweet: [0.8, 0.95],          // let go in here: SWAK!
    spin: [48, 88], perfect: 100, over: 74, // spin at no power / just below the sweet spot, in it, past it
    speed: [120, 430],           // how fast it lands
    from: 175, fly: 0.36, spread: 0.55, turn: 1.1, // hand to ring edge, seconds in the air, widest angle, keyboard turning speed
    limit: 4,                    // seconds before it slips out of your hand
  },
  me: { r: 37, mass: 1.25, push: 1150, top: 320, tired: 0.5 }, // steering force and speed; `tired` = share left when the spin is gone
  lunge: { speed: 330, cost: 3, every: 0.9, tap: 0.2 },     // BANGGA: a tap throws you that way
  drain: (h) => 2.7 + 1.8 * Math.min(h, 1) + 13 * Math.max(0, h - 1), // spin lost every second
  refill: (h) => Math.max(7, 29 - 8 * h),                       // spin won back per rival knocked out

  rivals: {
    count: (h) => Math.min(8, Math.round(2 + 3.2 * h + 3 * Math.max(0, h - 1))),
    push: (h) => 330 + 300 * h, top: (h) => 190 + 110 * h,      // how hard and how fast they move
    chase: (h) => Math.min(0.95, 0.3 + 0.5 * h),                // chance that one comes for you when it changes its mind
    drain: 2.2,
    kinds: { // r = size, m = weight, go = how nimble, points; w = how common, from = heat it first shows up
      kahoy: { r: 34, m: 1, go: 1, points: 100, from: 0, w: 5 },
      liksi: { r: 27, m: 0.7, go: 1.45, points: 150, from: 0.18, w: 3 },
      bigat: { r: 45, m: 2.1, go: 0.72, points: 300, from: 0.34, w: 2.4 },
      ginto: { r: 34, m: 1, go: 1.2, points: 500, from: 0.1, w: 0.8 },
    },
  },
  slope: { from: 0.28, chance: (h) => 0.3 + 0.35 * h, pull: (h) => 70 + 75 * h, turn: 0.35 }, // HILIG: the floor leans, and the lean goes round
  cans: { from: 0.42, count: (h) => Math.min(3, Math.floor((h - 0.42) / 0.33) + 1), r: 25 },   // LATA: cans in the ring, everything bounces off

  lives: { start: 3, max: 3, every: 3 }, // trompos in your bag; one comes back after this many rounds cleared in a row
  points: { clear: 300, spin: 4, near: 150 },
  combo: { step: 3, bonus: 0.5, maxMul: 5 },  // score x(1 + bonus per `step` rivals out without losing a trompo)
  chain: 1.5,                                 // rivals out within this many seconds of each other: DOBLE!
  edge: { zone: 12, fast: 100 },               // this close to the chalk and moving out this fast: DELIKADO!
  low: 26,                                    // below this much spin it starts to wobble
  slowmoEvery: 1.5,

  // The demo bot: gets behind a rival and pushes outwards; its hand gets worse with the heat.
  bot: {
    think: [0.3, 0.55], power: (h) => 0.05 + 0.05 * h,           // pause before winding, mistakes when letting go
    react: (h) => 0.09 + 0.09 * Math.min(h, 1.5), aim: (h) => 0.16 + 0.3 * h, // seconds between decisions, steering mistakes in radians
    careful: (h) => Math.min(0.94, 0.9 + 0.02 * h),                 // share of the ring it dares to use
  },

  words: {
    out: ['LABAS!', 'TALSIK!', 'TAOB!'], multi: { 2: 'DOBLE!', 3: 'TRIPLE!', 4: 'APATAN!', 5: 'LIMAHAN!' }, mega: 'SABOG LAHAT!', gold: 'GINTONG TROMPO!',
    perfect: 'SWAK!', weak: 'MAHINA...', over: 'SOBRA!', slip: 'DUMULAS!', ram: 'BANGGA!', near: 'DELIKADO!', safe: 'LIGTAS!', low: 'GUMIGEWANG NA!',
    dead: 'PATAY!', lost: 'LABAS KA!', tired: 'NAPAGOD', clear: 'UBOS SILA!', comboLost: 'PUTOL ANG COMBO', life: '+1 TROMPO',
    ring: 'BILOG', won: 'LABAS', lives: 'BUHAY', spin: 'IKOT', start: ['BILOG 1', 'PINDUTIN NANG MATAGAL, BITAWAN SA BERDE'], steer: 'HILAHIN PARA UMIWAS, TAPIK PARA BUMANGGA',
    slope: ['HILIG ANG PLAZA!', 'DUMUDULAS ANG LAHAT'], cans: ['MAY LATA SA BILOG!', 'TUMATALBOG DIYAN'], bigat: ['MABIGAT ITO!', 'SA GILID MO ITULAK'], next: ['ISA PANG BILOG!', 'MAS MARAMI NA SILA'],
    last: ['HULING TROMPO!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['BANGGAIN MO!', 'IKOT PA!', 'SA GILID!', 'GALING!', 'WOOO!', 'YUNG DILAW!', 'LAKASAN MO!'],
    overSpin: ['PATAY ANG', 'TROMPO MO!'], overOut: ['UBOS ANG', 'BUHAY MO!'], overLine: ['PALITAN MO NA ANG PAKO', 'BIBILI ULIT KAY MANG KANOR', 'BUKAS ULIT, PAGKATAPOS NG KLASE'],
    how: 'PINDUTIN AT BITAWAN PARA IHAGIS, HILAHIN PARA PAANDARIN',
  },

  music: { bpm: 128, root: 165, bass: [0, null, 0, 7, null, 0, null, 5, 0, null, 3, null, 5, null, 7, null], lead: [12, null, 12, 15, null, 19, null, 15, 17, null, 15, null, 12, 10, null, 7] },
};
