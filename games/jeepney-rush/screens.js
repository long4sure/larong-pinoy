/* jeepney-rush/screens.js - title, pause, game over. */
(function (DA, JR) {
  'use strict';
  const C = JR.CONFIG, P = C.palette, W = C.words, K = DA.wika;
  const num = (n) => Math.floor(n).toLocaleString('en-US');
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  JR.newRun = (app, bot, seed) => app.scenes.replace(new JR.PlayScene({ bot, seed }));

  JR.TitleScene = class TitleScene {
    enter(app) {
      this.app = app;
      this.t = 0;
      this.best = best.load();
      const r = new DA.RNG(8), kinds = ['sarisari', 'bee', 'niyog', 'eleben', 'barong', 'donut', 'tambay', 'gas', 'simbahan', 'kainan', 'mall', 'palengke'];
      this.side = Array.from({ length: 24 }, (_, i) => ({ kind: kinds[(i * 5 + (i % 2) * 3) % kinds.length], v: r.int(0, 5), side: i % 2 ? 1 : -1, d: Math.floor(i / 2) * 480 }));
      this.menu = K.titleMenu(app, P.yellow, (bot) => JR.newRun(app, bot, app.seed));
    }
    update(dt) {
      this.t += dt;
      const d = this.t * 620;
      for (const s of this.side) while (s.d < d - 200) s.d += 12 * 480;
      this.menu.layout(this.app.view.w / 2, this.app.view.h * (this.app.portrait ? 0.44 : 0.47), 400);
      this.menu.update(this.app.input);
    }
    render(ctx) {
      const { view } = this.app, cx = view.w / 2, A = JR.Art, d = this.t * 620, tall = this.app.portrait;
      A.setView(view, 0, 0);
      A.backdrop(ctx, C.zones[0], this.t, 0);
      A.ground(ctx, C.zones[0], d, 0);
      for (const s of this.side.slice().sort((a, b) => b.d - a.d)) A.roadside(ctx, s, s.d - d);
      dim(ctx, view, 0.28);
      const size = Math.min(15, view.h * 0.0145, (view.w - 70) / DA.textWidth(C.title[0], 1)), bob = Math.sin(this.t * 2) * 5, y = view.h * (tall ? 0.15 : 0.14);
      DA.text(ctx, C.title[0], cx, y + bob, { size, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, C.title[1], cx, y + size * 9.5 + bob, { size, align: 'center', color: '#ff5a4a', outline: true });
      DA.text(ctx, C.tagline, cx, view.h * (tall ? 0.44 : 0.47) - 34, { size: 3, align: 'center', outline: true });
      // The star of the show, rattling at the kerb
      const shake = Math.sin(this.t * 40) * 1.2;
      if (tall) A.jeepFront(ctx, cx, view.h * 0.93 + shake, 2.3);
      else { A.jeepFront(ctx, cx - 420, view.h * 0.88 + shake, 2.2); }
      this.menu.render(ctx);
      const by = view.h - (tall ? 40 : 34);
      DA.text(ctx, 'KALIWA / KANAN IWAS - TAAS TALON - BABA PRENO', cx, by, { size: 2.3, align: 'center', outline: true });
      if (this.best) DA.text(ctx, K.best + ' ' + num(this.best.metres) + ' M - ' + this.best.pasahero + ' PASAHERO', cx, by - 28, { size: 2.4, align: 'center', color: P.yellow, outline: true });
    }
  };

  JR.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => JR.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new JR.TitleScene()));
    }
    update() {
      const { view, input } = this.app;
      if (input.pressed('Escape')) { DA.sfx.resume(); return this.app.scenes.pop(); }
      this.menu.layout(view.w / 2, view.h * 0.44, 400);
      this.menu.update(input);
    }
    render(ctx) {
      const { view } = this.app;
      dim(ctx, view, 0.65);
      DA.text(ctx, K.paused, view.w / 2, view.h * 0.3, { size: 9, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, 'SANDALI, NAG-CR LANG SI MANONG', view.w / 2, view.h * 0.3 + 56, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  JR.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play;
      this.app = app;
      this.t = 0;
      const old = best.load();
      this.record = !p.bot && (!old || p.metres > old.metres); // bot runs never set records
      if (this.record) best.save({ metres: Math.floor(p.metres), pasahero: p.pasahero });
      this.menu = K.overMenu(P.yellow, () => JR.newRun(app, false, app.seed), () => app.scenes.replace(new JR.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return;
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 200, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) JR.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5;
      dim(ctx, view, 0.72 * k);
      const title = p.survived ? W.survived : W.crashed, line = W.end[p.cause];
      ctx.globalAlpha = k;
      DA.text(ctx, title, cx, mid - 272, { size: Math.min(10, (view.w - 60) / DA.textWidth(title, 1)) * DA.lerp(1.6, 1, DA.ease.outCubic(k)), align: 'center', color: p.survived ? P.yellow : '#ff5a4a', outline: true });
      DA.text(ctx, line, cx, mid - 214, { size: Math.min(3, (view.w - 60) / DA.textWidth(line, 1)), align: 'center', color: P.dim, outline: true });
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.metres * count) + ' M', cx, mid - 140, { size: 11, align: 'center', outline: true });
      if (this.record) DA.text(ctx, K.newBest, cx, mid - 82, { size: 3.6 + Math.sin(this.t * 7) * 0.3, align: 'center', color: P.yellow, outline: true });
      const rows = [['PASAHERO', p.pasahero, '#7dffa0'], [K.score, p.score, P.yellow], [K.time, null, '#ffffff'], [K.near, p.near, '#ff9a5a'], [K.bestCombo, p.bestCombo, '#ffffff']];
      const w = Math.min(540, view.w - 90);
      rows.forEach(([label, v, c], i) => {
        const y = mid - 32 + i * 44;
        DA.text(ctx, label, cx - w / 2, y, { size: 3.3, color: P.dim, outline: true });
        DA.text(ctx, v === null ? DA.formatTime(p.t * count) : num(v * count), cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.JR);
