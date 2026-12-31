/* patintero/play.js - the playing scene: the court, the taya, dashes, tags and juice. */
(function (DA, PT) {
  'use strict';
  const C = PT.CONFIG, P = C.palette, W = C.words, M = C.player, G = C.guard;

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 5, 0, 7][bar]) / 12);
      if (S.bass[s] !== null) au.tone({ freq: f(S.bass[s]) / 2, dur: 0.14, type: 'triangle', vol: 0.2, at });
      if (s % 4 === 0) au.tone({ freq: 150, to: 50, dur: 0.1, type: 'sine', vol: 0.22, at });
      if (s % 8 === 4) au.noise({ dur: 0.06, vol: 0.1, cutoff: 1800, type: 'highpass', at }); // palakpak
      if (intensity > 0 && s % 2) au.noise({ dur: 0.025, vol: 0.05, cutoff: 7000, type: 'highpass', at });
      if (S.lead[s] !== null) au.tone({ freq: f(S.lead[s]) * 2, dur: 0.09, type: 'square', vol: 0.02 + intensity * 0.004, at });
    },
  };

  PT.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new PT.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.h = 0;
      this.player = { x: -90, y: 0, px: -90, py: 0, row: 0, dash: null, rest: 0, buffer: null, invuln: 0, vx: 0, face: 1 };
      this.lives = C.lives.start; this.score = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0;
      this.crossed = 0; this.lusot = 0; this.daplis = 0; this.tags = 0; this.rounds = 0; this.clean = 0;
      this.slowCd = 0; this.linger = 0; this.press = 0; this.hush = 0;
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 2;
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.setRound(1);
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new PT.PauseScene(this)); }

    // ---- Court ----------------------------------------------------------------
    rowY(row) { return -row * this.row; }          // where you stand in a box
    lineY(line) { return -(line + 0.5) * this.row; } // the chalk line a taya guards
    lineAhead() { return this.dir > 0 ? this.player.row : this.player.row - 1; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    // Used by tools/simulate.js and tools/record.js
    status() { return `round ${this.round}, ${this.crossed} lines, ${this.guards.length} taya`; }
    report() { return `round ${String(this.round).padStart(2)}  lines ${String(this.crossed).padStart(3)}  lusot ${this.lusot} (${this.daplis} daplis)  tags ${this.tags}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }

    setRound(n) {
      const list = C.court.rounds, S = list[Math.min(n, list.length) - 1], had = this.guards ? this.extras : 0;
      this.round = n; this.dir = 1; this.N = S.guhit; this.W = S.w; this.row = S.row;
      this.guards = [];
      this.extras = Math.min(this.N, C.extra(this.h));
      const doubled = this.rng.sample(Array.from({ length: this.N }, (_, i) => i), this.extras);
      for (let i = 0; i < this.N; i++) {
        const half = this.W / 2 - 12, spots = doubled.includes(i) ? [[-half, -30], [30, half]] : [[-half, half]];
        for (const [lo, hi] of spots) this.addGuard({ line: i, y: this.lineY(i), lo, hi, x: this.rng.range(lo, hi) });
      }
      if (n >= C.patotot.fromRound) this.addGuard({ line: -1, x: 0, y: this.lineY(this.N - 1), lo: this.lineY(this.N - 1), hi: this.lineY(0) });
      this.hush = n > 1 ? 0.55 : 0.8;
      this.linger = 0;
      const sub = n === 1 ? W.start : n === C.patotot.fromRound ? W.patotot : this.extras > had ? W.extra : list[n - 2] && this.N > list[Math.min(n - 1, list.length) - 1].guhit ? this.N + ' ' + W.guhit + ' NA!' : W.faster;
      this.say(W.round + ' ' + n, sub, P.yellow, 1.5);
    }
    addGuard(g) {
      const r = this.rng;
      this.guards.push(Object.assign(g, { px: g.x, py: g.y, v: 0, dir: r.chance(0.5) ? 1 : -1, k: r.range(0.88, 1.12), alert: 0, look: this.guards.length % 5, lunge: 0, glee: 0, phase: r.range(0, 6) }));
    }

    /** One taya for dt. q = the runner: {x, y, line, cross}; cross is null unless they are dashing.
     *  No random numbers in here, so the bot can use it to imagine what happens next. */
    moveGuard(g, dt, q) {
      const h = this.h, v = G.speed(h) * g.k;
      let want;
      if (g.line === -1) { // patotot: up and down the centre line, always after you
        want = DA.clamp((q.y - g.y) * 5, -v * C.patotot.speed, v * C.patotot.speed);
      } else if (q.cross !== null && q.line === g.line) {
        g.alert += dt;
        want = g.alert > G.react(h) ? DA.clamp((q.cross - g.x) * 14, -G.lunge(h), G.lunge(h)) : g.v;
      } else {
        g.alert = 0;
        const near = Math.abs(q.y - g.y) < this.row * 0.8, smart = !near ? 0 : this.press > 0 ? 1 : G.smart(h);
        want = DA.lerp(g.dir * v, DA.clamp((q.x - g.x) * 6, -v, v), smart);
      }
      g.v = DA.lerp(g.v, want, DA.damp(13, dt));
      const axis = g.line === -1 ? 'y' : 'x';
      g[axis] += g.v * dt;
      if (g[axis] < g.lo) { g[axis] = g.lo; g.v = Math.max(0, g.v); g.dir = 1; }
      if (g[axis] > g.hi) { g[axis] = g.hi; g.v = Math.min(0, g.v); g.dir = -1; }
    }
    /** Arm's length. Grows when the runner dawdles beside this line. */
    reachOf(g) { return G.reach + (g.line >= 0 && Math.abs(this.player.y - g.y) < this.row * 0.7 && !this.player.dash ? this.press * C.linger.lean : 0); }

    // ---- Step -----------------------------------------------------------------
    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new PT.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      for (const g of this.guards) { g.px = g.x; g.py = g.y; }
      if (!this.dead) this.listen();
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.cheer = Math.max(0, this.cheer - rdt * 0.7);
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
          this.run(dt);
        }
        const q = this.asSeen();
        for (const g of this.guards) {
          this.moveGuard(g, dt, q);
          g.lunge = DA.lerp(g.lunge, q.cross !== null && q.line === g.line && !this.dead ? 1 : this.press * (Math.abs(p.y - g.y) < this.row * 0.7 ? 1 : 0), DA.damp(16, dt));
          g.glee = Math.max(0, g.glee - dt);
          if (g.line >= 0 && !this.dead && q.cross === null && this.rng.chance(G.feint(this.h) * dt)) g.dir = -g.dir;
        }
        if (!this.dead) this.contact();
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new PT.GameOverScene(this)); }
      }
    }
    asSeen() { const p = this.player; return { x: p.x, y: p.y, line: this.lineAhead(), cross: p.dash ? (p.dash.x0 + p.dash.x1) / 2 : null }; }

    /** Reads clicks, taps and keys on real time, so none are lost in slow motion. */
    listen() {
      const i = this.app.input, p = this.player, tap = (vx) => { p.buffer = { aim: this.cam.x + (vx - this.app.view.w / 2) / this.cam.zoom, left: 0.2 }; };
      this.side = 0;
      if (this.bot) return;
      this.side = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0);
      if (i.pressed('Space', 'KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'Enter')) p.buffer = { aim: p.x + this.side * M.dashReach, left: 0.2 };
      // Touch: a tap dashes to that spot, a swipe dashes straight, a sideways drag sidesteps. Mouse: every click is a dash.
      if (i.stick) {
        if (!this.touch || this.touch.id !== i.stick.id) this.touch = { id: i.stick.id, x: i.stick.x, age: 0, far: 0 };
        const T = this.touch, dx = i.stick.x - i.stick.ox;
        T.age += 1 / 60; T.x = i.stick.x; T.far = Math.max(T.far, Math.hypot(dx, i.stick.y - i.stick.oy));
        const dy = i.stick.y - i.stick.oy;
        if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx)) { p.buffer = { aim: p.x, left: 0.2 }; i.stick.ox = i.stick.x; i.stick.oy = i.stick.y; } // swipe
        else if (T.far > 22) this.side = DA.clamp(dx / 55, -1, 1);
      } else if (this.touch) {
        if (this.touch.far <= 22 && this.touch.age < 0.4) tap(this.touch.x);
        this.touch = null;
      } else if (i.pointer.clicked) tap(i.pointer.x);
    }

    run(dt) {
      const p = this.player, half = this.W / 2 - 24;
      p.invuln = Math.max(0, p.invuln - dt); p.rest -= dt; this.hush -= dt;
      if (p.buffer && (p.buffer.left -= dt) <= 0) p.buffer = null;
      if (this.bot && this.hush <= 0) {
        const a = this.bot.act(this, dt);
        this.side = a.side; if (a.dash !== null) p.buffer = { aim: a.dash, left: 0.2 };
      }
      const x0 = p.x;
      if (p.dash) {
        const d = p.dash;
        d.t += dt;
        const k = Math.min(1, d.t / M.dashTime);
        p.x = DA.lerp(d.x0, d.x1, k); p.y = DA.lerp(d.y0, d.y1, k);
        if (this.fx.rng.chance(0.5)) this.fx.emit(p.x, p.y + 4, this.fx.rng.range(-50, 50), 60 * this.dir, 0.35, 9, '#f2ead8');
        if (k >= 1) this.arrive();
      } else {
        p.x = DA.clamp(p.x + this.side * M.walk * dt, -half, half);
        if (this.hush <= 0) this.linger += dt;
        this.press = p.invuln > 0 ? 0 : DA.clamp((this.linger - C.linger.limit(this.h)) / C.linger.grow, 0, 1);
        if (this.press > 0 && !this.warned) { this.warned = true; this.pop(p.x, p.y - 118, W.linger, { color: P.alert, size: 3, life: 1.1, rise: 24 }); DA.sfx.alert(); }
        if (p.buffer && p.rest <= 0 && this.hush <= 0) this.dash(p.buffer.aim);
      }
      p.vx = DA.lerp(p.vx, (p.x - x0) / dt, DA.damp(16, dt));
      if (!p.dash) DA.sfx.steps(Math.abs(p.vx));
      if (Math.abs(p.vx) > 30) p.face = Math.sign(p.vx);
    }

    dash(aim) {
      const p = this.player, half = this.W / 2 - 24;
      p.buffer = null; this.press = 0; this.warned = false;
      p.dash = { t: 0, x0: p.x, y0: p.y, x1: DA.clamp(DA.clamp(aim, p.x - M.dashReach, p.x + M.dashReach), -half, half), y1: this.rowY(p.row + this.dir), gap: Infinity, by: null };
      this.fx.burst(p.x, p.y, { count: 8, speed: 170, size: 11, life: 0.4, color: '#efe6d2' });
      DA.sfx.dash();
    }

    /** Safe in the next box. */
    arrive() {
      const p = this.player, d = p.dash;
      p.dash = null; p.row += this.dir; p.y = this.rowY(p.row); p.rest = M.rest; this.linger = 0;
      this.crossed++;
      this.score += C.points.line * this.comboMul();
      if (d.gap < C.lusot.margin && p.invuln <= 0) this.nearMiss(d.gap < C.lusot.daplis, d.by); else this.addCombo(1);
      this.fx.burst(p.x, p.y, { count: 6, speed: 130, size: 9, life: 0.35, color: '#efe6d2' });
      DA.sfx.land(); DA.sfx.coin({ step: this.combo });
      if (this.dir > 0 && p.row === this.N) {
        this.dir = -1; this.cheer = Math.max(this.cheer, 0.7);
        this.pop(p.x, p.y - 128, W.turn, { color: P.yellow, size: 5, life: 1 });
        this.fx.ring(p.x, p.y, { from: 20, to: 130, life: 0.4, color: P.yellow, width: 10 });
        DA.sfx.success();
      } else if (this.dir < 0 && p.row === 0) this.roundTrip();
    }

    nearMiss(daplis, g) {
      const p = this.player, pts = Math.round(C.points.lusot * (daplis ? 2 : 1) * this.comboMul()), list = daplis ? W.daplis : W.lusot;
      this.lusot++; if (daplis) this.daplis++;
      this.score += pts; this.addCombo(daplis ? 3 : 2);
      const mx = g ? (g.x + p.x) / 2 : p.x, my = g ? (g.y + p.y) / 2 - 40 : p.y - 40;
      this.fx.burst(mx, my, { count: daplis ? 30 : 18, speed: daplis ? 720 : 520, size: 7, life: 0.45, color: P.yellow, shape: 'spark' });
      this.fx.burst(mx, my, { count: 10, speed: 300, size: 9, life: 0.4, color: '#ffffff' });
      this.pop(p.x, p.y - 128, list[this.lusot % list.length], { color: daplis ? '#ffffff' : P.yellow, size: daplis ? 7 : 6, life: 0.9 });
      this.pop(p.x, p.y - 84, '+' + pts, { color: P.yellow, size: 3.4, life: 0.8 });
      this.cheer = 1;
      this.cam.shake(daplis ? 0.34 : 0.22); this.cam.zoomPunch(daplis ? 0.07 : 0.04);
      if (this.slowCd <= 0) { this.slowCd = C.lusot.slowmoEvery; this.time.slowmo(daplis ? 0.28 : 0.42, daplis ? 0.2 : 0.13); }
      DA.sfx.near({ big: daplis }); DA.sfx.voice(daplis ? 'daplis' : 'lusot');
    }
    addCombo(n) {
      const was = this.comboMul();
      this.combo += n; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (this.comboMul() > was) DA.sfx.combo({ step: this.comboMul() });
      if (this.comboMul() > was) this.pop(0, this.player.y - 170, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5, life: 0.8 });
    }

    roundTrip() {
      const p = this.player, pts = Math.round(C.points.round * this.comboMul());
      this.rounds++; this.clean++; this.score += pts; this.cheer = 1;
      this.pop(0, -150, W.sakto, { color: P.yellow, size: 13, life: 1.3, rise: 60 });
      this.pop(0, -84, '+' + pts.toLocaleString('en-US'), { color: '#ffffff', size: 5, life: 1.2, rise: 60 });
      for (const c of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(p.x, p.y - 40, { count: 16, speed: 760, size: 13, life: 1, color: c });
      for (let i = 0; i < 2; i++) this.fx.ring(p.x, p.y, { from: 20, to: 200 + i * 160, life: 0.5 + i * 0.15, color: i ? '#ffffff' : P.yellow, width: 16 });
      this.cam.shake(0.55); this.cam.zoomPunch(0.1); this.flashScreen(P.yellow, 0.35);
      DA.sfx.levelup();
      if (this.clean % C.lives.everyRounds === 0 && this.lives < C.lives.max) {
        this.lives++; DA.sfx.life();
        this.pop(p.x, p.y - 40, W.life, { color: '#9dffa8', size: 4.5, life: 1.4 });
      }
      this.setRound(this.round + 1);
    }

    contact() {
      const p = this.player;
      let hit = null;
      for (const g of this.guards) {
        const gap = Math.hypot(g.x - p.x, g.y - p.y) - this.reachOf(g);
        if (p.dash && gap < p.dash.gap) { p.dash.gap = gap; p.dash.by = g; }
        if (gap < 0 && !hit) hit = g;
      }
      if (hit && p.invuln <= 0 && this.hush <= 0) this.tag(hit);
    }

    tag(g) {
      const p = this.player, X = p.x, Y = p.y;
      this.tags++; this.lives--; this.clean = 0; this.hurt = 1;
      for (const q of this.guards) q.glee = 1.3;
      this.fx.burst(X, Y - 40, { count: 34, speed: 620, size: 12, life: 0.6, color: P.red });
      this.fx.burst(X, Y - 40, { count: 16, speed: 800, size: 6, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.fx.ring(X, Y, { from: 16, to: 170, life: 0.4, color: P.alert, width: 14 });
      this.pop(X, Y - 130, W.huli, { color: P.alert, size: 8, life: 1.2 });
      if (this.combo >= C.combo.step) this.pop(X, Y - 74, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0; this.linger = 0; this.press = 0; this.warned = false; p.buffer = null;
      this.cam.shake(0.85); this.flashScreen(P.red, 0.5);
      DA.sfx.tag(); DA.sfx.voice('huli');
      if (this.lives <= 0) return this.die();
      this.time.hitstop(0.1); this.time.slowmo(0.35, 0.35);
      if (p.dash) { p.x = p.px = p.dash.x0; p.y = p.py = p.dash.y0; p.dash = null; } // back to the box you came from
      p.invuln = M.invuln; p.rest = 0.45;
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }
    die() {
      this.dead = true; this.player.dash = null;
      this.time.hitstop(0.22); this.time.slowmo(0.25, 1.2);
      this.cam.shake(1); this.cam.zoomPunch(0.2);
      this.app.audio.playMusic(null);
      DA.sfx.fail();
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const room = this.W / 2 + 92, size = Math.min(o.size, (room * 1.5) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.6);
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.6);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y - (t.size + size) * 4.7;
      this.fx.text(DA.clamp(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone at the side yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.2, 4.5);
      this.bubble = { who: r.int(0, 5), str: r.pick(W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** Camera: the whole court on a tall screen, following the runner on a wide one. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, top = tall ? 236 : 92, low = tall ? 60 : 26, H = (this.N + 1) * this.row;
      const fit = Math.min(view.w / (this.W + 200), (view.h - top - low) / H), z = tall ? fit : Math.max(0.78, fit), room = (view.h - top - low) / z;
      const mid = -this.N * this.row / 2, slack = Math.max(0, (H - room) / 2);
      const y = DA.clamp(this.player.y, mid - slack, mid + slack) - ((top - low) / 2) / z, k = dt >= 1 ? 1 : DA.damp(5, dt);
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = DA.lerp(this.cam.zoom, z, k); this.cam.y = DA.lerp(this.cam.y, y, k); this.cam.x = 0;
      if (dt >= 1) this.cam.snap(0, y);
    }

    /** Title screen backdrop: taya drift along their lines, nobody runs. */
    idle(dt) {
      this.real += dt;
      for (const g of this.guards) { g.px = g.x; g.py = g.y; this.moveGuard(g, dt, { x: 0, y: 999, line: -9, cross: null }); }
      this.frame(dt);
    }

    // ---- Drawing ----------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = PT.Art, p = this.player;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.court(ctx, this);
      for (const g of this.guards) A.reach(ctx, this, g, alpha);
      const list = this.guards.map((g) => ({ y: DA.iy(g, alpha), g }));
      list.push({ y: DA.iy(p, alpha) + 1, me: true });
      A.barkada(this, list);
      list.sort((a, b) => a.y - b.y);
      for (const o of list) {
        if (o.g) A.taya(ctx, this, o.g, alpha);
        else if (o.me) A.runner(ctx, this, p, alpha);
        else A.fan(ctx, this, o);
      }
      A.props(ctx, this, rect, true);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) PT.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.PT);
