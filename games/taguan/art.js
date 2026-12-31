/* taguan/art.js - the street at dusk, the hiding places and the kids, all in code.
 * Same street world as the other larong kalye. Anything detailed is painted ONCE into a cached
 * sheet and then stamped. A hidden kid is drawn first and its hiding place on top of it, so a
 * peek is a real peek. */
(function (DA, TG) {
  'use strict';
  const C = TG.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (TG.Art = {});

  // ---- Drawing helpers --------------------------------------------------------
  const ink = (g, line) => { if (line) { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); } };
  const rr = (g, x, y, w, h, r, fill, line = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); ink(g, line); };
  const oval = (g, x, y, a, b, fill, line = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); ink(g, line); };
  const shape = (g, pts, fill, line = 3) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); ink(g, line); };
  const seg = (g, color, w, ...pts) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  /** Text shrunk to fit a width, centred. */
  const label = (Art.label = (g, str, x, y, max, size, color, outline = false) => DA.text(g, str, x, y, { size: Math.min(size, max / DA.textWidth(str, 1)), align: 'center', color, outline }));

  // Cached sheets with their origin at the BOTTOM CENTRE (feet on the ground).
  const paint = (w, h, res, draw) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * res); c.height = Math.ceil(h * res);
    const g = c.getContext('2d');
    g.scale(res, res); g.translate(w / 2, h);
    draw(g);
    return { c, w, h };
  };
  const sheets = new Map();
  const sheet = (key, w, h, draw, res = 1.6) => { let s = sheets.get(key); if (!s) sheets.set(key, (s = paint(w, h, res, draw))); return s; };
  const stamp = (ctx, s, x, y, k = 1, flip = false, squash = 1) => {
    if (!flip) return ctx.drawImage(s.c, x - (s.w * k) / 2, y - s.h * k * squash, s.w * k, s.h * k * squash);
    ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1);
    ctx.drawImage(s.c, (-s.w * k) / 2, -s.h * k * squash, s.w * k, s.h * k * squash);
    ctx.restore();
  };

  /** Giant letters with a neat edge and a drop shadow, for the count. Same size units as DA.text. */
  const big = (ch, color) => sheet('big' + ch + color, 90, 100, (g) => {
    const at = (dx, dy, c) => DA.text(g, ch, dx, dy - 50, { size: 10, align: 'center', color: c });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; at(Math.cos(a) * 6.5, Math.sin(a) * 6.5 + 8, '#7a2a1a'); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; at(Math.cos(a) * 6.5, Math.sin(a) * 6.5, INK); }
    at(0, 0, color);
  }, 2.6);
  Art.big = (ctx, str, x, y, size, color) => {
    const wide = [...str].map((c) => DA.textWidth(c, size)), gap = size * 1.7; let cx = x - (wide.reduce((a, b) => a + b, 0) + gap * (str.length - 1)) / 2;
    [...str].forEach((c, i) => { stamp(ctx, big(c, color), cx + wide[i] / 2, y + size * 5, size / 10); cx += wide[i] + gap; });
  };

  // ---- Kids -------------------------------------------------------------------
  // Hands and feet per pose: [left hand x,y, right hand x,y, left foot x,y, right foot x,y, body lean]
  const POSES = {
    stand: [-25, -36, 25, -36, -9, 0, 9, 0, 0],
    run0: [-24, -62, 26, -40, -9, 0, 10, -18, 0], run1: [-26, -40, 24, -62, -10, -18, 9, 0, 0],
    bantay0: [-45, -64, 45, -64, -18, 0, 18, 0, 0], bantay1: [-46, -56, 44, -72, -11, -5, 21, 0, 0],
    abot: [-32, -74, 62, -56, -22, 0, 24, -4, 9], // reaching right (flipped for left)
    saya0: [-28, -104, 28, -104, -10, 0, 10, 0, 0], saya1: [-32, -96, 22, -108, -12, -6, 10, 0, 0],
    asinta: [-30, -52, 34, -78, -14, 0, 14, 0, 0], hagis: [-30, -44, 26, -106, -16, 0, 18, -6, 7], // aiming, letting go
    huli: [-21, -86, 21, -86, -10, 0, 10, 0, 0], pitik: [-16, -57, 27, -38, -13, 0, 13, 0, 0], // pitik: the shooting arm is drawn apart
  };
  const KIDS = { // shirt, shorts, skin, hair style
    ako: ['#ffd23f', '#e63946', '#b9783f', 'gupit'],
    t0: ['#2a7de0', '#23314f', '#a5672f', 'gupit'], t1: ['#2fa58a', '#5a3a7a', '#c98f62', 'buntot'], t2: ['#7b4fc0', '#2b2b38', '#b9783f', 'gora'],
    t3: ['#3aa655', '#24406b', '#8f5528', 'tusok'], t4: ['#4cc3f0', '#3b3b4a', '#c98f62', 'pigtail'],
    f0: ['#ff86bd', '#2a7de0', '#c98f62', 'pigtail'], f1: ['#ffffff', '#3aa655', '#a5672f', 'gupit'], f2: ['#ff8c1a', '#2b2b38', '#b9783f', 'gora'],
    f3: ['#e8f06a', '#7b4fc0', '#8f5528', 'tusok'], f4: ['#e63946', '#24406b', '#c98f62', 'buntot'], f5: ['#8fe0c0', '#a5532a', '#b9783f', 'gupit'],
  };
  const limb = (g, color, w, ...pts) => { seg(g, INK, w + 5, ...pts); seg(g, color, w, ...pts); };
  const kid = (who, pose, back) => sheet('kid' + who + pose + back, 160, 150, (g) => {
    const [shirt, shorts, skin, hair] = KIDS[who], [lx, ly, rx, ry, ax, ay, bx, by, lean] = POSES[pose], H = '#231510';
    g.translate(0, -5);
    for (const [x, y, s] of [[ax, ay, -1], [bx, by, 1]]) { // legs and tsinelas
      limb(g, skin, 8, s * 8, -28, (x + s * 8) / 2 + s * 2, y * 0.5 - 15, x, y - 4);
      oval(g, x + s * 2, y - 1, 10, 5, who === 'ako' ? '#2a9df4' : '#e85d5d', 2.5);
    }
    const arms = () => {
      limb(g, skin, 8, lean * 0.6 - 15, -58, (lx - 15) / 2 - 3, (ly - 58) / 2 + 3, lx, ly); limb(g, skin, 8, lean * 0.6 + 15, -58, (rx + 15) / 2 + 3, (ry - 58) / 2 + 3, rx, ry);
      oval(g, lx, ly, 6.5, 6.5, skin, 2.5); oval(g, rx, ry, 6.5, 6.5, skin, 2.5);
    };
    if (pose !== 'huli') arms();
    rr(g, -16, -38, 32, 19, 5, shorts, 3);
    shape(g, [-15 + lean * 0.7, -66, 15 + lean * 0.7, -66, 17, -31, -17, -31], shirt);
    if (who === 'ako') { if (back) label(g, '1', lean * 0.4, -48, 20, 2.6, '#e63946'); else { g.fillStyle = '#e63946'; g.fillRect(-15, -52, 30, 6); } }
    const x = lean, y = -84;
    if (hair === 'pigtail') for (const s of [-1, 1]) oval(g, x + s * 23, y + 3, 7, 10, H, 2.5);
    oval(g, x - 19, y + 2, 5, 6, skin, 2.5); oval(g, x + 19, y + 2, 5, 6, skin, 2.5);
    oval(g, x, y, 19, 19, skin, 3);
    if (back) { oval(g, x, y - 2, 18, 17, H); if (hair === 'gora') oval(g, x, y - 4, 19, 16, shorts, 3); } else {
      g.fillStyle = H; g.beginPath(); g.arc(x, y - 2, 19, Math.PI * 0.98, Math.PI * 2.02); g.quadraticCurveTo(x + 8, y - 11, x, y - 8); g.quadraticCurveTo(x - 10, y - 11, x - 19, y - 2); g.fill();
      if (hair === 'gora') { g.fillStyle = shorts; g.beginPath(); g.arc(x, y - 4, 19, Math.PI, 0); g.fill(); ink(g, 3); }
      if (pose === 'huli') { for (const s of [-1, 1]) { seg(g, INK, 2.6, x + s * 7 - 3, y - 1, x + s * 7 + 3, y + 5); seg(g, INK, 2.6, x + s * 7 + 3, y - 1, x + s * 7 - 3, y + 5); } oval(g, x, y + 12, 4, 3.5, '#7a2a20', 2); } else {
        for (const s of [-1, 1]) { oval(g, x + s * 7, y + 2, 3, 4, INK); oval(g, x + s * 7 + 1, y + 0.8, 1, 1.2, '#ffffff'); }
        const big = pose[0] === 's' && pose !== 'stand' || pose === 'abot';
        if (big) { g.beginPath(); g.arc(x, y + 8, 6.5, 0, Math.PI); g.closePath(); g.fillStyle = '#7a2a20'; g.fill(); ink(g, 2); } else { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y + 6, 6, 0.25, Math.PI - 0.25); g.stroke(); }
      }
    }
    if (hair === 'tusok') for (let i = -2; i <= 2; i++) shape(g, [x + i * 7 - 5, y - 15 + Math.abs(i) * 2, x + i * 8, y - 28 + Math.abs(i) * 3, x + i * 7 + 5, y - 15 + Math.abs(i) * 2], H, 0);
    if (hair === 'buntot') { oval(g, x, y - 21, 8, 7, H, 2.5); oval(g, x, y - 15, 5, 2.5, '#ff86bd'); }
    if (pose === 'huli') arms();
  }, 2);
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('tg-shade', 100, (g) => oval(g, 0, 0, 46, 18, 'rgba(50,30,30,0.32)')), x, y, k);
  /** One kid standing at x,y. Used by the title screen too. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };

  // ---- Hiding places ----------------------------------------------------------------
  /** Width and height of each, used for tapping, peeking and feet. `side` = kids peek round it, not over it. */
  const SIZE = (Art.sizes = { halaman: [150, 100], drum: [122, 108], puno: [84, 230], sampayan: [186, 150], tindahan: [176, 176], kahon: [132, 112], trike: [176, 124], gulong: [112, 104], kariton: [160, 112] });
  const SIDE = { puno: 1, tindahan: 1, sampayan: 1 };
  const THINGS = {
    halaman(g) {
      for (const [x, y, r] of [[-46, -34, 32], [46, -34, 32], [-24, -58, 34], [26, -60, 34], [0, -36, 40]]) oval(g, x, y, r, r * 0.94, '#3f8f45', 4);
      for (const [x, y, r] of [[-46, -38, 24], [44, -38, 24], [-22, -64, 25], [26, -66, 25], [0, -40, 34]]) oval(g, x, y, r, r * 0.86, '#58b356');
      for (const [x, y, c] of [[-52, -44, '#ff5f8a'], [-20, -76, '#ff5f8a'], [12, -48, '#ffffff'], [40, -72, '#ff5f8a'], [52, -34, '#ffffff'], [-14, -28, '#ff5f8a']]) { for (let i = 0; i < 5; i++) oval(g, x + Math.cos(i * 1.257) * 6, y + Math.sin(i * 1.257) * 6, 5, 5, c, 1.2); oval(g, x, y, 3.4, 3.4, P.yellow); } // gumamela
      rr(g, -66, -10, 132, 12, 4, '#b98a5c', 3.5);
    },
    drum(g) {
      for (const [x, c, d, w] of [[-29, '#2a7de0', '#1d5fae', 60], [32, '#e0662a', '#b04a18', 56]]) { rr(g, x - w / 2, -100, w, 100, 7, c, 4); for (const y of [-72, -40]) seg(g, d, 6, x - w / 2 + 4, y, x + w / 2 - 4, y); oval(g, x, -99, w / 2, 9, d, 4); seg(g, 'rgba(255,255,255,0.4)', 5, x - w / 2 + 11, -86, x - w / 2 + 11, -14); }
      label(g, 'TUBIG', -29, -56, 44, 2.4, '#ffffff');
    },
    puno(g) {
      shape(g, [-42, 0, -28, -30, -25, -150, 25, -150, 28, -30, 42, 0], '#8a5a34', 4); for (const [x, y] of [[-10, -40], [9, -74], [-8, -108]]) seg(g, '#6e4526', 4, x, y, x + 3, y - 20);
      for (const [x, y, r] of [[-56, -172, 40], [56, -172, 40], [-26, -204, 42], [28, -206, 42], [0, -166, 44]]) oval(g, x, y, r, r * 0.84, '#3f9b4a', 4);
      for (const [x, y, r] of [[-52, -180, 27], [52, -180, 27], [-22, -212, 28], [26, -214, 28], [0, -182, 38]]) oval(g, x, y, r, r * 0.78, '#58b85c');
      for (const [x, y] of [[-62, -156], [-20, -152], [34, -154], [68, -164], [2, -198]]) oval(g, x, y, 7, 10, '#ffc83d', 2.5);
    },
    sampayan(g) {
      for (const s of [-1, 1]) { rr(g, s * 88 - 5, -146, 10, 146, 3, '#a9713f', 3.5); oval(g, s * 88, -2, 15, 6, '#8f8a80', 3); }
      seg(g, INK, 6, -88, -140, 0, -132, 88, -140); seg(g, '#f7f3e6', 3, -88, -140, 0, -132, 88, -140);
      shape(g, [-80, -137, -2, -131, -3, -26, -20, -22, -40, -27, -60, -22, -79, -27], '#ff9ac4', 4); shape(g, [4, -131, 80, -137, 79, -26, 60, -22, 42, -27, 22, -22, 5, -26], '#6fc3f2', 4); // mga kumot
      for (const [x, y] of [[-60, -112], [-26, -98], [-54, -74], [-24, -58], [-58, -42]]) oval(g, x, y, 8, 8, '#ffffff'); for (let y = -114; y < -34; y += 20) seg(g, 'rgba(255,255,255,0.75)', 5, 12, y, 72, y - 2);
      for (const x of [-72, -10, 12, 72]) rr(g, x - 3, -146, 6, 15, 2, P.yellow, 2);
    },
    tindahan(g) {
      rr(g, -80, -128, 160, 128, 3, '#ffcf6a', 4); rr(g, -66, -104, 132, 50, 3, '#4a2a1c', 3.5); const c = ['#e63946', '#ffd23f', '#3aa655', '#2a9df4', '#ff86bd', '#ffffff'];
      for (let i = 0; i < 9; i++) { rr(g, -60 + i * 13.6, -80, 10, 24, 2, c[(i * 5) % 6], 1.5); rr(g, -60 + i * 13.6, -101, 9, 11, 1, c[(i * 7 + 2) % 6], 1); }
      for (let x = -52; x < 66; x += 17) seg(g, 'rgba(255,255,255,0.4)', 2, x, -103, x, -56); rr(g, -72, -55, 144, 11, 3, '#8a5a34', 3);
      for (let i = 0; i < 6; i++) shape(g, [-90 + i * 30, -134, -60 + i * 30, -134, -60 + i * 30, -118, -75 + i * 30, -109, -90 + i * 30, -118], i % 2 ? '#ffffff' : '#e63946', 3);
      rr(g, -72, -174, 144, 42, 6, '#e63946', 4); label(g, 'SARI-SARI', 0, -152, 124, 4, '#ffffff'); label(g, 'BARYA LANG PO', 0, -26, 130, 2.6, '#8a4f22');
    },
    kahon(g) {
      const box = (x, y, w, h, t) => { rr(g, x - w / 2, y - h, w, h, 2, '#c9945a', 4); g.fillStyle = '#e8c48a'; g.fillRect(x - 6, y - h + 2, 12, h - 4); if (t) label(g, t, x, y - h / 2, w - 8, 2.4, '#7a4a22'); };
      box(-30, 0, 66, 56, 'SABON'); box(35, 0, 58, 50, 'NOODLES'); box(-4, -52, 78, 54, 'BALIKBAYAN');
    },
    trike(g) {
      for (const x of [-56, 12, 66]) { oval(g, x, -17, 17, 17, '#2b2b2b', 3); oval(g, x, -17, 7, 7, '#d8d3c6', 2); }
      shape(g, [-82, -22, -82, -92, -66, -118, 22, -118, 32, -22], '#e63946', 4); rr(g, -68, -102, 48, 36, 5, '#dff3ff', 3.5); rr(g, -10, -102, 28, 36, 5, '#dff3ff', 3.5); g.fillStyle = P.yellow; g.fillRect(-80, -58, 108, 8); label(g, 'TARA LARO', -25, -38, 92, 2.5, '#ffffff'); rr(g, -86, -124, 122, 11, 5, '#2a9df4', 3);
      seg(g, INK, 10, 66, -18, 54, -66, 38, -48); rr(g, 28, -60, 42, 15, 7, '#2a9df4', 3.5); seg(g, INK, 5, 54, -66, 46, -82); oval(g, 63, -66, 8, 8, '#fff3a8', 3);
    },
    gulong(g) { for (const [y, x] of [[0, 0], [-32, 4], [-64, -3]]) { rr(g, x - 50, y - 37, 100, 37, 17, '#35323a', 4); for (let i = -3; i <= 3; i++) seg(g, '#57525f', 4, x + i * 13, y - 29, x + i * 13 + 4, y - 9); } oval(g, -3, -99, 45, 11, '#4a4652', 4); oval(g, -3, -99, 25, 6, '#1c1a20', 3); },
    kariton(g) {
      for (const [x, y, c] of [[-44, -84, '#e8a13a'], [-10, -90, '#8fc26a'], [28, -86, '#d9d3c4'], [54, -80, '#e8a13a'], [-62, -76, '#8fc26a']]) oval(g, x, y, 24, 21, c, 3.5); // mga sako at bote
      shape(g, [-78, -76, 78, -76, 66, -26, -66, -26], '#a9713f', 4); for (const y of [-60, -43]) seg(g, '#7a4a22', 4, -70, y, 70, y); label(g, 'BOTE  DYARYO', 0, -51, 116, 3, '#fff4c8');
      for (const x of [-40, 40]) { oval(g, x, -19, 19, 19, '#7a4a22', 4); oval(g, x, -19, 6, 6, '#d8d3c6', 2.5); }
    },
  };
  const thing = (kind) => sheet('bagay' + kind, kind === 'puno' ? 240 : SIZE[kind][0] + 44, SIZE[kind][1] + 30, THINGS[kind], 1.8);

  /** Just the head (and shoulders) of a kid, chin at x, y. */
  const HEAD = 58;
  const head = (ctx, who, x, y, k) => { const s = kid(who, 'stand', false), res = s.c.width / s.w, top = 26 * res; ctx.drawImage(s.c, 40 * res, top, 80 * res, HEAD * res, x - 40 * k, y - HEAD * k, 80 * k, HEAD * k); };
  /** For the HUD: a dark shape while hidden, a face once found, crossed out if it got home. */
  Art.face = (ctx, k, x, y, s) => { const seen = k.state === 'caught', gone = k.state === 'home'; if (!seen && !gone) DA.drawSprite(ctx, DA.sprite('tg-sino', 64, (g) => { oval(g, 0, 0, 23, 23, '#1c1a4e', 4); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke(); DA.text(g, '?', 1, 1, { size: 4.6, align: 'center', color: '#ffffff' }); }), x, y, s * 1.15); else { head(ctx, k.who, x, y + 30 * s, s * 1.15); if (gone) { seg(ctx, INK, 9, x - 14, y - 14, x + 14, y + 14); seg(ctx, P.alert, 5, x - 14, y - 14, x + 14, y + 14); } } };
  const pusa = (ctx, x, y, k) => stamp(ctx, sheet('pusa', 60, 50, (g) => { shape(g, [-19, -26, -20, -46, -6, -36], '#ffab4a', 3); shape(g, [19, -26, 20, -46, 6, -36], '#ffab4a', 3); oval(g, 0, -22, 21, 18, '#ffab4a', 3.5); for (const s of [-1, 1]) { oval(g, s * 8, -25, 4.5, 5, '#d8ff7a', 2); oval(g, s * 8, -25, 1.4, 4, INK); seg(g, INK, 1.6, s * 10, -16, s * 24, -18); } shape(g, [-3, -18, 3, -18, 0, -14], '#ff86bd', 1.5); }), x, y, k);
  /** How far out a tell is right now (0..1). */
  const out = (t) => { const u = t.age / t.max; return DA.ease.outCubic(DA.clamp(Math.min(u * 4, (1 - u) * 4), 0, 1)); };
  /** Where a peeking head is: chin x, y. */
  const peek = (s, k) => { const [w, h] = SIZE[s.kind], d = s.tell.side; return SIDE[s.kind] ? [s.x + d * ((s.kind === 'puno' ? 26 : w / 2) - 26 + 34 * k), s.y - 52] : [s.x + d * w * 0.16, s.y - h + 52 - 40 * k]; };
  const spot = (ctx, s, T) => {
    const t = s.tell;
    if (t && t.kind === 'silip') { const k = out(t), [x, y] = peek(s, k); if (s.hider) head(ctx, s.hider.who, x, y, 0.92); else if (s.cat) pusa(ctx, x, y - (SIDE[s.kind] ? -30 : 6), 0.95); }
    if (t && t.kind === 'paa') { const k = out(t), d = t.side, w = SIZE[s.kind][0] / 2 - (s.kind === 'puno' ? 0 : 8), x = s.kind === 'sampayan' ? s.x + d * 40 : s.x + d * (w - 14 + 24 * k), wag = Math.sin(T * 14) * 2; // tsinelas sticking out; a cat shows its tail
      if (s.hider) { for (const q of [-8, 8]) { limb(ctx, KIDS[s.hider.who][2], 8, x + q - d * 4, s.y - 26, x + q, s.y - 4); oval(ctx, x + q + d * 3, s.y - 1 + wag * (q > 0 ? 1 : 0), 11, 5.5, '#ff5d5d', 2.5); } } else { seg(ctx, INK, 11, x - d * 24, s.y - 8, x, s.y - 12, x + d * 9, s.y - 26 + wag); seg(ctx, '#ffab4a', 6.5, x - d * 24, s.y - 8, x, s.y - 12, x + d * 9, s.y - 26 + wag); } }
    const k = 1 + s.pop * 0.06, sway = s.shake > 0 ? Math.sin(T * 38) * 0.055 * s.shake : 0; shadow(ctx, s.x, s.y - 2, SIZE[s.kind][0] / 100);
    if (sway) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(sway); stamp(ctx, thing(s.kind), 0, 0, k, false); ctx.restore(); } else stamp(ctx, thing(s.kind), s.x, s.y, k);
    if (s.leap) { const u = 1 - s.leap; pusa(ctx, s.x + (s.flip ? -1 : 1) * u * 210, s.y - 40 - Math.sin(u * Math.PI) * 90, 1.1); }
  };

  /** Title screen: someone behind something, peeking now and then. */
  Art.silip = (ctx, x, y, k, T, who, kind) => { const u = Math.max(0, Math.sin(T * 1.7)), h = SIZE[kind][1]; head(ctx, who, x, y - (h - 52 + 40 * DA.ease.outCubic(u)) * k, 0.92 * k); ctx.save(); ctx.translate(x, y); ctx.rotate(u > 0 && u < 0.4 ? Math.sin(T * 38) * 0.03 : 0); stamp(ctx, thing(kind), 0, 0, k); ctx.restore(); };

  // ---- Kids -----------------------------------------------------------------------------
  const lakad = (T, v, f = 10) => 'run' + (Math.floor(T * f * Math.min(1.5, 0.6 + v / 500)) % 2);
  const taya = (ctx, play, a) => {
    const p = play.taya, x = DA.ix(p, a), y = DA.iy(p, a), v = Math.hypot(p.vx, p.vy), T = play.real, count = play.state === 'bilang';
    if (play.dead) { Art.kid(ctx, 'ako', 'huli', x, y, 1.12); for (let i = 0; i < 3; i++) oval(ctx, x + Math.cos(T * 4 + i * 2.1) * 36, y - 122 + Math.sin(T * 4 + i * 2.1) * 9, 5, 5, P.yellow, 2); return; }
    const pose = count ? 'huli' : p.stun > 0 ? 'huli' : v > 30 ? lakad(T, v, 12) : play.state === 'tapos' && play.cheer > 0.2 ? 'saya' + (Math.floor(T * 8) % 2) : 'abot';
    Art.kid(ctx, 'ako', pose, x, y, 1.12, { back: count || p.vy < -120, flip: p.face < 0 });
    if (!count && play.whistleCd > 0) { const k = 1 - play.whistleCd / C.whistle.every; ctx.strokeStyle = 'rgba(42,26,20,0.6)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(x, y + 2, 42, 17, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = P.moon; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y + 2, 42, 17, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); }
  };
  const bata = (ctx, play, k, a) => {
    if (k.state === 'hide' || k.fade <= 0) return;
    const T = play.real + Math.abs(k.x0), x = DA.ix(k, a), y = DA.iy(k, a), v = Math.hypot(k.vx || 0, k.vy || 0); ctx.globalAlpha = k.fade;
    if (k.state === 'step') { const u = Math.min(1, k.age * 7), sx = x + k.side * SIZE[k.spot.kind][0] * 0.5 * u; Art.kid(ctx, k.who, 'bantay' + (Math.floor(T * 12) % 2), sx, y + 8, 0.92, { flip: k.side < 0 }); } else if (k.state === 'dash' || k.state === 'scatter') {
      Art.kid(ctx, k.who, lakad(T, v, 13), x, y, 0.95, { back: k.vy < -60, flip: k.vx < 0 });
      if (k.state === 'dash') { ctx.globalAlpha = 0.5; for (let i = 0; i < 3; i++) seg(ctx, '#ffffff', 4, x - (k.vx / k.speed) * (28 + i * 5), y - 26 - i * 24, x - (k.vx / k.speed) * (54 + i * 9), y - 26 - i * 24 - (k.vy / k.speed) * 18); }
    } else if (k.state === 'home') Art.kid(ctx, k.who, 'saya' + (Math.floor(T * 9) % 2), x, y, 0.95, { lift: Math.abs(Math.sin(T * 11)) * 22 });
    else if (k.state === 'caught') Art.kid(ctx, k.who, k.age < 0.55 ? 'huli' : v > 40 ? lakad(T, v, 13) : play.cheer > 0.3 ? 'saya' + (Math.floor(T * 7) % 2) : 'stand', x, y, 0.92, { flip: k.vx < 0, lift: k.age < 0.55 ? Math.sin((k.age / 0.55) * Math.PI) * 34 : 0 });
    ctx.globalAlpha = 1;
  };
  Art.everyone = (ctx, play, a) => {
    const L = [], T = play.real; for (const s of play.spots) L.push([s.y, () => spot(ctx, s, T)]);
    for (const k of play.kids) L.push([k.state === 'step' ? k.y + 7 : k.y, () => bata(ctx, play, k, a)]);
    L.push([play.base.y, () => stamp(ctx, haligi(), play.base.x, play.base.y + 6, 1)]);
    if (!play.demo) L.push([play.taya.y + 0.5, () => taya(ctx, play, a)]);
    L.sort((p, q) => p[0] - q[0]); for (const q of L) q[1]();
  };
  /** The base: a lamp post, and the thing every kid is running to. */
  const haligi = () => sheet('haligi', 150, 260, (g) => {
    rr(g, -11, -232, 22, 232, 4, '#a39a90', 4); seg(g, 'rgba(255,255,255,0.35)', 4, -4, -222, -4, -12); rr(g, -17, -16, 34, 18, 4, '#7d746b', 4);
    seg(g, INK, 11, 0, -222, 38, -236); seg(g, '#a39a90', 6, 0, -222, 38, -236); shape(g, [24, -238, 60, -244, 64, -226, 28, -222], '#fff3a8', 3.5);
    rr(g, -40, -128, 80, 40, 5, '#e63946', 4); label(g, C.words.base, 0, -107, 66, 4.4, '#ffffff');
  });

  // ---- Night ------------------------------------------------------------------------------
  /** The dark, with a pool of light round you. One big cached picture, so it costs one draw. */
  Art.night = (ctx, play, rect, a) => {
    const N = C.night, h = play.heat, dark = DA.lerp(N.from, N.to, Math.min(1, h)), p = play.taya, x = DA.ix(p, a) + Math.cos(p.look) * 70, y = DA.iy(p, a) - 40 + Math.sin(p.look) * 60;
    const s = DA.sprite('tg-dilim', 512, (g) => { const v = g.createRadialGradient(0, 0, 14, 0, 0, 58); v.addColorStop(0, 'rgba(22,20,74,0)'); v.addColorStop(0.55, 'rgba(22,20,74,0.35)'); v.addColorStop(1, 'rgba(22,20,74,1)'); g.fillStyle = v; g.fillRect(-256, -256, 512, 512); });
    const w = (N.light / 58) * 512; ctx.globalAlpha = dark;
    if (play.demo) { ctx.fillStyle = '#16144a'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); } else ctx.drawImage(s.canvas, x - w / 2, y - w / 2, w, w);
    ctx.globalAlpha = 1; const b = play.base;
    DA.glow(ctx, b.x + 44, b.y - 224, 60, '#fff0a0', 0.35 + dark * 0.8); DA.glow(ctx, b.x + 20, b.y - 30, 170, '#ffdf80', dark * 0.42); // the lamp
    DA.glow(ctx, -168, b.y + (C.field.far - 14 - b.y) * (play.demo ? 1 : C.spread(h)) - 196, 130, P.moon, dark * 1.1); // and the moon
    for (const s of play.spots) if (s.kind === 'tindahan') DA.glow(ctx, s.x, s.y - 78, 105, '#ffd070', dark * 0.5);
    if (!play.demo && play.state !== 'bilang') DA.glow(ctx, x, y, 190, '#fff6c8', dark * 0.28);
    const close = play.kids.some((k) => k.state === 'dash' && Math.hypot(k.x - b.x, k.y - b.y) < 230); // they are nearly home
    if (close) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(play.real * 24); ctx.strokeStyle = P.alert; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(b.x, b.y + 2, 84, 42, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  };
  /** Eyes in the dark: drawn over the night, so a peek always shows. */
  Art.glints = (ctx, play) => {
    for (const k of play.kids) { // someone stepping out or running is never hard to see
      if (k.state === 'step') DA.text(ctx, '!', k.x + k.side * SIZE[k.spot.kind][0] * 0.5, k.y - 122 - Math.abs(Math.sin(play.real * 14)) * 8, { size: 6, align: 'center', color: P.alert, outline: true });
      else if (k.state === 'dash') DA.glow(ctx, k.x, k.y - 45, 88, '#ff9a7a', 0.25 + Math.min(1, play.heat) * 0.4);
    }
    if (play.heat < 0.15) return; ctx.globalAlpha = Math.min(1, play.heat * 1.6);
    for (const s of play.spots) { if (!s.tell || s.tell.kind !== 'silip' || !(s.hider || s.cat)) continue; const k = out(s.tell); if (k < 0.75) continue; const [x, y] = peek(s, k), c = !s.hider; for (const q of [-1, 1]) { const ex = x + q * (c ? 8 : 6.5), ey = c ? y - 30 + (SIDE[s.kind] ? 30 : -6) : y - 25; oval(ctx, ex, ey, c ? 4 : 4.6, 5.4, c ? '#d8ff7a' : '#ffffff'); oval(ctx, ex, ey + 0.6, c ? 1.4 : 2.4, 3.2, INK); } }
    ctx.globalAlpha = 1;
  };
  /** Eyes shut while you count. You can just make them out between your fingers. */
  Art.pikit = (ctx, play, r) => {
    const u = play.counting / play.countFor, n = play.counted, b = play.base; ctx.globalAlpha = DA.clamp(Math.min(u * 9, (1 - u) * 9), 0, 1) * (0.7 + 0.22 * u); ctx.fillStyle = '#120e36'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
    if (n) { const s = C.words.count[n - 1], k = ((u * 3) % 1), size = DA.lerp(15, 11, DA.ease.outCubic(Math.min(1, k * 3))); Art.big(ctx, s, b.x, b.y - 250, s.length > 4 ? size * 0.82 : size, P.yellow); }
  };
  // ---- The street -----------------------------------------------------------------
  const yero = (g, w, y, color) => { shape(g, [-w / 2 - 12, y + 30, -w / 2 + 10, y, w / 2 - 10, y, w / 2 + 12, y + 30], color, 4); for (let x = -w / 2 + 14; x < w / 2; x += 19) seg(g, 'rgba(0,0,0,0.2)', 3, x, y + 4, x * 1.05, y + 26); };
  const paso = (g, x, c) => { rr(g, x - 13, -24, 26, 24, 3, c, 3); for (const [a, b] of [[-15, -44], [0, -54], [15, -44], [-7, -38], [8, -37]]) oval(g, x + a, b, 9, 11, '#3f9b4a', 2); };
  const bahay = (v) => sheet('bahay' + v, 360, 400, (g) => { // cheerful patchwork homes with laundry out
    const wall = ['#f0a878', '#8ccdb0', '#f2d27a', '#9fc4ee'][v], trim = ['#e63946', '#2a7de0', '#3aa655', '#ff86bd'][v];
    rr(g, -160, -220, 320, 220, 3, wall, 4);
    for (const [x, y, w, h, c] of [[-152, -96, 84, 56, 'rgba(255,255,255,0.28)'], [70, -206, 82, 60, 'rgba(120,70,40,0.18)']]) rr(g, x, y, w, h, 2, c, 0);
    rr(g, 34, -138, 76, 138, 3, '#7a5234', 4); oval(g, 98, -66, 4, 4, P.yellow); rr(g, 46, -126, 52, 40, 2, '#5e3d27', 3);
    rr(g, -130, -186, 116, 80, 3, '#5b3f2e', 4); g.fillStyle = trim; g.fillRect(-126, -182, 38, 72); g.fillRect(-56, -182, 38, 72); // kurtina
    for (let x = -118; x < -20; x += 18) seg(g, 'rgba(255,255,255,0.55)', 3, x, -184, x, -108); // rehas
    yero(g, 336, -250, ['#b5654a', '#5f8f9c', '#a9b3b8', '#b5654a'][v]);
    for (const [x, y] of [[-96, -252], [30, -254], [112, -251]]) oval(g, x, y, 21, 8, '#2b2b2b', 2.5);
    seg(g, '#f7f3e6', 3, -176, -322, 0, -310, 176, -324); // sampayan
    ['#e63946', '#ffffff', '#ffd23f', '#2a9df4', '#ff86bd', '#3aa655'].forEach((c, i) => { const x = -146 + i * 52, y = -316 + Math.abs(i - 2.5) * -2; shape(g, [(x + 0), y, x + 34, y, x + 41, y + 14, x + 31, y + 17, x + 31, y + 47, x + 3, y + 47, x + 3, y + 17, x - 7, y + 14], c, 3); });
    paso(g, -140, '#d9a441'); paso(g, -104, '#c94f3d'); paso(g, 140, '#5f8fc9');
  }, 1.4);
  const tindahan = () => sheet('tindahan', 380, 400, (g) => {
    rr(g, -170, -230, 340, 230, 3, '#ffcf6a', 4);
    rr(g, -146, -168, 206, 100, 4, '#4a2a1c', 4);
    const c = ['#e63946', '#ffd23f', '#3aa655', '#2a9df4', '#ff86bd', '#ffffff'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) rr(g, -136 + i * 21.5, -142 + r * 42, 15, 26, 2, c[(i * 5 + r * 3) % 6], 1.5);
    for (let i = 0; i < 12; i++) rr(g, -140 + i * 16.6, -164, 12, 13, 1, c[(i * 7) % 6], 1); // sachets
    for (let x = -130; x < 56; x += 26) seg(g, 'rgba(255,255,255,0.4)', 2.5, x, -166, x, -70);
    rr(g, -154, -70, 222, 14, 3, '#8a5a34', 3.5); rr(g, 84, -150, 66, 150, 3, '#2a7d5a', 4); oval(g, 138, -74, 4, 4, P.yellow);
    for (let i = 0; i < 10; i++) shape(g, [-178 + i * 35.6, -206, -142.4 + i * 35.6, -206, -142.4 + i * 35.6, -184, -160.2 + i * 35.6, -174, -178 + i * 35.6, -184], i % 2 ? '#ffffff' : '#e63946', 3);
    rr(g, -160, -300, 320, 86, 8, '#e63946', 5); label(g, 'SARI-SARI', 0, -270, 280, 7, '#ffffff'); label(g, 'MAY YELO - LOAD NA DITO', 0, -234, 280, 3, '#ffe28a');
    rr(g, -130, -30, 130, 10, 3, '#a9713f', 3); seg(g, INK, 6, -114, -20, -114, 0); seg(g, INK, 6, -16, -20, -16, 0); // bangko
    rr(g, 8, -46, 60, 46, 4, '#5fa8d8', 3.5); label(g, 'YELO', 38, -23, 46, 2.4, '#ffffff');
  }, 1.4);
  const puno = () => sheet('puno', 300, 380, (g) => { // mangga
    shape(g, [-20, 0, -13, -170, 13, -170, 22, 0], '#8a5a34', 4);
    for (const [x, y, r] of [[-70, -200, 58], [66, -204, 60], [0, -170, 56], [-34, -278, 62], [42, -282, 60]]) oval(g, x, y, r, r * 0.86, '#3f9b4a', 4);
    for (const [x, y, r] of [[-60, -212, 38], [58, -218, 40], [0, -230, 60], [-26, -290, 40], [40, -292, 38]]) oval(g, x, y, r, r * 0.8, '#58b85c');
    for (const [x, y] of [[-88, -176], [-30, -156], [40, -168], [94, -190], [4, -238], [-62, -256], [64, -262]]) oval(g, x, y, 8, 11, '#ffc83d', 2.5);
  }, 1.4);
  const poste = () => sheet('poste', 160, 430, (g) => {
    rr(g, -8, -410, 16, 410, 3, '#9a8f86', 4); rr(g, -60, -392, 120, 10, 3, '#7a5234', 3); for (const x of [-52, -22, 22, 52]) rr(g, x - 5, -404, 10, 13, 2, '#dff3ff', 2.5);
    seg(g, INK, 7, 0, -330, 50, -346); oval(g, 58, -342, 18, 9, '#fff3a8', 3);
    rr(g, -30, -150, 60, 42, 2, '#ffffff', 3); label(g, 'BAWAL', 0, -137, 50, 2, '#e63946'); label(g, 'UMIHI DITO', 0, -120, 52, 2, INK);
  }, 1.4);
  const trike = () => sheet('trike', 230, 190, (g) => {
    for (const x of [-72, 20, 84]) { oval(g, x, -22, 22, 22, '#2b2b2b', 3); oval(g, x, -22, 9, 9, '#d8d3c6', 2); }
    shape(g, [-104, -30, -104, -120, -84, -158, 26, -158, 40, -30], '#e63946', 4); rr(g, -86, -132, 62, 48, 6, '#dff3ff', 3.5); rr(g, -14, -132, 34, 48, 6, '#dff3ff', 3.5);
    g.fillStyle = P.yellow; g.fillRect(-102, -76, 138, 9); label(g, 'TARA LARO', -32, -50, 118, 3, '#ffffff'); rr(g, -108, -166, 158, 12, 5, '#2a9df4', 3);
    seg(g, INK, 11, 84, -24, 68, -84, 48, -60); rr(g, 34, -76, 54, 18, 8, '#2a9df4', 3.5); seg(g, INK, 6, 68, -84, 58, -104); oval(g, 80, -84, 9, 9, '#fff3a8', 3);
  }, 1.4);
  const ringBball = () => sheet('ring', 160, 330, (g) => { rr(g, -6, -230, 12, 230, 2, '#8a5a34', 4); rr(g, -62, -316, 124, 92, 3, '#ffffff', 4.5); g.strokeStyle = '#e63946'; g.lineWidth = 5; g.strokeRect(-24, -280, 48, 36); seg(g, '#ff8c1a', 7, -26, -240, 26, -240); for (let i = -2; i <= 2; i++) seg(g, '#ffffff', 2.5, i * 11, -238, i * 7, -204); }, 1.4);
  const aso = () => sheet('aso', 120, 80, (g) => { // askal, fast asleep
    oval(g, 6, -18, 38, 17, '#d8a05a', 3.5); oval(g, -32, -16, 17, 14, '#d8a05a', 3.5); shape(g, [-44, -24, -40, -40, -30, -28], '#8a5a34', 3); oval(g, -46, -11, 4, 3, INK); seg(g, INK, 2.4, -38, -17, -31, -17); seg(g, INK, 10, 42, -14, 54, -24); seg(g, '#d8a05a', 6, 42, -14, 54, -24); oval(g, 14, -22, 12, 7, '#f5e2c0');
  }, 1.6);
  const tsinelas = (g, x, y, r, c, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); rr(g, -11, -24, 22, 48, 11, c, 3.5); seg(g, '#ffffff', 5, -8, 0, 0, -13, 8, 0); g.restore(); };
  Art.tsinelas = tsinelas;

  const slab = () => sheet('slab', 420, 420, (g) => { // sun-baked concrete, poured in squares
    g.translate(-210, -420); g.fillStyle = '#c9bfae'; g.fillRect(0, 0, 420, 420);
    const r = new DA.RNG('semento');
    for (let i = 0; i < 260; i++) { g.fillStyle = r.chance(0.5) ? 'rgba(255,255,255,0.2)' : 'rgba(110,90,70,0.13)'; g.fillRect(r.range(4, 410), r.range(4, 410), r.range(3, 9), r.range(3, 7)); }
    g.strokeStyle = 'rgba(110,90,75,0.4)'; g.lineWidth = 5; g.strokeRect(0, 0, 420, 420);
    seg(g, 'rgba(110,90,75,0.45)', 3, 40, 0, 74, 52, 60, 96, 104, 140); seg(g, 'rgba(110,90,75,0.45)', 3, 420, 300, 370, 322, 352, 372);
    oval(g, 300, 120, 34, 20, 'rgba(110,90,75,0.12)');
  }, 1.2);
  const damo = () => sheet('damo', 60, 40, (g) => { for (let i = 0; i < 7; i++) { const x = -20 + i * 6.6, t = (i - 3) * 3.4; seg(g, INK, 6, x, -3, x + t, -22 - (i % 3) * 6); } for (let i = 0; i < 7; i++) { const x = -20 + i * 6.6, t = (i - 3) * 3.4; seg(g, i % 2 ? '#6fb85a' : '#4f9b4a', 3.4, x, -3, x + t, -22 - (i % 3) * 6); } });
  const ulap = () => sheet('ulap', 240, 100, (g) => { for (const [x, y, r] of [[-66, -30, 28], [-28, -48, 38], [24, -44, 42], [68, -30, 28]]) oval(g, x, y, r, r, 'rgba(255,214,226,0.9)'); g.fillStyle = 'rgba(255,214,226,0.9)'; g.fillRect(-70, -32, 142, 30); }, 1);
  const langit = () => DA.sprite('tg-sky', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, '#2b2a78'); l.addColorStop(0.55, '#8a4a9a'); l.addColorStop(1, '#ffa36a'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
  const buwan = () => DA.sprite('tg-buwan', 140, (g) => { oval(g, 0, 0, 52, 52, P.moon, 4); for (const [x, y, r] of [[-18, -14, 11], [16, 8, 14], [-8, 24, 7], [24, -22, 6]]) oval(g, x, y, r, r, '#f0d98a'); });

  Art.kalye = (ctx, play, rect) => {
    const { x, y, w, h } = rect, sc = play.demo ? 1 : C.spread(play.heat), far = C.base.y + (C.field.far - 14 - C.base.y) * sc, edge = (C.field.w / 2) * sc + 26, T = play.real, HK = 0.5;
    if (DA.scenery.draw(ctx, C.scene, { rect, foot: far, t: T, k: 0.55, w: 2600, h: 760, edge, near: 170 - far, sun: [-168, 196] })) return;
    const s = slab(), y0 = Math.max(far, y);
    for (let gy = Math.floor(y0 / 420) * 420; gy < y + h; gy += 420) for (let gx = Math.floor(x / 420) * 420; gx < x + w; gx += 420) ctx.drawImage(s.c, gx, gy, 421, 421);
    if (y < far) { // evening sky, the big moon, and the row of houses at the end of the street
      ctx.drawImage(langit().canvas, x, far - 460, w, 460); if (y < far - 460) { ctx.fillStyle = '#2b2a78'; ctx.fillRect(x, y, w, far - 459 - y); }
      for (let i = 0; i < 26; i++) { const sx = ((i * 197) % 1400) - 700, sy = far - 250 - ((i * 83) % 260); if (sx > x && sx < x + w) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T * 2 + i); ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy, 4, 4); } } ctx.globalAlpha = 1;
      DA.glow(ctx, -168, far - 196, 170, P.moon, 0.75); DA.drawSprite(ctx, buwan(), -168, far - 196, 0.95);
      for (let i = 0; i < 4; i++) stamp(ctx, ulap(), ((i * 430 + T * 7) % 1900) - 950, far - 210 - (i % 2) * 60, 0.7);
      for (const px of [-420, 20, 300, 640]) stamp(ctx, puno(), px, far - 14, 0.6);
    }
    if (y < far) {
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(x, far - 18, w, 30); ctx.fillStyle = 'rgba(80,60,50,0.4)'; ctx.fillRect(x, far + 12, w, 6);
      [bahay(0), bahay(3), tindahan(), bahay(1), bahay(2), bahay(3), tindahan(), bahay(0)].forEach((q, i) => stamp(ctx, q, -660 + i * 188, far, HK));
    }
    for (const d of [-1, 1]) { // both sides: gutter, sidewalk, and life going on
      const a = d < 0 ? x : edge, b = d < 0 ? -edge : x + w; if (b <= a) continue;
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(a, y0, b - a, y + h - y0); ctx.fillStyle = 'rgba(80,60,50,0.4)'; ctx.fillRect(d < 0 ? -edge : edge - 8, y0, 8, y + h - y0);
      const g0 = edge + 96; if (d < 0 ? x < -g0 : x + w > g0) { ctx.fillStyle = '#8fc26a'; if (d < 0) ctx.fillRect(x, y0, -g0 - x, y + h - y0); else ctx.fillRect(g0, y0, x + w - g0, y + h - y0); }
      if (d < 0) { stamp(ctx, ringBball(), -edge - 60, -620, 1.1); stamp(ctx, bahay(2), -edge - 330, -330, 1); stamp(ctx, puno(), -edge - 190, 60, 1); } else { stamp(ctx, puno(), edge + 180, -560, 1); stamp(ctx, trike(), edge + 170, -260, 1.1); stamp(ctx, bahay(1), edge + 390, 60, 1); }
    }
    const n = Math.ceil(w / 64) + 1, x0 = Math.floor(x / 64) * 64, by = far - 62; // banderitas
    if (y < by + 40) for (let i = 0; i < n; i++) { const bx = x0 + i * 64, k = Math.round(bx / 64), col = [P.red, P.yellow, P.blue, P.green, P.pink][((k % 5) + 5) % 5], sag = 20 * Math.sin(((k & 7) / 8) * Math.PI) + Math.sin(T * 2 + k) * 3; stamp(ctx, sheet('band' + col, 64, 40, (g) => { seg(g, '#ffffff', 3, -32, -36, 32, -36); shape(g, [-20, -36, 20, -36, 0, -4], col, 2.5); }), bx, by + sag + 40); }
  };

  /** Chalk on the street: the ring round the base, an old piko, somebody's araw. */
  let tisa = null;
  Art.guhit = (ctx, play) => {
    const w = 800, b = C.base;
    if (!tisa) tisa = paint(w, 1000, 1.3, (g) => {
      g.translate(0, -120); const r = new DA.RNG('tisa'), line = (pts, wide) => { for (let q = 0; q < 3; q++) seg(g, q ? 'rgba(255,253,242,0.6)' : P.chalk, q ? wide * 0.6 : wide, ...pts.map((v) => v + r.range(-1.6, 1.6))); };
      const ring = (x, y, a, c, wide) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(x + Math.cos((i / 40) * TAU) * a, y + Math.sin((i / 40) * TAU) * c); line(pts, wide); };
      ring(b.x, b.y + 2, 84, 42, 8); oval(g, b.x, b.y + 2, 80, 38, 'rgba(255,255,255,0.14)');
      g.globalAlpha = 0.42; ['1', '2', '3', '4', '5'].forEach((n, i) => { const x = -118 + i * 8, y = -330 + i * 46; line([x - 24, y - 22, x + 24, y - 22, x + 24, y + 22, x - 24, y + 22, x - 24, y - 22], 4); DA.text(g, n, x, y, { size: 2.8, align: 'center', color: P.chalk }); });
      ring(120, -620, 30, 26, 5); for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU; line([120 + Math.cos(q) * 40, -620 + Math.sin(q) * 34, 120 + Math.cos(q) * 56, -620 + Math.sin(q) * 48], 4); } g.globalAlpha = 1;
      stamp(g, aso(), 128, -330, 1.1);
    });
    ctx.drawImage(tisa.c, -w / 2, 120 - tisa.h, tisa.w, tisa.h);
    if (play.goal && play.goal.spot && !play.bot) { const s = play.goal.spot; ctx.globalAlpha = 0.8; ctx.strokeStyle = P.yellow; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(s.x, s.y, SIZE[s.kind][0] * 0.6, 26, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  };

  /** Somebody always tells: a caught kid at the front shouts where the others are. */
  Art.bubble = (ctx, play) => {
    const b = play.bubble; if (!b || play.dead) return;
    const o = play.kids.find((k) => k.inRow) || { x: 0, y: 40 }, lone = !play.kids.some((k) => k.inRow), w = DA.textWidth(b.str, 2.6) + 26, lim = C.field.w / 2 - w / 2, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
    ctx.save(); ctx.translate(DA.clamp(o.x + w * 0.3, -lim, lim), lone ? 82 : o.y - 122); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, b.life * 5); rr(ctx, -w / 2, -19, w, 38, 12, '#ffffff', 3.5); DA.text(ctx, b.str, 0, 1, { size: 2.6, align: 'center', color: INK }); ctx.restore();
  };
  /** A small moon for the HUD: lit, or gone dark. */
  Art.moon = (ctx, x, y, k, lit) => { if (lit) { DA.glow(ctx, x, y, 52 * k, P.moon, 0.7); DA.drawSprite(ctx, buwan(), x, y, k * 0.38); } else DA.drawSprite(ctx, DA.sprite('tg-patay', 64, (g) => { g.fillStyle = 'rgba(20,18,60,0.7)'; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.stroke(); }), x, y, k * 0.9); };
})(window.DA, window.TG);
