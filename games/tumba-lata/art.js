/* tumba-lata/art.js - the kanto, the cans, the slippers and the kids, all in code.
 * Same street style as Patintero. Anything detailed is painted ONCE into a cached
 * sheet and then stamped, so the whole street costs a few dozen draws per frame. */
(function (DA, TL) {
  'use strict';
  const C = TL.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink;
  const Art = (TL.Art = {});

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
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('tl-shade', 100, (g) => oval(g, 0, 0, 46, 18, 'rgba(50,30,30,0.32)')), x, y, k);
  /** One kid standing at x,y. Used by the title screen too. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };

  const lakad = (T, v, f = 9) => 'run' + (Math.floor(T * f * Math.min(1.5, 0.6 + v / 500)) % 2);
  Art.taya = (ctx, play, g, a) => {
    const p = play.player, x = DA.ix(g, a), y = DA.iy(g, a), T = play.real + g.phase, who = 't' + g.look, v = Math.hypot(g.vx, g.vy), left = p.x < g.x, up = g.vy < -60;
    if (g.glee > 0) return Art.kid(ctx, who, 'saya' + (Math.floor(T * 8) % 2), x, y, 1, { lift: Math.abs(Math.sin(T * 11)) * 16 });
    if (g.state === 'stack') { // arms full: safe to run
      const J = g.job, load = J.got && J.i < J.list.length;
      Art.kid(ctx, who, load ? 'saya0' : v > 40 ? lakad(T, v) : 'stand', x, y, 1, { back: up, lift: load ? Math.abs(Math.sin(T * 12)) * 5 : 0 });
      if (load) Art.can(ctx, J.list[J.i]);
      return;
    }
    if (g.state === 'recover') return Art.kid(ctx, who, 'asinta', x, y, 1, { flip: g.dir.x < 0 }); // off balance
    const lunge = g.state === 'lunge';
    if (play.up && play.state === 'fetch' && p.y < 0) { // how far they can reach
      const hot = lunge || g.state === 'wind', s = DA.sprite('tl-reach' + hot, 128, (c) => { c.fillStyle = hot ? 'rgba(230,57,70,0.42)' : 'rgba(230,57,70,0.2)'; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fill(); c.strokeStyle = hot ? '#ff5a4a' : 'rgba(255,255,255,0.75)'; c.lineWidth = 4; if (!hot) c.setLineDash([11, 9]); c.stroke(); });
      DA.drawSprite(ctx, s, x, y, (hot ? C.taya.lunge.reach : C.taya.reach) / 58);
    }
    Art.kid(ctx, who, lunge || g.state === 'wind' ? 'abot' : v > 60 ? lakad(T, v) : 'bantay0', x, y, lunge ? 1.08 : 1, { back: up && !lunge, flip: (lunge || g.state === 'wind') && left, lift: lunge ? 14 : 0 });
    if (g.state === 'wind') DA.text(ctx, '!', x, y - 128, { size: 5, align: 'center', color: P.alert, outline: true });
  };
  const PAMATO = () => DA.sprite('tl-pamato', 70, (g) => tsinelas(g, 0, 0, 0, '#2a9df4', 1.05));
  Art.pamatoGround = (ctx, play) => {
    const m = play.pamato, T = play.real;
    if (m.held || m.fly) return;
    const late = play.lateness(), s = DA.sprite('tl-hanap' + (late > 0.6), 128, (g) => { g.lineWidth = 6; g.strokeStyle = late > 0.6 ? P.alert : P.yellow; g.setLineDash([16, 9]); g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke(); });
    DA.drawSprite(ctx, s, m.x, m.y, 0.86 + Math.sin(T * 8) * 0.07, undefined, T * 1.6);
    DA.drawSprite(ctx, PAMATO(), m.x, m.y, 1, 1, m.rot || 0.001);
    if (play.up && late > 0.02) { ctx.strokeStyle = late > 0.6 ? P.alert : '#ffffff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(m.x, m.y, 60, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - late)); ctx.stroke(); } // time left before they keep it
  };
  Art.pamatoAir = (ctx, play) => {
    const m = play.pamato, T = play.real;
    if (m.fly) { shadow(ctx, m.x, m.y, 0.4); DA.drawSprite(ctx, PAMATO(), m.x, m.y - m.z, 1.25, 1.25, m.rot || 0.001); } else if (!m.held && !play.dead) { const y = m.y - 46 - Math.abs(Math.sin(T * 6)) * 12; shape(ctx, [m.x - 14, y - 16, m.x + 14, y - 16, m.x, y], P.yellow, 3); }
  };
  Art.runner = (ctx, play, p, a) => {
    const x = DA.ix(p, a), y = DA.iy(p, a), T = play.real, m = play.pamato, v = Math.hypot(p.vx, p.vy), back = play.state === 'aim' || p.throwing > 0 || p.vy < -40;
    DA.drawSprite(ctx, DA.sprite('tl-ako', 110, (g) => { g.lineWidth = 7; g.strokeStyle = P.yellow; g.beginPath(); g.ellipse(0, 0, 44, 24, 0, 0, TAU); g.stroke(); }), x, y, 0.9 + Math.sin(T * 6) * 0.05);
    if (play.state === 'fetch' && p.cool > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, 40, 22, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.cool / C.player.burstCool)); ctx.stroke(); } // takbo recharging
    if (play.dead || play.state === 'caught') {
      Art.kid(ctx, 'ako', 'huli', x, y);
      for (let i = 0; i < 3; i++) oval(ctx, x + Math.cos(T * 4 + i * 2.1) * 32, y - 116 + Math.sin(T * 4 + i * 2.1) * 9, 5, 5, P.yellow, 2);
      return;
    }
    const hand = (dx, dy, rot, k = 0.9) => { if (m.held) DA.drawSprite(ctx, PAMATO(), x + dx, y + dy, k, k, rot); };
    if (play.state === 'aim') { const pull = play.aim.on ? play.aim.pow : 0; Art.kid(ctx, 'ako', 'asinta', x, y, 1, { back }); return hand(38 + pull * 8, -86 + pull * 14, 0.5 + pull * 0.7); }
    if (p.throwing > 0) return Art.kid(ctx, 'ako', 'hagis', x, y, 1.05, { back, lift: 6 });
    if (p.burst > 0) for (const [d, al] of [[0.09, 0.16], [0.05, 0.3]]) { ctx.globalAlpha = al; stamp(ctx, kid('ako', lakad(T, v, 11), back), x - p.vx * d, y - p.vy * d + 5); ctx.globalAlpha = 1; }
    Art.kid(ctx, 'ako', v > 50 ? lakad(T, v, 11) : 'stand', x, y, 1, { back, lift: v > 50 ? Math.abs(Math.sin(T * 17)) * 6 : 0 });
    hand(p.vx < 0 ? -26 : 27, -58, Math.sin(T * 14) * 0.5 + 0.3, 0.8);
  };

  // ---- Cans -----------------------------------------------------------------------
  const lata = (look) => DA.sprite('lata' + look, 64, (g) => {
    const w = C.cans.w / 2, h = C.cans.h / 2, gold = look === 'ginto', [name, color] = gold ? ['GINTO', '#ffc21f'] : C.brands[look];
    rr(g, -w, -h, w * 2, h * 2, 5, gold ? '#ffe07a' : '#cfd8df', 3);
    g.fillStyle = color; g.fillRect(-w + 1.5, -h + 9, w * 2 - 3, h * 2 - 15);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-w + 4, -h + 6, 4, h * 2 - 11); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(w - 8, -h + 6, 6, h * 2 - 11);
    rr(g, -w + 3, -4, w * 2 - 6, 13, 2, '#fffdf2', 0); label(g, name, 0, 2.6, w * 2 - 9, 1.6, INK);
    oval(g, 0, -h + 2, w, 5.5, gold ? '#fff3b8' : '#eef3f6', 3); oval(g, 0, -h + 2, w - 6, 2.6, gold ? '#ffd95a' : '#b9c4cc');
  });
  Art.can = (ctx, c) => { if (c.z > 2) shadow(ctx, c.x, c.y, 0.34); DA.drawSprite(ctx, lata(c.look), c.x, c.y - c.z - (c.z || c.carried ? C.cans.h / 2 : 17), 1, 1, c.rot || 0.001); };
  Art.stack = (ctx, play) => {
    const b = play.base;
    if (play.cans.some((c) => c.up)) shadow(ctx, b.x, b.y + 2, 0.3 + play.rows * 0.2);
    for (const c of play.cans) if (c.up) { DA.drawSprite(ctx, lata(c.look), c.x, c.y - c.z - C.cans.h / 2, 1.04); if (c.look === 'ginto') DA.glow(ctx, c.x, c.y - c.z - C.cans.h / 2, 34 + Math.sin(play.real * 6) * 5, '#fff3a0', 0.6); }
    if (!play.up) { // how long the coast is clear
      const k = DA.clamp(play.win / play.winMax, 0, 1), w = 132, y = b.y + 34;
      rr(ctx, b.x - w / 2, y, w, 17, 8, 'rgba(40,20,14,0.85)', 3); if (k > 0.02) rr(ctx, b.x - w / 2 + 3, y + 3, (w - 6) * k, 11, 5, k > 0.4 ? '#7dff8a' : k > 0.2 ? P.yellow : P.alert, 0);
    }
  };

  /** Pull-back aiming: the arc, the landing spot and a power bar. */
  Art.aim = (ctx, play) => {
    const a = play.aim, p = play.player, T = play.real;
    if (!a.on) { // hint: drag down
      const y = p.y + 30 + ((T * 0.9) % 1) * 34; ctx.globalAlpha = 0.85; shape(ctx, [p.x - 16, y - 14, p.x + 16, y - 14, p.x, y + 6], P.yellow, 3); ctx.globalAlpha = 1; return;
    }
    const show = C.throw.show(play.h), n = 16, dot = DA.sprite('tl-dot', 24, (g) => oval(g, 0, 0, 8, 8, '#ffffff', 3)), off = (T * 2.5) % 1;
    for (let i = 1; i <= n; i++) { const k = (i - 1 + off) / n; if (k > show || k < 0.05) continue; const q = play.arc(k); DA.drawSprite(ctx, dot, q.x, q.y - q.z, 1.05 - k * 0.45); }
    if (show > 0.96) { const e = play.arc(1); DA.drawSprite(ctx, DA.sprite('tl-target', 100, (g) => { g.lineWidth = 7; g.strokeStyle = P.red; g.beginPath(); g.ellipse(0, 0, 38, 20, 0, 0, TAU); g.stroke(); oval(g, 0, 0, 9, 5, P.red); }), e.x, e.y, 0.95 + Math.sin(T * 9) * 0.06); }
    const y = p.y - 104, w = 104; ctx.save(); ctx.translate(p.x - 74, p.y - 4); // power, filling upwards beside you
    rr(ctx, -11, -w, 22, w, 8, 'rgba(40,20,14,0.85)', 3); const f = (w - 8) * DA.clamp(a.pow, 0, 1); if (f > 3) rr(ctx, -7, -4 - f, 14, f, 4, a.pow < 0.4 ? '#7dff8a' : a.pow < 0.75 ? P.yellow : P.orange, 0); ctx.restore();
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
  const gradient = () => DA.sprite('tl-sky', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, '#2f9df0'); l.addColorStop(1, '#cdf0ff'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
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
      stamp(ctx, bahay(2), -900, far, 1); stamp(ctx, tindahan(), -545, far, 1); stamp(ctx, bahay(0), -190, far, 1); stamp(ctx, bahay(3), 176, far, 1); stamp(ctx, tindahan(), 545, far, 1); stamp(ctx, bahay(1), 905, far, 1);
      stamp(ctx, poste(), 372, far + 10, 1);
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

  // Chalk on the street: the safe line, the can circle and the games already drawn there
  let court = null;
  Art.court = (ctx, play) => {
    const w = C.field.w, far = C.field.far;
    if (!court) court = paint(w + 130, -far + 190, 1.4, (g) => {
      g.translate(0, -150); // so y matches the world again
      const r = new DA.RNG('tisa'), line = (pts, wide) => { // several wobbly passes look like real chalk
        for (let pass = 0; pass < 3; pass++) seg(g, pass ? 'rgba(255,253,242,0.6)' : P.chalk, pass ? wide * 0.6 : wide, ...pts.map((v) => v + r.range(-2, 2)));
      }, walk = (x0, y0, x1, y1, wide) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 26), pts = []; for (let i = 0; i <= n; i++) pts.push(DA.lerp(x0, x1, i / n), DA.lerp(y0, y1, i / n)); line(pts, wide); }, ringOf = (x, y, a, b, wide) => { const pts = []; for (let i = 0; i <= 24; i++) pts.push(x + Math.cos((i / 24) * TAU) * a, y + Math.sin((i / 24) * TAU) * b); line(pts, wide); };
      g.fillStyle = 'rgba(125,255,138,0.16)'; g.fillRect(-w / 2, 0, w, 124);
      walk(-w / 2, 0, w / 2, 0, 12); walk(-w / 2, 0, -w / 2, 124, 6); walk(w / 2, 0, w / 2, 124, 6);
      g.globalAlpha = 0.85; DA.text(g, C.words.home, 0, 106, { size: 5, align: 'center', color: P.chalk }); g.globalAlpha = 0.5;
      ['1', '2', '3', '4', '5'].forEach((n, i) => { const y = -120 - i * 52; for (const s of i % 2 ? [-1, 1] : [0]) { const x = -212 + s * 27; line([x - 26, y - 25, x + 26, y - 25, x + 26, y + 25, x - 26, y + 25, x - 26, y - 25], 4); DA.text(g, n, x, y, { size: 3, align: 'center', color: P.chalk }); } }); // piko
      ringOf(214, -250, 30, 30, 4); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line([214 + Math.cos(a) * 40, -250 + Math.sin(a) * 40, 214 + Math.cos(a) * 56, -250 + Math.sin(a) * 56], 4); } // a sun
      g.globalAlpha = 1;
      [[-w / 2 - 22, 14, 0.5, '#e63946'], [w / 2 + 22, 14, -0.6, '#3aa655'], [-w / 2 - 30, 52, 0.2, '#ff8c1a']].forEach(([x, y, a, c]) => tsinelas(g, x, y, a, c));
    });
    ctx.drawImage(court.c, -court.w / 2, 150 - court.h, court.w, court.h);
    const b = play.base; DA.drawSprite(ctx, DA.sprite('tl-bilog', 260, (g) => { for (let q = 0; q < 3; q++) { g.strokeStyle = q ? 'rgba(255,253,242,0.6)' : P.chalk; g.lineWidth = q ? 4 : 7; g.beginPath(); g.ellipse(q - 1, 1 - q, 118 + q, 68 - q, 0, 0, TAU); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill(); }), b.x, b.y + 4);
    if (play.state === 'fetch' && !play.demo && !play.dead) { ctx.globalAlpha = 0.35 + 0.25 * Math.sin(play.real * 7); ctx.fillStyle = '#7dff8a'; ctx.fillRect(-w / 2, -7, w, 14); ctx.globalAlpha = 1; } // home is that way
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
})(window.DA, window.TL);
