/* sipa/screens.js - title, pause, game over. */
(function (DA, SP) {
  'use strict';
  const C = SP.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => SP.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  SP.newRun = (app, bot, seed) => app.scenes.replace(new SP.PlayScene({ bot, seed }));

  SP.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.kanto = new SP.PlayScene({ bot: true, seed: 4 }); // a quiet street behind the menu
      this.kanto.demo = true; this.kanto.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => SP.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.kanto.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = SP.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2, f = Math.floor(T * 5) % 2;
      this.kanto.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = tall ? 27 : 19, bob = Math.sin(T * 2) * 5;
      A.big(ctx, C.title[0], cx, view.h * (tall ? 0.2 : 0.17) + bob, size, P.yellow);
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 288, view.w - 70, 3.2, '#ffffff', true);
      // Someone is always mid-kick; one hop of the sipa takes one second
      const ky = view.h * (tall ? 0.89 : 0.88), k = tall ? 1.7 : 2, gap = tall ? 235 : 420, u = T % 1, x0 = tall ? cx - 40 : cx + 395, high = (tall ? 150 : 270) * 4 * u * (1 - u), up = u < 0.5;
      A.gilid(ctx, 'ako', u < 0.16 || u > 0.94 ? 'paa' : 'abang' + f, x0, ky, k, false, u < 0.3 ? 'hiyaw' : 'saya');
      A.sipa(ctx, x0 + 56 * k / 1.62, ky - 86 * k / 1.62 - high, 0.1, (up ? 1 : -1) * (0.3 + Math.abs(1 - 2 * u)), T, tall ? 0.9 : 1.05, 1.2);
      A.kid(ctx, 'f0', 'saya' + f, cx - gap, ky, k * 0.86); A.kid(ctx, tall ? 'f3' : 'f1', 'saya' + (1 - f), tall ? cx + gap : cx - gap - 130, ky + 4, k * 0.82);
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, W.how, cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.count) + ' ' + W.count + ' - ' + num(this.best.score), cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  SP.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => SP.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new SP.TitleScene()));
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
      DA.text(ctx, 'TIGIL MUNA! INAAYOS ANG BALAT NG KENDI', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  SP.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.count > 0 && (!old || p.count > old.count); // bot runs never set records
      if (this.record) best.save({ count: p.count, score: Math.floor(p.score) });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => SP.newRun(app, false, app.seed), () => app.scenes.replace(new SP.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore presses still meant for a kick
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) SP.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)), zoom = DA.lerp(1.5, 1, DA.ease.outCubic(k)); // numbers roll up
      const tall = view.h > view.w;
      DA.text(ctx, W.over, cx, mid - (tall ? 344 : 322), { size: (tall ? 10 : 6.5) * zoom, align: 'center', color: '#ff6a5a', outline: true });
      SP.Art.big(ctx, num(p.count * count), cx, mid - (tall ? 214 : 208), (tall ? 21 : 18) + (count === 1 ? Math.max(0, 1.5 - this.t) * 8 : 0), P.yellow);
      SP.Art.label(ctx, W.overCount('').trim(), cx, mid - 104, view.w - 80, 5.6, '#ffffff', true);
      SP.Art.label(ctx, this.record ? K.newBest : this.line, cx, mid - 62, view.w - 60, 2.8, this.record ? P.yellow : P.dim, true);
      [[K.score, num(p.score * count), P.yellow], ['SAKTO', num(p.saktos * count), '#ffffff'], ['SALO', num(p.saves * count), '#9dffa8'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, col], i) => {
        const y = mid - 18 + i * 40;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: col, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.SP);
