/* jeepney-rush/art.js - the whole street, drawn in code.
 * Anything detailed (shops, stickers, vehicles, people) is painted ONCE into a
 * cached sheet and then stamped, so a busy street stays cheap to draw.
 *   x = across the road (0 = centre), h = height, z = distance ahead of the player */
(function (DA, JR) {
  'use strict';
  const C = JR.CONFIG, P = C.palette, R = C.road, TAU = DA.TAU, INK = P.ink;
  const HALF = (R.lanes * R.laneW) / 2;
  const Art = (JR.Art = {});
  JR.laneX = (lane) => (lane - (R.lanes - 1) / 2) * R.laneW;

  // ---- Projection (same idea as Neon Dash) -----------------------------------
  const V = (Art.view = { cx: 0, horizon: 0, height: 0, focal: 0, bend: 0, w: 0, h: 0 });
  Art.setView = (view, bend, rush) => {
    const tall = view.h > view.w;
    V.w = view.w; V.h = view.h; V.cx = view.w / 2;
    V.horizon = view.h * (tall ? 0.4 : 0.36);
    const s = C.camera.laneScale * (1 - rush * 0.06);
    V.focal = s * C.camera.back;
    V.height = (view.h * (tall ? 0.8 : 0.88) - V.horizon) / s;
    V.bend = bend;
  };
  const scaleAt = (z) => V.focal / Math.max(70, z + C.camera.back);
  const sx = (x, z) => { const f = z > 0 ? z / 1000 : 0; return V.cx + (x + V.bend * f * f) * scaleAt(z); };
  const sy = (h, z) => V.horizon + (V.height - h) * scaleAt(z);
  Object.assign(Art, { sx, sy, scaleAt });
  const fog = (z) => DA.clamp((R.viewDist - z) / 900, 0, 1);

  // ---- Drawing helpers --------------------------------------------------------
  const quad = (ctx, a, b, c, d, e, f, g, h) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.lineTo(g, h); ctx.closePath(); ctx.fill(); };
  const seg = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  /** Rounded box with the cartoon outline used everywhere. */
  const rr = (g, x, y, w, h, r, fill, line = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  const dot = (g, x, y, r, fill, line = 0) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  const oval = (g, x, y, a, b, fill, line = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  const shape = (g, pts, fill, line = 3) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); } };
  /** Text shrunk to fit a width, centred. */
  const label = (g, str, x, y, max, size, color) => DA.text(g, str, x, y, { size: Math.min(size, max / DA.textWidth(str, 1)), align: 'center', color });

  // Cached sheets with their origin at the BOTTOM CENTRE (feet on the ground).
  const sheets = new Map();
  const sheet = (key, w, h, draw, res = 2) => {
    let s = sheets.get(key);
    if (!s) {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * res); c.height = Math.ceil(h * res);
      const g = c.getContext('2d');
      g.scale(res, res); g.translate(w / 2, h);
      draw(g);
      s = { c, w, h };
      sheets.set(key, s);
    }
    return s;
  };
  const stamp = (ctx, s, x, y, k, flip = false) => {
    if (!flip) return ctx.drawImage(s.c, x - (s.w * k) / 2, y - s.h * k, s.w * k, s.h * k);
    ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1);
    ctx.drawImage(s.c, (-s.w * k) / 2, -s.h * k, s.w * k, s.h * k);
    ctx.restore();
  };

  // ---- Backdrop ---------------------------------------------------------------
  const gradient = (key, a, b) => DA.sprite(key + a + b, 64, (g) => {
    const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, a); l.addColorStop(1, b);
    g.fillStyle = l; g.fillRect(-32, -32, 64, 64);
  });
  const cloud = () => sheet('cloud', 240, 100, (g) => { for (const [x, y, r] of [[-70, -30, 28], [-30, -48, 38], [22, -44, 42], [68, -30, 30]]) dot(g, x, y, r, '#ffffff'); g.fillStyle = '#ffffff'; g.fillRect(-72, -32, 142, 30); }, 1);
  /** Mountains in the province, towers in the city. */
  const hills = (color, city) => sheet('hills' + color + city, 1200, 190, (g) => {
    const r = new DA.RNG(city ? 'city' : 'bundok');
    if (city) {
      for (let x = -600; x < 600; ) {
        const w = r.range(34, 78), h = r.range(40, 175);
        g.fillStyle = r.chance(0.5) ? color : DA.mix(color, '#ffffff', 0.12);
        g.fillRect(x, -h, w, h);
        g.fillStyle = 'rgba(255,232,150,0.75)';
        for (let wy = -h + 10; wy < -12; wy += 14) for (let wx = x + 6; wx < x + w - 8; wx += 12) if (r.chance(0.45)) g.fillRect(wx, wy, 6, 7);
        x += w + r.range(-4, 10);
      }
      return;
    }
    g.fillStyle = DA.mix(color, '#cfeaff', 0.45); // a perfect-cone volcano behind the hills
    g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(120, -40, 178, -176); g.lineTo(202, -176); g.quadraticCurveTo(262, -40, 440, 0); g.fill();
    dot(g, 196, -180, 9, '#ffffff'); dot(g, 210, -186, 7, '#ffffff');
    g.fillStyle = color;
    g.beginPath(); g.moveTo(-600, 0);
    for (let x = -600; x <= 600; x += 40) g.lineTo(x, -34 - 26 * Math.sin(x * 0.011) - 14 * Math.sin(x * 0.031 + 1));
    g.lineTo(600, 0); g.fill();
  }, 1);

  Art.backdrop = (ctx, look, time, sway) => {
    const hy = V.horizon, sk = Math.max(0.4, hy / 660);
    if (DA.scenery.draw(ctx, C.scene, { rect: { x: -60, y: -60, w: V.w + 120, h: hy + 62 }, foot: hy + 2, cx: V.cx + sway, t: time, k: sk, w: Math.ceil((V.w + 700) / sk), h: 640, lane: -4, ground: false })) return;
    ctx.drawImage(gradient('sky', look.top, look.low).canvas, -60, -60, V.w + 120, hy + 62);
    const x = V.cx + V.w * 0.2 + sway * 0.4;
    if (!look.rain) { DA.glow(ctx, x, hy * 0.62, 210, '#fff2b0', 0.9); dotSprite(ctx, x, hy * 0.62, 46, '#fffbe0'); }
    ctx.globalAlpha = look.rain ? 0.5 : 0.9;
    for (let i = 0; i < 4; i++) {
      const span = V.w + 340, cx = ((i * 263 + time * (7 + i * 3) + sway) % span + span) % span - 170;
      stamp(ctx, cloud(), cx, hy * (0.5 + (i % 3) * 0.13), 0.7 + (i % 2) * 0.35);
    }
    ctx.globalAlpha = 1;
    const w = Math.max(1200, V.w * 1.25);
    stamp(ctx, hills(look.hills, look.city ? 1 : 0), V.cx + sway, hy + 3, w / 1200);
  };
  const dotSprite = (ctx, x, y, r, color) => DA.drawSprite(ctx, DA.sprite('dot' + color, 100, (g) => dot(g, 0, 0, 48, color)), x, y, r / 48);

  // ---- Road ---------------------------------------------------------------------
  const BAND = 300;
  Art.ground = (ctx, look, dist, heat) => {
    const hy = V.horizon, land2 = DA.mix(look.land, '#5b4a2a', 0.13), road2 = DA.mix(look.road, '#000000', 0.07);
    ctx.fillStyle = look.land; ctx.fillRect(-60, hy, V.w + 120, V.h - hy + 60);
    // Alternating stripes rushing past: the classic trick for a sense of speed.
    const first = Math.floor((dist - 440) / BAND);
    const strip = (x0, x1, a, b, color) => { ctx.fillStyle = color; quad(ctx, sx(x0, a), sy(0, a), sx(x1, a), sy(0, a), sx(x1, b), sy(0, b), sx(x0, b), sy(0, b)); };
    for (let i = Math.floor((dist + R.viewDist) / BAND); i >= first; i--) {
      const a = Math.max(-440, i * BAND - dist), b = (i + 1) * BAND - dist, odd = i & 1;
      const y0 = sy(0, b), y1 = sy(0, a) + 1;
      if (odd) { ctx.fillStyle = land2; ctx.fillRect(-60, y0, V.w + 120, y1 - y0); }
      strip(-HALF - 95, HALF + 95, a, b, odd ? '#d9d0c0' : '#cbc1b0');       // sidewalk
      strip(-HALF - 16, HALF + 16, a, b, odd ? '#ffffff' : (heat > 0 ? P.red : '#2b2b2b')); // painted kerb
      strip(-HALF, HALF, a, b, odd ? road2 : look.road);
      if (a < 3000) for (let l = 1; l < R.lanes; l++) strip(l * R.laneW - HALF - 3, l * R.laneW - HALF + 3, a, a + BAND * 0.5, '#fff4c9');
    }
    // Haze at the far end
    const haze = DA.sprite('haze' + look.low, 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, look.low); l.addColorStop(1, DA.rgba(look.low, 0)); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(haze.canvas, -60, hy - 1, V.w + 120, (V.h - hy) * 0.14);
  };

  // ---- Roadside -------------------------------------------------------------------
  const roof = (g, w, y, color) => { // yero (corrugated iron)
    shape(g, [-w / 2 - 14, y + 26, -w / 2 + 12, y, w / 2 - 12, y, w / 2 + 14, y + 26], color);
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 3;
    for (let x = -w / 2 + 14; x < w / 2; x += 20) seg(g, x, y + 3, x * 1.05, y + 24);
  };
  const person = (g, x, y, shirt, skin = '#b9783f', arms = 0) => { // y = feet
    g.strokeStyle = '#3d4d73'; g.lineWidth = 9; g.lineCap = 'round'; seg(g, x - 6, y - 4, x - 6, y - 26); seg(g, x + 6, y - 4, x + 6, y - 26);
    g.strokeStyle = skin; g.lineWidth = 7;
    seg(g, x - 12, y - 52, x - 19, y - 32);
    if (arms) seg(g, x + 12, y - 52, x + 26, y - 74 - arms * 8); else seg(g, x + 12, y - 52, x + 19, y - 32);
    rr(g, x - 14, y - 60, 28, 36, 8, shirt, 2.5);
    dot(g, x, y - 72, 12, skin, 2.5);
    g.fillStyle = '#231510'; g.beginPath(); g.arc(x, y - 75, 12, Math.PI, 0); g.fill();
    dot(g, x - 4, y - 70, 1.8, INK); dot(g, x + 4, y - 70, 1.8, INK);
    g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y - 68, 4.5, 0.2, Math.PI - 0.2); g.stroke();
  };

  // Original parody logos, about 90 units across, centred on 0,0
  const LOGOS = {
    bee(g) { // a moustached uncle bee in a salakot, serving rice
      oval(g, -30, -8, 22, 13, '#dff3ff', 3); oval(g, 30, -8, 22, 13, '#dff3ff', 3);
      oval(g, 0, 8, 27, 33, '#ffcf33', 3.5);
      g.fillStyle = INK; g.fillRect(-25, 14, 50, 7); g.fillRect(-20, 28, 40, 6);
      dot(g, -9, -4, 5, '#ffffff', 2); dot(g, 9, -4, 5, '#ffffff', 2); dot(g, -8, -3, 2.3, INK); dot(g, 8, -3, 2.3, INK);
      shape(g, [-14, 9, 0, 4, 14, 9, 8, 12, 0, 9, -8, 12], '#4a2c17', 1.5);
      shape(g, [-34, -18, 0, -44, 34, -18], '#c98d45', 3.5);
      oval(g, 34, 30, 15, 8, '#ffffff', 3); dot(g, 34, 24, 8, '#ffffff', 2);
    },
    seven(g) { label(g, '7', -14, 0, 60, 9, '#ff9f1c'); label(g, 'E', 24, 12, 40, 5, '#1f8a8a'); g.fillStyle = '#ff9f1c'; g.fillRect(-40, 38, 80, 5); },
    donut(g) {
      dot(g, 0, 0, 36, '#d99a53', 3.5); dot(g, 0, -2, 31, '#ff86bd', 0); dot(g, 0, 0, 12, '#ffe6ef', 3);
      const r = new DA.RNG('sprinkles');
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.save(); g.translate(Math.cos(a) * 22, Math.sin(a) * 22 - 2); g.rotate(r.range(0, 3)); g.fillStyle = r.pick(['#ffffff', '#ffd23f', '#2a9df4', '#3aa655']); g.fillRect(-4, -1.5, 8, 3); g.restore(); }
    },
    pump(g) { rr(g, -24, -36, 38, 72, 6, '#e63946', 3.5); rr(g, -17, -28, 24, 18, 3, '#dff3ff', 2.5); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(14, -10); g.lineTo(28, -4); g.lineTo(28, 24); g.stroke(); label(g, 'P', -5, 14, 30, 3.4, '#ffffff'); },
    bag(g) { rr(g, -30, -20, 60, 54, 6, '#ffd23f', 3.5); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, -20, 14, Math.PI, 0); g.stroke(); dot(g, -10, 4, 4, INK); dot(g, 10, 4, 4, INK); g.lineWidth = 3.5; g.beginPath(); g.arc(0, 10, 11, 0.2, Math.PI - 0.2); g.stroke(); },
    tyre(g) { dot(g, 0, 0, 34, '#2b2b2b', 3); dot(g, 0, 0, 16, '#d8d3c6', 3); dot(g, 0, 0, 5, INK); },
    pot(g) { rr(g, -30, -8, 60, 36, 12, '#8c939a', 3.5); g.fillStyle = '#ffffff'; oval(g, 0, -8, 30, 9, '#fff7e0', 3); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; for (const x of [-12, 4, 20]) { g.beginPath(); g.moveTo(x, -18); g.quadraticCurveTo(x - 9, -28, x, -36); g.stroke(); } },
    sachets(g) { const c = ['#2a9df4', '#ffd23f', '#3aa655', '#ff86bd', '#ff8c1a']; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) rr(g, -44 + i * 18, -34 + j * 23, 15, 20, 2, c[(i + j * 2) % 5], 1.5); },
  };

  /** Generic shopfront; everything that differs comes from config.shops. */
  const shop = (id) => {
    const S = C.shops[id], w = S.tall ? 470 : 390, H = S.tall ? 640 : S.low ? 400 : 520;
    return sheet('shop' + id, w + 40, H, (g) => {
      const body = S.tall ? 440 : S.low ? 236 : 280, L = -w / 2;
      rr(g, L, -body, w, body, 4, S.wall, 4);
      if (S.low) { // sari-sari style: grille window, bench, laundry-bright awning
        rr(g, L + 24, -168, w - 150, 104, 4, '#4a3426', 3.5);
        g.save(); g.translate(L + 24 + (w - 150) / 2, -116); g.scale(1.35, 1.2); LOGOS[S.logo](g); g.restore();
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2.5; for (let x = L + 40; x < L + w - 130; x += 22) seg(g, x, -166, x, -66);
        rr(g, w / 2 - 104, -158, 74, 158, 3, '#7a5234', 3.5); dot(g, w / 2 - 44, -76, 4, P.yellow);
        for (let i = 0; i < 9; i++) shape(g, [L - 8 + i * ((w + 16) / 9), -196, L - 8 + (i + 1) * ((w + 16) / 9), -196, L - 8 + (i + 0.5) * ((w + 16) / 9), -170], i % 2 ? '#ffffff' : S.sign, 2.5);
        roof(g, w + 10, -body - 20, '#a9b3b8');
      } else {
        const floors = S.tall ? 3 : 1;
        for (let f = 0; f < floors; f++) for (let i = 0; i < 4; i++) rr(g, L + 22 + i * ((w - 44) / 4), -body + 34 + f * 92, (w - 44) / 4 - 14, 66, 3, '#8fd0ee', 3);
        rr(g, L + 14, -112, w - 28, 112, 3, '#bfe6f2', 3.5); // glass front
        rr(g, -46, -104, 92, 104, 3, '#e9fbff', 3.5); seg(g, 0, -104, 0, 0);
        g.fillStyle = S.sign; g.fillRect(L + 2, -136, w - 4, 22);
        person(g, -w * 0.32, 0, '#ffd23f'); person(g, w * 0.34, 0, '#e63946', '#a5672f');
      }
      // Big sign on top, readable from far away
      const sy0 = S.low ? -body - 22 : -body + 6, sh = 118;
      if (S.low) {
        rr(g, L + 20, sy0 - 96, w - 40, 92, 8, S.sign, 4.5);
        label(g, S.name, 0, sy0 - 62, w - 74, 7, S.ink); label(g, S.sub, 0, sy0 - 23, w - 74, 3, S.ink);
      } else {
        rr(g, L + 6, sy0 - sh - 8, w - 12, sh, 12, S.sign, 5);
        dot(g, L + 70, sy0 - sh / 2 - 8, 52, '#ffffff', 4.5);
        g.save(); g.translate(L + 70, sy0 - sh / 2 - 8); LOGOS[S.logo](g); g.restore();
        label(g, S.name, 54, sy0 - sh / 2 - 24, w - 162, 9, S.ink); label(g, S.sub, 54, sy0 - 34, w - 162, 3, S.ink);
      }
    }, 1.6);
  };

  const SIDE = {
    barong: (v) => sheet('barong' + (v % 3), 380, 380, (g) => { // patchwork home: cheerful, lived-in
      const wall = ['#e7a977', '#8cc3a9', '#d9c27a'][v % 3];
      rr(g, -160, -210, 320, 210, 2, wall, 4);
      for (const [x, y, w, h, c] of [[-152, -120, 90, 60, '#c7b08a'], [60, -200, 92, 76, '#9fb4bd'], [-60, -60, 74, 52, '#b9835a']]) rr(g, x, y, w, h, 1, c, 2.5);
      rr(g, 20, -132, 72, 132, 2, '#6b4630', 3.5); rr(g, -130, -190, 84, 58, 2, '#5b3f2e', 3.5);
      g.fillStyle = ['#ff86bd', '#ffd23f', '#2a9df4'][v % 3]; g.fillRect(-126, -186, 34, 50); g.fillRect(-84, -186, 34, 50); // curtains
      roof(g, 340, -238, '#b5654a');
      for (const [x, y] of [[-90, -240], [40, -244], [110, -240]]) oval(g, x, y, 22, 8, '#2b2b2b', 2); // tyres holding the roof
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; seg(g, -172, -300, 172, -296); // sampayan
      ['#e63946', '#ffffff', '#ffd23f', '#2a9df4', '#3aa655', '#ff86bd'].forEach((c, i) => { const x = -140 + i * 52; shape(g, [x, -298, x + 34, -298, x + 40, -284, x + 30, -282, x + 30, -252, x + 4, -252, x + 4, -282, x - 6, -284], c, 2.5); });
      person(g, -20, 0, ['#ffffff', '#ff8c1a', '#7b3fa0'][v % 3]);
    }, 1.6),
    palengke: (v) => sheet('palengke' + (v % 2), 420, 380, (g) => {
      const A = v % 2 ? ['#2a9df4', '#ffffff'] : ['#e63946', '#ffe9a8'];
      g.fillStyle = '#6b4a33'; g.fillRect(-184, -220, 12, 220); g.fillRect(172, -220, 12, 220);
      person(g, -90, -60, '#3aa655'); person(g, 60, -60, '#ff86bd', '#a5672f');
      rr(g, -190, -112, 380, 112, 3, '#b9835a', 4);
      const r = new DA.RNG('gulay' + v); // heaps of produce
      for (let k = 0; k < 4; k++) for (let i = 0; i < 12; i++) dot(g, -150 + k * 98 + r.range(-34, 34), -116 - r.range(0, 24), 10, [['#e63946', '#ff6b4a'], ['#ffd23f', '#ffb01f'], ['#3aa655', '#6cc04a'], ['#7b3fa0', '#a45fc9']][k][i % 2], 2);
      label(g, v % 2 ? 'ISDA! SARIWA!' : 'GULAY - PRUTAS', 0, -62, 330, 5, '#ffffff'); label(g, 'TAWAD? WALA PO.', 0, -26, 300, 3, '#ffe9a8');
      for (let i = 0; i < 10; i++) shape(g, [-206 + i * 41.2, -270, -206 + (i + 1) * 41.2, -270, -206 + (i + 1) * 41.2, -206, -206 + (i + 0.5) * 41.2, -192, -206 + i * 41.2, -206], A[i % 2], 3);
      rr(g, -140, -340, 280, 62, 8, '#2f7d4f', 4); label(g, 'PALENGKE', 0, -309, 240, 6, '#ffffff');
    }, 1.6),
    simbahan: () => sheet('simbahan', 480, 700, (g) => {
      const W = '#ead9b0', D = '#cdb684';
      rr(g, -150, -360, 300, 360, 3, W, 4.5); shape(g, [-170, -360, 0, -480, 170, -360], D, 4.5);
      for (const s of [-1, 1]) { rr(g, s * 178 - 48, -450, 96, 450, 3, W, 4.5); shape(g, [s * 178 - 58, -450, s * 178, -540, s * 178 + 58, -450], '#b5654a', 4.5); rr(g, s * 178 - 22, -420, 44, 66, 22, '#4a3426', 3.5); dot(g, s * 178, -382, 14, '#d9a520', 3); }
      g.fillStyle = INK; g.fillRect(-5, -580, 10, 100); g.fillRect(-26, -556, 52, 10);
      dot(g, 0, -372, 40, '#8fd0ee', 4.5); g.strokeStyle = INK; g.lineWidth = 3; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; seg(g, Math.cos(a) * 40, -372 + Math.sin(a) * 40, -Math.cos(a) * 40, -372 - Math.sin(a) * 40); }
      g.beginPath(); g.moveTo(-54, 0); g.lineTo(-54, -150); g.arc(0, -150, 54, Math.PI, 0); g.lineTo(54, 0); g.fillStyle = '#7a4a2a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke(); seg(g, 0, -204, 0, 0);
      for (const x of [-105, 105]) rr(g, x - 20, -260, 40, 120, 20, '#8fd0ee', 3.5);
    }, 1.5),
    pader: (v) => sheet('pader' + (v % C.walls.length), 400, 250, (g) => {
      const T = C.walls[v % C.walls.length];
      rr(g, -190, -190, 380, 190, 2, '#c3c0b4', 4);
      g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 3; for (let y = -152; y < 0; y += 38) { seg(g, -188, y, 188, y); for (let x = -170 + ((y / 38) & 1) * 32; x < 188; x += 64) seg(g, x, y, x, y + 38); }
      label(g, T[0], 0, -132, 330, 9, P.danger); label(g, T[1], 0, -60, 330, 8, P.danger);
      g.strokeStyle = '#5c8f4a'; g.lineWidth = 5; for (let x = -180; x < 190; x += 22) seg(g, x, -190, x + 8, -212);
    }, 1.6),
    niyog: () => sheet('niyog', 340, 620, (g) => {
      g.strokeStyle = INK; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(34, -240, -8, -480); g.stroke();
      g.strokeStyle = '#a87b4c'; g.lineWidth = 26; g.stroke();
      for (let i = 0; i < 9; i++) { const a = -Math.PI * 1.12 + (i / 8) * Math.PI * 1.24, ex = -8 + Math.cos(a) * 158, ey = -480 + Math.sin(a) * 105 + 46; g.beginPath(); g.moveTo(-8, -486); g.quadraticCurveTo(-8 + Math.cos(a) * 95, -480 + Math.sin(a) * 140 - 22, ex, ey); g.quadraticCurveTo(-8 + Math.cos(a) * 70, -480 + Math.sin(a) * 92, -8, -470); g.fillStyle = i % 2 ? '#3f9a4a' : '#5cb85a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
      for (const [x, y] of [[-24, -468], [6, -462], [-8, -484]]) dot(g, x, y, 14, '#8a5a2f', 3);
    }, 1.3),
    saging: () => sheet('saging', 300, 330, (g) => {
      rr(g, -14, -190, 28, 190, 10, '#8fae5a', 3.5);
      for (const [a, l] of [[-2.7, 130], [-2.2, 150], [-1.57, 140], [-0.95, 150], [-0.45, 130]]) { g.save(); g.translate(0, -180); g.rotate(a); oval(g, l / 2, 0, l / 2, 24, '#58b04c', 3); g.strokeStyle = '#d8f0a0'; g.lineWidth = 3; seg(g, 4, 0, l - 8, 0); g.restore(); }
      for (let i = 0; i < 5; i++) oval(g, -20 + i * 10, -140, 6, 17, '#ffd23f', 2);
    }, 1.3),
    tambay: () => sheet('tambay', 340, 260, (g) => { // tambay sa kanto, with a table and a chess game
      shape(g, [-160, -196, 0, -246, 160, -196], '#2a78d4', 4); g.fillStyle = '#6b4a33'; g.fillRect(-5, -200, 10, 200);
      person(g, -110, 0, '#ffffff'); person(g, -58, 0, '#e63946', '#a5672f'); person(g, 70, 0, '#ffd23f'); person(g, 122, 0, '#3aa655', '#a5672f', 1);
      rr(g, -42, -42, 88, 10, 3, '#b9835a', 3); g.fillStyle = '#6b4a33'; g.fillRect(-32, -32, 7, 32); g.fillRect(30, -32, 7, 32); rr(g, -14, -54, 28, 12, 2, '#ffffff', 2.5);
    }, 1.6),
    liga: () => sheet('liga', 340, 470, (g) => { // half-court on the road shoulder
      g.fillStyle = '#7d6a58'; g.fillRect(-7, -330, 14, 330);
      rr(g, -86, -430, 172, 116, 4, '#ffffff', 5); g.strokeStyle = P.red; g.lineWidth = 5; g.strokeRect(-28, -386, 56, 44);
      oval(g, 0, -326, 30, 8, 'rgba(0,0,0,0)', 0); g.strokeStyle = '#ff6b1a'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, -322, 30, 8, 0, 0, TAU); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; for (const x of [-24, -8, 8, 24]) seg(g, x, -318, x * 0.6, -284);
      label(g, 'LIGA NG BRGY', 0, -412, 150, 3, P.blue);
      person(g, -90, 0, '#7b3fa0', '#a5672f', 1); person(g, 84, 0, '#ff8c1a'); dot(g, -52, -108, 14, '#e8792b', 3);
    }, 1.6),
  };
  Art.sideKinds = SIDE;

  /** o: {kind, v, side}. Shops get a side wall so they read as solid buildings. */
  Art.roadside = (ctx, o, z) => {
    if (z < -180) return;
    const a = fog(z), k = scaleAt(z), S = C.shops[o.kind];
    if (a <= 0) return;
    const s = S ? shop(o.kind) : SIDE[o.kind](o.v), inner = HALF + 120, x = o.side * (inner + s.w / 2);
    const X = sx(x, z), Y = sy(0, z);
    if (X - (s.w * k) / 2 > V.w + 90 || X + (s.w * k) / 2 < -90) return;
    ctx.globalAlpha = a;
    if (S || o.kind === 'barong') {
      const h = S ? (S.tall ? 440 : S.low ? 236 : 280) : 210, xi = o.side * (inner + 20), zb = z + 260;
      ctx.fillStyle = DA.mix(S ? S.wall : '#c99a70', '#3a2a2a', 0.38);
      quad(ctx, sx(xi, z), Y, sx(xi, z), sy(h, z), sx(xi, zb), sy(h, zb), sx(xi, zb), sy(0, zb));
    }
    stamp(ctx, s, X, Y, k);
    ctx.globalAlpha = 1;
  };

  /** Electric posts with their famous spaghetti of wires. */
  Art.post = (ctx, z, side, next) => {
    if (z < -300) return;
    const a = fog(z), x = side * (HALF + 72), k = scaleAt(z);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    const s = sheet('poste', 170, 620, (g) => {
      rr(g, -8, -610, 16, 610, 3, '#9a8f80', 3); rr(g, -76, -586, 152, 12, 3, '#6b5a48', 3); rr(g, -60, -548, 120, 10, 3, '#6b5a48', 3);
      rr(g, 12, -530, 30, 44, 5, '#7c868c', 3); for (const X of [-68, -34, 34, 68]) dot(g, X, -592, 6, '#dfe6ea', 2);
      g.strokeStyle = INK; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(-18 - i * 3, -500 + i * 7, 20 + i * 3, 15, i, 0, TAU); g.stroke(); }
    }, 1.3);
    stamp(ctx, s, sx(x, z), sy(0, z), k);
    if (z < 2600) { // sagging wires to the next post
      ctx.strokeStyle = 'rgba(43,27,23,0.8)';
      const zb = z + next, zm = z + next / 2;
      for (const [dx, h, sag] of [[-68, 592, 70], [34, 592, 100], [-50, 548, 130]]) {
        ctx.lineWidth = Math.max(0.8, 3.2 * scaleAt(zm));
        seg(ctx, sx(x + dx, z), sy(h, z), sx(x + dx, zm), sy(h - sag, zm)); seg(ctx, sx(x + dx, zm), sy(h - sag, zm), sx(x + dx, zb), sy(h, zb));
      }
    }
    ctx.globalAlpha = 1;
  };

  /** Fiesta banderitas strung over the road. */
  Art.banderitas = (ctx, z) => {
    if (z < -330) return;
    const a = fog(z), k = scaleAt(z);
    const s = sheet('banderitas', 760, 130, (g) => {
      const c = ['#e63946', '#ffd23f', '#2a9df4', '#3aa655', '#ff86bd', '#ff8c1a'], y = (x) => -122 + 62 * (1 - Math.pow(x / 380, 2));
      g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (let x = -380; x <= 380; x += 20) g.lineTo(x, y(x)); g.stroke();
      for (let i = 0; i < 19; i++) { const x = -372 + i * 39.5; shape(g, [x, y(x), x + 32, y(x + 32), x + 16, y(x + 16) + 46], c[i % 6], 2.5); }
    }, 1.5);
    ctx.globalAlpha = a;
    stamp(ctx, s, sx(0, z), sy(430, z), k);
    ctx.globalAlpha = 1;
  };

  // ---- Vehicles and animals ---------------------------------------------------------
  const wheels = (g, half) => { for (const s of [-1, 1]) rr(g, s * (half - 11) - 9, -20, 18, 20, 4, '#26211f', 2.5); };
  const TRAFFIC = (t) => sheet('car' + t.type, 116, t.h + 24, (g) => {
    const h = t.h, light = DA.mix(t.color, '#ffffff', 0.45), dark = DA.mix(t.color, '#000000', 0.25);
    wheels(g, 44);
    if (t.type === 'taxi' || t.type === 'kotse') {
      shape(g, [-34, -h + 4, 34, -h + 4, 43, -46, -43, -46], light); shape(g, [-28, -h + 10, 28, -h + 10, 35, -49, -35, -49], '#7fb6cf', 2.5);
      rr(g, -47, -50, 94, 38, 8, t.color);
      if (t.type === 'taxi') { rr(g, -22, -h - 13, 44, 16, 4, P.yellow, 2.5); label(g, 'TAKSI', 0, -h - 5, 36, 1.5, INK); }
      else { for (let i = 0; i < 4; i++) dot(g, -24 + i * 16, -6, 5, '#c0c6ca', 2); t.text.forEach((s, i) => label(g, s, 0, -h + 18 + i * 11, 50, 1.3, '#ffffff')); }
    } else if (t.type === 'jeep') {
      rr(g, -48, -h + 16, 96, h - 30, 6, t.color); rr(g, -52, -h, 104, 22, 6, P.yellow); label(g, t.text.join(' '), 0, -h + 11, 92, 1.7, INK);
      rr(g, -26, -h + 30, 52, 54, 4, '#3a2a26'); for (const [x, c] of [[-12, '#ffffff'], [12, '#ff86bd']]) { dot(g, x, -h + 56, 9, '#b9783f', 2); rr(g, x - 10, -h + 65, 20, 18, 5, c, 2); }
    } else {
      rr(g, -48, -h, 96, h - 14, 5, t.color, 3.5);
      if (t.type === 'bus') { rr(g, -39, -h + 10, 78, 44, 4, '#7fb6cf'); g.fillStyle = dark; g.fillRect(-46, -58, 92, 8); }
      else { g.strokeStyle = dark; g.lineWidth = 3; seg(g, 0, -h + 4, 0, -20); rr(g, -42, -h + 8, 84, 20, 2, '#f3e6c8', 2.5); label(g, 'KEEP DISTANCE', 0, -h + 18, 76, 2, P.danger); }
      const y = t.type === 'bus' ? -84 : -92; rr(g, -42, y - 14, 84, 36, 3, '#fff7df', 2.5);
      t.text.forEach((s, i) => label(g, s, 0, y - 4 + i * 15, 76, 2, INK));
    }
    for (const s of [-1, 1]) rr(g, s * 37 - 7, -36, 14, 11, 3, '#ff4a3d', 2.5); // tail lights
    rr(g, -28, -27, 56, 12, 2, '#ffffff', 2); label(g, t.plate, 0, -21, 50, 1.2, INK);
  }, 2.4);

  const TRICYCLE = () => sheet('tricycle', 170, 130, (g) => { // seen from the side, heading right
    g.strokeStyle = INK; g.lineWidth = 6; seg(g, 34, -26, 58, -60); seg(g, 58, -60, 48, -66);
    rr(g, 4, -52, 44, 14, 6, '#3d4d73'); person(g, 22, -26, '#ffffff'); dot(g, 22, -100, 13, P.red, 2.5);
    rr(g, -76, -84, 78, 70, 10, P.blue, 3.5); rr(g, -66, -76, 34, 28, 4, '#dff3ff', 2.5); rr(g, -84, -96, 100, 14, 6, P.yellow, 3.5);
    label(g, 'TODA PRESIDENT', -38, -34, 66, 1.5, '#ffffff'); label(g, 'WALANG FOREVER', -38, -22, 66, 1.3, P.yellow);
    dot(g, -56, -28, 7, '#b9783f', 0);
    for (const x of [-52, -4, 60]) { dot(g, x, -13, 13, '#26211f', 2.5); dot(g, x, -13, 5, '#c9ced2'); }
  }, 2.2);
  const KALABAW = () => sheet('kalabaw', 180, 140, (g) => {
    const c = '#6a6670';
    for (const x of [-52, -32, 22, 40]) rr(g, x, -42, 15, 42, 4, '#55515b', 2.5);
    oval(g, -6, -66, 64, 33, c, 3.5); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-68, -74); g.quadraticCurveTo(-84, -56, -78, -34); g.stroke();
    oval(g, 62, -66, 25, 19, c, 3.5); oval(g, 80, -60, 11, 11, '#8a8590', 2.5); dot(g, 82, -62, 2, INK); dot(g, 64, -72, 4, '#ffffff', 1.5); dot(g, 65, -72, 2, INK);
    g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(54, -80); g.quadraticCurveTo(50 + q * 26, -98, 44 + q * 12, -118); g.stroke(); }
    g.lineWidth = 6; g.strokeStyle = '#d9cfb8'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(54, -80); g.quadraticCurveTo(50 + q * 26, -98, 44 + q * 12, -118); g.stroke(); }
    oval(g, -12, -106, 13, 8, '#ffffff', 2.5); dot(g, 0, -116, 6, '#ffffff', 2.5); shape(g, [5, -118, 16, -114, 5, -112], P.yellow, 1.5); // tagak riding along
  }, 2.2);
  const ASO = () => sheet('aso', 100, 74, (g) => { // the local askal, unbothered
    const c = '#c98d45';
    for (const x of [-26, -14, 10, 20]) rr(g, x, -24, 8, 24, 3, c, 2.5);
    oval(g, -2, -32, 32, 14, c, 3); g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, -38); g.quadraticCurveTo(-46, -48, -38, -62); g.stroke(); g.strokeStyle = c; g.lineWidth = 4.5; g.stroke();
    dot(g, 30, -46, 14, c, 3); shape(g, [20, -54, 22, -70, 32, -58], '#8a5a2f', 2.5); oval(g, 42, -42, 8, 6, '#e8c08a', 2.5); dot(g, 47, -44, 2.6, INK); dot(g, 33, -49, 2.4, INK); oval(g, 43, -34, 3, 5, '#ff7a8a', 1);
  }, 2.2);
  const LUBAK = () => sheet('lubak', 100, 60, (g) => {
    shape(g, [-44, -26, -30, -48, -6, -54, 22, -50, 42, -34, 40, -14, 16, -5, -18, -7, -38, -13], '#4a403a', 3); oval(g, 0, -27, 29, 13, '#7c6a4a', 0); oval(g, -4, -29, 20, 7, '#a8926a', 0);
    g.strokeStyle = '#3a302b'; g.lineWidth = 2.5; seg(g, 42, -34, 49, -42); seg(g, -44, -26, -50, -20); seg(g, -18, -7, -24, -1);
  }, 2);
  const BAHA = () => sheet('baha', 100, 60, (g) => {
    g.fillStyle = '#6f8f8a'; g.fillRect(-50, -60, 100, 60); g.fillStyle = '#8fb0a6'; g.fillRect(-50, -58, 100, 7); g.fillRect(-50, -8, 100, 6);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3; for (const [x, y, w] of [[-34, -42, 30], [6, -30, 36], [-26, -18, 26]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 4, y - 6, x + w / 2, y); g.quadraticCurveTo(x + (3 * w) / 4, y + 6, x + w, y); g.stroke(); }
  }, 2);
  const TSINELAS = () => sheet('tsinelas', 44, 24, (g) => { oval(g, 0, -11, 19, 8, P.blue, 2.5); g.strokeStyle = '#ffffff'; g.lineWidth = 3; seg(g, 8, -11, -4, -15); seg(g, 8, -11, -4, -7); }, 2);
  const ARROW = () => DA.sprite('hop', 64, (g) => { shape(g, [-26, 14, 0, -22, 26, 14, 9, 10, 9, 26, -9, 26, -9, 10], P.yellow, 5); });

  const shadow = (ctx, x, z, w) => { const k = scaleAt(z); ctx.fillStyle = 'rgba(30,18,14,0.3)'; ctx.beginPath(); ctx.ellipse(sx(x, z), sy(0, z), w * k, w * 0.2 * k, 0, 0, TAU); ctx.fill(); };

  /** o: {kind, sx, w, d, v, dir}. Low things lie on the road, the rest stand on it. */
  Art.hazard = (ctx, o, z, time) => {
    const a = fog(z), k = scaleAt(z), x = o.sx;
    if (a <= 0 || z < -330) return;
    ctx.globalAlpha = z < 0 ? 0.6 : a; // see-through once passed
    if (o.kind === 'lubak' || o.kind === 'baha') {
      const deep = o.kind === 'baha' ? 170 : 105, y0 = sy(0, z), y1 = sy(0, z + deep), s = o.kind === 'baha' ? BAHA() : LUBAK();
      for (let i = 0; i < o.w; i++) { const X = x + (i - (o.w - 1) / 2) * R.laneW, w = R.laneW * k * (o.kind === 'baha' ? 1.02 : 0.95); ctx.drawImage(s.c, sx(X, z) - w / 2, y1, w, y0 - y1); }
      if (o.kind === 'baha') stamp(ctx, TSINELAS(), sx(x + Math.sin(time * 2 + o.v) * 60, z + 80), sy(-4, z + 80), k);
      if (z > 60) for (let i = 0; i < o.w; i++) DA.drawSprite(ctx, ARROW(), sx(x + (i - (o.w - 1) / 2) * R.laneW, z), sy(70 + Math.sin(time * 13) * 7, z), k * 0.72);
    } else if (o.kind === 'aso') {
      shadow(ctx, x, z, 34); stamp(ctx, ASO(), sx(x, z), sy(0, z), k * 1.05, o.dir < 0);
      if (z > 60) DA.drawSprite(ctx, ARROW(), sx(x, z), sy(108 + Math.sin(time * 13) * 7, z), k * 0.6);
    } else if (o.kind === 'tricycle' || o.kind === 'kalabaw') {
      shadow(ctx, x, z, 62); stamp(ctx, o.kind === 'tricycle' ? TRICYCLE() : KALABAW(), sx(x, z), sy(Math.abs(Math.sin(time * 10 + o.v)) * 3, z), k * 0.86, o.dir < 0);
      if (z > 60 && Math.sin(time * 12) > -0.2) label3d(ctx, o.kind === 'tricycle' ? 'SINGIT!' : 'MOO!', sx(x, z), sy(146, z), k);
    } else {
      const t = C.traffic[o.v % C.traffic.length], h = t.h - 6, zb = z + 150, x0 = x - 45, x1 = x + 45;
      shadow(ctx, x, z, 58);
      ctx.fillStyle = DA.mix(t.color, '#2b1b17', 0.4);
      if (z < 2200) {
        if (sx(x0, zb) < sx(x0, z)) quad(ctx, sx(x0, z), sy(12, z), sx(x0, z), sy(h, z), sx(x0, zb), sy(h, zb), sx(x0, zb), sy(12, zb));
        if (sx(x1, zb) > sx(x1, z)) quad(ctx, sx(x1, z), sy(12, z), sx(x1, z), sy(h, z), sx(x1, zb), sy(h, zb), sx(x1, zb), sy(12, zb));
      }
      ctx.fillStyle = DA.mix(t.color, '#ffffff', 0.3); quad(ctx, sx(x0, z), sy(h, z), sx(x1, z), sy(h, z), sx(x1, zb), sy(h, zb), sx(x0, zb), sy(h, zb)); // roof
      stamp(ctx, TRAFFIC(t), sx(x, z), sy(0, z), k);
      if (t.type === 'truck' && Math.sin(time * 9) > 0) for (const q of [-1, 1]) dotSprite(ctx, sx(x + q * 40, z), sy(48, z), 7 * k, '#ffb01f'); // hazard lights
    }
    ctx.globalAlpha = 1;
  };
  const label3d = (ctx, str, x, y, k) => { if (k > 0.3) DA.text(ctx, str, x, y, { size: 3.2 * k, align: 'center', color: P.yellow, outline: true }); };

  Art.coin = (ctx, o, z, time) => {
    const a = fog(z), k = scaleAt(z);
    if (a <= 0 || z < -150) return;
    const s = DA.sprite('barya', 60, (g) => { dot(g, 0, 0, 25, P.coin, 4); dot(g, 0, 0, 18, '#ffe07a', 2); label(g, 'P', 0, 0, 30, 3.2, '#a86a10'); g.fillStyle = '#a86a10'; g.fillRect(-11, -8, 22, 2.6); g.fillRect(-11, -3, 22, 2.6); });
    ctx.globalAlpha = a;
    DA.drawSprite(ctx, s, sx(o.x, z), sy(o.h, z), k * Math.max(0.2, Math.abs(Math.cos(time * 5 + o.d * 0.004))), k);
    ctx.globalAlpha = 1;
  };

  const FOLK = [['#ffffff', '#b9783f'], ['#ff86bd', '#a5672f'], ['#ffd23f', '#c98a50'], ['#7b3fa0', '#b9783f']];
  Art.pasahero = (ctx, o, z, time) => {
    const a = fog(z), k = scaleAt(z);
    if (a <= 0 || z < -250) return;
    const f = Math.sin(time * 14 + o.v) > 0 ? 1 : 0, v = o.v % FOLK.length;
    const s = sheet('tao' + v + f, 84, 110, (g) => {
      person(g, -4, 0, FOLK[v][0], FOLK[v][1], f + 0.4);
      if (v === 1) rr(g, -36, -36, 20, 22, 4, '#3aa655', 2.5); // bayong
      if (v === 0) rr(g, -14, -56, 11, 26, 3, P.blue, 2);      // schoolbag strap
      if (v === 2) shape(g, [-24, -78, -4, -96, 16, -78], '#c98d45', 2.5); // salakot
    }, 2.2);
    const bub = sheet('para', 110, 56, (g) => { rr(g, -50, -54, 100, 38, 12, '#ffffff', 3.5); shape(g, [-8, -18, 10, -18, -2, -2], '#ffffff', 2.5); label(g, 'PARA!', 0, -35, 84, 3.4, P.danger); }, 2.2);
    ctx.globalAlpha = a;
    shadow(ctx, o.x, z, 26);
    stamp(ctx, s, sx(o.x, z), sy(0, z), k * 1.2, o.x > 0);
    stamp(ctx, bub, sx(o.x, z), sy(124 + f * 6, z), k * (1.05 + f * 0.08));
    ctx.globalAlpha = 1;
  };

  // ---- The jeepney ---------------------------------------------------------------------
  /** Rear view, 120 wide. riders 0-6 fill the seats; brake lights the lamps. */
  const JEEP = (riders, brake) => sheet('jeepney' + riders + brake, 150, 172, (g) => {
    wheels(g, 52);
    rr(g, -55, -112, 110, 98, 7, P.chrome, 3.5);
    g.fillStyle = P.red; g.fillRect(-53, -60, 24, 14); g.fillRect(29, -60, 24, 14); g.fillStyle = P.yellow; g.fillRect(-53, -46, 24, 6); g.fillRect(29, -46, 24, 6); g.fillStyle = P.blue; g.fillRect(-53, -40, 24, 10); g.fillRect(29, -40, 24, 10);
    for (const s of [-1, 1]) { rr(g, s * 41 - 9, -92, 18, 26, 3, '#7fb6cf', 2.5); shape(g, [s * 41, -57, s * 41 + 3, -51, s * 41 - 3, -51], P.yellow, 1); }
    rr(g, -29, -94, 58, 58, 4, '#3a2620', 3); // open back door
    const shirts = ['#ffffff', '#ff86bd', '#3aa655', '#ff8c1a', '#2a9df4', '#ffd23f'];
    for (let i = 0; i < riders; i++) { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), x = s * (20 - row * 6), y = -50 - row * 9, q = 1 - row * 0.18; rr(g, x - 9 * q, y, 18 * q, 20, 5, shirts[i], 2); dot(g, x, y - 6, 7.5 * q, '#b9783f', 2); g.fillStyle = '#231510'; g.beginPath(); g.arc(x, y - 8, 7.5 * q, Math.PI, 0); g.fill(); }
    rr(g, -52, -104, 104, 13, 3, P.blue, 2.5); label(g, C.jeep.lip, 0, -97.5, 94, 1.2, '#ffffff');
    rr(g, -57, -36, 114, 24, 4, P.yellow, 3); C.jeep.bumper.forEach((s, i) => label(g, s, 0, -29 + i * 10.5, 78, 1.25, P.danger));
    for (const s of [-1, 1]) { dot(g, s * 48, -24, brake ? 8.5 : 6.5, brake ? '#ff2a1a' : '#c93a30', 2.5); if (brake) dot(g, s * 48, -24, 3.5, '#ffe0a0'); }
    // Roof: route board, flags, and everybody's luggage
    rr(g, -38, -158, 34, 24, 5, '#d9b98a', 2.5); rr(g, 0, -152, 26, 18, 3, '#7b3fa0', 2.5); dot(g, 38, -143, 9, '#3aa655', 2.5);
    rr(g, -60, -138, 120, 29, 6, P.red, 3.5); rr(g, -54, -135, 108, 23, 3, '#fff7df', 2);
    C.jeep.route.forEach((s, i) => label(g, s, 0, -128.5 + i * 10.5, 98, 1.35, i ? P.blue : P.danger));
    for (let i = 0; i < 10; i++) shape(g, [-58 + i * 11.6, -109, -48 + i * 11.6, -109, -53 + i * 11.6, -101], [P.red, P.yellow, P.blue, P.green][i % 4], 1.2);
    for (const s of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 2; seg(g, s * 57, -138, s * 66, -168); shape(g, [s * 66, -168, s * 66 - s * 15, -164, s * 64, -158], s < 0 ? P.yellow : P.red, 1.5); rr(g, s * 63 - 6, -86, 12, 16, 3, '#dff3ff', 2.5); }
  }, 4);
  Art.jeepFront = (ctx, x, y, k, riders = 6) => stamp(ctx, JEEP(riders, 0), x, y, k);

  Art.player = (ctx, x, h, p, time, riders) => {
    const k = scaleAt(0) * 0.92, X = sx(x, 0), Y = sy(h, 0);
    ctx.fillStyle = 'rgba(30,18,14,0.35)';
    ctx.beginPath(); ctx.ellipse(X, sy(0, 0), 62 * k * (1 - h / 400), 13 * k, 0, 0, TAU); ctx.fill();
    if (p.invuln > 0 && Math.floor(time * 20) % 2) ctx.globalAlpha = 0.4;
    ctx.save(); // body roll on swerves, plus an idle rattle
    ctx.translate(X, Y + (h > 0 ? 0 : Math.sin(time * 47) * 1.1));
    ctx.rotate(DA.clamp(p.vx / 5200, -0.2, 0.2) + (h > 0 ? 0 : Math.sin(time * 31) * 0.006));
    const f = scaleAt(170) / scaleAt(0), top = -112 * k, back = top - (sy(110, 0) - sy(110, 170)) * 0.9; // roof reaching forward
    const drift = (sx(x, 170) - X) - 0; ctx.fillStyle = '#c7313d';
    quad(ctx, -57 * k, top, 57 * k, top, drift + 57 * k * f, back, drift - 57 * k * f, back);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const q of [-30, 0, 30]) quad(ctx, (q - 3) * k, top, (q + 3) * k, top, drift + (q + 3) * k * f, back, drift + (q - 3) * k * f, back);
    stamp(ctx, JEEP(Math.min(6, riders), p.brake > 0.3 ? 1 : 0), 0, 0, k);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  /** Dust kicked up on the shoulders. list: {x,h,d} */
  Art.streaks = (ctx, list, dist, len, alpha) => {
    ctx.lineCap = 'round';
    for (const s of list) {
      const z = s.d - dist;
      if (z < -430 || z > 2200) continue;
      ctx.strokeStyle = DA.rgba('#fffaf0', alpha * DA.clamp((2200 - z) / 1200, 0, 1)); ctx.lineWidth = Math.min(5, 3 * scaleAt(z));
      seg(ctx, sx(s.x, z), sy(s.h, z), sx(s.x, z + len), sy(s.h, z + len));
    }
  };
  /** Ulan: one cached tile of slanted drops, scrolled fast. */
  Art.rain = (ctx, time, alpha) => {
    if (alpha <= 0) return;
    const s = sheet('ulan', 360, 360, (g) => { const r = new DA.RNG('ulan'); g.strokeStyle = 'rgba(235,248,255,0.75)'; g.lineWidth = 2.5; g.lineCap = 'round'; for (let i = 0; i < 42; i++) { const x = r.range(-165, 175), y = -r.range(40, 355); seg(g, x, y, x - 9, y + 34); } }, 1.5);
    const oy = (time * 1500) % 360;
    ctx.globalAlpha = alpha;
    for (let y = oy - 360; y < V.h; y += 360) for (let x = -20; x < V.w; x += 360) ctx.drawImage(s.c, x, y, 360, 360);
    ctx.globalAlpha = 1;
  };

  /** HUD icons: a tyre per kabig left. */
  Art.tyre = (ctx, x, y, r, on) => { ctx.globalAlpha = on ? 1 : 0.35; DA.drawSprite(ctx, DA.sprite('gulong', 80, (g) => { LOGOS.tyre(g); }), x, y, r / 34); ctx.globalAlpha = 1; };
  Art.head = (ctx, x, y, k) => DA.drawSprite(ctx, DA.sprite('ulo', 40, (g) => { rr(g, -13, 4, 26, 15, 7, '#ffffff', 2.5); dot(g, 0, -4, 10, '#b9783f', 2.5); g.fillStyle = '#231510'; g.beginPath(); g.arc(0, -6, 10, Math.PI, 0); g.fill(); }), x, y, k);
})(window.DA, window.JR);
