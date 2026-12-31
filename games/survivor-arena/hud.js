/* survivor-arena/hud.js - timer, bars, counters, banners, screen overlays. */
(function (DA, SA) {
  'use strict';
  const C = SA.CONFIG, P = C.palette;
  const HUD = (SA.HUD = {});

  /** Portrait leaves room at the top for the phone/reel interface. */
  HUD.top = (view) => (view.h > view.w ? 84 : 0);

  /** Darkened/tinted screen edges, stretched from one small cached sprite. */
  const vignette = (ctx, view, color, alpha) => {
    if (alpha <= 0) return;
    const s = DA.sprite('vignette' + color, 128, (g) => {
      const grad = g.createRadialGradient(0, 0, 34, 0, 0, 92);
      grad.addColorStop(0, DA.rgba(color, 0)); grad.addColorStop(1, DA.rgba(color, 1));
      g.fillStyle = grad; g.fillRect(-64, -64, 128, 128);
    });
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(s.canvas, 0, 0, view.w, view.h);
    ctx.globalAlpha = 1;
  };

  HUD.render = (ctx, play, view) => {
    const { player: p, stats: s } = play;
    const top = HUD.top(view), cx = view.w / 2, L = 24, R = view.w - 24;
    const hp = p.hp / s.maxHp;

    vignette(ctx, view, '#02040c', 0.72);
    vignette(ctx, view, P.danger, Math.max(play.hurt * 0.65, !play.dead && hp < 0.35 ? 0.32 + 0.2 * Math.sin(play.real * 8) : 0));
    if (play.flash > 0) { ctx.globalAlpha = play.flash * 0.6; ctx.fillStyle = play.flashColor; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }

    // XP bar, full width
    const pop = play.xpPop * 4;
    DA.bar(ctx, 0, top, view.w, 18 + pop, play.xp / play.need, { color: P.xp });
    const y = top + 62;

    // Timer: the star of the show
    const final = play.t > C.goalTime - 30 && !play.survived;
    const beat = final ? 1 + 0.09 * Math.max(0, Math.sin(play.t * Math.PI * 2)) : 1;
    const color = play.survived ? P.gold : final ? P.danger : P.text;
    DA.text(ctx, DA.formatTime(play.t), cx, y + 2, { size: 8.5 * beat, align: 'center', color, outline: true, glow: color === P.text ? P.wall : color });
    DA.text(ctx, play.survived ? 'OVERTIME' : 'HANGGANG ' + DA.formatTime(C.goalTime), cx, y + 48, { size: 2.3, align: 'center', color: play.survived ? P.gold : P.dim, outline: true });

    // Left: health, level and wave
    const bw = Math.min(210, view.w * 0.28);
    DA.bar(ctx, L, y - 22, bw, 26, hp, { color: hp < 0.35 ? P.danger : P.hp, ghost: play.ghostHp, border: '#ffffff' });
    DA.text(ctx, Math.ceil(p.hp) + '/' + s.maxHp, L + bw / 2, y - 9, { size: 2.4, align: 'center', outline: true });
    DA.text(ctx, 'LEBEL ' + play.level, L, y + 24, { size: 2.8, color: P.xp, outline: true });
    DA.text(ctx, C.words.wave + ' ' + (play.waveNo || 1), L, y + 52, { size: 2.8, color: P.player, outline: true });

    // Right: kills and score
    const w = DA.text(ctx, play.kills, R, y - 9, { size: 4, align: 'right', outline: true });
    ctx.save(); ctx.translate(R - w - 24, y - 9); SA.Art.icon(ctx, 'skull', '#ffffff'); ctx.restore();
    DA.text(ctx, Math.floor(play.score).toLocaleString('en-US'), R, y + 24, { size: 3.2, align: 'right', color: P.gold, outline: true });
    if (play.combo >= 10) {
      const fade = Math.min(1, play.comboLeft * 1.5);
      ctx.globalAlpha = fade;
      DA.text(ctx, play.combo + ' COMBO', R, y + 62, { size: 3 + play.comboPop * 0.9, align: 'right', color: '#ff8a3d', outline: true });
      if (play.comboMul() > 1) DA.text(ctx, DA.wika.score + ' x' + play.comboMul(), R, y + 90, { size: 2.3, align: 'right', color: P.dim, outline: true });
      ctx.globalAlpha = 1;
    }

    // Boss health
    if (play.boss) {
      const bwid = Math.min(560, view.w - 48), by = y + 112;
      DA.text(ctx, C.enemies.boss.name, cx, by - 20, { size: 3, align: 'center', color: P.danger, outline: true });
      DA.bar(ctx, cx - bwid / 2, by, bwid, 20, play.boss.hp / play.boss.maxHp, { color: P.danger, border: P.gold });
    }

    // Build so far
    const owned = C.upgrades.filter((u) => play.levels[u.id]);
    const step = Math.min(56, (view.w - 48) / Math.max(1, owned.length));
    const by = view.h - (view.h > view.w ? 74 : 40);
    owned.forEach((u, i) => {
      const x = cx + (i - (owned.length - 1) / 2) * step;
      DA.panel(ctx, x - 23, by - 23, 46, 46, { stroke: u.color, line: 2, radius: 8, fill: 'rgba(8,5,28,0.75)' });
      ctx.save(); ctx.translate(x, by - 3); ctx.scale(0.85, 0.85); SA.Art.icon(ctx, u.id, u.color); ctx.restore();
      DA.text(ctx, play.levels[u.id], x + 17, by + 16, { size: 2, align: 'center', outline: true });
    });

    if (play.app.input.stick && !play.bot) { // touch stick
      const k = play.app.input.stick;
      ctx.strokeStyle = DA.rgba(P.player, 0.5); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(k.ox, k.oy, 60, 0, DA.TAU); ctx.stroke();
      DA.glow(ctx, k.x, k.y, 46, P.player, 0.9);
    }
    if (play.banner && play.app.scenes.top === play) HUD.banner(ctx, play.banner, view);
  };

  HUD.banner = (ctx, b, view) => {
    const age = b.max - b.life, cx = view.w / 2, y = Math.max(view.h * 0.3, HUD.top(view) + 262); // clear of the boss bar
    const size = Math.min(11, (view.w - 60) / DA.textWidth(b.title, 1)) * DA.lerp(1.8, 1, DA.ease.outCubic(Math.min(1, age * 5)));
    ctx.globalAlpha = Math.min(1, age * 8, b.life * 3);
    DA.text(ctx, b.title, cx, y, { size, align: 'center', color: b.color, outline: true, glow: b.color });
    if (b.sub) DA.text(ctx, b.sub, cx, y + 62, { size: Math.min(3.4, (view.w - 40) / DA.textWidth(b.sub, 1)), align: 'center', outline: true });
    ctx.globalAlpha = 1;
  };
})(window.DA, window.SA);
