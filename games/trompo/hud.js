/* trompo/hud.js - score, clock, knockouts, trompos left, combo, banners and the big spin gauge. */
(function (DA, TR) {
  'use strict';
  const C = TR.CONFIG, P = C.palette, W = C.words;
  const HUD = (TR.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('tr-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };
  const spent = () => DA.sprite('tr-wala', 64, (g) => { g.fillStyle = 'rgba(60,40,40,0.55)'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, DA.TAU); g.fill(); g.stroke(); });

  HUD.render = (ctx, play, view) => {
    const top = view.h > view.w ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real, low = play.state === 'battle' && play.me.spin < C.low;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, low ? 0.3 + 0.2 * Math.sin(T * 14) : !play.dead && play.lives === 1 ? 0.2 + 0.12 * Math.sin(T * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('tr-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(40,20,14,0.72)'); l.addColorStop(0.7, 'rgba(40,20,14,0.5)'); l.addColorStop(1, 'rgba(40,20,14,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 128);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 2) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.7, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // Clock and round, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#24406b', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    DA.text(ctx, play.won + ' ' + W.won, cx, y + 45, { size: 4 + play.wonPop * 1.2, align: 'center', color: P.yellow, outline: true });
    DA.text(ctx, W.ring + ' ' + play.level, x0, y + 72, { size: 2.3, color: P.dim, outline: true });
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) { const x = x1 - 17 - (C.lives.max - 1 - i) * 40; if (i < play.lives) TR.Art.trompo(ctx, 'ako', x, y + 17, 17, { rot: 0.6 + i, shade: false, tilt: i === play.lives - 1 && play.lives === 1 ? Math.sin(T * 9) * 0.2 : 0 }); else DA.drawSprite(ctx, spent(), x, y - 2, 0.55 + (i === play.lives ? play.hurt * 0.4 : 0)); }
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });
    if (top) HUD.ikot(ctx, play, cx, y + 96, Math.min(430, view.w - 120), low); else HUD.ikot(ctx, play, 196, y + 124, 336, low); // wide screens have room at the side

    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view, top);
  };

  /** Spin left. This is your life, so it is the biggest thing up here. */
  HUD.ikot = (ctx, play, cx, y, w, low) => {
    const T = play.real, s = play.state === 'wind' ? 0 : play.me.spin / 100, h = 32, jig = low ? Math.sin(T * 46) * 3 : 0, x = cx - w / 2 + jig;
    play.gauge = play.gauge === undefined ? s : DA.lerp(play.gauge, s, 0.12);
    DA.panel(ctx, x - 6, y - h / 2 - 6, w + 12, h + 12, { fill: 'rgba(42,20,14,0.92)', stroke: low ? P.alert : '#ffffff', line: 4, radius: 14 });
    const bar = (k, c) => { if (k * w < 6) return; ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y - h / 2, w * k, h, 9); ctx.fill(); };
    if (play.gauge > s) bar(play.gauge, '#ffffff');
    bar(s, low ? (Math.sin(T * 22) > 0 ? P.alert : '#ff9a5a') : s > 0.55 ? '#4fd267' : P.yellow);
    if (s > 0.05) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y - h / 2, w * s, h, 9); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.28)'; const o = (T * 160 * (0.3 + s)) % 44; for (let i = -1; i < w / 44 + 1; i++) { const q = x + i * 44 + o; ctx.beginPath(); ctx.moveTo(q, y + h / 2); ctx.lineTo(q + 16, y + h / 2); ctx.lineTo(q + 32, y - h / 2); ctx.lineTo(q + 16, y - h / 2); ctx.fill(); } ctx.restore(); }
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + (w * C.low) / 100 - 1.5, y - h / 2, 3, h);
    TR.Art.label(ctx, W.spin + (play.state === 'wind' ? '' : ' ' + Math.ceil(play.me.spin)), cx + jig, y + 1, w - 40, 3.4, '#ffffff', true);
  };

  HUD.banner = (ctx, b, view, top) => {
    const age = b.max - b.life, w = Math.min(560, view.w - 90), k = DA.ease.outBack(Math.min(1, age * 5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    const tall = view.h > view.w; ctx.translate(tall ? view.w / 2 : 225, tall ? top + 268 : view.h * 0.55); ctx.scale(k * (tall ? 1 : 0.7), k * (tall ? 1 : 0.7)); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(60,24,14,0.9)', stroke: b.color, line: 6, radius: 16 });
    TR.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    TR.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.TR);
