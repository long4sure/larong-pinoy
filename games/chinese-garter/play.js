/* chinese-garter/play.js - the playing scene: beats, hops, hooks, and the garter that goes up. */
(function (DA, CG) {
  'use strict';
  const C = CG.CONFIG, P = C.palette, W = C.words, G = C.garter, TOP = C.levels.length - 1;
  const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], ANY = ['Space', 'Enter', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'];

  /** One 16th note of the street band. `at` is the exact moment, so it always sits on the beat. */
  const tugtog = (au, i, at, k) => {
    const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 5, 7, 0][bar]) / 12);
    if (s % 4 === 0) au.tone({ freq: 160, to: 48, dur: 0.11, type: 'sine', vol: 0.3, at });
    if (s % 8 === 4) { au.noise({ dur: 0.07, vol: 0.2, cutoff: 1800, type: 'bandpass', at }); au.noise({ dur: 0.05, vol: 0.12, cutoff: 2500, type: 'bandpass', at: at + 0.012 }); } // palakpak
    if (s % 2 === 0) au.noise({ dur: 0.02, vol: 0.03 + k * 0.012, cutoff: 6500, type: 'highpass', at });
    if (S.bass[s] !== null) au.tone({ freq: f(S.bass[s]) / 2, dur: 0.13, type: 'triangle', vol: 0.2, at });
    if (S.lead[s] !== null && (bar % 2 || k > 0)) au.tone({ freq: f(S.lead[s]), dur: 0.09, type: 'square', vol: 0.028 + k * 0.006, at });
    if (k > 1 && s % 4 === 2) au.tone({ freq: f(19), dur: 0.05, type: 'square', vol: 0.02, at });
  };

  CG.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new CG.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0;
      this.clock = 0; this.beat = C.beat(0); this.tick = 0; this.nextTick = 0.1; this.bounce = 0; // the beat
      this.level = 0; this.top = 0; this.ikot = 0; this.done = 0; this.shown = C.levels[0].h; this.flashLevel = 0;
      this.notes = []; this.state = 'pahinga'; this.wait = 1.1; this.hook = null; this.hits = [];
      this.clean = C.clean(0); this.graze = C.graze(0); this.approach = C.approach(0);
      this.player = { x: 0, z: 0, px: 0, py: 0, y: 0, side: 1, face: 1, squash: 0, jump: null, hop: 0, spin: 0 };
      this.twang = { a: 0, t: 0 }; this.pull = { x: 0, h: 0, k: 0, on: false };
      this.lives = C.lives.start; this.score = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.streak = 0;
      this.beats = 0; this.lusots = 0; this.perfects = 0; this.daplis = 0; this.kawits = 0; this.snags = 0; this.rises = 0; this.saves = 0;
      this.slowCd = 0; this.b = { touch: false };
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0; this.ring = 0; this.ringColor = P.good;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5; this.confetti = [];
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.zoom = 1; this.place(); this.player.px = this.player.x; this.player.py = this.player.y; this.frame(1);
      if (!this.demo) { this.say(...W.start, P.yellow, 2.6); this.sign(C.levels[0].name, 1.4); }
    }
    exit() {}
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new CG.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `${C.levels[this.level].name}${this.ikot ? ' +' + this.ikot : ''}, ${this.lusots} lusot, ${this.lives} lives`; }
    report() { return `top ${(C.levels[this.top].name + (this.ikot ? '+' + this.ikot : '')).padEnd(12)} lusot ${String(this.lusots).padStart(2)}  beats ${String(this.beats).padStart(3)}  daplis ${String(this.daplis).padStart(2)}  kawit ${String(this.kawits).padStart(2)}  sabit ${this.snags}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }

    /** Height of the garter at u = -1 (left holder) .. 1 (right holder), with every wobble in it. */
    garter(u) {
      const T = this.twang, p = this.pull, bow = 1 - u * u;
      let h = this.shown + G.sway(this.level) * Math.sin(this.clock * G.swayRate) * bow;
      if (T.a > 0.3) h += T.a * bow * Math.cos(T.t * 44) + T.a * 0.3 * Math.sin(u * Math.PI * 2) * Math.sin(T.t * 61);
      if (p.k > 0.01) { const x = p.x / G.half; h += (p.h - h) * p.k * (u < x ? (u + 1) / (x + 1) : (1 - u) / (1 - x)); }
      return h;
    }
    pluck(power) { this.twang.a = Math.max(this.twang.a, 52 * power); this.twang.t = 0; DA.sfx.twang({ power, step: this.level }); }

    // ---- The beat ---------------------------------------------------------------
    /** The first beat nobody has pressed yet. */
    next() { return this.notes.find((n) => n.state === 0); }
    onBeat(at) { // `at` = the moment of this beat
      this.bounce = 1;
      if (this.state !== 'pahinga' || this.dead || this.wait > 0) return;
      this.beat = C.beat(this.heat); this.clean = C.clean(this.heat); this.graze = C.graze(this.heat); this.approach = C.approach(this.heat);
      this.pattern(at + C.lead * this.beat);
    }
    pattern(from) {
      const r = this.rng, all = C.levels[this.level].patterns, flip = r.chance(0.5), turn = { L: -1, R: 1, T: 0, K: 0 };
      let s = r.pick(all); if (s === this.lastPattern) s = r.pick(all);
      if (this.fresh) { this.fresh = false; s = all[0]; } // a new level always opens with its own trick
      this.lastPattern = s; this.notes = []; this.spoiled = false;
      for (let i = 0; i < s.length; i++) {
        const c = s[i], t = from + (i * this.beat) / 2;
        if (c === '=') { this.notes[this.notes.length - 1].end = t; continue; }
        if (c === '.') continue;
        this.notes.push({ kind: c === 'L' || c === 'R' ? 'G' : c, side: turn[c] * (flip ? -1 : 1), t, end: 0, state: 0 });
      }
      this.state = 'laro';
    }

    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new CG.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.ring = Math.max(0, this.ring - rdt * 4);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.cheer = Math.max(0, this.cheer - rdt * 0.6);
      this.flashLevel = Math.max(0, this.flashLevel - rdt * 0.7);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout();
      for (const c of this.confetti) { c.life -= rdt; c.y += c.vy * rdt; c.x += Math.sin(c.a += rdt * c.w) * 46 * rdt; }
      if (this.confetti.length && this.confetti[0].life <= 0) this.confetti = this.confetti.filter((c) => c.life > 0);

      if (dt > 0) {
        this.clock += dt;
        while (this.nextTick <= this.clock + dt) { // schedule a frame early, at the exact moment
          const au = app.audio;
          if (!this.dead && au.ctx && !au.muted && au.ctx.state === 'running') { au.bus = au.musicBus; tugtog(au, this.tick, au.ctx.currentTime + Math.max(0, this.nextTick - this.clock) / (dt / rdt), this.level > 3 ? 2 : this.level > 1 ? 1 : 0); au.bus = au.master; }
          if (this.tick % 4 === 0) this.onBeat(this.nextTick);
          this.tick++; this.nextTick += this.beat / 4;
        }
        this.bounce = Math.max(0, this.bounce - dt / this.beat);
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t); this.wait -= dt;
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += C.points.over;
            this.say(...W.dusk, P.pink, 2.6); this.flashScreen(P.orange, 0.6);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
          this.listen();
          this.judge();
        }
        const tw = this.twang; tw.t += dt; tw.a *= Math.exp(-4.2 * dt);
        this.pull.k = DA.lerp(this.pull.k, this.pull.on ? 1 : 0, DA.damp(this.pull.on ? 16 : 60, dt));
        this.shown = DA.lerp(this.shown, C.levels[this.level].h, DA.damp(4.5, dt));
        this.move(dt);
        this.fx.update(dt);
      }
      this.place();
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new CG.GameOverScene(this)); }
      }
    }
    place() { this.player.y = -this.player.z; }

    /** Keyboard, mouse, finger or bot, all turned into "press this side" and "let go". */
    listen() {
      const i = this.app.input, b = this.b;
      if (this.bot) { const a = this.bot.act(this); if (a) { if (a.up) this.letGo(); else this.press(a.down, false); } return; }
      if (i.pointer.clicked) { b.touch = true; this.press(i.pointer.x < this.app.view.w / 2 ? -1 : 1, true); }
      if (!i.pointer.down) b.touch = false;
      if (i.pressed(...LEFT)) this.press(-1); if (i.pressed(...RIGHT)) this.press(1); if (i.pressed(...ANY)) this.press(0);
      if (this.hook && !b.touch && !i.held(...LEFT, ...RIGHT, ...ANY)) this.letGo();
    }
    press(side) {
      const n = this.next(), now = this.clock;
      if (this.state === 'sabit' || this.hook) return;
      if (!n || n.t - now > C.early) { if (!this.player.jump && !this.player.hop) { this.player.hop = 0.001; DA.sfx.tuck(); } return; } // nothing near: just a little hop
      const off = Math.abs(now - n.t);
      if (off > this.graze) return this.sabit(W.early, n);
      if (n.side && side !== n.side) return this.sabit(W.wrong, n);
      this.hit(n, off <= this.clean);
    }
    /** Beats that went by, and hooks held too long. */
    judge() {
      if (this.state !== 'laro') return;
      const n = this.next(), k = this.hook;
      if (k && this.clock > k.end + this.graze * C.release) this.letGo();
      if (n && this.clock > n.t + this.graze) this.sabit(W.late, n);
    }

    hit(n, clean) {
      const p = this.player, i = this.notes.indexOf(n), after = this.notes[i + 1];
      this.count(n, clean);
      if (n.kind === 'K') {
        n.state = 2; this.hook = n; this.kawits++; p.jump = null; p.z = 0; p.face = p.x > 10 ? -1 : p.x < -10 ? 1 : p.face; n.clean = clean;
        const low = this.shown < 126; // stamp on a low garter, hook a high one
        this.reach = p.face * (low ? 60 : 66); this.pull.on = true; this.pull.x = p.x + this.reach; this.pull.h = low ? 14 : 92;
        this.pop(p.x, -this.shown - 190, W.kawit, { color: '#ffd0e4', size: 5, life: 0.7 });
        DA.sfx.unat({ power: this.level / TOP }); DA.sfx.twang({ power: 0.3, step: this.level });
        return;
      }
      n.state = 1;
      this.leap(n.side, clean, after ? after.t - this.clock : 9, !after);
    }
    letGo() {
      const n = this.hook, off = this.clock - n.end, p = this.player, i = this.notes.indexOf(n), after = this.notes[i + 1];
      if (off < -this.graze * C.release) { this.hook = null; this.pull.on = false; return this.sabit(W.letgo, n); }
      const clean = Math.abs(off) <= this.clean * C.release;
      this.hook = null; n.state = 1; this.pull.on = false;
      this.count(n, clean, C.points.kawit); this.pluck(1); this.cam.shake(0.16);
      this.fx.burst(this.pull.x, -this.pull.h, { count: 16, speed: 520, size: 8, life: 0.4, color: P.garter, shape: 'spark' });
      this.leap(0, clean, after ? after.t - this.clock : 9, !after);
    }
    /** Points and combo for one beat. */
    count(n, clean, pts = C.points.beat) {
      const was = this.comboMul(), x = this.player.x;
      this.beats++; this.ring = 1; this.ringColor = clean ? P.good : P.yellow;
      this.hits.push({ kind: n.kind, side: n.side, clean, age: this.real }); if (this.hits.length > 6) this.hits.shift();
      if (clean) { this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo); } else { this.spoiled = true; pts = C.points.daplis; }
      this.score += Math.round(pts * (1 + this.level * 0.5) * this.comboMul());
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(x, -this.shown - 250, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5, life: 0.9 }); }
      if (clean) DA.sfx.coin({ step: Math.min(9, this.notes.indexOf(n) + this.level) });
    }

    // ---- Hopping over ---------------------------------------------------------------
    leap(side, clean, gap, last) {
      const p = this.player, big = last && this.level > 2;
      p.squash = 0; p.hop = 0; if (side) p.face = side;
      p.jump = { u: 0, dur: DA.clamp(gap * 0.94, 0.19, C.jump.air), x0: p.x, x1: side ? side * C.jump.side : last ? 0 : p.x * 0.4, from: p.side, top: this.shown + (clean ? C.jump.over + (big ? 26 : 0) : C.jump.graze), side, clean, last, flip: big && gap > 0.4, over: false };
      this.fx.burst(p.x, p.side * 26, { count: 7, speed: 210, size: 11, life: 0.35, color: '#efe6d2' });
      DA.sfx.jump({ power: 0.25 + 0.75 * (this.level / TOP) });
    }
    move(dt) {
      const p = this.player, j = p.jump;
      p.squash = Math.max(0, p.squash - dt * 6);
      if (p.hop) { p.hop += dt; p.z = Math.max(0, 34 * Math.sin((p.hop / 0.22) * Math.PI)); if (p.hop > 0.22) { p.hop = 0; p.z = 0; } }
      if (this.state === 'sabit') return this.tangled(dt);
      if (this.hook) { p.x = DA.lerp(p.x, p.x * 0.98, dt); this.pull.x = p.x + this.reach; if (this.fx.rng.chance(0.3)) this.fx.emit(this.pull.x, -this.pull.h, this.fx.rng.range(-90, 90), -60, 0.3, 7, P.garter); return; }
      if (!j) return;
      j.u += dt / j.dur; const u = Math.min(1, j.u);
      p.x = DA.lerp(j.x0, j.x1, u); p.z = 4 * j.top * u * (1 - u);
      if (!j.over && u >= 0.5) { // right above the garter
        j.over = true; p.side = -j.from;
        if (!j.clean) this.grazed(); else { this.twang.a = Math.max(this.twang.a, 5); this.twang.t = 0; }
      }
      if (u >= 1) {
        p.z = 0; p.squash = 1; p.jump = null; DA.sfx.land();
        this.fx.burst(p.x, p.side * 26, { count: 8, speed: 200, size: 11, life: 0.35, color: '#efe6d2' });
      }
      if (j.last && u >= 0.86) { j.last = false; this.lusot(); } // once: the next pattern may already be starting
    }
    grazed() {
      const x = this.player.x, y = -this.shown;
      this.daplis++; this.pluck(0.55);
      this.fx.burst(x, y, { count: 22, speed: 560, size: 8, life: 0.5, color: P.yellow, shape: 'spark' });
      this.fx.ring(x, y, { from: 14, to: 120, life: 0.35, color: '#ffffff', width: 10 });
      this.pop(x, y - 190, W.daplis, { color: P.yellow, size: 7.6, life: 0.9 });
      this.cam.shake(0.26); this.cam.zoomPunch(0.06);
      DA.sfx.near({ big: true }); DA.sfx.voice('daplis');
      const n = this.next(); // hold your breath, unless the next beat is already here
      if (this.slowCd <= 0 && (!n || n.t - this.clock > 0.3)) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.28, 0.4); DA.sfx.delikado(); }
    }

    /** The whole pattern, clean over. */
    lusot() {
      const r = this.fx.rng, perfect = !this.spoiled, L = C.levels[this.level], high = this.level === TOP, x = 0, y = -this.shown;
      this.state = 'pahinga'; this.wait = 0.05; this.notes = [];
      this.lusots++; this.done++; this.streak++; this.cheer = 1;
      const pts = Math.round((C.points.clear * (1 + this.level) + (perfect ? C.points.perfect : 0)) * this.comboMul()); this.score += pts;
      if (perfect) this.perfects++;
      this.pop(x, y - 176, W.clear, { color: '#9dffa8', size: high ? 9.5 : 8, life: 0.9 });
      this.pop(x, y - 120, (perfect ? W.perfect + ' ' : '') + '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.6, life: 0.9 });
      this.fx.burst(this.player.x, y, { count: high ? 26 : 16, speed: 520, size: 9, life: 0.5, color: '#9dffa8', shape: 'spark' });
      this.flashScreen('#eaffea', high ? 0.3 : 0.18); this.cam.zoomPunch(high ? 0.05 : 0.03); if (high) this.cam.shake(0.22);
      DA.sfx.success({ step: this.level * 2 }); DA.sfx.voice('lusot');
      this.bubble = { who: r.int(0, 5), str: W.count[Math.min(this.done, W.count.length) - 1], life: 1, max: 1 }; this.bubbleCd = 1.6; // the barkada counts
      if (this.streak % C.lives.everyClean === 0 && this.lives < C.lives.max) { this.lives++; this.saves++; DA.sfx.life(); this.pop(x, y - 300, W.life, { color: '#9dffa8', size: 4.6, life: 1.4 }); }
      if (this.done >= L.need) this.rise();
    }
    /** Up goes the garter. */
    rise() {
      this.done = 0; this.rises++; this.state = 'pahinga'; this.fresh = true; this.flashLevel = 1; this.fx.texts = [];
      this.score += C.points.level * (this.level + 1);
      if (this.level === TOP) { // already overhead: once more around
        this.ikot++; this.wait = 1.1;
        this.sign(W.again, 1.5); this.say(C.levels[TOP].name + ' x' + (this.ikot + 1), W.top[this.ikot % W.top.length], P.pink, 1.8);
        this.party(70); DA.sfx.levelup(); this.cam.shake(0.45); this.flashScreen('#ffffff', 0.4); return;
      }
      this.level++; this.top = Math.max(this.top, this.level); const L = C.levels[this.level];
      this.sign(L.name + '!', this.level === TOP ? 2.4 : 1.5); DA.sfx.voice(L.id);
      if (this.level === TOP) { // the one everybody waits for
        this.wait = 2; this.cheer = 1.6;
        this.time.slowmo(0.4, 0.7); this.cam.shake(1); this.cam.zoomPunch(0.16); this.flashScreen('#ffffff', 0.9);
        this.party(170); this.say(L.name, W.top[1], P.pink, 2.4);
        for (const [i, c] of [P.red, P.yellow, P.blue, P.green, P.pink, '#ffffff'].entries()) this.fx.burst((i - 2.5) * 70, -230, { count: 16, speed: 760, size: 13, life: 1.1, color: c });
        this.fx.ring(0, -200, { from: 30, to: 420, life: 0.7, color: P.yellow, width: 18 });
        DA.sfx.fanfare(); return;
      }
      this.wait = L.hint ? 1.7 : 1.1;
      if (L.hint) this.say(...L.hint, P.yellow, 2.6); else this.say(W.up, L.name, P.orange, 1.7);
      this.flashScreen('#ffffff', 0.35); this.cam.shake(0.45); this.cam.zoomPunch(0.05); this.party(24);
      DA.sfx.levelup();
    }
    party(n) { // confetti, in screen space
      const r = this.fx.rng, v = this.app.view;
      for (let i = 0; i < n; i++) this.confetti.push({ x: r.range(0, v.w), y: r.range(-v.h * 0.45, -10), vy: r.range(260, 480), a: r.range(0, 6), w: r.range(3, 8), s: r.range(9, 17), c: r.pick([P.red, P.yellow, P.blue, P.green, P.pink, '#ffffff']), life: 3.4 });
    }

    /** Caught in the garter. */
    sabit(word, n) {
      const p = this.player, r = this.fx.rng, y = -Math.min(this.shown, 150);
      n.state = -1; this.notes = [n]; this.state = 'sabit'; this.wait = 1.25; this.hook = null;
      this.snags++; this.lives--; this.streak = 0; this.hurt = 1; this.ring = 1; this.ringColor = P.alert;
      p.jump = null; p.hop = 0; p.spin = 0.001; p.z = Math.max(p.z, 20); p.vz = 330; p.face = r.chance(0.5) ? 1 : -1;
      Object.assign(this.pull, { on: true, x: p.x, h: 60 });
      this.pluck(0.8);
      this.fx.burst(p.x, y, { count: 28, speed: 620, size: 12, life: 0.55, color: P.garter }); this.fx.burst(p.x, y, { count: 14, speed: 780, size: 7, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.fx.texts = [];
      this.pop(p.x, y - 190, W.snag, { color: P.alert, size: 9.4, life: 1.2 });
      this.pop(p.x, y - 120, this.combo >= C.combo.step ? W.comboLost : word, { color: '#ffffff', size: 3.8, life: 1.1 });
      this.combo = 0;
      this.cam.shake(0.8); this.flashScreen(P.red, 0.5);
      DA.sfx.sabit(); DA.sfx.voice('sabit');
      if (this.lives <= 0) {
        this.dead = true; this.notes = [];
        this.time.hitstop(0.2); this.time.slowmo(0.25, 1.1); this.cam.shake(1); this.cam.zoomPunch(0.18);
        DA.sfx.fail(); return;
      }
      this.time.hitstop(0.08); this.time.slowmo(0.4, 0.3);
      if (this.lives === 1) this.say(...W.last, P.alert, 1.5);
    }
    tangled(dt) { // a tumble, then sitting there wrapped in rubber
      const p = this.player;
      p.vz -= 1900 * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.z === 0) p.vz = 0;
      p.spin += dt; p.x = DA.lerp(p.x, 0, DA.damp(1.5, dt)); this.pull.x = p.x; this.pull.h = 40 + p.z;
      if (!this.dead && this.wait <= 0.15 && this.pull.on) { this.pull.on = false; this.pluck(0.9); this.notes = []; }
      if (!this.dead && this.wait <= 0) { p.spin = 0; p.z = 0; p.side = 1; p.x = 0; this.state = 'pahinga'; }
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const { view } = this.app, room = Math.min(380, view.w / 2 / this.cam.zoom), size = Math.min(o.size, (room * 1.6) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.56);
      y = Math.max(y, this.cam.y - view.h / 2 / this.cam.zoom + (view.h > view.w ? 330 : 190)); // clear of the score
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.25 && Math.abs(t.y - y) < (t.size + size) * 4.4);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y + (t.size + size) * 4.5;
      this.fx.text(DA.clamp(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone by the wall yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.4, 4.6);
      this.bubble = { who: r.int(0, 5), str: r.pick(this.level === TOP ? W.top.concat(W.cheer) : W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    /** The big level name across the sky. */
    sign(str, life) { this.big = { str, life, max: life, at: this.real }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** The street stands still; the picture widens a little as the garter climbs. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, k = dt >= 1 ? 1 : DA.damp(2.2, dt), up = DA.clamp((C.levels[this.level].h - 42) / 212, 0, 1);
      const z = tall ? (view.w / 720) * DA.lerp(1.16, 0.98, up) : Math.min(view.w / 1000, view.h / 720) * DA.lerp(1.12, 0.86, up);
      this.ground = tall ? view.h * 0.655 : view.h * 0.76;
      this.zoom = DA.lerp(dt >= 1 ? z : this.zoom, z, k);
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = this.zoom; this.cam.y = -(this.ground - view.h / 2) / this.zoom;
      if (dt >= 1) this.cam.snap(0, this.cam.y);
    }
    /** Title screen backdrop: nobody jumps yet. */
    idle(dt) { this.real += dt; this.clock += dt; this.bounce = 1 - ((this.clock / 0.6) % 1); this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = CG.Art, p = this.player;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.barkada(ctx, this);
      if (!this.demo) {
        A.strand(ctx, this, -1);
        if (p.side < 0) A.jumper(ctx, this, alpha);
        A.holders(ctx, this);
        A.strand(ctx, this, 1);
        if (p.side > 0) A.jumper(ctx, this, alpha);
      }
      A.props(ctx, this);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) CG.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.CG);
