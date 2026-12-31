/* engine/sfx.js - the sound effects shared by every game, all made with WebAudio.
 * Games say WHAT happened: DA.sfx.coin(), DA.sfx.near(), DA.sfx.tag().
 * Volumes and voice recordings are in sfx-config.js. New sound: add one entry to SOUNDS.
 *
 * Kept pleasant when a lot happens at once: each sound has a shortest gap between repeats,
 * repeats change pitch a little, crowds of small sounds get quieter, and there is a limit
 * on how many play together. Sounds marked `big` always get through. */
(function (DA) {
  'use strict';
  const HOME = new URL('../voices/', document.currentScript.src).href;
  /** Frequency `n` semitones above `f`. */
  const up = (f, n) => f * Math.pow(2, n / 12);
  /** Step n of a scale that sounds good in any order; for combos that climb. */
  const climb = (n) => 12 * Math.floor(n / 5) + [0, 2, 4, 7, 9][((n % 5) + 5) % 5];

  // Layers. T = tone: from, to, seconds, wave, volume, delay. N = noise: filter from, to, seconds, filter, volume, delay, sharpness.
  const T = (freq, to, dur, type, vol, delay = 0) => ({ freq, to, dur, type, vol, delay });
  const N = (cutoff, to, dur, type, vol, delay = 0, q = 1) => ({ noise: true, cutoff, to, dur, type, vol, delay, q });
  const tune = (root, notes, gap, dur, type, vol, delay = 0) => notes.map((n, i) => T(up(root, n), up(root, n), dur, type, vol, delay + i * gap));

  /** gap: shortest time between repeats. vary: change pitch on repeats. big: never skipped. o: options from the game. */
  const SOUNDS = {
    // ---- Menus ----
    move: { gap: 0.04, ui: true, make: () => [T(620, 700, 0.045, 'triangle', 0.14)] },
    select: { gap: 0.05, ui: true, big: true, make: () => [T(660, 660, 0.06, 'square', 0.07), T(990, 990, 0.13, 'square', 0.07, 0.055), T(1980, 1980, 0.1, 'sine', 0.05, 0.055)] },
    pause: { gap: 0.1, ui: true, big: true, make: () => [T(784, 784, 0.08, 'triangle', 0.2), T(523, 523, 0.16, 'triangle', 0.2, 0.08)] },
    resume: { gap: 0.1, ui: true, big: true, make: () => [T(523, 523, 0.08, 'triangle', 0.2), T(784, 784, 0.16, 'triangle', 0.2, 0.08)] },
    restart: { gap: 0.1, ui: true, big: true, make: () => [N(500, 4200, 0.2, 'bandpass', 0.16), ...tune(523, [0, 7, 12], 0.05, 0.11, 'square', 0.07, 0.04)] },
    over: { gap: 1, ui: true, big: true, make: () => [...tune(392, [0, -1, -2], 0.17, 0.17, 'square', 0.075), T(294, 262, 0.75, 'square', 0.08, 0.51), T(147, 131, 0.85, 'triangle', 0.26, 0.51), N(300, 90, 0.4, 'lowpass', 0.24, 0.51)] },

    // ---- Good news ----
    /** The LUSOT "ting": a bell that rings on through the slow motion. o.big = the closest calls. */
    near: { gap: 0.09, big: true, make: (o) => [
      N(1800, 7000, 0.16, 'bandpass', 0.16), T(up(1568, o.big ? 3 : 0), up(1568, o.big ? 3 : 0), 0.16, 'triangle', 0.17), T(up(2093, o.big ? 3 : 0), up(2093, o.big ? 3 : 0), 0.6, 'sine', 0.2, 0.05),
      T(up(4186, o.big ? 3 : 0), up(4186, o.big ? 3 : 0), 0.28, 'sine', 0.05, 0.05), ...(o.big ? [T(3136, 3136, 0.5, 'sine', 0.1, 0.13)] : [])] },
    coin: { gap: 0.05, make: (o) => { const k = climb((o.step || 0) % 10); return [T(up(784, k), up(784, k), 0.05, 'square', 0.055), T(up(1175, k), up(1175, k), 0.15, 'square', 0.055, 0.045), T(up(2349, k), up(2349, k), 0.1, 'sine', 0.035, 0.045)]; } },
    /** Till drawer, then coins. o.step climbs with the streak. */
    chaching: { gap: 0.08, big: true, make: (o) => { const k = climb((o.step || 0) % 10); return [N(2600, 5200, 0.05, 'bandpass', 0.24), T(up(1047, k), up(1047, k), 0.07, 'square', 0.06, 0.03), T(up(1568, k), up(1568, k), 0.32, 'triangle', 0.19, 0.09), T(up(2093, k), up(2093, k), 0.26, 'sine', 0.09, 0.09), N(6500, 8500, 0.12, 'bandpass', 0.1, 0.11, 3)]; } },
    /** Small gem. o.fill 0..1 rises as the bar fills. */
    xp: { gap: 0.05, vary: true, make: (o) => [T(620 + 700 * (o.fill || 0), 760 + 800 * (o.fill || 0), 0.07, 'triangle', 0.12), T(1240 + 1400 * (o.fill || 0), 1240 + 1400 * (o.fill || 0), 0.05, 'sine', 0.035)] },
    pickup: { gap: 0.06, big: true, make: () => [...tune(523, [0, 4, 7], 0.05, 0.1, 'triangle', 0.18), T(2093, 2093, 0.12, 'sine', 0.05, 0.15)] },
    heart: { gap: 0.1, big: true, make: () => [T(523, 784, 0.12, 'triangle', 0.22), T(784, 1175, 0.2, 'triangle', 0.2, 0.1), T(1568, 1568, 0.2, 'sine', 0.06, 0.2)] },
    grab: { gap: 0.06, big: true, make: () => [N(900, 2400, 0.05, 'bandpass', 0.24), T(660, 660, 0.07, 'square', 0.08), T(988, 988, 0.14, 'square', 0.08, 0.06)] },
    /** The multiplier went up. o.step = how far. */
    combo: { gap: 0.1, big: true, make: (o) => tune(up(587, Math.min(8, o.step || 0)), [0, 4, 7, 12], 0.035, 0.09, 'square', 0.05, 0.06) },
    life: { gap: 0.2, big: true, make: () => tune(659, [0, 3, 8, 5, 10], 0.075, 0.12, 'square', 0.055, 0.12) },
    /** Clean clear or safe home. o.step climbs with the run. */
    success: { gap: 0.1, big: true, make: (o) => { const f = up(523, Math.min(12, o.step || 0)); return [...tune(f, [0, 4, 7, 12], 0.055, 0.13, 'triangle', 0.19), T(f * 4, f * 4, 0.24, 'sine', 0.045, 0.17)]; } },
    levelup: { gap: 0.3, big: true, make: () => [...tune(523, [0, 4, 7, 12, 16, 19], 0.06, 0.18, 'square', 0.06), ...tune(262, [0, 7, 12], 0.12, 0.26, 'triangle', 0.18), N(4000, 9500, 0.5, 'bandpass', 0.07, 0.24, 2)] },
    /** AGAW! Slap the post, then a run up to a held note. */
    agaw: { gap: 0.3, big: true, make: () => [N(2600, 500, 0.09, 'lowpass', 0.42), T(200, 70, 0.12, 'sine', 0.4), ...tune(523, [0, 4, 7, 12, 16], 0.045, 0.1, 'square', 0.07, 0.04), T(1568, 1568, 0.4, 'square', 0.055, 0.27), T(784, 784, 0.42, 'triangle', 0.19, 0.27), N(5000, 9000, 0.4, 'bandpass', 0.09, 0.27, 2)] },
    /** Fiesta brass band. */
    fanfare: { gap: 0.5, big: true, make: () => [...[0, 0.12, 0.24, 0.42].flatMap((d, i) => [T(up(523, [0, 0, 0, 5][i]), up(523, [0, 0, 0, 5][i]), i > 2 ? 0.3 : 0.1, 'sawtooth', 0.07, d), T(up(659, [0, 0, 0, 5][i]), up(659, [0, 0, 0, 5][i]), i > 2 ? 0.3 : 0.1, 'square', 0.045, d)]), T(1047, 1047, 0.6, 'sawtooth', 0.065, 0.66), T(784, 784, 0.6, 'square', 0.045, 0.66), ...[0, 0.24, 0.42, 0.66].map((d) => T(150, 50, 0.14, 'sine', 0.32, d)), N(5500, 8500, 0.6, 'highpass', 0.1, 0.66)] },
    /** 3:00: the bell that calls you home. */
    milestone: { gap: 1, big: true, make: () => [0, -3, 0, 5].flatMap((n, i) => [T(up(523, n), up(523, n), 0.36, 'triangle', 0.21, i * 0.17), T(up(1046, n), up(1046, n), 0.5, 'sine', 0.08, i * 0.17)]) },

    // ---- Bad news ----
    /** HULI KA: a slap, then the drop. */
    tag: { gap: 0.2, big: true, make: () => [N(3200, 500, 0.12, 'lowpass', 0.46), T(170, 50, 0.16, 'sine', 0.42), T(440, 95, 0.36, 'sawtooth', 0.15, 0.03), T(311, 70, 0.36, 'square', 0.05, 0.03)] },
    hurt: { gap: 0.12, big: true, make: () => [N(1200, 300, 0.16, 'lowpass', 0.32), T(230, 55, 0.26, 'sawtooth', 0.18), T(120, 45, 0.18, 'sine', 0.3)] },
    crash: { gap: 0.2, big: true, make: () => [N(4200, 250, 0.45, 'lowpass', 0.46), T(150, 34, 0.35, 'sine', 0.42), T(280, 45, 0.32, 'sawtooth', 0.14), N(3100, 2300, 0.22, 'bandpass', 0.2, 0.03, 6), T(1340, 1210, 0.14, 'square', 0.03, 0.05)] },
    /** The last life is gone. The game-over sting follows on the result screen. */
    fail: { gap: 0.5, big: true, make: () => [...tune(392, [7, 4, 0], 0.17, 0.2, 'triangle', 0.21, 0.24), T(294, 196, 0.5, 'triangle', 0.23, 0.75)] },
    wrong: { gap: 0.12, big: true, make: () => [T(170, 160, 0.09, 'square', 0.09), T(125, 115, 0.17, 'square', 0.1, 0.1)] },
    buzzer: { gap: 0.25, big: true, make: () => [T(147, 139, 0.38, 'sawtooth', 0.13), T(156, 147, 0.38, 'square', 0.08), T(330, 110, 0.32, 'sawtooth', 0.07), N(700, 300, 0.2, 'lowpass', 0.18)] },
    alert: { gap: 0.25, big: true, make: () => [T(700, 740, 0.08, 'square', 0.07), T(932, 980, 0.13, 'square', 0.07, 0.09)] },
    /** A bell shaken four times: here comes the crowd. */
    rush: { gap: 0.8, big: true, make: () => [0, 1, 2, 3].flatMap((i) => [T(i % 2 ? 988 : 1319, i % 2 ? 988 : 1319, 0.15, 'square', 0.055, i * 0.12), T(i % 2 ? 1976 : 2637, i % 2 ? 1976 : 2637, 0.2, 'sine', 0.06, i * 0.12)]) },
    siren: { gap: 1, big: true, make: () => [0, 1, 2].flatMap((i) => [T(480, 250, 0.34, 'sawtooth', 0.13, i * 0.38), T(120, 62, 0.34, 'triangle', 0.24, i * 0.38)]) },

    // ---- Moving about ----
    step: { gap: 0.12, vary: true, make: () => [N(900, 380, 0.045, 'bandpass', 0.13), T(135, 75, 0.035, 'sine', 0.09)] },
    dash: { gap: 0.08, make: () => [N(500, 3400, 0.17, 'bandpass', 0.3), T(290, 680, 0.14, 'triangle', 0.13)] },
    whoosh: { gap: 0.08, make: () => [N(900, 3600, 0.13, 'bandpass', 0.24)] },
    pass: { gap: 0.09, vary: true, make: () => [N(2400, 500, 0.15, 'bandpass', 0.12)] },
    lunge: { gap: 0.12, vary: true, make: () => [N(1700, 450, 0.15, 'bandpass', 0.24), T(210, 120, 0.1, 'triangle', 0.07)] },
    /** o.power 0..1 for jumps that can be gathered. */
    jump: { gap: 0.06, make: (o) => { const k = o.power === undefined ? 0.5 : o.power; return [T(240, 460 + 480 * k, 0.2, 'triangle', 0.22), T(240, 460 + 480 * k, 0.1, 'square', 0.035), N(500, 1700, 0.09, 'bandpass', 0.16)]; } },
    land: { gap: 0.08, make: () => [N(800, 220, 0.09, 'lowpass', 0.3), T(120, 52, 0.09, 'sine', 0.28)] },
    slide: { gap: 0.08, make: () => [N(2600, 700, 0.22, 'bandpass', 0.2), T(400, 140, 0.18, 'triangle', 0.1)] },
    tuck: { gap: 0.06, make: () => [T(680, 1150, 0.09, 'triangle', 0.15), N(1500, 3200, 0.07, 'bandpass', 0.1)] },
    charge: { gap: 0.08, make: (o) => [T(260 + 620 * (o.power || 0), 290 + 640 * (o.power || 0), 0.045, 'triangle', 0.09)] },
    ready: { gap: 0.15, make: () => [T(1175, 1175, 0.05, 'square', 0.05), T(1760, 1760, 0.12, 'sine', 0.09, 0.03)] },
    brake: { gap: 0.3, make: () => [T(1500, 980, 0.24, 'sawtooth', 0.028), N(3400, 2100, 0.24, 'bandpass', 0.12, 0, 5)] },

    // ---- Hitting and throwing ----
    shot: { gap: 0.085, vary: true, make: () => [T(840, 260, 0.065, 'square', 0.035), N(3600, 1300, 0.035, 'bandpass', 0.07)] },
    hit: { gap: 0.06, vary: true, make: () => [T(300, 120, 0.05, 'square', 0.05), N(2200, 800, 0.03, 'bandpass', 0.08)] },
    /** o.step = combo, so a long streak climbs. */
    kill: { gap: 0.055, vary: true, make: (o) => [N(1900, 300, 0.12, 'lowpass', 0.17), T(190 + Math.min(o.step || 0, 60) * 6, 65, 0.1, 'square', 0.055)] },
    boom: { gap: 0.15, big: true, make: (o) => [N(1500, 110, o.big ? 1 : 0.45, 'lowpass', o.big ? 0.55 : 0.4), T(130, 28, o.big ? 0.9 : 0.4, 'sine', 0.45), ...(o.big ? [T(320, 32, 0.9, 'sawtooth', 0.15)] : [])] },
    bossHit: { gap: 0.09, vary: true, make: () => [T(180, 65, 0.09, 'square', 0.085), N(1400, 400, 0.07, 'bandpass', 0.2), T(95, 50, 0.08, 'sine', 0.2)] },
    zap: { gap: 0.12, make: () => [T(1500, 150, 0.13, 'sawtooth', 0.06), N(5200, 2000, 0.1, 'bandpass', 0.13)] },
    pulse: { gap: 0.15, make: () => [T(230, 48, 0.35, 'triangle', 0.26), T(690, 180, 0.24, 'sine', 0.07)] },
    throw: { gap: 0.1, make: () => [N(600, 2900, 0.24, 'bandpass', 0.32), T(260, 660, 0.22, 'triangle', 0.13)] },
    /** KALABOG! A bang, then the cans all over the street. o.count = how many fell. */
    tumble: { gap: 0.2, big: true, make: (o) => {
      const cans = Math.min(9, 3 + (o.count || 3)), out = [N(5200, 900, 0.14, 'lowpass', 0.4), T(190, 60, 0.14, 'sine', 0.36), N(3800, 2600, 0.4, 'bandpass', 0.2, 0.03, 2)];
      for (let i = 0; i < cans; i++) { const f = 620 + Math.random() * 900, at = 0.02 + i * 0.055 + Math.random() * 0.03, v = 1 - (i / cans) * 0.6; out.push(T(f, f * 0.97, 0.09, 'square', 0.05 * v, at), T(f * 2.76, f * 2.7, 0.13, 'sine', 0.075 * v, at)); }
      return out;
    } },
    clink: { gap: 0.07, vary: true, make: () => [T(980, 950, 0.05, 'square', 0.035), T(2705, 2640, 0.1, 'sine', 0.06)] },
    /** Heartbeat: lub-dub. o.power 0..1 = how scared. */
    kaba: { gap: 0.2, big: true, make: (o) => { const k = o.power === undefined ? 0.6 : o.power; return [T(74, 46, 0.11, 'sine', 0.3 + 0.24 * k), T(150, 80, 0.05, 'triangle', 0.08 + 0.08 * k), T(62, 40, 0.13, 'sine', 0.22 + 0.2 * k, 0.15)]; } },
    /** Something moves behind the leaves. o.power 0..1. */
    kaluskos: { gap: 0.07, vary: true, make: (o) => { const k = o.power === undefined ? 0.7 : o.power; return [N(3600, 5200, 0.05, 'bandpass', 0.16 * k), N(5200, 3000, 0.07, 'bandpass', 0.2 * k, 0.06), N(4200, 5600, 0.05, 'bandpass', 0.12 * k, 0.15)]; } },
    /** Spotted! A bright two-note sting; o.step climbs with the combo. */
    kita: { gap: 0.1, big: true, make: (o) => { const k = up(587, Math.min(12, o.step || 0)); return [T(k, k, 0.07, 'square', 0.09), T(k * 1.5, k * 1.5, 0.22, 'square', 0.09, 0.07), T(k * 3, k * 3, 0.26, 'sine', 0.07, 0.07), N(2600, 6500, 0.12, 'highpass', 0.1)]; } },
    /** Home free: they laugh, you do not. */
    takas: { gap: 0.3, big: true, make: () => [T(784, 784, 0.08, 'square', 0.06), T(659, 659, 0.08, 'square', 0.06, 0.09), T(784, 784, 0.08, 'square', 0.06, 0.18), T(494, 233, 0.42, 'sawtooth', 0.09, 0.28), T(130, 52, 0.26, 'sine', 0.34, 0.28)] },
    /** A short whistle between the teeth. */
    sipol: { gap: 0.3, big: true, make: () => [T(1500, 2350, 0.13, 'sine', 0.16), T(2350, 1750, 0.2, 'sine', 0.17, 0.15), N(3000, 3800, 0.3, 'bandpass', 0.05)] },
    /** Only a cat. */
    miyaw: { gap: 0.3, big: true, make: () => [T(620, 940, 0.12, 'sawtooth', 0.08), T(940, 520, 0.3, 'sawtooth', 0.09, 0.11), T(1240, 1880, 0.12, 'sine', 0.05), T(1880, 1040, 0.3, 'sine', 0.05, 0.11)] },
    /** Thumb off the marble. o.power 0..1. */
    flick: { gap: 0.08, big: true, make: (o) => { const k = o.power === undefined ? 0.5 : o.power; return [N(3400, 1300, 0.035, 'bandpass', 0.34), T(520 + 420 * k, 190, 0.06, 'triangle', 0.24), N(700, 1500 + 1500 * k, 0.16, 'bandpass', 0.12 + 0.12 * k, 0.02)]; } },
    /** Glass on glass. o.power 0..1 = how hard. */
    clack: { gap: 0.022, vary: true, big: true, make: (o) => { const k = 0.25 + 0.75 * (o.power === undefined ? 0.6 : o.power); return [
      N(5200, 3000, 0.018, 'bandpass', 0.42 * k, 0, 1.5), T(2380, 2310, 0.055, 'sine', 0.2 * k), T(3890, 3800, 0.04, 'sine', 0.11 * k), T(1180, 900, 0.03, 'triangle', 0.2 * k)]; } },
    /** POK: it is out of the ring. o.step climbs through a multi-knockout. */
    pok: { gap: 0.03, big: true, make: (o) => { const k = climb((o.step || 0) % 15); return [T(260, 620, 0.055, 'sine', 0.4), N(1500, 500, 0.04, 'lowpass', 0.24), T(up(659, k), up(659, k), 0.16, 'triangle', 0.17, 0.045), T(up(1318, k), up(1318, k), 0.13, 'sine', 0.06, 0.045)]; } },
    /** Nothing went out: a slide down and a dull knock. */
    sablay: { gap: 0.3, big: true, make: () => [T(392, 196, 0.26, 'triangle', 0.22), T(311, 139, 0.3, 'square', 0.05, 0.05), T(120, 46, 0.18, 'sine', 0.38, 0.22), N(600, 180, 0.14, 'lowpass', 0.24, 0.22)] },
    /** Foot meets washer: a slap, a jingle, and a note that climbs with the count. o.good = right on the beat. */
    sipa: { gap: 0.06, big: true, make: (o) => { const n = o.step || 0, k = climb(n % 15), hi = Math.min(5, Math.floor(n / 15)); return [
      N(2600, 600, 0.06, 'lowpass', 0.4), T(210, 85, 0.09, 'sine', 0.4), T(2950, 2840, 0.09, 'sine', 0.05, 0.01), T(4310, 4200, 0.07, 'sine', 0.03, 0.02),
      T(up(392, k + hi), up(392, k + hi), 0.15, 'triangle', 0.2, 0.015), ...(o.good ? [T(up(784, k + hi), up(784, k + hi), 0.2, 'sine', 0.12, 0.03), T(up(1568, k + hi), up(1568, k + hi), 0.12, 'sine', 0.04, 0.05)] : [])]; } },
    /** Almost on the ground: two notes that rub, trembling through the slow motion. */
    delikado: { gap: 0.3, big: true, make: () => [N(900, 5200, 0.3, 'bandpass', 0.14), ...[0, 1, 2, 3, 4].flatMap((i) => [T(1245, 1260, 0.07, 'triangle', 0.15 - i * 0.018, i * 0.075), T(1319, 1335, 0.07, 'sine', 0.13 - i * 0.016, i * 0.075)]), T(98, 78, 0.4, 'sine', 0.24)] },
    /** Rubber let go: a plucked note that wobbles down. o.power 0..1; o.step = how high the garter is. */
    twang: { gap: 0.09, big: true, make: (o) => { const k = o.power === undefined ? 0.6 : o.power, f = up(147, (o.step || 0) * 2); return [T(f * 1.35, f, 0.09, 'sawtooth', 0.16 * k), ...[0, 1, 2, 3, 4].map((i) => T(f * (i % 2 ? 0.965 : 1.035), f, 0.085, 'sawtooth', 0.13 * k * Math.pow(0.68, i), 0.07 + i * 0.065)), T(f * 2, f * 1.96, 0.36, 'triangle', 0.2 * k, 0.01), N(3000, 900, 0.03, 'bandpass', 0.3 * k)]; } },
    /** Rubber pulled tight. o.power 0..1 = how high. */
    unat: { gap: 0.15, big: true, make: (o) => { const f = 190 + 90 * (o.power || 0); return [0, 1, 2, 3, 4, 5].map((i) => T(f + i * 38, f + 26 + i * 40, 0.055, 'sawtooth', 0.05 + i * 0.008, i * 0.05)); } },
    /** Tangled up in it: a slap of rubber, two dull twangs, a bump. */
    sabit: { gap: 0.3, big: true, make: () => [N(3400, 600, 0.09, 'lowpass', 0.4), T(330, 110, 0.22, 'sawtooth', 0.14), T(247, 82, 0.3, 'sawtooth', 0.1, 0.12), T(220, 98, 0.34, 'triangle', 0.24, 0.04), T(120, 42, 0.2, 'sine', 0.4, 0.26), N(600, 160, 0.14, 'lowpass', 0.26, 0.26)] },
    /** Two hands flat on somebody's back, and push. o.power 0..1 = how high the back is. */
    tulak: { gap: 0.1, big: true, make: (o) => { const k = o.power === undefined ? 0.5 : o.power; return [N(1500, 420, 0.07, 'lowpass', 0.46), T(150 + 40 * k, 62, 0.13, 'sine', 0.46), N(2600, 1500, 0.03, 'bandpass', 0.22, 0.008), T(210, 430 + 260 * k, 0.16, 'triangle', 0.16, 0.05)]; } },
    /** Two kids in a heap on the floor: a bump, a slide, another bump. */
    lagapak: { gap: 0.3, big: true, make: () => [N(2600, 380, 0.12, 'lowpass', 0.46), T(180, 48, 0.2, 'sine', 0.46), T(360, 120, 0.26, 'sawtooth', 0.1, 0.02), N(1900, 800, 0.2, 'bandpass', 0.16, 0.1), T(120, 40, 0.18, 'sine', 0.38, 0.2), N(600, 170, 0.14, 'lowpass', 0.28, 0.2)] },
    /** A chip of tile lands on cement. o.power 0..1: 1 = flat and clean, less = it skids. */
    pamato: { gap: 0.1, big: true, make: (o) => { const k = o.power === undefined ? 1 : o.power; return [N(4200, 1500, 0.035, 'bandpass', 0.5), T(1250, 1090, 0.05, 'triangle', 0.24), T(2480, 2350, 0.06, 'sine', 0.1), T(170, 80, 0.07, 'sine', 0.26), N(3600, 1900, 0.03, 'bandpass', 0.24, 0.075), ...(k < 0.7 ? [N(2600, 1300, 0.22, 'bandpass', 0.2, 0.06)] : [])]; } },
    /** Bare feet on chalk. o.step climbs along the court; o.two = both feet; o.good = right in the middle. */
    hop: { gap: 0.05, big: true, make: (o) => { const k = climb(o.step || 0); return [N(1300, 420, 0.05, 'lowpass', 0.4), T(165, 78, 0.07, 'sine', 0.32), ...(o.two ? [N(1500, 480, 0.05, 'lowpass', 0.3, 0.035), T(140, 70, 0.07, 'sine', 0.24, 0.035)] : []), T(up(440, k), up(440, k), 0.11, 'triangle', 0.15, 0.012), ...(o.good ? [T(up(880, k), up(880, k), 0.16, 'sine', 0.1, 0.02)] : [])]; } },
    /** A foot on the line: a flat slap, a scuff, two sour notes. */
    tapak: { gap: 0.3, big: true, make: () => [N(2200, 420, 0.09, 'lowpass', 0.48), T(150, 55, 0.14, 'sine', 0.42), N(2900, 1500, 0.16, 'bandpass', 0.2, 0.05), T(233, 220, 0.12, 'square', 0.08, 0.05), T(165, 139, 0.26, 'square', 0.09, 0.17)] },
    /** String going round a top, tighter and tighter. o.power 0..1. */
    ikid: { gap: 0.05, make: (o) => { const k = o.power || 0; return [N(1500 + 2200 * k, 2300 + 2600 * k, 0.035, 'bandpass', 0.2, 0, 3), T(150 + 330 * k, 190 + 390 * k, 0.07, 'sawtooth', 0.05 + 0.03 * k), T(300 + 660 * k, 340 + 760 * k, 0.05, 'triangle', 0.08)]; } },
    /** The throw: string zips off, the top hums away. o.power 0..1. */
    itsa: { gap: 0.2, big: true, make: (o) => { const k = o.power === undefined ? 0.7 : o.power; return [N(700, 3600 + 2600 * k, 0.26, 'bandpass', 0.34 + 0.2 * k), N(5200, 1500, 0.09, 'highpass', 0.16), T(180, 420 + 420 * k, 0.24, 'sawtooth', 0.09), T(360, 840 + 700 * k, 0.2, 'triangle', 0.14)]; } },
    /** BANGGA: hard wood on hard wood. o.power 0..1 = how hard. */
    banga: { gap: 0.03, vary: true, big: true, make: (o) => { const k = 0.25 + 0.75 * (o.power === undefined ? 0.6 : o.power); return [
      N(4600, 1900, 0.022, 'bandpass', 0.5 * k, 0, 1.2), T(1420, 1120, 0.045, 'triangle', 0.34 * k), T(2150, 1980, 0.03, 'square', 0.05 * k), T(760, 540, 0.06, 'triangle', 0.22 * k), ...(k > 0.6 ? [T(190, 62, 0.13, 'sine', 0.42 * k), N(1500, 300, 0.08, 'lowpass', 0.24 * k)] : [])]; } },
    /** A dying top ticks on the floor. o.power 0..1 = how nearly gone, lower and duller. */
    gewang: { gap: 0.08, big: true, make: (o) => { const f = 560 - 260 * (o.power || 0); return [N(2300, 900, 0.02, 'bandpass', 0.26), T(f, f * 0.8, 0.045, 'triangle', 0.24), T(f * 0.75, f * 0.6, 0.04, 'triangle', 0.12, 0.05)]; } },
    /** It topples and rattles to a stop. o.power 0..1. */
    tumba: { gap: 0.12, big: true, make: (o) => { const k = o.power === undefined ? 1 : o.power; return [0, 0.11, 0.2, 0.27, 0.32, 0.36].flatMap((d, i) => [N(1900 - i * 150, 600, 0.03, 'bandpass', 0.4 * k * Math.pow(0.8, i), d), T(430 - i * 24, 250, 0.05, 'triangle', 0.3 * k * Math.pow(0.8, i), d)]); } },
    thud: { gap: 0.15, big: true, make: () => [T(125, 36, 0.22, 'sine', 0.48), N(700, 160, 0.16, 'lowpass', 0.38), T(320, 210, 0.05, 'square', 0.05)] },
    splash: { gap: 0.15, big: true, make: () => [N(3200, 700, 0.4, 'bandpass', 0.42), N(6200, 2500, 0.26, 'highpass', 0.12, 0.05), T(120, 45, 0.16, 'sine', 0.3)] },

    // ---- Tindahan and street ----
    pop: { gap: 0.035, vary: true, make: (o) => [T(o.high ? 700 : 420, o.high ? 1250 : 900, 0.06, 'sine', 0.24), N(1800, 3000, 0.02, 'bandpass', 0.08)] },
    ask: { gap: 0.15, big: true, make: () => tune(587, [0, 5], 0.08, 0.11, 'triangle', 0.17) },
    /** Jeepney busina. o.big = the long one. */
    horn: { gap: 0.25, big: true, make: (o) => (o.big ? [0, 0.13, 0.26] : [0, 0.1]).flatMap((d) => [T(392, 390, 0.11, 'sawtooth', 0.055, d), T(494, 492, 0.11, 'square', 0.055, d)]) },
    shutter: { gap: 0.5, big: true, make: () => [N(900, 1700, 0.6, 'bandpass', 0.34, 0, 2), ...[0, 1, 2, 3, 4, 5].map((i) => N(2400, 1500, 0.04, 'bandpass', 0.22, i * 0.09, 4)), T(110, 40, 0.2, 'sine', 0.42, 0.58), N(1400, 300, 0.14, 'lowpass', 0.36, 0.58)] },
    /** The tinik goes up a notch. o.power 0..1 = how high it is. */
    raise: { gap: 0.1, make: (o) => [T(320 + 500 * (o.power || 0), 430 + 640 * (o.power || 0), 0.15, 'square', 0.035, 0.24)] },
  };
  /** Evens the sounds out, from measured loudness: big moments on top, feet and shots underneath. Players tune sfx-config.js instead. */
  const LEVEL = {
    move: 2.6, select: 1.5, restart: 1.5, over: 0.8, near: 1.2, coin: 1.7, xp: 2, pickup: 1.1, heart: 0.9, grab: 1.8, combo: 1.4, life: 1.8,
    success: 1.1, levelup: 1.2, agaw: 1.4, fanfare: 0.9, tag: 2, hurt: 1.8, crash: 1.3, fail: 0.9, buzzer: 2.2, alert: 1.4, rush: 1.5, siren: 0.7,
    step: 2, dash: 3, whoosh: 3.6, pass: 2.7, lunge: 3.1, jump: 1.5, land: 1.2, slide: 2.3, tuck: 2.2, charge: 2.3, ready: 1.3, brake: 3.3, shot: 2.3,
    hit: 3, kill: 2.6, bossHit: 2.4, zap: 3.6, pulse: 0.9, throw: 2.6, tumble: 2.3, clink: 2.6, kaba: 0.72, kaluskos: 2.2, kita: 1.5, takas: 0.85, sipol: 1.3, miyaw: 1.2, flick: 2.8, clack: 3.4, pok: 1.8, twang: 3, unat: 2.8, sabit: 0.85, sablay: 0.75, sipa: 1.5, delikado: 1.4, thud: 1.5, splash: 1.9, pop: 1.6, ask: 1.1, horn: 2.2,
    shutter: 0.7, raise: 1.2, ikid: 2.2, itsa: 1.6, banga: 2.6, gewang: 1.6, tumba: 1.3,
  };
  const TURN = [0, 1.4, -1.1, 0.6, -1.8, 2.1, -0.5]; // pitch changes for repeats, in semitones

  DA.SFX = class SFX {
    constructor(audio) {
      this.audio = audio;
      this.ends = []; this.last = {}; this.turn = 0; this.clips = {};
      this.onPlay = null; // tests: called with (name, options) for every sound a game asks for
    }

    /** Every sound goes through here. Returns true if it really started. */
    play(name, o = {}) {
      if (this.onPlay) this.onPlay(name, o);
      const au = this.audio, ctx = au.ctx, S = SOUNDS[name], K = DA.sfxConfig, own = K.volumes[name], vol = K.master * (own === undefined ? 1 : own);
      if (!ctx || au.muted || !vol || (ctx.state !== 'running' && !S.ui)) return false; // the first click is what starts the audio, so menus may be a hair early
      const now = ctx.currentTime;
      if (this.last[name] !== undefined && now - this.last[name] < (o.gap || S.gap)) return false;
      this.ends = this.ends.filter((t) => t > now);
      if (!S.big && this.ends.length >= K.maxVoices) return false;
      this.last[name] = now;
      const k = (vol * (LEVEL[name] || 1)) / (S.big ? 1 : 1 + this.ends.length * K.duck), bend = S.vary ? up(1, TURN[this.turn++ % TURN.length]) : 1;
      for (const L of S.make(o)) {
        const at = now + L.delay, common = { dur: L.dur, type: L.type, vol: L.vol * k, at, attack: 0.003 };
        if (L.noise) au.noise(Object.assign(common, { cutoff: L.cutoff * bend, to: L.to * bend, q: L.q })); else au.tone(Object.assign(common, { freq: L.freq * bend, to: L.to * bend }));
        this.ends.push(at + L.dur);
      }
      return true;
    }

    /** Call while someone runs; the feet keep time with their speed. */
    steps(speed) { if (speed > 70) this.play('step', { gap: DA.clamp(72 / speed, 0.14, 0.38) }); }

    /** Motor hum and wind; call every frame with 0..1. Fades out by itself when the calls stop (pause, crash). */
    engine(level) {
      if (this.onPlay) this.onPlay('engine', level);
      const ctx = this.audio.ctx, K = DA.sfxConfig;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime, k = DA.clamp(level, 0, 1.3);
      if (!this.motor) {
        const gain = ctx.createGain(), low = ctx.createBiquadFilter(), wind = ctx.createBufferSource(), band = ctx.createBiquadFilter(), windGain = ctx.createGain();
        const a = ctx.createOscillator(), b = ctx.createOscillator();
        a.type = 'sawtooth'; b.type = 'square'; low.type = 'lowpass'; band.type = 'bandpass'; band.Q.value = 0.6; gain.gain.value = 0; windGain.gain.value = 0;
        wind.buffer = this.audio.noiseBuf; wind.loop = true;
        a.connect(low); b.connect(low); low.connect(gain); wind.connect(band).connect(windGain).connect(gain); gain.connect(this.audio.master);
        a.start(); b.start(); wind.start();
        this.motor = { gain, low, band, windGain, a, b, at: -1 };
      }
      const m = this.motor;
      if (now - m.at < 0.05) return;
      m.at = now;
      const f = 46 + 46 * k, set = (param, v) => param.setTargetAtTime(v, now, 0.08);
      set(m.a.frequency, f); set(m.b.frequency, f * 1.503); set(m.low.frequency, 260 + 420 * k); set(m.band.frequency, 500 + 1300 * k); set(m.windGain.gain, 0.2 + 1.1 * k * k);
      m.gain.gain.cancelScheduledValues(now);
      set(m.gain.gain, 0.025 * K.master * (K.volumes.engine === undefined ? 1 : K.volumes.engine));
      m.gain.gain.setTargetAtTime(0, now + 0.2, 0.09);
    }

    /** Hum of a spinning top; call every frame with the spin left, 0..1. Pitch and loudness follow it, and it trembles when
     * nearly spent. Fades out by itself when the calls stop. */
    spin(level) {
      if (this.onPlay) this.onPlay('spin', level);
      const ctx = this.audio.ctx, K = DA.sfxConfig;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime, k = DA.clamp(level, 0, 1);
      if (!this.top) {
        const gain = ctx.createGain(), low = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator(), c = ctx.createOscillator(), soft = ctx.createGain();
        a.type = 'triangle'; b.type = 'sawtooth'; c.type = 'sine'; low.type = 'lowpass'; gain.gain.value = 0; soft.gain.value = 0.35;
        a.connect(low); b.connect(soft).connect(low); c.connect(low); low.connect(gain).connect(this.audio.master);
        a.start(); b.start(); c.start();
        this.top = { gain, low, a, b, c, at: -1 };
      }
      const m = this.top;
      if (now - m.at < 0.04) return;
      m.at = now;
      const weak = DA.clamp(1 - k * 3, 0, 1), f = (92 + 210 * k) * (1 + 0.09 * weak * Math.sin(now * (9 + 14 * k))), set = (param, v) => param.setTargetAtTime(v, now, 0.06);
      set(m.a.frequency, f); set(m.b.frequency, f * 1.006); set(m.c.frequency, f * 2.01); set(m.low.frequency, 340 + 1500 * k);
      m.gain.gain.cancelScheduledValues(now);
      set(m.gain.gain, (0.02 + 0.035 * k) * (1 - 0.5 * weak * (0.5 + 0.5 * Math.sin(now * 17))) * K.master * (K.volumes.spin === undefined ? 1 : K.volumes.spin));
      m.gain.gain.setTargetAtTime(0, now + 0.18, 0.09);
    }

    /* ==== VOICE HOOK: the one place that plays recorded Tagalog callouts ========================
     * Games call this next to the matching effect, e.g. DA.sfx.near(); DA.sfx.voice('lusot');
     * With no recording listed in sfx-config.js (`voices`) it does nothing, so the effect plays alone.
     * To add a recording you only edit sfx-config.js. No speech is ever synthesized. */
    voice(name) {
      if (this.onPlay) this.onPlay('voice:' + name, {});
      const file = DA.sfxConfig.voices[name], au = this.audio;
      if (!file || !au.enabled || au.muted) return false;
      const clip = (this.clips[name] = this.clips[name] || new Audio(HOME + file)), on = this.speaking;
      if (on && !on.paused && !on.ended && on.currentTime < 0.35) return false; // let the first word out before the next
      if (on) on.pause();
      this.speaking = au.voice = clip;
      clip.volume = DA.clamp(DA.sfxConfig.voice, 0, 1); clip.muted = false; clip.currentTime = 0;
      clip.play().catch((e) => console.warn('voices/' + file + ': ' + e.message));
      return true;
    }
  };
  /** sfx.hit(), sfx.coin(), sfx.levelup()... one method per entry above. */
  for (const name in SOUNDS) DA.SFX.prototype[name] = function (o) { return this.play(name, o); };
  DA.SFX.names = Object.keys(SOUNDS);
})(window.DA);
