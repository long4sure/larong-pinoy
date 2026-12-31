/* tumba-lata/screens.js - title, pause, game over. */
(function (DA, TL) {
  'use strict';
  const C = TL.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => TL.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  TL.newRun = (app, bot, seed) => app.scenes.replace(new TL.PlayScene({ bot, seed }));

  TL.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.kanto = new TL.PlayScene({ bot: true, seed: 4 }); // a quiet street behind the menu
      this.kanto.demo = true; this.kanto.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => TL.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.kanto.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = TL.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2, f = Math.floor(T * 5) % 2;
      this.kanto.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = Math.min(tall ? 17 : 13, (view.w - 70) / DA.textWidth(C.title[0], 1)), bob = Math.sin(T * 2) * 5, y = view.h * (tall ? 0.15 : 0.12) + bob;
      DA.text(ctx, C.title[0], cx, y, { size, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, C.title[1], cx, y + size * 9, { size, align: 'center', color: '#ff6a5a', outline: true });
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 294, view.w - 70, 3.2, '#ffffff', true);
      const ky = tall ? view.h * 0.9 : view.h * 0.86, k = tall ? 1.75 : 2, gap = tall ? 205 : 420;
      A.kid(ctx, 'ako', 'hagis', cx - gap, ky, k, { lift: f * 5 });
      A.kid(ctx, 't0', 'bantay' + f, cx + gap - (tall ? 10 : 0), ky, k);
      ctx.save(); ctx.translate(tall ? cx + 6 : cx + gap + 128, ky + 4); ctx.scale(tall ? 1.2 : 1, tall ? 1.2 : 1); // a little pyramid to knock down
      [[-42, 0, 0], [0, 0, 1], [42, 0, 4], [-21, 46, 3], [21, 46, 2], [0, 92, 'ginto']].forEach(([x, z, look]) => A.can(ctx, { x, y: 0, z, look, rot: 0, carried: true }));
      ctx.restore();
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, 'HILAHIN PABABA AT BITAWAN  -  TAPOS TAKBO!', cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.score) + ' - ' + this.best.cans + ' ' + W.cans, cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  TL.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => TL.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new TL.TitleScene()));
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
      DA.text(ctx, 'TIGIL MUNA! HINAHANAP ANG KAPARES', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  TL.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.score > 0 && (!old || p.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: Math.floor(p.score), cans: p.canCount });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => TL.newRun(app, false, app.seed), () => app.scenes.replace(new TL.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore taps still meant for the court
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) TL.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const over = p.cause === 'taken' ? W.overTaken : W.over, size = Math.min(6.4, (view.w - 60) / DA.textWidth(over[0], 1)) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      over.forEach((s, i) => DA.text(ctx, s, cx, mid - 306 + i * 56, { size, align: 'center', color: i ? P.yellow : '#ff6a5a', outline: true }));
      TL.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.score * count), cx, mid - 136, { size: 10, align: 'center', outline: true });
      DA.text(ctx, this.record ? K.newBest : K.score, cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['LATANG NATUMBA', num(p.canCount * count), P.yellow], ['TSINELAS NA NABAWI', num(p.grabs * count), '#ffffff'], [K.near, num(p.lusot * count), '#ffb36a'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.TL);
