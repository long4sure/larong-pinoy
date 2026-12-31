/* taguan/screens.js - title, pause, game over. */
(function (DA, TG) {
  'use strict';
  const C = TG.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => TG.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(24,18,66,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  TG.newRun = (app, bot, seed) => app.scenes.replace(new TG.PlayScene({ bot, seed }));

  TG.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.kanto = new TG.PlayScene({ bot: true, seed: 4 }); // a quiet street behind the menu
      this.kanto.demo = true; this.kanto.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => TG.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.kanto.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = TG.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2, f = Math.floor(T * 5) % 2;
      this.kanto.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = tall ? 14 : 13, bob = Math.sin(T * 2) * 5;
      DA.glow(ctx, cx, view.h * 0.2 + 20, tall ? 330 : 260, P.moon, 0.3);
      A.big(ctx, C.title[0], cx, view.h * (tall ? 0.215 : 0.17) + bob, size, P.yellow);
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 282, view.w - 60, 3.2, '#ffffff', true);
      // The taya counts at the front; behind it someone keeps peeking from the bushes
      const ky = view.h * (tall ? 0.89 : 0.87), k = tall ? 1.7 : 2, gap = tall ? 215 : 430;
      const look = Math.sin(T * 0.9) > 0.55; A.kid(ctx, 'ako', look ? 'abot' : 'huli', cx - gap, ky, k, { back: !look });
      A.silip(ctx, cx + gap, ky, k * 0.95, T, 'f0', 'halaman');
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, W.how, cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.score) + ' - ' + this.best.found + ' ' + W.found, cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  TG.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => TG.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new TG.TitleScene()));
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
      DA.text(ctx, 'TIGIL MUNA! BAWAL MANILIP', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  TG.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.score > 0 && (!old || p.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: Math.floor(p.score), found: p.found });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => TG.newRun(app, false, app.seed), () => app.scenes.replace(new TG.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore taps still meant for the street
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) TG.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const over = W.over[p.cause], size = Math.min(8.4, (view.w - 60) / DA.textWidth(over[0], 1)) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      over.forEach((s, i) => DA.text(ctx, s, cx, mid - 314 + i * 66, { size, align: 'center', color: i ? P.yellow : '#ff6a5a', outline: true }));
      TG.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.score * count), cx, mid - 136, { size: 10, align: 'center', outline: true });
      DA.text(ctx, this.record ? K.newBest : K.score, cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['NAHANAP NA BATA', num(p.found * count), P.yellow], ['SAKTO SA BASE', num(p.sakto * count), '#9dffa8'], ['ROUND NA HULI LAHAT', num(p.cleared * count), '#ffffff'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.TG);
