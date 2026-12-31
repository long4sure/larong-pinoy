/* sipa/art.js - the kanto, the kids and the sipa itself, all in code.
 * Same street world as Patintero and Tumba Lata, seen from the side. Anything detailed is
 * painted ONCE into a cached sheet and then stamped; only the streamers are drawn live. */
(function (DA, SP) {
  'use strict';
  const C = SP.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (SP.Art = {});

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
    saya0: [-28, -104, 28, -104, -10, 0, 10, 0, 0], saya1: [-32, -96, 22, -108, -12, -6, 10, 0, 0],
    huli: [-21, -86, 21, -86, -10, 0, 10, 0, 0],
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
  // ---- Kids from the side (they face right) -------------------------------------
  // Units match the front-facing kid: feet at 0, hips -38, shoulders -66, head -86.
  // [lean, drop, handA x,y, handB x,y, kneeA x,y, footA x,y, kneeB x,y, footB x,y] - B is the far side
  const SIDE = {
    takbo0: [9, 0, 24, -62, -26, -50, 17, -24, 26, -5, -7, -20, -28, -20], takbo1: [9, 4, 4, -42, 2, -42, 9, -22, 4, 0, 5, -20, -14, -24],
    takbo2: [9, 0, -26, -50, 24, -62, -7, -20, -28, -20, 17, -24, 26, -5], takbo3: [9, 4, 2, -42, 4, -42, 5, -20, -14, -24, 9, -22, 4, 0],
    abang0: [5, -2, 27, -56, -24, -52, 11, -20, 10, 0, -8, -18, -13, 0], abang1: [5, -5, 28, -52, -25, -48, 13, -18, 10, 0, -7, -16, -13, 0], // waiting, arms out for balance
    paa: [-6, 2, 27, -76, -34, -74, 23, -42, 37, -50, -5, -20, -7, 0],     // up off the instep
    tuhod: [-7, 3, 24, -88, -33, -80, 26, -62, 25, -36, -5, -20, -7, 0],   // knee
    likod: [15, 1, 34, -70, 6, -92, 7, -20, 7, 0, -16, -26, -37, -40],     // heel, behind the back
    salo: [17, -17, 34, -42, -30, -58, 27, -15, 50, -8, -16, -7, -36, -3], // a lunge along the ground
    hagis: [2, 2, 30, -104, -24, -60, 8, -20, 7, 0, -8, -20, -9, 0],
  };
  /** A pale sticker edge, so the jumper stands out from the busy wall. */
  const outline = (g) => {
    const c = g.canvas, copy = document.createElement('canvas'), q = copy.getContext('2d');
    copy.width = c.width; copy.height = c.height;
    for (let i = 0; i < 16; i++) q.drawImage(c, Math.cos((i / 16) * TAU) * 8, Math.sin((i / 16) * TAU) * 8);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffbe6'; q.fillRect(0, 0, c.width, c.height);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(copy, 0, 0); g.globalCompositeOperation = 'source-over';
  };
  const side = (who, pose, face = 'saya') => sheet('gilid' + who + pose + face, 170, 170, (g) => {
    const [shirt, shorts, skin, hair] = KIDS[who], S = SIDE[pose], [lean, drop] = S, L = S.slice(6), H = '#231510', far = DA.mix(skin, '#3a1c10', 0.28), hy = -38 - drop, sy = -64 - drop, slip = who === 'ako' ? '#2a9df4' : '#e85d5d';
    g.translate(0, -12);
    const leg = (o, c) => { limb(g, c, 9, 0, hy + 4, L[o], L[o + 1], L[o + 2], L[o + 3] - 4); g.save(); g.translate(L[o + 2] + 4, L[o + 3] - 1); if (pose === 'paa' && !o) g.rotate(-0.35); else if (pose === 'likod' && o) g.rotate(-1.1); else if (pose === 'salo' && !o) g.rotate(-0.4); oval(g, 0, 0, 11, 4.5, slip, 2.5); g.restore(); };
    const arm = (o, c) => { const x = lean * 0.8, a = S[o], b = S[o + 1]; limb(g, c, 8, x, sy + 5, (x + a) / 2 - (a > x ? 1 : -1) * 4, (sy + b) / 2 + 8, a, b); oval(g, a, b, 6.5, 6.5, c, 2.5); };
    arm(4, far);
    leg(4, far); leg(0, skin);
    rr(g, -13, hy - 4, 27, 18, 7, shorts, 3);
    shape(g, [lean - 12, sy - 3, lean + 11, sy - 3, 13, hy + 5, -13, hy + 5], shirt);
    if (who === 'ako') { g.fillStyle = '#e63946'; g.fillRect(lean * 0.5 - 11, (sy + hy) / 2 - 1, 23, 6); }
    const x = lean * 1.3 + 2, y = -87 - drop;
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
    arm(2, skin);
    if (who === 'ako') outline(g);
  }, 2.4);
  const K = 1.62; // the player; the barkada stands further back
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('sp-shade', 100, (g) => oval(g, 0, 0, 46, 14, 'rgba(50,30,30,0.32)')), x, y, k);
  /** One front-facing kid standing at x,y. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };
  /** One kid from the side, feet at x,y. */
  const gilid = (Art.gilid = (ctx, who, pose, x, y, k, flip, face) => stamp(ctx, side(who, pose, face), x, y + 12 * k, k, flip));

  // ---- The sipa: a lead washer with plastic streamers ------------------------------
  const tingga = () => DA.sprite('tingga', 60, (g) => { oval(g, 0, 0, 20, 20, '#c3ccd6', 4); oval(g, 0, 0, 14, 14, '#dfe6ee'); oval(g, 0, 0, 6.5, 6.5, '#6d7784', 3); seg(g, '#ffffff', 3.5, -11, -8, -5, -13); });
  /** Washer at x,y; the streamers point along (dx,dy) and ripple with time T. */
  Art.sipa = (ctx, x, y, dx, dy, T, k = 1, spread = 1) => {
    const n = C.streamers.length, L = 92 * k, a0 = Math.atan2(dy, dx);
    ctx.lineCap = 'round';
    for (const under of [true, false]) for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5, w = Math.sin(T * 17 + i * 1.9) * 0.2, a = a0 + u * 0.95 * spread + w * 0.4, b = a0 + u * 0.5 * spread + w, len = L * (0.86 + 0.14 * Math.cos(i * 2.3));
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.55, x + Math.cos(b) * len, y + Math.sin(b) * len);
      ctx.strokeStyle = under ? INK : C.streamers[i]; ctx.lineWidth = (under ? 11 : 7) * k; ctx.stroke();
    }
    DA.drawSprite(ctx, tingga(), x, y, k);
  };
  /** The ribbon of colour it leaves along its arc. */
  Art.trail = (ctx, play) => {
    const q = play.sipa.trail; if (q.length < 3 || play.state !== 'air') return;
    ctx.lineCap = 'butt';
    for (let c = 0; c < 5; c++) for (let i = 1; i < q.length - 1; i += 3) { // short pieces that thin out and fade
      const m = Math.min(q.length - 1, i + 3), off = (c - 2) * 7 * (1 - i / 26); ctx.globalAlpha = 0.85 * (1 - i / q.length);
      ctx.strokeStyle = C.streamers[c]; ctx.lineWidth = 7.4 * (1 - i / 30); ctx.beginPath(); ctx.moveTo(q[i].x + off, q[i].y); ctx.lineTo(q[m].x + off, q[m].y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  Art.sipaNow = (ctx, play, a) => {
    const s = play.sipa, x = DA.lerp(s.px, s.x, a), y = -DA.lerp(s.pz, s.z, a), T = play.real, air = play.state === 'air';
    if (play.state === 'toss') return Art.sipa(ctx, x, y, 0.2, 1, T * 0.4, 0.92, 0.7); // hanging from the hand
    if (!air && Math.abs(s.vz) < 5) return Art.sipa(ctx, x, y - 6, 1, -0.12, 0, 0.95, 1.7);
    const v = Math.hypot(s.vx, s.vz), slow = DA.clamp(1 - v / 420, 0, 1), dx = -s.vx + play.breeze * 0.7, dy = s.vz - slow * 260 * (s.vz > 0 ? -1 : 1);
    Art.sipa(ctx, x, y, dx, Math.abs(dy) < 90 ? -90 : dy, T, 1 + s.squash * 0.22, 1 + slow * 0.9);
  };

  // ---- The player and the ground guides ----------------------------------------------
  Art.ground = (ctx, play, a) => {
    const p = play.player, s = play.sipa, x = DA.ix(p, a), T = play.real, air = play.state === 'air' && !play.dead;
    shadow(ctx, DA.lerp(s.px, s.x, a), 6, DA.clamp(0.62 - s.z / 1400, 0.25, 0.62));
    if (!air) return;
    const eta = Math.max(0, play.eta), on = Math.abs(play.landX - x) < C.kick.reach, ripe = play.eta <= C.kick.early && s.vz < 0, col = ripe ? (on ? P.good : P.alert) : on ? P.yellow : '#ffffff', lx = play.landX;
    // Where it comes down (the closing ring reaches the still one at the perfect moment)
    oval(ctx, lx, 8, 46, 14, DA.rgba(col, ripe ? 0.55 : 0.26)); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke();
    const r = 46 + 150 * Math.min(1, eta / 0.9); ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.ellipse(lx, 8, r, r * 0.3, 0, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = 1;
    if (play.kind !== 'paa') label(ctx, W.trick[play.kind], lx, 48, 200, 3.4, P.pink, true);
    if (!on) { const d = Math.sign(lx - x), q = x + d * (66 + Math.sin(T * 14) * 7); shape(ctx, [q, -4, q + d * 26, 10, q, 24], P.yellow, 3.5); } // this way!
  };
  const W = C.words, RUN = ['0', '1', '2', '3'];
  Art.bata = (ctx, play, a) => {
    const p = play.player, side = DA.lerp(p.pside, p.side, a), fx = DA.ix(p, a), T = play.real, x = fx - side * 56, flip = p.side < 0, sit = play.state === 'bagsak';
    shadow(ctx, x, 6, 1);
    if (sit && (play.wait < 0.95 || play.dead)) return Art.kid(ctx, 'ako', 'huli', x, 4, K * 0.96);
    let pose = 'abang' + (Math.floor(T * 5) % 2), face = play.danger > 0.2 || sit ? 'aray' : play.cheer > 0.4 ? 'hiyaw' : 'saya';
    const run = Math.abs(p.vx) > 95;
    if (p.poseFor > 0) { pose = p.pose; if (!sit) face = 'hiyaw'; } else if (play.state === 'toss') pose = 'hagis'; else if (run) pose = 'takbo' + RUN[Math.floor(T * 14) % 4];
    const way = run && p.poseFor <= 0 ? p.vx < 0 : flip, hop = p.poseFor > 0 && pose !== 'salo' && pose !== 'hagis' ? Math.sin(Math.min(1, p.poseFor / 0.24) * Math.PI) * 12 : 0;
    gilid(ctx, 'ako', pose, x, 4 - hop, K, way, face);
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
  const ring = () => sheet('ring', 160, 330, (g) => { rr(g, -6, -230, 12, 230, 2, '#8a5a34', 4); rr(g, -62, -316, 124, 92, 3, '#ffffff', 4.5); g.strokeStyle = '#e63946'; g.lineWidth = 5; g.strokeRect(-24, -280, 48, 36); seg(g, '#ff8c1a', 7, -26, -240, 26, -240); for (let i = -2; i <= 2; i++) seg(g, '#ffffff', 2.5, i * 11, -238, i * 7, -204); }, 1.4);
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
  const gradient = () => DA.sprite('sp-sky', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, '#2f9df0'); l.addColorStop(1, '#cdf0ff'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
  const ulap = () => sheet('ulap', 240, 100, (g) => { for (const [x, y, r] of [[-66, -30, 28], [-28, -48, 38], [24, -44, 42], [68, -30, 28]]) oval(g, x, y, r, r, '#ffffff'); g.fillStyle = '#ffffff'; g.fillRect(-70, -32, 142, 30); }, 1);

  // Everything that stands still is painted once: one wide sheet, one draw per frame.
  const WALL = -58; // where the sidewalk meets the houses
  let kanto = null, guhit = null;
  /** What belongs to the game itself: it stays wherever the game is set. */
  const marka = (g) => {
    // Chalk: the circle you play in, the barkada's tally, a piko and a sun
    const r = new DA.RNG('tisa'), line = (pts, wide) => { for (let q = 0; q < 3; q++) seg(g, q ? 'rgba(255,253,242,0.6)' : P.chalk, q ? wide * 0.6 : wide, ...pts.map((v) => v + r.range(-2, 2))); };
    const ringAt = (x, y, a, b, w) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(x + Math.cos((i / 40) * TAU) * a, y + Math.sin((i / 40) * TAU) * b); line(pts, w); };
    ringAt(0, 22, 292, 54, 7);
    g.globalAlpha = 0.8;
    for (let i = 0; i < 3; i++) { const x = -262 + i * 78, y = 128; for (let k = 0; k < 4; k++) line([x + k * 13, y - 18, x + k * 13 - 3, y + 18], 5); line([x - 11, y + 12, x + 50, y - 12], 5); } // lima, sampu, labinlima
    for (let i = 0; i < 8; i++) { const two = i === 2 || i === 5; for (const q of two ? [-1, 1] : [0]) { const x = -196 + i * 62, y = 262 + q * 31; line([x - 30, y - 30, x + 30, y - 30, x + 30, y + 30, x - 30, y + 30, x - 30, y - 30], 5); DA.text(g, String(i + 1 + (i > 2 ? 1 : 0) + (i > 5 ? 1 : 0) + (q > 0 ? 1 : 0)), x, y, { size: 3.6, align: 'center', color: P.chalk }); } } // piko
    for (const x of [-440, 470]) { ringAt(x, 190, 34, 34, 5); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line([x + Math.cos(a) * 46, 190 + Math.sin(a) * 46, x + Math.cos(a) * 64, 190 + Math.sin(a) * 64], 5); } }
    g.globalAlpha = 1;
    [[268, 176, 0.5, '#e63946'], [300, 186, 0.9, '#e63946'], [-310, 226, -0.6, '#3aa655'], [-344, 236, -0.2, '#ff8c1a']].forEach(([x, y, a, c]) => tsinelas(g, x, y, a, c, 1.15));
    stamp(g, aso(), 168, 146, 1.35);
  };
  const pinta = () => paint(1640, 1400, 1.5, (g) => {
    g.translate(0, -560); // y = 0 is where the player stands
    const far = new DA.RNG('likod');
    for (let i = 0; i < 9; i++) { // pastel buildings further off
      const w = far.range(150, 220), x = -800 + i * 200, h = far.range(560, 690), c = ['#b9d6e6', '#e6cdb4', '#c9dcc0', '#dcc4d6'][i % 4];
      rr(g, x - w / 2, WALL - h, w, h, 3, c, 0); rr(g, x - w / 2 - 6, WALL - h - 10, w + 12, 14, 3, DA.mix(c, '#6a5a60', 0.25), 0);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) rr(g, x - w * 0.36 + q * w * 0.28, WALL - h + 30 + r * 58, w * 0.18, 34, 2, DA.mix(c, '#4a6a86', 0.4), 0);
      if (i % 3 === 1) { rr(g, x - 26, WALL - h - 58, 52, 40, 6, '#8fb4c8', 0); seg(g, '#8a97a0', 4, x - 18, WALL - h - 18, x - 18, WALL - h - 8, x + 18, WALL - h - 8, x + 18, WALL - h - 18); } // water tank
    }
    stamp(g, puno(), -330, WALL - 4, 1.7); stamp(g, puno(), 420, WALL - 4, 1.6); stamp(g, puno(), 800, WALL - 4, 1.7);
    g.fillStyle = '#e4dccb'; g.fillRect(-820, WALL - 26, 1640, 70); g.fillStyle = 'rgba(80,60,50,0.4)'; g.fillRect(-820, WALL + 44, 1640, 8);
    stamp(g, bahay(1), -690, WALL, 1.36); stamp(g, bahay(2), -212, WALL, 1.36); stamp(g, tindahan(), 268, WALL, 1.36); stamp(g, bahay(3), 736, WALL, 1.36);
    stamp(g, poste(), 20, WALL + 6, 1.42); stamp(g, ring(), -452, WALL + 8, 1.3); stamp(g, trike(), 520, WALL + 12, 1.2);
    const haze = g.createLinearGradient(0, -760, 0, WALL); haze.addColorStop(0, 'rgba(214,238,250,0.12)'); haze.addColorStop(1, 'rgba(255,246,222,0.42)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = haze; g.fillRect(-820, -840, 1640, 840 + WALL + 44); g.globalCompositeOperation = 'source-over'; // sun haze keeps the wall behind the game
    // The road
    g.save(); g.beginPath(); g.rect(-820, WALL + 52, 1640, 700); g.clip(); g.translate(0, WALL + 52); const s = slab();
    for (let y = 0; y < 700; y += 420) for (let x = -840; x < 820; x += 420) g.drawImage(s.c, x, y, 421, 421); g.restore();
    marka(g);
  });
  Art.street = (ctx, play, rect) => {
    const { x, y, w, h } = rect, T = play.real;
    if (DA.scenery.draw(ctx, C.scene, { rect, foot: WALL, t: T, k: 1.3, w: 1280, h: 730 })) {
      if (!guhit) guhit = paint(1640, 1400, 1.5, (g) => { g.translate(0, -560); marka(g); });
      return ctx.drawImage(guhit.c, -guhit.w / 2, 560 - guhit.h, guhit.w, guhit.h);
    }
    ctx.drawImage(gradient().canvas, x, -1010, w, 960); if (y < -1009) { ctx.fillStyle = '#2f9df0'; ctx.fillRect(x, y, w, -1009 - y); }
    oval(ctx, x + w * 0.76, -800, 52, 52, '#fff3a8');
    for (let i = 0; i < 5; i++) stamp(ctx, ulap(), ((i * 410 + T * 9) % 1900) - 950, -700 - (i % 3) * 90, 1.05);
    if (!kanto) kanto = pinta();
    ctx.drawImage(kanto.c, -kanto.w / 2, 560 - kanto.h, kanto.w, kanto.h);
    if (y + h > 560) { ctx.fillStyle = '#c9bfae'; ctx.fillRect(x, 559, w, y + h - 559); }
    // Banderitas across the street; they lean with the wind
    const n = Math.ceil(w / 64) + 1, x0 = Math.floor(x / 64) * 64;
    for (const [by, o] of [[-560, 0], [-640, 3]]) for (let i = 0; i < n; i++) { const bx = x0 + i * 64, k = Math.round(bx / 64) + o, col = [P.red, P.yellow, P.blue, P.green, P.pink][((k % 5) + 5) % 5], sag = 26 * Math.sin((((k % 8) + 8) % 8 / 8) * Math.PI) + Math.sin(T * 2 + k) * 3; stamp(ctx, sheet('band' + col, 64, 40, (g) => { seg(g, '#ffffff', 3, -32, -36, 32, -36); shape(g, [-20, -36, 20, -36, 0, -4], col, 2.5); }), bx + play.breeze * 0.018, by + sag + 40 - Math.abs(play.breeze) * 0.008 * (1 + Math.sin(T * 13 + k))); }
  };
  // The barkada lines the wall; the farther pair only fits on wide screens
  const LUGAR = [-262, -176, 176, 262, -352, 352];
  Art.barkada = (ctx, play) => {
    const T = play.real;
    LUGAR.forEach((x, i) => {
      const loud = play.cheer > 0.15 || (play.bubble && play.bubble.who === i), hop = Math.abs(Math.sin(T * (loud ? 9 : 3) + i * 1.3)), y = WALL + 22;
      Art.kid(ctx, 'f' + i, play.hurt > 0.3 ? 'huli' : loud ? 'saya' + (Math.floor(T * 7 + i) % 2) : 'stand', x, y, 1.14, { lift: hop * (loud ? 18 : 3) });
      if (play.bubble && play.bubble.who === i) play.bubbleAt = { x, y };
    });
  };

  /** Things in front of everyone: what the barkada is yelling. */
  Art.props = (ctx, play) => {
    const b = play.bubble, o = play.bubbleAt;
    if (!b || !o || play.dead) return;
    const size = Math.min(3.1, 310 / DA.textWidth(b.str, 1)), w = DA.textWidth(b.str, size) + 28, lim = 278, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
    ctx.save(); ctx.translate(DA.clamp(o.x, play.cam.x - lim + w / 2, play.cam.x + lim - w / 2), o.y - 176); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, b.life * 5);
    rr(ctx, -w / 2, -19, w, 38, 12, '#ffffff', 3.5); DA.text(ctx, b.str, 0, 1, { size, align: 'center', color: INK });
    ctx.restore();
  };
  /** The afternoon turning into evening. */
  Art.dusk = (ctx, t, r) => {
    const S = C.sky; let i = 0;
    while (i < S.length - 2 && t > S[i + 1].at) i++;
    const a = S[i], b = S[i + 1], k = DA.clamp((t - a.at) / (b.at - a.at), 0, 1), al = DA.lerp(a.a, b.a, k);
    if (al < 0.01) return;
    ctx.globalAlpha = al; ctx.fillStyle = DA.mix(a.tint, b.tint, Math.round(k * 20) / 20); ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
  };
})(window.DA, window.SP);
