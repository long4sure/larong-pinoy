/* sari-sari/screens.js - title, pause, game over. */
(function (DA, ST) {
  'use strict';
  const C = ST.CONFIG, P = C.palette, W = C.words, K = DA.wika, num = (n) => ST.HUD.num(n);
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(40,20,12,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  ST.newRun = (app, bot, seed) => app.scenes.replace(new ST.PlayScene({ bot, seed }));

  ST.TitleScene = class TitleScene {
    enter(app) {
      this.app = app; this.t = 0; this.best = best.load();
      this.menu = K.titleMenu(app, P.yellow, (bot) => ST.newRun(app, bot, app.seed));
    }
    update(dt) {
      const L = ST.layout(this.app.view), G = L.grid;
      this.t += dt;
      if (L.tall) this.menu.layout(this.app.view.w / 2, L.counterY + L.counterH + 38, 420); else this.menu.layout(G.x + G.w / 2, 215, Math.min(420, G.w - 40));
      this.menu.update(this.app.input);
    }
    render(ctx) {
      const { view } = this.app, L = ST.layout(view), A = ST.Art, G = L.grid, T = this.t, cx = L.x + L.w / 2;
      A.street(ctx, view, L, 0, this.t);
      ['mang', 'aling', 'bata', 'lola'].forEach((type, i) => A.suki(ctx, type, (Math.floor(T / 2) + i) % 4 === 3 ? 1 : 0, L.slotX(i), L.counterY + 8 - Math.abs(Math.sin(T * 3 + i)) * 9, 1));
      A.store(ctx, view, L, C.items.length);
      for (let i = 0; i <= C.slots; i++) A.sway(ctx, L.x + DA.clamp(i * L.slotW, 22, L.w - 22), L.winY - 18, i, T);
      A.cat(ctx, cx, L.counterY + 6, 0.8, Math.floor(T / 3) % 2 ? 1 : 0, T);
      ctx.fillStyle = 'rgba(40,20,12,0.72)'; ctx.fillRect(L.tall ? 0 : G.x - 20, L.tall ? L.counterY + L.counterH : 0, view.w, view.h);
      const size = Math.min(10, (L.w - 60) / DA.textWidth(C.title[0], 1)), bob = Math.sin(T * 2) * 4, y = L.hud + 48 + bob;
      DA.text(ctx, C.title[0], cx, y, { size, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, C.title[1], cx, y + size * 9.2, { size, align: 'center', color: '#ff6a5a', outline: true });
      const mx = L.tall ? cx : G.x + G.w / 2, my = 170;
      if (L.tall) A.label(ctx, C.tagline, cx, L.winY + 62, L.w - 90, 3.2, '#ffffff', true); else A.label(ctx, C.tagline, mx, my, G.w - 30, 3, '#ffffff', true);
      this.menu.render(ctx);
      const by = L.tall ? view.h - 60 : 560;
      A.label(ctx, 'PINDUTIN ANG GUSTO NG SUKI', mx, by, (L.tall ? L.w : G.w) - 40, 2.6, '#ffffff', true);
      if (this.best) A.label(ctx, K.best + ' ₱' + num(this.best.kita) + ' - ' + this.best.served + ' SUKI', mx, by + 28, (L.tall ? L.w : G.w) - 40, 2.6, P.yellow, true);
    }
  };

  ST.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = K.pauseMenu(app, P.yellow, () => ST.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new ST.TitleScene()));
    }
    update() {
      const { view, input } = this.app;
      if (input.pressed('Escape')) { DA.sfx.resume(); return this.app.scenes.pop(); }
      this.menu.layout(view.w / 2, view.h * 0.44, 400);
      this.menu.update(input);
    }
    render(ctx) {
      const { view } = this.app;
      dim(ctx, view, 0.85); // dark enough that pausing is not a way to read orders
      DA.text(ctx, K.paused, view.w / 2, view.h * 0.3, { size: 9, align: 'center', color: P.yellow, outline: true });
      DA.text(ctx, 'SANDALI LANG PO, MAY NILULUTO', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', outline: true });
      this.menu.render(ctx);
    }
  };

  ST.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play, old = best.load();
      this.app = app; this.t = 0;
      this.record = !p.bot && (!old || p.kita > old.kita); // bot runs never set records
      if (this.record) best.save({ kita: p.kita, served: p.served });
      this.line = p.fx.rng.pick(p.survived ? W.survivedLine : W.overLine);
      this.menu = K.overMenu(P.yellow, () => ST.newRun(app, false, app.seed), () => app.scenes.replace(new ST.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return; // ignore taps still meant for the shelf
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 196, 400);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) ST.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5, w = Math.min(560, view.w - 90);
      dim(ctx, view, 0.76 * k);
      ctx.globalAlpha = k;
      const title = p.survived ? W.survived : W.over, size = Math.min(8, (view.w - 60) / DA.textWidth(title[1], 1)) * DA.lerp(1.5, 1, DA.ease.outCubic(k));
      title.forEach((s, i) => DA.text(ctx, s, cx, mid - 312 + i * 64, { size, align: 'center', color: p.survived ? P.yellow : '#ff6a5a', outline: true }));
      ST.Art.label(ctx, this.line, cx, mid - 200, view.w - 60, 2.8, P.dim, true);
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, '₱' + num(p.kita * count), cx, mid - 136, { size: 10, align: 'center', color: '#8dff9a', outline: true });
      DA.text(ctx, this.record ? K.newBest : 'KABUUANG KITA', cx, mid - 84, { size: 2.8, align: 'center', color: this.record ? P.yellow : '#ffffff', outline: true });
      [['SUKING NABENTAHAN', num(p.served * count), P.yellow], [K.time, DA.formatTime(p.t * count), '#ffffff'], ['PINAKAMAHABANG STREAK', num(p.bestStreak * count), P.pink], ['SAKTO LANG', num(p.sakto * count), '#ffb36a'], ['UMALIS (GALIT)', num(p.lost * count), P.alert]].forEach(([name, v, c], i) => {
        const y = mid - 38 + i * 43;
        DA.text(ctx, name, cx - w / 2, y, { size: 3.2, color: P.dim, outline: true });
        DA.text(ctx, v, cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.ST);
