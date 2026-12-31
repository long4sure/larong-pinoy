/* brand/brand.js - the Tara Laro logo, icon and Facebook pictures, drawn in code.
 * Colours, sunburst, banderitas, trim and lettering all follow the launcher
 * (index.html), so change them there and here together. */
(function (DA) {
  'use strict';
  const DILAW = '#ffd21f', ARAW = '#ffb400', PULA = '#e3262e', ASUL = '#0b57c4', LANGIT = '#18a7e8', LUNTIAN = '#0f9a4b', ROSAS = '#ff5fa2', TINTA = '#1d1140', PUTI = '#ffffff', TAU = DA.TAU;
  const FLAGS = [PULA, PUTI, ASUL, ROSAS, LUNTIAN];
  const FONT = '"Arial Black", "Segoe UI Black", Impact, sans-serif';

  // ---- Building blocks ---------------------------------------------------------
  const ink = (g, w) => { if (w) { g.strokeStyle = TINTA; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };
  const rr = (g, x, y, w, h, r, fill, line = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); ink(g, line); };
  const oval = (g, x, y, a, b, fill, line = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); ink(g, line); };
  const shape = (g, pts, fill, line = 0) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); ink(g, line); };

  /** The launcher's sunburst: rays of 9 degrees. Fills whatever is clipped. */
  const sunburst = (g, x, y, r, rays = 20) => {
    g.fillStyle = DILAW; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = ARAW; g.beginPath();
    for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU - Math.PI / 2 - TAU / rays / 4; g.moveTo(x, y); g.arc(x, y, r * 1.5, a, a + TAU / rays / 2); g.closePath(); }
    g.fill();
  };

  /** Banderitas hung along a curve: at(k) gives [x, y] for k from 0 to 1. */
  const banderitas = (g, at, n, size, first = 0) => {
    g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(...at(i / 60)); ink(g, size * 0.09);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, [x, y] = at(k), [x1, y1] = at(k - 0.004), [x2, y2] = at(k + 0.004);
      g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y1, x2 - x1));
      shape(g, [-size / 2, 0, size / 2, 0, 0, size * 1.2], FLAGS[(i + first) % 5], size * 0.075); g.restore();
    }
  };
  const swag = (x0, x1, y, dip) => (k) => [x0 + (x1 - x0) * k, y + 4 * dip * k * (1 - k)];

  /** Lettering: thick outline, then a two-colour drop, exactly like the page title. */
  const word = (g, str, x, y, size, fill, edge) => {
    g.save();
    g.font = '900 ' + size + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    if ('letterSpacing' in g) g.letterSpacing = -size * 0.02 + 'px';
    const layer = (dx, dy, color, w) => { g.strokeStyle = g.fillStyle = color; g.lineWidth = w; g.strokeText(str, x + dx * size, y + dy * size); g.fillText(str, x + dx * size, y + dy * size); };
    for (let i = 5; i >= 0; i--) layer(0.05 + 0.04 * (i / 5), 0.06 + 0.05 * (i / 5), ASUL, size * 0.15);
    for (let i = 5; i >= 0; i--) layer(0.05 * (i / 5), 0.06 * (i / 5), TINTA, size * 0.15);
    layer(0, 0, edge, size * 0.1);
    g.fillStyle = fill; g.fillText(str, x, y);
    g.restore();
  };
  const fit = (g, str, width) => { g.font = '900 100px ' + FONT; return (100 * width) / (g.measureText(str).width - 100 * 0.02 * str.length); };

  /** TARA over LARO, tilted. `width` is roughly how wide the pair is. */
  const wordmark = (g, x, y, width) => {
    const size = Math.min(fit(g, 'TARA', width), fit(g, 'LARO', width));
    g.save(); g.translate(x, y); g.rotate(-0.052);
    word(g, 'TARA', -size * 0.05, -size * 0.09, size, PUTI, PULA);
    word(g, 'LARO', size * 0.05, size * 0.79, size, PULA, PUTI);
    g.restore();
  };

  /** Painted jeepney trim: a red band with yellow and pink points, chrome either side. */
  const palamuti = (g, x, y, w, h) => {
    const e = h / 6, s = (h - e * 2) * 2;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#eef3f8'; g.fillRect(x, y, w, h); g.fillStyle = PULA; g.fillRect(x, y + e, w, h - e * 2);
    for (let i = -1; i * s < w + s; i++) { const q = x + i * s; shape(g, [q, y + e, q + s, y + e, q + s / 2, y + h - e], DILAW); shape(g, [q + s / 2, y + h - e, q + s * 1.5, y + h - e, q + s, y + e], ROSAS); }
    g.restore();
  };

  // ---- Assets --------------------------------------------------------------------
  const logo = (g, w) => {
    const c = w / 2, r = w * 0.43;
    g.save(); g.beginPath(); g.arc(c, c, r, 0, TAU); g.clip(); sunburst(g, c, c, r);
    banderitas(g, swag(c - r, c + r, c - r * 0.6, r * 0.13), 13, w * 0.056);
    banderitas(g, swag(c - r, c + r, c - r * 0.82, r * 0.1), 13, w * 0.056, 2);
    g.restore();
    g.beginPath(); g.arc(c, c, r, 0, TAU); g.strokeStyle = TINTA; g.lineWidth = w * 0.036; g.stroke();
    g.beginPath(); g.arc(c, c, r, 0, TAU); g.strokeStyle = PUTI; g.lineWidth = w * 0.014; g.stroke();
    wordmark(g, c - w * 0.008, c + w * 0.035, w * 0.82);
  };

  /** Icon: one letter of the wordmark on the sunburst. Tiny sizes drop the detail. */
  const icon = (round) => (g, w) => {
    const tiny = w <= 20, small = w <= 48;
    g.save();
    if (round) { g.beginPath(); g.roundRect(0, 0, w, w, w * 0.2); g.clip(); }
    if (tiny) { g.fillStyle = DILAW; g.fillRect(0, 0, w, w); } else sunburst(g, w / 2, w / 2, w, small ? 10 : 16);
    // The T is built from boxes, so it lands on whole pixels and stays sharp at 16
    const u = w / 16, q = (v) => (small ? Math.round(v * u) : v * u), T = (dx, dy, grow, color) => {
      g.fillStyle = color; g.beginPath();
      g.rect(q(2.5 + dx) - grow, q(2.5 + dy) - grow, q(11) + grow * 2, q(4) + grow * 2);
      g.rect(q(6 + dx) - grow, q(2.5 + dy) - grow, q(4) + grow * 2, q(11) + grow * 2); g.fill();
    };
    const e = small ? Math.max(1, Math.round(u * 0.8)) : u * 0.8;
    if (!small) { g.translate(w / 2, w / 2); g.rotate(-0.052); g.translate(-w / 2, -w / 2); }
    if (!tiny) for (let i = 12; i > 0; i--) T(0.95 * (i / 12) + 0.1, 0.95 * (i / 12) + 0.1, e, ASUL);
    if (!tiny) T(0.5, 0.5, e, TINTA); T(0, 0, e, tiny ? TINTA : PUTI); T(0, 0, 0, PULA);
    g.restore();
  };

  const profile = (g, w) => {
    const c = w / 2;
    sunburst(g, c, c, c, 20);
    // Facebook shows a circle: everything that matters sits inside 90% of it
    const v = g.createRadialGradient(c, c, w * 0.36, c, c, w * 0.72); v.addColorStop(0, 'rgba(255,140,0,0)'); v.addColorStop(1, 'rgba(255,110,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, w, w);
    banderitas(g, swag(-20, w + 20, w * 0.1, w * 0.045), 17, w * 0.062, 2);
    banderitas(g, swag(-20, w + 20, w * 0.175, w * 0.055), 17, w * 0.062);
    wordmark(g, c - w * 0.006, w * 0.515, w * 0.76);
    palamuti(g, 0, w * 0.845, w, w * 0.05); g.fillStyle = ASUL; g.fillRect(0, w * 0.895, w, w * 0.105);
  };

  // ---- Cover ---------------------------------------------------------------------
  /** Draws a character apart, then sets it down with a sticker edge, so art from
   *  five different games looks like one set. x,y = feet; draw() works around 0,0. */
  const sticker = (g, x, y, w, h, draw) => {
    const pad = 16, c = document.createElement('canvas'), s = document.createElement('canvas');
    c.width = s.width = w + pad * 2; c.height = s.height = h + pad * 2;
    const q = c.getContext('2d'), glow = DA.glow; q.translate(w / 2 + pad, h + pad);
    DA.glow = () => {}; draw(q); DA.glow = glow; // night-time glows would leave a dark box in daylight
    const m = s.getContext('2d'), img = (m.drawImage(c, 0, 0), m.getImageData(0, 0, s.width, s.height));
    for (let i = 3; i < img.data.length; i += 4) { img.data[i - 3] = img.data[i - 2] = img.data[i - 1] = 255; img.data[i] = img.data[i] > 150 ? 255 : 0; } // hard edge, no soft glow
    m.putImageData(img, 0, 0);
    const X = x - w / 2 - pad, Y = y - h - pad;
    for (let i = 0; i < 28; i++) g.drawImage(s, X + Math.cos((i / 28) * TAU) * 5, Y + Math.sin((i / 28) * TAU) * 5);
    g.drawImage(c, X, Y);
  };
  const jeepney = (g) => { // front view, the star of the launcher. About 330 x 250, wheels on 0
    for (const s of [-1, 1]) { rr(g, s * 108 - 23, -44, 46, 44, 11, '#26222e', 4); for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(s * 130, -196 - i * 5); g.lineTo(s * 152, -210); ink(g, 5); } rr(g, s * 154 - 11, -226, 22, 34, 6, '#dff3ff', 4); }
    rr(g, -124, -252, 248, 20, 9, '#d7dfe8', 4); rr(g, -136, -240, 272, 48, 9, PULA, 4.5); rr(g, -124, -232, 248, 32, 5, TINTA);
    DA.text(g, 'TARA LARO', 0, -216, { size: 3.6, align: 'center', color: '#ffe14d' });
    rr(g, -130, -192, 260, 92, 8, DILAW, 4.5);
    for (const s of [-1, 1]) { rr(g, s * 61 - 53, -184, 106, 68, 7, '#25324a', 4); shape(g, [s * 61 - 38, -182, s * 61 - 8, -182, s * 61 - 34, -118, s * 61 - 50, -118], 'rgba(255,255,255,0.22)'); }
    rr(g, 34, -138, 54, 22, 8, LANGIT, 3); oval(g, 61, -152, 17, 18, '#b9783f', 3.5); g.beginPath(); g.arc(61, -156, 17, Math.PI, 0); g.fillStyle = '#231510'; g.fill(); oval(g, 55, -151, 2.4, 3, TINTA); oval(g, 67, -151, 2.4, 3, TINTA); g.beginPath(); g.arc(61, -146, 6, 0.2, Math.PI - 0.2); ink(g, 2.4);
    for (let i = 0; i < 9; i++) shape(g, [-112 + i * 25, -192, -92 + i * 25, -192, -102 + i * 25, -176], FLAGS[i % 5], 2);
    rr(g, -118, -108, 236, 82, 15, '#e8edf2', 4.5); rr(g, -46, -96, 92, 54, 6, '#8893a0', 3.5); for (let i = 0; i < 7; i++) rr(g, -38 + i * 11.6, -92, 6, 46, 2, '#f4f8fb');
    for (const s of [-1, 1]) { oval(g, s * 82, -70, 26, 26, PUTI, 4.5); oval(g, s * 82, -70, 16, 16, '#fff3a8', 3); }
    for (let i = 0; i < 5; i++) { rr(g, -58 + i * 29 - 2.5, -124, 5, 18, 1, '#d7dfe8', 2); oval(g, -58 + i * 29, -127, 7, 7, FLAGS[i], 2.5); }
    rr(g, -130, -34, 260, 19, 7, LANGIT, 4.5); for (let i = 0; i < 9; i++) shape(g, [-116 + i * 26, -32, -92 + i * 26, -32, -104 + i * 26, -18], i % 2 ? DILAW : PUTI);
  };
  const palm = (g, x, y, k) => {
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 14 * k, y - 90 * k, x + 8 * k, y - 170 * k); ink(g, 21 * k); g.strokeStyle = '#a8703a'; g.lineWidth = 14 * k; g.stroke();
    for (const [w, c] of [[17, TINTA], [10, '#1fa05a']]) for (const [dx, dy] of [[-88, 20], [-74, -26], [-28, -54], [34, -54], [78, -24], [92, 22]]) { g.beginPath(); g.moveTo(x + 8 * k, y - 170 * k); g.quadraticCurveTo(x + dx * 0.6 * k, y + (dy - 200) * k, x + dx * k, y + (dy - 164) * k); g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.stroke(); }
  };
  const kubo = (g, x, y, k) => {
    g.save(); g.translate(x, y); g.scale(k, k);
    for (const d of [-52, 0, 52]) rr(g, d - 5, -44, 10, 44, 1, '#8a5a34', 3.5);
    rr(g, -66, -104, 132, 64, 3, '#e0b067', 4); for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-66 + i * 22, -102); g.lineTo(-66 + i * 22, -42); g.strokeStyle = 'rgba(120,70,30,0.4)'; g.lineWidth = 3; g.stroke(); }
    rr(g, -44, -90, 36, 32, 2, '#4a2f20', 3.5); rr(g, 14, -92, 32, 52, 2, '#7a5234', 3.5);
    shape(g, [-94, -94, -42, -166, 42, -166, 94, -94], '#b98336', 4.5); g.restore();
  };

  const cover = (g, w, h) => {
    const cx = w / 2, road = h - 128;
    // Facebook trims the sides on phones (about 265 px each), so names and heroes stay between them
    sunburst(g, cx, h * 0.42, w * 0.56, 40);
    const v = g.createRadialGradient(cx, h * 0.35, 200, cx, h * 0.35, 980); v.addColorStop(0, 'rgba(255,140,0,0)'); v.addColorStop(1, 'rgba(255,110,0,0.5)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) banderitas(g, swag(j * cx, (j + 1) * cx, 2 + i * 6, 20 + i * 20), 20, 32, i * 2 + j);
    palm(g, 74, road + 14, 1.2); palm(g, w - 66, road + 14, 1.15); kubo(g, 214, road + 12, 1); kubo(g, w - 216, road + 12, 1);
    g.fillStyle = LUNTIAN; g.fillRect(0, road + 4, w, 16); g.fillStyle = TINTA; g.fillRect(0, road + 1, w, 5);
    g.fillStyle = '#cdc3b2'; g.fillRect(0, road + 18, w, h); g.fillStyle = 'rgba(29,17,64,0.28)'; g.fillRect(0, road + 18, w, 5);
    palamuti(g, 0, h - 34, w, 34);

    const size = fit(g, 'TARA LARO', 800); // one line, both colours
    g.save(); g.translate(cx, 212); g.rotate(-0.026); g.font = '900 ' + size + 'px ' + FONT; g.letterSpacing = -size * 0.02 + 'px';
    const a = g.measureText('TARA').width, b = g.measureText('LARO').width, gap = size * 0.3, x0 = -(a + b + gap) / 2; g.letterSpacing = '0px';
    word(g, 'TARA', x0 + a / 2, 0, size, PUTI, PULA); word(g, 'LARO', x0 + a + gap + b / 2, 0, size, PULA, PUTI); g.restore();
    g.font = '700 29px "Trebuchet MS", "Segoe UI", sans-serif'; const tag = 'Mga laro, araw-araw — gawa sa Pinas', tw = g.measureText(tag).width;
    rr(g, cx - tw / 2 - 26, 252, tw + 52, 50, 8, TINTA); g.fillStyle = PUTI; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, cx, 278);

    const y = h - 48, shade = (x, r) => oval(g, x, y, r, r * 0.17, 'rgba(29,17,64,0.3)');
    SA.CONFIG.palette.player = ND.CONFIG.palette.trail = TINTA; // these two carry a night-time glow in their games
    const still = (type, r, dx = 0) => ({ type, r, color: TINTA, x: 0, y: 0, px: 0, py: 0, vx: dx, vy: 0, flash: 0, age: 9, phase: 0, hp: 1, maxHp: 1, charge: 0, telegraph: 0, look: 1.4 });
    const kid = (who, pose, x, k, o) => { sticker(g, x, y + 8, 170 * k, 150 * k, (q) => { q.translate(0, -8); PT.Art.kid(q, who, pose, 0, 0, k, o); }); };

    // Left: Gabi ng Aswang and Harurot Habal
    sticker(g, 372, 372, 250, 170, (q) => { q.translate(0, -84); SA.Art.enemy(q, still('runner', 58), 1, 0); });
    shade(182, 56); sticker(g, 182, y + 6, 180, 190, (q) => { q.translate(0, -56); q.scale(2.5, 2.5); q.save(); SA.Art.player(q, { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, aim: 0, invuln: 0 }, 1, 0); q.restore(); });
    shade(350, 60); sticker(g, 350, y + 6, 220, 220, (q) => { q.translate(0, -74); SA.Art.enemy(q, still('drone', 62, 1), 1, 0); });
    shade(520, 62); sticker(g, 520, y + 4, 200, 240, (q) => { q.translate(0, -54); ND.Art.rider(q, 0, 0, 1.75, 0.001); });
    // Middle: the jeepney
    shade(cx, 172); sticker(g, cx, y + 8, 350, 275, (q) => { q.translate(0, -6); q.scale(0.93, 0.93); jeepney(q); });
    // Right: Sari-sari Tindera (busts, so they stand behind the counter) and Patintero
    sticker(g, 1076, y - 40, 170, 250, (q) => ST.Art.suki(q, 'aling', 0, 0, 34, 1.03));
    rr(g, 1000, y - 62, 152, 66, 7, LUNTIAN, 5); rr(g, 992, y - 74, 168, 18, 6, '#22b765', 5); DA.text(g, 'PABILI PO!', 1076, y - 29, { size: 2.3, align: 'center', color: '#fff4c8' });
    ['itlog', 'kape'].forEach((id, i) => ST.Art.item(g, id, 1020 + i * 112, y - 92, 0.52));
    kid('ako', 'run0', 1228, 1.32, {}); kid('t0', 'abot', 1346, 1.32, { flip: true });
    // Extras for wide screens only
    kid('f0', 'saya0', 1478, 1.05, {}); kid('f3', 'saya1', 1572, 1.05, {}); kid('f2', 'saya0', 62, 1.05, {});
  };

  // ---- The list the page shows and tools/brand.js exports --------------------------
  const LIST = [
    { file: 'logo.png', w: 1024, h: 1024, draw: logo, note: 'Logo, transparent background' },
    { file: 'fb-profile.png', w: 1080, h: 1080, draw: profile, note: 'Facebook profile picture' },
    { file: 'fb-cover.png', w: 1640, h: 624, draw: cover, note: 'Facebook cover photo' },
    { file: 'apple-touch-icon.png', w: 180, h: 180, draw: icon(false), note: 'Phone home-screen icon' },
    { file: 'favicon.png', w: 32, h: 32, draw: icon(true), ico: true, note: 'Browser tab icon' },
    { file: 'favicon-16', w: 16, h: 16, draw: icon(true), ico: true, note: 'Inside favicon.ico only' },
    { file: 'favicon-48', w: 48, h: 48, draw: icon(true), ico: true, note: 'Inside favicon.ico only' },
  ];
  window.TL_BRAND = LIST.map((a) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: a.w, height: a.h, className: 'malinaw' });
    a.draw(canvas.getContext('2d'), a.w, a.h);
    const fig = document.createElement('figure'), cap = document.createElement('figcaption');
    cap.textContent = `${a.file} - ${a.w} x ${a.h} - ${a.note}`;
    fig.append(cap, canvas); document.getElementById('assets').append(fig);
    return { file: a.file, w: a.w, h: a.h, ico: !!a.ico, canvas };
  });
})(window.DA);
