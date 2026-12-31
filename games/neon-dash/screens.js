/* neon-dash/screens.js - title, pause, game over. */
(function (DA, ND) {
  'use strict';
  const W = DA.wika;
  const C = ND.CONFIG, P = C.palette;
  const num = (n) => Math.floor(n).toLocaleString('en-US');
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(4,6,18,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  ND.newRun = (app, bot, seed) => app.scenes.replace(new ND.PlayScene({ bot, seed }));

  ND.TitleScene = class TitleScene {
    enter(app) {
      this.app = app;
      this.t = 0;
      this.best = best.load();
      this.grid = new DA.WarpGrid(1600, 2500, 100);
      const r = new DA.RNG(5);
      this.streaks = Array.from({ length: 50 }, () => ({ x: (r.chance(0.5) ? 1 : -1) * r.range(300, 1100), h: r.range(10, 600), d: r.range(0, 2600), white: r.chance(0.4) }));
      this.menu = W.titleMenu(app, P.trail, (bot) => ND.newRun(app, bot, app.seed));
    }
    update(dt) {
      this.t += dt;
      for (const s of this.streaks) if (s.d < this.t * 1100 - 430) s.d += 3000;
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5);
      this.menu.update(this.app.input);
    }
    render(ctx) {
      const { view } = this.app, cx = view.w / 2, A = ND.Art, look = C.zones[0], d = this.t * 1100;
      const bend = Math.sin(this.t * 0.5) * 40;
      A.setView(view, bend, 0);
      A.backdrop(ctx, look, this.t, -bend * 5);
      A.floor(ctx, look, this.grid, d, false);
      A.streaks(ctx, this.streaks, d, 200, look.sun, 0.5);
      for (let k = Math.ceil((d + 4400) / 400); k * 400 > d - 430; k--) A.arch(ctx, k * 400 - d, look, k % 6 === 0, k);
      dim(ctx, view, 0.25);
      A.rider(ctx, view.h > view.w ? cx : cx - 420, view.h * 0.87 + Math.sin(this.t * 40) * 1.2, view.h > view.w ? 1.5 : 2, Math.sin(this.t * 1.1) * 0.06);
      const size = Math.min(17, view.h * 0.0145, (view.w - 80) / DA.textWidth(C.title[0], 1)), bob = Math.sin(this.t * 2) * 5;
      DA.text(ctx, C.title[0], cx, view.h * 0.16 + bob, { size, align: 'center', color: P.gold, outline: true, glow: P.trail });
      DA.text(ctx, C.title[1], cx, view.h * 0.16 + size * 9.5 + bob, { size, align: 'center', color: P.wall, outline: true, glow: P.wall });
      DA.text(ctx, C.tagline, cx, view.h * 0.5 - 34, { size: 3, align: 'center', color: P.gold, outline: true });
      this.menu.render(ctx);
      const y = view.h - 62;
      DA.text(ctx, 'KALIWA / KANAN IWAS - TAAS TALON - BABA YUKO', cx, y, { size: 2.3, align: 'center', outline: true });
      if (this.best) DA.text(ctx, W.best + ' ' + num(this.best.metres) + ' M - ' + num(this.best.score), cx, y + 28, { size: 2.4, align: 'center', color: P.trail, outline: true });
    }
  };

  ND.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = W.pauseMenu(app, P.trail, () => ND.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new ND.TitleScene()));
    }
    update() {
      const { view, input } = this.app;
      if (input.pressed('Escape')) { DA.sfx.resume(); return this.app.scenes.pop(); }
      this.menu.layout(view.w / 2, view.h * 0.44);
      this.menu.update(input);
    }
    render(ctx) {
      const { view } = this.app;
      dim(ctx, view, 0.7);
      DA.text(ctx, 'NAGPAPA-GASOLINA LANG', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', color: P.dim, outline: true });
      DA.text(ctx, W.paused, view.w / 2, view.h * 0.3, { size: 9, align: 'center', color: P.trail, outline: true, glow: P.trail });
      this.menu.render(ctx);
    }
  };

  ND.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play;
      this.app = app;
      this.t = 0;
      const old = best.load();
      this.record = !p.bot && (!old || p.metres > old.metres); // bot runs never set records
      if (this.record) best.save({ metres: Math.floor(p.metres), score: Math.floor(p.score) });
      this.menu = W.overMenu(P.gold, () => ND.newRun(app, false, app.seed), () => app.scenes.replace(new ND.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return;
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 190);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) ND.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5;
      dim(ctx, view, 0.76 * k);
      const title = p.survived ? C.words.won : C.words.lost, color = p.survived ? P.gold : P.wall;
      ctx.globalAlpha = k;
      DA.text(ctx, title, cx, mid - 284, { size: Math.min(11, (view.w - 70) / DA.textWidth(title, 1)) * DA.lerp(1.6, 1, DA.ease.outCubic(k)), align: 'center', color, outline: true, glow: color });
      const line = p.survived ? C.words.wonLine : C.words.lostLine;
      DA.text(ctx, line, cx, mid - 220, { size: Math.min(2.6, (view.w - 60) / DA.textWidth(line, 1)), align: 'center', color: P.dim, outline: true });
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.metres * count) + ' M', cx, mid - 150, { size: 11.5, align: 'center', outline: true });
      if (this.record) DA.text(ctx, W.newBest, cx, mid - 88, { size: 3.6 + Math.sin(this.t * 7) * 0.3, align: 'center', color: P.trail, outline: true });
      const rows = [[W.score, p.score, P.gold], [W.time, null, '#ffffff'], [W.near, p.near, P.wall], ['PAMASAHE', p.orbs, P.orb], [W.bestCombo, p.bestCombo, '#ffffff']];
      const w = Math.min(560, view.w - 90);
      rows.forEach(([label, v, c], i) => {
        const y = mid - 40 + i * 44;
        DA.text(ctx, label, cx - w / 2, y, { size: 3.4, color: P.dim, outline: true });
        DA.text(ctx, v === null ? DA.formatTime(p.t * count) : num(v * count), cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.ND);
