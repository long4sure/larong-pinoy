/* luksong-tinik/play.js - the playing scene: run-up, jump, and the tinik that keeps rising. */
(function (DA, LT) {
  'use strict';
  const C = LT.CONFIG, P = C.palette, W = C.words, J = C.jump, N = C.tinik, KEYS = ['Space', 'Enter', 'ArrowUp', 'KeyW'];

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 5, 0, 7][bar]) / 12);
      if (S.bass[s] !== null) au.tone({ freq: f(S.bass[s]) / 2, dur: 0.12, type: 'triangle', vol: 0.2, at });
      if (s % 8 === 0 || s === 6) au.tone({ freq: 150, to: 50, dur: 0.1, type: 'sine', vol: 0.22, at });
      if (s % 8 === 4) au.noise({ dur: 0.06, vol: 0.12, cutoff: 1900, type: 'bandpass', at }); // hand claps
      if (s % 2 === 1) au.noise({ dur: 0.02, vol: 0.025 + intensity * 0.01, cutoff: 6000, type: 'highpass', at });
      if (S.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(S.lead[s]) * 2, dur: 0.09, type: 'square', vol: 0.02 + intensity * 0.004, at });
    },
  };

  LT.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new LT.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0;
      this.dir = 1; // which way this run-up goes; s is the distance along it, 0 at the tinik
      this.player = { s: -C.run.from - 60, z: 0, vz: 0, x: 0, y: 0, px: 0, py: 0, tuckAt: 0, charge: 0, held: false, spin: 0, squash: 0 };
      this.level = 0; this.h = this.shown = N.start; this.stage = 0; this.sway = 0; this.half = N.half(0); this.speed = C.run.speed(0); this.pulse = 0; this.drop = 0;
      this.lives = C.lives.start; this.score = 0; this.tries = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.clean = 0; this.best = 0;
      this.clears = 0; this.daplis = 0; this.tucks = 0; this.faults = 0;
      this.slowCd = 0; this.ahead = 99; this.low = 99; this.btn = { down: false, was: false, armed: false };
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5;
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.state = 'land'; this.wait = 0; this.begin();
      this.say(...W.start, P.yellow, 2.4);
      this.place(); this.player.px = this.player.x; this.player.py = this.player.y;
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { this.btn.down = this.btn.armed = false; if (!this.bot && !this.dead) this.app.scenes.push(new LT.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `jump ${this.tries}, ${this.cm()} cm, ${this.lives} lives`; }
    report() { return `jumps ${String(this.tries).padStart(2)}  height ${String(this.cm(this.best)).padStart(3)}cm  daplis ${this.daplis}  tucks ${this.tucks}  faults ${this.faults}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    cm(h = this.h) { return Math.round(h * C.cm); }
    /** Top of the tinik `ahead` seconds from now (the hands bob late in the game). */
    top(ahead = 0) { return this.shown + this.sway * Math.sin((this.t + ahead) * N.swayRate); }
    /** Bar level after holding for t seconds: fills, stays full, then your legs tire. */
    power(t) { return t < J.charge ? t / J.charge : DA.lerp(1, J.weak, DA.clamp((t - J.charge - J.keep) / J.tire, 0, 1)); }
    lift(age) { return age <= 0 || age >= C.tuck.time ? 0 : C.tuck.lift * Math.pow(Math.sin((age / C.tuck.time) * Math.PI), 0.5); }
    /** Ground you can leave from at full power and still clear: [centre, half width]; `extra` = with a tiklop. */
    zone(extra = 0) {
      const spare = (J.high * J.high) / (2 * J.gravity) + extra - this.h - this.sway - 4;
      return [-(this.speed * J.high) / J.gravity, spare <= 0 ? 0 : Math.max(0, this.speed * Math.sqrt((2 * spare) / J.gravity) - this.half)];
    }

    // ---- One run-up -------------------------------------------------------------
    begin() {
      const p = this.player;
      this.state = 'run'; this.tries++;
      this.speed = C.run.speed(this.heat) * this.rng.range(0.96, 1.04); this.half = N.half(this.heat);
      const was = this.sway; this.sway = N.sway(this.heat);
      if (was < 0.5 && this.sway >= 0.5) this.say(...W.sway, P.alert, 1.4);
      Object.assign(p, { z: 0, vz: 0, tuckAt: 0, charge: 0, held: false, spin: 0 });
      this.low = this.ahead = 99; this.pow = 0; this.hinted = false;
      if (this.btn.armed && this.btn.down) p.held = true; // pressed while still turning round
      this.btn.armed = false;
    }

    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new LT.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.pulse = Math.max(0, this.pulse - rdt * 2);
      this.drop = Math.max(0, this.drop - rdt * 1.1);
      this.cheer = Math.max(0, this.cheer - rdt * 0.6);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout();
      app.audio.update(this.dead ? 0 : this.t > 120 ? 2 : this.t > 40 ? 1 : 0);

      if (!this.dead) this.listen();
      if (dt > 0) {
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += 5000;
            this.say(...W.dusk, P.pink, 2.6); this.flashScreen(P.orange, 0.7); this.cam.shake(0.4);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
        }
        this.shown = DA.lerp(this.shown, this.h, DA.damp(7, dt));
        this.move(dt);
        this.fx.update(dt);
      }
      this.place();
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new LT.GameOverScene(this)); }
      }
    }
    place() { const p = this.player; p.x = p.s * this.dir; p.y = -p.z; }

    /** One button does it all: hold, let go, and press again in the air. */
    listen() {
      const i = this.app.input, b = this.btn;
      if (i.pointer.clicked) b.touch = true;
      if (!i.pointer.down) b.touch = false; // the click that chose a menu item does not count
      const down = this.bot ? this.bot.hold(this) : b.touch || i.held(...KEYS), hit = this.bot ? down && !b.was : i.pointer.clicked || i.pressed(...KEYS), p = this.player;
      b.was = b.down = down;
      if (hit) {
        if (this.state === 'run') { p.held = true; p.charge = 0; } else if (this.state === 'air') this.tiklop(); else b.armed = true;
        if (this.state === 'run' && !down) this.leap(); // a tap shorter than one frame
      }
      if (this.state === 'run' && p.held && !down) this.leap();
    }
    leap() {
      const p = this.player;
      if (this.state !== 'run') return;
      this.pow = this.power(p.charge);
      this.state = 'air'; p.held = false; p.vz = DA.lerp(J.low, J.high, this.pow); p.from = p.s; this.low = 99; this.judged = false;
      this.ahead = this.predict(); this.suspense = false;
      this.fx.burst(p.s * this.dir, 0, { count: 14, speed: 260, size: 13, life: 0.45, color: '#efe6d2' });
      DA.sfx.jump({ power: this.pow });
    }
    tiklop() {
      const p = this.player;
      if (p.tuckAt) return;
      p.tuckAt = 0.0001; this.tucks++; this.ahead = this.predict();
      this.pop(p.s * this.dir, -p.z - 190, W.tuck, { color: '#bfe8ff', size: 3.8, life: 0.6 });
      DA.sfx.tuck();
    }
    /** The smallest gap between feet and tinik if nothing changes. Colours the shadow. */
    predict() {
      const p = this.player, dt = 1 / 120; let { s, z, vz } = p, age = p.tuckAt, low = 99;
      for (let t = 0; t < 1.6 && s < this.half; t += dt) {
        s += this.speed * dt; vz -= J.gravity * dt; z += vz * dt; if (age) age += dt;
        if (z <= 0 && vz < 0) return s < -this.half ? -99 : Math.min(low, -this.top(t));
        if (s > -this.half) low = Math.min(low, z + this.lift(age) - this.top(t));
      }
      return Math.min(low, this.low);
    }

    move(dt) {
      const p = this.player;
      if (this.state === 'run') {
        p.s += this.speed * dt;
        DA.sfx.steps(this.speed);
        if (p.held) {
          const was = p.charge; p.charge += dt;
          if (was < J.charge && p.charge >= J.charge) DA.sfx.ready();
          else DA.sfx.charge({ power: this.power(p.charge) });
        }
        if (this.fx.rng.chance(0.2)) this.fx.emit(p.s * this.dir, -2, -this.dir * 60, -20, 0.35, 10, '#f2ead8');
        if (p.s > -this.half - 8) this.sablay(W.late); // ran straight into it
      } else if (this.state === 'air') {
        p.s += this.speed * dt; p.vz -= J.gravity * dt; p.z += p.vz * dt;
        if (p.tuckAt) p.tuckAt += dt;
        if (this.fx.rng.chance(0.5)) this.fx.emit(p.s * this.dir, -p.z - 30, 0, 0, 0.3, 8, '#fff6d8');
        if (Math.abs(p.s) < this.half) {
          const gap = p.z + this.lift(p.tuckAt) - this.top();
          this.low = Math.min(this.low, gap);
          if (gap < N.graze[0]) return this.sablay(W.huli);
        }
        // Too close to call: time stretches while everyone holds their breath
        if (!this.suspense && p.s > -this.half - 62 && p.s < 0) { this.suspense = true; if (this.ahead > N.graze[0] - 12 && this.ahead < N.graze[1] + 2 && this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.3, 0.42); } }
        if (!this.judged && p.s >= this.half) this.lagpas();
        if (p.z <= 0) {
          p.z = 0; p.vz = 0; p.squash = 1;
          this.fx.burst(p.s * this.dir, 0, { count: 12, speed: 230, size: 12, life: 0.4, color: '#efe6d2' }); DA.sfx.land();
          if (p.s < -this.half) { this.state = 'run'; p.charge = 0; p.held = false; this.pop(p.s * this.dir, -180, W.early, { color: '#ffffff', size: 4.6, life: 0.8 }); } else this.state = 'land'; // came down too soon: still running at it
        }
      } else if (this.state === 'land') { // carry on to the far end, then turn round
        p.s = Math.min(C.run.from, p.s + this.speed * 1.05 * dt);
        if (p.s >= C.run.from) { this.state = 'turn'; this.wait = C.run.turn; }
      } else if (this.state === 'turn') { if ((this.wait -= dt) <= 0) { this.dir *= -1; p.s = -C.run.from; this.begin(); } } else if (this.state === 'fall') {
        p.s = DA.lerp(p.s, 150, DA.damp(3.2, dt)); p.vz -= J.gravity * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.z === 0 && p.vz < -200) p.vz *= -0.35;
        p.spin += dt * 9 * Math.min(1, Math.max(0, this.wait - 0.35) * 3);
        if (!this.dead && (this.wait -= dt) <= 0) { p.spin = 0; p.z = 0; this.state = 'land'; }
      }
      p.squash = Math.max(0, p.squash - dt * 6);
    }

    // ---- Clear or clip -----------------------------------------------------------
    lagpas() {
      const p = this.player, r = this.fx.rng, near = this.low < N.graze[1], x = p.s * this.dir, y = -p.z, was = this.comboMul();
      this.judged = true; this.clears++; this.clean++; this.best = Math.max(this.best, this.h);
      this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const pts = Math.round((C.points.clear + this.h + (near ? C.points.daplis : this.low > 45 ? C.points.high : 0)) * this.comboMul()); this.score += pts;
      this.cheer = 1;
      if (near) {
        this.daplis++;
        this.fx.burst(0, -this.top(), { count: 34, speed: 700, size: 8, life: 0.5, color: P.yellow, shape: 'spark' }); this.fx.burst(0, -this.top(), { count: 12, speed: 320, size: 9, life: 0.4, color: '#ffffff' });
        this.fx.ring(0, -this.top(), { from: 14, to: 130, life: 0.35, color: '#ffffff', width: 11 });
        this.pop(0, -this.top() - 262, W.daplis, { color: P.yellow, size: 8.4, life: 1 });
        this.cam.shake(0.34); this.cam.zoomPunch(0.08); this.pulse = 1;
        DA.sfx.near({ big: true }); DA.sfx.voice('daplis');
      } else {
        const big = this.h > 170;
        this.pop(0, -this.top() - 262, r.pick(W.clear), { color: big ? '#9dffa8' : '#ffffff', size: big ? 8 : 6.4, life: 0.95 });
        this.fx.burst(x, y, { count: big ? 24 : 12, speed: 460, size: 9, life: 0.5, color: '#9dffa8', shape: 'spark' });
        if (big) { this.cam.shake(0.3); this.cam.zoomPunch(0.05); }
      }
      this.pop(0, -this.top() - 206, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.8, life: 0.95 });
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, -this.top() - 324, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5, life: 1 }); }
      DA.sfx.success({ step: this.level / 4 });
      if (this.clean % C.lives.everyClean === 0 && this.lives < C.lives.max) { this.lives++; DA.sfx.life(); this.pop(x, y - 60, W.life, { color: '#9dffa8', size: 4.5, life: 1.4 }); }
      this.taller();
    }
    /** Hand over hand: the tinik goes up. */
    taller() {
      this.level++; this.h = N.start + N.rise * (1 - Math.exp(-this.level / N.slow));
      let k = 0; C.stages.forEach((s, i) => { if (this.h >= s.from) k = i; });
      if (k > this.stage) {
        this.stage = k; const high = k >= 3;
        this.say(high ? W.high : W.up, C.stages[k].name, high ? P.orange : P.yellow, 1.7);
        if (high) { DA.sfx.levelup(); this.pop(0, -this.h - 390, W.great, { color: P.pink, size: 7, life: 1.3 }); this.flashScreen('#ffffff', 0.3); this.cam.shake(0.45); for (const c of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(0, -this.h - 60, { count: 9, speed: 560, size: 12, life: 0.9, color: c }); }
      }
      DA.sfx.raise({ power: Math.min(1, this.h / 300) });
    }
    sablay(word) {
      const p = this.player, au = this.app.audio, y = -Math.min(this.top(), p.z + 40);
      this.judged = true; this.faults++; this.lives--; this.clean = 0; this.hurt = 1; this.drop = 1; p.held = false; p.tuckAt = 0;
      this.fx.burst(0, y, { count: 32, speed: 620, size: 12, life: 0.6, color: P.red }); this.fx.burst(0, y, { count: 16, speed: 800, size: 7, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.fx.ring(0, y, { from: 16, to: 180, life: 0.4, color: P.alert, width: 14 });
      this.pop(0, -this.top() - 170, W.huli, { color: P.alert, size: 9, life: 1.25 });
      if (word !== W.huli) this.pop(0, -this.top() - 100, word, { color: '#ffffff', size: 3.8, life: 1.1 }); else if (this.combo >= C.combo.step) this.pop(0, -this.top() - 100, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0;
      this.cam.shake(0.85); this.flashScreen(P.red, 0.5);
      DA.sfx.tag(); DA.sfx.voice('sablay');
      this.state = 'fall'; this.wait = 1.15; p.vz = 260; p.spin = 0.001;
      if (this.lives <= 0) {
        this.dead = true;
        this.time.hitstop(0.22); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.18);
        au.playMusic(null); DA.sfx.fail();
        return;
      }
      this.time.hitstop(0.1); this.time.slowmo(0.35, 0.3);
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const { view } = this.app, room = Math.min(470, view.w / 2 / this.cam.zoom), size = Math.min(o.size, (room * 1.5) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.62), cx = this.camTo();
      y = Math.max(y, this.cam.y - view.h / 2 / this.cam.zoom + (view.h > view.w ? 270 : 185)); // clear of the score
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.6);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y + (t.size + size) * 4.7;
      this.fx.text(DA.clamp(x, cx - lim, cx + lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone by the wall yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.2, 4.5);
      this.bubble = { who: r.int(0, 5), str: r.pick(W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** Where the camera wants to look: the tinik always stays in view, with room for the run-up. */
    camTo() { const tall = this.app.view.h > this.app.view.w, side = this.state === 'run' || (this.state === 'air' && this.player.s < 40) ? -1 : 1; return side * this.dir * (tall ? 190 : 70); }
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, z = tall ? view.w / 760 : Math.min(view.w / 1000, (view.h - 170) / 500), ground = tall ? view.h * 0.74 : view.h - 84;
      const y = -(ground - view.h / 2) / z, x = this.camTo(), k = dt >= 1 ? 1 : DA.damp(3.4, dt);
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = z; this.cam.x = DA.lerp(this.cam.x, x, k); this.cam.y = y;
      if (dt >= 1) this.cam.snap(x, y);
    }
    /** Title screen backdrop: nobody jumps yet. */
    idle(dt) { this.real += dt; this.cam.px = this.cam.x; this.cam.py = this.cam.y; this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = LT.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.barkada(ctx, this);
      if (!this.demo) A.ground(ctx, this, alpha);
      if (!this.demo) {
        A.tinik(ctx, this, false);
        A.runner(ctx, this, alpha);
        A.tinik(ctx, this, true); // the nearer of the two players, in front of the jumper
      }
      A.props(ctx, this);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      if (!this.demo) A.bar(ctx, this, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) LT.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.LT);
