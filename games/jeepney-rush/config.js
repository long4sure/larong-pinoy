/* jeepney-rush/config.js - ALL game tuning and jokes live here.
 * World units: a lane is 100 wide, z runs down the road. Time is in seconds.
 * Every brand is an invented parody, with its own colours and mascot. Keep it so. */
window.JR = window.JR || {};
JR.CONFIG = {
  title: ['JEEPNEY', 'RUSH'],
  tagline: 'KAPIT LANG, PASAHERO!',
  goalTime: 180, // past this it is full rush hour: the gaps close until nobody gets through
  storageKey: 'daily-arcade.jeepney-rush.best',

  jeep: {
    route: ['CALAMBA-CUBAO', 'VIA EDSA'],
    lip: 'KATAS NG SAUDI',
    bumper: ['BASTA DRIVER', 'SWEET LOVER'],
  },

  palette: {
    bg: '#8ed1f5', ink: '#2b1b17', text: '#ffffff', dim: '#fff3d0',
    red: '#e63946', yellow: '#ffd23f', blue: '#2a78d4', green: '#3aa655', orange: '#ff8c1a',
    chrome: '#dfe6ea', coin: '#ffc31f', danger: '#e0202f', alert: '#ff6b52', water: '#7a8f7a',
  },

  road: { lanes: 5, laneW: 100, unitsPerMetre: 60, viewDist: 4600 },
  camera: { back: 520, laneScale: 1.3, bend: 46 },

  player: {
    laneTime: 0.1,    // seconds to swerve across one lane
    halfWidth: 24,    // hitbox; hazards are 42 either side of their lane centre
    airTime: 0.46, hopHeight: 105,
    clearHeight: 38,  // must be above this to clear lubak, baha or an aso
    invuln: 1.5,
    brakePower: 0.42, brakeTime: 1.3, brakeRefill: 7, // slows 42%, lasts 1.3s, refills in 7s
  },
  kabig: { start: 2, max: 3 },   // spare hits; a hit with none left ends the run
  seats: 14,                     // a full jeep pays out and gives one kabig back
  hitSlowdown: 0.6,

  /** Forward speed in units per second (60 units = 1 metre). */
  speed: (t) => 950 + 1750 * Math.pow(Math.min(t, 180) / 180, 0.85) + Math.max(0, t - 180) * 12,
  /** Seconds between hazard rows. This is the real difficulty dial. */
  rowGap: (t) => (t < 180 ? 1.05 - 0.52 * Math.pow(t / 180, 0.8) : Math.max(0.2, 0.53 - (t - 180) / 110)),
  /** Spare time guaranteed on top of the swerve a row needs; gone in overtime. */
  mercy: (t) => (t < 180 ? 0.34 - 0.16 * (t / 180) : Math.max(0, 0.18 - (t - 180) / 160)),

  // side: which roadside pieces appear, by weight (names from `shops` and art.js)
  zones: [
    { at: 0,   name: 'SA KANTO',     top: '#2f9df0', low: '#cdf0ff', hills: '#5fae6a', land: '#cfae74', road: '#85807c', side: { sarisari: 4, barong: 4, tambay: 3, niyog: 4, saging: 3, vulca: 2, pader: 2 } },
    { at: 30,  name: 'BARANGAY ROAD', top: '#2a94e8', low: '#e2f6ff', hills: '#4f9f5c', land: '#c2b26a', road: '#807b77', side: { barong: 4, sarisari: 3, liga: 3, niyog: 3, tambay: 2, kainan: 2, bee: 2, pader: 2, vulca: 1 } },
    { at: 60,  name: 'PALENGKE',     top: '#2f9be8', low: '#fff0c4', hills: '#6aa85a', land: '#d0a468', road: '#7c7672', side: { palengke: 6, sarisari: 2, kainan: 3, eleben: 2, bee: 2, tambay: 2, pader: 1 } },
    { at: 90,  name: 'SA BAYAN',     top: '#58a8e0', low: '#ffdf97', hills: '#7a9a58', land: '#c79d62', road: '#7a736e', side: { simbahan: 3, donut: 3, eleben: 3, gas: 3, bee: 2, kainan: 2, saging: 2, barong: 1 } },
    { at: 120, name: 'TAG-ULAN!',    top: '#58798c', low: '#c0d2d6', hills: '#567a68', land: '#8f8c62', road: '#5f6468', rain: true, side: { barong: 3, sarisari: 3, gas: 2, eleben: 2, saging: 3, vulca: 2, pader: 2 } },
    { at: 150, name: 'EDSA NA!',     top: '#ef6f3a', low: '#ffd884', hills: '#93566a', land: '#b28a62', road: '#6d6560', city: true, side: { mall: 4, gas: 2, donut: 2, eleben: 2, bee: 2, kainan: 1 } },
    { at: 180, name: 'RUSH HOUR!!!', top: '#5b3a8c', low: '#ff8a55', hills: '#5a3560', land: '#9a7060', road: '#5c5558', city: true, alarm: true, side: { mall: 4, eleben: 3, donut: 3, gas: 2, bee: 3 } },
  ],

  // Parody shops. logo = a drawing in art.js LOGOS.
  shops: {
    sarisari: { name: 'ALING NENA', sub: 'SARI-SARI STORE', wall: '#f4c36a', sign: '#e63946', ink: '#ffffff', logo: 'sachets', low: true },
    kainan:   { name: 'KAINAN NI ATE', sub: 'UNLI RICE - UNLI TSISMIS', wall: '#ffb3a0', sign: '#3aa655', ink: '#ffffff', logo: 'pot', low: true },
    vulca:    { name: 'VULCATE', sub: '24 HRS (MINSAN)', wall: '#b9b4a8', sign: '#ffffff', ink: '#e63946', logo: 'tyre', low: true },
    bee:      { name: 'MANG BEE', sub: 'BIDA ANG KANIN', wall: '#fff1cf', sign: '#7b3fa0', ink: '#ffe14d', logo: 'bee' },
    eleben:   { name: '7-ELEBEN', sub: 'BUKAS HANGGANG ANTOK', wall: '#eaf7f4', sign: '#1f8a8a', ink: '#ffffff', logo: 'seven' },
    donut:    { name: 'McDONUT', sub: 'LAB KO DIN', wall: '#ffe6ef', sign: '#e8589a', ink: '#ffffff', logo: 'donut' },
    gas:      { name: 'PETRONG', sub: 'GASOLINA AT TSISMIS', wall: '#f2f2ec', sign: '#2f7d4f', ink: '#ffe14d', logo: 'pump' },
    mall:     { name: 'SMEGA', sub: 'LIBRE ANG AIRCON', wall: '#dfe3ee', sign: '#f07f1a', ink: '#ffffff', logo: 'bag', tall: true },
  },
  walls: [['BAWAL', 'UMIHI DITO'], ['POST NO BILL', '(BILL, ALIS!)'], ['WANTED:', 'LABANDERA']],

  // Traffic in the lanes. tall ones need a swerve.
  traffic: [
    { type: 'taxi',  w: 3, h: 84,  color: '#f7f7f2', text: ['TAKSI'], plate: 'KONTRATA?' },
    { type: 'kotse', w: 2, h: 80,  color: '#d8434e', text: ['BAGONG', 'KASAL'], plate: 'LAGOT-1' },
    { type: 'bus',   w: 3, h: 158, color: '#2a78d4', text: ['SULONG BUS', 'AIRCON DAW'], plate: 'ORDINARY' },
    { type: 'truck', w: 3, h: 146, color: '#d98b2b', text: ['SANDALI', 'LANG PO'], plate: 'DOUBLE PARK' },
    { type: 'jeep',  w: 3, h: 120, color: '#3aa655', text: ['ERPAT', 'EXPRESS'], plate: 'GOD BLESS' },
  ],

  // Rows of five lanes, listed in the order you meet them. Randomly mirrored.
  //   # traffic (swerve)   - lubak (hop or swerve)   = baha (hop)   d aso (hop or swerve)
  //   < > tricycle cutting in from two lanes away, arrives where it is drawn
  //   ( ) kalabaw strolling in from one lane away            . open road
  // from/until = seconds in rotation, gap = spacing multiplier.
  patterns: [
    { rows: ['..#..'], from: 0, until: 60, weight: 3 },
    { rows: ['.#.-.'], from: 0, until: 90, weight: 3 },
    { rows: ['##...'], from: 0, until: 90, weight: 3 },
    { rows: ['.-d-.'], from: 6, until: 100, weight: 2 },
    { rows: ['..(..'], from: 10, until: 130, weight: 3 },
    { rows: ['##.##'], from: 14, weight: 3 },
    { rows: ['=====' ], from: 16, weight: 2 },
    { rows: ['###..', '..###'], from: 22, weight: 3 },
    { rows: ['#.#.#'], from: 25, weight: 3 },
    { rows: ['#-d-#'], from: 28, weight: 2 },
    { rows: ['..<..'], from: 30, until: 140, weight: 3 },
    { rows: ['##-##'], from: 35, weight: 2 },
    { rows: ['.>#<.'], from: 45, weight: 3 },
    { rows: ['####.', '#.###'], from: 50, weight: 2, gap: 1.15 },
    { rows: ['.####', '#.###', '##.##', '###.#', '####.'], from: 60, weight: 2, gap: 0.8 }, // EDSA weave
    { rows: ['#).(#'], from: 65, weight: 2 },
    { rows: ['-----', '##.##'], from: 70, weight: 2, gap: 1.1 },
    { rows: ['#.#.#', '.#.#.', '#.#.#'], from: 80, weight: 3 },
    { rows: ['>>.<<'], from: 90, weight: 3 },
    { rows: ['.####', '####.'], from: 100, weight: 2, gap: 1.3 },
    { rows: ['=====', '#.#.#', '====='], from: 112, weight: 4, gap: 1.1 }, // baha season
    { rows: ['#=#-#', '-#=#-'], from: 120, weight: 3 },
    { rows: ['####.', '###.#', '####.', '###.#'], from: 130, weight: 2, gap: 0.8 },
    { rows: ['.####', '-----', '####.'], from: 145, weight: 2, gap: 1.1 },
    { rows: ['#<.>#', '=====', '##.##'], from: 150, weight: 3 },
  ],

  coins: { points: 50, perRow: 3, chance: 0.7 },
  pasahero: { points: 300, combo: 3, chance: 0.75 }, // wait at the kerb beside the outer lanes
  puno: { points: 3000 },                            // payout for a full jeep
  // Dodges timed this close to impact (seconds) count as near misses.
  nearMiss: { window: 0.115, insane: 0.075, points: 250, combo: 5, slowmoEvery: 1.6 },
  combo: { step: 25, bonus: 0.5, maxMul: 5 }, // score x(1 + bonus per `step`); a hit resets it

  words: {
    near: ['LUSOT!', 'MUNTIK NA!', 'KABIG!', 'EXCUSE PO!'],
    insane: ['SAKTO LANG!', 'HALOS SUMABIT!', 'GALING MO, PRE!'],
    para: ['PARA PO!', 'SABIT LANG!', 'ISA PA, ISA PA!', 'BAYAD PO!', 'KASYA PA!'],
    puno: 'PUNO NA!',
    hit: { traffic: 'ARAY KO PO!', tricycle: 'SINGIT PA KASI!', kalabaw: 'SORRY, KALABAW!', lubak: 'ANG LUBAK!', baha: 'NABASA KAMI!', aso: 'SORRY, DOGGO!' },
    lastHit: ['HULING KABIG!', 'ISA PANG BANGGA, TAPOS NA'],
    milestone: '3 MINUTO NA! WALANG PRENO!',
    // Game-over line, by what ended the run
    end: {
      traffic: 'MA-TRAFFIC KASI SA EDSA', tricycle: 'NASINGITAN NG TRICYCLE', kalabaw: 'MAY RIGHT OF WAY ANG KALABAW',
      lubak: 'MAS MALALIM PA SA HUGOT', baha: 'JEEP PO ITO, HINDI BANGKA', aso: 'SAFE ANG ASO. IKAW, HINDI.',
    },
    crashed: 'TAGILID NA, PRE!', survived: 'BIYAHE TAPOS!',
  },

  // The demo bot reacts late on purpose, like a person: that is what makes near misses.
  bot: {
    reaction: [0.05, 0.17], slack: [0.01, 0.22], hopAt: [0.09, 0.3],
    lapse: (t) => 0.01 + 0.05 * (t / 180), lapseTime: 0.5, // chance per row of zoning out
    brakeSkill: 0.5, // chance it brakes in time when it is running late
  },

  // Bouncy fiesta tune (original), played by the engine synth.
  music: { bpm: 146, root: 65.4, bass: [0, 0, 7, 0, 5, 5, 12, 5, 7, 7, 14, 7, 0, 7, 4, 2], lead: [12, 16, 19, 16, 17, 21, 19, 16, 14, 17, 19, 17, 16, 14, 12, 7] },
};
