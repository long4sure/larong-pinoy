/* holen/art.js - the dirt lot, the marbles and the kids, all in code.
 * Same street world as Patintero and Tumba Lata. The ring is seen straight from above, so
 * what you see is exactly what the physics does. Anything detailed is painted ONCE into a
 * cached sheet and then stamped. */
(function (DA, HL) {
  'use strict';
  const C = HL.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (HL.Art = {});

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
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('hl-shade', 100, (g) => oval(g, 0, 0, 46, 18, 'rgba(50,30,30,0.32)')), x, y, k);
  /** One kid standing at x,y. Used by the title screen too. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };

  // ---- Marbles ------------------------------------------------------------------
  /** Glass with a swirl inside. The swirl turns as it rolls; the shine on top stays put. */
  const glass = (look) => DA.sprite('holen' + look, 72, (g) => {
    const [c, s1, s2] = look === 'ginto' ? ['#ffc21f', '#fff6c8', '#b8720a'] : look === 'pamato' ? ['#f4f1e6', '#e63946', '#2a7de0'] : C.marbles[look];
    oval(g, 0, 0, 30, 30, INK); g.save(); g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.clip();
    g.fillStyle = c; g.fillRect(-30, -30, 60, 60);
    for (const [col, w, o] of [[s2, 6, 10], [s1, 13, 0], [s2, 4, -11]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-26, o - 9); g.bezierCurveTo(-8, o - 24, 6, o + 22, 27, o + 6); g.stroke(); }
    g.restore();
  });
  const shine = () => DA.sprite('hl-kinang', 72, (g) => {
    const v = g.createRadialGradient(-8, -10, 6, 0, 0, 27); v.addColorStop(0, 'rgba(255,255,255,0.35)'); v.addColorStop(0.55, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(30,10,40,0.42)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill();
    g.save(); g.rotate(-0.7); oval(g, 0, -15, 10, 5.5, 'rgba(255,255,255,0.95)'); g.restore(); oval(g, 13, 13, 4, 3, 'rgba(255,255,255,0.65)');
  });
  const anino = () => DA.sprite('hl-anino', 72, (g) => { const v = g.createRadialGradient(0, 0, 8, 0, 0, 32); v.addColorStop(0, 'rgba(50,25,10,0.6)'); v.addColorStop(1, 'rgba(50,25,10,0)'); g.fillStyle = v; g.fillRect(-36, -36, 72, 72); });
  /** One marble of radius r. */
  Art.holen = (ctx, look, x, y, r, rot = 0) => { const k = r / 27.5; DA.drawSprite(ctx, anino(), x + r * 0.3, y + r * 0.42, k * 1.05); DA.drawSprite(ctx, glass(look), x, y, k, k, rot || 0.001); DA.drawSprite(ctx, shine(), x, y, k); };
  Art.marbles = (ctx, play, a) => {
    const fall = DA.ease.outCubic(1 - play.drop / 0.35), T = play.real; ctx.lineCap = 'round';
    for (const b of play.lot.list) {
      if (b.fade <= 0) continue;
      const x = DA.ix(b, a), y = DA.iy(b, a), v = b.orbit ? 0 : Math.hypot(b.vx, b.vy);
      if (v > 130) { // streak
        const n = Math.min(0.075, 0.03 + v / 26000), col = b.pam ? '#fffbe6' : b.gold ? '#ffe07a' : C.marbles[b.look][0];
        for (const [w, l, al] of [[1.5, 1, 0.24], [0.9, 0.7, 0.4]]) { ctx.globalAlpha = al * b.fade; ctx.strokeStyle = col; ctx.lineWidth = b.r * w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - b.vx * n * l, y - b.vy * n * l); ctx.stroke(); }
      }
      ctx.globalAlpha = b.fade * (b.pam ? 1 : Math.min(1, fall * 1.5));
      if (b.gold && !b.out) DA.glow(ctx, x, y, b.r * 2 + Math.sin(T * 6) * 4, '#fff3a0', 0.7);
      Art.holen(ctx, b.look, x, y - (b.pam ? 0 : (1 - fall) * 40), b.r * (b.pam ? 1 : 1 + (1 - fall) * 0.4), b.rot);
      ctx.globalAlpha = 1;
    }
  };

  // ---- You: crouched behind the line, thumb cocked ------------------------------------
  /** A fist seen from above, pointing up. cock = how far the thumb is pulled back (0..1). */
  const kamao = (ctx, x, y, rot, cock, snap) => {
    const skin = KIDS.ako[2];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(0.88, 0.88);
    for (const [fx, fy] of [[31, 0], [28, 13], [20, 24]]) oval(ctx, fx, fy, 11, 9, skin, 3); // knuckles
    rr(ctx, -8, 5, 34, 36, 13, skin, 3.5);
    limb(ctx, skin, 11, 12, 6, 25, -15, 8, -27); // the finger it rests on
    const ty = snap > 0 ? -24 * snap : 8 + cock * 13; limb(ctx, skin, 12, -2, 32, -15, 18 + cock * 5, -2, ty); oval(ctx, -2, ty - 1, 4.5, 3.6, '#f3cfa8'); // thumb and nail
    ctx.restore();
  };
  Art.tirador = (ctx, play) => {
    const T = play.real, me = play.me, a = play.aim, x = play.standX, aim = play.state === 'aim', pull = aim && a.on ? a.pow : 0, ang = aim ? (a.on ? play.angle() : 0) : play.shotAng || 0;
    if (play.dead) { Art.kid(ctx, 'ako', 'huli', x + 14, 132, 1.25); for (let i = 0; i < 3; i++) oval(ctx, x + 14 + Math.cos(T * 4 + i * 2.1) * 38, -14 + Math.sin(T * 4 + i * 2.1) * 9, 5, 5, P.yellow, 2); return; }
    const glad = !aim && play.cheer > 0.5 && play.outs > 0, back = 13 + pull * 15, hx = x - Math.sin(ang) * back, hy = Math.cos(ang) * back;
    shadow(ctx, x + 46, 146, 1); stamp(ctx, kid('ako', glad ? 'saya0' : 'pitik', true), x + 56 + pull * 6, 158 + pull * 5, 1.3, false, glad ? 1 : 0.92); // from behind
    if (glad) return;
    limb(ctx, KIDS.ako[2], 14, x + 37 + pull * 6, 91 + pull * 5, x + 24 + pull * 4, 74 + pull * 6, hx + 9, hy + 42); // shoulder, elbow, wrist
    kamao(ctx, hx, hy + 12, ang * 0.9, pull, play.snap);
    if (aim) { // time left to shoot
      const late = play.lateness(); if (late > 0.3) { ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(me.x, me.y, 36, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - late)); ctx.stroke(); ctx.strokeStyle = late > 0.7 ? P.alert : '#ffffff'; ctx.lineWidth = 5; ctx.stroke(); }
    }
  };
  /** Pull-back aiming: the path, where the first marble will go, and a power bar. */
  Art.aim = (ctx, play) => {
    const a = play.aim, me = play.me, T = play.real;
    if (!a.on) { // hint: drag down
      const y = me.y + 50 + ((T * 0.9) % 1) * 30, x = me.x - 74; ctx.globalAlpha = 0.9; shape(ctx, [x - 16, y - 14, x + 16, y - 14, x, y + 6], P.yellow, 3); ctx.globalAlpha = 1; return;
    }
    const q = HL.Physics.path(play.lot, play.angle(), a.pow), show = C.flick.show(play.heat), n = q.pts.length / 2, dot = DA.sprite('hl-dot', 24, (g) => oval(g, 0, 0, 7, 7, '#ffffff', 3));
    let run = -((T * 60) % 26), all = 0; for (let i = 1; i < n; i++) all += Math.hypot(q.pts[i * 2] - q.pts[i * 2 - 2], q.pts[i * 2 + 1] - q.pts[i * 2 - 1]);
    for (let i = 1, gone = 0; i < n && gone < all * show; i++) { // evenly spaced dots, marching forwards
      const x0 = q.pts[i * 2 - 2], y0 = q.pts[i * 2 - 1], dx = q.pts[i * 2] - x0, dy = q.pts[i * 2 + 1] - y0, d = Math.hypot(dx, dy) || 1;
      for (run += d; run >= 26;) { run -= 26; const k = 1 - run / d; if (gone + d * k > 30) DA.drawSprite(ctx, dot, x0 + dx * DA.clamp(k, 0, 1), y0 + dy * DA.clamp(k, 0, 1), 1); }
      gone += d;
    }
    if (q.hit && show > 0.6) { // ghost of the pamato, and an arrow for the one it hits
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(q.x, q.y, me.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const dx = q.hit.x - q.x, dy = q.hit.y - q.y, d = Math.hypot(dx, dy) || 1, L = q.hit.r + 14 + 46 * a.pow, ux = dx / d, uy = dy / d, ex = q.hit.x + ux * L, ey = q.hit.y + uy * L;
      seg(ctx, INK, 10, q.hit.x, q.hit.y, ex, ey); seg(ctx, P.yellow, 5.5, q.hit.x, q.hit.y, ex, ey); shape(ctx, [ex + ux * 15, ey + uy * 15, ex - uy * 11, ey + ux * 11, ex + uy * 11, ey - ux * 11], P.yellow, 3);
    }
    const w = 118, x = me.x - 66; rr(ctx, x - 13, 66 - w, 26, w, 9, 'rgba(40,20,14,0.88)', a.pow > 0.97 ? 5 : 3); // power, filling upwards beside you
    const f = (w - 8) * DA.clamp(a.pow, 0, 1); if (f > 3) rr(ctx, x - 9, 62 - f, 18, f, 5, a.pow < 0.4 ? P.good : a.pow < 0.75 ? P.yellow : P.orange, 0);
  };

  // ---- Barkada round the ring ------------------------------------------------------
  const LUGAR = [[-222, -548], [-118, -574], [118, -574], [222, -548], [-256, -96], [256, -96]];
  Art.barkada = (ctx, play, near) => {
    const T = play.real;
    LUGAR.forEach(([x, y], i) => {
      if (i > 3 !== near) return;
      const loud = play.cheer > 0.15 || (play.bubble && play.bubble.who === i), hop = Math.abs(Math.sin(T * (loud ? 9 : 3) + i * 1.3));
      Art.kid(ctx, 'f' + i, play.hurt > 0.35 ? 'huli' : loud ? 'saya' + (Math.floor(T * 7 + i) % 2) : 'stand', x, y, 0.95, { lift: hop * (loud ? 18 : 3) });
      if (play.bubble && play.bubble.who === i) play.bubbleAt = { x, y };
    });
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

  const lupa = () => sheet('lupa', 420, 420, (g) => { // packed dirt, swept every morning
    g.translate(-210, -420); g.fillStyle = '#c99b69'; g.fillRect(0, 0, 420, 420);
    const r = new DA.RNG('lupa');
    for (let i = 0; i < 26; i++) { const x = r.range(50, 370), y = r.range(40, 380); oval(g, x, y, r.range(20, 48), r.range(12, 26), r.chance(0.5) ? 'rgba(255,226,170,0.13)' : 'rgba(120,70,30,0.08)'); }
    for (let i = 0; i < 300; i++) { g.fillStyle = r.chance(0.45) ? 'rgba(255,236,196,0.4)' : 'rgba(110,66,34,0.26)'; g.fillRect(r.range(4, 412), r.range(4, 412), r.range(2, 6), r.range(2, 4)); }
    for (let i = 0; i < 9; i++) { const x = r.range(16, 404), y = r.range(16, 404); oval(g, x, y, r.range(4, 8), r.range(3, 6), '#a98a6c', 1.5); } // pebbles
  }, 1.2);
  const damo = () => sheet('damo', 60, 40, (g) => { for (let i = 0; i < 7; i++) { const x = -20 + i * 6.6, t = (i - 3) * 3.4; seg(g, INK, 6, x, -3, x + t, -22 - (i % 3) * 6); } for (let i = 0; i < 7; i++) { const x = -20 + i * 6.6, t = (i - 3) * 3.4; seg(g, i % 2 ? '#6fb85a' : '#4f9b4a', 3.4, x, -3, x + t, -22 - (i % 3) * 6); } });
  const gradient = () => DA.sprite('hl-sky', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, '#2f9df0'); l.addColorStop(1, '#cdf0ff'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
  const ulap = () => sheet('ulap', 240, 100, (g) => { for (const [x, y, r] of [[-66, -30, 28], [-28, -48, 38], [24, -44, 42], [68, -30, 28]]) oval(g, x, y, r, r, '#ffffff'); g.fillStyle = '#ffffff'; g.fillRect(-70, -32, 142, 30); }, 1);

  Art.lot = (ctx, play, rect) => {
    const { x, y, w, h } = rect, far = C.field.far - 34, edge = C.field.w / 2 + 82, T = play.real;
    if (DA.scenery.draw(ctx, C.scene, { rect, foot: far, t: T, w: 2200, h: 640, edge, near: 170 - far })) return;
    // Sky and the row of houses at the end of the street
    if (y < far) {
      ctx.drawImage(gradient().canvas, x, far - 560, w, 560); if (y < far - 560) { ctx.fillStyle = '#2f9df0'; ctx.fillRect(x, y, w, far - 559 - y); }
      for (let i = 0; i < 4; i++) stamp(ctx, ulap(), ((i * 430 + T * 9) % 1900) - 950, far - 330 - (i % 2) * 70, 0.9);
      stamp(ctx, puno(), -500, far - 26, 1.1); stamp(ctx, puno(), -8, far - 60, 1.1); stamp(ctx, puno(), 660, far - 20, 1.2);
    }
    const s = lupa(), y0 = Math.max(far, y);
    for (let gy = Math.floor(y0 / 420) * 420; gy < y + h; gy += 420) for (let gx = Math.floor(x / 420) * 420; gx < x + w; gx += 420) ctx.drawImage(s.c, gx, gy, 421, 421);
    if (y < far) {
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(x, far - 26, w, 44); ctx.fillStyle = 'rgba(80,60,50,0.4)'; ctx.fillRect(x, far + 18, w, 7);
      stamp(ctx, bahay(0), -906, far, 1); stamp(ctx, bahay(3), -540, far, 1); stamp(ctx, bahay(1), -182, far, 1); stamp(ctx, tindahan(), 184, far, 1); stamp(ctx, bahay(2), 548, far, 1); stamp(ctx, bahay(3), 910, far, 1);
      stamp(ctx, poste(), -2, far + 10, 1);
    }
    // Both sides: gutter, sidewalk, and life going on
    for (const d of [-1, 1]) {
      const a = d < 0 ? x : edge, b = d < 0 ? -edge : x + w;
      if (b <= a) continue;
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(a, y0, b - a, y + h - y0);
      ctx.fillStyle = 'rgba(80,60,50,0.4)'; ctx.fillRect(d < 0 ? -edge : edge - 8, y0, 8, y + h - y0);
      const g0 = edge + 96; if (d < 0 ? x < -g0 : x + w > g0) { ctx.fillStyle = '#8fc26a'; if (d < 0) ctx.fillRect(x, y0, -g0 - x, y + h - y0); else ctx.fillRect(g0, y0, x + w - g0, y + h - y0); }
      const S = -C.field.far;
      if (d < 0) { stamp(ctx, ringBball(), -edge - 60, -S * 0.66, 1.15); stamp(ctx, tindahan(), -edge - 330, -S * 0.34, 1); stamp(ctx, puno(), -edge - 200, 90, 1); } else { stamp(ctx, puno(), edge + 190, -S * 0.6, 1); stamp(ctx, trike(), edge + 170, -S * 0.22, 1.15); stamp(ctx, bahay(1), edge + 400, 70, 1); }
    }
    // Banderitas over the far end, gently swinging
    const n = Math.ceil(w / 64) + 1, x0 = Math.floor(x / 64) * 64, by = far - 128;
    if (y < by + 40) for (let i = 0; i < n; i++) { const bx = x0 + i * 64, k = Math.round(bx / 64), col = [P.red, P.yellow, P.blue, P.green, P.pink][((k % 5) + 5) % 5], sag = 20 * Math.sin(((k & 7) / 8) * Math.PI) + Math.sin(T * 2 + k) * 3; stamp(ctx, sheet('band' + col, 64, 40, (g) => { seg(g, '#ffffff', 3, -32, -36, 32, -36); shape(g, [-20, -36, 20, -36, 0, -4], col, 2.5); }), bx, by + sag + 40); }
  };

  // What is drawn in the dirt: your line, an old piko, and life around it. The ring itself is redrawn as it shrinks.
  let guhit = null;
  Art.ring = (ctx, play) => {
    const w = C.field.w + 90, lot = play.lot, T = play.real, y = C.ring.y;
    if (!guhit) guhit = paint(w, 880, 1.4, (g) => {
      g.translate(0, -250); // so y matches the world again
      const r = new DA.RNG('tisa'), line = (pts, wide) => { for (let q = 0; q < 3; q++) seg(g, q ? 'rgba(255,253,242,0.6)' : P.chalk, q ? wide * 0.6 : wide, ...pts.map((v) => v + r.range(-2, 2))); };
      const pts = []; for (let x = -200; x <= 200; x += 25) pts.push(x, 30); line(pts, 8);
      g.globalAlpha = 0.7; DA.text(g, C.words.line, -112, 56, { size: 2.6, align: 'center', color: P.chalk });
      g.globalAlpha = 0.45; ['1', '2', '3', '4'].forEach((n, i) => { const px = -264 + i * 46; line([px - 22, 178, px + 22, 178, px + 22, 222, px - 22, 222, px - 22, 178], 4); DA.text(g, n, px, 200, { size: 2.8, align: 'center', color: P.chalk }); }); g.globalAlpha = 1; // piko
      for (const [x, y2, k] of [[-284, -470, 0.9], [286, -500, 0.8], [-280, -250, 0.7], [288, -300, 0.9], [-286, 130, 0.9], [268, 214, 1], [-150, 236, 0.7]]) stamp(g, damo(), x, y2, k);
      [[-258, 44, 0.5, '#e63946'], [-232, 58, 0.9, '#e63946'], [252, 12, -0.6, '#3aa655']].forEach(([x, y2, q, c]) => tsinelas(g, x, y2, q, c, 0.95)); // shoes off, this is serious
      stamp(g, aso(), 214, 132, 1.25);
    });
    ctx.drawImage(guhit.c, -guhit.w / 2, 250 - guhit.h, guhit.w, guhit.h);
    const R = lot.ring, key = Math.round(R), s = DA.sprite('hl-bilog' + key, 420, (g) => { // scratched with a stick, then chalked
      oval(g, 0, 0, key, key, 'rgba(255,238,200,0.2)'); g.strokeStyle = 'rgba(96,54,24,0.5)'; g.lineWidth = 17; g.beginPath(); g.arc(0, 2, key, 0, TAU); g.stroke();
      const r = new DA.RNG('bilog' + key); for (let q = 0; q < 3; q++) { const pts = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, d = key + r.range(-1.8, 1.8); pts.push(Math.cos(a) * d, Math.sin(a) * d); } seg(g, q ? 'rgba(255,253,242,0.6)' : P.chalk, q ? 5 : 8, ...pts); }
      seg(g, 'rgba(255,253,242,0.45)', 4, -8, 0, 8, 0); seg(g, 'rgba(255,253,242,0.45)', 4, 0, -8, 0, 8);
    });
    DA.drawSprite(ctx, s, 0, y);
    if (play.near.edge && play.state === 'roll') { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T * 26); ctx.strokeStyle = P.alert; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, y, R, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    if (lot.slope.x) { // chevrons run downhill
      const d = Math.sign(lot.slope.x), k = (T * 0.8) % 1; for (let r = -1; r <= 1; r++) for (let i = -2; i <= 2; i++) { const x = (i + k * d) * 74, q = y + r * 88; if (Math.hypot(x, q - y) > R - 22) continue; ctx.globalAlpha = 0.42; seg(ctx, '#8a4f22', 8, x - d * 9, q - 14, x + d * 7, q, x - d * 9, q + 14); } ctx.globalAlpha = 1;
    }
    if (lot.spin && lot.list.some((b) => b.orbit)) { // curved arrows: they are turning
      const d = Math.sign(lot.spin), a0 = play.real * lot.spin; ctx.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { const a = a0 + (i * TAU) / 3, e = a + d * 0.62, q = R - 13; ctx.strokeStyle = '#8a4f22'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, y, q, a, e, d < 0); ctx.stroke(); const x1 = Math.cos(e) * q, y1 = y + Math.sin(e) * q, tx = -Math.sin(e) * d, ty = Math.cos(e) * d; shape(ctx, [x1 + tx * 17, y1 + ty * 17, x1 - ty * 11, y1 + tx * 11, x1 + ty * 11, y1 - tx * 11], '#8a4f22', 0); } ctx.globalAlpha = 1;
    }
  };

  /** Things in front of everyone: what the barkada is yelling. */
  Art.props = (ctx, play) => {
    const b = play.bubble, o = play.bubbleAt;
    if (!b || !o || play.dead) return;
    const w = DA.textWidth(b.str, 2.6) + 26, lim = C.field.w / 2 + 44 - w / 2, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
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
})(window.DA, window.HL);
