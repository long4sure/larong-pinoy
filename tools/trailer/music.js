/* tools/trailer/music.js - the trailer's tune, played on the shared synth (engine/audio.js). No sound files.
 * Each beat of the trailer picks a style: 'simula' (light), 'sabay' (groove), 'todo' (everything), 'kaba' (tense). */
(function (DA) {
  'use strict';
  const T = (DA.trailer = DA.trailer || {});
  const up = (f, n) => f * Math.pow(2, n / 12);
  const ROOT = [0, -5, -3, -8]; // C G Am F
  const CHORD = [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]];
  const TUNE = [ // sixteenth: semitones above C5
    { 0: 4, 3: 7, 6: 9, 8: 7, 11: 4, 14: 2 }, { 0: 2, 3: 7, 6: 11, 8: 7, 12: 2, 14: 4 },
    { 0: 4, 3: 9, 6: 12, 8: 9, 11: 7, 14: 4 }, { 0: 5, 3: 9, 6: 12, 8: 14, 10: 12, 12: 9, 14: 7 },
  ];
  const kick = (a, at, v = 0.42) => a.tone({ freq: 150, to: 44, dur: 0.13, type: 'sine', vol: v, at });
  const clap = (a, at, v = 0.2) => { a.noise({ dur: 0.1, vol: v, cutoff: 1900, type: 'bandpass', at }); a.noise({ dur: 0.05, vol: v * 0.6, cutoff: 2600, type: 'bandpass', at: at + 0.018 }); };
  const hat = (a, at, v) => a.noise({ dur: 0.035, vol: v, cutoff: 7500, type: 'highpass', at });

  T.BPM = 120;
  T.SIXTEENTH = 60 / T.BPM / 4;
  /** One sixteenth note. i counts from the start of the trailer; left = sixteenths until the next beat of the trailer. */
  T.note = (a, i, at, style, left) => {
    const s = i % 16, bar = Math.floor(i / 16), c = CHORD[bar % 4], root = up(130.8, ROOT[bar % 4]);
    if (style === 'kaba') {
      const push = 1 - Math.min(1, left / 64); // builds up as the clock runs down
      if (s % 8 === 0) kick(a, at, 0.5); if (s % 8 === 2) kick(a, at, 0.3);
      if (s % 2 === 0) a.tone({ freq: 110, dur: 0.12, type: 'sawtooth', vol: 0.05 + 0.03 * push, at });
      if (s % 4 === 0) a.tone({ freq: up(440, [0, 0, 1, 0][(i >> 2) % 4]), dur: 0.2, type: 'triangle', vol: 0.08, at });
      hat(a, at, 0.02 + 0.07 * push);
      return;
    }
    const full = style === 'todo', light = style === 'simula';
    // A bright plucked chord, like a small gitara
    if (light ? s % 2 === 0 : [0, 3, 6, 8, 11, 14].includes(s)) {
      const n = c[(i >> 1) % 3];
      a.tone({ freq: up(523.25, n), dur: 0.16, type: 'triangle', vol: light ? 0.27 : 0.12, at });
      a.tone({ freq: up(523.25, c[((i >> 1) + 1) % 3]), dur: 0.12, type: 'triangle', vol: 0.08, at });
    }
    if (light) { if (s % 8 === 4) clap(a, at, 0.24); if (s % 8 === 0) { a.tone({ freq: root, dur: 0.6, type: 'triangle', vol: 0.46, at }); kick(a, at, 0.26); } const n = TUNE[bar % 4][s]; if (n !== undefined) a.tone({ freq: up(1046.5, n), dur: 0.24, type: 'triangle', vol: 0.16, at }); } else {
      if (s % 4 === 0) kick(a, at);
      if (s % 8 === 4) clap(a, at);
      if (s % 2 === 0) hat(a, at, s % 4 === 2 ? 0.1 : 0.045);
      if ([0, 3, 6, 8, 11, 14].includes(s)) a.tone({ freq: s === 6 || s === 14 ? up(root, 12) : root, dur: 0.17, type: 'triangle', vol: 0.3, at });
      const n = TUNE[bar % 4][s];
      if (n !== undefined && (full || bar % 2)) { a.tone({ freq: up(523.25, n), dur: 0.2, type: 'square', vol: full ? 0.065 : 0.045, at }); if (full) a.tone({ freq: up(1046.5, n), dur: 0.12, type: 'triangle', vol: 0.06, at }); }
    }
    if (left <= 4) { clap(a, at, 0.06 + 0.04 * (5 - left)); a.tone({ freq: 220 + 40 * (5 - left), to: 160, dur: 0.07, type: 'triangle', vol: 0.12, at }); } // drum roll into the cut
  };
  /** The last hit, left ringing. */
  T.finish = (a, at) => {
    kick(a, at, 0.5); clap(a, at, 0.24);
    a.noise({ dur: 1.4, vol: 0.12, cutoff: 6000, type: 'highpass', at });
    a.tone({ freq: 130.8, dur: 1.85, type: 'triangle', vol: 0.4, at, attack: 0.004 });
    [0, 4, 7, 12, 16].forEach((n, k) => a.tone({ freq: up(523.25, n), dur: 1.8 - k * 0.03, type: k % 2 ? 'triangle' : 'square', vol: k % 2 ? 0.16 : 0.07, at: at + k * 0.03, attack: 0.004 }));
    [7, 12, 16, 19].forEach((n, k) => a.tone({ freq: up(1046.5, n), dur: 0.4, type: 'triangle', vol: 0.13, at: at + 0.5 + k * 0.125, attack: 0.004 }));
  };
})(window.DA);
