/* sipa/config.js - ALL game tuning lives here.
 * World units: x runs along the street with 0 in the middle; heights are measured up from
 * the ground. Time is in seconds. `h` below is the heat, see heat(). */
window.SP = window.SP || {};
SP.CONFIG = {
  title: ['SIPA'],
  tagline: 'BILANG LANG NANG BILANG, HUWAG IBAGSAK!',
  goalTime: 180, // when Nanay calls; after this nobody lasts long
  storageKey: 'daily-arcade.sipa.best',

  palette: {
    bg: '#8f8a84', ink: '#2a1a14', text: '#ffffff', dim: '#ffe9c4', yellow: '#ffd23f', chalk: '#fffdf2',
    red: '#e63946', blue: '#2a9df4', green: '#3aa655', pink: '#ff86bd', orange: '#ff8c1a', alert: '#ff5a4a', good: '#7dff8a',
  },
  streamers: ['#e63946', '#ffd23f', '#3aa655', '#2a9df4', '#ff86bd', '#ff8c1a', '#ffffff'], // the plastic strips

  /** 0 at the start, 1 at three minutes, then climbing fast. */
  heat: (t) => (t < 180 ? t / 180 : 1 + (t - 180) / 45),

  half: 225,                          // the sipa always comes down this close to the middle
  player: { speed: 470, grip: 16 },   // how fast you shuffle, how quickly you get going

  sipa: {
    gravity: 2300,
    fall: (h) => 550 + 230 * Math.min(h, 1) + 120 * Math.max(0, h - 1),               // the streamers brake it: top falling speed
    apex: (h) => [330 - 105 * Math.min(h, 1), 400 - 20 * Math.min(h, 1)],              // how high a kick goes: [lowest, highest]
    drift: {                                                                          // how far from here the next one lands
      sakto: (h) => 45 + 100 * Math.min(1.4, h), ayos: (h) => 95 + 125 * Math.min(1.4, h), salo: (h) => 170 + 70 * Math.min(1.4, h),
    },
    angle: 95,                                                                        // a kick that is off the beat also flies off to the side
  },

  kick: {
    sakto: 0.045, early: 0.115, late: (h) => 0.085 - 0.025 * Math.min(h, 1), // seconds either side of the perfect moment; later than `late` is a SALO save
    ignore: 0.34,                            // presses longer before it than this do nothing (so a finger can rest)
    reach: 66, saveReach: 104,               // how far from the foot the sipa can be
    miss: 0.3,                               // off balance after kicking air
    floor: 5,                                // lower than this it is on the ground
  },
  /** The kicks the barkada asks for: height of the perfect moment, bonus, and how often (after `from` seconds). */
  tricks: {
    paa: { z: 82, points: 0, from: 0, rate: () => 1 },
    tuhod: { z: 112, points: 40, from: 22, rate: (h) => 0.12 + 0.2 * h },
    likod: { z: 68, points: 60, from: 48, rate: (h) => 0.08 + 0.24 * h },
  },
  /** Gusts push the sipa sideways halfway through its flight. */
  wind: { from: 38, chance: (h) => 0.18 + 0.5 * Math.min(1.2, h), push: (h) => 240 + 620 * Math.min(1.5, h) },

  lives: { start: 3, max: 3, everyClean: 40 }, // a clean stretch wins one back
  points: { ayos: 10, sakto: 25, salo: 60 },
  combo: { step: 10, bonus: 0.5, maxMul: 5 },  // score x(1 + bonus per `step` kicks in a row)
  milestones: { every: 50, small: 10 },        // big flash, small flash
  slowmoEvery: 1.2,

  // The demo bot: sees where the sipa is going, but its feet and timing get shakier.
  bot: {
    timing: (h) => 0.021 + 0.016 * Math.min(h, 1) + 0.03 * Math.max(0, h - 1), // mistakes on the beat, seconds
    aim: (h) => 13 + 13 * h,            // mistakes in where it stands
    react: (h) => 0.12 + 0.05 * h,      // before it starts moving
    lapse: (h) => 0.03 + 0.045 * Math.min(h, 1) + 0.2 * Math.max(0, h - 1), // chance it is caught napping and has to lunge for it
    scramble: (h) => 0.064 - 0.01 * h,  // how late such a lunge can be, seconds; the ground is about 0.05 away at first, 0.04 later
  },

  // Where and when it is played: looks only (engine/scenery.js). Remove the line for the plain kanto.
  scene: { setting: 'plaza', time: 'hapon', props: ['jeepney', 'sorbetes', 'taho', 'cat'] },

  // The afternoon wears on: a tint laid over the street
  sky: [
    { at: 0, tint: '#fff2c0', a: 0 }, { at: 90, tint: '#ffd98a', a: 0.05 }, { at: 140, tint: '#ff9d4a', a: 0.15 },
    { at: 180, tint: '#c8508a', a: 0.24 }, { at: 215, tint: '#4a3a8a', a: 0.34 },
  ],

  words: {
    sakto: 'SAKTO!', salo: 'SALO!', danger: 'DELIKADO!', drop: 'BAGSAK!', early: 'ANG AGA!', far: 'ANG LAYO!', great: 'GALING!',
    trick: { tuhod: 'TUHOD!', likod: 'SA LIKOD!' }, wind: ['HUMAHANGIN NA!', 'BANTAYAN KUNG SAAN BABAGSAK'], comboLost: 'PUTOL ANG COMBO', life: '+1 BUHAY',
    lives: 'BUHAY', count: 'SIPA', start: ['HANDA NA?', 'TUMAPAT, TAPOS SUMIPA PAGLIIT NG BILOG!'], again: 'ISA PA!',
    last: ['HULING BUHAY!', 'INGAT, BES'], dusk: ['UWI NA RAW!', 'TAWAG KA NA NI NANAY. ISA PA!'],
    cheer: ['KAYA MO YAN!', 'WAG IBAGSAK!', 'TAASAN MO!', 'GALING!', 'WOOO!', 'BILANG!'],
    milestone: ['GALING!', 'LUPIT!', 'ANG TINDI!', 'HINDI NAUUBOS!'],
    over: 'BAGSAK!', overCount: (n) => n + ' ANG SIPA MO!', overLine: ['HUGASAN MO MUNA ANG TUHOD MO', 'GUMULONG SA KANAL ANG TINGGA', 'BUKAS ULIT, PAGKATAPOS NG KLASE'],
    how: 'KALIWA / KANAN PARA TUMAPAT  -  SPACE O PINDOT PARA SUMIPA',
  },

  music: { bpm: 126, root: 196, bass: [0, null, 7, null, 0, null, 7, 5, 0, null, 7, null, 5, null, 7, null], lead: [12, 16, null, 19, null, 16, 21, null, 19, null, 16, null, 14, 12, null, null] },
};

