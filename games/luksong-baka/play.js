/* luksong-baka/play.js - the playing scene: run up, leap, push off the baka, and up it goes. */
(function (DA, LB) {
  'use strict';
  const C = LB.CONFIG, P = C.palette, W = C.words, V = C.vault, S = C.stances, TOP = S.length - 1;
  const KEYS = ['Space', 'Enter', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS', 'ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'];

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, k) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => M.root * Math.pow(2, (n + [0, 0, 5, 7][bar]) / 12);
      if (s % 4 === 0) au.tone({ freq: 170, to: 46, dur: 0.12, type: 'sine', vol: 0.26, at });
      if (s === 4 || s === 12 || (k > 1 && s === 14)) au.noise({ dur: 0.07, vol: 0.16, cutoff: 1700, type: 'bandpass', at });
      if (s % 2 === 0) au.noise({ dur: 0.02, vol: 0.025 + k * 0.01, cutoff: 6500, type: 'highpass', at });
      if (s === 7 && bar % 2) au.tone({ freq: 110, to: 72, dur: 0.1, type: 'sine', vol: 0.2, at }); // a ball bouncing somewhere on the court
      if (M.bass[s] !== null) au.tone({ freq: f(M.bass[s]) / 2, dur: 0.1, type: 'triangle', vol: 0.19, at });
      if (M.lead[s] !== null && (bar % 2 || k > 0)) au.tone({ freq: f(M.lead[s]), dur: 0.08, type: 'square', vol: 0.026 + k * 0.005, at });
    },
  };

  LB.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new LB.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0; this.clock = 0;
      this.dir = 1; // which way this run-up goes; s is the distance along it, 0 at the baka
      this.player = { s: -C.run.from - 60, z: 0, vz: 0, x: 0, y: 0, px: 0, py: 0, squash: 0, skip: 0, spin: 0 };
      this.baka = { rise: 0, dip: 0, hop: 0, down: 0, face: 1 }; // rise: 0 = NAKAYUKO .. 3 = TAYO, and everything between
      this.level = 0; this.top = 0; this.done = 0; this.ikot = 0; this.flashLevel = 0;
      this.lives = C.lives.start; this.score = 0; this.tries = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.streak = 0;
      this.clears = 0; this.perfects = 0; this.daplis = 0; this.pushes = 0; this.faults = 0; this.rises = 0; this.saves = 0;
      this.slowCd = 0; this.marks = [0, 0]; this.markColor = [P.good, P.good];
      this.banner = null; this.big = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5; this.confetti = [];
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.begin();
      this.place(); this.player.px = this.player.x; this.player.py = this.player.y;
      this.frame(1);
      if (!this.demo) { this.say(...W.start, P.yellow, 2.4); this.sign(S[0].name, 1.4); app.audio.playMusic(song); }
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new LB.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `${this.stance()}, ${this.clears} lampas, ${this.lives} lives`; }
    report() { return `top ${this.stance(this.top).padEnd(14)} lampas ${String(this.clears).padStart(2)}  daplis ${String(this.daplis).padStart(2)}  tulak ${String(this.pushes).padStart(2)}  bagsak ${this.faults}  salba ${this.saves}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    stance(i = this.level) { return S[i].name + (i === TOP && this.ikot ? ' +' + this.ikot : ''); }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }

    /** Height of the back (hands) or the top (what to clear) as the baka stands right now. */
    height(key) {
      const r = DA.clamp(this.baka.rise, 0, TOP), i = Math.min(TOP - 1, Math.floor(r));
      return DA.lerp(S[i][key], S[i + 1][key], r - i) + Math.max(0, this.baka.rise - TOP) * C.tiptoe * 3;
    }
    /** Where the rise is heading. */
    aim() { return this.level < TOP ? this.level + (C.creep * this.done) / S[this.level].need : TOP + Math.min(3, this.ikot) / 3; }

    // ---- One run-up -------------------------------------------------------------
    begin() {
      const p = this.player, tight = S[this.level].tight;
      this.state = 'takbo'; this.tries++;
      this.speed = C.run.speed(this.heat) * this.rng.range(1 - C.run.vary, 1 + C.run.vary);
      this.clean = C.clean(this.heat) * tight; this.graze = C.graze(this.heat) * tight; this.reach = C.reach(this.heat);
      this.mark = -V.plant - this.speed * this.reach; // leave the ground here
      const at = this.clock + (this.mark - p.s) / this.speed;
      this.jump = { t: at, state: 0 };
      this.push = { t: at + this.reach, state: 0, auto: this.level === 0 };
      this.spoiled = false; Object.assign(p, { z: 0, vz: 0, skip: 0, spin: 0 }); this.baka.face = this.dir;
    }
    /** The press everybody is waiting for, or null. */
    next() {
      if (this.state === 'takbo') return this.jump;
      return this.state === 'talon' && !this.push.auto && !this.push.state ? this.push : null;
    }

    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new LB.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.cheer = Math.max(0, this.cheer - rdt * 0.7);
      this.flashLevel = Math.max(0, this.flashLevel - rdt * 0.7);
      this.marks = this.marks.map((v) => Math.max(0, v - rdt * 3));
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout();
      for (const c of this.confetti) { c.life -= rdt; c.y += c.vy * rdt; c.x += Math.sin(c.a += rdt * c.w) * 46 * rdt; }
      if (this.confetti.length && this.confetti[0].life <= 0) this.confetti = this.confetti.filter((c) => c.life > 0);
      app.audio.update(this.dead ? 0 : this.level > 2 ? 2 : this.level > 0 ? 1 : 0);

      if (dt > 0) {
        this.clock += dt;
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += C.points.over;
            this.say(...W.dusk, P.pink, 2.6); this.flashScreen(P.orange, 0.6);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
          if (this.bot ? this.bot.act(this) : app.input.pointer.clicked || app.input.pressed(...KEYS)) this.press();
        }
        const b = this.baka;
        b.rise = DA.lerp(b.rise, this.aim(), DA.damp(6, dt));
        b.dip = Math.max(0, b.dip - dt * 5); b.hop = Math.max(0, b.hop - dt * 3); b.down = Math.max(0, b.down - dt);
        this.move(dt);
        this.fx.update(dt);
      }
      this.place();
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new LB.GameOverScene(this)); }
      }
    }
    place() { const p = this.player; p.x = p.s * this.dir; p.y = -p.z; }

    /** One button does it all: at the mark it leaps, on the back it pushes. */
    press() {
      const n = this.next(), p = this.player;
      if (!n) return;
      const off = this.clock - n.t, wide = Math.abs(off) > this.graze, clean = Math.abs(off) <= this.clean;
      if (n === this.jump) {
        if (off < -C.early) { if (!p.skip) { p.skip = 0.001; DA.sfx.tuck(); } return; } // nowhere near: just a skip in his step
        this.lit(0, wide ? P.alert : clean ? P.good : P.yellow);
        if (wide) return this.bagsak(W.early);
        if (!clean) this.spoiled = true;
        return this.leap();
      }
      if (off < -this.graze && this.clock - this.left < 0.1) return; // the same nervous double click
      this.lit(1, wide ? P.alert : clean ? P.good : P.yellow);
      if (wide) return this.bagsak(W.early);
      n.state = 1; if (!clean) this.spoiled = true; // hands may still be a moment away; the push waits for them
    }
    lit(i, color) { this.marks[i] = 1; this.markColor[i] = color; }

    leap() {
      const p = this.player;
      this.jump.state = 1; this.state = 'talon'; this.left = this.clock; p.skip = 0; p.from = p.s; p.squash = 0;
      this.fx.burst(p.s * this.dir, 0, { count: 12, speed: 250, size: 12, life: 0.4, color: '#e6f2ea' });
      DA.sfx.jump({ power: 0.2 + 0.25 * this.level });
    }
    /** Feet height with the hands flat on the back. */
    planted() { return Math.max(10, this.height('back') - 50); }
    /** Hands down, and off he goes. */
    tulak() {
      const p = this.player, r = this.spoiled, x = -4 * this.dir, y = -this.height('back');
      this.push.state = 2; this.pushes++; this.state = 'lukso'; this.baka.dip = 1;
      const over = this.height('top') - 30 + (r ? V.graze : V.over); // feet pass either side, so the seat is what must clear
      p.vz = Math.sqrt(2 * V.gravity * Math.max(20, over - p.z)); this.apex = p.vz / V.gravity; this.air = 0; this.judged = false;
      this.fx.burst(x, y, { count: 16, speed: 300, size: 13, life: 0.42, color: '#fff4dc' });
      this.fx.ring(x, y, { from: 10, to: 74, life: 0.25, color: '#ffffff', width: 8 });
      this.cam.shake(0.12 + 0.04 * this.level);
      DA.sfx.tulak({ power: 0.4 + 0.2 * this.level }); DA.sfx.whoosh();
      if (r && this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.3, 0.5); DA.sfx.delikado(); } // hold your breath
    }

    move(dt) {
      const p = this.player, q = this.push;
      p.squash = Math.max(0, p.squash - dt * 6);
      if (this.state === 'takbo') {
        p.s += this.speed * dt; DA.sfx.steps(this.speed);
        if (p.skip) { p.skip += dt; p.z = Math.max(0, 26 * Math.sin((p.skip / 0.2) * Math.PI)); if (p.skip > 0.2) { p.skip = 0; p.z = 0; } }
        if (this.fx.rng.chance(0.2)) this.fx.emit(p.s * this.dir, -2, -this.dir * 60, -20, 0.35, 10, '#e6f2ea');
        if (this.clock > this.jump.t + this.graze) { this.lit(0, P.alert); this.bagsak(W.late); }
      } else if (this.state === 'talon') { // diving at the back, hands first
        const u = DA.clamp((this.clock - this.left) / Math.max(0.05, q.t - this.left), 0, 1), z = this.planted();
        p.s = u < 1 ? DA.lerp(p.from, -V.plant, u) : p.s + this.speed * 0.12 * dt;
        p.z = z * u + 4 * (18 + z * 0.12) * u * (1 - u);
        if (u >= 1) this.baka.dip = Math.max(this.baka.dip, 0.5);
        if (this.clock >= q.t && (q.auto || q.state)) this.tulak(); else if (this.clock > q.t + this.graze) { this.lit(1, P.alert); this.bagsak(W.weak); }
      } else if (this.state === 'lukso') {
        this.air += dt; p.s += this.speed * V.glide * dt; p.vz -= V.gravity * dt; p.z += p.vz * dt;
        if (!this.judged && this.air >= this.apex * 0.8) this.lampas();
        if (this.fx.rng.chance(0.4)) this.fx.emit(p.s * this.dir, -p.z - 40, 0, 0, 0.3, 8, '#fff6d8');
        if (p.z <= 0) {
          p.z = 0; p.vz = 0; p.squash = 1; this.state = 'labas'; DA.sfx.land();
          this.fx.burst(p.s * this.dir, 0, { count: 12, speed: 240, size: 12, life: 0.4, color: '#e6f2ea' });
        }
      } else if (this.state === 'labas') { // carry on to the far end, then turn round
        p.s = Math.min(C.run.from, p.s + this.speed * 1.1 * dt);
        if (p.s >= C.run.from) { this.state = 'ikot'; this.wait = C.run.turn + (this.hold || 0); this.hold = 0; this.baka.hop = 1; }
      } else if (this.state === 'ikot') { if ((this.wait -= dt) <= 0) { this.dir *= -1; p.s = -C.run.from; this.begin(); } } else if (this.state === 'bagsak') {
        p.vz -= 2300 * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.z === 0 && p.vz < -200) { p.vz *= -0.3; DA.sfx.land(); }
        p.s = DA.lerp(p.s, 120, DA.damp(3, dt)); p.spin += dt;
        if (!this.dead && (this.wait -= dt) <= 0) { p.spin = 0; p.z = 0; this.state = 'labas'; }
      }
    }

    // ---- Over, or down -----------------------------------------------------------
    lampas() {
      const p = this.player, r = this.fx.rng, x = 0, y = -this.height('top'), high = this.level === TOP, was = this.comboMul(), L = S[this.level];
      this.judged = true; this.clears++; this.done++; this.cheer = 1;
      if (this.spoiled) {
        this.daplis++; this.streak = 0;
        this.fx.burst(x, y + 14, { count: 30, speed: 640, size: 8, life: 0.5, color: P.yellow, shape: 'spark' });
        this.fx.ring(x, y + 14, { from: 14, to: 130, life: 0.35, color: '#ffffff', width: 11 });
        this.pop(x, y - 215, W.daplis, { color: P.yellow, size: 8.4, life: 1 });
        this.cam.shake(0.32); this.cam.zoomPunch(0.07);
        DA.sfx.near({ big: true }); DA.sfx.voice('daplis');
      } else {
        this.perfects++; this.combo++; this.streak++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.pop(x, y - 215, this.combo % 2 ? W.clear : W.clean, { color: '#9dffa8', size: high ? 9 : 7.4, life: 0.9 });
        this.fx.burst(p.s * this.dir, -p.z, { count: high ? 26 : 14, speed: 480, size: 9, life: 0.5, color: '#9dffa8', shape: 'spark' });
        if (high) { this.cam.shake(0.22); this.cam.zoomPunch(0.05); this.flashScreen('#eaffea', 0.22); }
        DA.sfx.success({ step: this.level * 2 + Math.min(4, this.combo / 4) }); DA.sfx.voice(this.combo % 2 ? 'lampas' : 'lusot');
      }
      const pts = Math.round((C.points.clear + (this.spoiled ? C.points.daplis : C.points.clean)) * (1 + this.level) * this.comboMul()); this.score += pts;
      this.pop(x, y - 278, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 4, life: 0.9 });
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(x, y - 330, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5, life: 1 }); }
      this.bubble = { who: r.int(0, 5), str: W.count[Math.min(this.done, W.count.length) - 1], life: 1.1, max: 1.1 }; this.bubbleCd = 2; // the barkada counts
      if (this.streak && this.streak % C.lives.everyClean === 0 && this.lives < C.lives.max) { this.lives++; this.saves++; DA.sfx.life(); this.pop(x, y - 380, W.life, { color: '#9dffa8', size: 4.6, life: 1.4 }); }
      if (this.done >= L.need) this.taas(); else DA.sfx.raise({ power: this.baka.rise / TOP });
    }
    /** The baka stands up a little straighter. */
    taas() {
      this.done = 0; this.rises++; this.flashLevel = 1; this.score += C.points.stance * (this.level + 1); this.fx.texts = [];
      if (this.level === TOP) { // already standing: tiptoe
        this.ikot++; this.hold = 0.5;
        this.sign(S[TOP].name + ' x' + (this.ikot + 1), 1.5); this.say(W.again, W.top[this.ikot % W.top.length], P.pink, 1.8);
        this.party(70); this.cam.shake(0.45); this.flashScreen('#ffffff', 0.4); DA.sfx.levelup(); return;
      }
      this.level++; this.top = Math.max(this.top, this.level); const L = S[this.level];
      this.sign(L.name + '!', this.level === TOP ? 2.4 : 1.6); DA.sfx.voice(L.id);
      if (this.level === TOP) { // the one everybody waits for
        this.hold = 1; this.cheer = 1.6;
        this.time.slowmo(0.4, 0.7); this.cam.shake(1); this.cam.zoomPunch(0.16); this.flashScreen('#ffffff', 0.9);
        this.party(170); this.say(L.name + '!', W.top[0], P.pink, 2.6);
        for (const [i, c] of [P.red, P.yellow, P.blue, P.green, P.pink, '#ffffff'].entries()) this.fx.burst((i - 2.5) * 70, -230, { count: 16, speed: 760, size: 13, life: 1.1, color: c });
        this.fx.ring(0, -170, { from: 30, to: 420, life: 0.7, color: P.yellow, width: 18 });
        DA.sfx.fanfare(); return;
      }
      this.hold = L.hint ? 0.9 : 0.5;
      if (L.hint) this.say(...L.hint, P.yellow, 3); else this.say(L.name + '!', W.up, P.orange, 1.8);
      this.flashScreen('#ffffff', 0.35); this.cam.shake(0.45); this.cam.zoomPunch(0.05); this.party(26);
      DA.sfx.levelup();
    }
    party(n) { // confetti, in screen space
      const r = this.fx.rng, v = this.app.view;
      for (let i = 0; i < n; i++) this.confetti.push({ x: r.range(0, v.w), y: r.range(-v.h * 0.45, -10), vy: r.range(260, 480), a: r.range(0, 6), w: r.range(3, 8), s: r.range(9, 17), c: r.pick([P.red, P.yellow, P.blue, P.green, P.pink, '#ffffff']), life: 3.4 });
    }

    /** Clipped the baka: down they both go. */
    bagsak(word) {
      const p = this.player, y = -Math.min(this.height('back'), p.z + 50);
      this.state = 'bagsak'; this.wait = 1.05; this.faults++; this.lives--; this.streak = 0; this.hurt = 1; this.baka.down = 1.2;
      p.vz = 300; p.spin = 0.001; p.skip = 0;
      this.fx.burst(0, y, { count: 30, speed: 620, size: 13, life: 0.6, color: '#fff4dc' }); this.fx.burst(0, y, { count: 16, speed: 800, size: 7, life: 0.4, color: P.red, shape: 'spark' });
      this.fx.ring(0, y, { from: 16, to: 180, life: 0.4, color: P.alert, width: 14 });
      this.fx.texts = [];
      this.pop(0, -this.height('top') - 170, W.fall, { color: P.alert, size: 9.4, life: 1.25 });
      this.pop(0, -this.height('top') - 100, word, { color: '#ffffff', size: 4, life: 1.15 });
      if (this.combo >= C.combo.step) this.pop(0, -this.height('top') - 50, W.comboLost, { color: P.dim, size: 3, life: 1.1 });
      this.combo = 0;
      this.cam.shake(0.85); this.flashScreen(P.red, 0.5);
      DA.sfx.lagapak(); DA.sfx.voice('bagsak');
      if (this.lives <= 0) {
        this.dead = true;
        this.time.hitstop(0.22); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.18);
        this.app.audio.playMusic(null); DA.sfx.fail(); return;
      }
      this.time.hitstop(0.1); this.time.slowmo(0.35, 0.3);
      if (this.lives === 1) this.say(...W.last, P.alert, 1.5);
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const { view } = this.app, room = Math.min(470, view.w / 2 / this.cam.zoom), size = Math.min(o.size, (room * 1.5) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.62), cx = this.camTo();
      y = Math.max(y, this.cam.y - view.h / 2 / this.cam.zoom + (view.h > view.w ? 330 : 120)); // clear of the score
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.6);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y + (t.size + size) * 4.7;
      this.fx.text(DA.clamp(x, cx - lim, cx + lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone on the side yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.4, 4.6);
      this.bubble = { who: r.int(0, 5), str: r.pick(this.level === TOP ? W.top.concat(W.cheer) : W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    /** The big stance name across the court. */
    sign(str, life) { this.big = { str, max: life, at: this.real }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** Where the camera wants to look: the baka always stays in view, with room for the run-up. */
    camTo() { const tall = this.app.view.h > this.app.view.w, side = this.state === 'takbo' || this.state === 'talon' ? -1 : 1; return this.demo ? 0 : side * this.dir * (tall ? 150 : 60); }
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, z = tall ? view.w / 740 : Math.min(view.w / 1000, (view.h - 170) / 520), ground = tall ? view.h * 0.7 : view.h - 142;
      const y = -(ground - view.h / 2) / z, x = this.camTo(), k = dt >= 1 ? 1 : DA.damp(3.4, dt);
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = z; this.cam.x = DA.lerp(this.cam.x, x, k); this.cam.y = y;
      if (dt >= 1) this.cam.snap(x, y);
    }
    /** Title screen backdrop: nobody jumps yet. */
    idle(dt) { this.real += dt; this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = LB.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.barkada(ctx, this);
      if (!this.demo) {
        A.ground(ctx, this, alpha);
        A.baka(ctx, this);
        A.runner(ctx, this, alpha);
      }
      A.props(ctx, this);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      if (!this.demo) A.cue(ctx, this);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) LB.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.LB);
