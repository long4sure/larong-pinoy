/* neon-dash/art.js - Harurot Habal's night road, drawn in code, in 3D perspective.
 * View holds the projection; everything else draws through it.
 *   x = across the road (0 = centre), h = height, z = distance ahead of the player */
(function (DA, ND) {
  'use strict';
  const C = ND.CONFIG, P = C.palette, R = C.road;
  const HALF = (R.lanes * R.laneW) / 2;
  const Art = (ND.Art = {});
  ND.laneX = (lane) => (lane - (R.lanes - 1) / 2) * R.laneW;

  const V = (Art.view = { cx: 0, horizon: 0, height: 0, focal: 0, bend: 0, w: 0, h: 0 });
  Art.setView = (view, bend, rush) => {
    const tall = view.h > view.w;
    V.w = view.w; V.h = view.h;
    V.cx = view.w / 2;
    V.horizon = view.h * (tall ? 0.36 : 0.34);
    const s = C.camera.laneScale * (1 - rush * 0.08); // widens slightly with speed
    V.focal = s * C.camera.back;
    V.height = (view.h * (tall ? 0.8 : 0.86) - V.horizon) / s;
    V.bend = bend;
  };
  const scaleAt = (z) => V.focal / Math.max(70, z + C.camera.back);
  const sx = (x, z) => { const f = z > 0 ? z / 1000 : 0; return V.cx + (x + V.bend * f * f) * scaleAt(z); };
  const sy = (h, z) => V.horizon + (V.height - h) * scaleAt(z);
  Object.assign(Art, { sx, sy, scaleAt });

  const fog = (z) => DA.clamp((R.viewDist - z) / 1300, 0, 1);
  const quad = (ctx, a, b, c, d, e, f, g, h) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.lineTo(g, h); ctx.closePath(); };
  const seg = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };

  // Small helpers for the cached sprites
  const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, DA.TAU); g.fillStyle = fill; g.fill(); };
  const shape = (g, fill, ...pts) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); };
  const line = (g, color, w, ...pts) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const rect = (g, fill, x, y, w, h) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const label = (g, str, x, y, w, max, color) => DA.text(g, str, x, y, { size: Math.min(max, w / DA.textWidth(str, 1)), align: 'center', color });
  const FLAGS = ['#ff5a4a', '#ffd23f', '#4aa8ff', '#5ad06a', '#ff8ad0', '#ffffff'];
  const palm = (g, x, y, k, color) => { // trunk base at x,y
    g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.strokeStyle = color;
    g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-14, -70, 6, -150); g.stroke();
    for (const [dx, dy] of [[-76, 12], [-66, -30], [-26, -54], [30, -54], [68, -28], [80, 14]]) {
      g.lineWidth = 5; g.beginPath(); g.moveTo(6, -150); g.quadraticCurveTo(6 + dx * 0.5, -164 + dy, 6 + dx, -150 + dy); g.stroke();
      for (let i = 2; i <= 6; i++) { const q = i / 6; line(g, color, 3, 6 + dx * q, -152 + dy * q - 10 * Math.sin(q * 3), 6 + dx * (q + 0.04), -132 + dy * q); }
    }
    g.restore();
  };

  // ---- Backdrop: a full moon, a sleeping volcano and the lights of the bayan ---
  const stars = (() => { const r = new DA.RNG('tala'); return Array.from({ length: 60 }, () => ({ x: r.next(), y: r.next(), s: r.range(1.5, 3.5) })); })();
  const TOWN_W = 2100, TOWN_H = 170;
  let townStrip = null;
  const town = () => {
    if (townStrip) return townStrip;
    const c = (townStrip = document.createElement('canvas')), g = c.getContext('2d'), r = new DA.RNG('bayan'), dark = '#080c1a';
    c.width = TOWN_W; c.height = TOWN_H;
    for (let x = -20; x < TOWN_W; ) {
      const w = r.range(40, 92), h = r.range(26, 62), y = TOWN_H - h;
      if (r.chance(0.4)) palm(g, x + r.range(0, 30), TOWN_H, r.range(0.5, 0.8), dark);
      rect(g, dark, x, y, w, h); shape(g, dark, x - 9, y + 2, x + w * 0.25, y - 20, x + w * 0.75, y - 20, x + w + 9, y + 2);
      for (let k = x + 9; k < x + w - 14; k += 17) if (r.chance(0.6)) rect(g, r.pick(['#ffc86a', '#ffe0a0', '#ff9d5a']), k, y + 9, 8, 9);
      x += w + r.range(4, 26);
    }
    for (const x of [520, 1500]) { // simbahan with a lit cross
      rect(g, dark, x, TOWN_H - 78, 92, 78); shape(g, dark, x - 6, TOWN_H - 76, x + 46, TOWN_H - 114, x + 98, TOWN_H - 76);
      rect(g, dark, x + 96, TOWN_H - 122, 30, 122); shape(g, dark, x + 92, TOWN_H - 120, x + 111, TOWN_H - 144, x + 130, TOWN_H - 120);
      rect(g, '#fff2c0', x + 109, TOWN_H - 162, 4, 20); rect(g, '#fff2c0', x + 103, TOWN_H - 156, 16, 4); oval(g, x + 46, TOWN_H - 80, 9, 9, '#ffb04a'); rect(g, '#ffb04a', x + 38, TOWN_H - 32, 16, 32);
    }
    return c;
  };

  Art.backdrop = (ctx, look, time, sway) => {
    const hy = V.horizon, sk = Math.max(0.4, hy / 660);
    if (DA.scenery.draw(ctx, C.scene, { rect: { x: -60, y: -60, w: V.w + 120, h: hy + 62 }, foot: hy + 2, cx: V.cx + sway, t: time, k: sk, w: Math.ceil((V.w + 700) / sk), h: 640, lane: -4, ground: false })) return;
    const sky = DA.sprite('sky' + look.sky, 64, (g) => {
      const grad = g.createLinearGradient(0, -32, 0, 32);
      grad.addColorStop(0, P.bg); grad.addColorStop(0.5, DA.mix(P.bg, look.sky, 0.55)); grad.addColorStop(1, look.sky);
      g.fillStyle = grad; g.fillRect(-32, -32, 64, 64);
    });
    ctx.drawImage(sky.canvas, -60, -60, V.w + 120, hy + 60);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (const s of stars) ctx.fillRect(s.x * V.w, s.y * hy * 0.8, s.s, s.s);

    const r = Math.min(V.w * 0.11, V.h * 0.062), mx = V.cx + V.w * 0.27 + sway * 0.25, my = hy - r * 1.9; // below the score
    DA.glow(ctx, mx, my, r * 3.4, '#cfe0ff', 0.6);
    DA.drawSprite(ctx, DA.sprite('buwan', 140, (g) => { oval(g, 0, 0, 68, 68, '#fff6d8'); for (const [x, y, q] of [[-22, -16, 14], [18, -30, 9], [26, 14, 16], [-10, 28, 11]]) oval(g, x, y, q, q * 0.9, '#e8dab0'); }), mx, my, r / 68);

    // Perfect-cone volcano, breathing a little glow
    const vx = V.cx - V.w * 0.17 + sway * 0.5, vw = Math.max(V.w * 0.42, 330), vh = V.h * 0.13;
    DA.glow(ctx, vx, hy - vh, vh * (0.75 + 0.08 * Math.sin(time * 1.5)), look.sun, 0.7);
    ctx.fillStyle = DA.mix(P.bg, look.sky, 0.62);
    ctx.beginPath(); ctx.moveTo(vx - vw, hy + 2); ctx.quadraticCurveTo(vx - vw * 0.25, hy - vh * 0.2, vx - vw * 0.05, hy - vh); ctx.lineTo(vx + vw * 0.05, hy - vh); ctx.quadraticCurveTo(vx + vw * 0.25, hy - vh * 0.2, vx + vw, hy + 2); ctx.fill();

    DA.glow(ctx, V.cx, hy, V.w * 0.6, look.sun, 0.3); // glow of the town
    const k = Math.max(1, (V.w + 700) / TOWN_W); // slides sideways as the road bends
    ctx.drawImage(town(), V.cx + sway - (TOWN_W * k) / 2, hy - TOWN_H * k * 0.62 + 2, TOWN_W * k, TOWN_H * k * 0.62);
  };

  Art.floor = (ctx, look, grid, dist, alarm) => {
    const hy = V.horizon;
    const ground = DA.sprite('ground' + look.sky, 64, (g) => {
      const grad = g.createLinearGradient(0, -32, 0, 32);
      grad.addColorStop(0, DA.mix(look.sky, '#123020', 0.4)); grad.addColorStop(0.35, DA.mix('#0c2018', look.sky, 0.2)); grad.addColorStop(1, '#081410');
      g.fillStyle = grad; g.fillRect(-32, -32, 64, 64);
    });
    ctx.drawImage(ground.canvas, -60, hy, V.w + 120, V.h - hy + 60);
    // The engine's warp grid laid flat becomes the dikes of the palayan (rice fields).
    const half = ((grid.cols - 1) * grid.cell) / 2, phase = dist % (grid.cell * 2);
    grid.render(ctx, { x: 0, y: 0, w: half * 2, h: grid.rows * grid.cell }, DA.rgba(look.grid, 0.38), 3, (gx, gy, out) => {
      const z = gy * 2 - phase - 400;
      out.x = sx(gx - half, z); out.y = sy(0, z);
    });

    const steps = [-380, 0, 500, 1100, 1900, 3000, R.viewDist];
    const strip = (x, w, color) => { // tapers with distance, so it is filled rather than stroked
      ctx.fillStyle = color;
      for (let i = 1; i < steps.length; i++) {
        const a = steps[i - 1], b = steps[i];
        quad(ctx, sx(x - w, a), sy(0, a), sx(x + w, a), sy(0, a), sx(x + w, b), sy(0, b) - 0.5, sx(x - w, b), sy(0, b) - 0.5);
        ctx.fill();
      }
    };
    strip(0, HALF + 34, '#2a2622'); // dirt shoulder
    strip(0, HALF + 6, '#1c1e2b'); // aspalto
    for (let d = Math.floor((dist - 380) / 900) * 900; d < dist + 2600; d += 900) { // patched-up asphalt
      const z = d - dist, n = d / 900, x = ((n * 137) % 5 - 2) * 88, a = Math.max(-380, z), b = z + 210;
      if (b > a) { quad(ctx, sx(x - 62, a), sy(0, a), sx(x + 62, a), sy(0, a), sx(x + 50, b), sy(0, b), sx(x - 54, b), sy(0, b)); ctx.fillStyle = '#151722'; ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let d = Math.floor((dist - 380) / 260) * 260; d < dist + 2700; d += 260) for (let l = 1; l < R.lanes; l++) { // dashes
      const x = l * R.laneW - HALF, a = Math.max(-380, d - dist), b = d - dist + 120;
      if (b > a) { quad(ctx, sx(x - 2, a), sy(0, a), sx(x + 2, a), sy(0, a), sx(x + 2, b), sy(0, b), sx(x - 2, b), sy(0, b)); ctx.fill(); }
    }
    for (const x of [-HALF, HALF]) {
      strip(x, 13, DA.rgba(alarm ? P.danger : look.sun, 0.35));
      strip(x, 4, '#ffffff');
    }
    const haze = DA.sprite('haze' + look.sky, 64, (g) => { // hides where the road ends
      const grad = g.createLinearGradient(0, -32, 0, 32);
      grad.addColorStop(0, look.sky); grad.addColorStop(1, DA.rgba(look.sky, 0));
      g.fillStyle = grad; g.fillRect(-32, -32, 64, 64);
    });
    ctx.drawImage(haze.canvas, -60, hy - 1, V.w + 120, (V.h - hy) * 0.16);
  };

  /** The motor's headlight on the road ahead. */
  Art.headlight = (ctx, x, h) => {
    const g = DA.glowSprite('#ffe6a8');
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 - h / 600;
    const y0 = sy(0, 1500), y1 = sy(0, -60), X = sx(x, 380), w = 190 * scaleAt(200);
    ctx.drawImage(g.canvas, X - w, y0, w * 2, y1 - y0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  // ---- Roadside -------------------------------------------------------------
  // Drawn in a 300 x 300 box standing on y = 150. `h` is its height on the road.
  const wall = (g, color, y, trim) => { rect(g, color, -120, y, 240, 150 - y); rect(g, trim, -120, 128, 240, 22); };
  const SIDE = {
    poste: { h: 470, x: 120, draw(g) { rect(g, '#6d6a72', -5, -140, 10, 290); rect(g, '#4a4852', -46, -128, 92, 7); rect(g, '#4a4852', -36, -110, 72, 6); for (const x of [-42, -20, 18, 40]) rect(g, '#c9d4e6', x, -138, 5, 11); rect(g, '#3c3a44', 6, -94, 22, 30); line(g, '#8a8791', 6, 0, -84, -34, -98, -60, -92); shape(g, '#ffe9b0', -78, -92, -46, -92, -52, -82, -72, -82); DA.glow(g, -62, -82, 62, '#ffd27a', 1); } },
    niyog: { h: 460, x: 260, draw(g) { palm(g, 0, 150, 1.45, '#17324a'); } },
    saging: { h: 270, x: 200, draw(g) { rect(g, '#33564a', -9, 0, 18, 150); for (const [a, l] of [[-1.3, 120], [-0.7, 136], [-0.15, 140], [0.4, 136], [0.95, 126], [1.5, 104]]) { g.save(); g.translate(0, 6); g.rotate(a); oval(g, 0, -l / 2, 20, l / 2, '#1f5a44'); line(g, '#3a8a62', 3, 0, 0, 0, -l + 8); g.restore(); } } },
    kubo: { h: 330, x: 330, draw(g) { for (const x of [-80, 0, 80]) rect(g, '#2c2230', x - 5, 90, 10, 60); shape(g, '#5a4436', -98, 10, 98, 10, 90, 96, -90, 96); for (let x = -84; x < 90; x += 18) line(g, '#44332c', 3, x, 12, x, 94); shape(g, '#6a5436', -138, 22, -62, -92, 62, -92, 138, 22); for (let x = -110; x < 120; x += 24) line(g, '#4a3a28', 3, x * 0.5, -88, x, 18); DA.glow(g, 0, 50, 90, '#ffb04a', 0.8); rect(g, '#ffd27a', -26, 32, 52, 40); line(g, '#44332c', 5, 0, 32, 0, 72); } },
    lugawan: { h: 270, x: 300, draw(g) { wall(g, '#6a3b34', -20, '#46262a'); rect(g, '#ffe7a8', -100, 24, 200, 62); oval(g, -44, 78, 28, 22, '#8a8f9a'); oval(g, 30, 80, 22, 18, '#8a8f9a'); shape(g, '#c94a3a', -140, 26, -118, -16, 118, -16, 140, 26); rect(g, '#fff6d8', -112, -78, 224, 56); label(g, 'LUGAWAN', 0, -60, 190, 5, '#d8322a'); label(g, 'BUKAS 24 ORAS', 0, -34, 190, 2.8, '#3a2430'); DA.glow(g, 0, -40, 120, '#fff0b8', 0.35); } },
    videoke: { h: 280, x: 300, draw(g) { wall(g, '#3a2a66', -30, '#241a44'); rect(g, '#120c26', -34, 40, 68, 110); for (let i = 0; i < 9; i++) oval(g, -104 + i * 26, 18, 6, 6, FLAGS[i % 6]); rect(g, '#160a2a', -122, -104, 244, 78); g.strokeStyle = '#ff5ad0'; g.lineWidth = 6; g.strokeRect(-118, -100, 236, 70); label(g, 'VIDEOKE', 0, -74, 200, 5.4, '#ff8ae0'); label(g, 'LIMANG PISO, ISANG HIYAW', 0, -46, 210, 2.4, '#8af0ff'); DA.glow(g, 0, -66, 150, '#ff5ad0', 0.4); } },
    vulca: { h: 250, x: 280, draw(g) { wall(g, '#4a4f5c', 0, '#2f323c'); rect(g, '#14161e', -66, 40, 132, 110); for (const [x, y] of [[-98, 122], [-98, 92], [96, 122]]) { oval(g, x, y, 25, 25, '#0c0d12'); oval(g, x, y, 11, 11, '#5a5f6a'); } rect(g, '#f4f4ea', -112, -58, 224, 56); label(g, 'VULCATE', 0, -40, 180, 4.8, '#d8322a'); label(g, 'KATOK LANG, GISING PA', 0, -15, 200, 2.4, '#22242c'); DA.glow(g, 0, -30, 120, '#ffffff', 0.3); } },
  };
  const LINEUP = ['niyog', 'kubo', 'poste', 'saging', 'videoke', 'poste', 'niyog', 'lugawan', 'poste', 'kubo', 'saging', 'poste', 'vulca'];
  /** One post on each side; `big` ones are fiesta arches hung with banderitas. */
  Art.arch = (ctx, z, look, big, n) => {
    const a = fog(z), s = scaleAt(z);
    if (a <= 0 || z < -430) return;
    ctx.globalAlpha = a;
    if (big) {
      const x = HALF + 70, w = 2 * x, i = (((n / 6) % C.arches.length) + C.arches.length) % C.arches.length;
      const arko = DA.sprite('arko' + i, 400, (g) => { // 400 wide = the full span
        for (const d of [-1, 1]) { rect(g, '#a88a4a', d * 192 - 5, -150, 10, 310); for (let y = -130; y < 160; y += 36) rect(g, '#6b5626', d * 192 - 6, y, 12, 3); }
        { // one high string only: a second one hid the traffic ahead
          const y = -114, dip = 13;
          g.strokeStyle = '#d8d0c0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-192, y); g.quadraticCurveTo(0, y + dip * 2, 192, y); g.stroke();
          for (let q = 0; q < 20; q++) { const k = (q + 0.5) / 20, fx = -192 + 384 * k, fy = y + 4 * dip * k * (1 - k); shape(g, FLAGS[q % 6], fx - 7, fy, fx + 7, fy, fx, fy + 17); }
        }
        g.beginPath(); g.roundRect(-128, -160, 256, 46, 8); g.fillStyle = '#7a1f3a'; g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.stroke();
        label(g, C.arches[i], 0, -136, 226, 4.6, '#fff4c8');
        for (let q = 0; q <= 14; q++) oval(g, -126 + q * 18, -162, 3, 3, '#fff0b0');
      });
      const W = w * s * (400 / 384), base = sy(0, z);
      ctx.drawImage(arko.canvas, sx(0, z) - W / 2, base - W * 0.9, W, W);
    } else for (const d of [-1, 1]) {
      const it = LINEUP[(((n * 2 + (d > 0 ? 5 : 0)) % LINEUP.length) + LINEUP.length) % LINEUP.length], S = SIDE[it];
      const X = sx(d * (HALF + S.x), z), H = S.h * s;
      if (X + H / 2 < -80 || X - H / 2 > V.w + 80) continue;
      const sp = DA.sprite('side-' + it, 300, (g) => { g.lineCap = 'round'; S.draw(g); });
      ctx.save(); ctx.translate(X, sy(0, z) - H / 2); if (it === 'poste' && d < 0) ctx.scale(-1, 1); // lamps reach over the road
      ctx.drawImage(sp.canvas, -H / 2, -H / 2, H, H); ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  // Faces stamped on hazards, one per lane: drawn once, then stretched into place.
  const tail = (g, x, y, w, h) => { rect(g, '#5a0808', x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4); rect(g, '#ff2a1a', x - w / 2, y - h / 2, w, h); rect(g, '#ffd8c0', x - w / 4, y - h / 4, w / 2, h / 2); };
  const TRAFFIC = [ // the backs of whatever is hogging the lane, always red
    (g) => { rect(g, '#a81f16', -32, -32, 64, 64); for (const x of [-20, -7, 7, 20]) rect(g, '#8a1610', x - 1, -28, 2, 40); rect(g, '#ffffff', -30, 12, 60, 5); for (let i = 0; i < 5; i++) rect(g, '#d8322a', -30 + i * 13, 12, 6, 5); label(g, 'GULAY', 0, -10, 46, 1.7, '#ffe7a8'); tail(g, -23, 23, 11, 8); tail(g, 23, 23, 11, 8); rect(g, '#f4f0dc', -9, 20, 18, 7); }, // trak
    (g) => { rect(g, '#d8322a', -32, -32, 64, 64); rect(g, '#1a1020', -25, -24, 50, 23); rect(g, '#ffd98a', -25, -24, 50, 3); for (const x of [-14, 0, 14]) oval(g, x, -7, 5, 6, '#3a2430'); label(g, 'PROBINSYA', 0, 6, 52, 1.5, '#ffffff'); tail(g, -24, 20, 10, 12); tail(g, 24, 20, 10, 12); rect(g, '#f4f0dc', -9, 18, 18, 7); }, // bus
    (g) => { rect(g, '#c0281e', -32, -32, 64, 64); shape(g, '#1a1020', -20, -24, 20, -24, 24, -4, -24, -4); label(g, 'TODA', 0, 4, 34, 1.9, '#ffd23f'); tail(g, -22, 18, 12, 12); tail(g, 22, 18, 12, 12); oval(g, 0, 24, 9, 9, '#14101a'); }, // tricycle
  ];
  const MARKS = {
    back: (i) => DA.sprite('likod' + i, 64, (g) => TRAFFIC[i](g)),
    stripes: () => DA.sprite('stripes', 64, (g) => {
      g.fillStyle = '#1a1500';
      for (let i = 0; i < 3; i++) { const x = -32 + (i * 64) / 3; quad(g, x + 9, -32, x + 19, -32, x + 11, 32, x + 1, 32); g.fill(); }
    }),
    tarp: () => DA.sprite('trapal', 64, (g) => { // blue trapal with a fringe of banderitas
      rect(g, '#1f5fc8', -32, -32, 64, 64); for (const x of [-24, -8, 9, 25]) rect(g, '#2f76e6', x, -32, 5, 64); rect(g, '#bcd8ff', -32, -32, 64, 3);
      for (let i = 0; i < 6; i++) shape(g, i % 2 ? '#ffffff' : '#8fd0ff', -32 + i * 10.7, 20, -21.3 + i * 10.7, 20, -26.6 + i * 10.7, 32);
    }),
    arrow: (color, dir) => DA.sprite('arrow' + color + dir, 64, (g) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(-27, -dir * 16); g.lineTo(27, -dir * 16); g.lineTo(0, dir * 22); g.fill();
    }),
  };

  // ---- Hazards --------------------------------------------------------------
  /** Solid box. Only faces that can be seen are drawn. */
  const box = (ctx, x0, x1, h0, h1, z, depth, color) => {
    const zb = z + depth, fx0 = sx(x0, z), fx1 = sx(x1, z), ft = sy(h1, z), fb = sy(h0, z);
    const bx0 = sx(x0, zb), bx1 = sx(x1, zb), bt = sy(h1, zb), bb = sy(h0, zb);
    const s = scaleAt(z);
    // Faces are plain fills and edges single lines: much cheaper than stroked
    // polygons. Distant boxes skip the parts nobody can make out.
    const face = (shade, ...pts) => { quad(ctx, ...pts); ctx.fillStyle = DA.mix(P.bg, color, shade); ctx.fill(); };
    if (bt < ft) face(0.95, fx0, ft, fx1, ft, bx1, bt, bx0, bt);                    // top
    if (z < 2000) {
      if (bb > fb + 1) face(0.2, fx0, fb, fx1, fb, bx1, bb, bx0, bb);               // underside
      if (bx0 < fx0) face(0.3, fx0, ft, bx0, bt, bx0, bb, fx0, fb);                 // left side
      if (bx1 > fx1) face(0.3, fx1, ft, bx1, bt, bx1, bb, fx1, fb);                 // right side
    }
    ctx.fillStyle = DA.mix(P.bg, color, 0.66);
    ctx.fillRect(fx0, ft, fx1 - fx0, fb - ft);
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.2, 4 * s);
    ctx.strokeRect(fx0, ft, fx1 - fx0, fb - ft);
    if (z < 1300 && bt < ft) { seg(ctx, bx0, bt, bx1, bt); seg(ctx, fx0, ft, bx0, bt); seg(ctx, fx1, ft, bx1, bt); }
    return { x: fx0, y: ft, w: fx1 - fx0, h: fb - ft, s };
  };
  const halo = (ctx, x, h, z, w, color, a) => { // cheap stretched glow behind a hazard
    const s = scaleAt(z), g = DA.glowSprite(color), W = w * s, H = 260 * s;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.drawImage(g.canvas, sx(x, z) - W / 2, sy(h, z) - H / 2, W, H);
    ctx.globalCompositeOperation = 'source-over';
  };

  /** o: {kind, x, w (lanes wide), d}. Red traffic, yellow harang, blue trapal. */
  Art.hazard = (ctx, o, z, time) => {
    const a = fog(z);
    if (a <= 0 || z < -400) return;
    const x = o.sx, hw = (o.w * R.laneW) / 2 - 8, x0 = x - hw, x1 = x + hw;
    if (z < 0) ctx.globalAlpha = 0.55; // already passed: do not hide the player
    if (o.kind === 'wall') {
      halo(ctx, x, 70, z, o.w * 100 + 170, P.wall, a * 0.55);
      ctx.globalAlpha = z < 0 ? 0.45 : a;
      const f = box(ctx, x0, x1, 0, 150, z, 70, P.wall), cell = f.w / o.w, pick = Math.floor(o.d / 97);
      for (let i = 0; i < o.w; i++) ctx.drawImage(MARKS.back((pick + i) % 3).canvas, f.x + i * cell + cell * 0.03, f.y + f.h * 0.02, cell * 0.94, f.h * 0.96);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, 9 * f.s); ctx.lineCap = 'round';
      if (o.from && z > 0) { // cutting in: chevrons show which way
        const dir = Math.sign(o.x - o.from), y = f.y - 26 * f.s;
        for (let i = 0; i < 3; i++) { const cx = f.x + f.w / 2 + dir * (i - 1) * 24 * f.s, q = 10 * f.s; ctx.beginPath(); ctx.moveTo(cx - dir * q, y - q); ctx.lineTo(cx, y); ctx.lineTo(cx - dir * q, y + q); ctx.stroke(); }
      }
    } else if (o.kind === 'hurdle') {
      halo(ctx, x, 20, z, o.w * 100 + 130, P.hurdle, a * 0.5);
      ctx.globalAlpha = z < 0 ? 0.45 : a;
      const f = box(ctx, x0, x1, 0, 46, z, 34, P.hurdle);
      stripes(ctx, f, o.w);
      if (z > 0 && z < 2400) for (const q of [f.x, f.x + f.w]) DA.glow(ctx, q, f.y, 26 * f.s, '#ffb020', Math.sin(time * 16 + q) > 0 ? 1 : 0.35); // blinkers
      arrows(ctx, f, o.w, -1, f.y - 34 * f.s, P.hurdle, time);
    } else {
      halo(ctx, x, 130, z, o.w * 100 + 130, P.beam, a * 0.5);
      ctx.globalAlpha = z < 0 ? 0.3 : a;
      const s = scaleAt(z);
      ctx.strokeStyle = '#c4a75c'; ctx.lineWidth = Math.max(1.2, 9 * s); // kawayan poles
      seg(ctx, sx(x0, z), sy(0, z), sx(x0, z), sy(75, z)); seg(ctx, sx(x1, z), sy(0, z), sx(x1, z), sy(75, z));
      const f = box(ctx, x0, x1, 72, 190, z, 40, P.beam), cell = f.w / o.w;
      for (let i = 0; i < o.w; i++) ctx.drawImage(MARKS.tarp().canvas, f.x + i * cell, f.y, cell + 0.5, f.h);
      if (o.w > 2 && z < 2200) label(ctx, 'BARANGAY FIESTA', f.x + f.w / 2, f.y + f.h * 0.24, f.w * 0.8, 5 * f.s, '#ffffff');
      arrows(ctx, f, o.w, 1, f.y + f.h * (o.w > 2 ? 0.62 : 0.5), '#ffffff', time);
    }
    ctx.globalAlpha = 1;
  };
  const stripes = (ctx, f, lanes) => {
    const m = MARKS.stripes(), cell = f.w / lanes;
    for (let i = 0; i < lanes; i++) ctx.drawImage(m.canvas, f.x + i * cell, f.y, cell, f.h);
  };
  /** Up arrows = jump, down arrows = slide. */
  const arrows = (ctx, f, lanes, dir, y, color, time) => {
    const m = MARKS.arrow(color, dir), q = 40 * f.s, cell = f.w / lanes, bob = Math.sin(time * 14) * 5 * f.s;
    for (let i = 0; i < lanes; i++) ctx.drawImage(m.canvas, f.x + (i + 0.5) * cell - q / 2, y - q / 2 + bob, q, q);
  };

  Art.orb = (ctx, o, z, time) => { // pamasahe: glowing green fare tokens
    const a = fog(z);
    if (a <= 0 || z < -200) return;
    const s = scaleAt(z), k = 1 + 0.12 * Math.sin(time * 9 + o.d * 0.01);
    const sp = DA.sprite('pamasahe', 90, (g) => {
      DA.glow(g, 0, 0, 44, P.orb, 1);
      oval(g, 0, 0, 20, 20, '#0d7a3c'); oval(g, 0, 0, 17, 17, P.orb); oval(g, -3, -4, 12, 11, '#c8ffdc');
      DA.text(g, '₱', 0, 0.5, { size: 3.1, align: 'center', color: '#075a2c' });
    });
    ctx.globalAlpha = a;
    DA.drawSprite(ctx, sp, sx(o.x, z), sy(o.h, z), s * k);
    ctx.globalAlpha = 1;
  };

  // ---- The habal-habal --------------------------------------------------------
  /** Seen from behind: driver, angkas, and a chicken that did not ask for this. */
  const motor = (slide) => DA.sprite('habal' + slide, 230, (g) => {
    const c = document.createElement('canvas'); // painted apart, then stamped with a glowing rim
    c.width = c.height = g.canvas.width;
    const q = c.getContext('2d');
    q.setTransform(g.getTransform()); q.lineJoin = q.lineCap = 'round';
    if (slide) { q.translate(0, 13); q.scale(1.12, 0.6); } // everybody ducks
    line(q, '#c9d4e6', 5, -36, -40, 36, -40); // manibela
    for (const d of [-1, 1]) { line(q, '#8a90a0', 3, d * 32, -40, d * 38, -58); oval(q, d * 40, -62, 9, 6, '#dff0ff'); line(q, '#2f5fa8', 12, d * 16, -62, d * 30, -44); }
    oval(q, -4, -58, 21, 22, '#2f5fa8'); oval(q, -7, -88, 16, 17, '#f4f4f0'); rect(q, '#d8322a', -10, -104, 6, 26); // driver
    for (const d of [-1, 1]) { line(q, '#3a4668', 13, d * 13, -14, d * 27, 2, d * 23, 18); oval(q, d * 24, 22, 9, 5, '#1c1a24'); line(q, '#7a8090', 4, d * 8, 20, d * 28, 22); }
    line(q, '#c9d4e6', 7, 15, 12, 25, 27); // tambutso
    q.beginPath(); q.roundRect(-8, -4, 16, 34, 7); q.fillStyle = '#101018'; q.fill(); for (let y = 0; y < 28; y += 6) line(q, '#34343f', 2, -6, y, 6, y + 2);
    shape(q, '#d8322a', -17, -16, 17, -16, 12, 7, -12, 7); rect(q, '#ffffff', -10, 5, 20, 8); label(q, 'HABAL', 0, 9, 17, 1, '#1a1a24');
    oval(q, 0, -4, 8, 5, '#ff3b2c'); oval(q, 0, -4, 4, 2.4, '#ffe0d0');
    oval(q, 0, -20, 21, 8, '#1c1a24');
    q.beginPath(); q.roundRect(-20, -62, 40, 44, 13); q.fillStyle = '#f0a030'; q.fill(); // angkas
    for (const d of [-1, 1]) line(q, '#d88a20', 10, d * 18, -52, d * 24, -36, d * 13, -28);
    q.beginPath(); q.roundRect(-13, -56, 26, 30, 7); q.fillStyle = '#2e8a56'; q.fill(); rect(q, '#246c44', -8, -40, 16, 10); // backpack
    oval(q, 4, -76, 16, 16, '#ff7a2c'); rect(q, '#ffffff', -12, -76, 32, 5); oval(q, 4, -62, 9, 4, '#b57a4e');
    shape(q, '#c89a4e', 24, -26, 50, -26, 46, -2, 28, -2); line(q, '#8a642a', 2, 25, -18, 49, -18); line(q, '#8a642a', 2, 27, -10, 47, -10); // bayong
    oval(q, 38, -32, 9, 9, '#ffffff'); oval(q, 41, -43, 6, 6, '#ffffff'); shape(q, '#ffb020', 46, -44, 54, -41, 46, -39); for (const x of [38, 41, 44]) oval(q, x, -50, 2.6, 3, '#e8322a'); oval(q, 43, -44, 1.4, 1.4, '#1a1a24');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.shadowColor = P.trail; g.shadowBlur = 14;
    g.drawImage(c, 0, 0); g.drawImage(c, 0, 0);
  });
  Art.rider = (ctx, x, y, scale, lean) => { DA.glow(ctx, x, y, 130 * scale, P.trail, 0.5); DA.drawSprite(ctx, motor(0), x, y, scale, scale, lean || 0.001); };

  /** pts: recent {x, h, back} samples, newest first: tail-light streaks. */
  Art.trail = (ctx, pts, color) => {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'butt';
    for (const side of [-24, 0, 24]) for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], k = 1 - i / pts.length;
      ctx.strokeStyle = DA.rgba(side ? color : '#ff4a2c', k * 0.7);
      ctx.lineWidth = (side ? 6 : 20) * k * scaleAt(-p.back);
      seg(ctx, sx(p.x + side, -p.back), sy(p.h + 12, -p.back), sx(q.x + side, -q.back), sy(q.h + 12, -q.back));
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  Art.player = (ctx, x, h, p, time, shields) => {
    const s = scaleAt(0), X = sx(x, 0), Y = sy(h + 30, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; // shadow shows the height
    const sw = 40 * s * (1 - h / 330);
    ctx.beginPath(); ctx.ellipse(X, sy(0, 0), sw, sw * 0.24, 0, 0, DA.TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    DA.glow(ctx, X, Y - 10 * s, 110 * s, P.trail, 0.4);
    ctx.globalCompositeOperation = 'source-over';
    if (p.invuln > 0 && Math.floor(time * 22) % 2) ctx.globalAlpha = 0.35;
    DA.drawSprite(ctx, motor(p.slide > 0 ? 1 : 0), X, Y + (h > 0 ? 0 : Math.sin(time * 55) * 1.1), s, s, DA.clamp(p.vx / 2600, -0.42, 0.42) || 0.001);
    ctx.globalAlpha = 1;
    DA.glow(ctx, X, Y - 4 * s, 26 * s, '#ff3b2c', 0.9); // ilaw sa likod
    if (shields > 0) {
      ctx.strokeStyle = DA.rgba(P.trail, 0.2 + shields * 0.12 + 0.06 * Math.sin(time * 6)); ctx.lineWidth = 2 + shields;
      ctx.beginPath(); ctx.ellipse(X, Y - (p.slide > 0 ? 10 : 32) * s, 62 * s, (p.slide > 0 ? 52 : 84) * s, 0, 0, DA.TAU); ctx.stroke();
    }
  };

  /** Light streaks rushing past, longer the faster you go. list: {x,h,d} */
  Art.streaks = (ctx, list, dist, len, color, alpha) => {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const s of list) {
      const z = s.d - dist;
      if (z < -430 || z > 2600) continue;
      const far = z + len;
      ctx.strokeStyle = DA.rgba(s.white ? '#ffffff' : color, alpha * DA.clamp((2600 - z) / 1200, 0, 1));
      ctx.lineWidth = Math.min(6, 3.2 * scaleAt(z));
      seg(ctx, sx(s.x, z), sy(s.h, z), sx(s.x, far), sy(s.h, far));
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  /** A helmet: one spare hit. */
  Art.shieldIcon = (ctx, x, y, r, on) => {
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.86, Math.PI * 0.14); ctx.lineTo(x + r * 0.7, y + r * 0.8); ctx.lineTo(x - r * 0.7, y + r * 0.8); ctx.closePath();
    ctx.fillStyle = on ? P.trail : 'rgba(6,9,20,0.7)'; ctx.fill();
    ctx.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = on ? '#1a1430' : 'rgba(255,255,255,0.15)'; ctx.fillRect(x - r * 0.62, y - r * 0.15, r * 1.24, r * 0.42);
  };
})(window.DA, window.ND);
