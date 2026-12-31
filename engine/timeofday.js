/* engine/timeofday.js - light and weather for the shared scenery: umaga, tanghali, hapon, gabi, ulan.
 * Two parts. bake() shifts the palette of a sheet ONCE, when it is painted, so it costs nothing per frame.
 * overlay() is the light, vignette and rain laid over the background, under the game.
 * Pure drawing: it reads the clock it is given and keeps no state, so it cannot affect a run. */
(function (DA) {
  'use strict';
  const TAU = Math.PI * 2;

  // mul: what the colours are multiplied by. sky: top, middle, bottom. light: glow from above. edge: vignette strength.
  const TIMES = {
    umaga: { mul: '#fff0d2', sky: ['#56b4f4', '#a8e0f8', '#ffe6a6'], cloud: '#fff6e0', haze: '#ffefc0', mist: 0.34, sun: { x: -0.24, y: 0.4, r: 46, color: '#fffbe0', glow: '#ffe08a' }, light: '#ffd9a0', lightA: 0.12, edge: 0.08 },
    tanghali: { mul: '#ffffff', sky: ['#2f9df0', '#7cc8f8', '#cdf0ff'], cloud: '#ffffff', haze: '#e8f6ff', mist: 0.24, sun: { x: 0.22, y: 0.78, r: 50, color: '#fff8c0', glow: '#fff2b0' }, light: '#ffffff', lightA: 0.08, edge: 0.06 },
    hapon: { mul: '#ffc9a0', sky: ['#5b4fa6', '#f0806a', '#ffd488'], cloud: '#ffb59a', haze: '#ffb070', mist: 0.24, sun: { x: 0.2, y: 0.42, r: 58, color: '#fff0b0', glow: '#ff9a4a' }, light: '#ff8a3c', lightA: 0.22, edge: 0.24 },
    gabi: { mul: '#7a84c4', sky: ['#0b1033', '#232a66', '#4b4a90'], cloud: '#3c4280', haze: '#2c3372', mist: 0.24, sun: { x: 0.22, y: 0.66, r: 42, color: '#fff6d0', glow: '#cfdcff' }, light: '#6f8cff', lightA: 0.1, edge: 0.42, night: true },
  };
  // Rain is weather, so it goes over any time: 'gabi+ulan' is a rainy night, 'ulan' alone an overcast day.
  const RAIN = { mul: '#b9c6d2', sky: ['#66788a', '#93a5b2', '#c3d0d6'], cloud: '#8496a4', haze: '#b4c4ce', mist: 0.34 };
  const RAIN_NIGHT = { sky: ['#0a0f26', '#1b2446', '#39476e'], cloud: '#262f52', haze: '#27325a', mist: 0.3 };

  const times = (hexA, hexB) => { // two tints one after the other
    const p = parseInt(hexA.slice(1), 16), q = parseInt(hexB.slice(1), 16), ch = (s) => Math.round((((p >> s) & 255) * ((q >> s) & 255)) / 255);
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
  };

  const cache = new Map();
  /** 'hapon', 'gabi+ulan', ... -> one look. Unknown names fall back to noon, with a warning. */
  const get = (name) => {
    name = name || 'tanghali';
    let L = cache.get(name);
    if (L) return L;
    const parts = String(name).toLowerCase().split('+').map((s) => s.trim()), rain = parts.includes('ulan'), base = parts.find((p) => p !== 'ulan') || 'tanghali';
    if (!TIMES[base]) console.warn('scene time not known: ' + base + ' (use ' + Object.keys(TIMES).join(', ') + ' or ulan)');
    const T = TIMES[base] || TIMES.tanghali;
    L = Object.assign({ night: false }, T, { key: (TIMES[base] ? base : 'tanghali') + (rain ? '+ulan' : ''), rain });
    if (rain) Object.assign(L, RAIN, T.night ? RAIN_NIGHT : null, { mul: times(T.mul, T.night ? '#ccd6ee' : RAIN.mul), sun: null, light: T.night ? '#6f8cff' : '#8fa4b4', lightA: 0.12, edge: Math.max(0.2, T.edge) });
    cache.set(name, L);
    return L;
  };

  /** Shift a painted canvas to this light, keeping its see-through parts see-through. */
  const bake = (canvas, L) => {
    if (L.mul === '#ffffff') return canvas;
    const copy = document.createElement('canvas'), q = copy.getContext('2d'), g = canvas.getContext('2d');
    copy.width = canvas.width; copy.height = canvas.height; q.drawImage(canvas, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.globalCompositeOperation = 'multiply'; g.fillStyle = L.mul; g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(copy, 0, 0);
    g.restore();
    return canvas;
  };
  /** The same shift for one colour, for the few things drawn live. */
  const tone = (L, hex) => (L.mul === '#ffffff' ? hex : times(hex, L.mul));

  /** Sky, sun or moon, stars. foot = where the sky meets the scene. */
  const sky = (ctx, L, x, w, foot, h, t, k = 1, at = null) => {
    const s = DA.sprite('tod-sky' + L.key, 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, L.sky[0]); l.addColorStop(0.55, L.sky[1]); l.addColorStop(1, L.sky[2]); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(s.canvas, x, foot - h, w, h);
    if (L.night && !L.rain) for (let i = 0; i < 40; i++) {
      const sx = (((i * 197) % 1500) - 750) * k, sy = foot - h * (0.42 + ((i * 83) % 97) / 170);
      if (sx < x || sx > x + w) continue;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + i); ctx.fillStyle = '#ffffff'; const r = (i % 5 ? 3 : 5) * k; ctx.fillRect(sx, sy, r, r);
    }
    ctx.globalAlpha = 1;
    if (L.sun) {
      const S = L.sun, sx = at ? at[0] : S.x * 900 * k, sy = foot - (at ? at[1] : h * S.y), r = S.r * k;
      DA.glow(ctx, sx, sy, r * 4.2, S.glow, 0.75);
      DA.drawSprite(ctx, DA.sprite('tod-sun' + L.key, 120, (g) => {
        g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fillStyle = S.color; g.fill();
        if (L.night) for (const [a, b, q] of [[-18, -14, 11], [16, 10, 14], [-8, 26, 7], [24, -22, 6]]) { g.beginPath(); g.arc(a, b, q, 0, TAU); g.fillStyle = '#e8dab0'; g.fill(); }
      }), sx, sy, r / 56);
    }
  };

  // Where the puddles lie, in units of the scene. Fixed, so they never crawl or flicker.
  const PUDDLES = [[-210, 128, 62], [236, 196, 74], [-96, 330, 58], [300, 420, 66], [-300, 470, 80], [120, 560, 60], [-40, 720, 72], [280, 800, 64]];
  const STREAKS = 80;

  /** Light, vignette and rain over what is already drawn. r = visible rectangle, foot = the horizon line. */
  const overlay = (ctx, L, r, foot, t, { k = 1, puddles = true } = {}) => {
    ctx.save();
    if (L.rain && puddles) {
      for (let i = 0; i < PUDDLES.length; i++) {
        const [px, py, pr] = PUDDLES[i], x = px * k, y = foot + py * k, a = pr * k;
        if (x + a < r.x || x - a > r.x + r.w || y > r.y + r.h || y < r.y) continue;
        const s = DA.sprite('tod-sanaw' + L.key, 200, (g) => { // a flat patch of sky, brighter at its far lip
          g.beginPath(); g.ellipse(-14, 0, 78, 30, 0, 0, TAU); g.ellipse(34, 9, 58, 22, 0, 0, TAU);
          const l = g.createLinearGradient(0, -24, 0, 24); l.addColorStop(0, L.night ? '#93a6ea' : '#eef6fa'); l.addColorStop(1, L.night ? '#4a5aa8' : '#9db2c0'); g.fillStyle = l; g.fill();
          g.beginPath(); g.ellipse(-24, -13, 40, 4.5, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill();
        });
        ctx.globalAlpha = L.night ? 0.5 : 0.42; DA.drawSprite(ctx, s, x, y, a / 90);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * k;
        for (let q = 0; q < 2; q++) { // rings where drops land
          const u = (t * 0.9 + i * 0.37 + q * 0.5) % 1, n = Math.floor(t * 0.9 + i * 0.37 + q * 0.5);
          ctx.globalAlpha = 0.45 * (1 - u); ctx.beginPath(); ctx.ellipse(x + (((n * 37 + i * 11) % 9) - 4) * a * 0.1, y + (((n * 23) % 5) - 2) * a * 0.03, a * 0.3 * u + 1, a * 0.1 * u + 0.5, 0, 0, TAU); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    if (L.lightA) { // the light falls from the sky side
      const s = DA.sprite('tod-light' + L.key, 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, L.light); l.addColorStop(1, DA.rgba(L.light, 0)); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
      ctx.globalAlpha = L.lightA; ctx.drawImage(s.canvas, r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
    }
    if (L.edge) {
      const s = DA.sprite('tod-gilid', 128, (g) => { const l = g.createRadialGradient(0, 0, 30, 0, 0, 88); l.addColorStop(0, 'rgba(18,12,40,0)'); l.addColorStop(1, 'rgba(18,12,40,1)'); g.fillStyle = l; g.fillRect(-64, -64, 128, 128); });
      ctx.globalAlpha = L.edge; ctx.drawImage(s.canvas, r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
    }
    if (L.rain) { // all the streaks are one path: one stroke per frame
      ctx.strokeStyle = L.night ? '#b8ccff' : '#eef6ff'; ctx.lineWidth = 2.4 * k; ctx.lineCap = 'round'; ctx.globalAlpha = L.night ? 0.42 : 0.5; ctx.beginPath();
      for (let i = 0; i < STREAKS; i++) {
        const fast = 0.9 + (i % 7) * 0.09, u = (t * fast + i * 0.618) % 1, x = r.x + (((i * 0.7548) % 1) * 1.15 - 0.02) * r.w - u * r.h * 0.12, y = r.y + u * (r.h + 60) - 30, len = (26 + (i % 5) * 7) * k;
        ctx.moveTo(x, y); ctx.lineTo(x - len * 0.12, y + len);
      }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  DA.timeofday = { names: [...Object.keys(TIMES), 'ulan'], get, bake, tone, sky, overlay };
})(window.DA);
