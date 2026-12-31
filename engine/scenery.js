/* engine/scenery.js - places a game can be set in, and the hook that draws them.
 * A game opts in with one line in its config:
 *     scene: { setting: 'plaza', time: 'hapon', props: ['jeepney', 'taho', 'cat'] }
 * No scene line: the game keeps drawing its own street, untouched.
 * Everything here is background. It is painted once per light into cached sheets, uses only its own fixed-seed
 * random numbers, and is a pure function of the clock it is given, so it can never change a run.
 * `signs` hangs parody signs and tarps in the backdrop (KARATULA, below).
 * Try a look without editing anything: index.html?scene=palengke/umaga/taho,cat/labada,kilig */
(function (DA) {
  'use strict';
  const TAU = Math.PI * 2, INK = '#33211c', TOD = () => DA.timeofday;

  // ---- Drawing helpers (the same ink line and flat colours as the games) -----------------------
  const ink = (g, line) => { if (line) { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); } };
  const rr = (g, x, y, w, h, r, fill, line = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); ink(g, line); };
  const oval = (g, x, y, a, b, fill, line = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); ink(g, line); };
  const shape = (g, pts, fill, line = 3) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); ink(g, line); };
  const seg = (g, color, w, ...pts) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  /** Text shrunk to fit. Signs on things that face left are un-mirrored (g.mirror). */
  const label = (g, str, x, y, max, size, color) => {
    const o = { size: Math.min(size, max / DA.textWidth(str, 1)), align: 'center', color };
    if (!g.mirror) return DA.text(g, str, x, y, o);
    g.save(); g.translate(x, y); g.scale(-1, 1); DA.text(g, str, 0, 0, o); g.restore();
  };

  // Cached sheets with their origin at the bottom centre, already shifted to the light they will be seen in.
  const sheets = new Map();
  const sheet = (key, L, w, h, draw, { res = 1.5, lit = null, mirror = false } = {}) => {
    const id = key + '|' + L.key + (mirror ? '|m' : '');
    let s = sheets.get(id);
    if (s) return s;
    const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res);
    const g = c.getContext('2d'); g.scale(res, res); g.translate(w / 2, h);
    if (mirror) { g.scale(-1, 1); g.mirror = true; }
    draw(g); TOD().bake(c, L);
    if (lit) lit(g); // lamps and windows keep their own colour
    sheets.set(id, (s = { c, w, h }));
    return s;
  };
  const stamp = (ctx, s, x, y, k = 1, squash = 1) => ctx.drawImage(s.c, x - (s.w * k) / 2, y - s.h * k * squash, s.w * k, s.h * k * squash);
  const FLAGS = ['#e63946', '#ffd23f', '#2a9df4', '#3aa655', '#ff86bd'];
  /** Banderitas across the whole width, gently swinging. */
  const banderitas = (ctx, L, w, y, t, o = 0) => {
    const n = Math.ceil(w / 64) + 1;
    for (let i = 0; i < n; i++) {
      const k = i + o, col = FLAGS[k % 5], sag = 24 * Math.sin(((k % 8) / 8) * Math.PI) + Math.sin(t * 2 + k) * 3;
      stamp(ctx, sheet('band' + col, L, 64, 40, (g) => { seg(g, '#ffffff', 3, -32, -36, 32, -36); shape(g, [-20, -36, 20, -36, 0, -4], col, 2.5); }), -w / 2 + i * 64, y + sag + 40);
    }
  };
  const lamp = (g, x, y, r, a = 0.8) => { DA.glow(g, x, y, r, '#ffc860', a); oval(g, x, y, r * 0.1, r * 0.1, '#fff6c8'); };

  // ---- Things the places are built from ----------------------------------------------------------
  const yero = (g, x, w, y, color) => { shape(g, [x - w / 2 - 12, y + 30, x - w / 2 + 10, y, x + w / 2 - 10, y, x + w / 2 + 12, y + 30], color, 4); for (let i = -w / 2 + 14; i < w / 2; i += 19) seg(g, 'rgba(0,0,0,0.2)', 3, x + i, y + 4, x + i * 1.05, y + 26); };
  const damit = (g, x, y, c) => shape(g, [x, y, x + 34, y, x + 41, y + 14, x + 31, y + 17, x + 31, y + 47, x + 3, y + 47, x + 3, y + 17, x - 7, y + 14], c, 3);
  const at = (g, x, y, k, draw) => { g.save(); g.translate(x, y); g.scale(k, k); draw(g); g.restore(); };
  const bahay = (g, v) => {
    const wall = ['#f0a878', '#8ccdb0', '#f2d27a', '#9fc4ee'][v], trim = ['#e63946', '#2a7de0', '#3aa655', '#ff86bd'][v];
    rr(g, -160, -220, 320, 220, 3, wall, 4); rr(g, -152, -96, 84, 56, 2, 'rgba(255,255,255,0.28)', 0); rr(g, 70, -206, 82, 60, 2, 'rgba(120,70,40,0.18)', 0);
    rr(g, 34, -138, 76, 138, 3, '#7a5234', 4); oval(g, 98, -66, 4, 4, '#ffd23f'); rr(g, 46, -126, 52, 40, 2, '#5e3d27', 3);
    rr(g, -130, -186, 116, 80, 3, '#5b3f2e', 4); g.fillStyle = trim; g.fillRect(-126, -182, 38, 72); g.fillRect(-56, -182, 38, 72);
    for (let x = -118; x < -20; x += 18) seg(g, 'rgba(255,255,255,0.55)', 3, x, -184, x, -108);
    yero(g, 0, 336, -250, ['#b5654a', '#5f8f9c', '#a9b3b8', '#b5654a'][v]);
  };
  const tindahan = (g) => {
    rr(g, -170, -230, 340, 230, 3, '#ffcf6a', 4); rr(g, -146, -168, 206, 100, 4, '#4a2a1c', 4);
    const c = ['#e63946', '#ffd23f', '#3aa655', '#2a9df4', '#ff86bd', '#ffffff'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) rr(g, -136 + i * 21.5, -142 + r * 42, 15, 26, 2, c[(i * 5 + r * 3) % 6], 1.5);
    rr(g, -154, -70, 222, 14, 3, '#8a5a34', 3.5); rr(g, 84, -150, 66, 150, 3, '#2a7d5a', 4);
    for (let i = 0; i < 10; i++) shape(g, [-178 + i * 35.6, -206, -142.4 + i * 35.6, -206, -142.4 + i * 35.6, -184, -160.2 + i * 35.6, -174, -178 + i * 35.6, -184], i % 2 ? '#ffffff' : '#e63946', 3);
    rr(g, -160, -300, 320, 86, 8, '#e63946', 5); label(g, 'SARI-SARI', 0, -270, 280, 7, '#ffffff'); label(g, 'MAY YELO - LOAD NA DITO', 0, -234, 280, 3, '#ffe28a');
  };
  const puno = (g, a = '#3f9b4a', b = '#58b85c') => {
    shape(g, [-20, 0, -13, -170, 13, -170, 22, 0], '#8a5a34', 4);
    for (const [x, y, r] of [[-70, -200, 58], [66, -204, 60], [0, -170, 56], [-34, -278, 62], [42, -282, 60]]) oval(g, x, y, r, r * 0.86, a, 4);
    for (const [x, y, r] of [[-60, -212, 38], [58, -218, 40], [0, -230, 60], [-26, -290, 40], [40, -292, 38]]) oval(g, x, y, r, r * 0.8, b);
  };
  const niyog = (g, lean = 1, h = 360) => { // coconut palm
    const tx = lean * 70, ty = -h;
    seg(g, INK, 26, 0, 0, lean * 14, -h * 0.4, tx * 0.62, -h * 0.75, tx, ty); seg(g, '#a9794a', 18, 0, 0, lean * 14, -h * 0.4, tx * 0.62, -h * 0.75, tx, ty);
    for (let i = 1; i < 10; i++) { const u = i / 10, x = tx * u * u, y = ty * u; seg(g, 'rgba(70,40,20,0.45)', 3, x - 8, y, x + 8, y - 3); }
    for (const [dx, dy] of [[-120, 34], [-128, -22], [-84, -72], [-20, -96], [52, -90], [108, -46], [128, 14], [92, 66], [-74, 74]]) {
      const mx = tx + dx * 0.55, my = ty + dy * 0.7 - 34, ex = tx + dx, ey = ty + dy;
      g.beginPath(); g.moveTo(tx, ty - 8); g.quadraticCurveTo(mx, my - 12, ex, ey); g.quadraticCurveTo(mx - dx * 0.05, my + 26, tx, ty + 8); g.closePath(); g.fillStyle = dy > 20 ? '#3b8f48' : '#52b058'; g.fill(); ink(g, 3.5);
    }
    for (const [x, y] of [[-14, 12], [12, 14], [0, 24]]) oval(g, tx + x, ty + y, 13, 14, '#8a5a2c', 3);
  };
  const kubo = (g) => { // bahay kubo on stilts
    for (const x of [-92, -40, 40, 92]) rr(g, x - 6, -70, 12, 70, 2, '#8a5f35', 3.5);
    rr(g, -112, -164, 224, 96, 3, '#d9b06a', 4); for (let x = -96; x < 110; x += 18) seg(g, 'rgba(110,70,30,0.35)', 3, x, -160, x, -72);
    rr(g, -84, -146, 58, 46, 2, '#6a4526', 3.5); rr(g, 26, -150, 48, 80, 2, '#7a5230', 3.5);
    shape(g, [-154, -154, -70, -272, 70, -272, 154, -154], '#b8893f', 4.5);
    for (let r = 0; r < 4; r++) { const y = -168 - r * 26, w = 134 - r * 18; for (let x = -w; x < w; x += 17) seg(g, 'rgba(95,60,20,0.4)', 3, x, y, x + 4, y + 13); }
    shape(g, [-78, -268, -64, -286, 64, -286, 78, -268], '#8f6728', 4);
    seg(g, INK, 11, 34, -70, 20, 0); seg(g, INK, 11, 66, -70, 76, 0); for (const y of [-54, -34, -14]) seg(g, '#a9794a', 7, 28, y, 72, y);
  };
  const poste = (g, sag = false) => {
    rr(g, -8, -470, 16, 470, 3, '#9a8f86', 4); rr(g, -60, -452, 120, 10, 3, '#7a5234', 3); for (const x of [-52, -22, 22, 52]) rr(g, x - 5, -464, 10, 13, 2, '#dff3ff', 2.5);
    seg(g, INK, 7, 0, -350, 50, -366); oval(g, 58, -362, 18, 9, '#fff3a8', 3);
    if (sag) { rr(g, -26, -300, 36, 46, 4, '#7d8790', 3.5); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(0, -400, 24 + i * 5, 20 + i * 4, i, 0, TAU); g.strokeStyle = 'rgba(35,25,30,0.8)'; g.lineWidth = 3; g.stroke(); } }
  };
  const ulap = (ctx, L, w, y, t, k = 1) => {
    const s = sheet('ulap', L, 240, 100, (g) => { for (const [x, y, r] of [[-66, -30, 28], [-28, -48, 38], [24, -44, 42], [68, -30, 28]]) oval(g, x, y, r, r, '#ffffff'); g.fillStyle = '#ffffff'; g.fillRect(-70, -32, 142, 30); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.85; g.fillStyle = L.cloud; g.fillRect(-120, -100, 240, 100); }, { res: 1 });
    const n = L.rain ? 8 : 5, span = w + 300; ctx.globalAlpha = L.rain ? 0.8 : 0.9;
    for (let i = 0; i < n; i++) stamp(ctx, s, ((i * (span / n) + i * 37 + t * (7 + (i % 3) * 2)) % span) - span / 2, y - (i % 3) * 62, k * (0.85 + (i % 2) * 0.4) * (L.rain ? 1.5 : 1));
    ctx.globalAlpha = 1;
  };
  /** A small seated or standing person for stalls and bleachers; y = where the chest meets the counter. */
  const tao = (g, x, y, shirt, skin, cap) => { rr(g, x - 17, y - 34, 34, 40, 10, shirt, 3); oval(g, x, y - 48, 16, 16, skin, 3); g.fillStyle = cap || '#231510'; g.beginPath(); g.arc(x, y - 51, 16, Math.PI, 0); g.fill(); oval(g, x - 6, y - 46, 2, 3, INK); oval(g, x + 6, y - 46, 2, 3, INK); seg(g, INK, 2, x - 4, y - 39, x, y - 37, x + 4, y - 39); };
  const SKIN = ['#b9783f', '#a5672f', '#c98f62', '#8f5528'];
  const speck = (g, r, n, light, dark) => { for (let i = 0; i < n; i++) { g.fillStyle = r.chance(0.5) ? light : dark; g.fillRect(r.range(4, 410), r.range(4, 410), r.range(3, 9), r.range(3, 7)); } };

  // ---- Signs -----------------------------------------------------------------------------------------
  // SAFE PARODY ONLY. Every name here is invented. Never add a real company, product, logo, slogan, mascot, party or
  // candidate, nor one spelled almost like it; if in doubt, make up something sillier. The videos made with these games are public.
  const tarp = (g, w, h, c, trim) => { // hung by its corners, sagging a little
    for (const s of [-1, 1]) for (const y of [-h / 2 + 4, h / 2 - 4]) seg(g, '#e8e2d4', 2.5, s * (w / 2 - 5), y, s * (w / 2 + 13), y + (y < 0 ? -13 : 9));
    g.beginPath(); g.moveTo(-w / 2, -h / 2); g.quadraticCurveTo(0, -h / 2 + 7, w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.quadraticCurveTo(0, h / 2 + 7, -w / 2, h / 2); g.closePath(); g.fillStyle = c; g.fill(); ink(g, 4);
    g.save(); g.clip(); g.fillStyle = trim; g.fillRect(-w / 2, h / 2 - 9, w, 20); g.fillStyle = 'rgba(255,255,255,0.13)'; for (const x of [-w * 0.3, w * 0.18]) shape(g, [x, -h, x + 22, -h, x + 4, h, x - 18, h], 'rgba(255,255,255,0.13)', 0); g.restore();
  };
  const board = (g, w, h, c, trim) => { rr(g, -w / 2, -h / 2, w, h, 7, trim, 4.5); rr(g, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 4, c, 0); };
  const mukha = (g, x, y, r, skin, hair) => { oval(g, x, y, r, r, skin, 2.2); g.fillStyle = hair; g.beginPath(); g.arc(x, y - r * 0.15, r, Math.PI, 0); g.fill(); for (const s of [-1, 1]) oval(g, x + s * r * 0.36, y + 1, 1.5, 2, INK); g.beginPath(); g.arc(x, y + r * 0.3, r * 0.45, 0, Math.PI); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); ink(g, 1.6); };
  /** kind says where it goes: a board over a shop, a tarp overhead, or something low on a wall. */
  const KARATULA = {
    'aling-nena': { kind: 'board', w: 250, h: 66, draw(g) { board(g, 250, 66, '#ffe28a', '#3aa655'); label(g, 'ALING NENA STORE', 0, -9, 224, 5, '#c4343f'); label(g, 'UTANG? BUKAS NA LANG', 0, 17, 200, 2.7, '#2a5a3a'); } },
    'mang-berto': { kind: 'board', w: 256, h: 66, draw(g) { board(g, 256, 66, '#dff3ff', '#2a6fc0'); label(g, 'TINDAHAN NI MANG BERTO', 0, -8, 232, 4.6, '#24406b'); label(g, 'SARI-SARI AT KWENTUHAN', 0, 17, 200, 2.7, '#c4553f'); } },
    bubuyum: { kind: 'board', w: 256, h: 104, draw(g) { // fried chicken by a bubuyog in a salakot
      board(g, 256, 82, '#157a80', '#ffd23f'); label(g, 'BUBUYUM', 36, -11, 144, 6.6, '#ffe45a'); label(g, 'PRITONG MANOK, BZZZ!', 36, 18, 144, 2.6, '#ffffff');
      for (const [x, y, a] of [[-102, -12, -0.7], [-62, -12, 0.7]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, -8, 9, 18, 0, 0, TAU); g.fillStyle = '#dff6ff'; g.fill(); ink(g, 2.5); g.restore(); }
      oval(g, -82, 10, 23, 26, '#ffc21a', 3.5); g.save(); g.beginPath(); g.ellipse(-82, 10, 21, 24, 0, 0, TAU); g.clip(); g.fillStyle = '#3a2a20'; g.fillRect(-106, 10, 50, 7); g.fillRect(-106, 23, 50, 7); g.restore();
      for (const s of [-1, 1]) oval(g, -82 + s * 8, -3, 3, 4, INK); g.beginPath(); g.arc(-82, 2, 6, 0.2, Math.PI - 0.2); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); shape(g, [-112, -13, -82, -40, -52, -13], '#d9b06a', 3.5);
    }, lit(g) { DA.glow(g, 0, 0, 170, '#ffe9a0', 0.4); } },
    '8-12': { kind: 'board', w: 220, h: 66, draw(g) { board(g, 220, 66, '#5a2f9a', '#ffffff'); label(g, '8-12', -50, 1, 92, 8, '#ffd23f'); label(g, 'MINI-MINI MART', 52, -15, 92, 2.8, '#ffffff'); label(g, 'BUKAS', 52, 3, 90, 2.4, '#d9c8ff'); label(g, 'HANGGANG ANTOK', 52, 18, 90, 2.4, '#d9c8ff'); }, lit(g) { DA.glow(g, 0, 0, 150, '#e6d8ff', 0.5); } },
    kilig: { kind: 'tarp', w: 240, h: 84, draw(g) { tarp(g, 230, 62, '#e0559a', '#5a2a7a'); label(g, 'KILIG KOLA', 22, -9, 160, 5.4, '#ffffff'); label(g, 'LASANG UNANG CRUSH', 22, 12, 160, 2.6, '#ffe28a'); rr(g, -94, -14, 20, 36, 6, '#5a2a7a', 2.8); rr(g, -89, -27, 10, 15, 3, '#5a2a7a', 2.5); oval(g, -84, -27, 6, 3, '#ffd23f', 2); shape(g, [-84, 12, -91, 3, -88, -2, -84, 1, -80, -2, -77, 3], '#ff9ac8', 0); } },
    teleponggoy: { kind: 'tarp', w: 250, h: 84, draw(g) { // a phone company run by an unggoy
      tarp(g, 240, 62, '#ffb03a', '#7a4a1c'); label(g, 'TELEPONGGOY', 24, -9, 166, 4.8, '#5a2f14'); label(g, 'LIBRE TEXT, PAG MAY SIGNAL', 24, 12, 170, 2.5, '#5a2f14');
      for (const s of [-1, 1]) oval(g, -90 + s * 18, -4, 7, 8, '#c9905a', 2.5); oval(g, -90, -4, 17, 17, '#7a4a2c', 3); oval(g, -90, 2, 12, 10, '#e8c092', 0); for (const s of [-1, 1]) oval(g, -90 + s * 5, -4, 2, 2.8, INK); g.beginPath(); g.arc(-90, 3, 5, 0.2, Math.PI - 0.2); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); rr(g, -76, -12, 9, 18, 2, '#2b2b38', 2);
    } },
    barangay: { kind: 'tarp', w: 250, h: 84, draw(g) { tarp(g, 240, 62, '#fffdf2', '#2a6fc0'); label(g, 'BARANGAY MASAYA', 22, -9, 176, 4.6, '#24406b'); label(g, 'TULOY PO KAYO!', 22, 12, 150, 2.8, '#c4343f'); oval(g, -92, -4, 19, 19, '#3aa655', 3); oval(g, -92, -4, 12, 12, '#ffd23f', 2); for (const s of [-1, 1]) oval(g, -92 + s * 4, -7, 1.6, 2.2, INK); g.beginPath(); g.arc(-92, -4, 6, 0.2, Math.PI - 0.2); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); } },
    liga: { kind: 'tarp', w: 250, h: 84, draw(g) { tarp(g, 240, 62, '#24406b', '#ff8c1a'); label(g, 'LIGA NG BARANGAY', 22, -9, 178, 4.6, '#ffffff'); label(g, 'FINALS MAMAYA, PAG NAGISING', 22, 12, 176, 2.5, '#ffd23f'); oval(g, -92, -4, 18, 18, '#ff8c1a', 3); seg(g, INK, 2.2, -110, -4, -74, -4); seg(g, INK, 2.2, -92, -22, -92, 14); for (const s of [-1, 1]) { g.beginPath(); g.arc(-92 + s * 22, -4, 15, s > 0 ? Math.PI - 0.9 : -0.9, s > 0 ? Math.PI + 0.9 : 0.9); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke(); } } },
    court: { kind: 'tarp', w: 250, h: 84, draw(g) { tarp(g, 240, 62, '#c4553f', '#ffffff'); label(g, 'COURT NG BAYAN', 22, -9, 176, 4.8, '#ffffff'); label(g, 'BAWAL ANG PIKON', 22, 12, 150, 2.8, '#ffe28a'); rr(g, -112, -22, 40, 28, 2, '#ffffff', 2.8); rr(g, -99, -10, 14, 11, 0, 'rgba(255,255,255,0)', 2); seg(g, '#ff8c1a', 4, -102, 5, -82, 5); for (let i = 0; i < 3; i++) seg(g, '#ffffff', 2, -100 + i * 8, 7, -97 + i * 5, 18); } },
    load: { kind: 'wall', w: 110, h: 62, draw(g) { rr(g, -52, -28, 104, 56, 4, '#dfffd0', 3.5); label(g, 'MAY LOAD DITO', 0, -11, 92, 3, '#1c6a3a'); label(g, 'PREPAID', 0, 11, 80, 3.4, '#c4343f'); } },
    labada: { kind: 'wall', w: 116, h: 66, draw(g) { rr(g, -55, -30, 110, 60, 4, '#d6f0ff', 3.5); label(g, 'LABADA', 12, -11, 72, 3.6, '#2a5fae'); label(g, '20/KILO', 12, 12, 72, 3.4, '#c4343f'); at(g, -39, -12, 0.42, (q) => damit(q, -17, -10, '#ff86bd')); } },
    yelo: { kind: 'wall', w: 110, h: 56, draw(g) { rr(g, -52, -25, 104, 50, 4, '#ffffff', 3.5); label(g, 'ICE DITO', 17, 0, 58, 3.8, '#1c7aa8'); shape(g, [-44, -8, -32, -15, -20, -8, -20, 8, -32, 15, -44, 8], '#a6e4f8', 2.6); seg(g, '#ffffff', 2.6, -40, -5, -32, -1, -24, -5); } },
    ihi: { kind: 'wall', w: 150, h: 66, draw(g) { rr(g, -70, -29, 140, 58, 12, 'rgba(255,253,242,0.92)', 0); label(g, 'BAWAL UMIHI DITO', 0, -9, 126, 3.6, '#d02a2a'); label(g, 'MULTA: 1 PANDESAL', 0, 14, 116, 2.5, '#5a3a2a'); } },
    halalan: { kind: 'wall', w: 180, h: 80, draw(g) { // left over from the last election, nobody took them down
      [['PANGAKO', 'KAPITAN', '#ffd23f', '#2a6fc0', -0.04], ['KAWAY', 'KAGAWAD', '#8fe06a', '#7b2f8f', 0.05], ['NGITI', 'KONSEHAL', '#ffb0d0', '#c4343f', -0.02]].forEach(([name, post, c, d, a], i) => { g.save(); g.translate(-56 + i * 56, 0); g.rotate(a); rr(g, -25, -34, 50, 68, 1, c, 2.6); mukha(g, 0, -14, 12, SKIN[i], i === 1 ? '#5a5a60' : '#231510'); label(g, name, 0, 10, 44, 2.6, d); label(g, post, 0, 23, 42, 2, INK); if (i === 1) shape(g, [25, 34, 25, 12, 6, 34], '#c9bfae', 0); g.restore(); });
    } },
  };
  const LAPIT = { store: 'aling-nena', nena: 'aling-nena', berto: 'mang-berto', bee: 'bubuyum', konbini: '8-12', ice: 'yelo', labandera: 'labada', softdrinks: 'kilig', telco: 'teleponggoy', posters: 'halalan', eleksyon: 'halalan' }; // other names people may try
  // Where signs go in each place, first come first served: [x, y of the middle, size]. A fourth value means it stands on its own posts.
  // Places without shopfronts hang boards and tarps on the same poles, so those two share one list.
  const poste2 = [366, -366, 700, -700, 1040, -1040].map((x) => [x, -180, 0.88, 1]);
  const HARAP = { board: poste2, tarp: poste2, wall: [[196, -84, 0.62, 1], [-196, -84, 0.62, 1], [536, -84, 0.62, 1], [-536, -84, 0.62, 1], [876, -84, 0.62, 1]] };
  const laro = [[-242, -268, 0.8], [270, -288, 0.8], [560, -288, 0.8], [-560, -288, 0.8], [830, -288, 0.8], [-830, -288, 0.8]];
  const PWESTO = {
    kanto: { board: [[190, -258, 1.25], [-162, -286, 1], [542, -286, 1], [-514, -286, 1]], tarp: [[-162, -208, 0.95], [542, -208, 0.95], [-514, -208, 0.95], [894, -208, 0.95], [-866, -208, 0.95]], wall: [[-232, -56, 0.85], [130, -34, 0.8], [470, -56, 0.85], [-586, -56, 0.85], [820, -56, 0.85]] },
    palengke: { board: [[330, -520, 1], [-330, -520, 1], [620, -520, 1], [-620, -520, 1]], tarp: [[-150, -370, 0.9], [150, -370, 0.9], [-430, -370, 0.9], [430, -370, 0.9], [700, -370, 0.9]], wall: [[55, -46, 0.85], [475, -46, 0.85], [-575, -46, 0.85], [-365, -46, 0.85], [265, -46, 0.85]] },
    eskinita: { board: [[212, -218, 0.86], [-216, -218, 0.86], [440, -218, 0.86], [-440, -218, 0.86]], tarp: [[260, -290, 0.86], [-320, -290, 0.86], [500, -290, 0.86], [-560, -290, 0.86], [740, -290, 0.86]], wall: [[-300, -52, 0.8], [325, -52, 0.76], [520, -52, 0.8], [-520, -52, 0.8], [-395, -52, 0.76]] },
    'covered-court': { board: laro, tarp: laro, wall: [[380, -26, 0.66], [-380, -26, 0.66], [760, -26, 0.66], [-760, -26, 0.66], [0, -90, 0.66]] },
  };
  /** Tidies the list from a config and gives every sign its place. 'load@300' says where. */
  const karatula = (list, name) => {
    const spots = PWESTO[name] || HARAP, used = new Map(), out = [];
    for (const raw of [].concat(list || [])) {
      const [ask, x] = String(raw).split('@'), id = LAPIT[ask] || ask, K = KARATULA[id];
      if (!K) { console.warn('scene sign not known: ' + ask + ' (use ' + Object.keys(KARATULA).join(', ') + ')'); continue; }
      if (out.some((o) => o.id === id)) continue;
      const own = x !== undefined && !isNaN(x), row = spots[K.kind], n = used.get(row) || 0, s = row[own ? 0 : n];
      if (!s) { console.warn('no room left for scene sign: ' + ask); continue; }
      if (!own) used.set(row, n + 1);
      out.push({ id, x: own ? +x : s[0], y: s[1], k: s[2], posts: !!s[3] });
    }
    out.key = out.map((o) => o.id + '@' + o.x).join();
    return out;
  };
  const isabit = (g, signs) => { for (const o of signs) { const K = KARATULA[o.id]; if (o.posts) for (const s of [-1, 1]) { const x = o.x + s * (K.w / 2 - 16) * o.k; seg(g, INK, 11, x, 2, x, o.y - K.h * 0.4 * o.k); seg(g, '#c9a05a', 6, x, 2, x, o.y - K.h * 0.4 * o.k); } at(g, o.x, o.y, o.k, K.draw); } };
  const ilaw = (g, signs) => { for (const o of signs) if (KARATULA[o.id].lit) at(g, o.x, o.y, o.k, KARATULA[o.id].lit); };

  // ---- The places ----------------------------------------------------------------------------------
  // paint(g, w, h, L)       the still part, origin at the bottom centre, h tall
  // lit(g, w, h, L)         lights, painted after the palette shift
  // move(ctx, w, h, t, L)   the few cheap things that move
  // lupa(g, r)              one 420 x 420 tile of ground; curb = [strip, shade] under the backdrop
  // gilid(g, i)             what stands along the sides of the top-down courts
  const SETTINGS = {
    kanto: {
      curb: ['#e4dccb', 'rgba(80,60,50,0.4)'],
      paint(g, w, h) {
        const r = new DA.RNG('scenery-kanto');
        for (let x = -w / 2 + 60, i = 0; x < w / 2 + 80; x += 156, i++) { const bw = r.range(120, 170), bh = r.range(400, 500), c = ['#b9d6e6', '#e6cdb4', '#c9dcc0', '#dcc4d6'][i % 4]; rr(g, x - bw / 2, -bh, bw, bh, 3, c, 0); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) rr(g, x - bw * 0.36 + b * bw * 0.28, -bh + 24 + a * 46, bw * 0.18, 26, 2, DA.mix(c, '#4a6a86', 0.4), 0); }
        for (let x = -w / 2 + 180; x < w / 2; x += 560) at(g, x, -4, 1.15, (q) => puno(q));
        const row = [1, 2, 'T', 3, 0]; for (let i = -4; i <= 4; i++) { const x = i * 352 + 190; if (Math.abs(x) > w / 2 + 170) continue; const v = row[(((i + 2) % 5) + 5) % 5]; at(g, x, 0, 1, (q) => (v === 'T' ? tindahan(q) : bahay(q, v))); }
        at(g, 14, 6, 1, (q) => poste(q));
      },
      lit(g, w, h, L) { if (L.night) for (let i = -4; i <= 4; i++) { const x = i * 352 + 190; if (Math.abs(x) < w / 2) { DA.glow(g, x - 60, -140, 110, '#ffc860', 0.55); } } if (L.night) lamp(g, 72, -356, 150); },
      move(ctx, w, h, t, L) { banderitas(ctx, L, w, -400, t); banderitas(ctx, L, w, -462, t, 3); },
      lupa(g, r) { g.fillStyle = '#c9bfae'; g.fillRect(0, 0, 420, 420); speck(g, r, 260, 'rgba(255,255,255,0.2)', 'rgba(110,90,70,0.13)'); g.strokeStyle = 'rgba(110,90,75,0.4)'; g.lineWidth = 5; g.strokeRect(0, 0, 420, 420); seg(g, 'rgba(110,90,75,0.45)', 3, 40, 0, 74, 52, 60, 96, 104, 140); seg(g, 'rgba(110,90,75,0.45)', 3, 420, 300, 370, 322, 352, 372); },
      tabi: '#8fc26a', gilid(g, i) { if (i % 2) puno(g); else bahay(g, (i / 2) % 4); },
    },

    palengke: { // wet market: a long roof, striped tarps, heaps of isda, gulay and prutas
      curb: ['#b9c0c0', 'rgba(50,60,70,0.4)'],
      paint(g, w, h) {
        rr(g, -w / 2 - 10, -430, w + 20, 430, 0, '#7f6a5a', 0); // dim inside of the hall
        for (let x = -w / 2; x < w / 2; x += 44) rr(g, x, -400, 38, 210, 2, x % 88 ? '#8f7868' : '#87705f', 0);
        for (let x = -w / 2 + 30; x < w / 2; x += 176) rr(g, x - 8, -430, 16, 430, 2, '#5f8f7a', 4);
        yero(g, 0, w + 60, -486, '#c4553f'); rr(g, -w / 2 - 20, -458, w + 40, 20, 0, '#e9dfc6', 4);
        rr(g, -196, -566, 392, 82, 8, '#f3e6c0', 5); label(g, 'PALENGKENG BAYAN', 0, -536, 350, 6, '#c4553f'); label(g, 'SARIWA ARAW-ARAW', 0, -505, 300, 3, '#2a7d5a');
        const r = new DA.RNG('scenery-palengke'), goods = [['ISDA', '#8fb4d8', '#c4d8ec', 1], ['GULAY', '#4f9b4a', '#8bc65a', 0], ['PRUTAS', '#ff9a2a', '#ffd23f', 0], ['KARNE', '#d85a5a', '#f0a0a0', 1], ['BIGAS', '#f6efdc', '#e2d2a8', 0], ['ITLOG', '#f2d9b8', '#fff4e2', 0]], tarp = ['#2a7de0', '#e63946', '#3aa655', '#ff8c1a', '#7b4fc0', '#2fa58a'];
        for (let n = Math.floor(-w / 2 / 210); n * 210 < w / 2 + 120; n++) {
          const x = n * 210 + 105, i = ((n % 6) + 6) % 6, [name, a, b, ice] = goods[i], c = tarp[i];
          for (const s of [-1, 1]) rr(g, x + s * 92 - 5, -276, 10, 276, 2, '#8a6a4a', 3);
          tao(g, x + (i % 2 ? 38 : -34), -104, ['#ff86bd', '#ffffff', '#ffd23f', '#8fe0c0'][i % 4], SKIN[i % 4], i % 3 ? null : '#e8d29a');
          rr(g, x - 98, -98, 196, 98, 3, ['#c9a06a', '#b98a58'][i % 2], 4); for (let q = -80; q < 90; q += 40) seg(g, 'rgba(80,45,20,0.3)', 3, x + q, -78, x + q, -4);
          rr(g, x - 104, -110, 208, 20, 4, ice ? '#dff1fa' : '#a9713f', 4);
          for (let row = 0; row < 3; row++) for (let q = 0; q < 8 - row; q++) { // heaped up
            const px = x - 82 + row * 12 + q * 23.5, py = -118 - row * 14, col = r.chance(0.5) ? a : b;
            if (name === 'ISDA') { oval(g, px, py, 14, 7, col, 2.4); shape(g, [px + 12, py, px + 21, py - 6, px + 21, py + 6], col, 2.2); oval(g, px - 8, py - 1, 1.6, 1.6, INK); } else if (name === 'GULAY') { oval(g, px, py, 12, 9, col, 2.4); seg(g, '#3b8f48', 4, px, py - 6, px + 4, py - 15); } else oval(g, px, py, 11, 9, col, 2.4);
          }
          for (let q = 0; q < 6; q++) shape(g, [x - 114 + q * 38, -286, x - 76 + q * 38, -286, x - 74 + q * 38 + (q - 2.5) * 2, -238, x - 95 + q * 38 + (q - 2.5) * 2, -226, x - 116 + q * 38 + (q - 2.5) * 2, -238], q % 2 ? '#ffffff' : c, 3);
          rr(g, x - 44, -222, 88, 30, 4, '#ffffff', 3); label(g, name, x, -206, 76, 3.4, c);
          rr(g, x + 48, -76, 42, 28, 2, '#ffe28a', 2.5); label(g, String(40 + ((n * n * 7) % 9) * 20), x + 69, -61, 34, 2.8, INK);
        }
      },
      lit(g, w, h, L) { for (let n = Math.floor(-w / 2 / 210); n * 210 < w / 2 + 120; n++) lamp(g, n * 210 + 105, -178, L.night ? 130 : 60, L.night ? 0.75 : 0.35); },
      move(ctx, w, h, t, L) { banderitas(ctx, L, w, -340, t); },
      lupa(g, r) { g.fillStyle = '#a9b0ae'; g.fillRect(0, 0, 420, 420); speck(g, r, 180, 'rgba(255,255,255,0.18)', 'rgba(50,70,80,0.13)'); g.strokeStyle = 'rgba(60,75,80,0.3)'; g.lineWidth = 4; for (let i = 0; i <= 420; i += 105) { seg(g, 'rgba(60,75,80,0.28)', 4, i, 0, i, 420); seg(g, 'rgba(60,75,80,0.28)', 4, 0, i, 420, i); } for (const [x, y, a] of [[110, 90, 50], [310, 260, 62], [150, 340, 38]]) oval(g, x, y, a, a * 0.42, 'rgba(225,240,248,0.24)'); },
      tabi: '#98a09e', gilid(g, i) { const c = ['#2a7de0', '#e63946', '#3aa655'][i % 3]; for (const s of [-1, 1]) rr(g, s * 84 - 5, -190, 10, 190, 2, '#8a6a4a', 3); rr(g, -94, -80, 188, 80, 3, '#c9a06a', 4); for (let q = 0; q < 14; q++) oval(g, -78 + (q % 7) * 26, -88 - Math.floor(q / 7) * 14, 13, 10, ['#ff9a2a', '#8bc65a', '#d85a5a'][i % 3], 2.4); for (let q = 0; q < 6; q++) shape(g, [-108 + q * 36, -220, -72 + q * 36, -220, -72 + q * 36, -180, -90 + q * 36, -168, -108 + q * 36, -180], q % 2 ? '#ffffff' : c, 3); },
    },

    plaza: { // town square: the old stone church, acacias, benches and lamp posts
      curb: ['#e9dcc0', 'rgba(110,80,60,0.4)'],
      paint(g, w, h) {
        for (let x = -w / 2, i = 0; x < w / 2 + 100; x += 150, i++) oval(g, x, -40, 130, 120 + (i % 3) * 26, i % 2 ? '#7fae7a' : '#8dba84'); // tree line far behind
        for (const s of [-1, 1]) for (let n = 0; n < 3; n++) { const x = s * (330 + n * 250); if (Math.abs(x) < w / 2 + 120) at(g, x, -14, 0.8, (q) => bahay(q, (n + (s > 0 ? 2 : 0)) % 4)); }
        const st = '#e8cfa2', dk = '#c9a878', lt = '#f4e2bf';
        for (const s of [-1, 1]) { // bell towers
          rr(g, s * 146 - 44, -400, 88, 400, 2, st, 4.5); for (const y of [-300, -196]) rr(g, s * 146 - 50, y, 100, 13, 2, lt, 3.5);
          for (const y of [-368, -262, -158]) { g.beginPath(); g.moveTo(s * 146 - 19, y + 58); g.lineTo(s * 146 - 19, y + 16); g.arc(s * 146, y + 16, 19, Math.PI, 0); g.lineTo(s * 146 + 19, y + 58); g.closePath(); g.fillStyle = '#5a4136'; g.fill(); ink(g, 3.5); }
          shape(g, [s * 146 - 13, -326, s * 146 + 13, -326, s * 146 + 8, -350, s * 146 - 8, -350], '#d9a441', 3); // kampana
          rr(g, s * 146 - 52, -412, 104, 14, 2, lt, 4); g.beginPath(); g.moveTo(s * 146 - 42, -412); g.quadraticCurveTo(s * 146 - 34, -470, s * 146, -478); g.quadraticCurveTo(s * 146 + 34, -470, s * 146 + 42, -412); g.closePath(); g.fillStyle = '#b5654a'; g.fill(); ink(g, 4.5);
          seg(g, INK, 7, s * 146, -478, s * 146, -508); seg(g, INK, 7, s * 146 - 10, -497, s * 146 + 10, -497);
        }
        shape(g, [-104, 0, -104, -330, -70, -352, -52, -400, 0, -430, 52, -400, 70, -352, 104, -330, 104, 0], st, 4.5); // facade
        rr(g, -108, -214, 216, 13, 2, lt, 3.5); rr(g, -108, -334, 216, 12, 2, lt, 3.5);
        oval(g, 0, -276, 34, 34, '#4a6a9a', 4.5); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; oval(g, Math.cos(a) * 20, -276 + Math.sin(a) * 20, 7, 7, ['#ffd23f', '#e63946'][i % 2]); } oval(g, 0, -276, 8, 8, '#ffffff'); // rose window
        for (const x of [-92, -62, 62, 92]) rr(g, x - 8, -200, 16, 200, 2, lt, 3.5);
        g.beginPath(); g.moveTo(-38, 0); g.lineTo(-38, -112); g.arc(0, -112, 38, Math.PI, 0); g.lineTo(38, 0); g.closePath(); g.fillStyle = '#7a4a2c'; g.fill(); ink(g, 4.5); seg(g, INK, 3.5, 0, -148, 0, 0); for (const s of [-1, 1]) oval(g, s * 8, -60, 4, 4, '#ffd23f');
        rr(g, -9, -400, 18, 30, 2, dk, 3); seg(g, INK, 8, 0, -430, 0, -470); seg(g, INK, 8, -14, -454, 14, -454);
        for (const [y, a] of [[0, 150], [-11, 128]]) rr(g, -a, y - 11, a * 2, 11, 2, lt, 3.5); // steps
        for (const s of [-1, 1]) for (let n = 0; n < 4; n++) { const x = s * (246 + n * 290); if (Math.abs(x) < w / 2 + 120) at(g, x, 0, 1.02, (q) => puno(q, '#4d9650', '#6cb866')); }
        for (let x = -w / 2 + 10; x < w / 2; x += 30) if (Math.abs(x) > 168) { rr(g, x - 6, -36, 12, 32, 5, '#fff8e8', 2.5); } // balustrade
        for (const s of [-1, 1]) { rr(g, s > 0 ? 160 : -w / 2 - 6, -46, w / 2 - 154, 11, 3, '#fff8e8', 3); }
        for (const s of [-1, 1]) for (let n = 0; n < 3; n++) { const x = s * (196 + n * 340); rr(g, x - 6, -190, 12, 192, 3, '#3a4a50', 3); seg(g, '#3a4a50', 7, x - 26, -178, x + 26, -178); for (const q of [-26, 26]) oval(g, x + q, -190, 13, 15, '#fff6d0', 3.5); rr(g, x + s * 80 - 46, -34, 92, 9, 3, '#a9713f', 3); rr(g, x + s * 80 - 46, -54, 92, 9, 3, '#a9713f', 3); for (const q of [-36, 36]) seg(g, INK, 6, x + s * 80 + q, -52, x + s * 80 + q, 0); }
      },
      lit(g, w, h, L) {
        const hot = L.night || L.key.startsWith('hapon'); if (!hot) return;
        for (const s of [-1, 1]) for (let n = 0; n < 3; n++) for (const q of [-26, 26]) lamp(g, s * (196 + n * 340) + q, -190, L.night ? 110 : 62, L.night ? 0.8 : 0.6);
        if (L.night) { DA.glow(g, 0, -80, 150, '#ffb84a', 0.7); DA.glow(g, 0, -276, 90, '#ffd98a', 0.6); }
      },
      move(ctx, w, h, t, L) {
        banderitas(ctx, L, w, -330, t);
        const c = TOD().tone(L, '#ffffff'); // pigeons round the towers
        if (!L.night) for (let i = 0; i < 5; i++) { const a = t * (0.32 + i * 0.03) + i * 1.3, x = Math.cos(a) * (190 + i * 16), y = -440 + Math.sin(a * 2) * 26 - i * 9, f = Math.sin(t * 11 + i) * 6; seg(ctx, INK, 6, x - 10, y - f, x, y, x + 10, y - f); seg(ctx, c, 3, x - 10, y - f, x, y, x + 10, y - f); }
      },
      lupa(g, r) { g.fillStyle = '#dcc7a0'; g.fillRect(0, 0, 420, 420); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { if ((x + y) % 2) { g.fillStyle = 'rgba(190,120,80,0.2)'; g.fillRect(x * 70, y * 70, 70, 70); } } for (let i = 0; i <= 420; i += 70) { seg(g, 'rgba(120,85,55,0.28)', 3, i, 0, i, 420); seg(g, 'rgba(120,85,55,0.28)', 3, 0, i, 420, i); } speck(g, r, 160, 'rgba(255,255,255,0.2)', 'rgba(110,80,50,0.12)'); },
      tabi: '#86b96c', gilid(g, i) { if (i % 2) { rr(g, -60, -40, 120, 12, 3, '#a9713f', 3.5); rr(g, -60, -66, 120, 12, 3, '#a9713f', 3.5); for (const q of [-46, 46]) seg(g, INK, 7, q, -62, q, 0); } else puno(g, '#4d9650', '#6cb866'); },
    },

    baybayin: { // the beach: palms, a nipa cottage, bangka on the water
      curb: ['#f8e8bd', 'rgba(200,160,100,0.35)'],
      paint(g, w, h, L) {
        for (const [x, a, b] of [[-w * 0.3, 210, 74], [w * 0.13, 150, 54], [w * 0.38, 240, 88]]) { g.beginPath(); g.ellipse(x, -196, a, b, 0, Math.PI, 0); g.fillStyle = '#6fa58c'; g.fill(); g.beginPath(); g.ellipse(x + a * 0.3, -196, a * 0.55, b * 0.7, 0, Math.PI, 0); g.fillStyle = '#86b898'; g.fill(); } // islands
        const sea = g.createLinearGradient(0, -198, 0, -30); sea.addColorStop(0, '#2a8fc4'); sea.addColorStop(0.6, '#3cc0cf'); sea.addColorStop(1, '#a6ecdf'); g.fillStyle = sea; g.fillRect(-w / 2, -198, w, 172);
        const r = new DA.RNG('scenery-dagat'); for (let i = 0; i < w / 9; i++) { const y = r.range(-190, -46), q = (y + 198) / 170; const x = r.range(-w / 2, w / 2); seg(g, 'rgba(255,255,255,0.35)', 1.5 + q * 2.5, x, y, x + 10 + q * 26, y); }
      },
      paintFront(g, w) { // drawn over the moving water
        g.fillStyle = '#f3dca4'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -34); for (let x = -w / 2; x <= w / 2; x += 40) g.lineTo(x, -32 - 7 * Math.sin(x * 0.021)); g.lineTo(w / 2, 0); g.fill();
        for (const s of [-1, 1]) for (let n = 0; n < 4; n++) { const x = s * (224 + n * 262) + (n % 2) * 30; if (Math.abs(x) < w / 2 + 100) at(g, x, -2, 1 - (n % 2) * 0.14, (q) => niyog(q, n % 2 ? s : -s, 366)); }
        at(g, 420, -2, 0.94, (q) => kubo(q)); at(g, -500, -2, 0.94, (q) => kubo(q));
        for (const [x, c] of [[-120, '#e63946'], [640, '#2a9df4'], [-760, '#3aa655']]) { shape(g, [x - 86, -34, x + 86, -34, x + 58, -6, x - 56, -6], c, 4); seg(g, '#ffffff', 5, x - 72, -24, x + 72, -24); seg(g, INK, 5, x - 40, -34, x - 52, -14); } // beached bangka
        for (const [x, c] of [[150, '#ff86bd'], [-620, '#ffd23f']]) { seg(g, INK, 7, x, 0, x, -126); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x, -156); g.quadraticCurveTo(x - 72 + i * 24, -146, x - 84 + i * 28, -106); g.lineTo(x - 56 + i * 28, -106); g.quadraticCurveTo(x - 48 + i * 24, -146, x, -156); g.fillStyle = i % 2 ? '#ffffff' : c; g.fill(); ink(g, 2.6); } }
      },
      lit(g, w, h, L) { if (L.night) DA.glow(g, 200, -170, 150, '#dfe8ff', 0.5); },
      litFront(g, w, L) { if (L.night) for (const x of [420, -500]) DA.glow(g, x - 30, -120, 130, '#ffc860', 0.8); },
      move(ctx, w, h, t, L) {
        const T = TOD(), foam = T.tone(L, '#ffffff');
        for (const [ox, oy, k, c, v] of [[-90, -128, 0.62, '#ffd23f', 1], [330, -150, 0.46, '#e63946', -1]]) { // bangka under sail
          const x = ox + Math.sin(t * 0.07 * v + ox) * 120, y = oy + Math.sin(t * 1.3 + ox) * 3;
          stamp(ctx, sheet('bangka' + c, L, 200, 200, (g) => { shape(g, [-6, -190, -6, -44, -76, -50], c, 4); shape(g, [6, -176, 6, -44, 66, -52], '#ffffff', 4); seg(g, INK, 6, 0, -194, 0, -30); shape(g, [-86, -40, 86, -40, 56, -14, -56, -14], '#ffffff', 4); g.fillStyle = '#2a7de0'; g.fillRect(-66, -31, 132, 7); seg(g, INK, 5, -92, -10, 92, -10); }), x, y + 14 * k, k);
        }
        for (let i = 0; i < 3; i++) { const y = -78 + i * 19 + Math.sin(t * 0.9 + i * 2) * 5; ctx.beginPath(); for (let x = -w / 2; x <= w / 2; x += 44) ctx.lineTo(x, y + Math.sin(x * 0.03 + t * (0.9 + i * 0.2) + i) * 4); ctx.globalAlpha = 0.35 + i * 0.2; ctx.strokeStyle = foam; ctx.lineWidth = 3 + i * 2; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.globalAlpha = 1;
      },
      lupa(g, r) { g.fillStyle = '#f0d9a2'; g.fillRect(0, 0, 420, 420); speck(g, r, 320, 'rgba(255,255,255,0.35)', 'rgba(180,130,70,0.18)'); for (let i = 0; i < 9; i++) { const x = r.range(30, 330), y = r.range(20, 400); seg(g, 'rgba(180,130,70,0.24)', 4, x, y, x + 24, y - 5, x + 52, y); } for (const [x, y, c] of [[90, 300, '#ffb0a0'], [330, 120, '#ffffff'], [240, 230, '#ffcf8a']]) { oval(g, x, y, 8, 6, c, 2.2); seg(g, 'rgba(120,70,50,0.5)', 1.6, x, y - 5, x, y + 5); } },
      tabi: '#f7e6b8', gilid(g, i) { if (i % 3 === 2) kubo(g); else niyog(g, i % 2 ? 1 : -1, 260); },
    },

    probinsya: { // rice fields under a volcano, a kubo, and a kalabaw
      curb: ['#a9824e', 'rgba(70,90,40,0.45)'],
      paint(g, w, h) {
        const ridge = (y, amp, f, c, o) => { g.beginPath(); g.moveTo(-w / 2, 0); for (let x = -w / 2; x <= w / 2; x += 26) g.lineTo(x, y - amp * Math.sin(x * f + o) - amp * 0.5 * Math.sin(x * f * 2.3 + o * 2)); g.lineTo(w / 2, 0); g.fillStyle = c; g.fill(); };
        g.beginPath(); g.moveTo(-430, -150); g.quadraticCurveTo(-200, -190, -126, -424); g.lineTo(-86, -424); g.quadraticCurveTo(0, -190, 220, -150); g.fillStyle = '#7f9fc0'; g.fill(); // perfect-cone volcano
        shape(g, [-126, -424, -86, -424, -70, -372, -90, -386, -106, -364, -122, -388, -142, -372], '#dfeaf4', 0);
        for (const [x, y, r] of [[-100, -440, 15], [-78, -454, 20], [-46, -462, 15]]) oval(g, x, y, r, r * 0.8, 'rgba(255,255,255,0.75)');
        ridge(-206, 30, 0.0082, '#8fb79a', 1); ridge(-172, 20, 0.012, '#6fa678', 3);
        const rows = [['#b9d86a', -154], ['#8fc653', -128], ['#cfdf74', -100], ['#86bf4e', -68], ['#a9d05e', -32]]; // the palayan, step by step
        rows.forEach(([c, y], i) => { g.beginPath(); g.moveTo(-w / 2, 0); for (let x = -w / 2; x <= w / 2; x += 30) g.lineTo(x, y + Math.sin(x * 0.007 + i * 1.7) * (4 + i)); g.lineTo(w / 2, 0); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(80,110,40,0.55)'; g.lineWidth = 2 + i * 0.7; g.beginPath(); for (let x = -w / 2; x <= w / 2; x += 30) g.lineTo(x, y + Math.sin(x * 0.007 + i * 1.7) * (4 + i)); g.stroke(); for (let x = -w / 2; x < w / 2; x += 13 + i * 5) seg(g, i % 2 ? 'rgba(60,120,40,0.4)' : 'rgba(255,250,190,0.45)', 1.6 + i * 0.6, x, y + 12 + i * 2, x + 2, y + 5 - i * 1.5); });
        for (const [x, k] of [[-246, 0.5], [60, 0.42], [640, 0.55], [-700, 0.6]]) at(g, x, -112, k, (q) => niyog(q, x > 0 ? -1 : 1, 330));
        at(g, 282, -26, 0.86, (q) => kubo(q)); at(g, -640, -30, 0.8, (q) => kubo(q));
        for (const s of [-1, 1]) for (let n = 0; n < 3; n++) { const x = s * (430 + n * 250); if (Math.abs(x) < w / 2 + 80) at(g, x, -4, 1, (q) => (n % 2 ? puno(q) : niyog(q, -s, 350))); }
        for (let x = -w / 2 + 12; x < w / 2; x += 74) rr(g, x - 6, -46, 12, 50, 4, '#d2b06a', 3); // bakod na kawayan
        for (const y of [-34, -16]) { seg(g, INK, 11, -w / 2, y, w / 2, y); seg(g, '#dcbf7c', 6, -w / 2, y, w / 2, y); }
      },
      lit(g, w, h, L) { if (L.night) for (const [x, y] of [[258, -136], [-664, -126]]) DA.glow(g, x, y, 110, '#ffc860', 0.85); },
      move(ctx, w, h, t, L) {
        const bx = -178, by = -44, T = TOD(); // the kalabaw flicks its tail and chews
        stamp(ctx, sheet('kalabaw', L, 220, 150, (g) => {
          for (const x of [-52, -30, 34, 54]) rr(g, x - 9, -48, 18, 48, 5, x === -30 || x === 34 ? '#4b4a55' : '#5d5c68', 3.5);
          oval(g, 0, -72, 76, 37, '#6a6975', 4); oval(g, -6, -84, 52, 18, '#7b7a87');
        }), bx, by, 0.8);
        const nod = Math.sin(t * 0.9) * 4; stamp(ctx, sheet('kalabaw-ulo', L, 130, 110, (g) => { shape(g, [10, -66, 30, -92, 58, -98, 40, -76, 26, -58], '#d8cdb8', 3.5); shape(g, [-10, -66, -34, -90, -60, -92, -42, -74, -26, -58], '#d8cdb8', 3.5); oval(g, 0, -46, 24, 28, '#6a6975', 4); oval(g, 2, -26, 18, 14, '#8c8a96', 3.5); for (const s of [-1, 1]) { oval(g, s * 10, -52, 3, 4, INK); oval(g, s * 6 + 2, -26, 2.4, 3, INK); shape(g, [s * 22, -58, s * 44, -56, s * 26, -46], '#5d5c68', 3); } }), bx + 66, by - 14 + nod, 0.8);
        const q = Math.sin(t * 2.1) * 12; seg(ctx, INK, 6, bx - 58, by - 64, bx - 70 - q * 0.3, by - 44, bx - 66 + q, by - 24);
        const c = T.tone(L, '#ffffff'); // tagak: white egrets over the fields
        if (!L.night) for (let i = 0; i < 4; i++) { const x = ((t * 34 + i * 58 + 300) % (w + 500)) - w / 2 - 250, y = -262 - i * 15 + Math.sin(t + i) * 8, f = Math.sin(t * 6 + i) * 8; seg(ctx, INK, 7, x - 15, y - f, x, y, x + 15, y - f); seg(ctx, c, 4, x - 15, y - f, x, y, x + 15, y - f); }
        else for (let i = 0; i < 12; i++) { const a = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9); DA.glow(ctx, ((i * 149) % 900) - 450 + Math.sin(t * 0.7 + i) * 24, -60 - ((i * 47) % 110) + Math.cos(t * 0.9 + i) * 12, 13, '#d8ff7a', a); } // alitaptap
      },
      lupa(g, r) { g.fillStyle = '#c79f68'; g.fillRect(0, 0, 420, 420); for (let i = 0; i < 24; i++) oval(g, r.range(50, 370), r.range(40, 380), r.range(20, 48), r.range(10, 22), r.chance(0.5) ? 'rgba(255,230,180,0.16)' : 'rgba(110,70,30,0.1)'); speck(g, r, 240, 'rgba(255,238,200,0.4)', 'rgba(100,65,34,0.24)'); for (let i = 0; i < 13; i++) { const x = r.range(20, 400), y = r.range(26, 404); for (let q = -2; q <= 2; q++) seg(g, q % 2 ? '#7fb04e' : '#5f9a44', 3.4, x + q * 5, y, x + q * 8, y - 14 + Math.abs(q) * 3); } },
      tabi: '#93c257', gilid(g, i) { if (i % 3 === 0) kubo(g); else if (i % 3 === 1) niyog(g, 1, 280); else puno(g); },
    },

    eskinita: { // a narrow alley: walls on both sides, wires and laundry overhead
      curb: ['#8f8a86', 'rgba(30,25,35,0.5)'],
      paint(g, w, h, L) {
        const r = new DA.RNG('scenery-eskinita'), top = -h, G = 92; // half the gap between the walls
        // Down the alley: more walls closing in on a strip of sky
        shape(g, [-G, 0, -G, top, -46, top, -26, -214, -26, -118], '#8a7468', 4); shape(g, [G, 0, G, top, 46, top, 26, -214, 26, -118], '#74818c', 4);
        for (const [y, q] of [[-420, 0.2], [-320, 0.3], [-230, 0.45]]) for (const s of [-1, 1]) shape(g, [s * 84, y, s * (84 - 30 * (1 - q)), y + 14, s * (84 - 30 * (1 - q)), y + 60, s * 84, y + 62], '#43382f', 3);
        rr(g, -27, -232, 54, 116, 0, '#b98d74', 3); rr(g, -14, -172, 26, 56, 2, '#5a4030', 3); shape(g, [-G, 0, -27, -117, 27, -117, G, 0], '#a09a94', 0); seg(g, 'rgba(40,30,40,0.5)', 5, -4, -116, -14, 0);
        const cols = ['#c98a6a', '#8fa98c', '#b8a07a', '#8d9fb4', '#c7907e', '#a7a29a'];
        for (const s of [-1, 1]) for (let n = 0, x = G; x < w / 2; n++) { // the houses, wall to wall
          const bw = r.range(196, 250), mid = s * (x + bw / 2), c = cols[(n * 2 + (s > 0 ? 1 : 0)) % 6], lo = -250;
          rr(g, mid - bw / 2, top - 10, bw, h + 10, 0, c, 4.5);
          if (n % 2) for (let y = 0; y > lo; y -= 25) for (let q = 0; q < bw; q += 50) seg(g, 'rgba(60,40,40,0.22)', 2.5, mid - bw / 2 + q + ((y / 25) % 2 ? 25 : 0), y, mid - bw / 2 + q + ((y / 25) % 2 ? 25 : 0), y - 25); // hollow blocks
          else { rr(g, mid - bw / 2 + 10, -64, bw * 0.4, 44, 2, 'rgba(70,55,55,0.2)', 0); rr(g, mid + 6, lo + 26, bw * 0.3, 36, 2, 'rgba(255,255,255,0.14)', 0); }
          rr(g, mid - bw / 2, lo - 12, bw, 14, 0, '#6e625c', 3.5);
          const door = s * (n % 2 ? -1 : 1) * bw * 0.22; rr(g, mid + door - 36, -146, 72, 146, 2, ['#5b7f8c', '#8a5236', '#4f7a55'][n % 3], 4.5); rr(g, mid + door - 26, -132, 52, 52, 2, 'rgba(0,0,0,0.2)', 2.5); oval(g, mid + door + 26, -70, 4, 4, '#ffd23f');
          const win = mid - door; rr(g, win - 38, -182, 76, 66, 2, '#3a3038', 4.5); for (let q = -24; q <= 24; q += 16) seg(g, '#c9c2b8', 3.5, win + q, -180, win + q, -118);
          yero(g, mid + door, 104, -178, ['#a9553f', '#5f8f9c', '#8f989c'][n % 3]);
          for (let f = 0; f < 3; f++) { const y = lo - 126 - f * 158; if (y < top - 60) break; for (const q of [-0.24, 0.24]) { rr(g, mid + q * bw - 34, y, 68, 78, 2, '#3a3038', 4.5); g.fillStyle = ['#e63946', '#ffd23f', '#2a9df4', '#ff86bd'][(n + f + (q > 0 ? 1 : 0)) % 4]; g.fillRect(mid + q * bw - 31, y + 3, 18, 72); rr(g, mid + q * bw - 40, y + 78, 80, 9, 2, '#6e625c', 3); } if (f % 2 === 0) { rr(g, mid - 27, y + 26, 54, 36, 3, '#d9dcdc', 3.5); oval(g, mid - 8, y + 44, 12, 12, '#7d8790', 3); } rr(g, mid - bw / 2, y - 34, bw, 11, 0, '#6e625c', 3); }
          if (n === 0) { at(g, mid - door * 0.2 + s * 4, -70, 1, (q) => { rr(q, -42, -20, 84, 38, 2, '#fff6dc', 3); label(q, s < 0 ? 'BAWAL TUMAMBAY' : 'TAO PO!', 0, 0, 72, 2.4, '#c4343f'); }); }
          for (let q = 0; q < 2; q++) { const px = mid - bw * 0.4 + q * 26; rr(g, px - 12, -22, 24, 22, 3, ['#d9a441', '#c94f3d'][q], 3); for (const [a, b] of [[-12, -38], [0, -48], [12, -38]]) oval(g, px + a, b, 8, 10, '#3f8f4a', 2); }
          x += bw;
        }
        for (const s of [-1, 1]) { rr(g, s * 128 - 22, -56, 44, 56, 8, s < 0 ? '#2a6fc0' : '#c4553f', 3.5); for (const y of [-42, -18]) seg(g, 'rgba(0,0,0,0.3)', 4, s * 128 - 20, y, s * 128 + 20, y); } // drums of water
        at(g, -196, 6, 1.12, (q) => poste(q, true));
        for (let i = 0; i < 26; i++) { const y0 = -h + r.range(60, h * 0.5), y1 = -h + r.range(60, h * 0.5), sag = r.range(24, 90); g.beginPath(); g.moveTo(-w / 2, y0); for (const [a, b] of [[-w / 2, -196], [-196, 150], [150, w / 2]]) { const ya = a === -196 ? -500 : a === 150 ? y1 : y0, yb = b === -196 ? -500 : b === 150 ? y1 : y1 - 20; g.quadraticCurveTo((a + b) / 2, (ya + yb) / 2 + sag, b, yb); } g.strokeStyle = 'rgba(28,20,30,0.85)'; g.lineWidth = r.range(2, 4.5); g.stroke(); } // spaghetti wires
      },
      lit(g, w, h, L) {
        if (!L.night) return;
        const r = new DA.RNG('scenery-ilaw');
        for (const s of [-1, 1]) for (let x = 92 + 60; x < w / 2; x += 118) { if (r.chance(0.62)) { const y = r.pick([-348, -348, -506]); DA.glow(g, s * x, y, 84, '#ffc860', 0.7); } if (r.chance(0.55)) DA.glow(g, s * x, -148, 92, '#ffb84a', 0.6); }
        lamp(g, -132, -406, 190, 0.95); lamp(g, 100, -200, 130, 0.85); DA.glow(g, 0, -150, 90, '#ffcf80', 0.75);
      },
      move(ctx, w, h, t, L) {
        const hue = ['#e63946', '#ffffff', '#ffd23f', '#2a9df4', '#ff86bd', '#3aa655'];
        for (const [y, x0, n, o] of [[-318, -170, 6, 0], [-452, -120, 5, 3]]) { // laundry across the gap
          ctx.beginPath(); ctx.moveTo(x0 - 30, y - 6); ctx.quadraticCurveTo(x0 + n * 28, y + 16, x0 + n * 56 + 20, y - 10); ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 3; ctx.stroke();
          for (let i = 0; i < n; i++) { const c = hue[(i + o) % 6]; ctx.save(); ctx.translate(x0 + i * 56 + 18, y + 6 * Math.sin(((i + 0.5) / n) * Math.PI)); ctx.transform(1, 0, Math.sin(t * 1.9 + i * 0.8 + o) * 0.13, 1, 0, 0); stamp(ctx, sheet('damit' + c, L, 60, 56, (g) => damit(g, -17, -52, c)), 0, 54); ctx.restore(); }
        }
      },
      lupa(g, r) { g.fillStyle = '#9d9892'; g.fillRect(0, 0, 420, 420); for (const [x, y, a] of [[90, 80, 60], [300, 190, 76], [160, 330, 56]]) oval(g, x, y, a, a * 0.5, 'rgba(60,55,65,0.12)'); speck(g, r, 260, 'rgba(255,255,255,0.16)', 'rgba(40,35,45,0.16)'); g.strokeStyle = 'rgba(50,45,55,0.35)'; g.lineWidth = 5; g.strokeRect(0, 0, 420, 420); seg(g, 'rgba(50,45,55,0.45)', 3.5, 0, 130, 80, 150, 120, 210, 210, 214, 260, 290); seg(g, 'rgba(50,45,55,0.4)', 3, 420, 60, 350, 84, 330, 130); },
      tabi: '#6e6664', gilid(g, i) { rr(g, -130, -230, 260, 230, 0, ['#c98a6a', '#8fa98c', '#8d9fb4'][i % 3], 4.5); rr(g, -96, -146, 70, 146, 2, '#5b7f8c', 4); rr(g, 14, -172, 86, 66, 2, '#3a3038', 4); for (let q = 28; q < 96; q += 16) seg(g, '#c9c2b8', 3.5, q, -170, q, -108); yero(g, 0, 262, -256, ['#a9553f', '#5f8f9c', '#8f989c'][i % 3]); },
    },

    'covered-court': { // the barangay court: bleachers, a scoreboard, the ring
      curb: ['#d8d2c4', 'rgba(40,50,60,0.4)'],
      paint(g, w, h) {
        for (let x = -w / 2, i = 0; x < w / 2 + 100; x += 170, i++) oval(g, x, -150, 130, 110 + (i % 3) * 20, i % 2 ? '#7fae7a' : '#8dba84'); // trees outside
        for (let x = -w / 2 + 20; x < w / 2; x += 26) seg(g, 'rgba(90,110,120,0.35)', 2.5, x, -400, x, -190); // screen
        const r = new DA.RNG('scenery-liga'), shirts = ['#e63946', '#ffd23f', '#2a9df4', '#ffffff', '#ff86bd', '#3aa655', '#ff8c1a'];
        for (let row = 3; row >= 0; row--) { // bleachers with the barangay on them
          const y = -46 - row * 46; rr(g, -w / 2 - 10, y, w + 20, 50, 0, row % 2 ? '#c7bda8' : '#d6ccb6', 3.5);
          for (let x = -w / 2 + 24 + (row % 2) * 20; x < w / 2; x += 46) if (r.chance(0.6)) { const q = x + r.range(-6, 6); g.save(); g.translate(q, y + 4); g.scale(0.72, 0.72); tao(g, 0, 0, r.pick(shirts), r.pick(SKIN), r.chance(0.25) ? r.pick(shirts) : null); g.restore(); }
        }
        rr(g, -w / 2 - 10, -50, w + 20, 50, 0, '#3a7fb8', 4); // painted front wall
        for (let x = -Math.floor(w / 760) * 380 - 190; x < w / 2; x += 380) label(g, 'LIGA NG BARANGAY', x, -25, 260, 4.4, '#ffffff');
        for (let x = -Math.ceil(w / 660) * 330 - 165; x < w / 2 + 20; x += 330) { rr(g, x - 15, -h, 30, h, 2, '#8d979c', 4.5); rr(g, x - 20, -64, 40, 64, 2, '#e63946', 4); } // columns
        shape(g, [-w / 2 - 10, -h, w / 2 + 10, -h, w / 2 + 10, -470, -w / 2 - 10, -470], '#6f7f88', 4); // roof
        for (let x = -w / 2; x < w / 2; x += 34) seg(g, 'rgba(255,255,255,0.13)', 4, x, -h, x, -474);
        for (const y of [-468, -414]) rr(g, -w / 2 - 10, y, w + 20, 12, 0, '#a4afb4', 3.5); for (let x = -w / 2, i = 0; x < w / 2; x += 54, i++) seg(g, '#8d979c', 7, x, i % 2 ? -460 : -410, x + 54, i % 2 ? -410 : -460); // truss
        rr(g, -330, -396, 176, 92, 6, '#22303a', 4.5); label(g, 'HOME', -290, -376, 60, 2.6, '#ffffff'); label(g, 'GUEST', -194, -376, 60, 2.6, '#ffffff'); label(g, '88', -290, -340, 60, 7, '#ffcf4a'); label(g, '87', -194, -340, 60, 7, '#ff7a5a');
        rr(g, 168, -392, 196, 66, 3, '#e63946', 4.5); label(g, 'TARA LARO CUP', 266, -368, 176, 4.2, '#ffffff'); label(g, 'LABAN, BES!', 266, -343, 150, 3, '#ffe28a');
        rr(g, -9, -330, 18, 330, 2, '#5a666c', 4.5); seg(g, INK, 10, 0, -210, 0, -250); // the ring, dead centre
        rr(g, -88, -386, 176, 124, 5, '#ffffff', 5.5); g.strokeStyle = '#e63946'; g.lineWidth = 6.5; g.strokeRect(-33, -330, 66, 48); seg(g, INK, 14, -38, -272, 38, -272); seg(g, '#ff8c1a', 9, -38, -272, 38, -272);
        for (let i = -3; i <= 3; i++) { seg(g, '#ffffff', 3, i * 12, -266, i * 7, -218); if (i < 3) seg(g, '#ffffff', 2.4, i * 12, -266, (i + 1) * 8.6, -240, i * 7, -218); }
      },
      lit(g, w, h, L) { if (L.night || L.rain) for (let x = -Math.ceil(w / 660) * 330; x < w / 2; x += 330) { rr(g, x - 34, -424, 68, 14, 5, '#fff6d0', 3); DA.glow(g, x, -410, 210, '#fff0c0', L.night ? 0.8 : 0.4); } },
      move(ctx, w, h, t, L) { banderitas(ctx, L, w, -250 - 170, t); },
      lupa(g, r) { g.fillStyle = '#5fa38f'; g.fillRect(0, 0, 420, 420); speck(g, r, 240, 'rgba(255,255,255,0.13)', 'rgba(20,60,60,0.13)'); for (let i = 0; i < 7; i++) { const x = r.range(40, 330), y = r.range(30, 390); seg(g, 'rgba(20,60,60,0.18)', 3, x, y, x + r.range(20, 54), y - r.range(2, 12)); } seg(g, 'rgba(20,60,60,0.24)', 4, 0, 0, 420, 0); seg(g, 'rgba(20,60,60,0.24)', 4, 0, 0, 0, 420); },
      roof: true, tabi: '#c4553f', gilid(g, i) { for (let row = 2; row >= 0; row--) { rr(g, -130, -50 - row * 42, 260, 50, 0, row % 2 ? '#c7bda8' : '#d6ccb6', 3.5); for (let q = 0; q < 4; q++) if ((q + row + i) % 3) { g.save(); g.translate(-96 + q * 64, -46 - row * 42); g.scale(0.72, 0.72); tao(g, 0, 0, FLAGS[(q + row * 2 + i) % 5], SKIN[(q + i) % 4]); g.restore(); } } },
    },
  };

  // ---- Drawing a place -------------------------------------------------------------------------------
  const RES = 1.45;
  for (const name of Object.keys(SETTINGS)) {
    const S = SETTINGS[name];
    /** Paints only the far backdrop, filling the box 0,0 - w,h; the ground starts at the bottom edge. */
    S.drawBackground = (ctx, w, h, t, time, signs = null) => {
      const L = typeof time === 'object' && time ? time : TOD().get(time), box = Math.ceil(w / 40) * 40, tall = Math.round(h), key = name + box + 'x' + tall, near = !!S.paintFront; // signs are painted into the sheet nearest the viewer, once
      const hung = signs && signs.length ? '#' + signs.key : '', back = hung && !near, front = hung && near;
      const still = (part, paint, lit) => sheet(key + part, L, box, tall, (g) => {
        g.save(); paint(g, box, tall, L); g.restore();
        if (part.includes('#')) isabit(g, signs);
        if (L.mist) { const m = g.createLinearGradient(0, -tall, 0, 0); m.addColorStop(0, DA.rgba(L.haze, L.mist * 0.3)); m.addColorStop(1, DA.rgba(L.haze, L.mist)); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = m; g.fillRect(-box / 2, -tall, box, tall); g.restore(); } // haze keeps the wall behind the game
      }, { res: RES, lit });
      ctx.save(); ctx.translate(w / 2, h);
      ulap(ctx, L, w, -tall * 0.68, t);
      const glow = (on, lit) => ((lit || (on && L.night)) ? (g) => { if (lit) lit(g); if (on && L.night) ilaw(g, signs); } : null);
      stamp(ctx, still(back ? hung : '', S.paint, glow(back, S.lit && ((g) => S.lit(g, box, tall, L)))), 0, 0);
      if (S.move) S.move(ctx, box, tall, t, L);
      if (S.paintFront) stamp(ctx, still('+' + (front ? hung : ''), S.paintFront, glow(front, S.litFront && ((g) => S.litFront(g, box, L)))), 0, 0);
      ctx.restore();
    };
    /** One cached tile of ground, 420 x 420. */
    S.ground = (L) => sheet('lupa-' + name, L, 420, 420, (g) => { g.translate(-210, -420); S.lupa(g, new DA.RNG('lupa-' + name)); }, { res: 1.2 });
  }

  // ---- The hook ----------------------------------------------------------------------------------------
  let forced; // ?scene=setting/time/prop,prop/sign,sign previews a look; ?scene=off shows a game's own street
  const url = () => {
    if (forced === undefined) {
      const q = new URLSearchParams(location.search).get('scene');
      if (!q) forced = null; else if (q === 'off') forced = 'off'; else { const [setting, time, props, signs] = q.replace(/ /g, '+').split('/'); forced = { setting, time, props: props ? props.split(',') : [], signs: signs ? signs.split(',') : [] }; } // a '+' in an address arrives as a space
    }
    return forced;
  };
  const known = new WeakMap();
  /** The scene a config asks for, checked once. Null when it asks for none. */
  const resolve = (scene) => {
    const f = url(); if (f === 'off') return null; if (f) scene = f;
    if (!scene || typeof scene !== 'object') return null;
    let R = known.get(scene);
    if (!R) {
      const name = scene.setting || 'kanto';
      if (!SETTINGS[name]) console.warn('scene setting not known: ' + name + ' (use ' + Object.keys(SETTINGS).join(', ') + ')');
      R = { name: SETTINGS[name] ? name : 'kanto', L: TOD().get(scene.time), props: null, signs: null };
      R.props = DA.props.check(scene.props || [], R.L); R.signs = karatula(scene.signs, R.name);
      R.S = SETTINGS[R.name]; known.set(scene, R);
    }
    return R;
  };

  /** Draws a game's scene. Returns false when the game declares none, so it draws its own street as always.
   *   rect    visible rectangle            foot   where the backdrop meets the ground
   *   t       a clock, in seconds          k      size of the backdrop against the game's own units
   *   w, h    size of the backdrop box     edge   top-down courts: where the side strips begin
   *   sun     [x, height] when the game places the moon itself
   *   cx      middle of the backdrop       ground, puddles   false to leave the floor to the game */
  const draw = (ctx, scene, { rect, foot, t = 0, k = 1, w = 1640, h = 760, edge = 0, cx = 0, lane = 10, ground = true, puddles = ground, near = 1200, sun = null }) => {
    const R = resolve(scene);
    if (!R) return false;
    const { S, L } = R, T = TOD(), low = rect.y + rect.h, up = foot - h * k;
    ctx.save();
    if (rect.y < foot) {
      T.sky(ctx, L, rect.x, rect.w, foot, h * k, t, k, sun);
      if (rect.y < up) { ctx.fillStyle = S.roof ? T.tone(L, '#6f7f88') : L.sky[0]; ctx.fillRect(rect.x, rect.y, rect.w, up - rect.y + 1); }
      ctx.save(); ctx.translate(cx - (w * k) / 2, up); ctx.scale(k, k); S.drawBackground(ctx, w, h, t, L, R.signs); ctx.restore();
    }
    if (ground) {
      const s = S.ground(L), y0 = Math.max(foot, rect.y);
      if (low > y0) {
        ctx.save(); ctx.beginPath(); ctx.rect(rect.x, y0, rect.w, low - y0); ctx.clip();
        for (let y = Math.floor((y0 - foot) / 420) * 420 + foot; y < low; y += 420) for (let x = Math.floor(rect.x / 420) * 420; x < rect.x + rect.w; x += 420) ctx.drawImage(s.c, x, y, 421, 421);
        ctx.restore();
        if (rect.y < foot + 60) { ctx.fillStyle = T.tone(L, S.curb[0]); ctx.fillRect(rect.x, foot - 1, rect.w, 44 * k); ctx.fillStyle = S.curb[1]; ctx.fillRect(rect.x, foot + 43 * k, rect.w, 7 * k); }
        if (edge) for (const d of [-1, 1]) { // both sides of a top-down court
          const a = d < 0 ? rect.x : edge, b = d < 0 ? -edge : rect.x + rect.w; if (b <= a) continue;
          ctx.fillStyle = T.tone(L, S.curb[0]); ctx.fillRect(a, y0, b - a, low - y0); ctx.fillStyle = S.curb[1]; ctx.fillRect(d < 0 ? -edge : edge - 8, y0, 8, low - y0);
          const g = edge + 70; if (d < 0 ? a < -g : b > g) { ctx.fillStyle = T.tone(L, S.tabi); if (d < 0) ctx.fillRect(a, y0, -g - a, low - y0); else ctx.fillRect(g, y0, b - g, low - y0); }
          for (let i = 0; i < 4; i++) { const y = foot + 300 + i * 290 + (d > 0 ? 110 : 0), n = (i * 2 + (d > 0 ? 1 : 0)) % 6; if (y < foot + near) stamp(ctx, sheet('gilid-' + R.name + n, L, 380, 420, (q) => S.gilid(q, n)), d * (edge + 220), y, 0.95); }
        }
      }
    }
    if (R.props.length && rect.y < foot + 60) DA.props.draw(ctx, R.props, { L, foot: foot + lane * k, t, k, span: rect.w, cx, sheet, stamp });
    T.overlay(ctx, L, rect, foot, t, { k, puddles });
    ctx.restore();
    return true;
  };

  DA.scenery = { settings: SETTINGS, names: Object.keys(SETTINGS), signs: Object.keys(KARATULA), resolve, draw, tools: { INK, ink, rr, oval, shape, seg, label, damit, tao, at, sheet, stamp } };
})(window.DA);
