/* piko/screens.js - title, pause, game over. */
(function (DA, PK) {
  'use strict';
  const C = PK.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => PK.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  /** The farthest box reached, and on which time round. */
  const tuktok = (p) => p.farthest();
  PK.newRun = (app, bot, seed) => app.scenes.replace(new PK.PlayScene({ bot, seed }));

  PK.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.court = new PK.PlayScene({ bot: true, seed: 4 }); // an empty court behind the menu
      this.court.demo = true; this.court.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => PK.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.court.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = PK.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2;
      this.court.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = Math.min(tall ? 24 : 17, (view.w - 110) / DA.textWidth(C.title[0], 1)), bob = Math.sin(T * 2) * 5, y = view.h * (tall ? 0.15 : 0.12) + bob;
      DA.text(ctx, C.title[0], cx, y, { size, align: 'center', color: P.yellow, outline: true });
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 294, view.w - 70, 3.2, '#ffffff', true);
      // Somebody always hopping along three boxes
      const ky = tall ? view.h * 0.87 : view.h * 0.84, k = tall ? 1.25 : 1.1, x0 = tall ? cx : cx + 410, n = Math.floor(T * 1.7), u = (T * 1.7) % 1, d = tall ? 124 : 104, seat = (i) => (Math.abs(((i % 4) + 4) % 4 - 2) - 1) * d;
      for (let i = -1; i < 2; i++) { DA.panel(ctx, x0 + i * d - d / 2 + 4, ky - 40, d - 8, 70, { fill: DA.rgba(P.boxes[i + 1], 0.75), stroke: P.chalk, line: 6, radius: 6 }); DA.text(ctx, String(i + 2), x0 + i * d, ky - 4, { size: 6, align: 'center', outline: true }); }
      A.kid(ctx, 'ako', u < 0.55 ? 'lundag' : 'isa' + (n % 2), DA.lerp(seat(n), seat(n + 1), Math.min(1, u / 0.55)) + x0, ky + 8, k, { lift: u < 0.55 ? 4 * 52 * (u / 0.55) * (1 - u / 0.55) : 0 });
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, W.how, cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.score) + ' - ' + this.best.top, cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  PK.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => PK.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new PK.TitleScene()));
    }
    update() {
      const { view, input } = this.app;
      if (input.pressed('Escape')) { DA.sfx.resume(); return this.app.scenes.pop(); }
      this.menu.layout(view.w / 2, view.h * 0.44, 400);
      this.menu.update(input);
    }
    render(ctx) {
      const { view } = this.app;
      dim(ctx, view, 0.7);
      DA.text(ctx, K.paused, view.w / 2, view.h * 0.3, { size: 9, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, 'TIGIL MUNA! WAG BURAHIN ANG TISA', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  PK.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.score > 0 && (!old || p.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: Math.floor(p.score), top: tuktok(p) });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => PK.newRun(app, false, app.seed), () => app.scenes.replace(new PK.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore presses still meant for a hop
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) PK.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const over = [W.over[p.cause], W.over2], size = Math.min(8.4, (view.w - 60) / Math.max(...over.map((s) => DA.textWidth(s, 1)))) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      over.forEach((s, i) => DA.text(ctx, s, cx, mid - 314 + i * 66, { size, align: 'center', color: i ? P.yellow : '#ff6a5a', outline: true }));
      PK.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.score * count), cx, mid - 136, { size: 10, align: 'center', outline: true });
      DA.text(ctx, this.record ? K.newBest : K.score, cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['PINAKAMALAYO', tuktok(p), P.yellow], ['LAMPAS', num(p.rounds * count), '#9dffa8'], ['LUNDAG', num(p.hops * count), '#ffb36a'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.PK);
