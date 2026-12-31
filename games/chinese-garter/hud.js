/* chinese-garter/hud.js - the beat lane, the ladder, score, clock, buhay, combo, banners. */
(function (DA, CG) {
  'use strict';
  const C = CG.CONFIG, P = C.palette, W = C.words, INK = P.ink;
  const HUD = (CG.HUD = {});
  const num = (HUD.num = (n) => Math.floor(n).toLocaleString('en-US'));

  const edge = (ctx, view, color, alpha) => { // glow round the screen edge, as one cached sprite
    if (alpha <= 0) return;
    const s = DA.sprite('cg-edge' + color, 128, (g) => { const v = g.createRadialGradient(0, 0, 46, 0, 0, 92); v.addColorStop(0, DA.rgba(color, 0)); v.addColorStop(1, DA.rgba(color, 1)); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); });
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(s.canvas, 0, 0, view.w, view.h); ctx.globalAlpha = 1;
  };
  const slipper = (on) => DA.sprite('cg-buhay' + on, 64, (g) => CG.Art.tsinelas(g, 0, 0, 0.35, on ? '#e63946' : 'rgba(60,40,40,0.5)', 1.05));

  // ---- The beats: one coin per kind -------------------------------------------------
  const COLOR = { T: '#ffd23f', G: '#2a9df4', K: '#ff3f8f' };
  const coin = (kind, side) => DA.sprite('cg-beat' + kind + side, 100, (g) => {
    const disc = (r, c) => { g.beginPath(); g.arc(0, 0, r, 0, DA.TAU); g.fillStyle = c; g.fill(); };
    disc(41, INK); disc(36, '#ffffff'); disc(31, COLOR[kind]);
    g.lineCap = g.lineJoin = 'round';
    const arrow = (...pts) => { for (const [c, w] of [[INK, 15], ['#ffffff', 8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); g.lineTo(pts[2], pts[3]); g.moveTo(pts[4], pts[5]); g.lineTo(pts[2], pts[3]); g.lineTo(pts[6], pts[7]); g.stroke(); } };
    if (kind === 'T') arrow(0, 16, 0, -15, -13, -2, 13, -2); else if (kind === 'G') arrow(-side * 16, 0, side * 15, 0, side * 2, -13, side * 2, 13);
    else for (const [c, w] of [[INK, 15], ['#ffffff', 8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(9, -17); g.lineTo(9, 4); g.arc(-2, 4, 11, 0, Math.PI); g.stroke(); } // a hook
  });
  HUD.lane = (ctx, play, view) => {
    const tall = view.h > view.w, w = Math.min(680, view.w - 40), h = 104, cx = view.w / 2, y = tall ? view.h * 0.825 : view.h - 70, x0 = cx - w / 2, tx = x0 + 126, v = (w - 126) / play.approach, live = play.state === 'laro' || play.state === 'pahinga';
    DA.panel(ctx, x0, y - h / 2, w, h, { fill: 'rgba(42,20,30,0.82)', stroke: '#ffffff', line: 5, radius: 26 });
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0 + 4, y - h / 2 + 4, w - 8, h - 8, 22); ctx.clip();
    // Press inside the green; the yellow is a DAPLIS
    ctx.fillStyle = 'rgba(255,210,63,0.34)'; ctx.fillRect(tx - play.graze * v, y - h / 2, play.graze * v * 2, h);
    ctx.fillStyle = 'rgba(125,255,138,0.6)'; ctx.fillRect(tx - play.clean * v, y - h / 2, play.clean * v * 2, h);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; // beat lines, always rolling
    if (live) for (let k = 0, t = play.nextTick + ((4 - (play.tick % 4)) % 4) * play.beat / 4; k < 6; k++, t += play.beat) { const x = tx + (t - play.clock) * v; if (x < x0 + w) ctx.fillRect(x - 2, y - 34, 4, 68); }
    for (const n of play.notes) {
      const at = n.state === 2 ? tx : tx + (n.t - play.clock) * v;
      if (n.end && n.state !== 1) { const e = tx + (n.end - play.clock) * v; if (e > at) { ctx.lineCap = 'round'; for (const [c, q] of [[INK, 40], [n.state === 2 ? '#ffd0e4' : '#ff3f8f', 28]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(Math.max(at, x0), y); ctx.lineTo(e, y); ctx.stroke(); } ctx.fillStyle = '#ffffff'; ctx.fillRect(e - 3, y - 26, 6, 52); } }
      if (n.state === 1) continue;
      if (at < x0 - 50 || at > x0 + w + 50) continue;
      ctx.globalAlpha = n.state < 0 ? 0.4 : 1;
      DA.drawSprite(ctx, coin(n.kind, n.side), at, y, n.state === 2 ? 1.12 : 1); ctx.globalAlpha = 1;
    }
    ctx.restore();
    const r = 47 + play.bounce * 5 + play.ring * 10; // the ring
    for (const [c, q] of [[INK, 13], [play.ring > 0.05 ? play.ringColor : '#ffffff', 7]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.arc(tx, y, r, 0, DA.TAU); ctx.stroke(); }
    for (const q of play.hits) { const a = play.real - q.age; if (a < 0.28) { ctx.globalAlpha = 1 - a / 0.28; DA.drawSprite(ctx, coin(q.kind, q.side), tx, y - a * 260, 1 + a * 1.6); ctx.globalAlpha = 1; } }
    // Which side to press, shown at that side
    const n = play.next();
    if (n && n.side && n.t - play.clock < 0.7) { const s = DA.sprite('cg-gilid', 128, (g) => { const l = g.createLinearGradient(-64, 0, 64, 0); l.addColorStop(0, 'rgba(42,157,244,0.75)'); l.addColorStop(1, 'rgba(42,157,244,0)'); g.fillStyle = l; g.fillRect(-64, -64, 128, 128); }); ctx.save(); if (n.side > 0) { ctx.translate(view.w, 0); ctx.scale(-1, 1); } ctx.globalAlpha = 0.75; ctx.drawImage(s.canvas, 0, 0, view.w * 0.16, view.h); ctx.restore(); }
  };

  /** TUHOD to TAAS-KAMAY, and how far you are. */
  HUD.ladder = (ctx, play, x, y) => {
    const n = C.levels.length, dy = 39;
    C.levels.forEach((L, i) => {
      const yy = y + (n - 1 - i) * dy, on = i === play.level, past = i < play.level, w = on ? 178 : 150;
      ctx.globalAlpha = on ? 1 : past ? 0.95 : 0.88;
      DA.panel(ctx, x, yy - 16, w, 32, { fill: on ? P.garter : past ? '#2f8a4a' : '#4a3038', stroke: on ? '#ffffff' : INK, line: on ? 4 : 2.5, radius: 9 });
      CG.Art.label(ctx, L.name, x + w / 2 - (on ? 0 : 0), yy + (on ? -4 : 0), w - 22, on ? 2.6 : 2.3, past || on ? '#ffffff' : '#ffe9c4');
      if (on) for (let k = 0; k < L.need; k++) { ctx.fillStyle = k < play.done ? P.goma : 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 14 + k * ((w - 28) / L.need), yy + 7, (w - 28) / L.need - 4, 5); }
      ctx.globalAlpha = 1;
    });
  };

  HUD.render = (ctx, play, view) => {
    const tall = view.h > view.w, top = tall ? 84 : 0, y = top + 34, x0 = 22, x1 = view.w - 22, cx = view.w / 2, T = play.real;
    edge(ctx, view, P.red, Math.max(play.hurt * 0.65, !play.dead && play.lives === 1 ? 0.24 + 0.14 * Math.sin(T * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.55; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    const shade = DA.sprite('cg-shadow', 64, (g) => { const l = g.createLinearGradient(0, -32, 0, 32); l.addColorStop(0, 'rgba(40,20,14,0.72)'); l.addColorStop(0.7, 'rgba(40,20,14,0.5)'); l.addColorStop(1, 'rgba(40,20,14,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(shade.canvas, 0, 0, view.w, top + 118);
    if (!play.dead) HUD.lane(ctx, play, view);
    HUD.ladder(ctx, play, 18, tall ? top + 142 : 122);
    // Score and combo, left
    DA.text(ctx, num(play.score), x0, y, { size: 4.6, color: P.yellow, outline: true });
    if (play.combo >= 2) DA.text(ctx, play.combo + ' COMBO' + (play.comboMul() > 1 ? ' x' + play.comboMul() : ''), x0, y + 40, { size: 2.9 + play.comboPop * 0.5, color: play.comboMul() > 1 ? '#ffb03a' : '#ffffff', outline: true });
    // Clock, centre
    DA.panel(ctx, cx - 62, y - 25, 124, 50, { fill: play.survived ? P.red : '#24406b', stroke: '#ffffff', line: 4, radius: 10 });
    DA.text(ctx, DA.formatTime(play.t), cx, y + 1, { size: 4.4, align: 'center' });
    DA.text(ctx, play.lusots + ' LUSOT', cx, y + 44, { size: 2.7, align: 'center', color: P.dim, outline: true });
    // Buhay, right
    for (let i = 0; i < C.lives.max; i++) DA.drawSprite(ctx, slipper(i < play.lives), x1 - 16 - (C.lives.max - 1 - i) * 36, y - 2, 0.82 + (i === play.lives ? play.hurt * 0.5 : 0));
    DA.text(ctx, W.lives + ': ' + play.lives, x1, y + 40, { size: 2.9, align: 'right', color: play.lives === 1 ? P.alert : '#ffffff', outline: true });

    const g = play.big, age = g ? play.real - g.at : 9; // the level name across the sky
    if (g && age < g.max && !play.dead) {
      const k = DA.ease.outBack(Math.min(1, age * 4.5)), size = Math.min(13, (view.w * (tall ? 0.86 : 0.5)) / DA.textWidth(g.str, 1)) * (1 + 0.03 * Math.sin(T * 14));
      ctx.save(); ctx.globalAlpha = Math.min(1, (g.max - age) * 4); ctx.translate(cx, tall ? view.h * 0.4 : view.h * 0.27); ctx.scale(k, k); ctx.rotate(-0.03);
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
    ctx.translate(tall ? view.w / 2 : view.w - 180, tall ? view.h * 0.925 : 150); ctx.scale(z, z); ctx.rotate(-0.025);
    DA.panel(ctx, -w / 2, -50, w, 102, { fill: 'rgba(60,24,14,0.9)', stroke: b.color, line: 6, radius: 16 });
    CG.Art.label(ctx, b.title, 0, -15, w - 60, 7, b.color, true);
    CG.Art.label(ctx, b.sub, 0, 31, w - 50, 2.9, '#ffffff', true);
    ctx.restore();
  };
})(window.DA, window.CG);
