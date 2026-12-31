/* piko/hud.js - score, clock, buhay, the row of boxes, what to press, banners. */
(function (DA, PK) {
  'use strict';
  const C = PK.CONFIG, P = C.palette, W = C.words, INK = P.ink;
  const HUD = (PK.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('pk-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };
  const slipper = (on) => DA.sprite('pk-buhay' + on, 64, (g) => PK.Art.tsinelas(g, 0, 0, 0.35, on ? '#e63946' : 'rgba(60,40,40,0.5)', 1.05));

  /** 1 to LANGIT, and how far you are. */
  HUD.boxes = (ctx, play, cx, y, k) => {
    for (let n = 1; n <= 9; n++) {
      const on = n === play.box, past = n < play.box, w = (n === 9 ? 106 : 50) * k, x = cx + ((n - 1) * 56 - 252 + (n === 9 ? 28 : 0)) * k;
      ctx.globalAlpha = on || past ? 1 : 0.85;
      DA.panel(ctx, x - w / 2, y - 21 * k, w, 42 * k, { fill: on ? P.yellow : past ? '#2f8a4a' : '#3a3444', stroke: on ? '#ffffff' : INK, line: on ? 5 : 3, radius: 9 });
      DA.text(ctx, n === 9 ? 'LANGIT' : String(n), x, y + 1, { size: (n === 9 ? 2.6 : 4) * k, align: 'center', color: on ? INK : '#ffffff' });
      ctx.globalAlpha = 1;
    }
    if (play.ikot) DA.text(ctx, W.round + ' ' + (play.ikot + 1), cx, y + 40 * k, { size: 3 * k, align: 'center', color: P.pink, outline: true });
  };
  /** One line at the bottom: what your finger should be doing. */
  HUD.hint = (ctx, play, view) => {
    const tall = view.h > view.w, st = play.state, n = st === 'tayo' ? play.stop() : null, w = Math.min(640, view.w - 50), y = view.h - (tall ? 92 : 38), T = play.real;
    let str = '', col = '#ffffff';
    if (st === 'hagis' || st === 'handa') { str = W.toss + ' ' + (play.box === 9 ? 'LANGIT' : W.box + ' ' + play.box); col = P.yellow; } else if (play.wobble) { str = W.steady; col = P.alert; } else if (n) { str = n.side ? (n.side < 0 ? W.left : W.right) + ' ' + W.side : W.hop; col = n.side ? '#8fd6ff' : P.good; }
    if (n && n.side) { const s = DA.sprite('pk-gilid', 128, (g) => { const l = g.createLinearGradient(-64, 0, 64, 0); l.addColorStop(0, 'rgba(42,157,244,0.8)'); l.addColorStop(1, 'rgba(42,157,244,0)'); g.fillStyle = l; g.fillRect(-64, -64, 128, 128); }); ctx.save(); if (n.side > 0) { ctx.translate(view.w, 0); ctx.scale(-1, 1); } ctx.globalAlpha = 0.6 + 0.2 * Math.sin(T * 12); ctx.drawImage(s.canvas, 0, 0, view.w * 0.17, view.h); ctx.restore(); }
    if (!str) return;
    DA.panel(ctx, view.w / 2 - w / 2, y - 25, w, 50, { fill: 'rgba(42,26,40,0.88)', stroke: col, line: 4, radius: 13 });
    PK.Art.label(ctx, str, view.w / 2, y + 1, w - 34, 3.2, col);
  };

  HUD.render = (ctx, play, view) => {
    const tall = view.h > view.w, top = tall ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, !play.dead && play.lives === 1 ? 0.24 + 0.14 * Math.sin(T * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('pk-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(20,28,40,0.76)'); l.addColorStop(0.7, 'rgba(20,28,40,0.52)'); l.addColorStop(1, 'rgba(20,28,40,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 118);
    if (!play.dead) HUD.hint(ctx, play, view);
    if (tall) HUD.boxes(ctx, play, cx, top + 148, Math.min(1.2, (view.w - 36) / 610)); else HUD.boxes(ctx, play, 206, 142, 0.68);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 1) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.5, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // Clock, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#24406b', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    DA.text(ctx, play.rounds + ' LAMPAS', cx, y + 44, { size: 2.7, align: 'center', color: P.dim, outline: true });
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) DA.drawSprite(ctx, slipper(i < play.lives), x1 - 16 - (C.lives.max - 1 - i) * 36, y - 2, 0.82 + (i === play.lives ? play.hurt * 0.5 : 0));
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });

    const g = play.big, age = g ? play.real - g.at : 9; // the big words over the court
    if (g && age < g.max && !play.dead) {
      const k = DA.ease.outBack(Math.min(1, age * 4.5)), size = Math.min(14, (view.w * (tall ? 0.88 : 0.5)) / DA.textWidth(g.str, 1)) * (1 + 0.03 * Math.sin(T * 14));
      ctx.save(); ctx.globalAlpha = Math.min(1, (g.max - age) * 4); ctx.translate(cx, tall ? view.h * 0.42 : view.h * 0.4); ctx.scale(k, k); ctx.rotate(-0.03);
      DA.text(ctx, g.str, 0, size * 0.9, { size, align: 'center', color: '#a01850', outline: true }); DA.text(ctx, g.str, 0, 0, { size, align: 'center', color: P.yellow, outline: true }); ctx.restore();
    }
    for (const c of play.confetti) { if (c.y < -20 || c.y > view.h) continue; ctx.globalAlpha = Math.min(1, c.life * 2); ctx.fillStyle = c.c; const q = Math.abs(Math.cos(c.a * 1.7)); ctx.fillRect(c.x, c.y, c.s, c.s * 0.7 * q + 2); }
    ctx.globalAlpha = 1;
    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view);
  };

  HUD.banner = (ctx, b, view) => {
    const age = b.max - b.life, w = Math.min(560, view.w - 90), k = DA.ease.outBack(Math.min(1, age * 5)), tall = view.h > view.w, z = k * (tall ? 0.92 : 0.56);
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    ctx.translate(tall ? view.w / 2 : view.w - 180, tall ? view.h * 0.835 : 220); ctx.scale(z, z); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(20,36,66,0.92)', stroke: b.color, line: 6, radius: 16 });
    PK.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    PK.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.PK);
