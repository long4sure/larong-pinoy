/* trompo/art.js - the plaza floor, the bilog, the tops and the kids, all in code.
 * Same street world as Holen. The floor leans back a little: a spot x,y in the physics is drawn at
 * x, y * C.view.squash, and tops stand up from there. Anything detailed is painted ONCE into a
 * cached sheet and then stamped. */
(function (DA, TR) {
  'use strict';
  const C = TR.CONFIG, P = C.palette, TAU = DA.TAU, INK = P.ink, SQ = C.view.squash;
  const Art = (TR.Art = {});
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
  const shadow = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('tr-shade', 100, (g) => oval(g, 0, 0, 46, 18, 'rgba(50,30,30,0.32)')), x, y, k);
  /** One kid standing at x,y. Used by the title screen too. */
  Art.kid = (ctx, who, pose, x, y, k = 1, { back = false, flip = false, lift = 0 } = {}) => { shadow(ctx, x, y, 0.62 * k * (1 - lift * 0.008)); stamp(ctx, kid(who, pose, back), x, y + 5 * k - lift * k, k, flip); };

  // ---- Tops -------------------------------------------------------------------
  // paint of each top: body, stripe, second stripe
  const PINTA = { ako: ['#e63946', '#ffd23f', '#ffffff'], k0: ['#2a7de0', '#ffffff', '#ffd23f'], k1: ['#3aa655', '#ffd23f', '#ffffff'], k2: ['#8a4fd0', '#ff86bd', '#ffffff'], k3: ['#8a5a34', '#fff0c4', '#5cc8ff'], k4: ['#1f9e9a', '#ffffff', '#ff8c1a'], k5: ['#ff6fae', '#ffffff', '#8a4fd0'], bigat: ['#5a6474', '#aeb8c6', '#e63946'], ginto: ['#ffc21f', '#fff6c8', '#b8720a'] };
  Art.color = (look) => PINTA[look][0];
  /** Wooden cone, belly and nail for a top of radius 40, tip of the nail at 0,0. Bands go all the way round, so it needs no turning. */
  const katawan = (look) => sheet('katawan' + look, 110, 100, (g) => {
    const [c, s1] = PINTA[look], dark = DA.mix(c, '#2a1a14', 0.35);
    seg(g, INK, 9, 0, -3, 0, -18); seg(g, '#d5dbe2', 4, 0, -3, 0, -18); // pako
    const cone = () => { g.beginPath(); g.moveTo(-40, -52); g.bezierCurveTo(-39, -30, -14, -24, -7, -13); g.lineTo(7, -13); g.bezierCurveTo(14, -24, 39, -30, 40, -52); g.closePath(); };
    cone(); g.fillStyle = c; g.fill(); g.save(); g.clip();
    g.strokeStyle = s1; g.lineWidth = 7; g.beginPath(); g.ellipse(0, -48, 38, 17, 0, 0, Math.PI); g.stroke();
    g.strokeStyle = dark; g.lineWidth = 3; for (const [y, a] of [[-37, 26], [-30, 17], [-24, 12]]) { g.beginPath(); g.ellipse(0, y, a, a * 0.4, 0, 0, Math.PI); g.stroke(); } // grooves for the string
    g.fillStyle = 'rgba(40,14,20,0.28)'; g.fillRect(12, -60, 40, 60); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(-32, -60, 12, 60); g.restore();
    cone(); ink(g, 4);
  }, 1.8);
  /** The face seen from above: sharp for a slow top, smeared into rings for a fast one. */
  const mukha = (look, fast) => DA.sprite('tr-mukha' + look + fast, 96, (g) => {
    const [c, s1, s2] = PINTA[look]; oval(g, 0, 0, 42, 42, INK); oval(g, 0, 0, 38.5, 38.5, c);
    if (fast) for (const [r, col, w, a] of [[31, s1, 9, 0.75], [20, s2, 5, 0.6], [11, s1, 5, 0.6]]) { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.globalAlpha = 1; } else for (let i = 0; i < 4; i++) { // pinwheel
      const a = (i * TAU) / 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 22, Math.sin(a) * 22, Math.cos(a + 0.55) * 37, Math.sin(a + 0.55) * 37); g.arc(0, 0, 37, a + 0.55, a + 1.25); g.quadraticCurveTo(Math.cos(a + 0.75) * 20, Math.sin(a + 0.75) * 20, 0, 0); g.fillStyle = i % 2 ? s2 : s1; g.fill();
    }
    oval(g, 0, 0, 8, 8, '#e2b277', 3);
  });
  const kislap = () => DA.sprite('tr-kislap', 96, (g) => { for (const [a, w, al] of [[0, 0.62, 0.6], [Math.PI, 0.42, 0.4], [2.1, 0.16, 0.35]]) { g.fillStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.arc(0, 0, 37, a, a + w); g.arc(0, 0, 13, a + w, a, true); g.fill(); } });
  const lilim = () => DA.sprite('tr-lilim', 96, (g) => { const v = g.createRadialGradient(0, 0, 10, 0, 0, 44); v.addColorStop(0, 'rgba(50,20,14,0.6)'); v.addColorStop(1, 'rgba(50,20,14,0)'); g.fillStyle = v; g.fillRect(-48, -48, 96, 96); });
  /** One top with its nail on x,y. tilt leans it over, spin 0..1 smears the paint. */
  Art.trompo = (ctx, look, x, y, r, { rot = 0, spin = 0, tilt = 0, lift = 0, hot = 0, shade = true } = {}) => {
    const k = r / 40;
    if (shade) DA.drawSprite(ctx, lilim(), x + r * 0.2 + lift * 0.1, y + 2, k * 1.15 * (1 - lift * 0.0015), k * 0.62 * (1 - lift * 0.0015));
    ctx.save(); ctx.translate(x, y - lift); if (tilt) ctx.rotate(tilt); ctx.scale(k, k);
    stamp(ctx, katawan(look), 0, 0);
    ctx.translate(0, -54); ctx.scale(1, 0.66);
    const fast = DA.clamp((spin - 0.12) * 2.4, 0, 1);
    if (fast < 1) DA.drawSprite(ctx, mukha(look, 0), 0, 0, 1, 1, rot || 0.001);
    if (fast > 0) { ctx.globalAlpha *= fast; DA.drawSprite(ctx, mukha(look, 1), 0, 0); DA.drawSprite(ctx, kislap(), 0, 0, 1, 1, rot * 0.55 || 0.001); }
    if (hot > 0.05) { ctx.globalAlpha = Math.min(0.75, hot); oval(ctx, 0, 0, 40, 40, '#ffffff'); }
    ctx.restore();
  };
  Art.tops = (ctx, play, a) => {
    const list = play.sorted = (play.sorted || []); list.length = 0;
    for (const b of play.arena.list) if (!(b.me && play.state === 'wind') && !(b.me && play.demo)) list.push(b);
    for (const c of play.arena.cans) list.push(c);
    list.sort((p, q) => p.y - q.y); ctx.lineCap = 'round';
    for (const b of list) {
      if (b.jolt !== undefined) { lata(ctx, play, b); continue; }
      if (b.fade <= 0) continue;
      const x = DA.ix(b, a), y = DA.iy(b, a) * SQ, v = Math.hypot(b.vx, b.vy), s = b.spin / 100, flying = b.me && play.state === 'fly';
      let lift = 0; if (flying) lift = Math.sin(Math.min(1, play.flown / C.launch.fly) * Math.PI) * 120 + 40 * (1 - play.flown / C.launch.fly); else if (b.air > 0) lift = (b.air / b.fall) ** 1.5 * 520;
      if (v > 150 && !b.air) { // streak on the floor
        const n = Math.min(0.13, 0.03 + v / 6500); for (const [w, l, al] of [[1.35, 1, 0.2], [0.8, 0.7, 0.34]]) { ctx.globalAlpha = al * b.fade; ctx.strokeStyle = b.me ? '#fff6c8' : PINTA[b.look][0]; ctx.lineWidth = b.r * w; ctx.beginPath(); ctx.moveTo(x, y - b.r * 0.6); ctx.lineTo(x - b.vx * n * l, y - b.r * 0.6 - b.vy * SQ * n * l); ctx.stroke(); }
      }
      ctx.globalAlpha = b.fade;
      if (b.me && !b.out && !b.down && !flying) sikat(ctx, play, b, x, y);
      if (b.kind === 'ginto') DA.glow(ctx, x, y - b.r, b.r * 2.1 + Math.sin(play.real * 6) * 4, '#fff3a0', 0.6 * b.fade);
      ctx.globalAlpha = b.air > 0 && !b.me ? DA.clamp(1.4 - b.air / b.fall, 0, 1) : b.fade;
      const off = b.out || b.down ? Math.min(1, b.tumble * 3) * 1.35 * (b.x < 0 ? -1 : 1) : 0; // falls on its side
      const hop = b.out ? Math.abs(Math.sin(b.tumble * 9)) * 34 * Math.max(0, 1 - b.tumble) : 0;
      Art.trompo(ctx, b.look, x, y, b.r, { rot: b.rot, spin: b.out || b.down ? s * Math.max(0, 1 - b.tumble) : s, tilt: off || Math.sin(b.sway) * b.lean + DA.clamp(b.vx / 1500, -0.22, 0.22), lift: lift + hop, hot: b.hot * 0.8 });
      ctx.globalAlpha = 1;
    }
  };
  /** Under your top: a white ring that says "this one is yours", with the spin left around it. */
  const sikat = (ctx, play, b, x, y) => {
    const T = play.real, s = b.spin / 100, low = b.spin < C.low, R = b.r + 15;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, SQ * 0.86);
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(42,26,20,0.75)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = low ? (Math.sin(T * 22) > 0 ? '#ffffff' : P.alert) : s > 0.55 ? P.good : P.yellow; ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.01, s)); ctx.stroke();
    const S = play.steer, d = Math.hypot(S.x, S.y); if (d > 0.2 && play.state === 'battle') { const ux = S.x / d, uy = S.y / d, q = R + 13; shape(ctx, [ux * (q + 20), uy * (q + 20), ux * q - uy * 13, uy * q + ux * 13, ux * q + uy * 13, uy * q - ux * 13], play.lungeCd <= 0 ? '#ffffff' : 'rgba(255,255,255,0.5)', 3); }
    ctx.restore();
  };
  const LATA = [['#e63946', '#ffd23f', 'SARDINAS'], ['#2a7de0', '#ffffff', 'GATAS'], ['#3aa655', '#ffffff', 'MAIS']];
  const lata = (ctx, play, c) => {
    const [body, band, str] = LATA[c.look], s = sheet('lata' + c.look, 80, 90, (g) => {
      oval(g, 4, -6, 32, 13, 'rgba(50,20,14,0.35)'); g.beginPath(); g.moveTo(-25, -58); g.lineTo(-25, -10); g.ellipse(0, -10, 25, 13, 0, Math.PI, 0, true); g.lineTo(25, -58); g.closePath(); g.fillStyle = body; g.fill(); ink(g, 4);
      g.fillStyle = band; g.fillRect(-23, -42, 46, 20); label(g, str, 0, -31, 42, 2.2, INK); g.fillStyle = 'rgba(40,14,20,0.2)'; g.fillRect(9, -56, 14, 48);
      oval(g, 0, -58, 25, 14, '#dfe6ec', 4); oval(g, 0, -58, 17, 9, '#aab4bf', 2);
    }, 1.8);
    c.jolt = Math.max(0, c.jolt - 0.05); const q = Math.sin(c.jolt * 18) * c.jolt * 0.16;
    ctx.save(); ctx.translate(c.x, c.y * SQ + 12); ctx.rotate(q); stamp(ctx, s, 0, 0); ctx.restore();
  };

  // ---- You, with the string wound --------------------------------------------------
  Art.thrower = (ctx, play) => {
    const a = play.aim, T = play.real, y = (play.arena.ring + C.launch.from) * SQ, wind = play.state === 'wind', pow = wind && a.on ? a.pow : 0;
    if (play.dead) return Art.kid(ctx, 'ako', 'huli', 0, y + 40, 1.3);
    if (!wind) {
      const f = Math.floor(T * 7) % 2, glad = play.cheer > 0.4;
      if (play.state === 'fly' && play.flown < 0.3) { Art.kid(ctx, 'ako', 'hagis', -34, y + 58, 1.35, { back: true }); const s = play.shot, k = play.flown / C.launch.fly; seg(ctx, INK, 6, 6, y - 60, play.me.x * 0.5, (y + play.me.y * SQ) / 2 - 90, play.me.x, play.me.y * SQ - 110 * Math.sin(k * Math.PI)); seg(ctx, '#fff6df', 3, 6, y - 60, play.me.x * 0.5, (y + play.me.y * SQ) / 2 - 90, play.me.x, play.me.y * SQ - 110 * Math.sin(k * Math.PI)); return; } // the string whips off
      return Art.kid(ctx, 'ako', play.hurt > 0.3 ? 'huli' : glad ? 'saya' + f : 'stand', 0, y + 50, 1.2, { back: play.hurt <= 0.3, lift: glad ? Math.abs(Math.sin(T * 9)) * 16 : 0 });
    }
    // Where it will land, and the way there
    const ring = play.arena.ring, reach = C.launch.from + ring * 0.5, tx = Math.sin(a.ang) * reach * 1.05, ty = (ring + C.launch.from - Math.cos(a.ang) * reach) * SQ, hx = 0, hy = y - 44, dot = DA.sprite('tr-dot', 24, (g) => oval(g, 0, 0, 7, 7, '#ffffff', 3));
    for (let i = 0; i < 9; i++) { const k = (i + ((T * 1.6) % 1)) / 9; ctx.globalAlpha = Math.min(1, k * 5); DA.drawSprite(ctx, dot, DA.lerp(hx, tx, k), DA.lerp(hy, ty, k) - Math.sin(k * Math.PI) * 40, 0.75 + k * 0.4); } ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(tx, ty); ctx.scale(1, SQ); const q = 1 + Math.sin(T * 7) * 0.08; for (const [w, c] of [[11, INK], [5.5, P.yellow]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, 34 * q, 0, TAU); ctx.stroke(); for (let i = 0; i < 4; i++) { const g = (i * TAU) / 4; ctx.beginPath(); ctx.moveTo(Math.cos(g) * 24, Math.sin(g) * 24); ctx.lineTo(Math.cos(g) * 46, Math.sin(g) * 46); ctx.stroke(); } } ctx.restore();
    // The kid from behind, winding: the whole body shakes more as the string tightens
    const sh = Math.sin(T * 60) * pow * pow * 3, good = a.inside, lean = a.ang * 0.25;
    ctx.save(); ctx.translate(sh, 0); Art.kid(ctx, 'ako', 'asinta', 52, y + 62 + pow * 6, 1.35, { back: true });
    ctx.translate(hx + lean * 20 - 4, hy + 6 + pow * 8); if (good) DA.glow(ctx, 0, -34, 86, '#c8ffb0', 0.9);
    ctx.rotate(lean + Math.sin(T * 40) * pow * 0.05); Art.trompo(ctx, 'ako', 0, 0, 36, { rot: a.held * 9 * (a.on ? 1 : 0), spin: 0, shade: false });
    for (let i = 0; i < 2 + pow * 4; i++) { const w = 23 - i * 2.4, yy = -36 + i * 4.6; seg(ctx, INK, 5.5, -w, yy, 0, yy + 6, w, yy); seg(ctx, '#fff6df', 3, -w, yy, 0, yy + 6, w, yy); } // tali
    ctx.restore();
    // Power: a big arc over the top, green where you want it
    const R = 104, A0 = Math.PI * 1.06, A1 = Math.PI * 1.94, at = (p) => DA.lerp(A0, A1, p), L = C.launch.sweet, arc = (r, p, q2, w, c) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, y - 40, r, at(p), at(q2)); ctx.stroke(); };
    ctx.lineCap = 'butt'; arc(R, -0.03, 1.03, 34, INK); arc(R, 0, 1, 24, '#6b4a3a'); arc(R, L[0], L[1], 24, good ? '#ffffff' : P.good); arc(R, L[1], 1, 24, P.alert);
    if (pow > 0) { const c = pow < 0.4 ? P.orange : P.yellow; arc(R, 0, Math.min(pow, L[0]), 14, c); if (pow > L[0]) arc(R, L[0], Math.min(pow, L[1]), 14, '#2fae4a'); }
    const n = at(pow), cx = Math.cos(n), cy = Math.sin(n); ctx.lineCap = 'round'; seg(ctx, INK, 13, cx * (R - 22), y - 40 + cy * (R - 22), cx * (R + 22), y - 40 + cy * (R + 22)); seg(ctx, '#ffffff', 7, cx * (R - 22), y - 40 + cy * (R - 22), cx * (R + 22), y - 40 + cy * (R + 22));
    if (!a.on) { const f = 0.5 + 0.5 * Math.sin(T * 6); ctx.globalAlpha = 0.6 + 0.4 * f; label(ctx, 'PINDUTIN!', 0, y - 40 - R - 34, 260, 3.6, P.yellow, true); ctx.globalAlpha = 1; } else if (good) label(ctx, 'BITAWAN!', 0, y - 40 - R - 34, 260, 4.6, P.good, true);
  };

  // ---- Barkada round the ring ------------------------------------------------------
  Art.spots = (R) => [[-R * 0.94, -R * 0.74], [-R * 0.42, -R * 1.02], [R * 0.42, -R * 1.02], [R * 0.94, -R * 0.74], [-R * 0.99, R * 0.98 + 20], [R * 0.99, R * 0.98 + 20]];
  Art.barkada = (ctx, play, near) => {
    const T = play.real; play.spots = play.spots && play.spots.R === play.arena.ring ? play.spots : Object.assign(Art.spots(play.arena.ring), { R: play.arena.ring });
    play.spots.forEach(([x, y], i) => {
      if (i > 3 !== near) return;
      const loud = play.cheer > 0.15 || (play.bubble && play.bubble.who === i), hop = Math.abs(Math.sin(T * (loud ? 9 : 3) + i * 1.3));
      Art.kid(ctx, 'f' + i, play.hurt > 0.35 || play.edge ? 'huli' : loud ? 'saya' + (Math.floor(T * 7 + i) % 2) : 'stand', x, y, i > 3 ? 1.05 : 0.9, { lift: hop * (loud ? 18 : 3), back: false });
    });
  };
  /** What the barkada is yelling. */
  Art.bubble = (ctx, play) => {
    const b = play.bubble; if (!b || play.dead || play.demo || !play.spots) return;
    const [x, y] = play.spots[b.who], w = DA.textWidth(b.str, 2.6) + 26, lim = 330 - w / 2, k = DA.ease.outBack(Math.min(1, (b.max - b.life) * 7));
    ctx.save(); ctx.translate(DA.clamp(x, -lim, lim), y - (b.who > 3 ? 142 : 128)); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, b.life * 5);
    rr(ctx, -w / 2, -19, w, 38, 12, '#ffffff', 3.5); DA.text(ctx, b.str, 0, 1, { size: 2.6, align: 'center', color: INK });
    ctx.restore();
  };

  // ---- The plaza --------------------------------------------------------------------
  Art.plaza = (ctx, play, rect) => {
    const { x, y, w, h } = rect, far = C.view.far;
    if (DA.scenery.draw(ctx, C.scene, { rect, foot: far, t: play.real, w: 2200, h: 640, edge: 470, near: 170 - far })) return;
    const sky = DA.sprite('tr-langit', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, '#f08a4b'); l.addColorStop(1, '#ffe2a8'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); }); // ?scene=off: sky, a wall and a floor
    ctx.drawImage(sky.canvas, x, y, w, far - y); ctx.fillStyle = '#d9a878'; ctx.fillRect(x, far - 150, w, 150); ctx.fillStyle = '#b5764c'; ctx.fillRect(x, far - 160, w, 14);
    ctx.fillStyle = '#d8bd92'; ctx.fillRect(x, far, w, y + h - far); ctx.fillStyle = 'rgba(80,50,30,0.35)'; ctx.fillRect(x, far, w, 8);
  };
  /** The bilog: a swept patch with a thick chalk line, so it reads on any floor. */
  Art.ring = (ctx, play) => {
    const A = play.arena, R = Math.round(A.ring), T = play.real, s = sheet('bilog' + R, R * 2 + 80, R * 2 + 80, (g) => {
      g.translate(0, -R - 40); g.scale(1, SQ);
      oval(g, 0, 7, R + 20, R + 20, 'rgba(70,34,18,0.35)'); oval(g, 0, 0, R + 12, R + 12, '#6e3f28'); oval(g, 0, 0, R, R, '#b5764a');
      const r = new DA.RNG('bilog' + R); g.save(); g.beginPath(); g.arc(0, 0, R - 4, 0, TAU); g.clip();
      for (let i = 0; i < 22; i++) { const a = r.range(0, TAU), d = R * Math.sqrt(r.next()); oval(g, Math.cos(a) * d, Math.sin(a) * d, r.range(24, 60), r.range(16, 34), r.chance(0.5) ? 'rgba(255,214,150,0.12)' : 'rgba(90,42,20,0.1)'); }
      for (let i = 0; i < 190; i++) { const a = r.range(0, TAU), d = R * Math.sqrt(r.next()); g.fillStyle = r.chance(0.5) ? 'rgba(255,230,184,0.35)' : 'rgba(80,38,18,0.28)'; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, r.range(2, 5), r.range(2, 4)); }
      g.lineWidth = 2.5; g.strokeStyle = 'rgba(80,38,18,0.3)'; for (let i = 0; i < 12; i++) { const a = r.range(0, TAU), d = R * r.range(0.1, 0.75), q = r.range(14, 40); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, q, a, a + r.range(1.5, 4)); g.stroke(); } // scratches of old nails
      g.restore();
      for (let q = 0; q < 3; q++) { const pts = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * TAU, d = R + r.range(-1.6, 1.6); pts.push(Math.cos(a) * d, Math.sin(a) * d); } seg(g, q ? 'rgba(255,253,242,0.7)' : P.chalk, q ? 6 : 11, ...pts); }
      g.globalAlpha = 0.4; g.strokeStyle = P.chalk; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R * 0.3, 0, TAU); g.stroke();
    }, 1.5);
    ctx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h);
    const halo = (color, alpha, w) => { ctx.save(); ctx.scale(1, SQ); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.restore(); };
    if (play.edge) halo(P.alert, 0.6 + 0.35 * Math.sin(T * 26), 15); else if (play.wonPop > 0) halo(P.yellow, play.wonPop, 10 + 14 * play.wonPop);
    if (A.tilt && !play.demo) { // chevrons run downhill
      const cs = Math.cos(A.lean), sn = Math.sin(A.lean), k = (T * 0.8) % 1; ctx.globalAlpha = 0.5;
      for (let r = -1; r <= 1; r++) for (let i = -2; i <= 2; i++) { const u = (i + k) * 82, v = r * 96, px = u * cs - v * sn, py = u * sn + v * cs; if (Math.hypot(px, py) > R - 30) continue; const pt = (a, b) => [px + a * cs - b * sn, (py + a * sn + b * cs) * SQ]; seg(ctx, '#6b3418', 9, ...pt(-9, -15), ...pt(8, 0), ...pt(-9, 15)); } ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.TR);
