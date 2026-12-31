/* sari-sari/config.js - ALL game tuning, items and jokes live here. Time is in seconds, money in pesos.
 * Every brand is an invented parody with its own colours. Keep it so. */
window.ST = window.ST || {};
ST.CONFIG = {
  title: ['SARI-SARI', 'TINDERA'],
  tagline: 'PABILI PO! ANG BILIS MO DAPAT',
  store: 'TINDAHAN NI ALING BEBANG',
  goalTime: 180, // past this the barangay fiesta starts and the pila never ends
  storageKey: 'daily-arcade.sari-sari.best',

  palette: {
    bg: '#5a3522', ink: '#2b1b17', text: '#ffffff', dim: '#fff0cf', cream: '#fff6df',
    red: '#e8413c', yellow: '#ffd23f', green: '#3aa655', blue: '#2a78d4', orange: '#ff8c1a', pink: '#ff86bd',
    wood: '#b9793f', woodDark: '#8a5429', woodLight: '#d69a58',
    good: '#8dff9a', alert: '#ff6b52', coin: '#ffc31f',
  },

  // The shelf, left to right, top to bottom. `at` = when it comes into stock.
  // say: {n} becomes ISA, DALAWA... ; adult: never ordered by children; max: most per order
  items: [
    { id: 'kape',     name: 'KOPIKULIT',   price: 9,  at: 0,  say: ['{n} KOPIKULIT', 'KAPE PO, {n}'] },
    { id: 'sabon',    name: 'TAYM',        price: 8,  at: 0,  say: ['TINGI NA TAYM, {n}', 'SABON TAYM, {n}'] },
    { id: 'itlog',    name: 'ITLOG',       price: 10, at: 0,  say: ['ITLOG, {n}', '{n} ITLOG NGA PO'] },
    { id: 'kola',     name: 'KOLA KO',     price: 15, at: 0,  max: 2, say: ['KOLA KO SA PLASTIK, {n}', 'KOLA PO, {n}'] },
    { id: 'kendi',    name: 'KENDING ASIM', price: 2, at: 0,  say: ['KENDI, {n}', '{n} KENDI PO'] },
    { id: 'chichirya', name: 'BOY HININGA', price: 12, at: 0, max: 2, say: ['BOY HININGA, {n}', 'CHICHIRYA, {n}'] },
    { id: 'shampoo',  name: 'SANSILAW',    price: 7,  at: 18, say: ['SANSILAW, {n}', 'SHAMPOO, {n}'] },
    { id: 'noodles',  name: 'SWERTE MI',   price: 16, at: 18, max: 2, say: ['SWERTE MI, {n}', 'CANTON PO, {n}'] },
    { id: 'load',     name: 'E-LOAD',      price: 20, at: 42, max: 1, say: ['LOAD, 20 PESOS', 'PA-LOAD PO, BENTE'] },
    { id: 'yosi',     name: 'YOSI',        price: 8,  at: 42, max: 2, adult: true, say: ['YOSI, {n}', '{n} STICK NGA'] },
    { id: 'kutsinta', name: 'KUTSINTA',    price: 5,  at: 66, say: ['KUTSINTA, {n}', '{n} KUTSINTA PO'] },
    { id: 'sardinas', name: 'SARDI-NAKO',  price: 24, at: 66, max: 2, say: ['SARDI-NAKO, {n}', 'SARDINAS, {n}'] },
  ],
  numbers: ['', 'ISA', 'DALAWA', 'TATLO', 'APAT'],

  // Customers. kid = no yosi; weight = how often they turn up
  suki: [
    { type: 'aling', weight: 3 }, { type: 'mang', weight: 3 }, { type: 'lola', weight: 2 }, { type: 'tambay', weight: 2 },
    { type: 'rider', weight: 2 }, { type: 'titser', weight: 1 }, { type: 'bata', weight: 2, kid: true }, { type: 'dalagita', weight: 2, kid: true },
  ],

  slots: 4,        // served at the window at once
  stepUp: 0.55,    // pause before the next in line steps up, so goodbyes can be read
  maxPila: 9,      // waiting behind them
  linePatience: 0.62, // patience of people still in the pila runs at this speed
  hearts: { start: 5, max: 5, streak: 25 }, // every 25 suki in a row wins one back

  /** Seconds between customers, before any rush. The main difficulty dial. */
  gap: (t) => (t < 180 ? 2.5 - 1.25 * Math.pow(t / 180, 0.8) : Math.max(0.3, 1.25 - (t - 180) / 50)),
  /** How long a customer waits at the window, plus extra for each thing ordered. */
  patience: (t) => 9.6 - 4.2 * Math.min(1, t / 180) - Math.max(0, t - 180) / 25,
  patiencePerUnit: 0.65,
  /** Weights for an order of 1, 2 or 3 different things. */
  kinds: (t) => [1, Math.min(1.1, t / 75), Math.max(0, Math.min(0.8, (t - 50) / 110))],
  /** Weights for asking 1, 2, 3 or 4 of one thing. */
  counts: (t) => [1, 0.35 + t / 240, Math.min(0.5, t / 200), Math.max(0, Math.min(0.25, (t - 80) / 300))],

  // Rushes: customers arrive `rate` times faster, `crowd` of them at once. who = mostly these types.
  rushes: [
    { at: 40,  until: 52,  rate: 2.1, crowd: 4, name: 'RECESS NA!', sub: 'DAGSA ANG MGA BATA!', who: ['bata', 'dalagita'] },
    { at: 88,  until: 101, rate: 1.9, crowd: 4, name: 'MERYENDA TIME!', sub: 'GUTOM NA ANG BARANGAY!' },
    { at: 134, until: 150, rate: 1.4, crowd: 3, name: 'UWIAN NA!', sub: 'LAHAT DUMAAN SA TINDAHAN!', who: ['rider', 'titser', 'mang', 'dalagita'] },
    { at: 180, until: Infinity, rate: 1.2, crowd: 2, name: 'FIESTA NA!!!', sub: '3 MINUTO NA! BUONG BARANGAY NASA PILA!' },
  ],

  // Time of day outside the window
  phases: [
    { at: 0,   name: 'BUKAS NA!',   top: '#4fb4f2', low: '#d8f4ff', house: '#f0b27a', ground: '#d9b77c' },
    { at: 60,  name: 'TANGHALI',    top: '#2f9df0', low: '#fff3c0', house: '#f5a96b', ground: '#e0be80' },
    { at: 110, name: 'HAPON NA',    top: '#f0994a', low: '#ffe4a0', house: '#d98a5a', ground: '#cf9f66' },
    { at: 150, name: 'TAKIPSILIM',  top: '#8a4a90', low: '#ff9a62', house: '#a8606a', ground: '#a87860' },
    { at: 180, name: 'GABI NA',     top: '#1f1f56', low: '#6a4a9a', house: '#5a4478', ground: '#6a5470', night: true },
  ],

  streak: { step: 8, bonus: 0.5, maxMul: 5 }, // earnings x(1 + bonus per `step` suki in a row)
  tip: 0.6,          // up to 60% extra for serving at full patience
  sakto: { below: 0.2, bonus: 25, slowmoEvery: 2.5 }, // served with under 20% patience left
  sukli: { from: 12, chance: 0.28, time: 5, bonus: 20, bills: [20, 50, 100, 200] },
  wrongTap: 0.06,    // patience everyone at the window loses when you grab something nobody wants
  hintUntil: 14,     // the shelf glows to show new players what to tap

  signs: [['UTANG?', 'BUKAS NA LANG'], ['WALANG', 'UTANGAN'], ['HINDI AKO', 'BANGKO, BES']],
  words: {
    served: ['SALAMAT PO!', 'ANG BILIS!', 'SUKI!', 'THANK YOU PO!', 'SULIT!'],
    sakto: ['SAKTO LANG!', 'MUNTIK NA!', 'BUTI UMABOT!'],
    angry: ['AY BAHALA KA!', 'SA KABILA NA LANG!', 'ANG BAGAL!', 'NAPANIS NA AKO!', 'HMP! DI NA BALE!'],
    wrong: ['HINDI PO YAN!', 'WALANG BUMIBILI!', 'IBA PO!'],
    many: ['PABILI PO!', 'HETO ANG LISTA', 'UTOS NI NANAY', 'MARAMI TO HA'],
    sukli: ['WALA AKONG BARYA', 'BUO ANG PERA KO', 'SUKLI KO PO?'],
    sukliGood: 'SAKTO ANG SUKLI!', sukliBad: 'MALI ANG SUKLI!', sukliLate: 'KEEP THE CHANGE!',
    streak: 'SUKI STREAK', heart: '+1 PASENSYA!', last: ['SANDALI LANG PO!', 'ISANG PASENSYA NA LANG'],
    stock: 'BAGONG DATING!',
    over: ['UBOS NA', 'ANG PASENSYA!'], survived: ['SARADO NA', 'ANG TINDAHAN!'],
    overLine: ['NAUBUSAN KA NG PASENSYA, HINDI NG PANINDA', 'LUMIPAT SILA KAY ALING NENA', 'PAHINGA KA MUNA, BES'],
    survivedLine: ['INUBOS NG FIESTA ANG LAKAS MO!', 'ALAMAT KA NG BARANGAY!'],
  },

  // The demo bot has one hand, like a person, and takes time to look and to move it.
  bot: {
    look: [0.2, 0.46],     // pause before each new tap
    again: 0.17,           // tapping the same thing again
    handSpeed: 1500,       // view units per second
    lapse: (t) => 0.02 + 0.04 * (t / 180), lapseTime: 1,
    misTap: 0.012, sukliLook: 0.45, sukliWrong: 0.08,
  },

  // Easy-going island groove (original), played by the engine synth.
  music: { bpm: 126, root: 98, bass: [0, null, 7, null, 0, null, 7, 9, 5, null, 12, null, 7, null, 4, 2], lead: [16, null, 19, 16, 21, null, 19, null, 17, 16, null, 14, 12, null, 14, null] },
};
