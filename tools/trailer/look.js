/* tools/trailer/look.js - what the trailer draws: lettering, sunburst, frames, subtitles, barkada, transitions.
 * Colours and lettering follow the logo (brand/brand.js), so change them there and here together.
 * Everything works in a 720 x 1280 space. Phones cover the top and bottom of a Reel with buttons,
 * so words stay between y 130 and y 1040 and only the barkada stands lower. */
(function (DA) {
  'use strict';
  const T = (DA.trailer = DA.trailer || {}), L = (T.look = {});
  const DILAW = '#ffd21f', ARAW = '#ffb400', PULA = '#e3262e', ASUL = '#0b57c4', LUNTIAN = '#0f9a4b', ROSAS = '#ff5fa2', TINTA = '#1d1140', PUTI = '#ffffff', TAU = DA.TAU;
  const FLAGS = [PULA, PUTI, ASUL, ROSAS, LUNTIAN], FONT = '"Arial Black", "Segoe UI Black", Impact, sans-serif', BASA = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const W = 720, H = 1280, clamp = DA.clamp;
  /** 0 to 1 with a little overshoot, for things that pop in. */
  const pop = (L.pop = (t, dur = 0.34) => { const k = clamp(t / dur, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; });
  const out = (t, dur) => 1 - Math.pow(1 - clamp(t / dur, 0, 1), 3);

  // ---- Lettering ---------------------------------------------------------------
  const ruler = document.createElement('canvas').getContext('2d');
  const widthOf = (str, size, font = FONT, weight = 900) => { ruler.font = weight + ' ' + size + 'px ' + font; return ruler.measureText(str).width; };
  const cache = new Map();
  const cached = (key, w, h, draw) => {
    let c = cache.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * 1.8); c.height = Math.ceil(h * 1.8); const g = c.getContext('2d'); g.scale(1.8, 1.8); g.translate(w / 2, h / 2); draw(g); cache.set(key, c); c.w = w; c.h = h; }
    return c;
  };
  /** One word or line in the logo's lettering, centred on 0,0. */
  const word = (str, size, fill, edge) => cached([str, size, fill, edge].join('|'), widthOf(str, size) + size * 0.7, size * 1.7, (g) => {
    g.font = '900 ' + size + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const y = size * 0.36, layer = (dx, dy, color, w) => { g.strokeStyle = g.fillStyle = color; g.lineWidth = w; g.strokeText(str, dx * size, y + dy * size); g.fillText(str, dx * size, y + dy * size); };
    for (let i = 5; i >= 0; i--) layer(0.05 + 0.04 * (i / 5), 0.06 + 0.05 * (i / 5), ASUL, size * 0.15);
    for (let i = 5; i >= 0; i--) layer(0.05 * (i / 5), 0.06 * (i / 5), TINTA, size * 0.15);
    layer(0, 0, edge, size * 0.1); g.fillStyle = fill; g.fillText(str, 0, y);
  });
  const put = (ctx, c, x, y, k = 1, rot = 0) => { if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.drawImage(c, -c.w / 2, -c.h / 2, c.w, c.h); ctx.restore(); };
  /** Title lines that pop in one after another and nod with the music. */
  L.title = (ctx, lines, y, t, nod, { max = 104, width = 640 } = {}) => {
    const size = Math.min(max, ...lines.map((s) => (100 * width) / (widthOf(s, 100) + 24)));
    lines.forEach((s, i) => put(ctx, word(s, Math.round(size), i % 2 ? PULA : PUTI, i % 2 ? PUTI : PULA), W / 2, y + i * size * 0.98, pop(t - 0.1 - i * 0.16) * (1 + nod * 0.025), -0.035));
  };
  /** The wordmark: TARA drops in, LARO follows. */
  L.logo = (ctx, y, t, nod, k = 1) => {
    const r = 262 * k * pop(t, 0.4);
    if (r > 0) {
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, y, r, 0, TAU); ctx.fillStyle = TINTA; ctx.fill(); ctx.beginPath(); ctx.arc(W / 2, y, r * 0.965, 0, TAU); ctx.fillStyle = PUTI; ctx.fill();
      ctx.beginPath(); ctx.arc(W / 2, y, r * 0.93, 0, TAU); ctx.fillStyle = TINTA; ctx.fill(); ctx.beginPath(); ctx.arc(W / 2, y, r * 0.9, 0, TAU); ctx.clip();
      rays(ctx, W / 2, y, 300 * k, [DILAW, ARAW], t * 0.25); L.flags(ctx, y - r * 0.62, 26 * k, 34 * k, t, 0); ctx.restore();
    }
    [['TARA', PUTI, PULA, -0.42, 0.2], ['LARO', PULA, PUTI, 0.42, 0.45]].forEach(([s, a, b, dy, at], i) => {
      const u = pop(t - at, 0.3), size = 196 * k;
      if (t > at) put(ctx, word(s, 196, a, b), W / 2 + (i ? 8 : -8) * k, y + dy * size + (1 - out(t - at, 0.3)) * -260, k * Math.max(0.2, u) * (1 + nod * 0.03), -0.052);
    });
  };

  // ---- Backgrounds ---------------------------------------------------------------
  const rays = (ctx, x, y, r, [a, b], turn) => {
    ctx.fillStyle = a; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.fillStyle = b; ctx.beginPath();
    for (let i = 0; i < 18; i++) { const q = (i / 18) * TAU + turn; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(q) * r * 1.5, y + Math.sin(q) * r * 1.5); ctx.lineTo(x + Math.cos(q + TAU / 36) * r * 1.5, y + Math.sin(q + TAU / 36) * r * 1.5); ctx.closePath(); }
    ctx.fill();
  };
  L.flags = (ctx, y, dip, size, t, first) => {
    const at = (k) => [k * W, y + 4 * dip * k * (1 - k) + Math.sin(t * 2.4 + k * 7) * 3];
    ctx.lineJoin = 'round'; ctx.strokeStyle = TINTA; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 30; i++) ctx.lineTo(...at(i / 30)); ctx.stroke();
    const n = Math.round(W / size / 1.25);
    for (let i = 0; i < n; i++) { const [x, q] = at((i + 0.5) / n), sway = Math.sin(t * 3 + i) * size * 0.12; ctx.beginPath(); ctx.moveTo(x - size / 2, q); ctx.lineTo(x + size / 2, q); ctx.lineTo(x + sway, q + size * 1.15); ctx.closePath(); ctx.fillStyle = FLAGS[(i + first) % 5]; ctx.fill(); ctx.stroke(); }
  };
  L.sunburst = (ctx, colors, t) => {
    rays(ctx, W / 2, 560, 900, colors, t * 0.18);
    L.flags(ctx, -6, 34, 46, t, 0); L.flags(ctx, 40, 44, 46, t + 1, 2);
  };
  L.place = (ctx, scene, t) => DA.scenery.draw(ctx, scene, { rect: { x: 0, y: 0, w: W, h: H }, foot: 930, t: t + 4, k: 1.3, w: 1280, h: 730, cx: W / 2, near: 1300 });

  // ---- Footage ---------------------------------------------------------------------
  /** A tilted photo of the game. draw(ctx, x, y, w, h) fills it. */
  L.frame = (ctx, x, y, w, h, tilt, k, draw) => {
    if (k <= 0) return;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(tilt); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2);
    const box = (d, r, color, dx = 0, dy = 0) => { ctx.beginPath(); ctx.roundRect(-d + dx, -d + dy, w + d * 2, h + d * 2, r); ctx.fillStyle = color; ctx.fill(); };
    const e = Math.min(1, w / 400); // thinner edges on small ones
    box(14 * e, 26 * e, ASUL, 14 * e, 16 * e); box(15 * e, 27 * e, TINTA); box(10 * e, 22 * e, PUTI);
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, 14 * e); ctx.clip(); draw(ctx, 0, 0, w, h);
    ctx.restore();
  };
  L.label = (ctx, lines, x, y, w, h) => { rays(ctx, x + w / 2, y + h / 2, w, [PULA, '#f0474e'], 0.1); lines.forEach((s, i) => put(ctx, word(s, 50, i % 2 ? DILAW : PUTI, TINTA), x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 56)); };
  /** Darkens the edges so words can be read over a full-screen game. */
  L.shade = (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, H); for (const [k, a] of [[0, 0.97], [0.13, 0.94], [0.2, 0.45], [0.36, 0.15], [0.5, 0.06], [0.7, 0.15], [1, 0.7]]) g.addColorStop(k, `rgba(10,4,30,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  L.clock = (ctx, sec, goal, y, since) => {
    const won = sec >= goal, s = Math.floor(Math.min(sec, goal)), str = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), beat = won ? 0 : Math.pow(1 - (sec % 1), 3);
    ctx.save(); ctx.translate(W / 2, y); const k = 1 + 0.1 * beat + (won ? 0.35 * Math.exp(-since * 5) + 0.08 : 0); ctx.scale(k, k);
    DA.text(ctx, str, 6, 8, { size: 23, align: 'center', color: TINTA, outline: true }); DA.text(ctx, str, 0, 0, { size: 23, align: 'center', color: won ? DILAW : goal - sec < 4 ? '#ff5a4a' : PUTI, outline: true }); ctx.restore();
  };

  // ---- Subtitles --------------------------------------------------------------------
  /** Splits a line in up to three rows of similar length. */
  const rows = (str, size, max) => {
    const words = str.split(' '), n = Math.min(3, Math.ceil(widthOf(str, size, BASA, 700) / max)), goal = widthOf(str, size, BASA, 700) / n, list = [[]];
    for (const w of words) { const now = list[list.length - 1]; if (now.length && list.length < n && widthOf([...now, w].join(' '), size, BASA, 700) > goal * 1.12) list.push([w]); else now.push(w); }
    return list.map((r) => r.join(' '));
  };
  L.subtitle = (ctx, str, t, left) => {
    const size = 40, list = rows(str, size, 560), h = list.length * 50 + 30, w = Math.max(...list.map((r) => widthOf(r, size, BASA, 700))) + 56;
    const k = Math.min(pop(t - 0.05, 0.22), clamp(left / 0.12, 0, 1));
    if (k <= 0) return;
    ctx.save(); ctx.translate(W / 2, 968); ctx.scale(k, k);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 22); ctx.fillStyle = TINTA; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = DILAW; ctx.stroke();
    ctx.font = '700 ' + size + 'px ' + BASA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PUTI;
    list.forEach((r, i) => ctx.fillText(r, 0, (i - (list.length - 1) / 2) * 50 + 2)); ctx.restore();
  };
  L.tagline = (ctx, str, y, t) => {
    const k = pop(t, 0.3); if (k <= 0) return;
    const size = Math.min(5, 560 / DA.textWidth(str, 1)), w = DA.textWidth(str, size) + 52;
    ctx.save(); ctx.translate(W / 2, y); ctx.rotate(-0.02); ctx.scale(k, k); ctx.beginPath(); ctx.roundRect(-w / 2, -34, w, 68, 14); ctx.fillStyle = PULA; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = PUTI; ctx.stroke();
    DA.text(ctx, str, 0, 0, { size, align: 'center', color: PUTI }); ctx.restore();
  };
  /** Follow and Subscribe, pressed one after the other by a pointing hand. */
  L.buttons = (ctx, list, y, t) => list.forEach((s, i) => {
    const k = pop(t - i * 0.25, 0.3), tap = t - 1.5 - i * 1.5; if (k <= 0) return;
    const on = tap > 0, press = on ? 1 - 0.12 * Math.exp(-tap * 9) : 1, w = 300, x = W / 2 + (i - (list.length - 1) / 2) * (w + 24);
    ctx.save(); ctx.translate(x, y); ctx.scale(k * press, k * press);
    ctx.beginPath(); ctx.roundRect(-w / 2 + 5, -40 + 8, w, 80, 40); ctx.fillStyle = TINTA; ctx.fill();
    ctx.beginPath(); ctx.roundRect(-w / 2, -40, w, 80, 40); ctx.fillStyle = on ? LUNTIAN : i ? PULA : ASUL; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = PUTI; ctx.stroke();
    const size = Math.min(5, 210 / DA.textWidth(s, 1)); DA.text(ctx, s, on ? 18 : 0, 0, { size, align: 'center', color: PUTI });
    if (on) { const q = -DA.textWidth(s, size) / 2 - 10; ctx.lineWidth = 8; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(q - 18, 0); ctx.lineTo(q - 8, 11); ctx.lineTo(q + 10, -13); ctx.stroke(); }
    ctx.restore();
    if (on && tap < 0.4) { ctx.save(); ctx.globalAlpha = 1 - tap / 0.4; ctx.strokeStyle = PUTI; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(x - w / 2 - tap * 60, y - 40 - tap * 60, w + tap * 120, 80 + tap * 120, 40 + tap * 60); ctx.stroke(); ctx.restore(); }
  });
  L.TAPS = [1.5, 3]; // when the two buttons are pressed

  // ---- The barkada -------------------------------------------------------------------
  // Borrowed from Luksong Baka (games/luksong-baka/art.js): Art.kid faces us, Art.gilid runs.
  const CAST = [['f0', 74], ['f2', 190], ['f4', 304], ['ako', 418], ['f3', 532], ['f1', 646]];
  /** how: 'takbo' runs in and cheers, 'talon' jumps in from below, 'saya' is already there, bobbing to the music. */
  L.kids = (ctx, how, t, clock) => {
    const A = window.LB.Art, base = 1236;
    CAST.forEach(([who, x], i) => {
      const late = i * 0.1, hop = Math.abs(Math.sin((clock + (i % 2) * 0.5) * Math.PI)), arms = (clock * 2 + i) % 2 < 1 ? 'saya0' : 'saya1';
      if (how === 'takbo') {
        const far = Math.abs(5 - i) * 0.09, k = clamp((t - far) / 1.5, 0, 1), X = x - (1 - k) * 980;
        if (k < 1) return A.gilid(ctx, who, 'takbo' + (Math.floor(t * 11 + i) % 4), X, base, 1.45, false, 'hiyaw');
        return A.kid(ctx, who, (i + Math.floor(clock)) % 3 ? arms : 'stand', x, base, 1.4, { lift: hop * 18 });
      }
      if (how === 'talon') { const u = clamp((t - 0.25 - late) / 0.55, 0, 1); if (u <= 0) return; return A.kid(ctx, who, arms, x, base + (1 - out(u, 1)) * 330, 1.4, { lift: u < 1 ? 0 : hop * 20 }); }
      A.kid(ctx, who, (i + Math.floor(clock / 2)) % 2 ? arms : 'stand', x, base, 1.4, { lift: hop * 14 });
    });
  };
  /** Paper bits falling; the same every time. */
  L.confetti = (ctx, t) => {
    if (t < 0) return;
    for (let i = 0; i < 70; i++) {
      const a = ((i * 73) % 100) / 100, b = ((i * 37) % 100) / 100, y = -40 + ((t * (190 + 150 * a) + b * 1400) % 1400) - Math.max(0, 1 - t) * 900 * b, x = a * W + Math.sin(t * 2 + i) * 26;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + a * 3) + i); ctx.fillStyle = [DILAW, ...FLAGS][i % 6]; ctx.fillRect(-7, -4 * Math.abs(Math.cos(t * 4 + i)) - 1, 14, 8 * Math.abs(Math.cos(t * 4 + i)) + 2); ctx.restore();
    }
  };

  // ---- Transitions -----------------------------------------------------------------------
  /** d = seconds from the cut (negative = before it). Bands of colour sweep across and hide the cut. */
  L.wipe = (ctx, d) => {
    if (Math.abs(d) > 0.4) return;
    [PUTI, ROSAS, ASUL, PULA, DILAW].forEach((c, i) => { // in from the right, out to the left
      const lag = i * 0.045, a = clamp((d + 0.4 - lag) / 0.22, 0, 1), b = clamp((d - (0.01 + (4 - i) * 0.04)) / 0.22, 0, 1), x0 = 1000 - a * a * (3 - 2 * a) * 1290, x1 = 1290 - b * b * (3 - 2 * b) * 1580;
      if (x1 <= x0) return;
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.lineTo(x1 - 280, H); ctx.lineTo(x0 - 280, H); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    });
  };
  L.flash = (ctx, d, amount = 0.8) => { if (d < 0 || d > 0.22) return; ctx.fillStyle = `rgba(255,255,255,${amount * (1 - d / 0.22)})`; ctx.fillRect(0, 0, W, H); };
  /** Scale of the whole picture around a zoom cut. */
  L.zoom = (d) => (d < 0 ? 1 + 0.5 * Math.pow(clamp(1 + d / 0.22, 0, 1), 3) : 1 + 0.22 * Math.pow(1 - clamp(d / 0.3, 0, 1), 3));
  L.message = (ctx, big, small) => {
    ctx.fillStyle = 'rgba(29,17,64,0.55)'; ctx.fillRect(0, 0, W, H); put(ctx, word(big, 84, PUTI, PULA), W / 2, 600, 1, -0.035);
    DA.text(ctx, small, W / 2, 700, { size: 4, align: 'center', color: PUTI, outline: true });
  };
})(window.DA);
