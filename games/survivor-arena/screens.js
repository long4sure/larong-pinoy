/* survivor-arena/screens.js - title, level-up cards, pause, game over. */
(function (DA, SA) {
  'use strict';
  const W = DA.wika;
  const C = SA.CONFIG, P = C.palette;
  const dim = (ctx, view, a) => { ctx.fillStyle = 'rgba(5,2,18,' + a + ')'; ctx.fillRect(0, 0, view.w, view.h); };

  // Best result, kept in the browser. Storage can be blocked, so never rely on it.
  const best = {
    load() { try { return JSON.parse(localStorage.getItem(C.storageKey)) || null; } catch (e) { return null; } },
    save(v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  SA.newRun = (app, bot, seed) => app.scenes.replace(new SA.PlayScene({ bot, seed }));

  // ---- Title ----------------------------------------------------------------
  SA.TitleScene = class TitleScene {
    enter(app) {
      this.app = app;
      this.t = 0;
      this.best = best.load();
      const rng = new DA.RNG(3);
      const types = ['drone', 'runner', 'tank', 'splitter', 'mini', 'shooter'];
      this.foes = Array.from({ length: 26 }, (_, i) => {
        const type = types[i % types.length], d = C.enemies[type];
        return { type, r: d.radius * 1.3, color: d.color, a: rng.range(0, DA.TAU), d: rng.range(0.62, 1.25), v: rng.range(0.12, 0.3), phase: rng.range(0, 6), flash: 0, age: 9, charge: 0, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0 };
      });
      this.menu = W.titleMenu(app, P.player, (bot) => SA.newRun(app, bot, app.seed));
    }
    update(dt) {
      const { view } = this.app;
      this.t += dt;
      for (const e of this.foes) { // circle the village, waiting
        e.a += e.v * dt;
        e.px = e.x; e.py = e.y;
        e.x = view.w / 2 + Math.cos(e.a) * e.d * view.w * 0.5; e.y = view.h / 2 + Math.sin(e.a) * e.d * view.h * 0.5;
        e.vx = e.x - e.px; e.vy = e.y - e.py;
      }
      this.menu.layout(view.w / 2, view.h * 0.5);
      this.menu.update(this.app.input);
    }
    render(ctx, alpha) {
      const { view } = this.app, cx = view.w / 2;
      SA.Art.baryo(ctx, view, this.t);
      if (this.t > 0.05) for (const e of this.foes) SA.Art.enemy(ctx, e, alpha, this.t);
      const size = Math.min(14, view.h * 0.0145, (view.w - 80) / DA.textWidth(C.title[0], 1)), bob = Math.sin(this.t * 2) * 5;
      DA.text(ctx, C.title[0], cx, view.h * 0.16 + bob, { size, align: 'center', color: P.player, outline: true, glow: P.player });
      DA.text(ctx, C.title[1], cx, view.h * 0.16 + size * 9.5 + bob, { size, align: 'center', color: P.danger, outline: true, glow: P.danger });
      DA.text(ctx, C.tagline, cx, view.h * 0.5 - 34, { size: 3, align: 'center', color: P.gold, outline: true });
      this.menu.render(ctx);
      const y = view.h - 62;
      DA.text(ctx, 'WASD / ARROWS / I-DRAG PARA GUMALAW - KUSANG HUMAHAGIS', cx, y, { size: 2.2, align: 'center', color: P.dim, outline: true });
      if (this.best) DA.text(ctx, W.best + ' ' + DA.formatTime(this.best.time) + ' - ' + this.best.score.toLocaleString('en-US'), cx, y + 28, { size: 2.4, align: 'center', color: P.xp, outline: true });
    }
  };

  // ---- Level up -------------------------------------------------------------
  SA.LevelUpScene = class LevelUpScene {
    constructor(play, cards) { this.play = play; this.cards = cards; }
    enter(app) {
      this.app = app;
      this.t = 0; this.sel = 1 % this.cards.length; this.chosen = -1; this.out = 0;
      this.fx = new DA.Particles({ max: 160, seed: 11 });
      const v = app.view;
      this.fx.burst(v.w / 2, v.h * 0.2, { count: 70, speed: 900, size: 11, life: 1, color: P.gold });
      this.botPick = this.play.bot ? this.play.bot.pick(this.cards, this.play) : -1;
      DA.sfx.levelup(); DA.sfx.voice('lebel');
    }
    onBlur() { /* already frozen: nothing to pause */ }
    layout() {
      const { view } = this.app, n = this.cards.length;
      if (view.h > view.w) { // portrait: wide stacked cards, readable on a phone
        const w = view.w - 72, h = 184, gap = 22, y0 = view.h * 0.53 - (n * h + (n - 1) * gap) / 2;
        return this.cards.map((_, i) => ({ x: 36, y: y0 + i * (h + gap), w, h }));
      }
      const w = 290, h = 350, gap = 30, x0 = view.w / 2 - (n * w + (n - 1) * gap) / 2;
      return this.cards.map((_, i) => ({ x: x0 + i * (w + gap), y: view.h * 0.56 - h / 2, w, h }));
    }
    update(dt) {
      const { input } = this.app;
      this.t += dt;
      this.fx.update(dt);
      if (this.chosen >= 0) {
        this.out += dt;
        if (this.out > 0.34) { this.app.scenes.pop(); this.play.takeUpgrade(this.cards[this.chosen]); }
        return;
      }
      const n = this.cards.length, was = this.sel;
      if (this.play.bot) {
        if (this.t > 0.6) this.sel = this.botPick;
        if (this.t > C.bot.pickDelay) this.choose(this.botPick);
        return;
      }
      if (this.t < 0.35) return; // ignore keys still held from dodging
      if (input.pressed('ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW')) this.sel = (this.sel + n - 1) % n;
      if (input.pressed('ArrowRight', 'ArrowDown', 'KeyD', 'KeyS')) this.sel = (this.sel + 1) % n;
      this.layout().forEach((b, i) => {
        if (input.pressed('Digit' + (i + 1), 'Numpad' + (i + 1))) this.choose(i);
        else if (DA.pointInBox(input.pointer, b)) {
          if (input.pointer.moved) this.sel = i;
          if (input.pointer.clicked) this.choose(i);
        }
      });
      if (this.chosen < 0 && input.pressed('Space', 'Enter')) this.choose(this.sel);
      if (this.chosen < 0 && this.sel !== was) DA.sfx.move();
    }
    choose(i) {
      if (this.chosen >= 0) return;
      this.chosen = this.sel = i;
      const b = this.layout()[i];
      this.fx.burst(b.x + b.w / 2, b.y + b.h / 2, { count: 60, speed: 900, size: 10, life: 0.5, color: this.cards[i].color });
      DA.sfx.grab(); DA.sfx.pulse();
    }
    render(ctx, alpha) {
      const { view } = this.app, fade = 1 - DA.clamp(this.out / 0.34, 0, 1);
      ctx.globalAlpha = fade;
      dim(ctx, view, 0.72 * Math.min(1, this.t * 6));
      if (this.t < 0.15) { ctx.globalAlpha = 1 - this.t / 0.15; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; }
      const boxes = this.layout();
      const pop = DA.ease.outBack(Math.min(1, this.t * 4));
      const ty = Math.max(66, boxes[0].y - 92);
      ctx.globalAlpha = fade;
      DA.text(ctx, C.words.level[0], view.w / 2, ty, { size: 10.5 * pop, align: 'center', color: P.gold, outline: true, glow: P.gold });
      DA.text(ctx, 'LEBEL ' + this.play.level + ' - ' + C.words.level[1], view.w / 2, ty + 58, { size: 2.8, align: 'center', outline: true });
      this.cards.forEach((u, i) => {
        const k = DA.ease.outBack(DA.clamp((this.t - 0.08 - i * 0.07) * 4, 0, 1));
        if (k <= 0) return;
        const b = boxes[i], on = i === this.sel, won = i === this.chosen;
        const s = (won ? 1.05 + this.out * 0.8 : on ? 1.045 : 0.97) * k;
        ctx.save();
        ctx.globalAlpha = won ? fade : this.chosen >= 0 ? fade * 0.35 : Math.min(1, k);
        ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (this.chosen >= 0 && !won ? this.out * 260 : 0));
        ctx.scale(s, s);
        this.card(ctx, u, b.w, b.h, on, i);
        ctx.restore();
      });
      this.fx.render(ctx, alpha);
      ctx.globalAlpha = 1;
    }
    card(ctx, u, w, h, on, i) {
      const lvl = (this.play.levels[u.id] || 0) + 1, wide = w > h;
      if (on) DA.glow(ctx, 0, 0, w * 0.72, u.color, 0.8);
      DA.panel(ctx, -w / 2, -h / 2, w, h, { stroke: u.color, line: on ? 7 : 3, radius: 16, fill: '#0d1526' });
      const ix = wide ? -w / 2 + 92 : 0, iy = wide ? 0 : -h / 2 + 88;
      DA.glow(ctx, ix, iy, 84, u.color, 0.7);
      ctx.save(); ctx.translate(ix, iy); ctx.scale(3.1, 3.1); SA.Art.icon(ctx, u.id, u.color); ctx.restore();
      const tx = wide ? -w / 2 + 182 : 0, align = wide ? 'left' : 'center', room = wide ? w - 206 : w - 34;
      let y = wide ? -48 : 22;
      DA.text(ctx, u.name, tx, y, { size: Math.min(wide ? 5 : 4, room / DA.textWidth(u.name, 1)), align, color: u.color });
      y += wide ? 46 : 42;
      const size = wide ? 3.2 : 2.7;
      for (const line of DA.wrapText(u.desc(lvl), size, room)) { DA.text(ctx, line, tx, y, { size, align }); y += size * 10; }
      const pw = 24, py = h / 2 - 28, px = wide ? tx : -(u.max * (pw + 6) - 6) / 2; // level pips
      for (let k = 0; k < u.max; k++) {
        ctx.fillStyle = k < lvl - 1 ? u.color : k === lvl - 1 ? '#ffffff' : 'rgba(255,255,255,0.16)';
        ctx.fillRect(px + k * (pw + 6), py, pw, 9);
      }
      if (!this.play.bot) DA.text(ctx, i + 1, w / 2 - 22, -h / 2 + 24, { size: 2.6, align: 'center', color: P.dim });
      if (lvl === 1) DA.text(ctx, C.words.fresh, -w / 2 + 34, -h / 2 + 24, { size: 2.6, align: 'center', color: P.gold });
    }
  };

  // ---- Pause ----------------------------------------------------------------
  SA.PauseScene = class PauseScene {
    constructor(play) { this.play = play; }
    enter(app) {
      this.app = app;
      this.menu = W.pauseMenu(app, P.player, () => SA.newRun(app, this.play.botMode, app.seed), () => app.scenes.replace(new SA.TitleScene()));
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
      DA.text(ctx, 'HUWAG KANG LILINGON...', view.w / 2, view.h * 0.3 + 58, { size: 2.6, align: 'center', color: P.dim, outline: true });
      DA.text(ctx, W.paused, view.w / 2, view.h * 0.3, { size: 9, align: 'center', color: P.player, outline: true, glow: P.player });
      this.menu.render(ctx);
    }
  };

  // ---- Game over ------------------------------------------------------------
  SA.GameOverScene = class GameOverScene {
    constructor(play) { this.play = play; this.updateBelow = true; }
    enter(app) {
      const p = this.play;
      this.app = app;
      this.t = 0;
      this.score = Math.floor(p.score);
      const old = best.load();
      this.record = !p.bot && (!old || this.score > old.score); // bot runs never set records
      if (this.record) best.save({ score: this.score, time: Math.floor(p.t) });
      this.menu = W.overMenu(P.gold, () => SA.newRun(app, false, app.seed), () => app.scenes.replace(new SA.TitleScene()));
    }
    update(dt) {
      this.t += dt;
      if (this.t < 0.6) return;
      this.menu.layout(this.app.view.w / 2, this.app.view.h * 0.5 + 170);
      this.menu.update(this.app.input);
      if (this.play.bot && !this.app.manual && this.t > 9 && this.app.scenes.top === this) SA.newRun(this.app, true); // endless demo
    }
    render(ctx) {
      const { view } = this.app, p = this.play, cx = view.w / 2, k = Math.min(1, this.t * 2.5), mid = view.h * 0.5;
      dim(ctx, view, 0.74 * k);
      const title = p.survived ? C.words.won : C.words.lost, color = p.survived ? P.gold : P.danger;
      ctx.globalAlpha = k;
      DA.text(ctx, title, cx, mid - 278, { size: Math.min(11, (view.w - 70) / DA.textWidth(title, 1)) * DA.lerp(1.6, 1, DA.ease.outCubic(k)), align: 'center', color, outline: true, glow: color });
      const line = p.survived ? C.words.wonLine : C.words.lostLine;
      DA.text(ctx, line, cx, mid - 214, { size: Math.min(2.6, (view.w - 60) / DA.textWidth(line, 1)), align: 'center', color: P.dim, outline: true });
      const count = DA.ease.outCubic(DA.clamp((this.t - 0.3) / 1, 0, 1)); // numbers roll up
      DA.text(ctx, DA.formatTime(p.t * count), cx, mid - 140, { size: 13, align: 'center', outline: true });
      if (this.record) DA.text(ctx, W.newBest, cx, mid - 74, { size: 3.6 + Math.sin(this.t * 7) * 0.3, align: 'center', color: P.xp, outline: true });
      else if (!p.survived) DA.text(ctx, Math.ceil(C.goalTime - p.t) + ' ' + C.words.short, cx, mid - 74, { size: 2.8, align: 'center', color: P.dim, outline: true });
      const rows = [[W.score, this.score, P.gold], ['NAPATAY', p.kills, '#ffffff'], ['LEBEL', p.level, P.xp], [W.bestCombo, p.bestCombo, '#ff8a3d']];
      const w = Math.min(560, view.w - 90);
      rows.forEach(([label, v, c], i) => {
        const y = mid - 24 + i * 44;
        DA.text(ctx, label, cx - w / 2, y, { size: 3.4, color: P.dim, outline: true });
        DA.text(ctx, Math.floor(v * count).toLocaleString('en-US'), cx + w / 2, y, { size: 4, align: 'right', color: c, outline: true });
      });
      this.menu.render(ctx);
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.SA);
