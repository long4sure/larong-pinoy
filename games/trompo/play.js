/* trompo/play.js - the playing scene: wind, throw, steer, ram, and count who leaves the ring. */
(function (DA, TR) {
  'use strict';
  const C = TR.CONFIG, P = C.palette, W = C.words, U = C.launch, R = C.rivals, X = TR.Physics, SQ = C.view.squash, HOLD = ['Space', 'Enter'];

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => M.root * Math.pow(2, (n + [0, 5, 3, 7][bar]) / 12);
      if (M.bass[s] !== null) au.tone({ freq: f(M.bass[s]) / 2, dur: 0.12, type: 'triangle', vol: 0.2, at });
      if (s % 4 === 0) au.tone({ freq: 150, to: 48, dur: 0.1, type: 'sine', vol: 0.18 + intensity * 0.03, at });
      if (s % 8 === 4) au.noise({ dur: 0.06, vol: 0.11, cutoff: 1700, type: 'bandpass', at });
      if (s % 4 === 2) au.noise({ dur: 0.02, vol: 0.05, cutoff: 6500, type: 'highpass', at });
      if (s % 4 === 3) au.tone({ freq: 880 + (s % 8) * 40, dur: 0.02, type: 'triangle', vol: 0.05, at }); // wood block
      if (M.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(M.lead[s]) * 2, dur: 0.09, type: 'square', vol: 0.018 + intensity * 0.004, at });
      if (intensity > 1 && s % 2 === 1) au.noise({ dur: 0.015, vol: 0.035, cutoff: 7500, type: 'highpass', at });
    },
  };

  TR.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new TR.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 600, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0;
      this.lives = C.lives.start; this.score = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.wonPop = 0;
      this.level = 0; this.throws = 0; this.won = 0; this.multis = 0; this.bestMulti = 0; this.spinOuts = 0; this.ringOuts = 0; this.nears = 0; this.hits = 0; this.cleared = 0; this.streak = 0; this.perfects = 0; this.tired = 0; this.seen = {};
      this.chain = 0; this.chainFor = 0;
      this.slowCd = 0; this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5;
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.steer = { x: 0, y: 0 }; this.lunge = null; this.lungeCd = 0; this.drag = null;
      this.on = { hit: (a, b, v, x, y) => this.clack(a, b, v, x, y), can: (a, c, v) => this.lata(a, c, v), out: (b) => this.labas(b) };
      this.newRound(); this.windUp();
      this.say(...W.start, P.yellow, 2.8);
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { this.drag = null; this.aim.on = false; this.aim.pow = 0; this.aim.held = 0; if (!this.bot && !this.dead) this.app.scenes.push(new TR.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `ring ${this.level}, ${this.won} out, ${this.lives} lives`; }
    report() { return `rings ${String(this.level).padStart(2)}  throws ${String(this.throws).padStart(2)}  out ${String(this.won).padStart(3)}  multi ${this.multis} (best ${this.bestMulti})  patay ${this.spinOuts}  labas ka ${this.ringOuts}  delikado ${this.nears}  swak ${this.perfects}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    rivals() { return this.arena.list.filter((b) => !b.me && !b.out && !b.down); }

    // ---- Setting up ---------------------------------------------------------------
    newRound() {
      const r = this.rng, h = this.heat, ring = C.ring.r(h), table = {}, list = [], cans = [];
      this.level++; this.lostHere = false;
      for (const k in R.kinds) if (h >= R.kinds[k].from) table[k] = R.kinds[k].w;
      const free = (x, y, gap) => list.every((b) => Math.hypot(b.x - x, b.y - y) > b.r + gap) && cans.every((c) => Math.hypot(c.x - x, c.y - y) > c.r + gap);
      if (h >= C.cans.from) for (let i = 0, n = C.cans.count(h); i < 60 && cans.length < n; i++) { const a = r.range(0, DA.TAU), d = ring * r.range(0.3, 0.6), x = Math.cos(a) * d, y = Math.sin(a) * d; if (free(x, y, 90) && !(y > 40 && Math.abs(x) < 60)) cans.push({ x, y, r: C.cans.r, look: i % 3, jolt: 0 }); }
      const n = R.count(h); let big = 0;
      for (let i = 0; i < 300 && list.length < n; i++) {
        let kind = r.weighted(table); if (kind === 'bigat' && ++big > 2) kind = 'kahoy';
        const K = R.kinds[kind], a = r.range(0, DA.TAU), d = Math.sqrt(r.next()) * ring * 0.68, x = Math.cos(a) * d, y = Math.sin(a) * d - ring * 0.12;
        if (free(x, y, K.r + 12)) list.push(this.top({ kind, x, y, r: K.r, m: K.m, look: kind === 'ginto' ? 'ginto' : kind === 'bigat' ? 'bigat' : 'k' + r.int(0, 5), spin: r.range(80, 100), air: 0.3 + list.length * 0.11, fall: 0.3 + list.length * 0.11, mood: 0, chase: false, dir: r.chance(0.5) ? 1 : -1, orbit: r.range(0.25, 0.6) }));
      }
      const tilt = h >= C.slope.from && r.chance(C.slope.chance(h)) ? C.slope.pull(h) : 0;
      this.me = this.me && !this.me.out ? this.me : this.top({ me: true, r: C.me.r, m: C.me.mass, look: 'ako', spin: 0 });
      this.me.me = true;
      this.arena = { ring, cans, list: [this.me, ...list], slope: { x: 0, y: 0 }, tilt, lean: r.range(0, DA.TAU), leanDir: r.chance(0.5) ? 1 : -1 };
      if (this.level === 1) return;
      const first = (k) => (this.seen[k] ? false : (this.seen[k] = true));
      if (cans.length && first('cans')) this.say(...W.cans, P.orange, 1.8); else if (tilt && first('slope')) this.say(...W.slope, P.pink, 1.8); else if (list.some((b) => b.kind === 'bigat') && first('bigat')) this.say(...W.bigat, P.yellow, 1.7); else if (this.level === 2) this.say(W.next[0], W.steer, P.yellow, 2.2);
    }
    top(o) { return Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, px: 0, py: 0, spin: 0, rot: 0, sway: this.rng.range(0, 6), lean: 0, out: false, down: 0, air: 0, fall: 0, fade: 1, hot: 0, tumble: 0, by: false }, o); }
    /** In your hand again, string wound. */
    windUp() {
      Object.assign(this.me, { x: 0, y: this.arena.ring + U.from, vx: 0, vy: 0, ax: 0, ay: 0, spin: 0, out: false, safe: false, down: 0, air: 9, fall: 0, fade: 1, tumble: 0, lean: 0, hot: 0 });
      this.me.px = this.me.x; this.me.py = this.me.y;
      this.state = 'wind'; this.aim = { on: false, ang: 0, pow: 0, held: 0, age: 0, release: false }; this.edge = null; this.warned = false; this.lunge = null; this.lungeCd = 0; this.drag = null; this.landed = 0;
      this.steer.x = this.steer.y = 0;
    }

    // ---- Step -----------------------------------------------------------------------
    update(rdt) {
      const { app } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new TR.PauseScene(this));
      this.real += rdt;
      for (const b of this.arena.list) { b.px = b.x; b.py = b.y; }
      if (!this.dead && !this.bot) this.listen(rdt);
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.wonPop = Math.max(0, this.wonPop - rdt * 4);
      this.cheer = Math.max(0, this.cheer - rdt * 0.6);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout();
      app.audio.update(this.dead ? 0 : this.t > 120 ? 2 : this.t > 40 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += 5000;
            this.say(...W.dusk, P.pink, 2.8); this.flashScreen(P.orange, 0.7); this.cam.shake(0.4);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
        }
        this.spinAll(dt);
        if (!this.dead) {
          if (this.state === 'wind') this.stepWind(dt);
          else if (this.state === 'fly') this.stepFly(dt);
          else if (this.state === 'battle') this.battle(dt);
          else if ((this.pause -= dt) <= 0) { if (!this.rivals().length) this.newRound(); this.windUp(); }
        }
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new TR.GameOverScene(this)); }
      }
    }

    // ---- Your hands --------------------------------------------------------------------
    /** Read on real time, so nothing is lost in slow motion. */
    listen(rdt) {
      const i = this.app.input, q = i.pointer, a = this.aim;
      if (this.state === 'wind') {
        const turn = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0);
        a.ang = DA.clamp(a.ang + turn * U.turn * rdt, -U.spread, U.spread);
        if (q.clicked) { a.finger = true; a.from = { x: q.x, ang: a.ang }; }
        if (a.finger) a.ang = DA.clamp(a.from.ang + (q.x - a.from.x) / 260, -U.spread, U.spread); // slide while you hold to aim
        if (i.pressed(...HOLD)) a.key = true;
        const held = (a.finger && q.down) || (a.key && i.held(...HOLD));
        if (a.on && !held) a.release = true;
        a.want = held; if (!held) a.finger = a.key = false;
        return;
      }
      if (q.clicked && this.state !== 'next') this.drag = { x: q.x, y: q.y, age: 0, far: 0 };
      const S = this.steer, g = this.drag;
      if (g) {
        const dx = q.x - g.x, dy = (q.y - g.y) / SQ, d = Math.hypot(dx, dy); g.age += rdt; g.far = Math.max(g.far, d);
        if (q.down) { const k = d < 12 ? 0 : Math.min(1, d / 60) / d; S.x = dx * k; S.y = dy * k; if (d > 90) { g.x = q.x - (dx / d) * 90; g.y = q.y - (dy / d) * 90 * SQ; } } // the stick follows the finger
        else {
          if (g.age < C.lunge.tap + 0.05 && g.far < 24 && this.state === 'battle') { const p = this.spot(g.x, g.y); this.lunge = { x: p.x - this.me.x, y: p.y - this.me.y }; }
          this.drag = null; S.x = S.y = 0;
        }
        return;
      }
      S.x = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0); S.y = (i.held('KeyS', 'ArrowDown') ? 1 : 0) - (i.held('KeyW', 'ArrowUp') ? 1 : 0);
      const d = Math.hypot(S.x, S.y); if (d > 1) { S.x /= d; S.y /= d; }
      if (this.state === 'battle' && i.pressed(...HOLD)) { const m = this.me; this.lunge = d ? { x: S.x, y: S.y } : this.nearest() || { x: m.vx, y: m.vy }; }
    }
    /** Where a point on the screen is on the floor. */
    spot(x, y) { const v = this.app.view, z = this.cam.zoom; return { x: this.cam.x + (x - v.w / 2) / z, y: (this.cam.y + (y - v.h / 2) / z) / SQ }; }
    nearest() { const m = this.me; let best = null, top = 1e9; for (const b of this.rivals()) { const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < top) { top = d; best = { x: b.x - m.x, y: b.y - m.y }; } } return best; }

    // ---- Wind and throw ------------------------------------------------------------------
    stepWind(dt) {
      const a = this.aim;
      a.age += dt;
      const held = this.bot ? this.bot.wind(this, dt) : a.want;
      if (held) {
        a.on = true; a.held += dt; const k = (a.held / U.charge) % 2; a.pow = k < 1 ? k : 2 - k;
        const n = Math.floor(a.held / 0.085); if (n !== a.tick) { a.tick = n; DA.sfx.ikid({ power: a.pow }); }
        const inside = a.pow >= U.sweet[0] && a.pow <= U.sweet[1]; if (inside && !a.inside) DA.sfx.ready(); a.inside = inside;
      } else if (a.on) a.release = true;
      if (a.age > U.limit && !a.release) { a.release = true; if (!a.on) a.pow = 0.4; this.pop(0, this.arena.ring + 60, W.slip, { color: P.alert, size: 4.4, life: 1 }); }
      if (a.release) this.hagis();
    }
    hagis() {
      const a = this.aim, me = this.me, good = a.pow >= U.sweet[0] && a.pow <= U.sweet[1], ring = this.arena.ring;
      this.throws++; this.state = 'fly'; this.landed = 0; this.flown = 0; this.shotAng = a.ang; this.swak = good;
      me.spin = good ? U.perfect : a.pow > U.sweet[1] ? U.over : DA.lerp(U.spin[0], U.spin[1], a.pow / U.sweet[0]);
      const reach = U.from + ring * 0.5; // it comes down in the near half of the ring
      this.shot = { x0: 0, y0: ring + U.from, x1: Math.sin(a.ang) * reach * 1.05, y1: ring + U.from - Math.cos(a.ang) * reach, v: DA.lerp(U.speed[0], U.speed[1], a.pow) };
      me.air = U.fly; me.fall = U.fly;
      DA.sfx.itsa({ power: good ? 1 : a.pow }); this.cam.shake(0.1 + a.pow * 0.1);
      const word = good ? W.perfect : a.pow > U.sweet[1] ? W.over : a.pow < 0.4 ? W.weak : null;
      if (good) { this.perfects++; DA.sfx.kita({ step: Math.min(8, this.combo) }); }
      if (word) this.pop(0, ring + 70, word, { color: good ? P.good : P.orange, size: good ? 6.4 : 4.4, life: 0.9 });
    }
    stepFly(dt) {
      const me = this.me, s = this.shot; this.flown += dt; me.air = Math.max(0.0001, U.fly - this.flown);
      const k = Math.min(1, this.flown / U.fly); me.x = DA.lerp(s.x0, s.x1, k); me.y = DA.lerp(s.y0, s.y1, k);
      if (this.fx.rng.chance(0.8)) this.fx.emit(me.x, me.y * SQ - Math.sin(k * Math.PI) * 120, 0, 40, 0.3, 12, '#fff3c0');
      if (k < 1) return;
      me.air = 0; me.vx = Math.sin(this.shotAng) * s.v; me.vy = -Math.cos(this.shotAng) * s.v; this.state = 'battle'; this.landed = 0;
      for (const b of this.rivals()) { const dx = b.x - me.x, dy = b.y - me.y, d = Math.hypot(dx, dy); if (d < b.r + me.r + 4 && d > 0) { b.vx += (dx / d) * (140 + s.v * 0.5); b.vy += (dy / d) * (140 + s.v * 0.5); b.by = true; } } // landed right on somebody
      this.fx.ring(me.x, me.y * SQ, { from: 12, to: 110, life: 0.36, color: '#ffffff', width: 10 });
      this.fx.burst(me.x, me.y * SQ, { count: 20, speed: 330, size: 10, life: 0.45, color: '#f3dcb4' });
      this.cam.shake(0.22); this.cam.zoomPunch(0.04); DA.sfx.thud();
    }

    // ---- Battle ------------------------------------------------------------------------------
    /** Everything that turns: physics, rivals' minds, wobble. */
    spinAll(dt) {
      const A = this.arena, h = this.heat, fighting = this.state === 'battle', r = this.rng, me = this.me;
      if (me.safe) { const k = Math.exp(-6 * dt); me.vx *= k; me.vy *= k; } // you won this one: it stays where it is
      if (A.tilt) { A.lean += A.leanDir * C.slope.turn * dt; const k = fighting ? A.tilt : 0; A.slope.x = Math.cos(A.lean) * k; A.slope.y = Math.sin(A.lean) * k; }
      const push = R.push(h), fast = R.top(h);
      for (const b of A.list) {
        b.hot = Math.max(0, b.hot - dt * 4);
        if (b.me) continue;
        if (b.air > 0) { if ((b.air -= dt) <= 0) { b.air = 0; this.fx.burst(b.x, b.y * SQ, { count: 7, speed: 190, size: 8, life: 0.35, color: '#f3dcb4' }); if (!this.demo) DA.sfx.clink(); } continue; }
        if (b.out || b.down) continue;
        const K = R.kinds[b.kind], d = Math.hypot(b.x, b.y) || 1;
        if ((b.mood -= dt) <= 0) { b.mood = r.range(0.9, 2.2); b.chase = r.chance(R.chase(h)); if (r.chance(0.3)) b.dir *= -1; b.orbit = r.range(0.2, 0.6); }
        let x, y;
        if (b.chase && fighting && !me.out) { x = me.x + me.vx * 0.15 - b.x; y = me.y + me.vy * 0.15 - b.y; } else { const a = Math.atan2(b.y, b.x) + b.dir * 0.7, q = A.ring * b.orbit; x = Math.cos(a) * q - b.x; y = Math.sin(a) * q - b.y; }
        const n = Math.hypot(x, y) || 1; x /= n; y /= n;
        const shy = DA.clamp((d / A.ring - 0.62) / 0.25, 0, 1) * 1.5; x -= (b.x / d) * shy; y -= (b.y / d) * shy; // they do not like the chalk either
        const v = Math.hypot(b.vx, b.vy), go = push * K.go * (0.5 + b.spin / 200) * (v > fast * K.go && x * b.vx + y * b.vy > 0 ? 0.15 : 1), m = Math.hypot(x, y) || 1;
        b.ax = (x / m) * go; b.ay = (y / m) * go;
        if (fighting && (b.spin -= R.drain * dt) <= 0) this.pagod(b);
      }
      X.step(A, dt, this.on);
      for (const b of A.list) {
        b.rot += dt * (5 + b.spin * 0.22);
        b.sway += dt * (3.2 + b.spin * 0.055);
        const weak = DA.clamp(1 - b.spin / (C.low * 1.35), 0, 1); b.lean = DA.lerp(b.lean, b.me && this.state !== 'battle' ? 0 : 0.03 + weak * 0.42, DA.damp(5, dt));
        if (b.out || b.down) { b.tumble += dt; b.fade = DA.clamp(1.7 - b.tumble * 1.6, 0, 1); }
      }
      if (A.list.length > 1) A.list = A.list.filter((b) => b.me || b.fade > 0);
      if ((this.chainFor -= dt) <= 0) this.chain = 0;
    }
    battle(dt) {
      const me = this.me, A = this.arena, S = this.steer, M = C.me, ring = A.ring;
      this.landed += dt; this.lungeCd -= dt;
      if (this.bot) this.bot.drive(this, dt);
      const keen = DA.lerp(M.tired, 1, Math.min(1, me.spin / 55)), v = Math.hypot(me.vx, me.vy), along = v > 1 ? (S.x * me.vx + S.y * me.vy) / v : 0;
      const over = v > M.top * keen && along > 0 ? 0.12 : 1;
      me.ax = S.x * M.push * keen * over; me.ay = S.y * M.push * keen * over;
      if (this.lunge) { if (this.lungeCd <= 0) this.bangga(this.lunge); this.lunge = null; }
      me.spin = Math.max(0, me.spin - C.drain(this.heat) * dt);
      if (v > 210 && this.fx.rng.chance(0.4)) this.fx.emit(me.x, me.y * SQ, -me.vx * 0.1, -me.vy * 0.1, 0.3, 8, '#f3dcb4');
      DA.sfx.spin(me.spin / 100);
      // Dying: the hum drops and it starts to tick
      if (me.spin < C.low) {
        if (!this.warned) { this.warned = true; this.pop(me.x, me.y * SQ - 110, W.low, { color: P.alert, size: 4, life: 1.1 }); }
        if ((this.tik = (this.tik || 0) - dt) <= 0) { this.tik = 0.12 + (me.spin / C.low) * 0.3; DA.sfx.gewang({ power: 1 - me.spin / C.low }); }
      }
      // Teetering on the chalk
      const d = Math.hypot(me.x, me.y), out = d > 1 ? (me.vx * me.x + me.vy * me.y) / d : 0;
      if (!this.edge && d > ring - C.edge.zone && out > C.edge.fast * 0.3 && !me.out) {
        this.edge = { t: 0 }; if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.3, 0.42); }
        this.pop(me.x, me.y * SQ + (me.y > 0 ? 64 : -112), W.near, { color: P.alert, size: 5.6, life: 0.95 }); this.cam.zoomPunch(0.06); DA.sfx.delikado(); DA.sfx.voice('delikado');
      } else if (this.edge) {
        this.edge.t += dt;
        if (d < ring - C.edge.zone * 3) { // back from the brink
          this.edge = null; this.nears++; const pts = Math.round(C.points.near * this.comboMul()); this.score += pts; this.cheer = 1;
          this.pop(me.x, me.y * SQ + (me.y > 0 ? 64 : -112), W.safe + ' +' + pts, { color: P.yellow, size: 3.8, life: 0.8 }); DA.sfx.near();
          this.fx.burst(me.x, me.y * SQ, { count: 14, speed: 380, size: 7, life: 0.4, color: P.yellow, shape: 'spark' });
        }
      }
      if (me.spin <= 0 && !me.out) return this.patay();
      if (!me.out && !this.rivals().length) this.ubos();
    }
    /** The lunge: a burst of speed that costs a little spin. */
    bangga(to) {
      const me = this.me, d = Math.hypot(to.x, to.y); if (d < 0.01) return;
      const x = to.x / d, y = to.y / d, L = C.lunge, along = me.vx * x + me.vy * y;
      this.lungeCd = L.every; me.spin = Math.max(1, me.spin - L.cost);
      me.vx = me.vx * 0.35 + x * (L.speed + Math.max(0, along) * 0.35); me.vy = me.vy * 0.35 + y * (L.speed + Math.max(0, along) * 0.35); me.hot = 1;
      this.fx.burst(me.x, me.y * SQ, { count: 9, speed: 300, size: 8, life: 0.3, color: '#ffffff', angle: Math.atan2(-y * SQ, -x), spread: 1 }); DA.sfx.dash();
    }
    clack(a, b, v, x, y) {
      const k = Math.min(1, v / 620), mine = a.me || b.me, Y = y * SQ - 30;
      if (mine) { this.hits++; (a.me ? b : a).by = true; } else if (a.by || b.by) a.by = b.by = true; // a rival you hit first may do the rest for you
      if (v < 30) return;
      DA.sfx.banga({ power: mine ? 0.3 + 0.7 * k : 0.7 * k }); a.hot = b.hot = Math.max(k, 0.3);
      const r = this.fx;
      r.burst(x, Y, { count: 3 + Math.round(k * (mine ? 16 : 7)), speed: 180 + 620 * k, size: 4 + 3 * k, life: 0.34, color: '#ffffff', shape: 'spark' });
      if (!mine) return;
      r.burst(x, Y, { count: 4 + Math.round(8 * k), speed: 560 * k + 80, size: 7, life: 0.42, color: P.yellow, shape: 'spark' });
      if (k > 0.35) { r.ring(x, Y, { from: 8, to: 46 + 90 * k, life: 0.28, color: '#ffffff', width: 4 + 8 * k }); r.burst(x, Y, { count: 4, speed: 300, size: 8, life: 0.5, color: '#d8a05a' }); }
      this.cam.shake(0.08 + 0.3 * k); this.cam.zoomPunch(0.015 + 0.035 * k); if (k > 0.3) this.time.hitstop(0.012 + 0.045 * k);
      if (v > 560 && this.fx.texts.length < 4) this.pop(x, Y - 60, W.ram, { color: '#ffffff', size: 3.6, life: 0.5 });
    }
    lata(a, c, v) {
      c.jolt = 1; if (v < 30) return;
      DA.sfx.clink(); if (a.me) { this.cam.shake(0.1); DA.sfx.banga({ power: Math.min(0.7, v / 700) }); }
      this.fx.burst(c.x + ((a.x - c.x) * c.r) / (a.r + c.r), (c.y + ((a.y - c.y) * c.r) / (a.r + c.r)) * SQ - 24, { count: 7, speed: 340, size: 5, life: 0.3, color: '#dfe6ec', shape: 'spark' });
    }

    // ---- Out of the ring --------------------------------------------------------------------------
    labas(b) {
      const d = Math.hypot(b.x, b.y) || 1, ux = b.x / d, uy = b.y / d, x = ux * this.arena.ring, y = uy * this.arena.ring * SQ;
      b.vx = b.vx * 0.8 + ux * 210; b.vy = b.vy * 0.8 + uy * 210; b.ax = b.ay = 0;
      this.fx.ring(x, y, { from: 10, to: 88, life: 0.34, color: '#ffffff', width: 10 });
      if (b.me) return this.lose(false);
      const K = R.kinds[b.kind], col = TR.Art.color(b.look);
      this.fx.burst(x, y, { count: 18, speed: 460, size: 10, life: 0.55, color: col, angle: Math.atan2(uy * SQ, ux), spread: 1.7 });
      this.fx.burst(x, y, { count: 8, speed: 380, size: 6, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.won++; this.wonPop = 1; this.cheer = 1;
      const n = ++this.chain, was = this.comboMul(); this.chainFor = C.chain; this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const pts = Math.round(K.points * n * this.comboMul()); this.score += pts;
      this.pop(x + ux * 24, y + uy * 20 - 20, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.4, life: 0.9 });
      if (this.state === 'battle') this.me.spin = Math.min(100, this.me.spin + C.refill(this.heat));
      DA.sfx.pok({ step: n + Math.min(this.combo, 9) }); this.cam.shake(0.2 + 0.1 * n);
      if (b.kind === 'ginto') { this.pop(x, y - 66, W.gold, { color: P.yellow, size: 4.4, life: 1.2 }); DA.sfx.coin({ step: 4 }); }
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, this.arena.ring * SQ + 26, 'COMBO x' + this.comboMul(), { color: P.orange, size: 4.6, life: 0.9 }); }
      this.bestMulti = Math.max(this.bestMulti, n);
      if (n === 1) { this.call(b.kind === 'bigat' ? W.out[2] : this.fx.rng.pick(W.out.slice(0, 2)), '#ffffff', 7.4); DA.sfx.voice('labas'); if (this.slowCd <= 0 && this.rivals().length === 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.35, 0.3); } return; }
      if (n === 2) this.multis++;
      this.call(W.multi[n] || W.mega, [P.yellow, P.orange, P.pink, P.good][Math.min(3, n - 2)], 8.4 + Math.min(4, n - 1));
      this.cam.zoomPunch(0.03 + 0.015 * n); this.flashScreen('#ffffff', 0.12 * Math.min(4, n - 1));
      if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.4, 0.3); }
      for (const c of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(0, 0, { count: 2 + n, speed: 620, size: 11, life: 0.8, color: c });
      DA.sfx.combo({ step: n * 2 }); if (n === 3) DA.sfx.levelup();
      if (n < 4) DA.sfx.voice(n === 2 ? 'doble' : 'triple');
    }
    /** A rival ran out of spin by itself: gone, but hardly worth anything. */
    pagod(b) { b.spin = 0; b.down = 1; b.ax = b.ay = 0; this.tired++; const pts = Math.round(R.kinds[b.kind].points / 2); this.score += pts; this.pop(b.x, b.y * SQ - 80, W.tired + ' +' + pts, { color: P.dim, size: 3, life: 0.9 }); DA.sfx.tumba({ power: 0.4 }); }
    patay() {
      const me = this.me; me.down = 1; me.vx *= 0.3; me.vy *= 0.3; me.ax = me.ay = 0;
      this.lose(true);
    }
    lose(bySpin) {
      const me = this.me; this.state = 'next'; this.pause = 1.05; this.edge = null; this.lives--; this.hurt = 1; this.streak = 0; this.lostHere = true; this.chain = 0;
      if (bySpin) this.spinOuts++; else this.ringOuts++;
      this.lastCause = bySpin ? 'spin' : 'out';
      this.call(bySpin ? W.dead : W.lost, P.alert, 10);
      if (this.combo >= C.combo.step) this.pop(0, this.arena.ring * SQ + 26, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0; this.cam.shake(0.6); this.flashScreen(P.red, 0.45);
      this.fx.burst(me.x, me.y * SQ, { count: 22, speed: 420, size: 11, life: 0.5, color: P.red });
      DA.sfx.tumba({ power: 1 }); DA.sfx.sablay(); DA.sfx.voice(bySpin ? 'patay' : 'labas');
      for (const b of this.rivals()) { b.spin = Math.min(100, b.spin + 20); b.by = false; }
      if (this.lives <= 0) {
        this.dead = true; this.state = 'over';
        this.time.hitstop(0.2); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.15);
        this.app.audio.playMusic(null); DA.sfx.fail();
        return;
      }
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }
    /** Nobody left but you. */
    ubos() {
      const pts = Math.round((C.points.clear + this.me.spin * C.points.spin) * this.comboMul());
      this.state = 'next'; this.pause = 0.85; this.me.safe = true; this.me.ax = this.me.ay = 0; this.cleared++; this.cheer = 1; this.score += pts; this.edge = null;
      if (!this.lostHere) this.streak++;
      const more = this.streak >= C.lives.every && this.lives < C.lives.max; if (more) { this.streak = 0; this.lives++; }
      this.pop(0, 0, W.clear, { color: P.good, size: 6, life: 1.2 }); this.pop(0, 62, (more ? W.life + '  ' : '') + '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.4, life: 1.1 });
      for (const q of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(0, 0, { count: 9, speed: 660, size: 12, life: 0.9, color: q });
      this.fx.ring(0, 0, { from: 40, to: this.arena.ring * 1.2, life: 0.5, color: P.good, width: 14 }); this.cam.shake(0.3);
      if (more) DA.sfx.life(); DA.sfx.success({ step: Math.min(12, this.cleared) });
    }

    /** The big word; a better one replaces it. Always the same place: just above the ring. */
    call(str, color, size) {
      this.fx.texts = this.fx.texts.filter((t) => !t.big);
      this.fx.text(0, -this.arena.ring * SQ - 46, str, { color, size, life: 1.1, rise: 26 });
      this.fx.texts[this.fx.texts.length - 1].big = true;
    }
    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const room = 330, size = Math.min(o.size, (room * 1.4) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.72);
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.4 && Math.abs(t.x - x) < (DA.textWidth(t.str, t.size) + DA.textWidth(str, size)) * 0.6);
      y = Math.max(y, -this.arena.ring * SQ - 10);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y + (t.size + size) * 4.5;
      this.fx.text(DA.clamp(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone round the ring yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.2, 4.5);
      this.bubble = { who: r.int(0, 5), str: r.pick(W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = Math.max(this.flash, amount); this.flashColor = color; }

    /** Camera: the ring and your hand always fit; it comes a little closer as the ring shrinks. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, ring = this.arena.ring, wide = DA.lerp(700, ring * 2 + 140, 0.5);
      const top = tall ? 262 : 96, low = tall ? 40 : 8, y0 = -ring * SQ - 118, y1 = (ring + U.from) * SQ + 74;
      const z = Math.min(view.w / wide, (view.h - top - low) / (y1 - y0)), y = tall ? y1 + low / z - view.h / 2 / z : (y0 + y1) / 2 - (top - low) / 2 / z, k = dt >= 1 ? 1 : DA.damp(3, dt);
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = DA.lerp(this.cam.zoom, z, k); this.cam.x = 0; this.cam.y = DA.lerp(this.cam.y, y, k);
      if (dt >= 1) this.cam.snap(0, y);
    }
    /** Title screen backdrop: rivals gliding about, nobody throwing yet. */
    idle(dt) { this.real += dt; this.on = null; if (this.rivals().length < 2) this.newRound(); for (const b of this.arena.list) { b.px = b.x; b.py = b.y; b.spin = b.me ? 0 : 95; } this.spinAll(dt); this.fx.update(dt); this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = TR.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.plaza(ctx, this, rect);
      A.ring(ctx, this);
      A.barkada(ctx, this, false);
      A.tops(ctx, this, alpha);
      A.barkada(ctx, this, true);
      if (!this.demo) A.thrower(ctx, this);
      this.fx.render(ctx, alpha);
      A.bubble(ctx, this);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) TR.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.TR);
