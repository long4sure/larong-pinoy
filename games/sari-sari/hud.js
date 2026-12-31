/* sari-sari/hud.js - kita, clock, pasensya, streak, pila, sukli tray, banners. */
(function (DA, ST) {
  'use strict';
  const C = ST.CONFIG, P = C.palette;
  const HUD = (ST.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('ss-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };

  HUD.render = (ctx, play, view, L) => {
    const y = L.hud + 40, x0 = L.x + 20, x1 = L.x + L.w - 20, cx = L.x + L.w / 2;
    const alarm = !play.dead && play.rush ? (play.rushAge < 2.4 ? 0.5 : 0.22) * (0.6 + 0.4 * Math.sin(play.real * 9)) : 0;
    edge(ctx, view, P.red, Math.max(alarm, play.hurt * 0.75, !play.dead && play.hearts === 1 ? 0.3 + 0.2 * Math.sin(play.real * 10) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    // Kita, left
    ST.Art.barya(ctx, x0 + 16, y, 0.7 + play.kitaPop * 0.15, Math.max(0.25, Math.abs(Math.cos(play.real * 2.5))));
    DA.text(ctx, '₱' + num(Math.round(play.shown)), x0 + 42, y, { size: 4.2 + play.kitaPop * 0.5, color: P.yellow, outline: true });
    // Clock, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#1f6a45', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    // Pasensya, right
    for (let i = 0; i < C.hearts.max; i++) ST.Art.heart(ctx, x1 - 15 - (C.hearts.max - 1 - i) * 35, y - 4, 0.62 + (i === play.hearts - 1 || i === play.hearts ? play.heartPop * 0.3 : 0), i < play.hearts);
    DA.text(ctx, 'PASENSYA', x1, y + 25, { size: 1.8, align: 'right', color: P.dim, outline: true });

    // Streak and pila, either side of the store sign
    const sy = L.winY - 54, sideW = (L.w - Math.min(400, L.w * 0.56)) / 2;
    if (play.streak >= 3) {
      DA.text(ctx, 'x' + play.mul(), L.x + sideW / 2 + 2, sy - 10, { size: 4 + play.streakPop * 0.9, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, play.streak + ' STREAK', L.x + sideW / 2 + 2, sy + 19, { size: 2, align: 'center', outline: true });
    }
    const n = play.pila.length, hot = n >= 5;
    DA.text(ctx, n, L.x + L.w - sideW / 2 - 2, sy - 10, { size: hot ? 4.4 + Math.sin(play.real * 12) * 0.3 : 4, align: 'center', color: hot ? P.alert : '#ffffff', outline: true });
    DA.text(ctx, 'SA PILA', L.x + L.w - sideW / 2 - 2, sy + 19, { size: 2, align: 'center', color: hot ? P.alert : '#ffffff', outline: true });

    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, L);
  };

  HUD.banner = (ctx, b, L) => {
    const age = b.max - b.life, cx = L.x + L.w / 2, y = L.counterY - 74, k = DA.ease.outBack(Math.min(1, age * 5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 4);
    ctx.translate(cx, y); ctx.scale(k, k); ctx.rotate(-0.025);
    DA.panel(ctx, -L.w / 2 + 34, -52, L.w - 68, 108, { fill: 'rgba(60,20,12,0.9)', stroke: b.color, line: 6, radius: 16 });
    ST.Art.label(ctx, b.title, 0, -15, L.w - 120, 7, b.color, true);
    ST.Art.label(ctx, b.sub, 0, 33, L.w - 110, 2.8, '#ffffff', true);
    ctx.restore();
  };

  /** Change-making tray on the counter: one tap on the right amount. */
  HUD.sukli = (ctx, play, L) => {
    const s = play.sukli, k = DA.ease.outBack(Math.min(1, s.age * 6)), a = L.change[0], z = L.change[2], w = z.x + z.w - a.x + 28;
    ctx.save();
    ctx.translate(L.x + L.w / 2, L.counterY + 62); ctx.scale(1, k); ctx.translate(-L.x - L.w / 2, -L.counterY - 62);
    DA.panel(ctx, a.x - 14, L.counterY + 4, w, 118, { fill: '#1f6a45', stroke: P.yellow, line: 5, radius: 12 });
    ST.Art.label(ctx, 'SUKLI?  ₱' + s.bill + ' - ₱' + s.who.total, L.x + L.w / 2, L.counterY + 26, w - 40, 3, '#ffffff');
    L.change.forEach((b, i) => {
      DA.panel(ctx, b.x, b.y, b.w, b.h, { fill: '#fff6df', stroke: P.ink, line: 4, radius: 10 });
      ST.Art.barya(ctx, b.x + 34, b.y + b.h / 2, 0.75);
      ST.Art.label(ctx, '₱' + s.choices[i], b.x + b.w / 2 + 22, b.y + b.h / 2, b.w - 78, 4.4, P.ink);
      DA.text(ctx, 'ZXC'[i], b.x + b.w - 8, b.y + 13, { size: 1.6, align: 'right', color: '#b59468' });
    });
    DA.bar(ctx, a.x, L.counterY + 38, z.x + z.w - a.x, 6, 1 - s.age / C.sukli.time, { color: P.yellow });
    ctx.restore();
  };
})(window.DA, window.ST);
