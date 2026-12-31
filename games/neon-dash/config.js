/* neon-dash/config.js - ALL game tuning lives here.
 * Harurot Habal: a habal-habal (motorcycle taxi) racing through the provincial
 * night. The folder keeps its first name, neon-dash, so links, tools and saved
 * records still work.
 * World units: a lane is 100 wide, z runs down the road, 12 units = 1 metre.
 * Time is in seconds. */
window.ND = window.ND || {};
ND.CONFIG = {
  title: ['HARUROT', 'HABAL'],
  tagline: 'KAPIT, ANGKAS! HANGGANG SAAN TAYO?',
  goalTime: 180, // past this the road tightens until nobody can keep up
  storageKey: 'daily-arcade.neon-dash.best',

  // Colour = action, so hazards read instantly: red SWERVE, yellow JUMP, blue SLIDE.
  palette: {
    bg: '#060914', text: '#ffffff', dim: '#b4bfe0', trail: '#ff9d3d',
    wall: '#ff3b2c', hurdle: '#ffd400', beam: '#3d8bff', orb: '#3dff8a', gold: '#ffd400', danger: '#ff2a2a',
  },

  road: { lanes: 5, laneW: 100, unitsPerMetre: 12, viewDist: 4600 },
  camera: { back: 520, laneScale: 1.2, bend: 52 }, // laneScale = screen size at the player

  player: {
    laneTime: 0.095,   // seconds to slide across one lane
    halfWidth: 24,     // hitbox; hazards are 42 either side of their lane centre
    airTime: 0.46, jumpHeight: 130, slideTime: 0.46,
    hurdleHeight: 52,  // must be above this to clear a hurdle
    invuln: 1.5,
  },
  shields: { start: 2, max: 3, orbsPerShield: 130 }, // a hit with no shield left ends the run
  hitSlowdown: 0.6, // speed multiplier right after a hit, recovers in about 2s

  /** Forward speed in units per second. */
  speed: (t) => 950 + 1850 * Math.pow(Math.min(t, 180) / 180, 0.85) + Math.max(0, t - 180) * 12,
  /** Seconds between hazard rows. This is the real difficulty dial. */
  rowGap: (t) => (t < 180 ? 1.02 - 0.5 * Math.pow(t / 180, 0.8) : Math.max(0.2, 0.52 - (t - 180) / 110)),
  /** Spare time guaranteed on top of the swerve a row needs; gone in overtime. */
  mercy: (t) => (t < 180 ? 0.34 - 0.16 * (t / 180) : Math.max(0, 0.18 - (t - 180) / 160)),

  zones: [
    { at: 0,   name: 'PRIMERA',      grid: '#2c7a5c', sky: '#1b3a70', sun: '#ffc46a' },
    { at: 30,  name: 'SEGUNDA',      grid: '#2f7a66', sky: '#27327e', sun: '#ffd98a' },
    { at: 60,  name: 'TERSERA',      grid: '#4a6a80', sky: '#432a80', sun: '#ffb0dc' },
    { at: 90,  name: 'KUWARTA',      grid: '#6a5a86', sky: '#64287a', sun: '#ff8ad8' },
    { at: 120, name: 'KINTA',        grid: '#84566a', sky: '#7a2858', sun: '#ffa45a' },
    { at: 150, name: 'SAGAD NA!',    grid: '#94483a', sky: '#84261c', sun: '#ff6a3c', alarm: true },
    { at: 180, name: 'WALANG PRENO', grid: '#b03a3a', sky: '#8a0e14', sun: '#ffffff', alarm: true },
  ],

  // Rows of five lanes, listed in the order you meet them. Randomly mirrored.
  //   # wall (swerve)   - hurdle (jump)   = beam (slide)   . open
  //   < > sliding wall: starts two lanes away, arrives in the lane where it is drawn
  // from/until = seconds the pattern is in rotation, gap = spacing multiplier.
  patterns: [
    { rows: ['..#..'], from: 0, until: 60, weight: 3 },
    { rows: ['.#.#.'], from: 0, until: 90, weight: 3 },
    { rows: ['##...'], from: 0, until: 90, weight: 3 },
    { rows: ['-----'], from: 8, weight: 2 },
    { rows: ['====='], from: 18, weight: 2 },
    { rows: ['##.##'], from: 14, weight: 3 },
    { rows: ['###..', '..###'], from: 22, weight: 3 },
    { rows: ['#.#.#'], from: 25, weight: 3 },
    { rows: ['#---#'], from: 30, weight: 2 },
    { rows: ['##=##'], from: 35, weight: 2 },
    { rows: ['..<..'], from: 32, until: 140, weight: 3 },
    { rows: ['.>#<.'], from: 45, weight: 3 },
    { rows: ['####.', '#.###'], from: 50, weight: 2, gap: 1.15 },
    { rows: ['.####', '#.###', '##.##', '###.#', '####.'], from: 60, weight: 2, gap: 0.8 }, // staircase
    { rows: ['-----', '====='], from: 65, weight: 2, gap: 1.1 },
    { rows: ['##-##', '##=##'], from: 75, weight: 2, gap: 1.1 },
    { rows: ['#.#.#', '.#.#.', '#.#.#'], from: 80, weight: 3 },
    { rows: ['>>.<<'], from: 90, weight: 3 },
    { rows: ['.####', '####.'], from: 100, weight: 2, gap: 1.3 },
    { rows: ['##.##', '-----', '##.##'], from: 105, weight: 2 },
    { rows: ['#=#-#', '-#=#-'], from: 120, weight: 3 },
    { rows: ['####.', '###.#', '####.', '###.#'], from: 130, weight: 2, gap: 0.8 },
    { rows: ['.####', '-----', '####.'], from: 145, weight: 2, gap: 1.1 },
    { rows: ['#<.>#', '=====', '##.##'], from: 150, weight: 3 },
  ],

  orbs: { points: 50, perRow: 3, chance: 0.75 },
  // Dodges timed this close to impact (seconds) count as near misses.
  nearMiss: { window: 0.115, insane: 0.06, points: 250, combo: 5, slowmoEvery: 1.6 },
  combo: { step: 25, bonus: 0.5, maxMul: 5 }, // score x(1 + bonus per `step`); a hit resets it

  words: {
    start: 'IWAS - TALON - YUKO', goal: '3:00 NA! WALA NANG AWA ANG KALSADA',
    near: ['LUSOT!', 'MUNTIK NA!', 'SINGIT LANG!'], insane: ['SAKTO!', 'GRABE, LUSOT!', 'BUHAY PA TAYO!'],
    mul: 'BILIS!', comboLost: 'PUTOL ANG COMBO', hit: 'BASAG ANG HELMET!', helmet: 'HELMET +1',
    last: ['WALA NANG HELMET', 'ISANG BANGGA NA LANG, TAPOS NA'],
    lost: 'SUMEMPLANG!', won: 'HARI NG KALSADA!', lostLine: 'BAYAD MUNA BAGO BUMANGON, BOSS', wonLine: 'PATI ANGKAS, NAPA-SIGN OF THE CROSS',
  },
  arches: ['MABUHAY', 'INGAT SA BIYAHE', 'FIESTA NA', 'TULOY PO KAYO'], // welcome signs over the road

  // The demo bot reacts late on purpose, like a person: that is what makes near misses.
  bot: {
    reaction: [0.05, 0.17],            // seconds before it notices the next row
    slack: [0.01, 0.22],               // how early it moves beyond what is needed
    jumpAt: [0.09, 0.3], slideAt: [0.04, 0.3], // seconds before impact
    lapse: (t) => 0.01 + 0.042 * (t / 180), // chance per row of zoning out...
    lapseTime: 0.5,                          // ...for this long
  },

  music: { bpm: 150, root: 49, bass: [0, 0, 0, 12, 0, 0, 10, 0, 3, 3, 3, 15, 5, 5, 7, 10], lead: [12, 15, 19, 22, 24, 22, 19, 15] },
};
