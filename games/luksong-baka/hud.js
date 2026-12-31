/* luksong-baka/hud.js - score, clock, buhay, the ladder of stances, the two press lamps, banners. */
(function (DA, LB) {
  'use strict';
  const C = LB.CONFIG, P = C.palette, W = C.words, INK = P.ink;
  const HUD = (LB.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('lb-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };
  const slipper = (on) => DA.sprite('lb-buhay' + on, 64, (g) => LB.Art.tsinelas(g, 0, 0, 0.35, on ? '#e63946' : 'rgba(60,40,40,0.5)', 1.05));

  // ---- The two presses: a foot that leaps, a hand that pushes --------------------------
  const lamp = (i, color) => DA.sprite('lb-pindot' + i + color, 130, (g) => {
    const disc = (r, c) => { g.beginPath(); g.arc(0, 0, r, 0, DA.TAU); g.fillStyle = c; g.fill(); };
    disc(56, INK); disc(50, '#ffffff'); disc(43, color); g.lineCap = g.lineJoin = 'round';
    const path = (w, c, ...lines) => { g.strokeStyle = c; g.lineWidth = w; for (const l of lines) { g.beginPath(); for (let k = 0; k < l.length; k += 2) g.lineTo(l[k], l[k + 1]); g.stroke(); } };
    const icon = i ? [[-13, 20, -13, -8], [-4, 20, -4, -18], [5, 20, 5, -16], [14, 20, 14, -8], [-4, 24, -24, 6]] : [[0, 22, 0, -20], [-17, -4, 0, -22, 17, -4]];
    path(18, INK, ...icon); path(10, '#ffffff', ...icon);
  });
  HUD.lamps = (ctx, play, view) => {
    const tall = view.h > view.w, y = tall ? view.h * 0.87 : view.h - 78, k = tall ? 1 : 0.6, gap = (tall ? 118 : 86), n = play.next(), two = play.level > 0;
    for (let i = 0; i < (two ? 2 : 1); i++) {
      const x = view.w / 2 + (two ? (i ? gap : -gap) : 0), m = play.marks[i], on = n && (i ? n === play.push : n === play.jump), left = on ? n.t - play.clock : 9, hot = on && Math.abs(left) <= play.graze;
      ctx.globalAlpha = on || m > 0 ? 1 : 0.62;
      DA.drawSprite(ctx, lamp(i, m > 0 ? play.markColor[i] : hot ? (Math.abs(left) <= play.clean ? P.good : P.yellow) : i ? '#e8574a' : '#2a7de0'), x, y, k * (1 + m * 0.22 + (hot ? 0.12 : 0)));
      if (on && left > 0 && left < 0.62) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, (56 + left * 90) * k, 0, DA.TAU); ctx.stroke(); }
      DA.text(ctx, i ? W.push : W.jump, x, y + 78 * k, { size: tall ? 3.4 : 2.6, align: 'center', color: on ? P.yellow : '#ffffff', outline: true });
      ctx.globalAlpha = 1;
    }
  };

  /** NAKAYUKO to TAYO, and how far you are. */
  HUD.ladder = (ctx, play, x, y) => {
    const n = C.stances.length, dy = 42;
    C.stances.forEach((L, i) => {
      const yy = y + (n - 1 - i) * dy, on = i === play.level, past = i < play.level, w = on ? 196 : 168;
      ctx.globalAlpha = on ? 1 : 0.9;
      DA.panel(ctx, x, yy - 17, w, 34, { fill: on ? '#2a7de0' : past ? '#2f8a4a' : '#3a3f4a', stroke: on ? '#ffffff' : INK, line: on ? 4 : 2.5, radius: 9 });
      LB.Art.label(ctx, L.name + (on && play.ikot ? ' +' + play.ikot : ''), x + w / 2, yy + (on ? -4 : 0), w - 22, on ? 2.6 : 2.3, past || on ? '#ffffff' : '#ffe9c4');
      if (on) for (let k = 0; k < L.need; k++) { ctx.fillStyle = k < play.done ? P.yellow : 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 12 + k * ((w - 24) / L.need), yy + 7, (w - 24) / L.need - 3, 5); }
      ctx.globalAlpha = 1;
    });
  };

  HUD.render = (ctx, play, view) => {
    const tall = view.h > view.w, top = tall ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, !play.dead && play.lives === 1 ? 0.24 + 0.14 * Math.sin(T * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('lb-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(20,28,40,0.76)'); l.addColorStop(0.7, 'rgba(20,28,40,0.52)'); l.addColorStop(1, 'rgba(20,28,40,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 118);
    if (!play.dead) HUD.lamps(ctx, play, view);
    HUD.ladder(ctx, play, 18, tall ? top + 146 : 124);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 2) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.5, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // Clock, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#24406b', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    DA.text(ctx, play.clears + ' LAMPAS', cx, y + 44, { size: 2.7, align: 'center', color: P.dim, outline: true });
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) DA.drawSprite(ctx, slipper(i < play.lives), x1 - 16 - (C.lives.max - 1 - i) * 36, y - 2, 0.82 + (i === play.lives ? play.hurt * 0.5 : 0));
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });

    const g = play.big, age = g ? play.real - g.at : 9; // the stance name across the court
    if (g && age < g.max && !play.dead) {
      const k = DA.ease.outBack(Math.min(1, age * 4.5)), size = Math.min(14, (view.w * (tall ? 0.88 : 0.5)) / DA.textWidth(g.str, 1)) * (1 + 0.03 * Math.sin(T * 14));
      ctx.save(); ctx.globalAlpha = Math.min(1, (g.max - age) * 4); ctx.translate(cx, tall ? view.h * 0.37 : view.h * 0.26); ctx.scale(k, k); ctx.rotate(-0.03);
      DA.text(ctx, g.str, 0, size * 0.9, { size, align: 'center', color: '#1c4a9a', outline: true }); DA.text(ctx, g.str, 0, 0, { size, align: 'center', color: P.yellow, outline: true }); ctx.restore();
    }
    for (const c of play.confetti) { if (c.y < -20 || c.y > view.h) continue; ctx.globalAlpha = Math.min(1, c.life * 2); ctx.fillStyle = c.c; const q = Math.abs(Math.cos(c.a * 1.7)); ctx.fillRect(c.x, c.y, c.s, c.s * 0.7 * q + 2); }
    ctx.globalAlpha = 1;
    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view);
  };

  HUD.banner = (ctx, b, view) => {
    const age = b.max - b.life, w = Math.min(560, view.w - 90), k = DA.ease.outBack(Math.min(1, age * 5)), tall = view.h > view.w, z = k * (tall ? 0.92 : 0.56);
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    ctx.translate(tall ? view.w / 2 : view.w - 180, tall ? view.h * 0.775 : 150); ctx.scale(z, z); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(20,36,66,0.92)', stroke: b.color, line: 6, radius: 16 });
    LB.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    LB.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.LB);
