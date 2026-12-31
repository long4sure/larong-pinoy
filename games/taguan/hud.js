/* taguan/hud.js - score, round clock, who is still hiding, moons, combo, banners. */
(function (DA, TG) {
  'use strict';
  const C = TG.CONFIG, P = C.palette, W = C.words;
  const HUD = (TG.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('tg-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };

  HUD.render = (ctx, play, view) => {
    const top = view.h > view.w ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, !play.dead && play.lives === 1 ? 0.24 + 0.14 * Math.sin(T * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('tg-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(20,16,60,0.72)'); l.addColorStop(0.7, 'rgba(20,16,60,0.45)'); l.addColorStop(1, 'rgba(20,16,60,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 128);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 2) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.7, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // This round's clock in the middle; it flashes when time is short
    const s = Math.max(0, Math.ceil(play.left)), hurry = play.state === 'hanap' && play.left < C.hurry, beat = hurry ? Math.max(0, 1 - ((C.hurry - play.left) % 1) * 2.5) : 0, big = 1 + beat * 0.16;
    ctx.save(); ctx.translate(cx, y + 8); ctx.scale(big, big);
    DA.panel(ctx, -58, -34, 116, 68, { fill: hurry ? (beat > 0.3 ? '#ff5a4a' : '#b3202c') : '#2b2a78', stroke: hurry ? '#ffffff' : P.moon, line: 5, radius: 14 });
    DA.text(ctx, String(play.state === 'bilang' ? Math.ceil(play.limit) : s), 0, 1, { size: 7, align: 'center', color: hurry ? '#ffffff' : P.moon }); ctx.restore();
    DA.text(ctx, W.round + ' ' + play.level + '  ' + DA.formatTime(play.t), cx, y + 62, { size: 2.5, align: 'center', color: play.survived ? P.pink : '#ffffff', outline: true });
    // Who is still out there: a face for each, coloured in when found
    const K = play.kids, gap = Math.min(40, 300 / Math.max(1, K.length)); K.forEach((k, i) => TG.Art.face(ctx, k, cx + (i - (K.length - 1) / 2) * gap, y + 98, Math.min(0.62, gap / 60)));
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) TG.Art.moon(ctx, x1 - 15 - (C.lives.max - 1 - i) * 37, y - 2, 0.82 + (i === play.lives ? play.hurt * 0.4 : 0), i < play.lives);
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });

    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view, top);
  };

  HUD.banner = (ctx, b, view, top) => {
    const age = b.max - b.life, w = Math.min(560, view.w - 90), k = DA.ease.outBack(Math.min(1, age * 5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    const tall = view.h > view.w; ctx.translate(tall ? view.w / 2 : 235, view.h * (tall ? 0.9 : 0.55)); ctx.scale(k * (tall ? 1 : 0.75), k * (tall ? 1 : 0.75)); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(28,22,78,0.92)', stroke: b.color, line: 6, radius: 16 });
    TG.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    TG.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.TG);
