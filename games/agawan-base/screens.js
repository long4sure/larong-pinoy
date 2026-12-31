/* agawan-base/screens.js - title, pause, game over. */
(function (DA, AB) {
  'use strict';
  const C = AB.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => AB.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  AB.newRun = (app, bot, seed) => app.scenes.replace(new AB.PlayScene({ bot, seed }));

  AB.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.kanto = new AB.PlayScene({ bot: true, seed: 4 }); // a quiet street behind the menu
      this.kanto.demo = true; this.kanto.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => AB.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.kanto.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = AB.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2, f = Math.floor(T * 5) % 2;
      this.kanto.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = Math.min(tall ? 17 : 13, (view.w - 70) / DA.textWidth(C.title[0], 1)), bob = Math.sin(T * 2) * 5, y = view.h * (tall ? 0.15 : 0.12) + bob;
      DA.text(ctx, C.title[0], cx, y, { size, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, C.title[1], cx, y + size * 9, { size, align: 'center', color: '#ff6a5a', outline: true });
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 294, view.w - 70, 3.2, '#ffffff', true);
      const ky = tall ? view.h * 0.9 : view.h * 0.86, k = tall ? 1.75 : 2, gap = tall ? 205 : 420;
      const mx = tall ? cx + 118 : cx + gap + 60, tx = tall ? cx - 92 : cx - gap - 50; // caught with the flag and running for it
      A.flag(ctx, mx + 27 * k, ky - 46 * k, k * 0.95, 0.12 + Math.sin(T * 9) * 0.1);
      A.kid(ctx, 't0', 'abot', tx, ky, k, { lift: (1 - f) * 5 }); if (tall) A.kid(ctx, 't3', 'run' + f, tx - 150, ky + 8, k * 0.92, { lift: f * 5 });
      A.kid(ctx, 'ako', 'run' + f, mx, ky, k, { lift: f * 7 });
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, W.how, cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.score) + ' - ' + this.best.agaw + ' ' + W.count, cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  AB.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => AB.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new AB.TitleScene()));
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
      DA.text(ctx, 'TIGIL MUNA! TAYMPERS!', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  AB.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.score > 0 && (!old || p.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: Math.floor(p.score), agaw: p.agaw });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => AB.newRun(app, false, app.seed), () => app.scenes.replace(new AB.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore taps still meant for the court
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) AB.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const over = p.cause === 'agaw' ? W.overLost : W.over, size = Math.min(8, (view.w - 60) / DA.textWidth(over[0], 1)) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      over.forEach((s, i) => DA.text(ctx, s, cx, mid - 312 + i * 64, { size, align: 'center', color: i ? P.yellow : '#ff6a5a', outline: true }));
      AB.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.score * count), cx, mid - 136, { size: 10, align: 'center', outline: true });
      DA.text(ctx, this.record ? K.newBest : K.score, cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['BASENG NAAGAW', num(p.agaw * count), P.yellow], ['NAHULI MO', num(p.tags * count), '#9dffa8'], [K.near, num(p.lusot * count), '#ffb36a'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.AB);
