/* tumba-lata/play.js - the playing scene: aim, throw, cans, the dash for your slipper. */
(function (DA, TL) {
  'use strict';
  const C = TL.CONFIG, P = C.palette, W = C.words, F = C.field, M = C.player, T = C.throw, G = C.taya;

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 0, 5, 7][bar]) / 12);
      if (S.bass[s] !== null) au.tone({ freq: f(S.bass[s]) / 2, dur: 0.13, type: 'triangle', vol: 0.2, at });
      if (s % 8 === 0 || s === 10) au.tone({ freq: 150, to: 50, dur: 0.1, type: 'sine', vol: 0.22, at });
      if (s % 8 === 4) au.noise({ dur: 0.05, vol: 0.1, cutoff: 2600, type: 'highpass', at });
      if (s % 4 === 2) au.tone({ freq: 1900 + (s % 3) * 260, dur: 0.03, type: 'square', vol: 0.012 + intensity * 0.004, at }); // tapping on a can
      if (S.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(S.lead[s]) * 2, dur: 0.09, type: 'square', vol: 0.02 + intensity * 0.004, at });
    },
  };

  TL.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new TL.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 600, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.h = 0;
      this.player = { x: 0, y: F.home, px: 0, py: F.home, vx: 0, vy: 0, burst: 0, cool: 0, throwing: 0 };
      this.lives = C.lives.start; this.score = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.clean = 0;
      this.level = 0; this.throws = 0; this.canCount = 0; this.sabog = 0; this.grabs = 0; this.lusot = 0; this.tags = 0; this.misses = 0;
      this.slowCd = 0; this.taya = [];
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5;
      this.survived = false; this.dead = false; this.deadFor = 0; this.cause = 'huli';
      this.newThrow();
      this.say(W.round + ' 1', W.start, P.yellow, 2.2);
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new TL.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `throw ${this.throws + 1}, ${this.canCount} cans, ${this.taya.length} taya`; }
    report() { return `throws ${String(this.throws).padStart(2)}  cans ${String(this.canCount).padStart(3)}  sabog ${this.sabog}  miss ${this.misses}  grabs ${this.grabs}  lusot ${this.lusot}  tags ${this.tags}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    /** 0 = just landed, 1 = the taya are about to keep your slipper. */
    lateness() { return DA.clamp(this.lying / C.patience(this.h), 0, 1); }

    // ---- Setting up a throw -----------------------------------------------------
    newThrow() {
      const S = C.cans.stacks[Math.min(this.level, C.cans.stacks.length - 1)], r = this.rng, was = this.rows || S.base, had = this.taya.length;
      this.state = 'aim'; this.aim = { on: false, ang: 0, pow: 0, age: 0, drag: null, charge: 0 };
      this.pause = 0.45;
      this.rows = S.base;
      this.base = { x: r.range(-S.move, S.move), y: F.base + r.range(-0.35, 0.25) * S.move };
      this.cans = [];
      const golden = this.level > 0 && r.chance(C.cans.gold);
      for (let row = 0; row < S.base; row++) for (let i = 0; i < S.base - row; i++) {
        const top = row === S.base - 1;
        this.cans.push({ row, i, look: top && golden ? 'ginto' : r.int(0, C.brands.length - 1), up: true, x: 0, y: 0, z: 0, rot: 0, vx: 0, vy: 0, vz: 0, vr: 0 });
      }
      for (const c of this.cans) this.settle(c);
      this.up = true; this.win = 0; this.winMax = 1; this.lying = 0; this.warned = false;
      this.pamato = { x: 0, y: 0, z: 0, rot: 0, held: true, fly: null, skid: 0, dx: 0, dy: 0 };
      const n = G.count(this.h);
      while (this.taya.length < n) this.taya.push({ x: this.base.x + (this.taya.length % 2 ? 90 : -90), y: this.base.y - 40, px: 0, py: 0, vx: 0, vy: 0, state: 'guard', left: 0, look: this.taya.length % 5, phase: r.range(0, 6), k: r.range(0.92, 1.08), dir: { x: 0, y: 1 }, gap: 99, glee: 0, job: null });
      for (const g of this.taya) { g.state = 'guard'; g.job = null; }
      if (had && n > had) this.say(W.extra, n + ' NA SILA!', P.alert, 1.5);
      else if (this.level && S.base > was) this.say(W.round + ' ' + (this.throws + 1), W.taller, P.yellow, 1.4);
    }
    settle(c) { // a can's place in the pyramid
      c.up = true; c.x = this.base.x + (c.i - (this.rows - 1 - c.row) / 2) * C.cans.w; c.y = this.base.y; c.z = c.row * C.cans.h; c.rot = 0; c.vx = c.vy = c.vz = c.vr = 0;
    }

    // ---- Step ---------------------------------------------------------------------
    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new TL.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      for (const g of this.taya) { g.px = g.x; g.py = g.y; }
      if (!this.dead) this.listen(rdt);
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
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
          if (this.state === 'aim') this.stepAim(dt); else if (this.state === 'fetch') this.stepRun(dt); else if ((this.pause -= dt) <= 0) this.newThrow();
        }
        this.stepPamato(dt);
        this.stepCans(dt);
        for (const g of this.taya) this.stepTaya(g, dt);
        if (this.state === 'fetch' && !this.dead) this.contact();
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new TL.GameOverScene(this)); }
      }
    }
    world(v) { const { view } = this.app; return { x: this.cam.x + (v.x - view.w / 2) / this.cam.zoom, y: this.cam.y + (v.y - view.h / 2) / this.cam.zoom }; }

    /** Reads the controls on real time, so nothing is lost in slow motion. */
    listen(rdt) {
      const i = this.app.input, a = this.aim, q = i.pointer;
      this.want = { x: 0, y: 0, burst: false };
      if (this.bot) return;
      if (this.state === 'aim') {
        // Pull back anywhere, like a tirador, then let go
        if (q.clicked) a.drag = { x: q.x, y: q.y };
        if (a.drag) {
          const dx = a.drag.x - q.x, dy = q.y - a.drag.y, len = Math.hypot(dx, dy);
          a.on = len > 26;
          if (a.on) { a.ang = DA.clamp(Math.atan2(dx, Math.max(1, dy)), -T.spread, T.spread); a.pow = DA.clamp((len - 26) / T.pull, 0, 1); }
          if (!q.down) { a.drag = null; if (a.on) a.release = true; }
        } else {
          const turn = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0);
          a.ang = DA.clamp(a.ang + turn * T.turn * rdt, -T.spread, T.spread);
          if (i.pressed('Space', 'Enter', 'ArrowUp', 'KeyW')) a.hold = 0.0001;
          if (a.hold) { // power climbs, then falls again: let go in time
            a.on = true; a.hold += rdt; const k = (a.hold / T.charge) % 2; a.pow = k < 1 ? k : 2 - k;
            if (!i.held('Space', 'Enter', 'ArrowUp', 'KeyW')) { a.release = true; a.hold = 0; }
          } else if (turn) a.on = true;
        }
        return;
      }
      if (i.stick) { const v = i.axis(); if (Math.hypot(v.x, v.y) > 0.25) Object.assign(this.want, v); if (q.clicked && this.stickAge > 0.1) this.want.burst = true; this.stickAge = (this.stickAge || 0) + rdt; } else {
        this.stickAge = 0;
        Object.assign(this.want, i.axis());
        if (q.down && this.fresh) { const w = this.world(q), dx = w.x - this.player.x, dy = w.y - this.player.y, d = Math.hypot(dx, dy); if (d > 14) { this.want.x = dx / d; this.want.y = dy / d; } if (q.clicked) this.want.burst = true; } // mouse: hold to run there
      }
      if (!q.down) this.fresh = true; // the press that threw does not also run
      if (i.pressed('Space', 'ShiftLeft', 'ShiftRight')) this.want.burst = true;
    }

    // ---- Aim and throw ------------------------------------------------------------
    /** Where a throw goes: position at k (0..1) for the present aim. */
    arc(k, a = this.aim) {
      const p = this.player, ang = a.ang + Math.sin(a.age * 2.3) * T.sway(this.h), d = DA.lerp(T.range[0], T.range[1], DA.clamp(a.pow, 0, 1));
      return { x: p.x + Math.sin(ang) * d * k, y: p.y - Math.cos(ang) * d * k, z: 4 * T.arc * k * (1 - k) + 62 * (1 - k), d, ang };
    }
    stepAim(dt) {
      const p = this.player, a = this.aim, k = DA.damp(9, dt);
      p.x = DA.lerp(p.x, DA.clamp(p.x, -170, 170), k); p.y = DA.lerp(p.y, F.home, k); p.vx = p.vy = 0;
      p.cool = Math.max(0, p.cool - dt);
      if ((this.pause -= dt) > 0) { a.release = false; return; }
      a.age += dt;
      if (this.bot && this.bot.aim(this, dt)) a.release = true;
      if (a.age > T.limit(this.h) && !a.release) { a.release = true; if (!a.on) { a.pow = 0.5; } this.pop(p.x, p.y - 120, W.slow, { color: P.alert, size: 4, life: 1 }); }
      if (a.release) this.throwIt();
    }
    throwIt() {
      const p = this.player, end = this.arc(1);
      this.state = 'fetch'; this.throws++; this.fresh = false; this.stickAge = 0;
      if (this.app.input.stick) { const s = this.app.input.stick; s.ox = s.x; s.oy = s.y; }
      p.throwing = 0.3;
      Object.assign(this.pamato, { held: false, fly: { x0: p.x, y0: p.y, x1: end.x, y1: end.y, t: 0, dur: T.time + end.d * T.perUnit }, dx: Math.sin(end.ang), dy: -Math.cos(end.ang), skid: 0 });
      DA.sfx.throw();
    }
    stepPamato(dt) {
      const m = this.pamato, p = this.player;
      p.throwing = Math.max(0, p.throwing - dt);
      if (m.held) { m.x = p.x; m.y = p.y; m.z = 0; return; }
      if (m.fly) {
        const f = m.fly, y = m.y;
        f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        m.x = DA.lerp(f.x0, f.x1, k); m.y = DA.lerp(f.y0, f.y1, k); m.z = 4 * T.arc * k * (1 - k) + 62 * (1 - k); m.rot += dt * 17;
        if (this.fx.rng.chance(0.6)) this.fx.emit(m.x, m.y - m.z, 0, 0, 0.3, 8, '#fff6d8');
        this.strike(y);
        if (m.fly && k >= 1) {
          m.fly = null; m.skid = T.skid * 4.4;
          this.fx.burst(m.x, m.y, { count: 9, speed: 190, size: 10, life: 0.4, color: '#efe6d2' }); DA.sfx.land();
        }
      } else if (m.skid > 4) {
        const y = m.y;
        m.x += m.dx * m.skid * dt; m.y += m.dy * m.skid * dt; m.skid *= Math.exp(-4.4 * dt); m.rot += m.skid * dt * 0.03;
        this.strike(y);
        if (m.skid <= 4 && !this.hitThis && this.up) this.missed();
      }
      m.x = DA.clamp(m.x, -F.w / 2 + 20, F.w / 2 - 20); m.y = DA.clamp(m.y, F.far + 20, -150);
    }
    missed() {
      this.hitThis = true; this.misses++;
      this.pop(this.pamato.x, this.pamato.y - 60, this.fx.rng.pick(W.miss), { color: '#ffffff', size: 5, life: 1 });
      this.pop(this.player.x, this.player.y - 130, W.go, { color: P.yellow, size: 4.4, life: 1.1 });
      DA.sfx.wrong();
    }
    /** Did the slipper just pass through the pyramid? */
    strike(yWas) {
      const m = this.pamato, b = this.base, half = (this.rows * C.cans.w) / 2 + 2;
      if (this.throws !== this.struckAt) { this.struckAt = this.throws; this.hitThis = false; }
      if (this.hitThis || !this.up || yWas < b.y - 6 || m.y > b.y + 16 || Math.abs(m.x - b.x) > half || m.z > this.rows * C.cans.h + 8) return;
      const off = (m.x - b.x) / half, q = 1 - Math.abs(off), r = this.rng, all = q >= 1 - T.sabog;
      this.hitThis = true; this.up = false;
      // Every can right of (or left of) the blow falls; dead centre takes the lot
      const order = this.cans.slice().sort((a, c) => Math.abs(a.x - m.x) - a.row * 20 - (Math.abs(c.x - m.x) - c.row * 20)), n = all ? order.length : Math.max(1, Math.round(order.length * (0.45 + q * 0.8)));
      let pts = 0, gold = false;
      order.forEach((c, i) => {
        if (i >= n && c.row === 0) return;
        c.up = false; pts += c.look === 'ginto' ? C.cans.goldValue : C.cans.value * (c.row + 1); gold = gold || c.look === 'ginto'; this.canCount++;
        c.vx = (c.x - m.x) * 5 + r.range(-150, 150); c.vy = -r.range(30, 260) + (r.chance(0.3) ? 200 : 0); c.vz = r.range(260, 560) + c.row * 60; c.vr = r.range(-16, 16);
      });
      const down = this.cans.filter((c) => !c.up);
      this.winMax = this.win = C.window.base(this.h) * (all ? C.window.sabog : C.window.partial + 0.3 * (down.length / this.cans.length));
      this.assign(down);
      pts = Math.round((pts + (all ? C.points.sabog : 0)) * this.comboMul()); this.score += pts;
      if (all) this.sabog++;
      // The slipper glances off past the cans
      const a = Math.atan2(m.dx, -m.dy) + off * 0.7, far = r.range(70, 150);
      m.fly = null; m.z = 0; m.dx = Math.sin(a); m.dy = -Math.cos(a); m.skid = far * 4.4;
      // Juice
      const y = b.y - 46;
      this.time.hitstop(all ? 0.09 : 0.055); this.time.slowmo(0.45, all ? 0.32 : 0.16);
      this.cam.shake(all ? 0.7 : 0.45); this.cam.zoomPunch(all ? 0.12 : 0.06); this.cheer = 1;
      this.fx.burst(b.x, y, { count: all ? 42 : 22, speed: 900, size: 8, life: 0.5, color: P.yellow, shape: 'spark' });
      this.fx.burst(b.x, y, { count: 22, speed: 480, size: 13, life: 0.7, color: '#dfe6ec' }); this.fx.burst(b.x, b.y, { count: 18, speed: 300, size: 15, life: 0.6, color: '#efe6d2' });
      this.fx.ring(b.x, y, { from: 20, to: all ? 260 : 160, life: 0.4, color: '#ffffff', width: 16 });
      this.pop(b.x, b.y - 150, all ? W.sabog : this.fx.rng.pick(W.tumba), { color: all ? P.yellow : '#ffffff', size: all ? 7.4 : 8, life: 1.15, rise: 50 });
      this.pop(b.x, b.y - 90, (gold ? W.golden + ' ' : '') + '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.8, life: 1.1, rise: 50 });
      this.pop(this.player.x, F.home - 130, W.go, { color: '#9dffa8', size: 5.4, life: 1.2 });
      if (all) this.flashScreen('#ffffff', 0.35);
      DA.sfx.tumble({ count: down.length }); DA.sfx.voice('tumba'); if (all) DA.sfx.levelup();
    }

    // ---- Cans -----------------------------------------------------------------------
    /** Shares the fallen cans out, so the last one is up exactly when the window ends. */
    assign(down) {
      const n = this.taya.length, start = 0.3, each = Math.max(0.05, this.winMax - start) / Math.ceil(down.length / n);
      this.taya.forEach((g, i) => { g.state = 'stack'; g.job = { list: down.filter((_, j) => j % n === i), at: -start, each, i: 0, x: g.x, y: g.y, got: false }; });
    }
    stepCans(dt) {
      for (const c of this.cans) {
        if (c.up || c.carried) continue;
        if (c.z > 0 || c.vz) {
          c.vz -= 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rot += c.vr * dt;
          if (c.z <= 0) { // clang
            c.z = 0; c.vz = c.vz < -130 ? -c.vz * 0.46 : 0; c.vx *= 0.6; c.vy *= 0.6; c.vr *= 0.55;
            if (c.vz) { this.fx.burst(c.x, c.y, { count: 4, speed: 170, size: 7, life: 0.3, color: '#efe6d2' }); DA.sfx.clink(); } else c.rot = (Math.round(c.rot / Math.PI - 0.5) + 0.5) * Math.PI; // lies on its side
          }
        } else { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.exp(-4 * dt); c.vy *= Math.exp(-4 * dt); }
        c.x = DA.clamp(c.x, -F.w / 2, F.w / 2); c.y = DA.clamp(c.y, F.far, -170);
      }
      if (this.up) { if (!this.pamato.held && !this.pamato.fly && this.state === 'fetch') this.lying += dt; return; }
      this.win -= dt;
      if (this.win <= 0) {
        this.up = true;
        for (const c of this.cans) { c.carried = false; this.settle(c); }
        for (const g of this.taya) { g.state = 'guard'; g.job = null; }
        if (this.state === 'fetch' && !this.dead && this.player.y < 0) { this.pop(this.base.x, this.base.y - 150, W.up, { color: P.alert, size: 5.4, life: 0.9 }); this.fx.ring(this.base.x, this.base.y - 30, { from: 20, to: 150, life: 0.35, color: P.alert, width: 12 }); DA.sfx.alert(); }
      }
    }

    // ---- Taya -----------------------------------------------------------------------
    stepTaya(g, dt) {
      const p = this.player, i = this.taya.indexOf(g), v = G.speed(this.h) * g.k, L = G.lunge, ox = g.x, oy = g.y;
      g.glee = Math.max(0, g.glee - dt);
      const go = (x, y, s) => { const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 26); g.vx = DA.lerp(g.vx, (dx / d) * s * k, DA.damp(9, dt)); g.vy = DA.lerp(g.vy, (dy / d) * s * k, DA.damp(9, dt)); g.x += g.vx * dt; g.y += g.vy * dt; };
      if (g.state === 'stack') {
        const J = g.job;
        J.at += dt;
        if (J.at > 0 && J.i < J.list.length) { // fetch one, carry it home, next
          const k = J.at / J.each, c = J.list[J.i], hx = this.base.x + (i % 2 ? 34 : -34), hy = this.base.y + 12;
          if (k < 0.5) { g.x = DA.lerp(J.x, c.x, k * 2); g.y = DA.lerp(J.y, c.y, k * 2); } else {
            if (!J.got) { J.got = true; J.cx = g.x; J.cy = g.y; c.carried = true; }
            g.x = DA.lerp(J.cx, hx, k * 2 - 1); g.y = DA.lerp(J.cy, hy, k * 2 - 1); c.x = g.x; c.y = g.y; c.z = 104; c.rot = 0;
          }
          if (k >= 1) { c.carried = false; this.settle(c); J.i++; J.at = 0; J.x = g.x; J.y = g.y; J.got = false; DA.sfx.clink(); }
        }
        g.vx = (g.x - ox) / dt; g.vy = (g.y - oy) / dt;
        return;
      }
      const hunt = this.up && this.state === 'fetch' && !this.dead && p.y < -6;
      if (g.state === 'wind') { g.vx *= 0.8; g.vy *= 0.8; if ((g.left -= dt) <= 0) { g.state = 'lunge'; g.left = L.time; g.gap = 99; const lead = 0.16 * G.smart(this.h), dx = p.x + p.vx * lead - g.x, dy = p.y + p.vy * lead - g.y, d = Math.hypot(dx, dy) || 1; g.dir = { x: dx / d, y: dy / d }; DA.sfx.lunge(); } } else if (g.state === 'lunge') {
        g.x += g.dir.x * L.speed * dt; g.y += g.dir.y * L.speed * dt; g.vx = g.dir.x * 200; g.vy = g.dir.y * 200;
        if ((g.left -= dt) <= 0) { g.state = 'recover'; g.left = L.rest; this.fx.burst(g.x, g.y, { count: 8, speed: 200, size: 11, life: 0.4, color: '#efe6d2' }); if (hunt && g.gap < C.lusot.margin) this.nearMiss(g); }
      } else if (g.state === 'recover') { g.vx *= 0.86; g.vy *= 0.86; if ((g.left -= dt) <= 0) g.state = 'guard'; } else if (hunt) {
        const d = Math.hypot(p.x - g.x, p.y - g.y), s = G.smart(this.h), lead = Math.min(0.9, d / v) * s * 0.8;
        // The first one runs straight at you; the others cut off the way home
        const cut = i % 2 ? 150 * s * Math.min(1, d / 260) : 0;
        go(p.x + p.vx * lead, Math.min(-14, p.y + p.vy * lead + cut), v);
        if (d < L.from) { g.state = 'wind'; g.left = L.wind; }
      } else { // stand between you and your slipper
        const m = this.pamato, on = !m.held && !m.fly && this.up, a = (i - (this.taya.length - 1) / 2) * 0.9 + Math.sin(this.real * 1.4 + g.phase) * 0.35, cx = on ? m.x : this.base.x, cy = on ? m.y : this.base.y;
        go(cx + Math.sin(a) * (on ? 92 : 104), cy + Math.cos(a) * (on ? 70 : 62), v * 0.62);
      }
      if (g.state !== 'lunge') for (const q of this.taya) { // spread out: each covers their own patch
        if (q === g) continue;
        const dx = g.x - q.x, dy = g.y - q.y, d = Math.hypot(dx, dy) || 1;
        if (d < G.room) { const k = ((G.room - d) / d) * 5 * dt; g.x += (dx + (i > this.taya.indexOf(q) ? 3 : -3)) * k; g.y += dy * k; }
      }
      g.x = DA.clamp(g.x, -F.w / 2 - 10, F.w / 2 + 10); g.y = DA.clamp(g.y, F.far, -14);
    }

    // ---- The dash ---------------------------------------------------------------------
    stepRun(dt) {
      const p = this.player, w = this.bot ? this.bot.run(this, dt) : this.want, x = p.x, y = p.y;
      p.cool = Math.max(0, p.cool - dt); p.burst = Math.max(0, p.burst - dt);
      if (w.burst && p.cool <= 0 && (w.x || w.y)) { p.burst = M.burstTime; p.cool = M.burstCool; this.fx.burst(p.x, p.y, { count: 9, speed: 190, size: 11, life: 0.4, color: '#efe6d2' }); DA.sfx.dash(); }
      const s = M.speed * (p.burst > 0 ? M.burst : 1), k = DA.damp(16, dt);
      p.vx = DA.lerp(p.vx, w.x * s, k); p.vy = DA.lerp(p.vy, w.y * s, k);
      p.x = DA.clamp(p.x + p.vx * dt, -F.w / 2 + 14, F.w / 2 - 14); p.y = DA.clamp(p.y + p.vy * dt, F.far, 104);
      if (this.up) { // standing cans are in the way
        const dx = p.x - this.base.x, dy = p.y - this.base.y, d = Math.hypot(dx, dy) || 1, r = this.rows * 18 + 18;
        if (d < r) { p.x += (dx / d) * (r - d); p.y += (dy / d) * (r - d); }
      }
      if (Math.hypot(p.x - x, p.y - y) > 3 && this.fx.rng.chance(0.25)) this.fx.emit(p.x, p.y + 4, this.fx.rng.range(-40, 40), 30, 0.35, 9, '#f2ead8');
      DA.sfx.steps(Math.hypot(p.vx, p.vy));
      const m = this.pamato;
      if (!m.held && !m.fly && m.skid < 160 && Math.hypot(m.x - p.x, m.y - p.y) < M.grab) this.grab();
      if (m.held && p.y >= 4) return this.home();
      if (!m.held && this.lying > C.patience(this.h) * 0.6 && !this.warned) { this.warned = true; this.pop(p.x, p.y - 120, W.go, { color: P.alert, size: 5, life: 1.1 }); DA.sfx.alert(); }
      if (!m.held && this.lying > C.patience(this.h)) this.lose(W.taken, 'taken');
    }
    grab() {
      const p = this.player;
      this.pamato.held = true;
      this.fx.burst(p.x, p.y - 30, { count: 14, speed: 380, size: 8, life: 0.4, color: P.blue, shape: 'spark' }); this.fx.ring(p.x, p.y, { from: 14, to: 90, life: 0.3, color: '#ffffff', width: 9 });
      this.pop(p.x, p.y - 128, W.back, { color: P.yellow, size: 4.2, life: 0.9 });
      DA.sfx.grab();
    }
    home() {
      const p = this.player, near = this.up ? Math.min(...this.taya.map((g) => Math.hypot(g.x - p.x, g.y - p.y))) : 999;
      if (near < C.lusot.line + 20) this.nearMiss(null);
      this.grabs++; this.clean++; this.level++;
      const was = this.comboMul();
      this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const pts = Math.round(C.points.grab * this.comboMul()); this.score += pts;
      this.pop(p.x, p.y - 128, W.safe + ' +' + pts, { color: '#9dffa8', size: 4.6, life: 1 });
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, p.y - 190, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5.4, life: 1 }); }
      for (const c of [P.red, P.yellow, P.blue, P.green]) this.fx.burst(p.x, p.y - 40, { count: 7, speed: 420, size: 11, life: 0.7, color: c });
      this.cheer = Math.max(this.cheer, 0.7);
      DA.sfx.success({ step: this.combo }); DA.sfx.voice('ligtas');
      if (this.clean % C.lives.everyClean === 0 && this.lives < C.lives.max) { this.lives++; DA.sfx.life(); this.pop(p.x, p.y - 40, W.life, { color: '#9dffa8', size: 4.5, life: 1.4 }); }
      this.newThrow();
    }
    nearMiss(g) {
      const p = this.player, pts = Math.round(C.points.lusot * this.comboMul());
      this.lusot++; this.score += pts; this.cheer = 1;
      const mx = g ? (g.x + p.x) / 2 : p.x, my = (g ? (g.y + p.y) / 2 : p.y) - 40;
      this.fx.burst(mx, my, { count: 26, speed: 680, size: 7, life: 0.45, color: P.yellow, shape: 'spark' }); this.fx.burst(mx, my, { count: 10, speed: 300, size: 9, life: 0.4, color: '#ffffff' });
      this.pop(p.x, p.y - 130, W.lusot[this.lusot % W.lusot.length], { color: P.yellow, size: 6.6, life: 0.95 }); this.pop(p.x, p.y - 84, '+' + pts, { color: P.yellow, size: 3.4, life: 0.8 });
      this.cam.shake(0.3); this.cam.zoomPunch(0.06);
      if (this.slowCd <= 0) { this.slowCd = C.lusot.slowmoEvery; this.time.slowmo(0.3, 0.2); }
      DA.sfx.near(); DA.sfx.voice('lusot');
    }

    contact() {
      const p = this.player;
      if (!this.up || p.y >= 0) return;
      for (const g of this.taya) {
        const d = Math.hypot(g.x - p.x, g.y - p.y), gap = d - (g.state === 'lunge' ? G.lunge.reach : G.reach);
        g.gap = Math.min(g.gap, gap);
        if (gap < 0 && g.state !== 'recover') return this.lose(W.huli, 'huli');
      }
    }
    lose(word, cause) {
      const p = this.player, au = this.app.audio, X = p.x, Y = p.y;
      this.tags++; this.lives--; this.clean = 0; this.hurt = 1; this.cause = cause;
      for (const q of this.taya) { q.glee = 1.4; if (q.state !== 'stack') q.state = 'guard'; }
      this.fx.burst(X, Y - 40, { count: 34, speed: 620, size: 12, life: 0.6, color: P.red }); this.fx.burst(X, Y - 40, { count: 16, speed: 800, size: 6, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.fx.ring(X, Y, { from: 16, to: 170, life: 0.4, color: P.alert, width: 14 });
      this.pop(X, Y - 130, word, { color: P.alert, size: 8, life: 1.2 });
      if (this.combo >= C.combo.step) this.pop(X, Y - 74, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0; p.vx = p.vy = 0;
      this.cam.shake(0.85); this.flashScreen(P.red, 0.5);
      DA.sfx.tag(); if (cause === 'huli') DA.sfx.voice('huli');
      if (this.lives <= 0) {
        this.dead = true;
        this.time.hitstop(0.22); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.2);
        au.playMusic(null); DA.sfx.fail();
        return;
      }
      this.time.hitstop(0.1); this.time.slowmo(0.35, 0.35);
      this.state = 'caught'; this.pause = 0.75; // then a fresh throw from the line
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const room = F.w / 2 + 92, size = Math.min(o.size, (room * 1.32) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.7);
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.6);
      y = Math.max(y, F.far - 10); // clear of the score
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

    /** Camera: the whole street corner always fits, so you can plan the run home. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, top = tall ? 236 : 96, low = tall ? 70 : 10, y0 = F.far - (tall ? 0 : 50), y1 = 130;
      const z = Math.min(view.w / (F.w + 200), (view.h - top - low) / (y1 - y0)), y = (y0 + y1) / 2 - (top - low) / 2 / z;
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = dt >= 1 ? z : DA.lerp(this.cam.zoom, z, DA.damp(8, dt)); this.cam.x = 0; this.cam.y = y;
      if (dt >= 1) this.cam.snap(0, y);
    }
    /** Title screen backdrop: the taya potter about, nobody plays. */
    idle(dt) { this.real += dt; for (const g of this.taya) { g.px = g.x; g.py = g.y; this.stepTaya(g, dt); } this.player.px = this.player.x; this.player.py = this.player.y; this.frame(dt); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = TL.Art, p = this.player;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.court(ctx, this);
      const list = this.taya.map((g) => ({ y: DA.iy(g, alpha), g }));
      list.push({ y: DA.iy(p, alpha) + 1, me: true }, { y: this.base.y, stack: true });
      for (const c of this.cans) if (!c.up && !c.carried) list.push({ y: c.y, c });
      A.barkada(this, list);
      A.pamatoGround(ctx, this);
      list.sort((a, b) => a.y - b.y);
      for (const o of list) {
        if (o.g) A.taya(ctx, this, o.g, alpha); else if (o.me) A.runner(ctx, this, p, alpha); else if (o.stack) A.stack(ctx, this); else if (o.c) A.can(ctx, o.c); else A.fan(ctx, this, o);
      }
      A.pamatoAir(ctx, this);
      if (this.state === 'aim' && !this.demo) A.aim(ctx, this);
      A.props(ctx, this);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) TL.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.TL);
