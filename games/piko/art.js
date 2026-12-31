/* piko/art.js - the chalk court, the pamato, the hopper and the barkada, all in code. The alley behind them comes from
 * the shared scenery (config.js, `scene`). Anything detailed is painted ONCE into a cached sheet and then stamped. */
(function (DA, PK) {
  'use strict';
  const C = PK.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (PK.Art = {}), Q = C.court, LANGIT = Q.rows.length - 1;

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

  /** A pale sticker edge, so the hopper stands out from the chalk. */
  const outline = (g) => {
    const c = g.canvas, copy = document.createElement('canvas'), q = copy.getContext('2d');
    copy.width = c.width; copy.height = c.height;
    for (let i = 0; i < 16; i++) q.drawImage(c, Math.cos((i / 16) * TAU) * 8, Math.sin((i / 16) * TAU) * 8);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffbe6'; q.fillRect(0, 0, c.width, c.height);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(copy, 0, 0); g.globalCompositeOperation = 'source-over';
  };
  // ---- Kids -------------------------------------------------------------------
  // Hands and feet per pose: [left hand x,y, right hand x,y, left foot x,y, right foot x,y, body lean]
  const POSES = {
    stand: [-25, -36, 25, -36, -9, 0, 9, 0, 0],
    saya0: [-28, -104, 28, -104, -10, 0, 10, 0, 0], saya1: [-32, -96, 22, -108, -12, -6, 10, 0, 0],
    isa0: [-42, -62, 40, -58, -5, 0, 13, -19, 0], isa1: [-40, -56, 42, -64, -13, -19, 5, 0, 0], // one foot, arms out
    dalawa: [-38, -50, 38, -50, -27, 0, 27, 0, 0], lundag: [-36, -88, 36, -88, -12, -13, 12, -10, 0],
    pulot: [-27, -46, 23, -8, -6, 0, 15, -17, 5], asinta: [-30, -52, 27, -96, -13, 0, 13, 0, 0], hagis: [-30, -44, 30, -100, -14, 0, 17, -6, 7],
    huli: [-21, -86, 21, -86, -10, 0, 10, 0, 0],
  };
  const KIDS = { // shirt, shorts, skin, hair style
    ako: ['#ffd23f', '#e63946', '#b9783f', 'gupit'],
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
        const big = (pose[0] === 's' && pose !== 'stand') || pose === 'lundag';
        if (big) { g.beginPath(); g.arc(x, y + 8, 6.5, 0, Math.PI); g.closePath(); g.fillStyle = '#7a2a20'; g.fill(); ink(g, 2); } else { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y + 6, 6, 0.25, Math.PI - 0.25); g.stroke(); }
      }
    }
    if (hair === 'tusok') for (let i = -2; i <= 2; i++) shape(g, [x + i * 7 - 5, y - 15 + Math.abs(i) * 2, x + i * 8, y - 28 + Math.abs(i) * 3, x + i * 7 + 5, y - 15 + Math.abs(i) * 2], H, 0);
    if (hair === 'buntot') { oval(g, x, y - 21, 8, 7, H, 2.5); oval(g, x, y - 15, 5, 2.5, '#ff86bd'); }
    if (pose === 'huli') arms();
    if (who === 'ako') outline(g);
  }, 2.4);
  const K = 1.1; // everyone is drawn at this size
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('pk-shade', 100, (g) => oval(g, 0, 0, 46, 14, 'rgba(40,30,45,0.4)')), x, y, k);
  /** One kid standing at x,y. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0, squash = 1 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.006)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip, squash); };

  // ---- The court ------------------------------------------------------------------
  const D = Q.deep, W = Q.wide, TOP = -LANGIT * D;
  /** The outline of one box, for filling or stroking. */
  const kahon = (g, n, grow = 0) => {
    const b = PK.boxAt(n); g.beginPath();
    if (b.row === LANGIT) { g.moveTo(-W - grow, TOP + grow); g.ellipse(0, TOP + grow, W + grow, Q.langit + grow * 2, 0, Math.PI, TAU); g.closePath(); } else g.rect(b.x - W / 2 - grow, b.y - D / 2 - grow, W + grow * 2, D + grow * 2);
  };
  /** Everything chalked on the ground, painted once. */
  let guhit = null;
  const tisa = (g) => {
    const r = new DA.RNG('piko'), rough = (wide, ...pts) => { for (let q = 0; q < 4; q++) seg(g, q ? 'rgba(255,253,242,0.55)' : P.chalk, q ? wide * 0.6 : wide, ...pts.map((v) => v + r.range(-2, 2))); };
    g.fillStyle = 'rgba(48,40,60,0.38)'; g.beginPath(); g.roundRect(-W - 26, TOP - Q.langit - 22, W * 2 + 52, -TOP + Q.langit + 44, 26); g.fill(); // swept and darker here, so the chalk stands out
    for (let n = 1; n <= 9; n++) { // rubbed-in colour
      kahon(g, n); g.fillStyle = DA.rgba(P.boxes[n - 1], 0.74); g.fill(); g.save(); g.clip(); const b = PK.boxAt(n);
      for (let i = -9; i < 16; i++) seg(g, DA.rgba(P.boxes[n - 1], 0.36), 5, b.x - 130 + i * 17, b.y + 60, b.x - 70 + i * 17 + r.range(-5, 5), b.y - 60); g.restore();
    }
    for (let row = 0; row < LANGIT; row++) {
      const two = Q.rows[row].length > 1, x = two ? W : W / 2, y = -row * D, was = row && Q.rows[row - 1].length > 1 ? W : W / 2, wide = Math.max(x, was);
      rough(8, -wide, y, wide, y); for (const s of [-1, 1]) rough(8, s * x, y, s * x, y - D); if (two) rough(8, 0, y, 0, y - D);
      for (const n of Q.rows[row]) { const b = PK.boxAt(n); DA.text(g, String(n), b.x + 2, b.y + 3, { size: 7.5, align: 'center', color: 'rgba(60,40,50,0.55)' }); DA.text(g, String(n), b.x, b.y, { size: 7.5, align: 'center', color: '#ffffff' }); }
    }
    const arc = []; for (let i = 0; i <= 30; i++) arc.push(-Math.cos((i / 30) * Math.PI) * W, TOP - Math.sin((i / 30) * Math.PI) * Q.langit); rough(8, -W, TOP, W, TOP); rough(8, ...arc);
    label(g, 'LANGIT', 0, TOP - Q.langit * 0.36, 150, 5.4, '#ffffff', true);
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.18 + i * 0.16), x = -Math.cos(a) * W * 0.78, y = TOP - Math.sin(a) * Q.langit * 0.76; oval(g, x, y, 4, 4, P.chalk); } // little stars
    rough(7, -W - 40, 12, W + 40, 12); // the line you toss from
    for (const [x, y, c] of [[-150, 40, '#5cc8ff'], [-138, 52, '#ff86bd'], [146, 46, '#ffd23f']]) { g.save(); g.translate(x, y); g.rotate(x * 0.03); rr(g, -11, -4, 22, 8, 3, c, 2.5); g.restore(); } // bits of chalk
    for (const [x, y, a, c] of [[158, -24, 0.4, '#e63946'], [184, -14, 0.8, '#e63946']]) Art.tsinelas(g, x, y, a, c, 0.9); // you hop barefoot
  };
  Art.tsinelas = (g, x, y, r, c, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); rr(g, -11, -24, 22, 48, 11, c, 3.5); seg(g, '#ffffff', 5, -8, 0, 0, -13, 8, 0); g.restore(); };
  const bahay = () => sheet('pk-bahay', 60, 56, (g) => { shape(g, [-20, -4, -20, -26, 20, -26, 20, -4], '#ffd0e4', 3); shape(g, [-27, -24, 0, -48, 27, -24], '#e63946', 3); rr(g, -6, -19, 12, 15, 2, '#7a4a30', 2.5); });

  Art.court = (ctx, play) => {
    const T = play.real;
    if (!guhit) guhit = paint(420, 760, 1.7, (g) => { g.translate(0, -90); tisa(g); });
    ctx.drawImage(guhit.c, -guhit.w / 2, 90 - guhit.h, guhit.w, guhit.h);
    if (play.demo) return;
    for (const n of play.bahay) { const b = PK.boxAt(n); stamp(ctx, bahay(), b.x + 32, b.y - 14, 0.62); }
    const st = play.state, aim = st === 'hagis' || st === 'handa' || st === 'lipad', n = st === 'tayo' || st === 'lundag' ? play.stop() : null;
    if (aim) { // the target glows until the pamato is in
      const k = 0.5 + 0.5 * Math.sin(T * 7); kahon(ctx, play.box); ctx.fillStyle = DA.rgba(P.yellow, 0.3 + 0.25 * k); ctx.fill();
      for (const [c, w] of [[INK, 15], [P.yellow, 8]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
    } else if (play.stone.on) { kahon(ctx, play.box); ctx.fillStyle = 'rgba(40,24,40,0.45)'; ctx.fill(); if (play.good > 0) { ctx.strokeStyle = DA.rgba(P.good, Math.min(1, play.good * 1.4)); ctx.lineWidth = 14; ctx.stroke(); } } // keep out
    if (n && !play.dead) { // the next landing
      if (n.home) { rr(ctx, -70, Q.start - 34, 140, 60, 18, 'rgba(125,255,138,0.5)', 0); } else for (const q of n.nums) { kahon(ctx, q, -5); ctx.fillStyle = 'rgba(125,255,138,0.26)'; ctx.fill(); ctx.strokeStyle = P.good; ctx.lineWidth = 7; ctx.stroke(); }
    }
    if (play.bad > 0 && play.badAt) { ctx.globalAlpha = Math.min(1, play.bad * 1.5); const { x, y } = play.badAt; for (const [c, w] of [[INK, 17], [P.alert, 10]]) { seg(ctx, c, w, x - 20, y - 14, x + 20, y + 14); seg(ctx, c, w, x + 20, y - 14, x - 20, y + 14); } ctx.globalAlpha = 1; }
  };

  // ---- Pamato: a chip of roof tile ----------------------------------------------------
  const pamato = () => DA.sprite('pk-pamato', 60, (g) => { shape(g, [-17, 5, -11, -12, 6, -15, 18, -3, 11, 13, -7, 14], INK, 5); shape(g, [-16, 2, -10, -13, 6, -16, 17, -5, 10, 9, -7, 11], '#d8593c', 2.5); shape(g, [-9, -2, -5, -10, 5, -11, 8, -5], '#f08a5e', 0); });
  Art.stone = (ctx, play, air) => {
    const s = play.stone;
    if (!s.on || (s.z > 0) !== air) return;
    if (air) shadow(ctx, s.x, s.y + 3, 0.45);
    else if (s.glow > 0) DA.drawSprite(ctx, DA.sprite('pk-glow', 128, (g) => { const l = g.createRadialGradient(0, 0, 4, 0, 0, 62); l.addColorStop(0, 'rgba(255,246,170,0.95)'); l.addColorStop(1, 'rgba(255,246,170,0)'); g.fillStyle = l; g.fillRect(-64, -64, 128, 128); }), s.x, s.y, 0.7 + s.glow * 0.7);
    ctx.save(); ctx.translate(s.x, s.y - s.z); ctx.rotate(air ? s.spin : 0.2); ctx.scale(air ? 1.25 : 1.05, air ? 1.25 : 1.05); DA.drawSprite(ctx, pamato(), 0, 0, 1); ctx.restore();
  };

  // ---- Hopper ---------------------------------------------------------------------
  Art.hopper = (ctx, play, a) => {
    const p = play.player, x = DA.ix(p, a), y = DA.iy(p, a), T = play.real, st = play.state;
    let pose = 'stand', back = p.up, flip = false, sq = 1 - p.squash * 0.2;
    if (st === 'handa' || st === 'hagis') pose = 'asinta'; else if (st === 'lipad' || (st === 'pasok' && play.wait > 0.2)) pose = 'hagis';
    if (st === 'tayo' || st === 'pulot' || st === 'ikot') pose = p.feet > 1 ? (play.at < 0 ? 'stand' : 'dalawa') : 'isa' + (play.at % 2 ? 1 : 0);
    if (st === 'lundag') { pose = 'lundag'; sq = 1 + 0.16 * Math.sin(Math.min(1, play.air / play.airTime) * Math.PI); }
    if (st === 'pulot') { pose = 'pulot'; flip = play.stone.x < p.x; sq = 0.8; }
    if (st === 'lampas') { shadow(ctx, x, y, 0.7); return stamp(ctx, kid('ako', 'saya' + (Math.floor(T * 8) % 2), false), x, y + 5 - Math.abs(Math.sin(T * 11)) * 16, K); }
    if (st === 'tapak') {
      const u = Math.min(1, (p.fall || 0) / 0.35); // tips over, then sits it out
      shadow(ctx, x, y, 0.8); if (u >= 1) { stamp(ctx, kid('ako', 'huli', false), x, y + 5, K); for (let i = 0; i < 3; i++) oval(ctx, x + Math.cos(T * 4 + i * 2.1) * 28, y - 118 + Math.sin(T * 4 + i * 2.1) * 8, 5, 5, P.yellow, 2); return; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(u * Math.PI) * 0.9); stamp(ctx, kid('ako', 'lundag', false), 0, 5, K); ctx.restore(); return;
    }
    shadow(ctx, x, y, 0.72 * (1 - Math.min(0.4, p.z / 200)));
    ctx.save(); ctx.translate(x, y - p.z); if (p.lean) ctx.rotate(p.lean); stamp(ctx, kid('ako', pose, back), 0, 5, K, flip, sq); ctx.restore();
    if (play.wobble) for (const s of [-1, 1]) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; for (const q of [0, 1]) { ctx.beginPath(); ctx.arc(x, y - 56, 52 + q * 11, s > 0 ? -0.4 : Math.PI - 0.4, s > 0 ? 0.4 : Math.PI + 0.4); ctx.stroke(); } } // teetering
  };

  /** The moving marks: where the pamato would land, where the foot would land, and how long the leg will hold. */
  const paa = (color) => DA.sprite('pk-paa' + color, 60, (g) => { for (const [c, w] of [[INK, 5], [color, 0]]) { oval(g, 0, 4, 9 + w, 14 + w, c); for (let i = 0; i < 4; i++) oval(g, -7 + i * 4.8, -13 - (i === 1 ? 2 : 0) + i * 0.8, 3 + w * 0.8, 3.6 + w * 0.8, c); } });
  /** The footprint on the ground; the hopper stands over it. */
  Art.bakas = (ctx, play) => {
    if (play.state !== 'tayo' || play.wobble || play.dead) return;
    const n = play.stop(), y = play.footY(), on = play.inside(), col = on ? P.good : '#ffffff';
    for (const x of n.feet > 1 && !n.home ? [-W / 2 * (n.row === LANGIT ? 0.4 : 1), W / 2 * (n.row === LANGIT ? 0.4 : 1)] : [n.x]) DA.drawSprite(ctx, paa(col), x, y, on ? 1.2 : 1.05);
  };
  Art.cue = (ctx, play) => {
    const T = play.real, a = play.aim, p = play.player;
    if (play.dead) return;
    if (play.state === 'hagis') {
      const on = a.held && play.onBox(), col = on ? P.good : '#ffffff', x = a.held ? a.x : play.target.x, y = a.y;
      if (a.held) { ctx.setLineDash([12, 10]); ctx.lineDashOffset = -T * 60; for (const [c, w] of [[INK, 9], [col, 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(18, Q.start - 50); ctx.quadraticCurveTo((18 + x) / 2, (Q.start + y) / 2 - 90, x, y); ctx.stroke(); } ctx.setLineDash([]); }
      if (a.held) { for (const [c, w] of [[INK, 11], [col, 6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.moveTo(x - 32, y); ctx.lineTo(x - 12, y); ctx.moveTo(x + 12, y); ctx.lineTo(x + 32, y); ctx.moveTo(x, y - 32); ctx.lineTo(x, y - 12); ctx.moveTo(x, y + 12); ctx.lineTo(x, y + 32); ctx.stroke(); } if (on) oval(ctx, x, y, 9, 9, P.good, 3); }
      const ty = play.target.y - 50 - Math.abs(Math.sin(T * 6)) * 10; if (!a.held) shape(ctx, [play.target.x - 17, ty - 20, play.target.x + 17, ty - 20, play.target.x, ty], P.yellow, 4);
    }
    if (play.state !== 'tayo') return;
    if (!play.wobble) {
      const n = play.stop(), y = play.footY(), on = play.inside(), near = on && Math.abs(y - n.y) > play.ok - play.edge, col = on ? (near ? P.yellow : P.good) : '#ffffff';
      // The same mark beside the court, where nobody's head is in the way: an arrow each side, over a green stretch that is safe
      const e = (n.feet > 1 || n.side || n.home ? W : W / 2) + 13;
      for (const s of [-1, 1]) { rr(ctx, s * e - 7, n.y - play.ok, 14, play.ok * 2, 6, P.good, 3.5); shape(ctx, [s * (e + 6), y, s * (e + 32), y - 14, s * (e + 32), y + 14], col, 4); }
    }
    if (p.feet === 1) { // how long the leg will hold, as a ring round the head
      const v = Math.max(0, play.wobble ? 1 - play.wobble.t / play.wobble.max : play.bal), y = p.y - 146, col = v > 0.55 ? P.good : v > 0.3 ? P.yellow : P.alert, w = 84;
      rr(ctx, p.x - w / 2, y - 8, w, 16, 7, 'rgba(40,24,30,0.88)', 3); if (v > 0.04) rr(ctx, p.x - w / 2 + 3, y - 5, (w - 6) * v, 10, 4, col, 0);
    }
  };

  // ---- The alley ------------------------------------------------------------------
  Art.street = (ctx, play, rect) => {
    const { x, y, w, h } = rect, far = PK.FAR;
    if (DA.scenery.draw(ctx, C.scene, { rect, foot: far, t: play.real, w: 2200, h: 640, edge: W + 104, near: 170 - far })) return;
    ctx.fillStyle = '#8fd0ee'; ctx.fillRect(x, y, w, far - y); ctx.fillStyle = '#c98a6a'; ctx.fillRect(x, far - 230, w, 230); // ?scene=off: a plain wall and ground
    ctx.fillStyle = P.bg; ctx.fillRect(x, far, w, y + h - far);
  };
  const LUGAR = [[-188, -120], [-196, -290], [-186, -470], [190, -190], [196, -360], [186, -540]]; // both sides of the alley, clear of the boxes
  Art.barkada = (ctx, play) => {
    const T = play.real;
    [...LUGAR.keys()].sort((a, b) => LUGAR[a][1] - LUGAR[b][1]).forEach((i) => {
      const [x, y] = LUGAR[i], loud = play.cheer > 0.15 || (play.bubble && play.bubble.who === i), hop = Math.abs(Math.sin(T * (loud ? 9 : 3) + i * 1.3));
      Art.kid(ctx, 'f' + i, play.state === 'tapak' ? 'huli' : loud ? 'saya' + (Math.floor(T * 7 + i) % 2) : 'stand', x, y, 0.88, { lift: hop * (loud ? 16 : 3) });
      if (play.bubble && play.bubble.who === i) play.bubbleAt = { x, y };
    });
  };

  /** Things in front of everyone: what the barkada is yelling. */
  Art.props = (ctx, play) => {
    const b = play.bubble, o = play.bubbleAt;
    if (!b || !o || play.dead) return;
    const w = DA.textWidth(b.str, 2.6) + 26, lim = 262, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
    ctx.save(); ctx.translate(DA.clamp(o.x, play.cam.x - lim + w / 2, play.cam.x + lim - w / 2), o.y - 128); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, b.life * 5);
    rr(ctx, -w / 2, -19, w, 38, 12, '#ffffff', 3.5); DA.text(ctx, b.str, 0, 1, { size: 2.6, align: 'center', color: INK });
    ctx.restore();
  };
  /** The day wearing on. */
  Art.dusk = (ctx, t, r) => {
    const S = C.sky; let i = 0;
    while (i < S.length - 2 && t > S[i + 1].at) i++;
    const a = S[i], b = S[i + 1], k = DA.clamp((t - a.at) / (b.at - a.at), 0, 1), al = DA.lerp(a.a, b.a, k);
    if (al < 0.01) return;
    ctx.globalAlpha = al; ctx.fillStyle = DA.mix(a.tint, b.tint, Math.round(k * 20) / 20); ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
  };
})(window.DA, window.PK);
