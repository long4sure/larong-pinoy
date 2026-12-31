/* engine/props.js - life in the background: a jeepney, the magtataho, a fishball cart, a cat, kids with chalk.
 * Decoration only. A prop is not an entity: it has no hitbox, nothing can look it up, and nothing is stored between
 * frames. Who passes, when and which way is worked out from the clock with this file's own fixed numbers (never a
 * game's rng), so a seeded run plays exactly the same with or without them. */
(function (DA) {
  'use strict';
  const { INK, rr, oval, shape, seg, label, damit, tao, at } = DA.scenery.tools, TOD = DA.timeofday;
  const MAX = 4, MAX_STAND = 3; // most things on screen at once, whatever a config asks for, and how many of them may be stalls
  const PWESTO = [-215, 225, -560, 570]; // where stalls stand, first come first served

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
  /** A push-cart body between x0 and x1; its counter is at `top`. */
  const kariton = (g, x0, x1, top, c, trim) => { wheel(g, x0 + 26, 20); wheel(g, x1 - 26, 20); rr(g, x0, top, x1 - x0, -30 - top, 7, c, 4.5); rr(g, x0 - 6, top - 10, x1 - x0 + 12, 13, 4, trim, 3.5); };
  /** A stall table with a cloth, standing on the ground. */
  const mesa = (g, x0, x1, top, c, trim) => { for (const x of [x0 + 10, x1 - 10]) seg(g, INK, 9, x, top, x, -2); rr(g, x0, top, x1 - x0, -16 - top, 4, c, 4.5); for (let x = x0 + 12; x < x1 - 6; x += 24) seg(g, 'rgba(0,0,0,0.13)', 5, x, top + 8, x, -22); rr(g, x0 - 7, top - 10, x1 - x0 + 14, 13, 4, trim, 3.5); };
  const payong = (g, x, y, foot, a, b, r = 84) => { seg(g, INK, 7, x, foot, x, y); for (let i = 0; i < 6; i++) shape(g, [x, y - 34, x - r + i * r / 3, y + 10, x - r + (i + 1) * r / 3, y + 10], i % 2 ? b : a, 3); };
  const trapal = (g, x0, x1, y, foot, a, b) => { for (const x of [x0 + 8, x1 - 8]) seg(g, INK, 7, x, foot, x, y); const n = 7, d = (x1 - x0) / n; for (let i = 0; i < n; i++) shape(g, [x0 + i * d, y - 22, x0 + (i + 1) * d, y - 22, x0 + (i + 1) * d, y + 12, x0 + (i + 0.5) * d, y + 21, x0 + i * d, y + 12], i % 2 ? b : a, 3); };
  const tanda = (g, str, x, y, w, h, fill, color, size) => { rr(g, x - w / 2, y - h / 2, w, h, 4, fill, 3); label(g, str, x, y + 1, w - 12, size, color); };
  /** Whoever minds the stall, behind the counter, with a busy hand. */
  const tindero = (g, x, top, shirt, skin, cap, hx, hy) => { at(g, x, top, 1.32, (q) => tao(q, 0, 0, shirt, skin, cap)); seg(g, INK, 13, x + 18, top - 34, hx, hy); seg(g, skin, 8, x + 18, top - 34, hx, hy); };
  const kawali = (g, x, y, oil) => { rr(g, x - 25, y - 13, 50, 13, 3, '#8d979c', 3); for (const q of [-13, 0, 13]) shape(g, [x + q - 5, y - 12, x + q, y - 23, x + q + 5, y - 12], '#5cc8ff', 0); g.beginPath(); g.ellipse(x, y - 30, 38, 17, 0, 0, Math.PI); g.closePath(); g.fillStyle = '#33333d'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); oval(g, x, y - 30, 38, 9, '#4a4a55', 3); oval(g, x, y - 30, 31, 6, oil); };
  // way: 'road' things pass far off, 'walk' things pass at walking pace, 'tayo' things stand where they are. usok = where steam rises. size: sheet w, h. speed in units per second.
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
  // Food and drink. Every name on a cart is what it sells; the soda and the beer are invented.
  Object.assign(KINDS, {
    fishball: { way: 'tayo', w: 330, h: 250, frames: 2, usok: [44, -134], draw(g, f) { // fishball and kwek-kwek, straight from the oil
      tindero(g, -34, -84, '#ff86bd', '#b9783f', '#ffffff', 14, f ? -118 : -110); payong(g, -84, -206, -84, '#e63946', '#ffd23f', 66);
      kariton(g, -104, 112, -84, '#3aa655', '#f3e6c0'); label(g, 'FISHBALL', 4, -66, 190, 3.6, '#ffffff'); label(g, 'KWEK-KWEK', 4, -42, 180, 2.8, '#ffe28a');
      kawali(g, 44, -93, '#e8b23a'); for (let i = 0; i < 7; i++) oval(g, 20 + i * 8, -124 + ((i + f) % 3) * 2, 6, 5, i % 3 ? '#fbe6bd' : '#ff8c1a', 2);
      for (const [x, c] of [[-16, '#8a3f1c'], [2, '#d8402a']]) { rr(g, x - 7, -114, 14, 21, 3, c, 2.5); rr(g, x - 4, -119, 8, 6, 2, '#ffffff', 2); } // sawsawan
      rr(g, 88, -118, 22, 25, 3, '#8fd6ff', 3); for (let i = 0; i < 3; i++) { const x = 92 + i * 7, y = -148 - (i % 2) * 7; seg(g, '#c9a05a', 2.6, x, -116, x, y); for (let q = 0; q < 3; q++) oval(g, x, y + 3 + q * 9, 4.6, 4.6, i === 1 ? '#ff8c1a' : '#fbe6bd', 1.8); }
    }, lit(g) { DA.glow(g, -60, -176, 80, '#ffd98a', 0.8); DA.glow(g, 44, -108, 46, '#ffb84a', 0.7); } },
    bananacue: { way: 'tayo', w: 270, h: 240, frames: 2, usok: [56, -128], draw(g, f) { // saging na saba in hot sugar, and turon
      trapal(g, -118, 118, -204, -70, '#ff8c1a', '#fff3d0'); tindero(g, -4, -80, '#8fe0c0', '#a5672f', '#e63946', 38, f ? -114 : -106);
      mesa(g, -112, 112, -78, '#7b4fc0', '#c9a06a'); label(g, 'BANANA CUE', 0, -58, 196, 3.7, '#ffd23f'); label(g, 'TURON', 0, -32, 100, 3, '#ffffff');
      kawali(g, 60, -87, '#b5651d'); for (let i = 0; i < 4; i++) oval(g, 40 + i * 13, -118 + ((i + f) % 2) * 2, 9, 5, '#d98a2b', 2);
      for (let r = 0; r < 3; r++) { const y = -96 - r * 13; seg(g, '#e9d2a0', 3, -108 + r * 6, y, -36 - r * 4, y); for (let i = 0; i < 4 - (r > 1 ? 1 : 0); i++) oval(g, -94 + r * 6 + i * 16, y, 9.5, 6.5, i % 2 ? '#c9742a' : '#e0962f', 2.2); } // on their sticks
      for (let i = 0; i < 3; i++) rr(g, -26 + (i % 2) * 5, -98 - i * 8, 26, 9, 4, '#d98a3a', 2.2);
    }, lit(g) { DA.glow(g, 0, -178, 100, '#ffd98a', 0.8); } },
    buko: { way: 'tayo', w: 330, h: 240, frames: 2, draw(g, f) { // cold buko juice, fresh from the shell
      tindero(g, 30, -76, '#ffffff', '#8f5528', '#2a7de0', 58, f ? -108 : -100); payong(g, 86, -196, -74, '#2fa58a', '#ffffff', 70);
      mesa(g, -110, 112, -74, '#2fa58a', '#f3e6c0'); label(g, 'BUKO JUICE', 0, -46, 196, 5, '#ffffff');
      for (const [x, y] of [[-94, -98], [-64, -98], [-34, -98], [-79, -122], [-49, -122], [-64, -145]]) { oval(g, x, y, 17, 15, '#5aa845', 3); oval(g, x - 5, y - 4, 6, 4, '#8fd06a'); shape(g, [x - 5, y - 13, x + 5, y - 13, x, y - 19], '#c9a05a', 2); }
      rr(g, 74, -124, 34, 40, 5, '#eaf8ff', 3); rr(g, 78, -112 + f, 26, 26 - f, 3, '#dff0e6', 0); for (const [x, y] of [[84, -106], [95, -100], [88, -94]]) rr(g, x, y, 9, 5, 1, '#ffffff', 0); rr(g, 70, -130, 42, 8, 3, '#2a9df4', 2.5);
      oval(g, 6, -96, 14, 12, '#5aa845', 3); oval(g, 6, -105, 10, 4, '#ffffff', 2); seg(g, '#e63946', 3.5, 8, -106, 14, -126);
    }, lit(g) { DA.glow(g, 60, -166, 80, '#ffd98a', 0.75); } },
    halohalo: { way: 'tayo', w: 270, h: 250, frames: 2, draw(g, f) { // shaved ice with a bit of everything
      trapal(g, -118, 118, -212, -74, '#ff86bd', '#ffffff'); tindero(g, 8, -84, '#ffd23f', '#c98f62', null, -34, f ? -128 : -122);
      mesa(g, -112, 112, -82, '#8fd6ff', '#ffffff'); label(g, 'HALO-HALO', 0, -59, 200, 4.2, '#7b2f8f'); label(g, 'PAMPALAMIG!', 0, -32, 150, 2.6, '#c4343f');
      rr(g, -92, -100, 60, 9, 2, '#5a666c', 3); rr(g, -84, -146, 9, 48, 2, '#5a666c', 3); rr(g, -50, -146, 9, 48, 2, '#5a666c', 3); rr(g, -90, -154, 56, 11, 3, '#e63946', 3); rr(g, -76, -138, 28, 21 - f, 3, '#e6f8ff', 2.5); seg(g, INK, 6, -62, -154, -62, -168, -40, -168 + f * 4); shape(g, [-78, -101, -62, -114, -46, -101], '#ffffff', 2); // the ice shaver
      [[46, '#b58ae0'], [72, '#ff9a2a'], [98, '#8bc65a']].forEach(([x, c], i) => { shape(g, [x - 12, -130, x + 12, -130, x + 8, -92, x - 8, -92], '#f4fbff', 0); g.fillStyle = ['#7a2a20', '#3aa655', '#ffd23f'][i]; g.fillRect(x - 8, -102, 16, 9); g.fillStyle = '#ffffff'; g.fillRect(x - 10, -113, 20, 11); g.fillStyle = '#f6d9a8'; g.fillRect(x - 11, -122, 22, 9); shape(g, [x - 12, -130, x + 12, -130, x + 8, -92, x - 8, -92], 'rgba(255,255,255,0)', 3); oval(g, x, -132, 11, 9, c, 2.5); seg(g, '#e63946', 2.6, x + 5, -134, x + 11, -150); });
    }, lit(g) { DA.glow(g, 0, -186, 100, '#ffe0f0', 0.8); } },
    mais: { way: 'walk', w: 290, h: 180, speed: 38, frames: 2, usok: [44, -112], draw(g, f) { // inihaw na mais, still on the coals
      kariton(g, -22, 128, -78, '#e8a23a', '#6e625c'); label(g, 'MAIS', 53, -57, 120, 5, '#ffffff'); rr(g, -12, -96, 130, 9, 2, '#3a3038', 3); for (let i = 0; i < 5; i++) oval(g, 4 + i * 24, -91, 7, 2.6, f === i % 2 ? '#ff8c1a' : '#e0452a');
      for (let i = 0; i < 4; i++) { const x = 8 + i * 30; rr(g, x - 13, -110, 27, 12, 6, '#ffd23f', 2.6); for (let q = -8; q < 12; q += 5) seg(g, '#c98a1a', 1.8, x + q, -108, x + q, -100); shape(g, [x + 13, -109, x + 23, -112, x + 20, -104, x + 23, -96, x + 13, -99], '#6fb85a', 2); }
      g.save(); g.translate(-76, 0); lakad(g, f, { shirt: '#2a9df4', shorts: '#6a4a34', skin: '#8f5528', hat: 'salakot', arm: [44, -74] }); g.restore(); seg(g, INK, 6, -34, -74, -18, -70);
    }, lit(g) { DA.glow(g, 50, -94, 74, '#ff8c2a', 0.9); } },
    pandesal: { way: 'walk', w: 240, h: 190, speed: 66, frames: 2, draw(g, f) { // mainit na pandesal, by bike, before school
      for (const x of [-58, 62]) { oval(g, x, -30, 29, 29, 'rgba(255,255,255,0.18)', 5); for (let i = 0; i < 3; i++) { const a = i * 1.05 + f * 0.5; seg(g, '#a4afb4', 2, x - Math.cos(a) * 26, -30 - Math.sin(a) * 26, x + Math.cos(a) * 26, -30 + Math.sin(a) * 26); } oval(g, x, -30, 5, 5, '#d8d3c6', 2.5); }
      for (const [c, w] of [[INK, 9], ['#2a9df4', 5]]) { seg(g, c, w, -58, -30, -22, -68, 42, -72, 4, -30, -58, -30); seg(g, c, w, -22, -68, 4, -30); seg(g, c, w, 62, -30, 40, -88); } seg(g, INK, 6, 40, -88, 54, -94); rr(g, -38, -78, 28, 8, 4, '#3b3b4a', 2.5);
      const kx = f ? 24 : 12, ky = f ? -50 : -42, py = f ? -22 : -14; seg(g, INK, 14, -20, -80, kx, ky, 6, py); seg(g, '#a5672f', 9, -20, -80, kx, ky, 6, py); oval(g, 11, py + 2, 11, 5, '#e85d5d', 2.5); // pedalling
      rr(g, -36, -94, 30, 22, 7, '#3b3b4a', 3); shape(g, [-34, -134, -8, -138, -4, -86, -36, -86], '#ffffff', 3.5); seg(g, INK, 13, -14, -126, 16, -110, 46, -96); seg(g, '#a5672f', 8, -14, -126, 16, -110, 46, -96);
      oval(g, -12, -156, 17, 18, '#a5672f', 3.5); g.fillStyle = '#ff8c1a'; g.beginPath(); g.arc(-13, -160, 17, Math.PI, 0); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); rr(g, -2, -164, 19, 6, 3, '#ff8c1a', 2.5); oval(g, -4, -155, 2.4, 3.4, INK);
      rr(g, -112, -108, 70, 44, 4, '#c9a06a', 4); label(g, 'PANDESAL', -77, -85, 62, 3, '#6a2f14'); for (let i = 0; i < 4; i++) oval(g, -101 + i * 16, -111, 10, 7, '#e0a45a', 2.4); shape(g, [-116, -118, -96, -127, -54, -126, -38, -116], '#ffffff', 2.5); // under a clean cloth
      oval(g, 56, -103, 6, 6, '#e63946', 2.5); // potpot!
    } },
    softdrinks: { way: 'tayo', w: 190, h: 170, frames: 1, draw(g) { // crates of KILIG KOLA
      const kahon = (x, y, c) => { for (let i = 0; i < 5; i++) { rr(g, x - 30 + i * 13, y - 50, 8, 18, 3, ['#7a2a5a', '#5a2a7a'][i % 2], 2); oval(g, x - 26 + i * 13, y - 51, 4.6, 2.6, '#ffd23f', 1.6); } rr(g, x - 38, y - 38, 76, 38, 4, c, 4); label(g, 'KILIG KOLA', x, y - 18, 66, 3, '#ffffff'); };
      kahon(-42, 0, '#8a3fae'); kahon(42, 0, '#e0559a'); kahon(-42, -38, '#e0559a'); kahon(42, -38, '#8a3fae'); kahon(-38, -76, '#8a3fae');
    } },
    beer: { way: 'tayo', w: 180, h: 150, frames: 1, draw(g) { // cases marked only SERBESA
      const kahon = (x, y, c) => { rr(g, x - 38, y - 40, 76, 40, 3, c, 4); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - 36, y - 30, 72, 5); label(g, 'SERBESA', x, y - 15, 62, 3, '#fff3d0'); };
      kahon(-41, 0, '#3f7a4a'); kahon(41, 0, '#a9713f'); kahon(-36, -40, '#a9713f'); kahon(42, -40, '#3f7a4a'); for (let i = 0; i < 3; i++) { rr(g, 22 + i * 17, -108, 11, 28, 4, '#7a4a1c', 2.5); rr(g, 25 + i * 17, -118, 5, 12, 2, '#7a4a1c', 2); }
    } },
  });
  /** 'tinda' in a list means: whatever is sold at this hour. */
  const TINDA = { umaga: ['pandesal', 'taho'], tanghali: ['halohalo', 'sorbetes'], hapon: ['fishball', 'bananacue', 'mais'], gabi: ['balut', 'fishball'] };
  const ALIAS = { kwekkwek: 'fishball', 'kwek-kwek': 'fishball', turon: 'bananacue', 'banana-cue': 'bananacue', coconut: 'buko', corn: 'mais', 'halo-halo': 'halohalo', softdrink: 'softdrinks', soda: 'softdrinks', serbesa: 'beer', trike: 'tricycle', pusa: 'cat', sampayan: 'laundry', bata: 'kids', chalk: 'kids', jeep: 'jeepney' };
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
    /** Tidies the list from a config: real names only, each once. 'fishball@-300' says where a stall stands. */
    check(list, L = TOD.get()) {
      const out = [], ask = [].concat(list).flatMap((n) => (n === 'tinda' ? TINDA[L.key.split('+')[0]] : n));
      out.at = {};
      for (const raw of ask) { const [name, x] = String(raw).split('@'), id = ALIAS[name] || name; if (x && !isNaN(x)) out.at[id] = +x; if (!KINDS[id] && !STAY.includes(id)) console.warn('scene prop not known: ' + raw + ' (use ' + DA.props.names.join(', ') + ')'); else if (!out.includes(id)) out.push(id); }
      return out;
    },
    /** What is on screen at time t, never more than MAX: stalls, then whoever passes. Pure: same t, same answer. */
    list(names, t, span) {
      const of = (way) => names.filter((n) => KINDS[n] && KINDS[n].way === way), at = names.at || {};
      const stalls = of('tayo').slice(0, MAX_STAND).map((kind, i) => ({ kind, left: false, at: at[kind] === undefined ? PWESTO[i] : at[kind], age: t + i * 0.37 }));
      return [...stalls, ...passing(t + 5, of('road'), 15, 11, span), ...passing(t + 7, of('walk'), 12, 53, span)].slice(0, MAX);
    },
    /** o: { L, foot, t, k, span, cx } and the shared sheet painter. Vehicles pass behind the stalls, people on foot in front. */
    draw(ctx, names, o) {
      ctx.save(); ctx.translate(o.cx, o.foot); ctx.scale(o.k, o.k);
      if (names.includes('laundry')) laundry(ctx, o);
      const layer = { road: 0, tayo: 1, walk: 2 }, rank = (p) => layer[KINDS[p.kind].way];
      for (const p of DA.props.list(names, o.t, Math.max(720, o.span / o.k)).sort((a, b) => rank(a) - rank(b))) {
        const K = KINDS[p.kind], road = K.way === 'road', stall = K.way === 'tayo', f = K.frames > 1 ? Math.floor(p.age * (stall ? 2.4 : K.speed / 15)) % 2 : 0;
        const bob = road ? Math.sin(o.t * 17) * 1.2 : stall ? 0 : f * -2.5, x = p.left ? -p.at : p.at, y = (road ? 0 : stall ? 4 : 9) + bob;
        o.stamp(ctx, frame(o, p.kind, f, p.left), x, y);
        if (K.usok) for (let i = 0; i < 3; i++) { const u = (o.t * 0.45 + i / 3) % 1; DA.glow(ctx, x + (p.left ? -1 : 1) * K.usok[0] + Math.sin(u * 5 + i) * 7, y + K.usok[1] - u * 54, 12 + u * 17, TOD.tone(o.L, '#ffffff'), 0.5 * Math.sin(u * Math.PI)); }
      }
      if (names.includes('kids')) { ctx.save(); ctx.translate(8, 15); kids(ctx, o); ctx.restore(); }
      ctx.restore();
    },
  };
})(window.DA);
