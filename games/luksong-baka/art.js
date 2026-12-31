/* luksong-baka/art.js - the baka, the vault and the barkada, all in code. The court behind them comes from the
 * shared scenery (config.js, `scene`). Anything detailed is painted ONCE into a cached sheet and then stamped. */
(function (DA, LB) {
  'use strict';
  const C = LB.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (LB.Art = {});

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

  // ---- Kids -------------------------------------------------------------------
  // Hands and feet per pose: [left hand x,y, right hand x,y, left foot x,y, right foot x,y, body lean]
  const POSES = {
    stand: [-25, -36, 25, -36, -9, 0, 9, 0, 0],
    saya0: [-28, -104, 28, -104, -10, 0, 10, 0, 0], saya1: [-32, -96, 22, -108, -12, -6, 10, 0, 0],
    huli: [-21, -86, 21, -86, -10, 0, 10, 0, 0],
  };
  const KIDS = { // shirt, shorts, skin, hair style
    ako: ['#ffd23f', '#e63946', '#b9783f', 'gupit'],
    taya: ['#2a7de0', '#23314f', '#a5672f', 'gupit'],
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
        const big = pose[0] === 's' && pose !== 'stand';
        if (big) { g.beginPath(); g.arc(x, y + 8, 6.5, 0, Math.PI); g.closePath(); g.fillStyle = '#7a2a20'; g.fill(); ink(g, 2); } else { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y + 6, 6, 0.25, Math.PI - 0.25); g.stroke(); }
      }
    }
    if (hair === 'tusok') for (let i = -2; i <= 2; i++) shape(g, [x + i * 7 - 5, y - 15 + Math.abs(i) * 2, x + i * 8, y - 28 + Math.abs(i) * 3, x + i * 7 + 5, y - 15 + Math.abs(i) * 2], H, 0);
    if (hair === 'buntot') { oval(g, x, y - 21, 8, 7, H, 2.5); oval(g, x, y - 15, 5, 2.5, '#ff86bd'); }
    if (pose === 'huli') arms();
  }, 2);
  // ---- Kids from the side (they face right) -------------------------------------
  // Units match the front-facing kid: feet at 0, hips -38, shoulders -66, head -86.
  // [lean, drop, handA x,y, handB x,y, kneeA x,y, footA x,y, kneeB x,y, footB x,y] - B is the far side
  const SIDE = {
    takbo0: [9, 0, 24, -62, -26, -50, 17, -24, 26, -5, -7, -20, -28, -20], takbo1: [9, 4, 4, -42, 2, -42, 9, -22, 4, 0, 5, -20, -14, -24],
    takbo2: [9, 0, -26, -50, 24, -62, -7, -20, -28, -20, 17, -24, 26, -5], takbo3: [9, 4, 2, -42, 4, -42, 5, -20, -14, -24, 9, -22, 4, 0],
    talon: [10, 0, 34, -82, 28, -88, 21, -32, 15, -9, -9, -20, -20, 0], // both arms reaching for the back
    sampa: [20, 0, 38, -36, 32, -36, 6, -46, -14, -30, -2, -42, -22, -26], // hands planted, knees coming up
    bukaka: [15, 0, 12, -32, 5, -32, 26, -34, 46, -26, -18, -32, -38, -18], // legs flung wide, right over the top
    lipad: [2, 0, 26, -106, -24, -104, 22, -28, 40, -18, -16, -24, -34, -12],
    bagsak: [-3, 0, 22, -98, -26, -92, 12, -22, 14, 0, -4, -22, -8, -3],
    gulong: [16, 0, 30, -58, 26, -52, 22, -42, 6, -30, 16, -36, -8, -26],
  };
  /** A pale sticker edge, so the jumper stands out from the busy wall. */
  const outline = (g) => {
    const c = g.canvas, copy = document.createElement('canvas'), q = copy.getContext('2d');
    copy.width = c.width; copy.height = c.height;
    for (let i = 0; i < 16; i++) q.drawImage(c, Math.cos((i / 16) * TAU) * 8, Math.sin((i / 16) * TAU) * 8);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffbe6'; q.fillRect(0, 0, c.width, c.height);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(copy, 0, 0); g.globalCompositeOperation = 'source-over';
  };
  /** A head in profile, centred on x,y. */
  const ulo = (g, who, x, y, face) => {
    const [, shorts, skin, hair] = KIDS[who], H = '#231510';
    if (hair === 'pigtail') oval(g, x - 20, y + 5, 7, 11, H, 2.5); if (hair === 'buntot') { oval(g, x - 22, y - 5, 9, 7, H, 2.5); oval(g, x - 16, y - 5, 3, 5, '#ff86bd'); }
    oval(g, x, y, 19, 19, skin, 3);
    g.fillStyle = H; g.beginPath(); g.moveTo(x + 15, y - 11); g.arc(x, y, 19, -0.62, Math.PI * 0.8, true); g.quadraticCurveTo(x - 9, y + 4, x - 7, y - 6); g.quadraticCurveTo(x + 2, y - 11, x + 15, y - 11); g.fill();
    if (hair === 'gora') { g.fillStyle = shorts; g.beginPath(); g.arc(x, y - 4, 19, Math.PI, 0); g.fill(); ink(g, 3); rr(g, x + 10, y - 8, 20, 6, 3, shorts, 2.5); }
    if (hair === 'tusok') for (let i = -2; i <= 1; i++) shape(g, [x + i * 8 - 6, y - 14 + Math.abs(i) * 3, x + i * 9 - 3, y - 29 + Math.abs(i) * 4, x + i * 8 + 5, y - 15 + Math.abs(i) * 2], H, 0);
    oval(g, x - 8, y + 4, 4, 5, skin, 2);
    if (face === 'aray') { seg(g, INK, 2.6, x + 7, y - 2, x + 13, y + 4); seg(g, INK, 2.6, x + 13, y - 2, x + 7, y + 4); oval(g, x + 10, y + 11, 4, 3.5, '#7a2a20', 2); } else {
      oval(g, x + 10, y + 1, 2.8, 4, INK); oval(g, x + 10.8, y - 0.4, 1, 1.2, '#ffffff');
      if (face === 'hiyaw') { g.beginPath(); g.ellipse(x + 10, y + 10, 5, 4.5, 0, 0, TAU); g.fillStyle = '#7a2a20'; g.fill(); ink(g, 2); } else { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(x + 8, y + 6, 6, 0.2, 1.7); g.stroke(); }
    }
  };
  const side = (who, pose, face = 'saya') => sheet('gilid' + who + pose + face, 170, 170, (g) => {
    const [shirt, shorts, skin] = KIDS[who], L = SIDE[pose], [lean, drop] = L, far = DA.mix(skin, '#3a1c10', 0.28), hy = -38 - drop, sy = -64 - drop, slip = who === 'ako' ? '#2a9df4' : '#e85d5d';
    g.translate(0, -12);
    const leg = (o, c) => { limb(g, c, 9, 0, hy + 4, L[o], L[o + 1], L[o + 2], L[o + 3] - 4); oval(g, L[o + 2] + 4, L[o + 3] - 1, 11, 4.5, slip, 2.5); };
    const arm = (o, c) => { const x = lean * 0.8, a = L[o], b = L[o + 1]; limb(g, c, 8, x, sy + 5, (x + a) / 2 - (a > x ? 1 : -1) * 4, (sy + b) / 2 + 8, a, b); oval(g, a, b, 6.5, 6.5, c, 2.5); };
    arm(4, far); leg(10, far); leg(6, skin);
    rr(g, -13, hy - 4, 27, 18, 7, shorts, 3);
    shape(g, [lean - 12, sy - 3, lean + 11, sy - 3, 13, hy + 5, -13, hy + 5], shirt);
    if (who === 'ako') { g.fillStyle = '#e63946'; g.fillRect(lean * 0.5 - 11, (sy + hy) / 2 - 1, 23, 6); }
    ulo(g, who, lean * 1.3 + 2, -87 - drop, face);
    arm(2, skin);
    if (who === 'ako') outline(g);
  }, 2.4);
  const K = 1.42; // everyone is drawn at this size
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('lb-shade', 100, (g) => oval(g, 0, 0, 46, 14, 'rgba(20,40,45,0.36)')), x, y, k);
  /** One front-facing kid standing at x,y. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };
  /** One kid from the side, feet at x,y. */
  const gilid = (Art.gilid = (ctx, who, pose, x, y, k, flip, face) => stamp(ctx, side(who, pose, face), x, y + 12 * k, k, flip));

  // ---- The baka ---------------------------------------------------------------------
  // hip, shoulder, head, knee, foot, elbow, hand: one row per stance. In between, the joints are blended.
  const TINDIG = [
    [-17, -28, 20, -34, 42, -26, 8, -25, -8, 0, 30, -17, 24, -3],   // NAKAYUKO
    [-19, -44, 18, -54, 41, -50, 0, -23, -8, 0, 22, -36, 5, -25],   // KAMAY-SA-TUHOD
    [-17, -46, 15, -71, 38, -72, -2, -23, -8, 0, 23, -52, 2, -38],  // BABA
    [-8, -44, 4, -79, 21, -94, -3, -22, -6, 0, 25, -98, 30, -126],  // TAYO, arms up
  ];
  const HAKBANG = 14; // painted steps between two stances
  const baka = (step, face) => sheet('baka' + step + face, 190, 180, (g) => {
    const q = Math.min(TINDIG.length - 1.0001, step / HAKBANG), i = Math.floor(q), J = TINDIG[i].map((v, j) => DA.lerp(v, TINDIG[i + 1][j], q - i));
    const [hx, hy, sx, sy, ux, uy, kx, ky, fx, fy, ex, ey, ax, ay] = J, [shirt, shorts, skin] = KIDS.taya, far = DA.mix(skin, '#3a1c10', 0.28);
    g.translate(-6, -10);
    const leg = (d, c) => { limb(g, c, 11, hx + d, hy + 4, kx + d * 1.4, ky, fx + d * 1.6, fy - 4); oval(g, fx + d * 1.6 + 5, fy - 1, 12, 5, '#e85d5d', 2.5); };
    const arm = (d, c) => { limb(g, c, 9, sx + d, sy + 5, ex + d, ey, ax + d, ay); oval(g, ax + d, ay, 7, 7, c, 2.5); };
    arm(7, far); leg(9, far); leg(-2, skin);
    const a = Math.atan2(sy - hy, sx - hx), len = Math.hypot(sx - hx, sy - hy); // the back: a broad, round target
    g.save(); g.translate(hx, hy); g.rotate(a); rr(g, -14, -14, 28, 29, 11, shorts, 3); rr(g, -3, -15, len + 15, 29, 12, shirt, 3); g.fillStyle = '#ffffff'; g.fillRect(len * 0.5 - 4, -13.4, 8, 25.6); g.restore();
    ulo(g, 'taya', ux, uy, face);
    arm(0, skin);
    outline(g);
  }, 2.4);
  Art.baka = (ctx, play) => {
    const b = play.baka, T = play.real, flip = b.face < 0, over = Math.max(0, b.rise - 3) * C.tiptoe * 3;
    if (b.down > 0.1) { shadow(ctx, -46 * b.face, 2, 1); return Art.kid(ctx, 'taya', 'huli', -46 * b.face, 6, K * 0.95); } // sat down hard
    const step = Math.round(DA.clamp(b.rise, 0, 3) * HAKBANG), hop = Math.sin(b.hop * Math.PI) * 16, breath = 1 + Math.sin(T * 3.4) * 0.008;
    shadow(ctx, 6 * b.face, 2, 1.15);
    if (over > 1) for (const s of [-1, 1]) rr(ctx, s * 17 - 15, -over, 30, over + 3, 4, s < 0 ? '#ffb03a' : '#ff8c1a', 3); // standing on a pair of blocks
    stamp(ctx, baka(step, b.dip > 0.3 ? 'aray' : play.state === 'talon' ? 'hiyaw' : 'saya'), 0, 10 * K - over - hop, K, flip, breath * (1 - 0.14 * Math.sin(Math.min(1, b.dip) * Math.PI)));
  };

  // ---- Runner and the timing cues ---------------------------------------------------
  Art.ground = (ctx, play, a) => {
    const p = play.player, x = DA.ix(p, a), T = play.real;
    if (play.state === 'takbo' && !play.dead) { // the mark: green is clean, yellow is a DAPLIS
      const c = play.mark * play.dir, v = play.speed;
      rr(ctx, c - play.graze * v, 3, play.graze * v * 2, 20, 9, 'rgba(255,210,63,0.75)', 0); rr(ctx, c - play.clean * v, 3, play.clean * v * 2, 20, 9, 'rgba(125,255,138,0.95)', 3.5);
      const y = -14 - Math.abs(Math.sin(T * 6)) * 9; shape(ctx, [c - 13, y - 15, c + 13, y - 15, c, y], P.good, 3);
    }
    if (play.state !== 'bagsak') shadow(ctx, x, 3, 0.9 * (1 - Math.min(0.45, p.z / 600)));
  };
  /** Rings that close when it is time to press: first on the mark, then on the back. */
  Art.cue = (ctx, play) => {
    const n = play.next();
    if (!n || play.dead) return;
    const left = n.t - play.clock, first = n === play.jump, x = first ? play.mark * play.dir : -4 * play.dir, y = first ? -40 : -play.height('back'), r = 24 + Math.max(0, left) * (first ? 210 : 330), now = Math.abs(left) <= play.clean;
    if (left > 0.62) return;
    const col = now ? P.good : Math.abs(left) <= play.graze ? P.yellow : '#ffffff';
    ctx.globalAlpha = DA.clamp((0.62 - left) * 6, 0, 1);
    ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.fillStyle = DA.rgba(now ? P.good : '#ffffff', now ? 0.55 : 0.28); ctx.fill();
    for (const [c, w] of [[INK, 11], [col, 6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  };
  Art.runner = (ctx, play, a) => {
    const p = play.player, x = DA.ix(p, a), y = DA.iy(p, a), T = play.real, flip = play.dir < 0, st = play.state;
    if (st === 'bagsak') { // head over heels, then sitting it out
      if (p.spin > 0.5) { shadow(ctx, x, 2, 0.9); Art.kid(ctx, 'ako', 'huli', x, y + 2, K); for (let i = 0; i < 3; i++) oval(ctx, x + Math.cos(T * 4 + i * 2.1) * 40, y - 168 + Math.sin(T * 4 + i * 2.1) * 11, 6, 6, P.yellow, 2); return; }
      shadow(ctx, x, 2, 0.8); ctx.save(); ctx.translate(x, y - 66); ctx.rotate((p.spin / 0.5) * TAU * play.dir); gilid(ctx, 'ako', 'gulong', 0, 72, K, flip, 'aray'); ctx.restore(); return;
    }
    if (st === 'ikot') return Art.kid(ctx, 'ako', 'saya' + (Math.floor(T * 8) % 2), x, 2, K, { lift: Math.abs(Math.sin(T * 12)) * 10 });
    let pose = 'takbo' + (Math.floor(T * 13) % 4), tilt = 0, sq = 1 - p.squash * 0.17;
    if (st === 'talon') { const u = DA.clamp((play.clock - play.left) / Math.max(0.05, play.push.t - play.left), 0, 1); pose = u > 0.6 ? 'sampa' : 'talon'; tilt = u * 0.3; sq = u >= 1 ? 0.93 : 1 + 0.1 * Math.sin(u * Math.PI); } // long and thin on the way in, squashed on the hands
    if (st === 'lukso') { const k = play.air / play.apex; pose = k < 0.28 ? 'sampa' : k < 1.05 ? 'bukaka' : k < 1.6 ? 'lipad' : 'bagsak'; tilt = 0.3 * Math.max(0, 1 - k * 0.8); sq = 1 + 0.16 * Math.max(0, 1 - k * 1.4); }
    const draw = (px, py) => { if (!tilt) return stamp(ctx, side('ako', pose, st === 'talon' || st === 'lukso' ? 'hiyaw' : 'saya'), px, py + 12 * K, K, flip, sq); ctx.save(); ctx.translate(px, py - 54); ctx.rotate(tilt * play.dir); stamp(ctx, side('ako', pose, 'hiyaw'), 0, 54 + 12 * K, K, flip, sq); ctx.restore(); };
    if (st === 'lukso') for (const [d, al] of [[0.09, 0.13], [0.045, 0.26]]) if (play.air > d) { ctx.globalAlpha = al; draw(x - play.dir * play.speed * C.vault.glide * d, y + (p.vz + 0.5 * C.vault.gravity * d) * d); ctx.globalAlpha = 1; }
    draw(x, y);
  };

  // ---- The court ------------------------------------------------------------------
  const WALL = -112; // where the floor meets the bleachers: well behind the game
  Art.tsinelas = (g, x, y, r, c, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); rr(g, -11, -24, 22, 48, 11, c, 3.5); seg(g, '#ffffff', 5, -8, 0, 0, -13, 8, 0); g.restore(); };
  const bola = (g, x, y, r) => { oval(g, x, y, r, r, '#ff8c1a', 3.5); g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); g.beginPath(); g.arc(x - r * 1.3, y, r * 0.95, -0.8, 0.8); g.moveTo(x + r * 0.62, y + r * 0.7); g.arc(x + r * 1.3, y, r * 0.95, Math.PI - 0.8, Math.PI + 0.8); g.stroke(); };
  /** Painted lines and things left on the floor. */
  let guhit = null;
  const marka = (g) => {
    const line = (w, ...pts) => { seg(g, 'rgba(255,255,255,0.82)', w, ...pts); };
    shape(g, [-250, 66, 250, 66, 330, 330, -330, 330], 'rgba(216,84,62,0.62)', 0); // the key
    line(8, -250, 66, 250, 66, 330, 330, -330, 330, -250, 66); line(7, -900, 38, 900, 38);
    g.strokeStyle = 'rgba(255,255,255,0.82)'; g.lineWidth = 8; g.beginPath(); g.ellipse(0, 330, 210, 74, 0, 0, Math.PI); g.stroke();
    g.beginPath(); g.ellipse(0, 200, 560, 300, 0, 0.15, Math.PI - 0.15); g.stroke();
    g.globalAlpha = 0.8; DA.text(g, 'TARA LARO', 0, 122, { size: 7, align: 'center', color: '#ffe9c4' }); g.globalAlpha = 1;
    [[-420, 128, 0.5, '#e63946'], [-388, 138, 0.9, '#e63946'], [430, 122, -0.6, '#ffd23f'], [466, 132, -0.2, '#ff86bd']].forEach(([x, y, a, c]) => Art.tsinelas(g, x, y, a, c, 1.15)); // everyone jumps barefoot
    bola(g, 386, 214, 27);
  };
  Art.street = (ctx, play, rect) => {
    const { x, y, w, h } = rect;
    if (!DA.scenery.draw(ctx, C.scene, { rect, foot: WALL, t: play.real, k: 1.3, w: 1280, h: 730 })) { // ?scene=off: a plain wall and floor
      ctx.fillStyle = '#8fd0ee'; ctx.fillRect(x, y, w, WALL - y); ctx.fillStyle = '#d6ccb6'; ctx.fillRect(x, WALL - 190, w, 190); ctx.fillStyle = '#3a7fb8'; ctx.fillRect(x, WALL - 60, w, 60);
      ctx.fillStyle = P.bg; ctx.fillRect(x, WALL, w, y + h - WALL);
    }
    const haze = DA.sprite('lb-haze', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(238,248,255,0)'); l.addColorStop(0.45, 'rgba(238,248,255,0.34)'); l.addColorStop(1, 'rgba(238,248,255,0.4)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(haze.canvas, x, WALL - 520, w, 520); // air between the crowd and the game
    if (!guhit) guhit = paint(1840, 640, 1.4, (g) => { g.translate(0, -560); marka(g); });
    ctx.drawImage(guhit.c, -guhit.w / 2, 560 - guhit.h, guhit.w, guhit.h);
  };
  // The barkada lines the wall; the farther pair only fits on wide screens
  const LUGAR = [-345, -262, -180, 180, 262, 345];
  Art.barkada = (ctx, play) => {
    const T = play.real;
    LUGAR.forEach((x, i) => {
      const loud = play.cheer > 0.15 || (play.bubble && play.bubble.who === i), hop = Math.abs(Math.sin(T * (loud ? 9 : 3) + i * 1.3)), y = WALL + 24;
      Art.kid(ctx, 'f' + i, play.baka.down > 0.3 ? 'huli' : loud ? 'saya' + (Math.floor(T * 7 + i) % 2) : 'stand', x, y, 1.14, { lift: hop * (loud ? 18 : 3) });
      if (play.bubble && play.bubble.who === i) play.bubbleAt = { x, y };
    });
  };

  /** Things in front of everyone: what the barkada is yelling. */
  Art.props = (ctx, play) => {
    const b = play.bubble, o = play.bubbleAt;
    if (!b || !o || play.dead) return;
    const w = DA.textWidth(b.str, 2.6) + 26, lim = 330, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
    ctx.save(); ctx.translate(DA.clamp(o.x, play.cam.x - lim + w / 2, play.cam.x + lim - w / 2), o.y - 176); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, b.life * 5);
    rr(ctx, -w / 2, -19, w, 38, 12, '#ffffff', 3.5); DA.text(ctx, b.str, 0, 1, { size: 2.6, align: 'center', color: INK });
    ctx.restore();
  };
  /** The afternoon wearing on. */
  Art.dusk = (ctx, t, r) => {
    const S = C.sky; let i = 0;
    while (i < S.length - 2 && t > S[i + 1].at) i++;
    const a = S[i], b = S[i + 1], k = DA.clamp((t - a.at) / (b.at - a.at), 0, 1), al = DA.lerp(a.a, b.a, k);
    if (al < 0.01) return;
    ctx.globalAlpha = al; ctx.fillStyle = DA.mix(a.tint, b.tint, Math.round(k * 20) / 20); ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
  };
})(window.DA, window.LB);
