/* jeepney-rush/hud.js - distance, speed, kabig, preno, seats, combo, banners. */
(function (DA, JR) {
  'use strict';
  const C = JR.CONFIG, P = C.palette;
  const HUD = (JR.HUD = {});
  const num = (n) => Math.floor(n).toLocaleString('en-US');

  /** Portrait leaves room at the top for the phone/reel interface. */
  HUD.top = (view) => (view.h > view.w ? 84 : 0);

  const vignette = (ctx, view, color, alpha) => {
    if (alpha <= 0) return;
    const s = DA.sprite('vignette' + color, 128, (g) => {
      const grad = g.createRadialGradient(0, 0, 40, 0, 0, 92);
      grad.addColorStop(0, DA.rgba(color, 0)); grad.addColorStop(1, DA.rgba(color, 1));
      g.fillStyle = grad; g.fillRect(-64, -64, 128, 128);
    });
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(s.canvas, 0, 0, view.w, view.h);
    ctx.globalAlpha = 1;
  };

  HUD.render = (ctx, play, view, rush) => {
    const top = HUD.top(view), cx = view.w / 2, L = 24, R = view.w - 24, y = top + 52, p = play.player;
    vignette(ctx, view, '#3a2010', 0.3);
    vignette(ctx, view, P.danger, Math.max(play.hurt * 0.7, !play.dead && play.kabig === 0 ? 0.35 + 0.18 * Math.sin(play.real * 9) : 0));
    if (play.edge.left > 0) { // near miss: light up the side that almost got you
      const g = DA.glowSprite(P.yellow), w = view.w * 0.55;
      ctx.globalAlpha = play.edge.left * 0.85;
      if (play.edge.side <= 0) ctx.drawImage(g.canvas, -w / 2, view.h * 0.3, w, view.h * 0.7);
      if (play.edge.side >= 0) ctx.drawImage(g.canvas, view.w - w / 2, view.h * 0.3, w, view.h * 0.7);
      ctx.globalAlpha = 1;
    }
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.6; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    // Centre: distance on a road-sign board, then time
    const str = num(play.metres) + ' M', bw = Math.max(210, DA.textWidth(str, 6.4) + 44);
    DA.panel(ctx, cx - bw / 2, y - 36, bw, 72, { fill: play.survived ? P.danger : '#1f7a4d', stroke: '#ffffff', line: 5, radius: 12 });
    DA.text(ctx, str, cx, y + 1, { size: 6.4, align: 'center' });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 60, { size: 4, align: 'center', color: play.zone >= 5 ? P.yellow : P.text, outline: true });

    // Left: speed, spare hits, brake supply
    const k = Math.round(play.kmh), heat = rush < 0.5 ? DA.mix('#ffffff', P.yellow, rush * 2) : DA.mix(P.yellow, '#ff5a3d', Math.min(1, rush * 2 - 1));
    DA.text(ctx, k, L, y - 8, { size: 5, color: heat, outline: true });
    DA.text(ctx, 'KM/H', L + DA.textWidth(k, 5) + 10, y + 1, { size: 2.2, color: P.dim, outline: true });
    for (let i = 0; i < C.kabig.max; i++) JR.Art.tyre(ctx, L + 16 + i * 38, y + 38, 16, i < play.kabig);
    DA.text(ctx, 'PRENO', L, y + 72, { size: 2, color: P.dim, outline: true });
    DA.bar(ctx, L + 66, y + 66, 64, 11, p.preno, { color: p.preno > 0.25 ? P.orange : P.danger, border: P.ink });

    // Right: score, riders, combo
    DA.text(ctx, num(play.score), R, y - 8, { size: 3.6, align: 'right', color: P.yellow, outline: true });
    const w = DA.text(ctx, play.seated + '/' + C.seats, R, y + 28, { size: 3.4 + play.seatPop * 1.2, align: 'right', outline: true });
    JR.Art.head(ctx, R - w - 24, y + 28, 0.95 + play.seatPop * 0.3);
    if (play.combo >= 5) {
      DA.text(ctx, 'x' + play.comboMul(), R, y + 70, { size: 4.6 + play.comboPop * 1.1, align: 'right', color: P.yellow, outline: true });
      DA.text(ctx, play.combo + ' COMBO', R, y + 106, { size: 2.7, align: 'right', outline: true });
    }
    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view);
  };

  HUD.banner = (ctx, b, view) => {
    const age = b.max - b.life, cx = view.w / 2, y = Math.max(view.h * 0.25, HUD.top(view) + 215);
    const size = Math.min(10, (view.w - 70) / DA.textWidth(b.title, 1)) * DA.lerp(1.8, 1, DA.ease.outCubic(Math.min(1, age * 5)));
    ctx.globalAlpha = Math.min(1, age * 8, b.life * 3);
    DA.text(ctx, b.title, cx, y, { size, align: 'center', color: b.color, outline: true });
    if (b.sub) DA.text(ctx, b.sub, cx, y + 56, { size: Math.min(3.4, (view.w - 40) / DA.textWidth(b.sub, 1)), align: 'center', outline: true });
    ctx.globalAlpha = 1;
  };
})(window.DA, window.JR);
