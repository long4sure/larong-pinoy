/* patintero/hud.js - score, clock, buhay, round progress, combo, banners. */
(function (DA, PT) {
  'use strict';
  const C = PT.CONFIG, P = C.palette, W = C.words;
  const HUD = (PT.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('pt-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };
  const slipper = (on) => DA.sprite('pt-buhay' + on, 64, (g) => PT.Art.tsinelas(g, 0, 0, 0.35, on ? '#e63946' : 'rgba(60,40,40,0.5)', 1.05));

  HUD.render = (ctx, play, view) => {
    const top = view.h > view.w ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, !play.dead && play.lives === 1 ? 0.24 + 0.14 * Math.sin(T * 8) : 0, !play.dead ? play.press * 0.5 : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('pt-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(40,20,14,0.72)'); l.addColorStop(0.7, 'rgba(40,20,14,0.5)'); l.addColorStop(1, 'rgba(40,20,14,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 128);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 2) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.7, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // Clock and round, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#24406b', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    DA.text(ctx, W.round + ' ' + play.round, cx, y + 40, { size: 2.9, align: 'center', outline: true });
    const n = play.N * 2, done = play.dir > 0 ? play.player.row : n - play.player.row, gap = Math.min(16, 150 / n);
    for (let i = 0; i < n; i++) { ctx.fillStyle = INKY; ctx.fillRect(cx + (i - n / 2) * gap, y + 56, gap - 2, 11); ctx.fillStyle = i < done ? P.yellow : i < play.N ? '#ffffff' : '#9fd4ff'; ctx.fillRect(cx + (i - n / 2) * gap + 2, y + 58, gap - 6, 7); }
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) DA.drawSprite(ctx, slipper(i < play.lives), x1 - 16 - (C.lives.max - 1 - i) * 36, y - 2, 0.82 + (i === play.lives ? play.hurt * 0.5 : 0));
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });

    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view, top);
  };
  const INKY = 'rgba(30,18,14,0.85)';

  HUD.banner = (ctx, b, view, top) => {
    const age = b.max - b.life, w = Math.min(560, view.w - 90), k = DA.ease.outBack(Math.min(1, age * 5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    ctx.translate(view.w / 2, top + 176); ctx.scale(k, k); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(60,24,14,0.9)', stroke: b.color, line: 6, radius: 16 });
    PT.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    PT.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.PT);
