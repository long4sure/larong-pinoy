/* agawan-base/play.js - the playing scene: run in, touch their base, run home. */
(function (DA, AB) {
  'use strict';
  const C = AB.CONFIG, P = C.palette, W = C.words, F = C.field, M = C.player, G = C.taya, B = C.base;

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 0, 5, 3][bar]) / 12);
      if (S.bass[s] !== null) au.tone({ freq: f(S.bass[s]) / 2, dur: 0.11, type: 'triangle', vol: 0.2, at });
      if (s % 4 === 0) au.tone({ freq: 150, to: 50, dur: 0.1, type: 'sine', vol: 0.2, at });
      if (s % 8 === 4) au.noise({ dur: 0.05, vol: 0.1, cutoff: 2600, type: 'highpass', at });
      if (s % 2 === 1) au.noise({ dur: 0.02, vol: 0.02 + intensity * 0.012, cutoff: 6500, type: 'highpass', at }); // running feet
      if (S.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(S.lead[s]) * 2, dur: 0.09, type: 'square', vol: 0.02 + intensity * 0.004, at });
    },
  };

  AB.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new AB.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 600, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.h = 0;
      this.player = { x: 0, y: F.home, px: 0, py: F.home, vx: 0, vy: 0, burst: 0, cool: 0, home: true, left: 0, flag: false, trail: [] };
      this.lives = C.lives.start; this.score = 0; this.state = 'play'; this.pause = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.clean = 0;
      this.agaw = 0; this.raids = 0; this.caught = 0; this.lusot = 0; this.tags = 0;
      this.hiding = 0; this.outFor = 0; this.glow = 0; this.slowCd = 0; this.taya = [];
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5; this.fresh = false;
      this.survived = false; this.dead = false; this.deadFor = 0; this.cause = 'huli';
      this.muster();
      this.say(...W.start, P.yellow, 2.4);
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new AB.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `${this.agaw} agaw, ${this.taya.length} taya, ${this.lives} lives`; }
    report() { return `agaw ${String(this.agaw).padStart(2)}  home ${String(this.raids).padStart(2)}  caught ${this.caught}  lusot ${this.lusot}  tags ${this.tags}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }

    // ---- The rule -----------------------------------------------------------------
    /** They left their base after you left yours: they can tag you. */
    canTag(g) { return !this.player.home && g.state !== 'sit' && g.left >= this.player.left; }
    /** You left after them: you can tag them. */
    canBeTagged(g) { return !this.player.home && g.state !== 'sit' && g.left < this.player.left; }

    /** Fill the team up to the present heat. Newcomers start at their base. */
    muster() {
      const r = this.rng, n = G.count(this.h), had = this.taya.length;
      while (this.taya.length < n) {
        const i = this.taya.length, x = B.x + (i % 2 ? 70 : -70);
        this.taya.push({ x, y: B.y - 30, px: x, py: B.y - 30, vx: 0, vy: 0, state: 'guard', wait: 0, left: 0, look: i % 5, phase: r.range(0, 6), k: r.range(0.93, 1.07), dir: { x: 0, y: 1 }, gap: 99, glee: 0, raid: false });
      }
      if (had && n > had) this.say(W.extra, n + ' NA SILA!', P.alert, 1.5);
    }

    // ---- Step ---------------------------------------------------------------------
    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new AB.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      for (const g of this.taya) { g.px = g.x; g.py = g.y; }
      if (!this.dead) this.listen();
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.glow = Math.max(0, this.glow - rdt * 1.4);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.cheer = Math.max(0, this.cheer - rdt * 0.6);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout();
      app.audio.update(this.dead ? 0 : this.t > 120 ? 2 : this.t > 40 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) {
          this.t += dt; this.h = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += 5000;
            this.say(...W.dusk, P.pink, 2.8); this.flashScreen(P.orange, 0.7); this.cam.shake(0.5);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
          if (this.state === 'play') this.stepRun(dt); else this.stepCaught(dt);
        }
        this.orbit = (this.orbit || 0) + G.orbit(this.h) * dt;
        this.taya.forEach((g, i) => this.stepTaya(g, i, dt));
        if (this.state === 'play' && !this.dead) this.contact();
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new AB.GameOverScene(this)); }
      }
    }
    world(v) { const { view } = this.app; return { x: this.cam.x + (v.x - view.w / 2) / this.cam.zoom, y: this.cam.y + (v.y - view.h / 2) / this.cam.zoom }; }

    /** Reads the controls on real time, so nothing is lost in slow motion. */
    listen() {
      const i = this.app.input, q = i.pointer, w = (this.want = { x: 0, y: 0, burst: this.want && this.want.burst });
      if (this.bot) return;
      if (!q.down) this.fresh = true; // the press that chose a menu item does not run
      if (i.stick) Object.assign(w, i.axis()); // touch: drag to run
      else {
        Object.assign(w, i.axis());
        if (q.down && this.fresh) { const g = this.world(q), dx = g.x - this.player.x, dy = g.y - this.player.y, d = Math.hypot(dx, dy); if (d > 14) { w.x = dx / d; w.y = dy / d; } } // mouse: hold to run there
      }
      if (i.stick && Math.hypot(w.x, w.y) < 0.25) w.x = w.y = 0;
      if (i.pressed('Space', 'ShiftLeft', 'ShiftRight')) w.burst = true;
      if (q.clicked && this.fresh) { // two quick presses: takbo
        if (this.real - (this.lastTap || -9) < 0.32) w.burst = true;
        this.lastTap = this.real;
      }
    }

    // ---- You -----------------------------------------------------------------------
    stepRun(dt) {
      const p = this.player, w = this.bot ? this.bot.run(this, dt) : this.want;
      p.cool = Math.max(0, p.cool - dt); p.burst = Math.max(0, p.burst - dt);
      if (w.burst && (w.x || w.y)) {
        if (p.cool <= 0) { p.burst = M.burstTime; p.cool = M.burstCool; this.fx.burst(p.x, p.y, { count: 10, speed: 200, size: 11, life: 0.4, color: '#efe6d2' }); DA.sfx.dash(); }
        w.burst = false;
      }
      const s = M.speed * (p.burst > 0 ? M.burst : 1), k = DA.damp(16, dt), v = Math.hypot(p.vx, p.vy);
      p.vx = DA.lerp(p.vx, w.x * s, k); p.vy = DA.lerp(p.vy, w.y * s, k);
      p.x = DA.clamp(p.x + p.vx * dt, -F.w / 2 + 14, F.w / 2 - 14); p.y = DA.clamp(p.y + p.vy * dt, F.far, 104);
      const dx = p.x - B.x, dy = p.y - B.y, d = Math.hypot(dx, dy) || 1; // the post itself is solid
      if (!p.flag && d < B.grab) this.grab(); else if (d < 22) { p.x += (dx / d) * (22 - d); p.y += (dy / d) * (22 - d); }
      if (v > 180 && this.fx.rng.chance(0.3)) this.fx.emit(p.x, p.y + 4, this.fx.rng.range(-40, 40), 30, 0.35, 9, '#f2ead8');
      DA.sfx.steps(v);
      p.trail.push(p.x, p.y); if (p.trail.length > 28) p.trail.splice(0, 2);

      const was = p.home; p.home = p.y >= 0;
      if (p.home) {
        p.left = this.t; this.outFor = 0;
        if (!was) this.arrive();
        this.hiding += dt;
        if (this.hiding > C.patience(this.h) && !this.taya.some((g) => g.raid)) this.sendRaider();
      } else {
        this.outFor += dt; this.hiding = Math.max(0, this.hiding - dt * 4);
        if (was) { DA.sfx.whoosh(); this.glow = 0; for (const g of this.taya) if (g.state === 'guard' && this.canBeTagged(g)) { g.state = 'shock'; g.wait = G.gasp(this.h); } }
      }
    }
    grab() {
      const p = this.player, pts = Math.round(C.points.agaw * this.comboMul());
      p.flag = true; this.agaw++; this.score += pts; this.glow = 1; this.cheer = 1;
      for (const g of this.taya) if (g.state !== 'sit' && !g.raid) { g.state = 'shock'; g.wait = G.shock(this.h) * this.rng.range(0.8, 1.2); }
      this.time.hitstop(0.08); this.time.slowmo(0.45, 0.24); this.cam.shake(0.55); this.cam.zoomPunch(0.1); this.flashScreen('#ffffff', 0.4);
      const y = B.y - 50;
      this.fx.burst(B.x, y, { count: 40, speed: 860, size: 8, life: 0.5, color: P.yellow, shape: 'spark' });
      for (const c of [P.red, P.yellow, P.blue, P.green]) this.fx.burst(B.x, y, { count: 8, speed: 520, size: 12, life: 0.8, color: c });
      this.fx.ring(B.x, B.y, { from: 20, to: 270, life: 0.45, color: '#ffffff', width: 16 });
      this.pop(B.x, B.y - 96, W.agaw, { color: P.yellow, size: 9.5, life: 1.15, rise: 40 });
      this.pop(B.x, B.y + 74, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 4, life: 1, rise: 40 });
      this.pop(0, -170, W.back, { color: '#9dffa8', size: 5.6, life: 1.3 });
      DA.sfx.agaw(); DA.sfx.voice('agaw');
    }
    /** Over the line: safe. With their flag it counts as a clean raid. */
    arrive() {
      const p = this.player, near = Math.min(999, ...this.taya.filter((g) => g.state !== 'sit' && g.left >= p.wasLeft).map((g) => Math.hypot(g.x - p.x, g.y - p.y)));
      this.hiding = 0; this.glow = 1;
      if (!p.flag) return;
      if (near < C.lusot.line + 20) this.nearMiss(null);
      p.flag = false; this.raids++; this.clean++;
      const was = this.comboMul();
      this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const pts = Math.round(C.points.home * this.comboMul()); this.score += pts;
      this.pop(p.x, p.y - 128, W.safe + ' +' + pts, { color: '#9dffa8', size: 4.6, life: 1 });
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, p.y - 190, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5.4, life: 1 }); }
      for (const c of [P.red, P.yellow, P.blue, P.green]) this.fx.burst(p.x, p.y - 40, { count: 7, speed: 420, size: 11, life: 0.7, color: c });
      this.cheer = 1; this.cam.shake(0.25);
      DA.sfx.success({ step: this.combo }); DA.sfx.voice('ligtas');
      if (this.clean % C.lives.everyClean === 0 && this.lives < C.lives.max) { this.lives++; DA.sfx.life(); this.pop(p.x, p.y - 40, W.life, { color: '#9dffa8', size: 4.5, life: 1.4 }); }
      this.muster();
    }
    sendRaider() {
      const p = this.player, g = this.taya.filter((q) => q.state === 'guard').sort((a, b) => b.y - a.y)[0];
      if (!g) return;
      g.raid = true; g.left = Math.min(g.left, p.left - 0.01); // he set off while you were still at home: you may tag him
      this.say(...W.raid, P.alert, 1.6); DA.sfx.alert();
    }

    // ---- Them -----------------------------------------------------------------------
    stepTaya(g, i, dt) {
      const p = this.player, v = G.speed(this.h) * g.k, L = G.lunge, atBase = Math.hypot(g.x - B.x, g.y - B.y) < B.zone;
      g.glee = Math.max(0, g.glee - dt);
      const go = (x, y, s) => { const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 26); g.vx = DA.lerp(g.vx, (dx / d) * s * k, DA.damp(9, dt)); g.vy = DA.lerp(g.vy, (dy / d) * s * k, DA.damp(9, dt)); g.x += g.vx * dt; g.y += g.vy * dt; };
      if (atBase && !g.raid && g.state !== 'sit') { // touching base makes them fresh again; then they have to turn round
        if (this.canBeTagged(g) && g.state === 'guard') { g.state = 'shock'; g.wait = G.turn(this.h); }
        g.left = this.t;
      }
      const live = this.state === 'play' && !this.dead && !p.home, fresh = g.left >= p.left;
      if (g.state === 'sit') { // tagged: sits by the wall for a while
        go(i % 2 ? F.w / 2 - 34 : 34 - F.w / 2, B.y - 70 + (i % 3) * 60, v); if ((g.wait -= dt) <= 0) g.state = 'guard';
      } else if (g.state === 'shock') { g.vx *= 0.8; g.vy *= 0.8; if ((g.wait -= dt) <= 0) g.state = 'guard'; } else if (g.raid) {
        go(DA.lerp(g.x, 0, 0.5), 40, C.raider.speed);
        if (g.y >= -8 && !this.dead && this.state === 'play') { g.raid = false; this.lose(W.lost, 'agaw'); }
      } else if (g.state === 'wind') { g.vx *= 0.8; g.vy *= 0.8; if ((g.wait -= dt) <= 0) { g.state = 'lunge'; g.wait = L.time; g.gap = 99; const lead = 0.16 * G.smart(this.h), dx = p.x + p.vx * lead - g.x, dy = p.y + p.vy * lead - g.y, d = Math.hypot(dx, dy) || 1; g.dir = { x: dx / d, y: dy / d }; DA.sfx.lunge(); } } else if (g.state === 'lunge') {
        g.x += g.dir.x * L.speed * dt; g.y += g.dir.y * L.speed * dt; g.vx = g.dir.x * 200; g.vy = g.dir.y * 200;
        if ((g.wait -= dt) <= 0) { g.state = 'recover'; g.wait = L.rest; this.fx.burst(g.x, g.y, { count: 8, speed: 200, size: 11, life: 0.4, color: '#efe6d2' }); if (live && fresh && g.gap < C.lusot.margin) this.nearMiss(g); }
      } else if (g.state === 'recover') { g.vx *= 0.86; g.vy *= 0.86; if ((g.wait -= dt) <= 0) g.state = 'guard'; } else if (live && !fresh) { // caught out: get back to base, around you
        const dx = g.x - p.x, dy = g.y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / 190) * 150;
        go(B.x + (dx / d) * k, B.y + 30 + (dy / d) * k * 0.5, v * G.flee);
      } else {
        const d = Math.hypot(p.x - g.x, p.y - g.y), s = G.smart(this.h), near = d < G.sees(this.h) + this.outFor * 22;
        if (live && (p.flag || near)) {
          const lead = Math.min(0.9, d / v) * s * 0.8, cut = i % 2 ? 150 * s * Math.min(1, d / 260) * (p.flag ? 1 : -0.4) : 0; // odd ones cut off the way ahead
          go(p.x + p.vx * lead, Math.min(-14, p.y + p.vy * lead + cut), v);
          if (d < L.from) { g.state = 'wind'; g.wait = L.wind; }
        } else { // some wait in the street, the rest ring the post
          const out = i < G.out(this.taya.length) && !live, a = (this.orbit = this.orbit || 0) + (i / this.taya.length) * DA.TAU;
          if (out) go(Math.sin(this.real * 0.7 + g.phase) * 190, -230 - i * 105, v * 0.8);
          else go(B.x + Math.sin(a) * 108, B.y + Math.cos(a) * 88, v * 0.75);
        }
      }
      if (g.state !== 'lunge' && g.state !== 'sit') for (const q of this.taya) { // spread out: each covers their own patch
        if (q === g) continue;
        const dx = g.x - q.x, dy = g.y - q.y, d = Math.hypot(dx, dy) || 1;
        if (d < G.room) { const k = ((G.room - d) / d) * 5 * dt; g.x += (dx + (i > this.taya.indexOf(q) ? 3 : -3)) * k; g.y += dy * k; }
      }
      g.x = DA.clamp(g.x, -F.w / 2 - 10, F.w / 2 + 10); g.y = DA.clamp(g.y, F.far, g.raid ? 20 : -14);
      if (g.state === 'guard' && Math.hypot(g.vx, g.vy) > 200 && this.fx.rng.chance(0.12)) this.fx.emit(g.x, g.y + 4, this.fx.rng.range(-30, 30), 20, 0.3, 8, '#f2ead8');
    }

    // ---- Who touches whom --------------------------------------------------------------
    contact() {
      const p = this.player;
      p.wasLeft = p.left;
      if (p.home) return;
      for (const g of this.taya) {
        if (g.state === 'sit') continue;
        const d = Math.hypot(g.x - p.x, g.y - p.y);
        if (this.canBeTagged(g)) { if (d < G.reach + 12) this.tagThem(g); continue; }
        const gap = d - (g.state === 'lunge' ? G.lunge.reach : G.reach);
        g.gap = Math.min(g.gap, gap);
        if (gap < 0 && g.state !== 'recover' && g.state !== 'shock') return this.lose(W.huli, 'huli');
      }
    }
    tagThem(g) {
      const pts = Math.round(C.points.tag * this.comboMul());
      this.tags++; this.score += pts; g.state = 'sit'; g.wait = G.sit; g.raid = false; this.cheer = Math.max(this.cheer, 0.7);
      this.fx.burst(g.x, g.y - 40, { count: 20, speed: 480, size: 9, life: 0.5, color: P.good, shape: 'spark' }); this.fx.ring(g.x, g.y, { from: 14, to: 110, life: 0.35, color: P.good, width: 10 });
      this.pop(g.x, g.y - 118, W.got + ' +' + pts, { color: '#9dffa8', size: 4.4, life: 1 });
      this.cam.shake(0.22); DA.sfx.grab();
    }
    nearMiss(g) {
      const p = this.player, pts = Math.round(C.points.lusot * this.comboMul());
      this.lusot++; this.score += pts; this.cheer = 1;
      const mx = g ? (g.x + p.x) / 2 : p.x, my = (g ? (g.y + p.y) / 2 : p.y) - 40;
      this.fx.burst(mx, my, { count: 26, speed: 680, size: 7, life: 0.45, color: P.yellow, shape: 'spark' }); this.fx.burst(mx, my, { count: 10, speed: 300, size: 9, life: 0.4, color: '#ffffff' });
      this.pop(p.x, p.y - 140, W.lusot[this.lusot % W.lusot.length], { color: P.yellow, size: 6.6, life: 0.95 }); this.pop(p.x, p.y + 60, '+' + pts, { color: P.yellow, size: 3.4, life: 0.8 });
      this.cam.shake(0.3); this.cam.zoomPunch(0.06);
      if (this.slowCd <= 0) { this.slowCd = C.lusot.slowmoEvery; this.time.slowmo(0.3, 0.22); }
      DA.sfx.near(); DA.sfx.voice('lusot');
    }
    lose(word, cause) {
      const p = this.player, au = this.app.audio, X = cause === 'agaw' ? 0 : p.x, Y = cause === 'agaw' ? 20 : p.y;
      this.caught++; this.lives--; this.clean = 0; this.hurt = 1; this.cause = cause; this.hiding = 0;
      for (const q of this.taya) { q.raid = false; if (q.state !== 'sit') { q.glee = 1.4; q.state = 'guard'; } }
      this.fx.burst(X, Y - 40, { count: 34, speed: 620, size: 12, life: 0.6, color: P.red }); this.fx.burst(X, Y - 40, { count: 16, speed: 800, size: 6, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.fx.ring(X, Y, { from: 16, to: 170, life: 0.4, color: P.alert, width: 14 });
      this.pop(X, Y - 130, word, { color: P.alert, size: 8, life: 1.2 });
      if (this.combo >= C.combo.step) this.pop(X, Y - 74, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0; p.vx = p.vy = 0; p.burst = 0; p.trail.length = 0;
      this.cam.shake(0.85); this.flashScreen(P.red, 0.5);
      DA.sfx.tag(); if (cause === 'huli') DA.sfx.voice('huli');
      if (this.lives <= 0) {
        this.dead = true;
        this.time.hitstop(0.22); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.2);
        au.playMusic(null); DA.sfx.fail();
        return;
      }
      this.time.hitstop(0.1); this.time.slowmo(0.35, 0.35);
      this.state = 'caught'; this.pause = 0.6;
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }
    /** After a tag: sit dizzy, then walk back to base, untouchable, and start again. */
    stepCaught(dt) {
      const p = this.player;
      if ((this.pause -= dt) > 0) return;
      if (p.flag) p.flag = false;
      const dy = F.home - p.y, s = 780; p.vx = 0; p.vy = s;
      p.y += Math.min(dy, s * dt);
      if (dy < 2) { this.state = 'play'; p.home = true; p.left = this.t; p.vy = 0; p.cool = 0; this.hiding = 0; this.pop(p.x, p.y - 128, W.go, { color: P.yellow, size: 4.4, life: 0.9 }); this.muster(); }
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const room = F.w / 2 + 92, size = Math.min(o.size, (room * 1.24) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.78), min = F.far + (this.app.view.h > this.app.view.w ? -10 : 70);
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.6);
      y = Math.max(y, min); // clear of the score
      for (let i = 0, t, up = true; i < 6 && (t = clash()); i++) { const gap = (t.size + size) * 4.7; if (t.y - gap < min) up = false; y = up ? t.y - gap : t.y + gap; }
      this.fx.text(DA.clamp(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone at the side yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.2, 4.5);
      this.bubble = { who: r.int(0, 5), str: r.pick(W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** Camera: both bases are always in the picture. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, top = tall ? 236 : 96, low = tall ? 70 : 10, y0 = F.far - (tall ? 0 : 50), y1 = 130;
      const z = Math.min(view.w / (F.w + 200), (view.h - top - low) / (y1 - y0)), y = (y0 + y1) / 2 - (top - low) / 2 / z;
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = dt >= 1 ? z : DA.lerp(this.cam.zoom, z, DA.damp(8, dt)); this.cam.x = 0; this.cam.y = y;
      if (dt >= 1) this.cam.snap(0, y);
    }
    /** Title screen backdrop: the other team potters about, nobody raids. */
    idle(dt) { this.real += dt; this.orbit = this.real * 0.75; this.taya.forEach((g, i) => { g.px = g.x; g.py = g.y; this.stepTaya(g, i, dt); }); this.frame(dt); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = AB.Art, p = this.player;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.court(ctx, this);
      const list = this.taya.map((g) => ({ y: DA.iy(g, alpha), g }));
      list.push({ y: B.y, post: true }); if (!this.demo) list.push({ y: DA.iy(p, alpha) + 1, me: true });
      A.barkada(this, list);
      A.rings(ctx, this, alpha);
      list.sort((a, b) => a.y - b.y);
      for (const o of list) if (o.g) A.taya(ctx, this, o.g, alpha); else if (o.me) A.runner(ctx, this, p, alpha); else if (o.post) A.post(ctx, this); else A.fan(ctx, this, o);
      A.props(ctx, this);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) AB.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.AB);