/** 'ISA', 'LABING-ISA', "DALAWAMPU'T ISA", 'SANDAAN AT ISA': what the barkada shouts. */
SP.bilang = (n) => {
  const one = ['', 'ISA', 'DALAWA', 'TATLO', 'APAT', 'LIMA', 'ANIM', 'PITO', 'WALO', 'SIYAM'], ten = ['', 'SAMPU', 'DALAWAMPU', 'TATLUMPU', 'APATNAPU', 'LIMAMPU', 'ANIMNAPU', 'PITUMPU', 'WALUMPU', 'SIYAMNAPU'];
  const teen = ['', 'LABING-ISA', 'LABINDALAWA', 'LABINTATLO', 'LABING-APAT', 'LABINLIMA', 'LABING-ANIM', 'LABIMPITO', 'LABINGWALO', 'LABINSIYAM'];
  if (n >= 1000) return String(n);
  const h = Math.floor(n / 100), r = n % 100, t = Math.floor(r / 10), u = r % 10;
  const low = r > 10 && r < 20 ? teen[u] : t ? ten[t] + (u ? "'T " + one[u] : '') : one[u];
  const hun = h === 1 ? 'SANDAAN' : h ? one[h] + (/[AEIOU]$/.test(one[h]) ? 'NG DAAN' : ' NA RAAN') : '';
  return hun && low ? hun + ' AT ' + low : hun || low;
};
