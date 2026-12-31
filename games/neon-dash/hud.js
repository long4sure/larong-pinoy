/* neon-dash/hud.js - distance, speed, combo, helmets, banners, screen edges. */
(function (DA, ND) {
  'use strict';
  const C = ND.CONFIG, P = C.palette;
  const HUD = (ND.HUD = {});
  const num = (n) => Math.floor(n).toLocaleString('en-US');

  /** Portrait leaves room at the top for the phone/reel interface. */
  HUD.top = (view) => (view.h > view.w ? 84 : 0);

  const vignette = (ctx, view, color, alpha) => {
    if (alpha <= 0) return;
    const s = DA.sprite('vignette' + color, 128, (g) => {
      const grad = g.createRadialGradient(0, 0, 38, 0, 0, 92);
      grad.addColorStop(0, DA.rgba(color, 0)); grad.addColorStop(1, DA.rgba(color, 1));
      g.fillStyle = grad; g.fillRect(-64, -64, 128, 128);
    });
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(s.canvas, 0, 0, view.w, view.h);
    ctx.globalAlpha = 1;
  };

  HUD.render = (ctx, play, view, rush) => {
    const top = HUD.top(view), cx = view.w / 2, L = 24, R = view.w - 24, y = top + 52;
    const alarm = play.zone >= 5;
    vignette(ctx, view, '#02030c', 0.6);
    vignette(ctx, view, P.danger, Math.max(play.hurt * 0.7, !play.dead && play.shields === 0 ? 0.3 + 0.18 * Math.sin(play.real * 9) : 0));
    if (play.edge.left > 0) { // near miss: light up the side that almost got you
      const g = DA.glowSprite(play.edge.color), w = view.w * 0.5;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = play.edge.left * 0.75;
      if (play.edge.side <= 0) ctx.drawImage(g.canvas, -w / 2, view.h * 0.3, w, view.h * 0.7);
      if (play.edge.side >= 0) ctx.drawImage(g.canvas, view.w - w / 2, view.h * 0.3, w, view.h * 0.7);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.6; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    // Centre: distance, then time
    const color = play.survived ? P.gold : alarm ? P.danger : P.text;
    DA.text(ctx, num(play.metres) + ' M', cx, y, { size: 7, align: 'center', color, outline: true, glow: color === P.text ? P.trail : color });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 48, { size: 3.6, align: 'center', color: play.survived ? P.gold : P.dim, outline: true });

    // Left: speed gauge and helmets (the spare hits)
    const bw = Math.min(170, view.w * 0.23), heat = (k) => (k < 0.5 ? DA.mix('#7dffb0', '#ffd400', k * 2) : DA.mix('#ffd400', '#ff2a2a', Math.min(1, k * 2 - 1)));
    DA.text(ctx, Math.round(play.kmh), L, y - 8, { size: 5, color: heat(rush), outline: true });
    DA.text(ctx, 'KM/H', L + DA.textWidth(Math.round(play.kmh), 5) + 10, y + 1, { size: 2.2, color: P.dim, outline: true });
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i / 12 < rush / 1.1 ? heat(i / 11) : 'rgba(255,255,255,0.15)';
      ctx.fillRect(L + (i * bw) / 12, y + 20, bw / 12 - 3, 13);
    }
    for (let i = 0; i < C.shields.max; i++) ND.Art.shieldIcon(ctx, L + 14 + i * 36, y + 62, 14, i < play.shields);
    if (play.shields < C.shields.max) DA.bar(ctx, L, y + 86, 102, 6, play.charge / C.shields.orbsPerShield, { color: P.trail });

    // Right: score and combo
    DA.text(ctx, num(play.score), R, y - 8, { size: 3.6, align: 'right', color: P.gold, outline: true });
    if (play.combo >= 5) {
      DA.text(ctx, 'x' + play.comboMul(), R, y + 32, { size: 5 + play.comboPop * 1.2, align: 'right', color: P.trail, outline: true });
      DA.text(ctx, play.combo + ' COMBO', R, y + 70, { size: 2.8, align: 'right', color: '#ffffff', outline: true });
    }
    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view);
  };

  HUD.banner = (ctx, b, view) => {
    const age = b.max - b.life, cx = view.w / 2, y = Math.max(view.h * 0.23, HUD.top(view) + 190);
    const size = Math.min(10, (view.w - 60) / DA.textWidth(b.title, 1)) * DA.lerp(1.8, 1, DA.ease.outCubic(Math.min(1, age * 5)));
    ctx.globalAlpha = Math.min(1, age * 8, b.life * 3);
    DA.text(ctx, b.title, cx, y, { size, align: 'center', color: b.color, outline: true, glow: b.color });
    if (b.sub) DA.text(ctx, b.sub, cx, y + 56, { size: Math.min(3.4, (view.w - 40) / DA.textWidth(b.sub, 1)), align: 'center', outline: true });
    ctx.globalAlpha = 1;
  };
})(window.DA, window.ND);
