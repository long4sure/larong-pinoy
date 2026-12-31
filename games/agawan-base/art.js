/* agawan-base/art.js - the kanto, the two bases, the flag and the kids, all in code.
 * Same street style as Patintero and Tumba Lata. Anything detailed is painted ONCE into a
 * cached sheet and then stamped, so the whole street costs a few dozen draws per frame. */
(function (DA, AB) {
  'use strict';
  const C = AB.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (AB.Art = {});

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
    run0: [-24, -62, 26, -40, -9, 0, 10, -18, 0], run1: [-26, -40, 24, -62, -10, -18, 9, 0, 0],
    bantay0: [-45, -64, 45, -64, -18, 0, 18, 0, 0], bantay1: [-46, -56, 44, -72, -11, -5, 21, 0, 0],
    abot: [-32, -74, 62, -56, -22, 0, 24, -4, 9], // reaching right (flipped for left)
    saya0: [-28, -104, 28, -104, -10, 0, 10, 0, 0], saya1: [-32, -96, 22, -108, -12, -6, 10, 0, 0],
    asinta: [-30, -52, 34, -78, -14, 0, 14, 0, 0], hagis: [-30, -44, 26, -106, -16, 0, 18, -6, 7], // aiming, letting go
    huli: [-21, -86, 21, -86, -10, 0, 10, 0, 0],
  };
  const KIDS = { // shirt, shorts, skin, hair style
    ako: ['#ffd23f', '#e63946', '#b9783f', 'gupit'],
    t0: ['#e63946', '#23314f', '#a5672f', 'gupit'], t1: ['#d8344f', '#3b3b4a', '#c98f62', 'buntot'], t2: ['#e8483a', '#2b2b38', '#b9783f', 'gora'],
    t3: ['#c9303e', '#24406b', '#8f5528', 'tusok'], t4: ['#f0555f', '#3b3b4a', '#c98f62', 'pigtail'],
    f0: ['#ff86bd', '#2a7de0', '#c98f62', 'pigtail'], f1: ['#ffffff', '#3aa655', '#a5672f', 'gupit'], f2: ['#ff8c1a', '#2b2b38', '#b9783f', 'gora'],
    f3: ['#e8f06a', '#7b4fc0', '#8f5528', 'tusok'], f4: ['#7b4fc0', '#24406b', '#c98f62', 'buntot'], f5: ['#8fe0c0', '#a5532a', '#b9783f', 'gupit'],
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
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('ab-shade', 100, (g) => oval(g, 0, 0, 46, 18, 'rgba(50,30,30,0.32)')), x, y, k);
  /** One kid standing at x,y. Used by the title screen too. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };

  const lakad = (T, v, f = 9) => 'run' + (Math.floor(T * f * Math.min(1.5, 0.6 + v / 500)) % 2);
  const ringed = (key, color, dash) => DA.sprite('ab-ring' + key, 128, (c) => { c.fillStyle = DA.rgba(color, 0.32); c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.fill(); c.strokeStyle = color; c.lineWidth = 6; if (dash) c.setLineDash([13, 9]); c.stroke(); });
  /** The rule, drawn on the ground: red can tag you, green is yours to tag. */
  Art.rings = (ctx, play, a) => {
    if (play.demo || play.dead || play.state !== 'play') return;
    for (const g of play.taya) {
      if (g.state === 'sit') continue;
      const x = DA.ix(g, a), y = DA.iy(g, a), hot = g.state === 'lunge' || g.state === 'wind';
      if (play.canTag(g)) DA.drawSprite(ctx, ringed('red' + hot, P.alert, !hot), x, y, (hot ? C.taya.lunge.reach : C.taya.reach) / 56 * (g.state === 'shock' ? 0.7 : 1));
      else if (play.canBeTagged(g) || g.raid) DA.drawSprite(ctx, ringed('green', '#4be36a', false), x, y, 0.8 + Math.sin(play.real * 12) * 0.08);
      else if (Math.hypot(g.x - C.base.x, g.y - C.base.y) > C.base.zone) { ctx.globalAlpha = 0.45; DA.drawSprite(ctx, ringed('soon', '#4be36a', true), x, y, 0.62); ctx.globalAlpha = 1; } // dash out now and this one is yours
    }
  };
  Art.taya = (ctx, play, g, a) => {
    const p = play.player, x = DA.ix(g, a), y = DA.iy(g, a), T = play.real + g.phase, who = 't' + g.look, v = Math.hypot(g.vx, g.vy), left = p.x < g.x, up = g.vy < -60, mine = !play.demo && !play.dead && (play.canBeTagged(g) || g.raid);
    if (g.state === 'sit') return Art.kid(ctx, who, v > 60 ? lakad(T, v) : 'huli', x, y, 0.92);
    if (g.glee > 0) return Art.kid(ctx, who, 'saya' + (Math.floor(T * 8) % 2), x, y, 1, { lift: Math.abs(Math.sin(T * 11)) * 16 });
    if (g.state === 'shock') { Art.kid(ctx, who, 'saya1', x, y, 1); if (!mine) DA.text(ctx, '?!', x, y - 128, { size: 4.4, align: 'center', color: '#ffffff', outline: true }); } else if (g.state === 'recover') Art.kid(ctx, who, 'asinta', x, y, 1, { flip: g.dir.x < 0 }); else {
      const lunge = g.state === 'lunge', hot = lunge || g.state === 'wind';
      Art.kid(ctx, who, hot ? 'abot' : v > 60 ? lakad(T, v) : 'bantay0', x, y, lunge ? 1.08 : 1, { back: up && !hot, flip: hot && left, lift: lunge ? 14 : 0 });
      if (g.state === 'wind') DA.text(ctx, '!', x, y - 128, { size: 5, align: 'center', color: P.alert, outline: true });
    }
    if (mine) { const q = y - 122 - Math.abs(Math.sin(T * 7)) * 10; shape(ctx, [x - 12, q - 14, x + 12, q - 14, x, q], '#7dff8a', 3); }
  };
  /** A flag on a stick, bottom of the stick at x,y. */
  const bandila = (color) => sheet('bandila' + color, 90, 120, (g) => { rr(g, -4, -108, 8, 108, 3, '#d9b45a', 3); shape(g, [4, -106, 40, -98, 34, -84, 40, -68, 4, -72], color, 3.5); seg(g, 'rgba(255,255,255,0.75)', 4, 12, -91, 27, -87); }, 2);
  Art.flag = (ctx, x, y, k, rot = 0, color = P.red) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); stamp(ctx, bandila(color), 0, 0, k); ctx.restore(); };
  /** Their base: a post in an old tyre. The flag is gone while you have it. */
  Art.post = (ctx, play) => {
    const { x, y } = C.base, T = play.real, got = play.player.flag && !play.demo;
    shadow(ctx, x, y + 4, 0.95);
    if (!got) Art.flag(ctx, x, y - 8, 1.25, Math.sin(T * 2.2) * 0.04);
    stamp(ctx, sheet('gulong', 110, 90, (g) => { oval(g, 0, -20, 40, 19, '#2b2b2b', 4); oval(g, 0, -26, 36, 15, '#4a4a4a', 0); oval(g, 0, -25, 20, 8, '#1a1a1a', 2); for (let i = 0; i < 8; i++) seg(g, '#1a1a1a', 3, Math.cos(i * 0.4 + 0.2) * 38, -14 + Math.sin(i * 0.4 + 0.2) * 14, Math.cos(i * 0.4 + 0.2) * 38, -8 + Math.sin(i * 0.4 + 0.2) * 14); }, 2), x, y + 14, 1);
    if (!got && !play.demo && !play.dead) { const q = y - 160 - Math.abs(Math.sin(T * 5)) * 12; shape(ctx, [x - 17, q - 20, x + 17, q - 20, x, q], P.yellow, 3.5); } // go here
  };
  Art.runner = (ctx, play, p, a) => {
    const x = DA.ix(p, a), y = DA.iy(p, a), T = play.real, v = Math.hypot(p.vx, p.vy), back = p.vy < -40, n = p.trail.length;
    if (play.state === 'play' && v > 150 && n > 6) { // the chase trail
      ctx.lineCap = 'round'; ctx.strokeStyle = p.flag ? P.yellow : '#ffffff';
      for (let i = 2; i < n - 2; i += 2) { const k = i / n; ctx.globalAlpha = k * (p.burst > 0 ? 0.6 : p.flag ? 0.42 : 0.2); ctx.lineWidth = 4 + k * 22; ctx.beginPath(); ctx.moveTo(p.trail[i - 2], p.trail[i - 1] - 22); ctx.lineTo(p.trail[i], p.trail[i + 1] - 22); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    DA.drawSprite(ctx, DA.sprite('ab-ako', 110, (g) => { g.lineWidth = 7; g.strokeStyle = P.yellow; g.beginPath(); g.ellipse(0, 0, 44, 24, 0, 0, TAU); g.stroke(); }), x, y, 0.9 + Math.sin(T * 6) * 0.05);
    if (p.cool > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, 40, 22, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.cool / C.player.burstCool)); ctx.stroke(); } // takbo recharging
    const lazy = p.home ? play.hiding / C.patience(play.h) : 0;
    if (lazy > 0.35 && lazy < 1 && !play.dead) { ctx.strokeStyle = lazy > 0.7 ? P.alert : '#ffffff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y - 50, 74, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - lazy)); ctx.stroke(); } // don't hide too long
    if (play.dead || (play.state === 'caught' && play.pause > 0)) {
      Art.kid(ctx, 'ako', 'huli', x, y);
      for (let i = 0; i < 3; i++) oval(ctx, x + Math.cos(T * 4 + i * 2.1) * 32, y - 116 + Math.sin(T * 4 + i * 2.1) * 9, 5, 5, P.yellow, 2);
      return;
    }
    const flag = () => { if (p.flag) Art.flag(ctx, x + (p.vx < -40 ? -25 : 25), y - 48, 0.95, (p.vx < 0 ? 1 : -1) * 0.14 + Math.sin(T * 13) * 0.12); };
    if (back) flag();
    if (p.burst > 0) for (const [d, al] of [[0.09, 0.16], [0.05, 0.3]]) { ctx.globalAlpha = al; stamp(ctx, kid('ako', lakad(T, v, 11), back), x - p.vx * d, y - p.vy * d + 5); ctx.globalAlpha = 1; }
    Art.kid(ctx, 'ako', v > 50 ? lakad(T, v, 11) : p.home && play.glow > 0.3 && play.raids ? 'saya' + (Math.floor(T * 8) % 2) : 'stand', x, y, 1, { back, lift: v > 50 ? Math.abs(Math.sin(T * 17)) * 6 : 0 });
    if (!back) flag();
  };

  // ---- Barkada at the side ------------------------------------------------------
  Art.barkada = (play, list) => {
    for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1; list.push({ fan: i, x: s * (C.field.w / 2 + 54 + (i % 3 === 1 ? 10 : 0)), y: -110 - (i % 3) * 215 - (s > 0 ? 60 : 0) }); }
  };
  Art.fan = (ctx, play, o) => {
    const T = play.real, i = o.fan, loud = play.cheer > 0.15 || (play.bubble && play.bubble.who === i), hop = Math.abs(Math.sin(T * (loud ? 9 : 3) + i * 1.3));
    Art.kid(ctx, 'f' + i, loud ? 'saya' + (Math.floor(T * 7 + i) % 2) : 'stand', o.x, o.y, 0.92, { lift: hop * (loud ? 20 : 3) });
    if (play.bubble && play.bubble.who === i) play.bubbleAt = o;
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
  const gradient = () => DA.sprite('ab-sky', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, '#2f9df0'); l.addColorStop(1, '#cdf0ff'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
  const ulap = () => sheet('ulap', 240, 100, (g) => { for (const [x, y, r] of [[-66, -30, 28], [-28, -48, 38], [24, -44, 42], [68, -30, 28]]) oval(g, x, y, r, r, '#ffffff'); g.fillStyle = '#ffffff'; g.fillRect(-70, -32, 142, 30); }, 1);

  Art.street = (ctx, play, rect) => {
    const { x, y, w, h } = rect, far = C.field.far - 34, edge = C.field.w / 2 + 112, T = play.real;
    if (DA.scenery.draw(ctx, C.scene, { rect, foot: far, t: T, w: 2200, h: 640, edge, near: 170 - far })) return;
    // Sky and the row of houses at the end of the street
    if (y < far) {
      ctx.drawImage(gradient().canvas, x, far - 560, w, 560); if (y < far - 560) { ctx.fillStyle = '#2f9df0'; ctx.fillRect(x, y, w, far - 559 - y); }
      for (let i = 0; i < 4; i++) stamp(ctx, ulap(), ((i * 430 + T * 9) % 1900) - 950, far - 330 - (i % 2) * 70, 0.9);
      stamp(ctx, puno(), -500, far - 26, 1.1); stamp(ctx, puno(), 262, far - 60, 1.1); stamp(ctx, puno(), 660, far - 20, 1.2);
    }
    const s = slab(), y0 = Math.max(far, y);
    for (let gy = Math.floor(y0 / 420) * 420; gy < y + h; gy += 420) for (let gx = Math.floor(x / 420) * 420; gx < x + w; gx += 420) ctx.drawImage(s.c, gx, gy, 421, 421);
    if (y < far) {
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(x, far - 26, w, 44); ctx.fillStyle = 'rgba(80,60,50,0.4)'; ctx.fillRect(x, far + 18, w, 7);
      stamp(ctx, bahay(0), -900, far, 1); stamp(ctx, bahay(3), -545, far, 1); stamp(ctx, bahay(1), -196, far, 1); stamp(ctx, tindahan(), 178, far, 1); stamp(ctx, bahay(2), 545, far, 1); stamp(ctx, bahay(0), 905, far, 1);
      stamp(ctx, poste(), -386, far + 10, 1);
    }
    // Both sides: gutter, sidewalk, and life going on
    for (const d of [-1, 1]) {
      const a = d < 0 ? x : edge, b = d < 0 ? -edge : x + w;
      if (b <= a) continue;
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(a, y0, b - a, y + h - y0);
      ctx.fillStyle = 'rgba(80,60,50,0.4)'; ctx.fillRect(d < 0 ? -edge : edge - 8, y0, 8, y + h - y0);
      const g0 = edge + 96; if (d < 0 ? x < -g0 : x + w > g0) { ctx.fillStyle = '#8fc26a'; if (d < 0) ctx.fillRect(x, y0, -g0 - x, y + h - y0); else ctx.fillRect(g0, y0, x + w - g0, y + h - y0); }
      const S = -C.field.far;
      if (d < 0) { stamp(ctx, ring(), -edge - 60, -S * 0.66, 1.15); stamp(ctx, tindahan(), -edge - 330, -S * 0.34, 1); stamp(ctx, puno(), -edge - 200, 90, 1); } else { stamp(ctx, puno(), edge + 190, -S * 0.6, 1); stamp(ctx, trike(), edge + 170, -S * 0.22, 1.15); stamp(ctx, bahay(1), edge + 400, 70, 1); }
    }
    // Banderitas over the far end, gently swinging
    const n = Math.ceil(w / 64) + 1, x0 = Math.floor(x / 64) * 64, by = far - 128;
    if (y < by + 40) for (let i = 0; i < n; i++) { const bx = x0 + i * 64, k = Math.round(bx / 64), col = [P.red, P.yellow, P.blue, P.green, P.pink][((k % 5) + 5) % 5], sag = 20 * Math.sin(((k & 7) / 8) * Math.PI) + Math.sin(T * 2 + k) * 3; stamp(ctx, sheet('band' + col, 64, 40, (g) => { seg(g, '#ffffff', 3, -32, -36, 32, -36); shape(g, [-20, -36, 20, -36, 0, -4], col, 2.5); }), bx, by + sag + 40); }
    stamp(ctx, aso(), C.field.w / 2 + 30, 98, 1);
  };

  // Chalk on the street: both bases, the halfway line and the games already drawn there
  let court = null;
  Art.court = (ctx, play) => {
    const w = C.field.w, far = C.field.far, B = C.base, T = play.real, p = play.player;
    if (!court) court = paint(w + 130, -far + 190, 1.4, (g) => {
      g.translate(0, -150); // so y matches the world again
      const r = new DA.RNG('tisa'), line = (pts, wide, color = P.chalk) => { // several wobbly passes look like real chalk
        for (let pass = 0; pass < 3; pass++) seg(g, pass ? DA.rgba(color, 0.6) : color, pass ? wide * 0.6 : wide, ...pts.map((v) => v + r.range(-2, 2)));
      }, walk = (x0, y0, x1, y1, wide, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 26), pts = []; for (let i = 0; i <= n; i++) pts.push(DA.lerp(x0, x1, i / n), DA.lerp(y0, y1, i / n)); line(pts, wide, c); }, ringOf = (x, y, a, wide, c) => { const pts = []; for (let i = 0; i <= 30; i++) pts.push(x + Math.cos((i / 30) * TAU) * a, y + Math.sin((i / 30) * TAU) * a); line(pts, wide, c); };
      g.fillStyle = 'rgba(80,220,110,0.24)'; g.fillRect(-w / 2, 0, w, 124);
      walk(-w / 2, 0, w / 2, 0, 12); walk(-w / 2, 0, -w / 2, 124, 6); walk(w / 2, 0, w / 2, 124, 6);
      DA.text(g, C.words.ours, 0, 106, { size: 5, align: 'center', color: P.chalk });
      oval(g, B.x, B.y, B.zone, B.zone, 'rgba(230,57,70,0.24)'); ringOf(B.x, B.y, B.zone, 10); ringOf(B.x, B.y, B.zone - 13, 4, '#ff9a8a');
      DA.text(g, C.words.theirs, B.x, B.y + B.zone + 30, { size: 3.8, align: 'center', color: P.chalk });
      g.globalAlpha = 0.5;
      for (let x = -w / 2; x < w / 2; x += 44) walk(x, -300, Math.min(w / 2, x + 24), -300, 5);
      ['1', '2', '3', '4', '5'].forEach((n, i) => { const y = -58 - i * 48; for (const s of i % 2 ? [-1, 1] : [0]) { const x = 222 + s * 25; line([x - 24, y - 23, x + 24, y - 23, x + 24, y + 23, x - 24, y + 23, x - 24, y - 23], 4); DA.text(g, n, x, y, { size: 2.8, align: 'center', color: P.chalk }); } }); // piko
      ringOf(-216, -400, 28, 4); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line([-216 + Math.cos(a) * 38, -400 + Math.sin(a) * 38, -216 + Math.cos(a) * 54, -400 + Math.sin(a) * 54], 4); } // a sun
      g.globalAlpha = 1;
      [[-w / 2 - 22, 14, 0.5, '#e63946'], [w / 2 + 22, 14, -0.6, '#3aa655'], [-w / 2 - 30, 52, 0.2, '#ff8c1a']].forEach(([x, y, a, c]) => tsinelas(g, x, y, a, c));
      stamp(g, bandila('#ffd23f'), -w / 2 + 34, 82, 1.05);
    });
    ctx.drawImage(court.c, -court.w / 2, 150 - court.h, court.w, court.h);
    if (play.demo || play.dead) return;
    const lit = p.flag ? 0.45 + 0.3 * Math.sin(T * 8) : p.home ? 0.2 + play.glow * 0.4 : 0.14; // home glows, brightest when you must get back to it
    ctx.globalAlpha = lit; ctx.fillStyle = P.good; ctx.fillRect(-w / 2, 0, w, 124); ctx.globalAlpha = Math.min(1, lit * 1.7); ctx.fillRect(-w / 2, -7, w, 14); ctx.globalAlpha = 1;
    if (p.flag) for (let i = 0; i < 3; i++) { const y = -96 + i * 26 + ((T * 40) % 26); ctx.globalAlpha = 0.8 - i * 0.2; shape(ctx, [-18, y - 14, 18, y - 14, 0, y], P.good, 3); ctx.globalAlpha = 1; }
  };

  /** Things in front of everyone: what the barkada is yelling. */
  Art.props = (ctx, play) => {
    const b = play.bubble, o = play.bubbleAt;
    if (!b || !o || play.dead) return;
    const w = DA.textWidth(b.str, 2.6) + 26, lim = C.field.w / 2 + 96 - w / 2, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
    ctx.save(); ctx.translate(DA.clamp(o.x, -lim, lim), o.y - 142); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, b.life * 5);
    rr(ctx, -w / 2, -19, w, 38, 12, '#ffffff', 3.5); DA.text(ctx, b.str, 0, 1, { size: 2.6, align: 'center', color: INK });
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
})(window.DA, window.AB);
