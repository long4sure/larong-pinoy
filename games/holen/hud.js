/* holen/hud.js - score, clock, marbles won, the bag you have left, combo, banners. */
(function (DA, HL) {
  'use strict';
  const C = HL.CONFIG, P = C.palette, W = C.words;
  const HUD = (HL.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('hl-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };
  const spent = () => DA.sprite('hl-wala', 64, (g) => { g.fillStyle = 'rgba(60,40,40,0.55)'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, DA.TAU); g.fill(); g.stroke(); });

  HUD.render = (ctx, play, view) => {
    const top = view.h > view.w ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, !play.dead && play.lives === 1 ? 0.24 + 0.14 * Math.sin(T * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('hl-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(40,20,14,0.72)'); l.addColorStop(0.7, 'rgba(40,20,14,0.5)'); l.addColorStop(1, 'rgba(40,20,14,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 128);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 2) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.7, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // Clock and round, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#24406b', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    DA.text(ctx, play.won + ' ' + W.won, cx, y + 45, { size: 4 + play.wonPop * 1.2, align: 'center', color: P.yellow, outline: true });
    DA.text(ctx, W.ring + ' ' + play.level, cx, y + 77, { size: 2.3, align: 'center', color: P.dim, outline: true });
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) { const x = x1 - 15 - (C.lives.max - 1 - i) * 35; if (i < play.lives) HL.Art.holen(ctx, i % C.marbles.length, x, y - 2, 15, 0.4 * i); else DA.drawSprite(ctx, spent(), x, y - 2, 0.55 + (i === play.lives ? play.hurt * 0.4 : 0)); }
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });

    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view, top);
  };

  HUD.banner = (ctx, b, view, top) => {
    const age = b.max - b.life, w = Math.min(560, view.w - 90), k = DA.ease.outBack(Math.min(1, age * 5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    const tall = view.h > view.w; ctx.translate(tall ? view.w / 2 : 235, view.h * (tall ? 0.9 : 0.55)); ctx.scale(k * (tall ? 1 : 0.75), k * (tall ? 1 : 0.75)); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(60,24,14,0.9)', stroke: b.color, line: 6, radius: 16 });
    HL.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    HL.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.HL);
