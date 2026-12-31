/* engine/props.js - life going by in the background: a jeepney, the magtataho, a cat, kids with chalk.
 * Decoration only. A prop is not an entity: it has no hitbox, nothing can look it up, and nothing is stored between
 * frames. Who passes, when and which way is worked out from the clock with this file's own fixed numbers (never a
 * game's rng), so a seeded run plays exactly the same with or without them. */
(function (DA) {
  'use strict';
  const { INK, rr, oval, shape, seg, label, damit } = DA.scenery.tools, TOD = DA.timeofday;
  const MAX = 4; // most things passing at once, whatever a config asks for

  /** The cosmetic number stream: a hash of (slot, salt), 0..1. */
  const pick = (n, salt) => { let h = Math.imul(n + 101, 374761393) ^ Math.imul(salt + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // ---- Drawing: everything faces right, feet or wheels at y = 0 ---------------------------------------
  const wheel = (g, x, r = 23) => { oval(g, x, -r, r, r, '#2b2b2b', 3.5); oval(g, x, -r, r * 0.45, r * 0.45, '#d8d3c6', 2.5); };
  /** A grown-up walking; step is 0 or 1. arm = where the near hand is. */
  const lakad = (g, step, { shirt, shorts, skin, hat, arm }) => {
    const a = step ? 13 : -9, b = step ? -13 : 9;
    for (const [x, c] of [[b, DA.mix(skin, '#3a1c10', 0.25)], [a, skin]]) { seg(g, INK, 15, 0, -48, x * 0.6, -26, x, -5); seg(g, c, 10, 0, -48, x * 0.6, -26, x, -5); oval(g, x + 5, -3, 12, 5, '#e85d5d', 2.5); }
    rr(g, -15, -64, 30, 27, 7, shorts, 3); shape(g, [-14, -106, 15, -106, 17, -54, -17, -54], shirt, 3.5);
    seg(g, INK, 14, 2, -98, 10, -82, arm[0], arm[1]); seg(g, skin, 9, 2, -98, 10, -82, arm[0], arm[1]);
    oval(g, 5, -124, 18, 19, skin, 3.5); g.fillStyle = '#231510'; g.beginPath(); g.arc(4, -127, 18, Math.PI * 0.95, Math.PI * 1.95); g.fill();
    oval(g, 14, -123, 2.6, 3.6, INK); seg(g, INK, 2.4, 11, -114, 17, -115);
    if (hat === 'salakot') shape(g, [-24, -132, 5, -158, 36, -132], '#d9b06a', 3.5); else if (hat) { g.fillStyle = hat; g.beginPath(); g.arc(5, -130, 18, Math.PI, 0); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); rr(g, 16, -134, 20, 6, 3, hat, 2.5); }
  };
  // way: 'road' things pass far off, 'walk' things pass at walking pace. size: sheet w, h. speed in units per second.
  const KINDS = {
    jeepney: { way: 'road', w: 400, h: 220, speed: 150, frames: 1, draw(g) {
      rr(g, -176, -160, 300, 122, 8, '#e63946', 4.5); shape(g, [118, -128, 146, -88, 184, -78, 186, -36, 118, -36], '#d8dde0', 4.5); // body and nose
      rr(g, -186, -178, 316, 20, 8, '#ffd23f', 4.5); rr(g, -80, -204, 150, 28, 4, '#2a6fc0', 4); label(g, 'TARA LARO', -5, -189, 136, 4.4, '#ffffff');
      rr(g, -166, -148, 214, 48, 6, '#3a3038', 3.5); // riders in the open side
      ['#b9783f', '#a5672f', '#c98f62', '#8f5528', '#b9783f'].forEach((c, i) => { const x = -144 + i * 42; rr(g, x - 13, -118, 26, 18, 5, ['#ffd23f', '#ffffff', '#ff86bd', '#3aa655', '#2a9df4'][i], 0); oval(g, x, -127, 12, 12, c, 2.5); g.fillStyle = '#231510'; g.beginPath(); g.arc(x, -130, 12, Math.PI, 0); g.fill(); });
      for (let x = -166; x < 48; x += 53) seg(g, '#e8e2d4', 4, x, -148, x, -100);
      shape(g, [60, -148, 106, -148, 126, -100, 60, -100], '#bfe6f8', 4); g.fillStyle = '#2a6fc0'; g.fillRect(-173, -92, 294, 13); g.fillStyle = '#ffd23f'; g.fillRect(-173, -76, 294, 6); label(g, 'BAYAN - PLAZA', -40, -58, 190, 3.4, '#ffffff');
      for (const x of [-110, 128]) { oval(g, x, -28, 32, 30, '#23232c'); wheel(g, x, 25); } oval(g, 180, -62, 7, 9, '#fff3a8', 3); shape(g, [140, -90, 164, -106, 160, -88], '#d8dde0', 3); rr(g, 176, -44, 16, 12, 3, '#a4afb4', 3);
    }, lit(g) { DA.glow(g, 184, -62, 60, '#fff0a0', 0.9); DA.glow(g, -60, -124, 90, '#ffc860', 0.5); } },
    tricycle: { way: 'road', w: 260, h: 190, speed: 118, frames: 1, draw(g) {
      wheel(g, -72, 21); wheel(g, 92, 21); wheel(g, 6, 21);
      shape(g, [-106, -30, -106, -118, -88, -156, 18, -156, 34, -30], '#2fa58a', 4.5); rr(g, -88, -132, 88, 46, 6, '#dff3ff', 3.5); oval(g, -44, -104, 13, 13, '#c98f62', 2.5); rr(g, -60, -94, 32, 10, 4, '#ff86bd', 0);
      g.fillStyle = '#ffd23f'; g.fillRect(-103, -78, 132, 9); label(g, 'TODA 88', -36, -52, 110, 3.6, '#ffffff'); rr(g, -112, -166, 142, 13, 5, '#e63946', 3.5);
      seg(g, INK, 11, 92, -24, 76, -80, 50, -58); rr(g, 34, -74, 52, 17, 8, '#e63946', 3.5); shape(g, [44, -116, 66, -116, 70, -72, 42, -72], '#ffd23f', 3.5); seg(g, INK, 11, 58, -110, 80, -92); oval(g, 57, -130, 15, 15, '#b9783f', 3); g.fillStyle = '#2a6fc0'; g.beginPath(); g.arc(57, -133, 15, Math.PI, 0); g.fill(); oval(g, 88, -82, 8, 8, '#fff3a8', 3);
    }, lit(g) { DA.glow(g, 90, -82, 52, '#fff0a0', 0.9); } },
    taho: { way: 'walk', w: 220, h: 190, speed: 46, frames: 2, draw(g, f) { // TAHOOO!
      const sway = f ? 3 : -3; for (const x of [-72, 72]) { seg(g, INK, 3, x, -104, x + sway - 14, -66); seg(g, INK, 3, x, -104, x + sway + 14, -66); rr(g, x + sway - 23, -68, 46, 52, 6, '#dfe5e8', 4); rr(g, x + sway - 25, -74, 50, 11, 4, '#a4afb4', 3.5); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + sway - 15, -58, 7, 34); }
      label(g, 'TAHO', 72 + sway, -40, 38, 2.6, '#c4343f'); lakad(g, f, { shirt: '#ffffff', shorts: '#2a6fc0', skin: '#a5672f', hat: 'salakot', arm: [22, -104] });
      seg(g, INK, 11, -82, -104, 0, -110, 82, -104); seg(g, '#c9a05a', 6, -82, -104, 0, -110, 82, -104);
    } },
    sorbetes: { way: 'walk', w: 280, h: 210, speed: 38, frames: 2, draw(g, f) { // the dirty ice cream cart
      wheel(g, 20, 21); wheel(g, 88, 21); rr(g, -14, -84, 136, 52, 7, '#ffd23f', 4.5); shape(g, [-14, -62, 122, -62, 122, -48, -14, -48], '#e63946', 0); label(g, 'SORBETES', 54, -72, 112, 3, '#c4343f');
      [['#ff9ac8', 10], ['#8fd86a', 54], ['#b58ae0', 98]].forEach(([c, x]) => { rr(g, x - 16, -106, 32, 24, 5, c, 3.5); oval(g, x, -107, 14, 7, '#e8edf0', 3); });
      seg(g, INK, 6, 54, -106, 54, -160); for (let i = 0; i < 6; i++) shape(g, [54, -196, -26 + i * 27, -150, 1 + i * 27, -150], i % 2 ? '#ffffff' : '#2a9df4', 3);
      g.save(); g.translate(-66, 0); lakad(g, f, { shirt: '#ff8c1a', shorts: '#3b3b4a', skin: '#b9783f', hat: '#e63946', arm: [44, -78] }); g.restore(); seg(g, INK, 6, -24, -78, -12, -74);
    } },
    balut: { way: 'walk', w: 170, h: 180, speed: 42, frames: 2, draw(g, f) { // BALUUUT! with a lamp in the basket
      lakad(g, f, { shirt: '#7b4fc0', shorts: '#4a4a55', skin: '#8f5528', hat: '#3b3b4a', arm: [32, -76] }); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(38, -56, 21, Math.PI, 0); g.stroke();
      shape(g, [12, -58, 64, -58, 56, -26, 20, -26], '#b98445', 4); for (let i = 0; i < 4; i++) oval(g, 22 + i * 11, -61, 7, 8, '#fff6e2', 2.5); seg(g, 'rgba(80,45,20,0.5)', 3, 17, -44, 60, -44); oval(g, 38, -80, 6, 8, '#ffd76a', 2.5);
    }, lit(g) { DA.glow(g, 38, -74, 66, '#ffc048', 0.95); } },
    cat: { way: 'walk', w: 120, h: 80, speed: 70, frames: 2, draw(g, f) { // pusang gala
      const c = '#f0a24a', q = f ? 8 : -4; seg(g, INK, 11, -30, -34, -46, -50, -40, -66); seg(g, c, 6, -30, -34, -46, -50, -40, -66);
      for (const [x, s] of [[-24, 1], [-14, -1], [14, 1], [24, -1]]) { seg(g, INK, 11, x, -22, x + q * s, -4); seg(g, c, 6, x, -22, x + q * s, -4); }
      oval(g, -2, -29, 32, 14, c, 3.5); for (const x of [-16, -4, 8]) seg(g, '#c9742a', 4, x, -41, x + 2, -31); shape(g, [22, -48, 25, -62, 34, -52], c, 3); shape(g, [38, -52, 47, -61, 48, -46], c, 3); oval(g, 35, -42, 15, 13, c, 3.5); oval(g, 40, -44, 2.3, 3.4, INK); oval(g, 48, -40, 2.4, 2, '#e8707a');
    } },
  };
  const ALIAS = { trike: 'tricycle', pusa: 'cat', sampayan: 'laundry', bata: 'kids', chalk: 'kids', jeep: 'jeepney' };
  const STAY = ['laundry', 'kids'];

  const frame = (o, kind, f, left) => {
    const K = KINDS[kind];
    return o.sheet('prop-' + kind + f, o.L, K.w, K.h, (g) => { oval(g, 0, -3, K.w * 0.38, 7, 'rgba(40,25,40,0.28)'); K.draw(g, f); }, { mirror: left, lit: o.L.night ? K.lit : null });
  };

  /** Who is passing at time t on one lane. A slot opens every `every` seconds; each is one crossing. */
  const passing = (t, list, every, salt, span) => {
    const out = [];
    if (!list.length) return out;
    const n0 = Math.floor(t / every);
    for (let n = n0; n > n0 - 6 && n >= -2; n--) {
      const kind = list[Math.min(list.length - 1, Math.floor(pick(n, salt) * list.length))], K = KINDS[kind], age = t - (n + pick(n, salt + 1) * 0.3) * every, go = age * K.speed, reach = span + K.w * 1.5;
      if (age < 0 || go > reach || out.some((o) => o.kind === kind)) continue;
      out.push({ kind, left: pick(n, salt + 2) < 0.5, at: go - reach / 2, age });
    }
    return out;
  };

  const laundry = (ctx, o) => {
    const T = o.t, cols = ['#e63946', '#ffffff', '#ffd23f', '#2a9df4', '#ff86bd', '#3aa655'], n = 6, y = -318;
    ctx.beginPath(); ctx.moveTo(-400, y - 10); ctx.quadraticCurveTo(-220, y + 22, -40, y - 10); ctx.strokeStyle = TOD.tone(o.L, '#f7f3e6'); ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; ctx.save(); ctx.translate(-400 + 360 * u, y + 24 * u * (1 - u) * 2 - 6); ctx.transform(1, 0, Math.sin(T * 1.8 + i * 0.9) * 0.16, 1, 0, 0); o.stamp(ctx, o.sheet('prop-damit' + i, o.L, 60, 56, (g) => damit(g, -17, -52, cols[i])), 0, 54); ctx.restore(); }
  };
  const kids = (ctx, o) => { // two kids crouched over a chalk drawing
    for (const [x, c, h, m, p] of [[-34, '#ff86bd', '#2a7de0', false, 0], [36, '#3aa655', '#e63946', true, 1.7]]) {
      const f = Math.sin(o.t * 5 + p) > 0 ? 1 : 0;
      o.stamp(ctx, o.sheet('prop-bata' + c + f, o.L, 110, 90, (g) => {
        seg(g, INK, 14, -14, -14, 8, -24, 6, -4); seg(g, '#b9783f', 9, -14, -14, 8, -24, 6, -4); oval(g, 11, -3, 10, 4.5, '#2a9df4', 2.5); rr(g, -24, -24, 24, 19, 7, h, 3); shape(g, [-22, -46, 2, -48, 2, -18, -24, -18], c, 3.5);
        seg(g, INK, 12, -4, -40, 14, -28, 24 + f * 7, -6); seg(g, '#b9783f', 7, -4, -40, 14, -28, 24 + f * 7, -6); rr(g, 22 + f * 7, -8, 9, 5, 1, '#ffffff', 2);
        oval(g, 4, -62, 17, 17, '#b9783f', 3.5); g.fillStyle = '#231510'; g.beginPath(); g.arc(3, -65, 17, Math.PI * 0.9, Math.PI * 1.95); g.fill(); oval(g, 12, -60, 2.4, 3.2, INK);
      }, { mirror: m }), x * 1.35, 2);
    }
    ctx.globalAlpha = 0.85; ctx.strokeStyle = TOD.tone(o.L, '#fffdf2'); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(0, 6, 15, 7, 0, 0, Math.PI * 2); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.moveTo(Math.cos(a) * 19, 6 + Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 26, 6 + Math.sin(a) * 12); } ctx.stroke(); ctx.globalAlpha = 1;
  };

  DA.props = {
    names: [...Object.keys(KINDS), ...STAY],
    /** Tidies the list from a config: real names only, each once. */
    check(list) {
      const out = [];
      for (const raw of [].concat(list)) { const id = ALIAS[raw] || raw; if (!KINDS[id] && !STAY.includes(id)) console.warn('scene prop not known: ' + raw + ' (use ' + DA.props.names.join(', ') + ')'); else if (!out.includes(id)) out.push(id); }
      return out;
    },
    /** What is on screen at time t, never more than MAX. Pure: same t, same answer. */
    list(names, t, span) {
      const of = (way) => names.filter((n) => KINDS[n] && KINDS[n].way === way);
      return [...passing(t + 5, of('road'), 15, 11, span), ...passing(t + 7, of('walk'), 12, 53, span)].slice(0, MAX);
    },
    /** o: { L, foot, t, k, span, cx } and the shared sheet painter. Vehicles pass behind people on foot. */
    draw(ctx, names, o) {
      ctx.save(); ctx.translate(o.cx, o.foot); ctx.scale(o.k, o.k);
      if (names.includes('laundry')) laundry(ctx, o);
      for (const p of DA.props.list(names, o.t, Math.max(720, o.span / o.k))) {
        const K = KINDS[p.kind], road = K.way === 'road', f = K.frames > 1 ? Math.floor(p.age * (K.speed / 15)) % 2 : 0;
        const bob = road ? Math.sin(o.t * 17) * 1.2 : f * -2.5;
        o.stamp(ctx, frame(o, p.kind, f, p.left), p.left ? -p.at : p.at, (road ? 0 : 9) + bob);
      }
      if (names.includes('kids')) { ctx.save(); ctx.translate(8, 15); kids(ctx, o); ctx.restore(); }
      ctx.restore();
    },
  };
})(window.DA);
