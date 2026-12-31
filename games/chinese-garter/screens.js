/* chinese-garter/screens.js - title, pause, game over. */
(function (DA, CG) {
  'use strict';
  const C = CG.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => CG.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,22,14,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  /** The highest level reached, plus extra rounds at the top. */
  const tuktok = (p) => C.levels[p.top].name + (p.ikot ? ' +' + p.ikot : '');
  CG.newRun = (app, bot, seed) => app.scenes.replace(new CG.PlayScene({ bot, seed }));

  CG.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.kanto = new CG.PlayScene({ bot: true, seed: 4 }); // a quiet street behind the menu
      this.kanto.demo = true; this.kanto.enter(app); app.audio.playMusic(null);
      this.menu = K.titleMenu(app, P.yellow, (bot) => CG.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app, tall = view.h > view.w;
      this.t += dt;
      this.kanto.idle(dt);
      if (tall) this.menu.layout(view.w / 2, view.h * 0.43, 420); else this.menu.layout(view.w / 2, 330, 400);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, A = CG.Art, T = this.t, tall = view.h > view.w, cx = view.w / 2, f = Math.floor(T * 5) % 2;
      this.kanto.render(ctx, alpha);
      dim(ctx, view, 0.34);
      const size = Math.min(tall ? 17 : 13, (view.w - 110) / DA.textWidth(C.title[0], 1)), bob = Math.sin(T * 2) * 5, y = view.h * (tall ? 0.15 : 0.12) + bob;
      DA.text(ctx, C.title[0], cx, y, { size, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, C.title[1], cx, y + size * 9, { size, align: 'center', color: '#ff6a5a', outline: true });
      A.label(ctx, C.tagline, cx, tall ? view.h * 0.43 - 38 : 294, view.w - 70, 3.2, '#ffffff', true);
      const ky = tall ? view.h * 0.9 : view.h * 0.86, k = tall ? 1.75 : 2, gap = tall ? 205 : 420;
      // Two holders and somebody always hopping over, at every height in turn
      const u = (T * 1.5) % 1, up = Math.floor(T * 1.5) % 4, x0 = tall ? cx : cx + 410, half = tall ? 215 : 165, h = [42, 66, 92, 120][up] * (tall ? 1 : 0.8), kk = tall ? 1.75 : 1.4, bow = Math.sin(T * 30) * 5 * (1 - u), z = 4 * (h + 46) * u * (1 - u);
      A.gilid(ctx, 't4', 'tayo', x0 - half, ky, kk, false, 'hiyaw'); A.gilid(ctx, 't1', 'tayo', x0 + half, ky, kk, true, 'hiyaw');
      const band = (dy) => { for (const [c, w, d] of [[P.ink, 14], [P.garter, 8.5], [P.goma, 8.5, [13, 21]]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(d || []); ctx.beginPath(); ctx.moveTo(x0 - half, ky - h + dy); ctx.quadraticCurveTo(x0, ky - h + dy + bow, x0 + half, ky - h + dy); ctx.stroke(); } ctx.setLineDash([]); };
      band(-10);
      A.gilid(ctx, 'ako', u < 0.26 ? 'talon' : u > 0.74 ? 'bagsak' : up % 2 ? 'lipad' : 'tiklop', x0, ky - z, kk * 0.86, up > 1, 'hiyaw');
      band(10);
      if (!tall) { A.kid(ctx, 'f0', 'saya' + f, cx - gap, ky, k); A.kid(ctx, 'f3', 'saya' + (1 - f), cx - gap - 120, ky + 6, k * 0.9); }
      this.menu.render(ctx);
      const by = view.h - (tall ? 62 : 48);
      A.label(ctx, W.how, cx, by, view.w - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ' + num(this.best.score) + ' - ' + this.best.top, cx, by + 28, view.w - 40, 2.6, P.yellow, true);
    }
  };

  CG.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => CG.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new CG.TitleScene()));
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
      DA.text(ctx, 'TIGIL MUNA! INAAYOS ANG GOMA', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  CG.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && p.score > 0 && (!old || p.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: Math.floor(p.score), top: tuktok(p) });
      this.line = p.fx.rng.pick(W.overLine);
      this.menu = K.overMenu(P.yellow, () => CG.newRun(app, false, app.seed), () => app.scenes.replace(new CG.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore presses still meant for a beat
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) CG.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const over = W.over, size = Math.min(8.4, (view.w - 60) / Math.max(...over.map((s) => DA.textWidth(s, 1)))) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      over.forEach((s, i) => DA.text(ctx, s, cx, mid - 314 + i * 66, { size, align: 'center', color: i ? P.yellow : '#ff6a5a', outline: true }));
      CG.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, num(p.score * count), cx, mid - 136, { size: 10, align: 'center', outline: true });
      DA.text(ctx, this.record ? K.newBest : K.score, cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['PINAKAMATAAS', tuktok(p), P.yellow], ['LUSOT', num(p.lusots * count), '#9dffa8'], ['DAPLIS', num(p.daplis * count), '#ffb36a'], [K.bestCombo, num(p.bestCombo * count), P.pink], [K.time, DA.formatTime(p.t * count), '#ffffff']].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.CG);
