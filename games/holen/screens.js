/* holen/screens.js - title, pause, game over. */
(function (DA, HL) {
  'use strict';
  const C = HL.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => HL.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  HL.newRun = (app, bot, seed) => app.scenes.replace(new HL.PlayScene({ bot, seed }));

  HL.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.kanto = new HL.PlayScene({ bot: true, seed: 4 }); // a quiet street behind the menu
      this.kanto.demo = true; this.kanto.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => HL.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.kanto.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = HL.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2, f = Math.floor(T * 5) % 2;
      this.kanto.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = tall ? 17.5 : 16, bob = Math.sin(T * 2) * 5;
      A.big(ctx, C.title[0], cx, view.h * (tall ? 0.2 : 0.17) + bob, size, P.yellow);
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 282, view.w - 70, 3.2, '#ffffff', true);
      // A pamato rolls in, clacks, and the others scatter; then it starts again
      const ky = view.h * (tall ? 0.88 : 0.86), k = tall ? 1.6 : 2, gap = tall ? 250 : 430, u = (T % 2.4) / 2.4, r = tall ? 30 : 34, x0 = tall ? cx : cx + 380, go = DA.clamp((u - 0.42) / 0.4, 0, 1), out = DA.ease.outCubic(go) * (tall ? 74 : 92), roll = Math.min(u / 0.42, 1);
      A.kid(ctx, 'f0', 'saya' + f, cx - gap, ky, k); if (tall) A.kid(ctx, 'f3', 'saya' + (1 - f), cx + gap, ky, k); else A.kid(ctx, 'ako', 'saya' + (1 - f), cx - gap - 130, ky + 4, k);
      ctx.globalAlpha = Math.min(1, (1 - u) * 8, u * 12);
      [[0, -1], [0.87, 0.5], [-0.87, 0.5]].forEach(([dx, dy], i) => A.holen(ctx, i, x0 + dx * (r * 1.17 + out), ky - 60 + dy * (r * 1.17 + out) * 0.8, r, out / r));
      A.holen(ctx, 'pamato', x0 - (1 - roll) * 190 - r * 2.1 + go * 40, ky - 60 + (1 - roll) * 60, r * 1.15, roll * 7); ctx.globalAlpha = 1;
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, W.how, cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.score) + ' - ' + this.best.won + ' ' + W.won, cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  HL.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => HL.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new HL.TitleScene()));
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
      DA.text(ctx, 'TIGIL MUNA! MAY HOLEN SA ILALIM NG SOFA', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  HL.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.score > 0 && (!old || p.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: Math.floor(p.score), won: p.won });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => HL.newRun(app, false, app.seed), () => app.scenes.replace(new HL.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore taps still meant for a flick
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) HL.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const over = W.over, size = Math.min(8.4, (view.w - 60) / DA.textWidth(over[0], 1)) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      over.forEach((s, i) => DA.text(ctx, s, cx, mid - 314 + i * 66, { size, align: 'center', color: i ? P.yellow : '#ff6a5a', outline: true }));
      HL.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.score * count), cx, mid - 136, { size: 10, align: 'center', outline: true });
      DA.text(ctx, this.record ? K.newBest : K.score, cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['NAKUHANG HOLEN', num(p.won * count), P.yellow], ['PINAKAMARAMI SA ISANG PITIK', num(p.bestMulti * count), '#9dffa8'], ['NAUBOS NA BILOG', num(p.cleared * count), '#ffffff'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.HL);
