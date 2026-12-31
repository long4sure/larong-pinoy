/* games/covers.js - the picture on each launcher card, 640 x 360, drawn in code.
 * A game without its own cover gets a plain burst of its colours. */
(function (DA) {
  'use strict';
  const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, DA.TAU); g.fillStyle = fill; g.fill(); };
  const shape = (g, fill, ...pts) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); };
  const rect = (g, fill, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const line = (g, color, w, ...pts) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const sky = (g, ...stops) => { const v = g.createLinearGradient(0, 0, 0, 360); stops.forEach((c, i) => v.addColorStop(i / (stops.length - 1), c)); g.fillStyle = v; g.fillRect(0, 0, 640, 360); };
  const sides = (fn) => { fn(-1); fn(1); };
  const FLAGS = ['#ff4b3e', '#ffd23f', '#2a9df4', '#3aa655', '#ff86bd', '#ffffff'];
  const banderitas = (g, y, dip) => {
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(320, y + dip * 2, 640, y); g.stroke();
    for (let i = 0; i < 20; i++) { const k = (i + 0.5) / 20, x = 640 * k, h = y + 4 * dip * k * (1 - k); shape(g, FLAGS[i % 6], x - 12, h, x + 12, h, x, h + 26); }
  };
  const palm = (g, x, y, k, c) => {
    g.lineCap = 'round'; line(g, c, 10 * k, x, y, x - 6 * k, y - 80 * k, x + 6 * k, y - 150 * k);
    for (const [dx, dy] of [[-80, 14], [-66, -26], [-24, -50], [32, -50], [70, -24], [84, 16]]) { g.lineWidth = 9 * k; g.beginPath(); g.moveTo(x + 6 * k, y - 150 * k); g.quadraticCurveTo(x + dx * 0.6 * k, y + (dy - 176) * k, x + dx * k, y + (dy - 144) * k); g.stroke(); }
  };
  const kubo = (g, x, y, c, roof) => {
    for (const d of [-50, 0, 50]) rect(g, c, x + d - 4, y - 40, 8, 40);
    rect(g, c, x - 62, y - 92, 124, 56); shape(g, roof, x - 88, y - 84, x - 38, y - 148, x + 38, y - 148, x + 88, y - 84);
    DA.glow(g, x + 14, y - 66, 60, '#ffb04a', 0.8); rect(g, '#ffd27a', x, y - 80, 28, 26);
  };

  const bata = (g, x, y, k, shirt, shorts, arms, legs) => { // a kid: arms and legs are [left x, y, right x, y]
    const I = '#2a1a14', skin = '#b9783f';
    oval(g, x, y + 3 * k, 34 * k, 8 * k, 'rgba(50,30,30,0.3)');
    g.lineCap = 'round';
    for (const [c, w] of [[I, 13], [skin, 8]]) { sides((s) => { const i = s < 0 ? 0 : 2; line(g, c, w * k, x + s * 14 * k, y - 58 * k, x + arms[i] * k, y + arms[i + 1] * k); line(g, c, w * k, x + s * 8 * k, y - 28 * k, x + legs[i] * k, y + legs[i + 1] * k); }); }
    rect(g, I, x - 19 * k, y - 70 * k, 38 * k, 53 * k, 6); rect(g, shorts, x - 16 * k, y - 36 * k, 32 * k, 16 * k, 4); rect(g, shirt, x - 16 * k, y - 67 * k, 32 * k, 33 * k, 4);
    oval(g, x, y - 86 * k, 22 * k, 22 * k, I); oval(g, x, y - 85 * k, 19 * k, 19 * k, skin); g.fillStyle = '#231510'; g.beginPath(); g.arc(x, y - 88 * k, 19 * k, Math.PI, 0); g.fill();
    sides((s) => oval(g, x + s * 7 * k, y - 83 * k, 3 * k, 4 * k, I)); g.beginPath(); g.arc(x, y - 77 * k, 6 * k, 0, Math.PI); g.fillStyle = '#7a2a20'; g.fill();
  };

  const COVERS = {
    'survivor-arena'(g) {
      sky(g, '#060a18', '#1a2f57', '#3f5f8e');
      DA.glow(g, 320, 150, 250, '#cfe0ff', 0.7); oval(g, 320, 150, 112, 112, '#fff3cf'); oval(g, 280, 116, 22, 20, '#e6d6a4'); oval(g, 366, 186, 26, 23, '#e6d6a4');
      sides((s) => shape(g, '#120d1c', 320 + s * 8, 96, 320 + s * 54, 44, 320 + s * 118, 78, 320 + s * 98, 88, 320 + s * 96, 120, 320 + s * 70, 104, 320 + s * 54, 130, 320 + s * 26, 112)); // manananggal
      oval(g, 320, 116, 18, 32, '#120d1c'); oval(g, 320, 78, 23, 24, '#120d1c'); line(g, '#c2283a', 6, 312, 144, 306, 164, 316, 180, 308, 198); sides((s) => oval(g, 320 + s * 8, 78, 4, 4, '#ff3b2a'));
      palm(g, 60, 330, 1.2, '#081020'); palm(g, 590, 336, 1.05, '#081020'); kubo(g, 170, 322, '#0a1426', '#0d1a30'); kubo(g, 480, 324, '#0a1426', '#0d1a30');
      rect(g, '#070d18', 0, 312, 640, 48);
      for (const [x, y] of [[36, 300], [250, 318], [396, 312], [560, 322], [120, 334]]) sides((s) => { DA.glow(g, x + s * 8, y, 12, '#ff2a1a', 1); oval(g, x + s * 8, y, 3.4, 2.6, '#ffd0a0'); });
      DA.glow(g, 320, 300, 110, '#ffc861', 0.9); // the lone albularyo
      rect(g, '#fff4dc', 304, 284, 32, 36, 6); rect(g, '#2f5fa8', 305, 316, 30, 20); shape(g, '#e23b3b', 306, 284, 334, 284, 320, 302); oval(g, 320, 272, 14, 14, '#c98f62'); shape(g, '#e0ad4c', 284, 270, 320, 238, 356, 270); rect(g, '#ffe28a', 340, 296, 13, 16, 3);
    },
    'neon-dash'(g) {
      sky(g, '#0b1030', '#4a2a80', '#d8583c');
      DA.glow(g, 520, 80, 120, '#cfe0ff', 0.7); oval(g, 520, 80, 40, 40, '#fff6d8');
      DA.glow(g, 180, 76, 70, '#ff8a4a', 0.8); shape(g, '#2c1c52', 0, 206, 120, 150, 166, 82, 194, 82, 242, 150, 380, 206);
      rect(g, '#0e1a1c', 0, 200, 640, 160); for (let x = 0; x < 640; x += 46) { rect(g, '#0a0c1a', x, 178 + (x % 3) * 6, 40, 30); rect(g, '#ffc86a', x + 10, 188 + (x % 3) * 6, 7, 8); }
      shape(g, '#1c1e2b', 288, 200, 352, 200, 700, 360, -60, 360); line(g, '#ffffff', 5, 288, 200, -60, 360); line(g, '#ffffff', 5, 352, 200, 700, 360);
      for (const x of [-1, 1]) for (const [a, b] of [[214, 226], [240, 262], [286, 320]]) line(g, '#ffffffaa', 3, 320 + x * (a - 190) * 0.75, a, 320 + x * (b - 190) * 0.75, b);
      const box = (x, y, w, h, c) => { DA.glow(g, x + w / 2, y + h / 2, w, c, 0.5); rect(g, c, x, y, w, h, 3); };
      box(186, 222, 66, 58, '#ff3b2c'); rect(g, '#1a1020', 193, 228, 52, 22); rect(g, '#ffd8c0', 192, 264, 10, 8); rect(g, '#ffd8c0', 236, 264, 10, 8);
      box(400, 236, 90, 22, '#ffd400'); for (let i = 0; i < 4; i++) shape(g, '#1a1500', 408 + i * 22, 236, 418 + i * 22, 236, 410 + i * 22, 258, 400 + i * 22, 258);
      banderitas(g, 8, 24);
      DA.glow(g, 320, 236, 90, '#ffe6a8', 0.8); DA.glow(g, 320, 290, 100, '#ff9d3d', 0.7); // habal-habal
      line(g, '#c9d4e6', 5, 286, 272, 354, 272); sides((s) => { oval(g, 320 + s * 36, 254, 8, 6, '#dff0ff'); line(g, '#3a4668', 12, 320 + s * 12, 300, 320 + s * 25, 316, 320 + s * 22, 332); });
      oval(g, 314, 230, 16, 17, '#f4f4f0'); rect(g, '#d8322a', 311, 213, 6, 24); rect(g, '#101018', 312, 304, 16, 40, 7); shape(g, '#d8322a', 303, 296, 337, 296, 332, 320, 308, 320); oval(g, 320, 308, 8, 5, '#ff8a6a');
      rect(g, '#f0a030', 300, 254, 40, 44, 12); rect(g, '#2e8a56', 307, 260, 26, 28, 6); oval(g, 324, 242, 16, 16, '#ff7a2c'); rect(g, '#ffffff', 308, 242, 32, 5);
    },
    'jeepney-rush'(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 540, 70, 38, 38, '#fff3a8'); for (const [x, y] of [[90, 90], [130, 80], [165, 94], [430, 60], [466, 54]]) oval(g, x, y, 40, 18, '#ffffff');
      shape(g, '#5fae6a', 0, 230, 120, 170, 260, 220, 420, 160, 640, 226, 640, 260, 0, 260);
      palm(g, 70, 270, 1.05, '#2f7a4a'); palm(g, 586, 272, 1.1, '#2f7a4a');
      rect(g, '#85807c', 0, 256, 640, 104); for (let x = 10; x < 640; x += 90) rect(g, '#ffffff', x, 304, 50, 7);
      banderitas(g, 4, 20);
      rect(g, '#c9d2dc', 214, 104, 212, 18, 8); rect(g, '#e63946', 206, 116, 228, 40, 8); DA.text(g, 'TARA LARO', 320, 136, { size: 3.4, align: 'center', color: '#ffe14d' }); // jeepney
      rect(g, '#ffd23f', 212, 154, 216, 74, 6); rect(g, '#25324a', 224, 160, 92, 58, 6); rect(g, '#25324a', 324, 160, 92, 58, 6); shape(g, '#ffffff44', 236, 160, 262, 160, 240, 218, 224, 218);
      oval(g, 370, 196, 15, 16, '#b57a4e'); rect(g, '#2a9df4', 354, 206, 32, 12, 4);
      rect(g, '#e8edf2', 222, 226, 196, 74, 12); for (let i = 0; i < 8; i++) rect(g, '#7d8894', 276 + i * 11.4, 238, 6, 42); sides((s) => { oval(g, 320 + s * 74, 258, 21, 21, '#ffffff'); oval(g, 320 + s * 74, 258, 14, 14, '#fff3a8'); oval(g, 320 + s * 112, 246, 10, 20, '#c9d2dc'); });
      for (let i = 0; i < 5; i++) { rect(g, '#c9d2dc', 262 + i * 28, 212, 4, 16); oval(g, 264 + i * 28, 210, 6, 6, FLAGS[i]); }
      rect(g, '#2a9df4', 212, 298, 216, 14, 6); for (let i = 0; i < 9; i++) shape(g, FLAGS[i % 5], 220 + i * 23, 298, 231 + i * 23, 312, 242 + i * 23, 298); sides((s) => rect(g, '#1c1a24', 320 + s * 88 - 17, 308, 34, 28, 8));
    },
    'agawan-base'(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 320, 58, 30, 30, '#fff3a8'); for (const [x, y] of [[96, 62], [130, 54], [168, 64]]) oval(g, x, y, 34, 16, '#ffffff');
      palm(g, 40, 178, 0.75, '#2f7a4a'); palm(g, 600, 178, 0.75, '#2f7a4a');
      for (const [x, wall, roof] of [[76, '#f2d27a', '#b5654a'], [256, '#9fc4ee', '#5f8f9c'], [436, '#f0a878', '#e63946']]) { rect(g, wall, x, 96, 128, 70); shape(g, roof, x - 14, 100, x + 10, 70, x + 118, 70, x + 142, 100); rect(g, '#7a5234', x + 80, 114, 30, 52); rect(g, '#5b3f2e', x + 18, 112, 46, 32); }
      rect(g, '#cdc3b2', 0, 164, 640, 196); banderitas(g, 4, 20);
      g.beginPath(); g.ellipse(138, 214, 104, 34, 0, 0, DA.TAU); g.fillStyle = 'rgba(230,57,70,0.4)'; g.fill(); g.strokeStyle = '#fffdf2'; g.lineWidth = 6; g.stroke();
      shape(g, 'rgba(90,225,115,0.55)', 452, 360, 500, 262, 640, 262, 640, 360); line(g, '#fffdf2', 8, 452, 360, 500, 262, 640, 262);
      oval(g, 138, 212, 28, 12, '#2a1a14'); oval(g, 138, 209, 15, 5, '#5a5a5a'); // their post, empty now
      bata(g, 84, 270, 0.92, '#e63946', '#23314f', [-46, -70, 50, -76], [-20, 0, 22, -4]);
      bata(g, 236, 306, 1.12, '#e63946', '#2b2b38', [-44, -72, 64, -66], [-24, 0, 26, -6]);
      for (const [y, x0] of [[232, 306], [256, 294], [282, 312]]) line(g, '#ffffffcc', 6, x0, y, x0 + 54, y);
      g.save(); g.translate(478, 232); g.rotate(0.2); rect(g, '#2a1a14', -6, -148, 12, 156, 4); rect(g, '#d9b45a', -3, -145, 6, 150, 2); shape(g, '#2a1a14', 2, -148, 76, -134, 62, -108, 76, -82, 2, -88); shape(g, '#e63946', 6, -142, 67, -130, 55, -108, 67, -88, 6, -94); g.restore(); // the flag
      bata(g, 424, 326, 1.42, '#ffd23f', '#e63946', [-40, -40, 42, -72], [-26, -14, 24, 0]);
    },
    piko(g) {
      sky(g, '#7cc8f8', '#ffe6a6'); // an alley in the morning
      shape(g, '#c98a6a', 0, 0, 176, 0, 214, 128, 0, 190); shape(g, '#8fa98c', 640, 0, 464, 0, 426, 128, 640, 190); rect(g, '#b98d74', 214, 62, 212, 70);
      for (const [x, y] of [[26, 48], [100, 44], [508, 44], [582, 48]]) rect(g, '#43382f', x, y, 44, 40, 3); for (const y of [22, 40]) { g.strokeStyle = '#33211c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(320, y + 40, 640, y - 6); g.stroke(); }
      [['#e63946', 262], ['#ffffff', 304], ['#ffd23f', 346]].forEach(([c, x]) => shape(g, c, x, 50, x + 30, 50, x + 26, 86, x + 4, 86));
      shape(g, '#8d8794', 0, 190, 214, 128, 426, 128, 640, 190, 640, 360, 0, 360);
      const box = (c, n, x0, x1, X0, X1, y0, y1) => { shape(g, c, x0, y0, x1, y0, X1, y1, X0, y1); line(g, '#fffdf2', 6, x0, y0, x1, y0, X1, y1, X0, y1, x0, y0); DA.text(g, n, (x0 + x1 + X0 + X1) / 4, (y0 + y1) / 2, { size: (y1 - y0) / 11, align: 'center', color: '#ffffff', outline: true }); };
      shape(g, '#fff3b8', 256, 152, 268, 134, 320, 126, 372, 134, 384, 152);
      box('#6fe0d0', '7', 256, 320, 244, 320, 152, 186); box('#ff8a7a', '8', 320, 384, 320, 396, 152, 186); box('#c79bff', '6', 280, 360, 272, 368, 186, 226);
      box('#8fe06a', '4', 218, 320, 198, 320, 226, 280); box('#ffb03a', '5', 320, 422, 320, 442, 226, 280); box('#ffd23f', '1', 254, 386, 240, 400, 280, 354);
      shape(g, '#2a1a14', 348, 262, 356, 244, 380, 242, 394, 256, 384, 272, 360, 274); shape(g, '#d8593c', 352, 260, 359, 247, 379, 246, 389, 256, 381, 268, 362, 270);
      g.globalAlpha = 0.35; oval(g, 258, 262, 34, 8, '#2a1a14'); g.globalAlpha = 1;
      bata(g, 258, 232, 1.35, '#ffd23f', '#e63946', [-46, -66, 44, -72], [-6, 0, 20, -20]); // one foot, arms out
    },
    'luksong-baka'(g) {
      rect(g, '#cfe6ee', 0, 0, 640, 200); rect(g, '#6f7f88', 0, 0, 640, 34); // covered court
      for (let x = -20, i = 0; x < 640; x += 54, i++) line(g, '#8d979c', 7, x, i % 2 ? 38 : 72, x + 54, i % 2 ? 72 : 38);
      for (let r = 2; r >= 0; r--) { rect(g, r % 2 ? '#c7bda8' : '#d6ccb6', 0, 112 + (2 - r) * 34, 640, 36); for (let i = 0; i < 13; i++) if ((i * 7 + r * 3) % 4) { const x = 22 + i * 50 + (r % 2) * 20, y = 112 + (2 - r) * 34; oval(g, x, y - 2, 13, 15, ['#e63946', '#ffd23f', '#2a9df4', '#ff86bd', '#3aa655'][(i + r) % 5]); oval(g, x, y - 20, 9, 9, ['#b9783f', '#8f5528', '#c98f62'][(i + r) % 3]); } }
      rect(g, '#3a7fb8', 0, 210, 640, 26); rect(g, '#5fa38f', 0, 236, 640, 124);
      shape(g, 'rgba(216,84,62,0.6)', 170, 262, 470, 262, 540, 360, 100, 360); line(g, '#ffffffcc', 6, 0, 262, 640, 262);
      g.globalAlpha = 0.3; oval(g, 322, 330, 78, 13, '#2a1a14'); g.globalAlpha = 1;
      for (const [c, w] of [['#2a1a14', 33], ['#a5672f', 24]]) { line(g, c, w, 290, 262, 296, 294, 286, 326); line(g, c, w, 356, 236, 352, 268, 312, 282); } // the baka: hands on knees
      line(g, '#2a1a14', 66, 296, 246, 352, 224); line(g, '#2a7de0', 56, 296, 246, 352, 224);
      oval(g, 396, 226, 29, 29, '#2a1a14'); oval(g, 396, 226, 25, 25, '#a5672f'); g.fillStyle = '#231510'; g.beginPath(); g.arc(396, 222, 25, Math.PI * 0.9, Math.PI * 1.95); g.fill(); oval(g, 408, 230, 3.5, 5, '#2a1a14');
      bata(g, 318, 196, 1.45, '#ffd23f', '#e63946', [-22, -6, 26, -6], [-56, -8, 56, -16]); // legs wide, right over the top
      for (const [x, y] of [[232, 226], [214, 206], [412, 188], [430, 172]]) oval(g, x, y, 9, 7, '#ffffffcc');
    },
    'chinese-garter'(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 320, 74, 40, 40, '#fff3a8'); for (const [x, y] of [[150, 64], [184, 54], [220, 66]]) oval(g, x, y, 34, 16, '#ffffff');
      palm(g, 34, 224, 0.85, '#2f7a4a'); palm(g, 612, 226, 0.88, '#2f7a4a');
      for (const [x, wall, roof] of [[84, '#8ccdb0', '#b5654a'], [250, '#f2d27a', '#5f8f9c'], [420, '#ffb7c8', '#a9b3b8']]) { rect(g, wall, x, 140, 134, 84); shape(g, roof, x - 14, 144, x + 10, 112, x + 124, 112, x + 148, 144); rect(g, '#7a5234', x + 84, 162, 34, 62); rect(g, '#5b3f2e', x + 18, 158, 50, 36); }
      rect(g, '#cdc3b2', 0, 220, 640, 140); banderitas(g, 4, 20);
      const band = (y, dip) => { for (const [c, w, d] of [['#2a1a14', 15], ['#ff3f8f', 9], ['#ffd23f', 9, [14, 22]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d || []); g.beginPath(); g.moveTo(112, y); g.quadraticCurveTo(320, y + dip, 528, y); g.stroke(); } g.setLineDash([]); };
      band(196, 10);
      bata(g, 112, 332, 1.35, '#4cc3f0', '#3b3b4a', [-30, -104, 26, -104], [-18, 0, 18, 0]); bata(g, 528, 332, 1.35, '#2fa58a', '#5a3a7a', [-26, -104, 30, -104], [-18, 0, 18, 0]); // hands up: taas-kamay
      bata(g, 320, 196, 1.3, '#ffd23f', '#e63946', [-54, -92, 54, -92], [-48, -14, 48, -22]);
      band(212, 12);
      g.globalAlpha = 0.3; oval(g, 320, 336, 48, 9, '#2a1a14'); g.globalAlpha = 1;
      for (const s of [-1, 1]) for (const [y, w] of [[250, 30], [276, 44], [302, 30]]) line(g, '#ffffffcc', 6, 320 + s * 26, y, 320 + s * (26 + w), y);
    },
    'luksong-tinik'(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 84, 70, 34, 34, '#fff3a8'); for (const [x, y] of [[470, 66], [506, 56], [544, 68]]) oval(g, x, y, 36, 17, '#ffffff');
      palm(g, 44, 232, 0.9, '#2f7a4a'); palm(g, 604, 234, 0.95, '#2f7a4a');
      for (const [x, wall, roof] of [[70, '#8ccdb0', '#5f8f9c'], [430, '#f0a878', '#b5654a']]) { rect(g, wall, x, 142, 140, 84); shape(g, roof, x - 14, 146, x + 10, 114, x + 130, 114, x + 154, 146); rect(g, '#7a5234', x + 88, 164, 34, 62); rect(g, '#5b3f2e', x + 20, 160, 50, 36); }
      rect(g, '#cdc3b2', 0, 222, 640, 138); banderitas(g, 4, 20); line(g, '#fffdf2', 7, 0, 344, 640, 344);
      const I = '#2a1a14', skin = '#b9783f';
      g.setLineDash([12, 12]); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(150, 300); g.quadraticCurveTo(300, -60, 470, 210); g.stroke(); g.setLineDash([]); // the arc
      sides((s) => { // two seated players, feet and hands stacked in the middle
        const x = 320 + s * 104, shirt = s < 0 ? '#2a7de0' : '#2fa58a', far = s < 0 ? '#a5672f' : '#c98f62'; oval(g, 320 + s * 70, 334, 74, 10, 'rgba(50,30,30,0.28)'); g.lineCap = 'round';
        for (const [c, w] of [[I, 22], [far, 14]]) { line(g, c, w, x, 322, 320 + s * 14, 322 - (s < 0 ? 0 : 16)); line(g, c, w - 3, x - s * 4, 274, 320 + s * 44, 268, 320 + s * 6, s < 0 ? 250 : 228); }
        rect(g, I, x - 24, 250, 48, 84, 10); rect(g, shirt, x - 19, 255, 38, 74, 7); oval(g, x + s * 2, 226, 32, 32, I); oval(g, x + s * 2, 227, 28, 28, far); g.fillStyle = '#231510'; g.beginPath(); g.arc(x + s * 2, 222, 28, Math.PI, 0); g.fill();
        oval(g, x - s * 14, 230, 4, 6, I); oval(g, x - s * 13, 243, 7, 5, '#7a2a20');
        for (const [c, w] of [[I, 11], [far, 6]]) for (let i = -2; i <= 2; i++) { const a = i * 0.45, y = s < 0 ? 246 : 222; line(g, c, w, 320, y, 320 + Math.sin(a) * 24, y - Math.cos(a) * 24); }
      });
      bata(g, 318, 186, 1.18, '#ffd23f', '#e63946', [-52, -96, 52, -96], [-46, -8, 46, -14]);
    },
    sipa(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 74, 72, 34, 34, '#fff3a8'); for (const [x, y] of [[540, 58], [576, 48], [610, 60]]) oval(g, x, y, 36, 17, '#ffffff');
      palm(g, 30, 226, 0.85, '#2f7a4a'); palm(g, 616, 228, 0.9, '#2f7a4a');
      for (const [x, wall, roof] of [[60, '#f2d27a', '#a9b3b8'], [446, '#8ccdb0', '#b5654a']]) { rect(g, wall, x, 140, 134, 84); shape(g, roof, x - 14, 144, x + 10, 112, x + 124, 112, x + 148, 144); rect(g, '#7a5234', x + 84, 162, 34, 62); rect(g, '#5b3f2e', x + 18, 158, 50, 36); }
      rect(g, '#cdc3b2', 0, 220, 640, 140); banderitas(g, 4, 20);
      g.strokeStyle = '#fffdf2'; g.lineWidth = 7; g.beginPath(); g.ellipse(320, 318, 236, 30, 0, 0, DA.TAU); g.stroke();
      bata(g, 112, 296, 0.95, '#ff86bd', '#2a7de0', [-46, -92, 46, -92], [-16, 0, 16, 0]); bata(g, 536, 296, 0.95, '#3aa655', '#24406b', [-46, -92, 46, -92], [-16, 0, 16, 0]);
      bata(g, 282, 326, 1.4, '#ffd23f', '#e63946', [-56, -76, 50, -88], [-12, 0, 52, -40]);
      const C = ['#e63946', '#ffd23f', '#3aa655', '#2a9df4', '#ff86bd', '#ff8c1a', '#ffffff'], x = 404, y = 150; // the sipa, flying up
      g.lineCap = 'round'; for (const under of [1, 0]) C.forEach((c, i) => { const u = i / 6 - 0.5; g.strokeStyle = under ? '#2a1a14' : c; g.lineWidth = under ? 17 : 10; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 8 + u * 86, y + 52, x - 26 + u * 104 + (i % 2) * 10, y + 104 - Math.abs(u) * 26); g.stroke(); });
      oval(g, x, y, 31, 31, '#2a1a14'); oval(g, x, y, 26, 26, '#c3ccd6'); oval(g, x, y, 19, 19, '#e4eaf1'); oval(g, x, y, 9, 9, '#2a1a14');
      for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.33; line(g, i % 2 ? '#ffffff' : '#ffd23f', 6, x + Math.cos(a) * 46, y + Math.sin(a) * 46, x + Math.cos(a) * 70, y + Math.sin(a) * 70); }
    },
    taguan(g) {
      sky(g, '#2b2a78', '#8a4a9a', '#ffa36a');
      oval(g, 226, 76, 70, 70, 'rgba(255,243,184,0.25)'); oval(g, 226, 76, 46, 46, '#fff3b8'); for (const [x, y, r] of [[210, 64, 9], [240, 84, 12], [218, 98, 6]]) oval(g, x, y, r, r, '#f0d98a');
      for (let i = 0; i < 18; i++) rect(g, '#ffffffcc', (i * 137) % 640, 34 + ((i * 53) % 78), 4, 4);
      palm(g, 28, 176, 0.75, '#1f4a4a'); palm(g, 616, 176, 0.75, '#1f4a4a');
      for (const [x, wall, roof] of [[70, '#a8687a', '#6b3550'], [262, '#b98a6a', '#8f2a4a'], [440, '#6a8f9c', '#3f5f7a']]) { rect(g, wall, x, 104, 130, 66); shape(g, roof, x - 14, 108, x + 10, 78, x + 120, 78, x + 144, 108); rect(g, '#ffe08a', x + 18, 118, 42, 28); rect(g, '#4a2f3a', x + 84, 120, 30, 50); }
      rect(g, '#8d84a8', 0, 168, 640, 192); banderitas(g, 4, 20);
      bata(g, 402, 214, 0.95, '#ff86bd', '#2a7de0', [-30, -78, 30, -80], [-14, 0, 14, 0]);
      const dahon = (x, y, k) => { for (const [a, b, r] of [[-46, -30, 34], [46, -30, 34], [-22, -58, 34], [24, -58, 34], [0, -30, 42]]) oval(g, x + a * k, y + b * k, (r + 4) * k, (r + 2) * k, '#2a1a14'); for (const [a, b, r] of [[-46, -30, 34], [46, -30, 34], [-22, -58, 34], [24, -58, 34], [0, -30, 42]]) oval(g, x + a * k, y + b * k, r * k, r * 0.92 * k, '#4a9a50'); for (const [a, b] of [[-44, -38], [-16, -70], [22, -44], [48, -28]]) oval(g, x + a * k, y + b * k, 7 * k, 7 * k, '#ff7aa8'); };
      dahon(404, 262, 1.05);
      rect(g, '#2a1a14', 524, 216, 72, 124, 10); rect(g, '#2a7de0', 529, 221, 62, 114, 8); for (const y of [250, 290]) rect(g, '#1d5fae', 529, y, 62, 7);
      for (const s of [-1, 1]) { oval(g, 516 + s * 9 - 8, 262, 9, 10, '#2a1a14'); oval(g, 516 + s * 9 - 8, 262, 6.5, 7.5, '#ffffff'); oval(g, 517 + s * 9 - 8, 263, 3, 4, '#2a1a14'); }
      g.fillStyle = 'rgba(255,246,200,0.34)'; g.beginPath(); g.moveTo(196, 262); g.lineTo(470, 170); g.lineTo(480, 300); g.closePath(); g.fill();
      bata(g, 150, 338, 1.5, '#ffd23f', '#e63946', [-32, -40, 42, -56], [-20, 0, 18, 0]); rect(g, '#2a1a14', 208, 246, 34, 18, 4); rect(g, '#e63946', 211, 249, 22, 12, 3); rect(g, '#fff3b8', 233, 247, 8, 16, 2);
    },
    trompo(g) {
      sky(g, '#e8743b', '#ffb35c', '#ffe9b0');
      oval(g, 520, 74, 44, 44, '#fff3c0'); palm(g, 604, 176, 0.75, '#4f7a3a');
      rect(g, '#d99a5c', 210, 70, 220, 90); shape(g, '#d99a5c', 210, 72, 320, 10, 430, 72); for (const x of [176, 414]) { rect(g, '#c98748', x, 34, 50, 126); shape(g, '#a85a34', x - 6, 36, x + 25, 4, x + 56, 36); oval(g, x + 25, 66, 10, 14, '#5b3020'); } rect(g, '#7a3d22', 298, 104, 44, 56, 20); oval(g, 320, 66, 14, 14, '#ffe9b0'); // simbahan
      rect(g, '#d8a874', 0, 156, 640, 204); banderitas(g, 4, 20);
      g.lineWidth = 20; g.strokeStyle = '#6e3f28'; g.beginPath(); g.ellipse(352, 276, 246, 88, 0, 0, DA.TAU); g.fillStyle = '#b5764a'; g.fill(); g.stroke(); g.lineWidth = 9; g.strokeStyle = '#fffdf2'; g.stroke();
      bata(g, 74, 330, 1.25, '#ffd23f', '#e63946', [-34, -44, 44, -84], [-18, 0, 18, 0]);
      const top = (x, y, k, c, s, tilt) => { // nail at x,y
        oval(g, x + 8 * k, y + 2, 46 * k, 15 * k, 'rgba(50,20,10,0.4)'); g.save(); g.translate(x, y); g.rotate(tilt); g.scale(k, k);
        rect(g, '#2a1a14', -5, -24, 10, 26, 4); rect(g, '#d5dbe2', -2, -20, 4, 20); g.beginPath(); g.moveTo(-54, -70); g.bezierCurveTo(-52, -40, -18, -32, -9, -16); g.lineTo(9, -16); g.bezierCurveTo(18, -32, 52, -40, 54, -70); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#2a1a14'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
        oval(g, 0, -72, 57, 35, '#2a1a14'); oval(g, 0, -72, 51, 30, c); g.strokeStyle = s; g.lineWidth = 11; g.beginPath(); g.ellipse(0, -72, 38, 21, 0, 0, DA.TAU); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -72, 45, 26, 0, 3.5, 4.9); g.stroke(); oval(g, 0, -72, 11, 7, '#e2b277'); g.restore();
      };
      line(g, '#ffffff99', 9, 176, 306, 226, 298); line(g, '#ffffff99', 6, 186, 282, 230, 278); line(g, '#ffffffaa', 9, 548, 214, 512, 236);
      top(574, 216, 0.72, '#3aa655', '#ffd23f', 0.75); top(400, 300, 1.14, '#2a7de0', '#ffffff', 0.24); top(284, 320, 1.3, '#e63946', '#ffd23f', -0.12);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * DA.TAU; line(g, i % 2 ? '#ffffff' : '#ffd23f', 7, 346 + Math.cos(a) * 20, 226 + Math.sin(a) * 18, 346 + Math.cos(a) * 52, 226 + Math.sin(a) * 44); }
    },
    holen(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 566, 60, 30, 30, '#fff3a8'); for (const [x, y] of [[84, 58], [118, 50], [152, 60]]) oval(g, x, y, 34, 16, '#ffffff');
      palm(g, 612, 170, 0.7, '#2f7a4a'); palm(g, 24, 170, 0.7, '#2f7a4a');
      for (const [x, wall, roof] of [[60, '#f0a878', '#b5654a'], [256, '#ffcf6a', '#e63946'], [450, '#8ccdb0', '#5f8f9c']]) { rect(g, wall, x, 90, 130, 66); shape(g, roof, x - 14, 94, x + 10, 64, x + 120, 64, x + 144, 94); rect(g, '#7a5234', x + 80, 106, 32, 50); rect(g, '#5b3f2e', x + 18, 104, 46, 32); }
      rect(g, '#c99b69', 0, 154, 640, 206); banderitas(g, 4, 20);
      g.lineWidth = 15; g.strokeStyle = '#9b6a3c'; g.beginPath(); g.ellipse(352, 262, 206, 84, 0, 0, DA.TAU); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#fffdf2'; g.stroke();
      bata(g, 84, 330, 1.25, '#ffd23f', '#e63946', [-34, -44, 50, -46], [-18, 0, 18, 0]);
      const bola = (x, y, r, c, s) => { oval(g, x + r * 0.2, y + r * 0.45, r * 1.05, r * 0.8, 'rgba(60,30,10,0.35)'); oval(g, x, y, r + 5, r + 5, '#2a1a14'); oval(g, x, y, r, r, c); g.lineCap = 'round'; g.strokeStyle = s; g.lineWidth = r * 0.42; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.1); g.bezierCurveTo(x - r * 0.2, y - r * 0.8, x + r * 0.2, y + r * 0.8, x + r * 0.6, y + r * 0.1); g.stroke(); oval(g, x - r * 0.35, y - r * 0.45, r * 0.27, r * 0.18, '#ffffff'); };
      line(g, '#ffffffaa', 9, 196, 296, 276, 276); line(g, '#ffffffaa', 6, 204, 274, 270, 260);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * DA.TAU; line(g, i % 2 ? '#ffffff' : '#ffd23f', 6, 352 + Math.cos(a) * 40, 254 + Math.sin(a) * 34, 352 + Math.cos(a) * 66, 254 + Math.sin(a) * 54); }
      bola(420, 222, 27, '#2a7de0', '#ffd23f'); bola(446, 290, 29, '#2fa56a', '#ffd23f'); bola(352, 196, 24, '#8a4fd0', '#ff86bd'); bola(574, 232, 28, '#e63946', '#ffffff'); bola(320, 264, 36, '#f4f1e6', '#e63946');
    },
    'tumba-lata'(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 560, 62, 32, 32, '#fff3a8'); for (const [x, y] of [[90, 60], [124, 52], [160, 62]]) oval(g, x, y, 34, 16, '#ffffff');
      palm(g, 610, 190, 0.8, '#2f7a4a');
      for (const [x, wall, roof] of [[-20, '#9fc4ee', '#5f8f9c'], [150, '#f2d27a', '#b5654a'], [430, '#f0a878', '#a9b3b8']]) { rect(g, wall, x, 100, 130, 74); shape(g, roof, x - 14, 104, x + 10, 74, x + 120, 74, x + 144, 104); rect(g, '#7a5234', x + 80, 120, 32, 54); rect(g, '#5b3f2e', x + 18, 116, 46, 34); }
      rect(g, '#cdc3b2', 0, 172, 640, 188); banderitas(g, 4, 20);
      g.strokeStyle = '#fffdf2'; g.lineWidth = 7; g.beginPath(); g.ellipse(410, 292, 150, 36, 0, 0, DA.TAU); g.stroke(); line(g, '#fffdf2', 9, 0, 336, 640, 336);
      bata(g, 560, 262, 0.95, '#2a7de0', '#23314f', [-46, -78, 44, -84], [-18, 0, 20, 0]);
      const lata = (x, y, rot, c) => { g.save(); g.translate(x, y); g.rotate(rot); rect(g, '#2a1a14', -22, -27, 44, 54, 6); rect(g, '#dfe6ec', -19, -24, 38, 48, 4); rect(g, c, -19, -13, 38, 28); rect(g, '#fffdf2', -13, -5, 26, 12, 2); oval(g, 0, -23, 19, 5, '#f4f8fb'); g.restore(); };
      [[372, 286, 0, '#e63946'], [450, 290, 0.5, '#4aa8e8'], [330, 214, -0.6, '#3aa655'], [420, 206, 0.35, '#ffd23f'], [478, 160, 0.9, '#ff8c1a'], [384, 134, -0.3, '#8a4a2a']].forEach((q) => lata(...q));
      for (let i = 0; i < 12; i++) { const a = (i / 12) * DA.TAU; line(g, i % 2 ? '#ffffff' : '#ffd23f', 6, 402 + Math.cos(a) * 58, 236 + Math.sin(a) * 48, 402 + Math.cos(a) * 84, 236 + Math.sin(a) * 70); }
      line(g, '#ffffffaa', 5, 236, 214, 288, 226); line(g, '#ffffffaa', 5, 244, 238, 290, 246);
      g.save(); g.translate(332, 250); g.rotate(1.9); rect(g, '#2a1a14', -16, -32, 32, 64, 16); rect(g, '#2a9df4', -12, -28, 24, 56, 12); line(g, '#ffffff', 6, -9, 0, 0, -15, 9, 0); g.restore(); // pamato
      bata(g, 138, 330, 1.45, '#ffd23f', '#e63946', [-34, -44, 52, -92], [-20, 0, 18, 0]);
    },
    patintero(g) {
      sky(g, '#2f9df0', '#8fd4ff', '#fff0c4');
      oval(g, 92, 66, 34, 34, '#fff3a8'); for (const [x, y] of [[230, 56], [262, 48], [294, 58], [560, 70], [594, 64]]) oval(g, x, y, 34, 16, '#ffffff');
      palm(g, 40, 200, 0.8, '#2f7a4a'); palm(g, 606, 204, 0.8, '#2f7a4a');
      for (const [x, wall, roof] of [[92, '#f0a878', '#b5654a'], [262, '#ffcf6a', '#e63946'], [432, '#8ccdb0', '#5f8f9c']]) { rect(g, wall, x, 112, 130, 74); shape(g, roof, x - 14, 116, x + 10, 86, x + 120, 86, x + 144, 116); rect(g, '#7a5234', x + 80, 132, 32, 54); rect(g, '#5b3f2e', x + 18, 128, 46, 34); }
      rect(g, '#cdc3b2', 0, 184, 640, 176); banderitas(g, 4, 20);
      line(g, '#fffdf2', 7, 190, 200, 450, 200); line(g, '#fffdf2', 9, 118, 262, 522, 262); line(g, '#fffdf2', 9, 190, 200, 118, 262, 46, 328, 594, 328, 522, 262, 450, 200); line(g, '#fffdf2', 7, 320, 200, 320, 328); // chalk court
      bata(g, 218, 262, 0.95, '#2a7de0', '#23314f', [-46, -70, 48, -62], [-18, 0, 20, 0]); bata(g, 462, 264, 0.95, '#3aa655', '#24406b', [-60, -56, 40, -76], [-24, 0, 18, 0]);
      line(g, '#ffffffaa', 5, 236, 316, 286, 312); line(g, '#ffffffaa', 5, 226, 292, 282, 290);
      bata(g, 330, 332, 1.45, '#ffd23f', '#e63946', [-30, -36, 28, -62], [-20, -14, 14, 0]);
    },
    'sari-sari'(g) {
      rect(g, '#f4c36a', 0, 0, 640, 360); for (let x = 0; x < 640; x += 40) rect(g, '#e9b355', x, 0, 4, 360);
      rect(g, '#4a2a1c', 70, 96, 500, 190); for (const y of [150, 206]) rect(g, '#8a5a34', 70, y, 500, 8);
      const goods = ['#e8413c', '#ffd23f', '#3aa655', '#2a9df4', '#ff86bd', '#ffffff', '#ff8c1a'];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { const c = goods[(i * 3 + r * 2) % 7], y = 150 + r * 56; if (i % 3) rect(g, c, 84 + i * 37, y - 34, 24, 34, 3); else { rect(g, c, 86 + i * 37, y - 28, 20, 28, 6); rect(g, '#f4f4ea', 91 + i * 37, y - 37, 10, 10, 2); } }
      for (let i = 0; i < 15; i++) { const x = 82 + i * 34; line(g, '#ffffff88', 1.5, x + 9, 88, x + 9, 100); rect(g, goods[i % 7], x, 98, 18, 14, 2); }
      oval(g, 320, 236, 34, 36, '#c98f62'); oval(g, 320, 212, 38, 24, '#2a1a16'); oval(g, 320, 190, 14, 12, '#2a1a16'); rect(g, '#ff86bd', 276, 268, 88, 40, 18); sides((s) => { oval(g, 320 + s * 13, 238, 4, 5, '#2a1a16'); oval(g, 320 + s * 22, 250, 6, 4, '#ff9d8a'); }); g.strokeStyle = '#7a2a20'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(320, 246, 11, 0.3, 2.84); g.stroke(); // tindera
      rect(g, '#1f8a56', 40, 282, 560, 78, 6); rect(g, '#2aa86a', 40, 282, 560, 12, 6); DA.text(g, 'PABILI PO!', 320, 328, { size: 5, align: 'center', color: '#fff4c8' });
      for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 40, 0); g.lineTo(i * 40 + 40, 0); g.lineTo(i * 40 + 40, 58); g.arc(i * 40 + 20, 58, 20, 0, Math.PI); g.closePath(); g.fillStyle = i % 2 ? '#ffffff' : '#e8413c'; g.fill(); }
    },
  };

  DA.cover = (g, game) => {
    if (COVERS[game.id]) return COVERS[game.id](g);
    const rng = new DA.RNG(game.id);
    sky(g, game.colors[0], game.colors[1]);
    for (let i = 0; i < 40; i++) oval(g, rng.range(0, 640), rng.range(0, 360), rng.range(8, 34), rng.range(8, 34), rng.pick(game.colors));
  };
})(window.DA);
