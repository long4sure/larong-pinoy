/* sari-sari/art.js - the store, the goods and the suki, all drawn in code.
 * Items and people are painted once into cached sprites. The street and the store
 * itself are painted once into full-screen layers, so each frame is mostly stamping. */
(function (DA, ST) {
  'use strict';
  const C = ST.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (ST.Art = {});

  // ---- Helpers ------------------------------------------------------------------
  const line = (g, w) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
  const rr = (g, x, y, w, h, r, fill, lw = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) line(g, lw); };
  const oval = (g, x, y, a, b, fill, lw = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); if (lw) line(g, lw); };
  const dot = (g, x, y, r, fill, lw = 0) => oval(g, x, y, r, r, fill, lw);
  const shape = (g, pts, fill, lw = 3) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) line(g, lw); };
  const curve = (g, pts, color, lw) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  /** Centred text, shrunk to fit a width. */
  const label = (Art.label = (g, str, x, y, max, size, color, outline = false) => DA.text(g, str, x, y, { size: Math.min(size, max / DA.textWidth(str, 1)), align: 'center', color, outline }));

  // ---- Goods: 100 x 100, centred -----------------------------------------------------
  const sachet = (g, color, tag, name, ink = '#ffffff') => {
    rr(g, -31, -45, 62, 90, 4, color, 3.5);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-29, -43, 58, 8); g.fillRect(-29, 35, 58, 8);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = -26; x < 28; x += 7) { g.fillRect(x, -43, 2, 8); g.fillRect(x, 35, 2, 8); }
    rr(g, -29, -31, 58, 19, 3, tag, 2); label(g, name, 0, -21, 52, 2, ink);
  };
  const GOODS = {
    kape(g) { sachet(g, '#6b3a1e', '#ffe2a8', 'KOPIKULIT', '#6b3a1e'); rr(g, -15, 4, 26, 22, 6, '#ffffff', 2.5); g.beginPath(); g.arc(13, 14, 6, -1.4, 1.4); line(g, 2.5); oval(g, -2, 5, 11, 3.5, '#3a1d0e', 1.5); curve(g, [-7, -1, -11, -4, -7, -8], '#ffe2a8', 2.5); curve(g, [2, -1, -2, -4, 2, -8], '#ffe2a8', 2.5); },
    sabon(g) { sachet(g, '#8bd43c', '#6a3fb0', 'TAYM'); for (const [x, y, r] of [[-10, 12, 12], [9, 5, 9], [10, 23, 7], [-4, -4, 5]]) { dot(g, x, y, r, '#e8fbff', 2.2); dot(g, x - r * 0.3, y - r * 0.35, r * 0.25, '#ffffff'); } },
    shampoo(g) { sachet(g, '#ff7fb5', '#ffffff', 'SANSILAW', '#d13a80'); for (let i = 0; i < 4; i++) curve(g, [-16 + i * 9, -6, -26 + i * 9, 6, -12 + i * 9, 14, 0 + i * 9, 22, -12 + i * 9, 30], i % 2 ? '#5a2f1c' : '#7a4426', 5); },
    itlog(g) { oval(g, 0, 34, 36, 9, '#c9a46a', 3); for (const [x, c] of [[-15, '#f6dcc0'], [15, '#fff3e2']]) { g.beginPath(); g.moveTo(x, -34); g.bezierCurveTo(x + 21, -30, x + 27, 32, x, 32); g.bezierCurveTo(x - 27, 32, x - 21, -30, x, -34); g.fillStyle = c; g.fill(); line(g, 3.2); oval(g, x - 7, -8, 4, 9, '#ffffff'); } },
    kola(g) { // softdrink sa plastik, tied and with a straw
      g.beginPath(); g.moveTo(-9, -24); g.quadraticCurveTo(-38, 0, -27, 36); g.quadraticCurveTo(0, 48, 27, 36); g.quadraticCurveTo(38, 0, 9, -24); g.closePath(); g.fillStyle = '#7a2c1a'; g.fill(); line(g, 3.5);
      curve(g, [-20, 2, -26, 16, -19, 30], 'rgba(255,255,255,0.55)', 5); for (const [x, y] of [[6, 20], [13, 6], [-4, 30], [4, -4]]) dot(g, x, y, 3, '#d98a5a');
      shape(g, [-9, -24, -17, -38, 0, -31, 15, -38, 9, -24], '#dff3ff', 3); g.beginPath(); g.moveTo(3, -10); g.lineTo(14, -48); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.stroke();
      rr(g, -23, 8, 44, 14, 3, '#ffffff', 2); label(g, 'KOLA KO', -1, 15, 38, 1.5, '#b8261f');
    },
    kendi(g) { for (const [x, y, a, c] of [[-10, -16, -0.5, '#e8413c'], [10, 17, 0.35, '#3aa655']]) { g.save(); g.translate(x, y); g.rotate(a); shape(g, [-18, 0, -38, -13, -34, 0, -38, 13], c, 2.8); shape(g, [18, 0, 38, -13, 34, 0, 38, 13], c, 2.8); oval(g, 0, 0, 21, 15, c, 3); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(-10, -11, 5, 22); g.fillRect(4, -11, 5, 22); g.restore(); } },
    chichirya(g) { shape(g, [-32, -44, 32, -44, 29, -36, 35, 10, 30, 44, -30, 44, -35, 10, -29, -36], '#2f9a4a', 3.5); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-29, -42, 58, 6); shape(g, [-34, -26, 34, -32, 34, -12, -34, -6], '#ffd23f', 2.2); g.save(); g.rotate(-0.08); label(g, 'BOY HININGA', 1, -18, 60, 2, '#b8261f'); g.restore();
      dot(g, 0, 17, 17, '#c98d54', 2.8); shape(g, [-12, 8, -2, 11, -12, 13], INK, 0); shape(g, [12, 8, 2, 11, 12, 13], INK, 0); oval(g, 0, 23, 8, 6, '#5a1a14', 2); curve(g, [18, 22, 26, 18, 32, 24], '#d8ff9a', 4); },
    noodles(g) { rr(g, -44, -31, 88, 62, 5, '#ff9d1c', 3.5); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-42, -29, 7, 58); g.fillRect(35, -29, 7, 58); rr(g, -31, -25, 62, 17, 3, '#c2201c', 2); label(g, 'SWERTE MI', 0, -16, 56, 2, '#ffffff'); oval(g, 0, 15, 27, 12, '#ffffff', 2.8); for (let i = 0; i < 4; i++) curve(g, [-18, 11 + i * 2, -8, 3 + i * 3, 0, 12 + i * 1.5, 8, 20 + i, 18, 11 + i * 2], i % 2 ? '#e8a93a' : '#ffd77a', 3); },
    load(g) { rr(g, -25, -45, 50, 90, 9, '#2b2f45', 3.5); rr(g, -19, -35, 38, 60, 3, '#7be0ff', 2); for (let i = 0; i < 4; i++) { g.fillStyle = '#1d6a3a'; g.fillRect(-14 + i * 8, -8 - i * 5, 5, 8 + i * 5); } label(g, 'LOAD', 0, 13, 32, 2, '#c2201c'); dot(g, 0, 35, 4.5, '#aab0c8', 2); },
    yosi(g) { g.save(); g.rotate(-0.6); rr(g, -40, -7, 80, 14, 3, '#ffffff', 3); rr(g, -40, -7, 27, 14, 3, '#e0923a', 3); rr(g, 33, -7, 8, 14, 2, '#8a8a8a', 2); g.restore(); curve(g, [36, -28, 26, -36, 36, -44], '#cfcfcf', 4); label(g, 'ISANG STICK', 4, 37, 80, 1.7, INK); },
    kutsinta(g) { shape(g, [-44, 20, -26, 38, 26, 38, 44, 20, 24, 5, -24, 5], '#4fa94a', 3.2); for (const [x, y] of [[-19, 13], [19, 13], [0, -5]]) { oval(g, x, y + 7, 20, 11, '#a8481a', 3); oval(g, x, y, 20, 11, '#e07a2a', 3); for (let i = 0; i < 5; i++) { g.fillStyle = '#ffffff'; g.fillRect(x - 9 + i * 4, y - 4 + (i % 2) * 4, 5, 2.5); } } },
    sardinas(g) { g.beginPath(); g.rect(-31, -29, 62, 58); g.fillStyle = '#d8342c'; g.fill(); line(g, 3.5); oval(g, 0, 29, 31, 9, '#b0b7bc', 3); g.fillStyle = '#d8342c'; g.fillRect(-29, 14, 58, 14); oval(g, 0, -29, 31, 10, '#dfe6ea', 3.5); oval(g, 0, -29, 22, 6, '#b9c2c8'); rr(g, -30, -15, 60, 16, 1, '#ffe14d', 2); label(g, 'SARDI-NAKO', 0, -7, 54, 2, '#a01c16'); oval(g, -3, 14, 16, 7, '#8fd0ee', 2.2); shape(g, [11, 14, 23, 6, 23, 22], '#8fd0ee', 2.2); dot(g, -11, 12, 2, INK); },
  };
  Art.item = (ctx, id, x, y, k = 1, rot = 0) => DA.drawSprite(ctx, DA.sprite('ss-' + id, 104, GOODS[id]), x, y, k, k, rot);

  // ---- Suki: busts, 220 x 260, their waist on the bottom edge ---------------------------
  const HAIR = '#2a1a14';
  const LOOKS = { // skin, shirt, and what makes each one recognisable
    aling: { skin: '#c98a55', top: '#ff86bd', back(g) { dot(g, 0, -62, 46, HAIR, 3.5); }, over(g) { for (const [x, y] of [[-30, -92], [0, -103], [30, -92]]) rr(g, x - 13, y - 8, 26, 16, 7, '#7fd6ff', 3); for (const [x, y] of [[-34, 34], [-8, 52], [26, 30], [38, 70], [-30, 78], [6, 88]]) { dot(g, x, y, 7, '#ffffff'); dot(g, x, y, 3, P.yellow); } } },
    lola: { skin: '#d6a06c', top: '#8a6ac8', hair: '#d9d6d0', back(g) { dot(g, 0, -104, 18, '#d9d6d0', 3.5); dot(g, 0, -60, 44, '#d9d6d0', 3.5); }, over(g) { g.lineWidth = 3; g.strokeStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 15, -53, 12, 0, TAU); g.stroke(); } shape(g, [-58, 12, 0, 46, 58, 12, 50, -2, 0, 22, -50, -2], '#ffffff', 3); } },
    mang: { skin: '#a8683a', top: '#ffffff', over(g) { shape(g, [-20, -36, 0, -42, 20, -36, 14, -28, 0, -33, -14, -28], HAIR, 0); shape(g, [24, -4, 50, 2, 54, 66, 30, 66], '#7fb6ff', 3); }, sando: true },
    tambay: { skin: '#8f5730', top: '#e8413c', over(g) { g.beginPath(); g.arc(0, -66, 41, Math.PI, 0); g.closePath(); g.fillStyle = P.blue; g.fill(); line(g, 3.5); rr(g, -52, -74, 32, 10, 5, P.blue, 3); label(g, 'BANGKO', 0, 34, 70, 2.8, '#ffffff'); label(g, 'LIGA NG BRGY', 0, 60, 76, 1.8, '#ffe14d'); }, sando: true },
    rider: { skin: '#b9783f', top: '#ff8c1a', over(g) { g.beginPath(); g.arc(0, -62, 45, Math.PI * 0.94, Math.PI * 2.06); g.closePath(); g.fillStyle = '#3a4160'; g.fill(); line(g, 3.5); g.fillStyle = '#ffffff'; g.fillRect(-6, -104, 12, 28); rr(g, -34, 28, 68, 26, 4, '#ffffff', 3); label(g, 'PADALA', 0, 41, 58, 2.6, '#c2201c'); } },
    titser: { skin: '#d6a06c', top: '#4aa8d8', back(g) { rr(g, -44, -98, 88, 92, 34, HAIR, 3.5); }, over(g) { g.lineWidth = 3; g.strokeStyle = INK; for (const s of [-1, 1]) g.strokeRect(s * 15 - 11, -63, 22, 18); shape(g, [-20, 0, 0, 22, 20, 0, 12, -6, -12, -6], '#ffffff', 3); rr(g, 20, 38, 24, 30, 3, '#ffffff', 2.5); } },
    bata: { skin: '#c98a55', top: '#ffffff', kid: true, over(g) { for (const s of [-1, 1]) dot(g, s * 41, -50, 9, '#c98a55', 3); shape(g, [-6, 2, 6, 2, 10, 46, 0, 58, -10, 46], P.red, 3); } },
    dalagita: { skin: '#b9783f', top: '#ffffff', kid: true, back(g) { for (const s of [-1, 1]) { oval(g, s * 52, -48, 15, 30, HAIR, 3.5); dot(g, s * 44, -70, 8, P.pink, 3); } }, over(g) { shape(g, [-30, -4, 0, 30, 30, -4, 40, 12, 0, 50, -40, 12], P.blue, 3); } },
  };
  /** mood: 0 happy, 1 waiting, 2 worried, 3 angry */
  const face = (g, mood, skin) => {
    if (mood === 3) { g.globalAlpha = 0.4; dot(g, 0, -52, 36, '#ff2a1a'); g.globalAlpha = 1; }
    const eye = (s) => {
      if (mood === 0) return curve(g, [s * 15 - 8, -52, s * 15, -63, s * 15 + 8, -52], INK, 4);
      dot(g, s * 15, -53, mood === 2 ? 8.5 : 7, '#ffffff', 2.2); dot(g, s * 15, -52, mood === 2 ? 3 : 4, INK);
      if (mood === 3) { g.beginPath(); g.moveTo(s * 26, -71); g.lineTo(s * 6, -61); line(g, 5.5); }
      if (mood === 2) { g.beginPath(); g.moveTo(s * 24, -66); g.lineTo(s * 9, -71); line(g, 3.5); }
    };
    eye(-1); eye(1);
    if (mood === 0) { g.beginPath(); g.arc(0, -38, 13, 0, Math.PI); g.closePath(); g.fillStyle = '#7a1f1a'; g.fill(); line(g, 3); for (const s of [-1, 1]) dot(g, s * 27, -40, 6, 'rgba(255,90,90,0.45)'); }
    else if (mood === 1) curve(g, [-9, -34, 0, -28, 9, -34], INK, 3.5);
    else if (mood === 2) { curve(g, [-10, -30, -5, -36, 0, -31, 5, -26, 10, -32], INK, 3.5); shape(g, [35, -84, 41, -70, 35, -64, 29, -70], '#7fd6ff', 2.2); }
    else { rr(g, -13, -38, 26, 13, 4, '#ffffff', 3); g.beginPath(); g.moveTo(0, -38); g.lineTo(0, -25); line(g, 2); }
  };
  Art.suki = (ctx, type, mood, x, y, k, rot = 0) => {
    const L = LOOKS[type];
    if (L.kid) k *= 0.84;
    const s = DA.sprite('suki-' + type + mood, 264, (g) => {
      if (L.back) L.back(g);
      for (const q of [-1, 1]) rr(g, q * 58 - 13, 4, 26, 104, 12, L.sando ? L.skin : L.top, 3.5);
      rr(g, -54, -10, 108, 142, 26, L.top, 3.5);
      rr(g, -14, -28, 28, 28, 8, L.skin, 3);
      dot(g, 0, -55, 39, L.skin, 3.5);
      if (type !== 'tambay' && type !== 'rider') { g.beginPath(); g.arc(0, -58, 39, Math.PI * 1.03, Math.PI * 1.97); g.quadraticCurveTo(6, -84, -39, -62); g.fillStyle = L.hair || HAIR; g.fill(); line(g, 3); }
      face(g, mood, L.skin);
      L.over(g);
    });
    DA.drawSprite(ctx, s, x, y - 126 * k, k, k, rot);
  };

  // ---- Small props ------------------------------------------------------------------------
  /** pose: 0 asleep, 1 awake, 2 delighted */
  Art.cat = (ctx, x, y, k, pose, t) => {
    const s = DA.sprite('pusa' + pose, 150, (g) => {
      const c = '#f0a04a', d = '#c9742a';
      if (pose === 0) { curve(g, [44, 34, 66, 40, 50, 48, 20, 54, -8, 48], INK, 16); curve(g, [44, 34, 66, 40, 50, 48, 20, 54, -8, 48], c, 10); oval(g, 6, 32, 44, 24, c, 3.5); } else { curve(g, [34, 44, 64, 30, 50, -4], INK, 15); curve(g, [34, 44, 64, 30, 50, -4], c, 9); oval(g, 4, 28, 32, 30, c, 3.5); rr(g, -18, 38, 14, 18, 6, '#fff3e2', 3); rr(g, 8, 38, 14, 18, 6, '#fff3e2', 3); }
      for (let i = 0; i < 3; i++) curve(g, [14 + i * 9, 10, 18 + i * 9, 18, 14 + i * 9, 26], d, 5);
      const hx = pose ? 0 : -30, hy = pose ? -12 : 26;
      for (const q of [-1, 1]) shape(g, [hx + q * 24, hy - 8, hx + q * 21, hy - 36, hx + q * 5, hy - 20], c, 3.2);
      oval(g, hx, hy, 27, 22, c, 3.5); oval(g, hx, hy + 8, 11, 8, '#fff3e2');
      if (pose === 1) for (const q of [-1, 1]) { dot(g, hx + q * 11, hy - 3, 6, '#d8ff9a', 2); oval(g, hx + q * 11, hy - 3, 2, 5, INK); } else for (const q of [-1, 1]) curve(g, [hx + q * 11 - 6, hy - 2, hx + q * 11, hy + (pose ? -10 : 5), hx + q * 11 + 6, hy - 2], INK, 3);
      shape(g, [hx - 4, hy + 4, hx + 4, hy + 4, hx, hy + 8], '#ff7a8a', 1.5);
      for (const q of [-1, 1]) { curve(g, [hx + q * 13, hy + 8, hx + q * 22, hy + 6, hx + q * 32, hy + 4], INK, 1.8); curve(g, [hx + q * 13, hy + 12, hx + q * 22, hy + 13, hx + q * 31, hy + 14], INK, 1.8); }
    });
    const hop = pose === 2 ? Math.abs(Math.sin(t * 11)) * 16 : 0, breathe = pose === 0 ? Math.sin(t * 2.2) * 0.02 : 0;
    DA.drawSprite(ctx, s, x, y - 52 * k - hop, k, k * (1 + breathe));
    if (pose === 0) { const z = (t * 0.5) % 1; ctx.globalAlpha = 1 - z; DA.text(ctx, 'Z', x - 30 * k - z * 16, y - 70 * k - z * 34, { size: 2 + z * 1.6, outline: true }); ctx.globalAlpha = 1; }
  };
  Art.heart = (ctx, x, y, k, on) => DA.drawSprite(ctx, DA.sprite('puso' + (on ? 1 : 0), 60, (g) => { g.beginPath(); g.moveTo(0, 21); g.bezierCurveTo(-36, -4, -20, -29, 0, -11); g.bezierCurveTo(20, -29, 36, -4, 0, 21); g.fillStyle = on ? '#ff4a52' : 'rgba(43,27,23,0.55)'; g.fill(); line(g, 4); if (on) oval(g, -10, -9, 5, 4, '#ffc9cc'); }), x, y, k);
  Art.barya = (ctx, x, y, k, squash = 1) => DA.drawSprite(ctx, DA.sprite('ss-barya', 60, (g) => { dot(g, 0, 0, 25, P.coin, 4); dot(g, 0, 0, 18, '#ffe07a', 2); label(g, '₱', 0, 0, 30, 3.2, '#a86a10'); }), x, y, k * squash, k);
  /** The bot's hand, so viewers can follow what it taps. */
  Art.hand = (ctx, x, y, press) => DA.drawSprite(ctx, DA.sprite('kamay', 130, (g) => { // fingertip at the centre
    rr(g, -8, 0, 21, 48, 10, '#c98a55', 4); rr(g, -12, 32, 52, 32, 12, '#c98a55', 4); g.fillStyle = '#c98a55'; g.fillRect(-6, 28, 17, 16);
    for (let i = 0; i < 2; i++) curve(g, [18 + i * 10, 33, 19 + i * 10, 40, 18 + i * 10, 46], INK, 3); rr(g, -4, 3, 13, 11, 5, '#ffd9c0', 2);
  }), x, y + press * 6, 1.15 - press * 0.12);

  Art.sway = (ctx, x, y, i, t) => { // hanging strips of tingi sachets
    const s = DA.sprite('tingi' + (i % 3), 210, (g) => {
      const set = [['#8bd43c', '#6a3fb0'], ['#ff7fb5', '#ffffff'], ['#6b3a1e', '#ffe2a8']][i % 3];
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 12); line(g, 3);
      for (let j = 0; j < 4; j++) { rr(g, -14, 10 + j * 22, 28, 21, 2, set[0], 2.2); g.fillStyle = set[1]; g.fillRect(-10, 16 + j * 22, 20, 7); }
    });
    DA.drawSprite(ctx, s, x, y, 1, 1, Math.sin(t * 1.6 + i * 1.9) * 0.07);
  };

  // ---- Full-screen layers ----------------------------------------------------------------------
  const PAD = 34; // painted past the edges, so screen shake never shows a gap
  let layers = new Map(), size = '';
  const layer = (ctx, view, key, draw) => {
    const now = view.w + 'x' + view.h + '@' + view.scale;
    if (now !== size) { size = now; layers = new Map(); }
    let c = layers.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = Math.ceil((view.w + PAD * 2) * view.scale); c.height = Math.ceil((view.h + PAD * 2) * view.scale);
      const g = c.getContext('2d');
      g.scale(view.scale, view.scale); g.translate(PAD, PAD);
      draw(g);
      if (layers.size > 5) layers.delete(layers.keys().next().value);
      layers.set(key, c);
    }
    ctx.drawImage(c, -PAD, -PAD, view.w + PAD * 2, view.h + PAD * 2);
  };

  /** Street outside: only the part seen through the window. */
  Art.street = (ctx, view, L, i, t = 0) => DA.scenery.draw(ctx, C.scene, { rect: { x: L.x - PAD, y: -PAD, w: L.w + PAD * 2, h: L.counterY + PAD }, foot: L.counterY - 170, cx: L.x + L.w / 2, t, k: 0.72, w: Math.ceil((L.w + PAD * 2 + 200) / 0.72), h: 640, puddles: false }) || layer(ctx, view, 'street' + i, (g) => {
    const z = C.phases[i], x0 = L.x - PAD, w = L.w + PAD * 2, base = L.counterY, r = new DA.RNG('kanto'), hy = base - 200;
    const sky = g.createLinearGradient(0, L.winY, 0, hy); sky.addColorStop(0, z.top); sky.addColorStop(1, z.low);
    g.fillStyle = sky; g.fillRect(x0, -PAD, w, base + PAD);
    if (z.night) { g.fillStyle = '#fff6c8'; for (let n = 0; n < 40; n++) g.fillRect(r.range(x0, x0 + w), r.range(L.winY, hy - 40), 3, 3); dot(g, L.x + L.w * 0.78, L.winY + 60, 30, '#fff6c8'); }
    else dot(g, L.x + L.w * 0.78, L.winY + 60 + i * 18, 36, '#fffbe0');
    for (let x = x0 - 20, n = 0; x < x0 + w; n++) { // the neighbours' houses
      const hw = r.range(120, 180), hh = r.range(90, 170), c = DA.mix(z.house, ['#ffffff', '#3aa655', '#2a78d4', '#ffd23f'][n % 4], 0.22);
      rr(g, x, hy + 30 - hh, hw, hh + 20, 2, c, 3); shape(g, [x - 10, hy + 32 - hh, x + 14, hy - hh, x + hw - 14, hy - hh, x + hw + 10, hy + 32 - hh], DA.mix('#b5654a', z.top, 0.2), 3);
      for (let k = 0; k < 2; k++) rr(g, x + 18 + k * (hw * 0.45), hy + 50 - hh, hw * 0.28, 34, 2, z.night ? '#ffe27a' : '#8fd0ee', 2.5);
      x += hw + r.range(4, 26);
    }
    g.fillStyle = z.ground; g.fillRect(x0, hy + 46, w, base - hy);
    g.fillStyle = 'rgba(0,0,0,0.08)'; for (let n = 0; n < 26; n++) g.fillRect(r.range(x0, x0 + w), r.range(hy + 52, base), r.range(20, 60), 4);
    const cols = [P.red, P.yellow, P.blue, P.green, P.pink, P.orange]; // banderitas across the street
    for (const [y, sag] of [[L.winY + 24, 42], [L.winY + 70, 58]]) {
      const at = (q) => y + sag * 4 * q * (1 - q);
      g.beginPath(); for (let q = 0; q <= 1.001; q += 0.05) g.lineTo(x0 + q * w, at(q)); line(g, 2);
      const n = Math.round(w / 40); for (let k = 0; k < n; k++) { const q = k / n, x = x0 + q * w; shape(g, [x, at(q), x + 28, at(q + 28 / w), x + 14, at(q + 14 / w) + 32], cols[(k + (sag > 50 ? 3 : 0)) % 6], 2); }
    }
  });

  /** The store: awning, posts, counter and stocked shelf. open = how many items are in stock. */
  Art.store = (ctx, view, L, open) => layer(ctx, view, 'store' + open, (g) => {
    const x0 = L.x - (L.x < 1 ? PAD : 0), x1 = L.x + L.w + (L.tall ? PAD : 0), w = x1 - x0;
    // Awning with the store's name
    rr(g, x0 - 10, -PAD - 10, w + 20, L.winY - 26 + PAD + 10, 0, '#c9342f', 0);
    const n = Math.round(w / 48), sw = w / n;
    for (let i = 0; i < n; i++) { g.beginPath(); g.rect(x0 + i * sw, -PAD, sw, L.winY - 30 + PAD); g.arc(x0 + (i + 0.5) * sw, L.winY - 30, sw / 2, 0, Math.PI); g.fillStyle = i % 2 ? '#fff0d8' : '#d63a34'; g.fill(); }
    g.beginPath(); for (let i = 0; i < n; i++) g.arc(x0 + (i + 0.5) * sw, L.winY - 30, sw / 2, Math.PI, 0, true); line(g, 3.5);
    g.fillStyle = 'rgba(50,20,10,0.28)'; g.fillRect(x0, -PAD, w, L.winY - 90 + PAD); // keeps the HUD readable
    const sc = L.x + L.w / 2, sgw = Math.min(400, L.w * 0.56);
    rr(g, sc - sgw / 2, L.winY - 76, sgw, 44, 8, '#ffe14d', 4); label(g, C.store, sc, L.winY - 54, sgw - 30, 3, '#b8261f');
    // Posts
    for (const x of [L.x - 6, L.x + L.w - 10]) rr(g, x, L.winY - 14, 16, L.counterY - L.winY + 16, 0, P.wood, 3);

    // Counter: wooden top, then a glass case of candies
    const cy = L.counterY, ch = L.counterH;
    rr(g, x0 - 8, cy + 14, w + 16, ch + PAD + 40, 0, P.woodDark, 0);
    rr(g, x0 - 8, cy - 4, w + 16, 22, 0, P.woodLight, 3.5);
    const gx = L.x + 14, gw = L.w - 28, r = new DA.RNG('kendi');
    rr(g, gx, cy + 26, gw, ch - 36, 5, '#7a4a28', 3.5);
    for (let x = gx + 12; x < gx + gw - 8; x += 15) for (let j = 0; j < 3; j++) dot(g, x + r.range(-3, 3), cy + ch - 20 - j * 13 - r.range(0, 3), 8, r.pick([P.red, P.yellow, P.green, P.pink, P.blue, P.orange, '#ffffff']), 1.8);
    g.fillStyle = 'rgba(190,235,255,0.28)'; g.fillRect(gx, cy + 26, gw, ch - 36);
    g.fillStyle = 'rgba(255,255,255,0.35)'; shape(g, [gx + 40, cy + 28, gx + 90, cy + 28, gx + 50, cy + ch - 12, gx, cy + ch - 12], 'rgba(255,255,255,0.22)', 0);
    const T = C.signs[1]; // taped to the glass
    for (const [i, sx, a] of [[0, 0.2, -0.05], [1, 0.8, 0.04]]) { const s = C.signs[i], W = 158; g.save(); g.translate(L.x + L.w * sx, cy + ch * 0.56); g.rotate(a); rr(g, -W / 2, -25, W, 52, 2, '#fff7c8', 3); label(g, s[0], 0, -11, W - 18, 3, '#c2201c'); label(g, s[1], 0, 13, W - 18, 3, '#2b1b17'); g.restore(); }

    // Shelf
    const G = L.grid, gy0 = L.tall ? cy + ch - 4 : -PAD;
    const wx = L.tall ? -PAD : G.x - 22;
    rr(g, wx, gy0, view.w + PAD - wx + 10, view.h + PAD * 2, 0, '#6b3f22', 4);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = wx + 40; x < view.w + PAD; x += 58) g.fillRect(x, gy0, 4, view.h + PAD * 2);
    C.items.forEach((it, i) => Art.tile(g, L.tiles[i], it, i < open));
    for (let j = 0; j < 3; j++) { const b = L.tiles[j * 4]; rr(g, G.x - 10, b.y + b.h - 2, G.w + 20, 9, 2, P.woodLight, 2.5); }
  });
  const KEYS = ['1', '2', '3', '4', 'Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F'];
  Art.tile = (g, b, it, open, hot = 0) => {
    const cx = b.x + b.w / 2, k = Math.min(b.w / 125, (b.h - 34) / 108) * (1 + hot * 0.12), i = C.items.indexOf(it);
    rr(g, b.x, b.y, b.w, b.h, 9, open ? (hot ? '#fff2a0' : P.cream) : '#5a3a26', 3.5);
    if (!open) { rr(g, cx - 38, b.y + b.h / 2 - 34, 76, 56, 3, '#a5774a', 3); g.fillStyle = '#c99a68'; g.fillRect(cx - 7, b.y + b.h / 2 - 32, 14, 52); label(g, 'MALAPIT NA', cx, b.y + b.h - 17, b.w - 20, 2, '#d9b48a'); return; }
    Art.item(g, it.id, cx, b.y + (b.h - 28) / 2 + 2, k);
    g.beginPath(); g.roundRect(b.x + 3, b.y + b.h - 29, b.w - 6, 26, [0, 0, 7, 7]); g.fillStyle = hot ? P.orange : '#f0d29a'; g.fill();
    label(g, it.name, cx, b.y + b.h - 16, b.w - 16, 2.4, INK);
    DA.text(g, '₱' + it.price, b.x + b.w - 8, b.y + 16, { size: 2, align: 'right', color: '#c2201c' });
    DA.text(g, KEYS[i], b.x + 9, b.y + 16, { size: 1.8, color: '#b59468' });
  };

  /** Roll-up door that slams shut when the store closes. k: 0 open, 1 closed */
  Art.shutter = (ctx, view, L, k) => {
    const h = (L.counterY + 6) * k, y0 = -10;
    if (h <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(L.x - PAD, y0 - PAD, L.w + PAD * 2, h + PAD); ctx.clip();
    ctx.fillStyle = '#9aa4aa'; ctx.fillRect(L.x - PAD, y0 - PAD, L.w + PAD * 2, h + PAD);
    ctx.fillStyle = '#7d878d'; for (let y = h % 26; y < h; y += 26) ctx.fillRect(L.x - PAD, y - 10, L.w + PAD * 2, 6);
    ctx.fillStyle = '#5b646a'; ctx.fillRect(L.x - PAD, h - 24, L.w + PAD * 2, 16);
    ctx.restore();
  };
})(window.DA, window.ST);
