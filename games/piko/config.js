/* piko/config.js - ALL game tuning lives here.
 * World units: the court runs up the screen from the start line at y = 0; x = 0 is its middle.
 * Time is in seconds. `h` below is the heat, see heat(). */
window.PK = window.PK || {};
PK.CONFIG = {
  title: ['PIKO'],
  tagline: 'IHAGIS ANG PAMATO, LUNDAGIN ANG KAHON!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.piko.best',

  palette: {
    bg: '#9d9892', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
    boxes: ['#ffd23f', '#ff86bd', '#5cc8ff', '#8fe06a', '#ffb03a', '#c79bff', '#ff8a7a', '#6fe0d0', '#fff3b8'], // chalk colour of box 1..8 and langit
  },

  // Where and when it is played: looks only (engine/scenery.js)
  scene: { setting: 'eskinita', time: 'umaga', props: ['pandesal', 'taho', 'cat'], signs: ['aling-nena', 'mang-berto', 'load', 'ihi', 'halalan'] },

  /** 0 at the start, 1 at three minutes, then climbing fast. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 50),

  /* The chalk court, from the start line up. One number = one foot, two numbers = both feet. The last row is LANGIT. */
  court: { rows: [[1], [2], [3], [4, 5], [6], [7, 8], [9]], deep: 88, wide: 124, langit: 96, start: 56 },
  /** First time round you turn back just past your pamato; after that it is langit every time. */
  turnAt: (row, ikot) => (ikot ? 6 : Math.min(6, row + 1)),

  toss: {
    speed: (h) => 400 + 130 * Math.min(1, h) + 90 * Math.max(0, h - 1),  // how fast the aim slides up the court while you hold
    past: 70,                                                          // how far beyond langit it goes before coming back
    sway: (h) => 6 + 24 * Math.min(1.4, h), swayRate: 2.7,             // and how much it drifts from side to side
    from: 56, wait: 0.16,                                              // it starts at your feet, after a moment; let go before the start line and nothing is thrown
    size: 11, clean: 17,                                               // half a pamato; this near the middle is SAPOL
    air: 0.55,
  },
  hop: {
    speed: (h) => 205 + 95 * Math.min(1, h) + 70 * Math.max(0, h - 1), // how fast the footprint moves to the next box
    far: 1.5,                                                          // faster when there is a box to skip
    past: 0.62,                                                        // how far beyond the box it goes, in steps
    ok: (h) => 33 - 5 * Math.min(1, h) - 3 * Math.max(0, h - 1),       // from the middle: further than this is on the line
    edge: (h) => 7 + 2 * Math.min(1.5, h),                             // the last bit before the line makes you wobble
    clean: 13, air: (h) => 0.24 - 0.05 * Math.min(1, h), skip: 20,     // sooner than `skip` is only a twitch, not a hop
  },
  balance: {
    last: (h) => 2.5 - 0.8 * Math.min(1, h) - 0.3 * Math.max(0, Math.min(1, h - 1)), // seconds you can stand on one foot
    save: (h) => 0.62 - 0.2 * Math.min(1, h),                          // time to steady a wobble
  },

  lives: { start: 3, max: 3 },                  // finishing a whole court wins you a bahay, and a buhay back
  points: { toss: 100, sapol: 80, hop: 20, clean: 20, save: 50, round: 200, langit: 1000, bahay: 5000, over: 5000 },
  combo: { bonus: 0.5, maxMul: 5 },             // score x(1 + bonus per round cleared in a row)
  slowmoEvery: 2.2,

  // The demo bot: aims for the middle, but its legs get tired.
  bot: {
    toss: (h) => 0.031 + 0.012 * h,             // usual mistakes, seconds
    hop: (h) => 0.031 + 0.0115 * h,
    react: [0.12, 0.3],                         // how fast it steadies itself
    slip: (h) => 0.001 + 0.006 * h * h,         // chance to be badly off
  },

  // The morning wears on: a tint laid over the alley
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 100, tint: '#ffd98a', a: 0.05 }, { at: 150, tint: '#ff9d4a', a: 0.1 },
    { at: 185, tint: '#d8608a', a: 0.15 }, { at: 220, tint: '#5a4a9a', a: 0.22 },
  ],

  words: {
    in: 'PASOK!', sapol: 'SAPOL!', clear: 'LAMPAS!', great: 'GALING!', miss: 'SAYANG!', step: 'TAPAK!', wobble: 'DELIKADO!', saved: 'BALANSE!', fall: 'NATUMBA!',
    line: 'SA LINYA!', out: 'SA LABAS!', other: 'MALING KAHON!', tired: 'NANGAWIT ANG PAA!', pick: 'PULOT!', left: 'KALIWA!', right: 'KANAN!',
    langit: 'LANGIT!', bahay: 'MAY BAHAY KA NA!', bahaySub: '+1 BUHAY. ULIT, HANGGANG LANGIT LAGI!', bahayFull: 'ULIT, HANGGANG LANGIT LAGI!',
    box: 'KAHON', round: 'IKOT', lives: 'BUHAY', steady: 'PINDUTIN! BUMALANSE!',
    toss: 'PINDUTIN NANG MATAGAL, BITAW SA', hop: 'PINDUTIN PAG NASA LOOB NG KAHON ANG PAA', side: 'SA GILID NA WALANG PAMATO', bar: 'BALANSE',
    last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    count: ['ISA!', 'DALAWA!', 'TATLO!', 'APAT!', 'LIMA!', 'ANIM!', 'PITO!', 'WALO!', 'LANGIT!'],
    cheer: ['KAYA MO YAN!', 'WAG TATAPAK!', 'GALING!', 'WOOO!', 'ISANG PAA LANG!', 'DAHAN-DAHAN!', 'LUNDAG!'], top: ['MALAPIT NA!', 'GRABE!', 'IDOL!', 'LANGIT NA YAN!'],
    over: { step: 'NATAPAK KA SA LINYA!', toss: 'SABLAY ANG HAGIS!', fall: 'NATUMBA KA!' }, over2: 'UBOS ANG BUHAY MO!', overLine: ['IKAW NAMAN ANG TAGA-GUHIT', 'NABURA ANG TISA', 'BUKAS ULIT, SA ESKINITA'],
    how: 'IHAGIS SA KAHON, LUNDAGIN PABALIK  -  WAG TATAPAK SA LINYA!',
  },

  music: { bpm: 126, root: 196, bass: [0, null, null, 7, null, null, 0, null, 5, null, null, 9, null, 7, null, null], lead: [16, null, 19, null, 16, 14, 12, null, 14, null, 17, null, 14, null, 11, null] },
};
