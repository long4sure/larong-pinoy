/* chinese-garter/config.js - ALL game tuning lives here.
 * World units: x = 0 is the middle of the garter, heights are measured up from the ground.
 * Time is in seconds. `h` below is the heat, see heat(). */
window.CG = window.CG || {};
CG.CONFIG = {
  title: ['CHINESE', 'GARTER'],
  tagline: 'MULA TUHOD HANGGANG TAAS-KAMAY!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.chinese-garter.best',

  palette: {
    bg: '#8f8a84', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
    garter: '#ff3f8f', goma: '#ffd23f', // the garter and its rubber-band stripes
  },

  /** 0 at the start, 1 at three minutes, then climbing fast. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 50),

  /* The ladder. h = garter height; need = patterns to clear before it goes up.
   * Patterns, one character per HALF beat:
   *   T  talon (press anywhere)      L R  hop left / right (press that side)
   *   K= kawit (hold while the = lasts, let go at the end)      .  rest
   * Half of the time a pattern is played mirrored (L and R swapped). */
  levels: [
    { id: 'tuhod', name: 'TUHOD', h: 42, need: 4, patterns: ['T.T.T', 'T...T.T', 'T.T...T'] },
    { id: 'hita', name: 'HITA', h: 64, need: 5, hint: ['MAY KALIWA AT KANAN!', 'PINDUTIN ANG GILID NA ITINUTURO'], patterns: ['T.L.R', 'L.R.T.T', 'T.T.L.R', 'L...R.T'] },
    { id: 'baywang', name: 'BAYWANG', h: 88, need: 6, hint: ['MAY KAWIT NA!', 'PINDUTIN NANG MATAGAL, BITAW SA DULO'], patterns: ['K==.T.T', 'T.K==.L', 'L.R.K==', 'T.L.R.T'] },
    { id: 'dibdib', name: 'DIBDIB', h: 112, need: 6, hint: ['MAY MABILIS NA!', 'DALAWANG TALONG MAGKADIKIT'], patterns: ['T.TT.T', 'L.R.TT.T', 'K==.L.R', 'TT.K==.T', 'L.L.R.R'] },
    { id: 'leeg', name: 'LEEG', h: 140, need: 7, patterns: ['TT.TT.T', 'L.R.TT.T', 'K==.TT.L', 'R.L.K==.T', 'LR.T.LR'] },
    { id: 'taaskamay', name: 'TAAS-KAMAY', h: 254, need: 6, patterns: ['L.R.TT.K==', 'TT.LR.TT', 'K==.K==.TT', 'LR.T.K==.T', 'TTT.L.R.T', 'R.TT.LR.T'] }, // then once more around, faster
  ],

  beat: (h) => Math.max(0.33, 0.62 - 0.15 * Math.min(1, h) - 0.07 * Math.max(0, h - 1)), // seconds per beat; the music follows
  lead: 2,                                            // beats of rest before a pattern starts
  approach: (h) => 1.75 - 0.5 * Math.min(1, h),       // how long a beat is on its way to the ring
  /** How far off the beat you may press: `clean` = LUSOT, up to `graze` = DAPLIS, beyond = SABIT. */
  clean: (h) => Math.max(0.04, 0.105 - 0.04 * Math.min(1, h) - 0.016 * Math.max(0, h - 1)),
  graze: (h) => Math.max(0.06, 0.185 - 0.065 * Math.min(1, h) - 0.03 * Math.max(0, h - 1)),
  early: 0.42,                                        // a press further ahead than this is just a hop
  release: 1.35,                                      // letting go of a kawit is this much easier

  garter: { half: 232, deep: 12, sway: (level) => Math.max(0, level - 2) * 3.4, swayRate: 3.4 }, // where the holders stand; it bobs from DIBDIB up
  jump: { over: 44, graze: 5, air: 0.5, side: 96 },   // height above the garter, longest hop, how far L and R go

  lives: { start: 3, max: 3, everyClean: 7 },         // this many patterns in a row: a friend saves you
  points: { beat: 50, kawit: 120, daplis: 25, clear: 200, perfect: 150, level: 1500, over: 5000 },
  combo: { step: 10, bonus: 0.5, maxMul: 5 },         // score x(1 + bonus per `step` clean beats in a row)
  slowmoEvery: 3,

  // The demo bot: hears the beat, but its feet get tired.
  bot: {
    shaky: (h) => 0.037 + 0.021 * h,                  // usual timing mistake, seconds
    slip: (h) => 0.007 + 0.013 * h * h,               // chance to be far off, or to pick the wrong side
  },

  // The afternoon wears on: a tint laid over the street
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 100, tint: '#ffd98a', a: 0.05 }, { at: 150, tint: '#ff9d4a', a: 0.13 },
    { at: 185, tint: '#d8608a', a: 0.2 }, { at: 220, tint: '#5a4a9a', a: 0.28 },
  ],

  words: {
    clear: 'LUSOT!', perfect: 'ANG LINIS!', daplis: 'DAPLIS!', snag: 'SABIT!', early: 'ANG AGA!', late: 'NAHULI KA!', wrong: 'SA KABILA!', letgo: 'BUMITAW KA!',
    kawit: 'KAWIT!', up: 'TAAS PA!', again: 'ISANG IKOT PA!', comboLost: 'PUTOL ANG COMBO', life: 'SALBA! +1 BUHAY',
    lives: 'BUHAY', round: 'IKOT', start: ['HANDA NA?', 'PINDUTIN PAG TUMAPAT SA BILOG!'],
    last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    count: ['ISA!', 'DALAWA!', 'TATLO!', 'APAT!', 'LIMA!', 'ANIM!', 'PITO!'],
    cheer: ['TALON!', 'KAYA MO YAN!', 'SABAY SA PALAKPAK!', 'GALING!', 'WOOO!', 'WAG SUMABIT!', 'TAASAN PA!'], top: ['TAAS-KAMAY!', 'ANG GALING!', 'GRABE!', 'IDOL!'],
    over: ['SABIT KA!', 'UBOS ANG BUHAY MO!'], overLine: ['IKAW NAMAN ANG HAHAWAK', 'NAPUTOL ANG GOMA NI ATE', 'BUKAS ULIT SA RECESS'],
    how: 'PINDUTIN SA TAMANG ORAS  -  WAG SUMABIT!',
  },

  // Played on the game's own beat, so it speeds up with the garter
  music: { root: 196, bass: [0, null, null, 0, 7, null, null, null, 5, null, null, 5, 7, null, 7, null], lead: [12, null, 12, 14, 16, null, 14, null, 12, null, 9, null, 7, null, 9, null] },
};
