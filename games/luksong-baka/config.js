/* luksong-baka/config.js - ALL game tuning lives here.
 * World units: x runs along the court with the baka at 0, heights are measured up from the floor.
 * Time is in seconds. `h` below is the heat, see heat(). */
window.LB = window.LB || {};
LB.CONFIG = {
  title: ['LUKSONG', 'BAKA'],
  tagline: 'TALON, TULAK, LAMPAS!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.luksong-baka.best',

  palette: {
    bg: '#5fa38f', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },

  // Where and when it is played: looks only (engine/scenery.js)
  scene: { setting: 'covered-court', time: 'tanghali', props: ['buko@-170', 'softdrinks@92', 'tricycle', 'sorbetes'], signs: ['barangay', 'kilig', 'load', 'yelo'] },

  /** 0 at the start, 1 at three minutes, then climbing fast. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 50),

  /* How the baka stands. back = where your hands land, top = what you must get over,
   * need = clears before it changes stance (it creeps up a little after every one),
   * tight = how much harder the timing is than in the first stance. */
  stances: [
    { id: 'nakayuko', name: 'NAKAYUKO', back: 66, top: 70, need: 8, tight: 1 }, // one press: the push comes by itself
    { id: 'kamay', name: 'KAMAY-SA-TUHOD', back: 92, top: 104, need: 14, tight: 0.94, hint: ['DALAWANG PINDOT NA!', 'TALON SA GUHIT, TULAK SA LIKOD'] },
    { id: 'baba', name: 'BABA', back: 114, top: 146, need: 17, tight: 0.88 },
    { id: 'tayo', name: 'TAYO', back: 128, top: 196, need: 8, tight: 0.82 }, // then once more around, on tiptoe
  ],
  creep: 0.55,   // how far it rises towards the next stance before really getting there
  tiptoe: 9,     // extra height for each round after TAYO, up to three

  run: { from: 520, speed: (h) => 400 + 130 * Math.min(h, 1) + 90 * Math.max(0, h - 1), vary: 0.07, turn: 0.26 },
  reach: (h) => 0.44 - 0.1 * Math.min(1, h) - 0.03 * Math.max(0, Math.min(1, h - 1)), // from take-off to hands on the back
  vault: { plant: 46, gravity: 3100, glide: 0.62, over: 44, graze: 4 },   // where you plant from, how you fly, how high above the top

  /** How far off a press may be: `clean` = LAMPAS, up to `graze` = DAPLIS, beyond = BAGSAK. */
  clean: (h) => Math.max(0.04, 0.115 - 0.043 * Math.min(1, h) - 0.02 * Math.max(0, h - 1)),
  graze: (h) => Math.max(0.06, 0.19 - 0.065 * Math.min(1, h) - 0.035 * Math.max(0, h - 1)),
  early: 0.34,                                 // a press further ahead than this is just a little skip

  lives: { start: 3, max: 3, everyClean: 12 }, // this many clean vaults in a row win one back
  points: { clear: 100, clean: 60, daplis: 30, stance: 1500, over: 5000 },
  combo: { step: 5, bonus: 0.5, maxMul: 5 },   // score x(1 + bonus per `step` clean vaults in a row)
  slowmoEvery: 2.6,

  // The demo bot: knows both moments, but its legs get tired.
  bot: {
    shaky: (h) => 0.036 + 0.017 * h,           // usual timing mistake, seconds
    slip: (h) => 0.004 + 0.015 * h * h,        // chance to be badly off
  },

  // The afternoon wears on: a tint laid over the court
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 100, tint: '#ffd98a', a: 0.04 }, { at: 150, tint: '#ff9d4a', a: 0.1 },
    { at: 185, tint: '#d8608a', a: 0.15 }, { at: 220, tint: '#5a4a9a', a: 0.22 },
  ],

  words: {
    clear: 'LAMPAS!', clean: 'LUSOT!', daplis: 'DAPLIS!', fall: 'BAGSAK!', early: 'ANG AGA!', late: 'NAHULI KA!', weak: 'WALANG TULAK!',
    jump: 'TALON!', push: 'TULAK!', up: 'TUMATAAS ANG BAKA!', again: 'TUMINGKAYAD PA!', comboLost: 'PUTOL ANG COMBO', life: 'SALBA! +1 BUHAY',
    lives: 'BUHAY', start: ['HANDA NA?', 'PINDUTIN PAGDATING SA GUHIT!'],
    last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    count: ['ISA!', 'DALAWA!', 'TATLO!', 'APAT!', 'LIMA!', 'ANIM!', 'PITO!', 'WALO!', 'SIYAM!', 'SAMPU!', 'LABING-ISA!', 'LABINDALAWA!', 'LABINTATLO!', 'LABING-APAT!', 'LABINLIMA!', 'LABING-ANIM!'],
    cheer: ['TALON!', 'KAYA MO YAN!', 'BUWELO!', 'GALING!', 'WOOO!', 'LUKSO NA!', 'TAASAN PA!'], top: ['ANG TAAS NA!', 'GRABE!', 'IDOL!', 'LUMILIPAD!'],
    over: ['BAGSAK KA!', 'UBOS ANG BUHAY MO!'], overLine: ['IKAW NAMAN ANG BAKA', 'MASAKIT ANG PUWET', 'BUKAS ULIT, SA COURT'],
    how: 'TALON SA GUHIT, TULAK SA LIKOD  -  WAG BABAGSAK!',
  },

  music: { bpm: 138, root: 175, bass: [0, null, 0, null, 7, null, 0, null, 5, null, 5, null, 7, null, 10, null], lead: [12, 12, null, 16, null, 19, null, 16, 17, null, 16, null, 14, null, 7, null] },
};
