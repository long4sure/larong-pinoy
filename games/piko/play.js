/* piko/play.js - the playing scene: toss the pamato, hop up the court, pick it up, hop home. */
(function (DA, PK) {
  'use strict';
  const C = PK.CONFIG, P = C.palette, W = C.words, K = C.court, H = C.hop, ROWS = K.rows, LANGIT = ROWS.length - 1;
  const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], ANY = ['Space', 'Enter', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'];

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, k) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => M.root * Math.pow(2, (n + [0, 5, 0, -5][bar]) / 12);
      if (s === 0 || s === 6 || s === 8) au.tone({ freq: 155, to: 50, dur: 0.1, type: 'sine', vol: 0.22, at });
      if (s % 8 === 4) au.noise({ dur: 0.06, vol: 0.13, cutoff: 2100, type: 'bandpass', at });
      if (s % 4 === 2) au.tone({ freq: 1900, to: 1500, dur: 0.02, type: 'square', vol: 0.016 + k * 0.006, at }); // stick on a can
      if (s % 2 === 0) au.noise({ dur: 0.02, vol: 0.02 + k * 0.01, cutoff: 6800, type: 'highpass', at });
      if (M.bass[s] !== null) au.tone({ freq: f(M.bass[s]) / 2, dur: 0.12, type: 'triangle', vol: 0.19, at });
      if (M.lead[s] !== null && (bar % 2 || k > 0)) au.tone({ freq: f(M.lead[s]), dur: 0.08, type: 'triangle', vol: 0.05 + k * 0.008, at });
    },
  };

  /** Middle of a box: { x, y, row }. Box 9 is langit. */
  const boxAt = (n) => {
    const row = ROWS.findIndex((r) => r.includes(n)), two = ROWS[row].length > 1;
    return { n, row, two, x: two ? (ROWS[row][0] === n ? -1 : 1) * K.wide / 2 : 0, y: rowY(row) };
  };
  const rowY = (row) => (row < 0 ? K.start : row === LANGIT ? -LANGIT * K.deep - K.langit * 0.46 : -(row + 0.5) * K.deep);
  PK.boxAt = boxAt; PK.rowY = rowY;
  /** There and back over [0, end]. */
  const pingpong = (d, end) => { d %= end * 2; return d < end ? d : end * 2 - d; };

  PK.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new PK.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0; this.clock = 0;
      this.box = 1; this.ikot = 0; this.top = 1; this.topIkot = 0; this.bahay = []; // target box, courts finished, boxes you own
      this.player = { x: 0, y: K.start, px: 0, py: K.start, z: 0, up: true, squash: 0, lean: 0, feet: 2 };
      this.stone = { x: 0, y: 0, z: 0, on: false, spin: 0, glow: 0 };
      this.aim = { x: 0, y: 0, held: false, t: 0 }; this.reach = C.toss.from - rowY(LANGIT) + C.toss.past;
      this.moves = 0; this.path = []; this.at = -1; this.stepT = 0; this.wobble = null; this.bal = 1;
      this.lives = C.lives.start; this.score = 0; this.combo = 0; this.bestCombo = 0; this.comboPop = 0;
      this.tosses = 0; this.sapols = 0; this.misses = 0; this.hops = 0; this.cleans = 0; this.wobbles = 0; this.saves = 0; this.steps = 0; this.falls = 0; this.rounds = 0; this.picks = 0; this.langits = 0; this.faults = 0; this.streak = 0;
      this.slowCd = 0; this.b = { touch: false, was: false };
      this.banner = null; this.big = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0; this.bad = 0; this.good = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5; this.confetti = [];
      this.survived = false; this.dead = false; this.deadFor = 0; this.cause = 'step';
      this.ready(0.7);
      this.frame(1);
      if (!this.demo) { this.sign(W.box + ' 1', 1.2); app.audio.playMusic(song); }
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { this.aim.held = false; this.b.touch = false; if (!this.bot && !this.dead) this.app.scenes.push(new PK.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `${this.where()}, ${this.rounds} rounds, ${this.lives} lives`; }
    report() { return `far ${this.farthest().padEnd(15)} rounds ${String(this.rounds).padStart(2)}  hops ${String(this.hops).padStart(3)}  delikado ${String(this.wobbles).padStart(2)}  sayang ${this.misses}  tapak ${this.steps}  tumba ${this.falls}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    where(box = this.box, ikot = this.ikot) { return (box > 8 ? 'LANGIT' : W.box + ' ' + box) + (ikot ? ` ${W.round} ${ikot + 1}` : ''); }
    farthest() { return this.where(this.top, this.topIkot); }
    comboMul() { return Math.min(C.combo.maxMul, 1 + this.combo * C.combo.bonus); }

    // ---- One turn ------------------------------------------------------------------
    /** Back behind the line, pamato in hand. */
    ready(wait) {
      const p = this.player;
      this.state = 'handa'; this.wait = wait; this.moves++;
      Object.assign(p, { x: 0, y: K.start, px: 0, py: K.start, z: 0, up: true, lean: 0, feet: 2 });
      this.target = boxAt(this.box); this.stone.on = false; this.wobble = null; this.bal = 1; this.spoiled = false; this.streak = 0;
      Object.assign(this.aim, { x: this.target.x, y: C.toss.from, held: false, t: 0 });
      this.aimSpeed = C.toss.speed(this.heat);
    }
    /** The landings of this turn, up the court and back. side: which half to press when the pamato fills the other box. */
    route() {
      const T = this.target, turn = C.turnAt(T.row, this.ikot), out = [], stop = (row, up) => {
        const two = ROWS[row].length > 1, taken = two && row === T.row, side = taken ? -Math.sign(T.x) : 0;
        out.push({ row, up, side, x: side * K.wide / 2, y: rowY(row), feet: (two && !taken) || row === LANGIT ? 2 : 1, turn: up && row === turn, pick: !up && taken, nums: ROWS[row].filter((n) => !taken || n !== T.n) });
      };
      for (let r = 0; r <= turn; r++) if (r !== T.row || T.two || r === LANGIT) stop(r, true);
      for (let r = turn - 1; r >= 0; r--) stop(r, false);
      out.push({ row: -1, up: false, side: 0, x: 0, y: K.start, feet: 2, home: true, nums: [] });
      if (!T.two) (T.row === LANGIT || T.row + 1 === turn ? out.find((s) => s.turn) : out.find((s) => !s.up && s.row === T.row + 1)).pick = true;
      return out;
    }
    stop() { return this.path[this.at + 1]; }
    /** Standing on a box: the footprint sets off for the next one. */
    stand() {
      const n = this.stop(), p = this.player;
      this.state = 'tayo'; this.moves++; this.stepT = 0; p.up = n.up;
      this.dist = Math.abs(n.y - p.y); this.footSpeed = H.speed(this.heat) * (this.dist > K.deep * 1.5 && !n.home ? H.far : 1);
      this.ok = H.ok(this.heat) + (n.row === LANGIT ? 4 : 0) + (n.home ? 14 : 0); this.edge = H.edge(this.heat); this.last = C.balance.last(this.heat);
    }
    /** Where a hop would land right now, along the court. */
    footY() { const d = pingpong(this.stepT * this.footSpeed, this.dist + K.deep * H.past); return this.player.y + Math.sign(this.stop().y - this.player.y) * d; }
    inside() { return Math.abs(this.footY() - this.stop().y) <= this.ok; }
    /** Is the aim inside the target box? */
    onBox(q = this.aim) {
      const T = this.target, dx = Math.abs(q.x - T.x), dy = Math.abs(q.y - T.y), s = C.toss.size;
      return T.row === LANGIT ? dy < K.langit * 0.46 - s && dx < K.wide * 0.8 - s : dx < K.wide / 2 - s && dy < K.deep / 2 - s;
    }

    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new PK.PauseScene(this));
      this.real += rdt;
      p.px = p.x; p.py = p.y;
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.bad = Math.max(0, this.bad - rdt * 1.2); this.good = Math.max(0, this.good - rdt * 1.4);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.cheer = Math.max(0, this.cheer - rdt * 0.7);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout();
      for (const c of this.confetti) { c.life -= rdt; c.y += c.vy * rdt; c.x += Math.sin(c.a += rdt * c.w) * 46 * rdt; }
      if (this.confetti.length && this.confetti[0].life <= 0) this.confetti = this.confetti.filter((c) => c.life > 0);
      app.audio.update(this.dead ? 0 : this.ikot ? 2 : this.box > 3 ? 1 : 0);

      if (dt > 0) {
        this.clock += dt;
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += C.points.over;
            this.say(...W.dusk, P.pink, 2.6); this.flashScreen(P.orange, 0.6);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
          this.listen();
        }
        this.move(dt);
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new PK.GameOverScene(this)); }
      }
    }

    /** Hold and let go to toss; press to hop. A click counts for the half of the screen it is on. */
    listen() {
      const i = this.app.input, b = this.b;
      let down, side = null;
      if (this.bot) { const a = this.bot.act(this); down = !!a.hold; if (a.press !== undefined) side = a.press; } else {
        if (i.pointer.clicked) { b.touch = true; side = i.pointer.x < this.app.view.w / 2 ? -1 : 1; }
        if (!i.pointer.down) b.touch = false;
        if (i.pressed(...LEFT)) side = -1; else if (i.pressed(...RIGHT)) side = 1; else if (i.pressed(...ANY)) side = 0;
        down = b.touch || i.held(...LEFT, ...RIGHT, ...ANY);
      }
      if (this.state === 'hagis') {
        const a = this.aim;
        if (down && !a.held && (this.bot || side !== null)) { a.held = true; a.t = 0; } else if (!down && a.held) { a.held = false; if (a.y < 0) this.throwIt(); }
      } else if (this.state === 'tayo' && side !== null) this.press(side);
    }

    // ---- The toss ------------------------------------------------------------------
    throwIt() {
      const s = this.stone, a = this.aim;
      this.state = 'lipad'; this.moves++; this.tosses++; Object.assign(s, { on: true, t: 0, x0: 18, y0: K.start - 40, x1: a.x, y1: a.y, x: 18, y: K.start - 40, z: 60, glow: 0 });
      this.player.squash = 0.6; DA.sfx.throw(); this.cheer = Math.max(this.cheer, 0.2);
    }
    stoneLands() {
      const s = this.stone, T = this.target, sapol = Math.hypot(s.x - T.x, s.y - T.y) < C.toss.clean, r = this.fx;
      r.burst(s.x, s.y, { count: 14, speed: 220, size: 13, life: 0.45, color: '#f2ead8' });
      if (!this.onBox(s)) {
        const line = this.nearLine(s); this.misses++;
        DA.sfx.pamato({ power: 0.4 }); DA.sfx.sablay(); DA.sfx.voice('sayang');
        return this.fault('toss', W.miss, line ? W.line : W.out, s.x, s.y);
      }
      if (sapol) this.sapols++; s.glow = 1; this.good = 1; this.streak = 0;
      const pts = Math.round((C.points.toss + this.box * 20 + (sapol ? C.points.sapol : 0)) * this.comboMul()); this.score += pts;
      r.ring(s.x, s.y, { from: 12, to: 110, life: 0.4, color: P.good, width: 10 });
      r.burst(s.x, s.y, { count: 16, speed: 420, size: 8, life: 0.5, color: P.yellow, shape: 'spark' });
      this.pop(s.x, s.y - 66, sapol ? W.sapol : W.in, { color: '#9dffa8', size: 7.6, life: 0.9 }); this.pop(s.x, s.y - 16, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.4, life: 0.8 });
      this.flashScreen('#eaffea', 0.18); this.cam.zoomPunch(0.03); this.cheer = 0.7;
      DA.sfx.pamato({ power: 1 }); DA.sfx.success({ step: this.box }); DA.sfx.voice('pasok');
      this.state = 'pasok'; this.wait = 0.42; this.path = this.route(); this.at = -1;
    }
    /** Did it touch a chalk line, or miss the court altogether? */
    nearLine(s) { const e = -s.y, i = e / K.deep; return Math.abs(s.x) < K.wide + 12 && e > -14 && e < LANGIT * K.deep + 12 && (Math.abs(i - Math.round(i)) * K.deep < 14 || Math.abs(Math.abs(s.x) - K.wide / 2) < 14 || Math.abs(s.x) < 14); }

    // ---- The hops ------------------------------------------------------------------
    press(side) {
      const n = this.stop(), p = this.player, w = this.wobble;
      if (w) { // steady!
        this.wobble = null; this.saves++; this.bal = Math.max(this.bal, 0.65); this.score += C.points.save * this.comboMul();
        this.pop(p.x, p.y - 150, W.saved, { color: '#bfe8ff', size: 4.6, life: 0.7 }); this.fx.ring(p.x, p.y, { from: 10, to: 80, life: 0.3, color: '#bfe8ff', width: 8 });
        DA.sfx.near(); this.stepT = 0; this.moves++; return;
      }
      if (this.stepT * this.footSpeed < H.skip) return; // the same nervous double click
      if (n.side && !side) { this.pop(0, n.y, n.side < 0 ? W.left : W.right, { color: '#ffffff', size: 4, life: 0.6 }); return DA.sfx.tuck(); } // two boxes, one free: say which
      this.land = { x: n.side ? side * K.wide / 2 : n.x, y: this.footY(), wrong: !!n.side && side !== n.side };
      this.from = { x: p.x, y: p.y }; this.state = 'lundag'; this.air = 0; this.airTime = H.air(this.heat) * (this.dist > K.deep * 1.5 ? 1.35 : 1); p.lean = 0;
      this.fx.burst(p.x, p.y, { count: 5, speed: 150, size: 10, life: 0.3, color: '#f2ead8' }); DA.sfx.jump({ power: this.dist > K.deep * 1.5 ? 0.5 : 0.12 });
    }
    lands() {
      const p = this.player, n = this.stop(), off = this.land.y - n.y, far = Math.abs(off);
      p.z = 0; p.squash = 1; p.x = this.land.x; p.y = this.land.y; p.feet = n.feet; this.hops++;
      this.fx.burst(p.x, p.y, { count: 8, speed: 190, size: 11, life: 0.35, color: '#f2ead8' });
      if (this.land.wrong) { this.steps++; DA.sfx.tapak(); DA.sfx.voice('tapak'); return this.fault('step', W.step, W.other, p.x, p.y); }
      if (far > this.ok) { this.steps++; DA.sfx.tapak(); DA.sfx.voice('tapak'); return this.fault('step', W.step, W.line, p.x, p.y); }
      this.at++; this.bal = 1;
      const clean = far <= H.clean; if (clean) { this.cleans++; this.streak++; } else this.streak = 0;
      this.score += Math.round((C.points.hop + (clean ? C.points.clean : 0)) * this.comboMul());
      DA.sfx.hop({ step: Math.min(14, this.at), two: n.feet > 1, good: clean });
      if (clean) this.fx.ring(p.x, p.y, { from: 8, to: 56, life: 0.25, color: P.good, width: 6 });
      if (n.home) return this.lampas();
      if (n.row === LANGIT && n.turn) this.langit();
      if (n.pick) { this.state = 'pulot'; this.wait = 0.4; return; }
      if (n.turn) { this.state = 'ikot'; this.wait = 0.24; return; }
      this.stand();
      if (n.feet === 1 && far > this.ok - this.edge && !this.bahay.some((b) => n.nums.includes(b))) this.teeter(Math.sign(off) || 1);
    }
    teeter(side) {
      const p = this.player;
      this.wobble = { t: 0, max: C.balance.save(this.heat), side: this.rng.pick([-1, 1]) }; this.wobbles++;
      this.pop(p.x, p.y - 150, W.wobble, { color: P.yellow, size: 7, life: 0.9 }); this.cam.shake(0.22); this.cam.zoomPunch(0.05);
      this.fx.burst(p.x, p.y + side * 12, { count: 14, speed: 380, size: 7, life: 0.4, color: P.yellow, shape: 'spark' });
      DA.sfx.delikado(); DA.sfx.voice('delikado');
      if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.4, 0.35); }
    }
    langit() {
      const first = this.box < 9, p = this.player; this.langits++;
      this.score += C.points.langit; this.cheer = 1.4; this.flashScreen('#ffffff', first ? 0.5 : 0.9);
      this.pop(0, p.y - 120, W.langit, { color: '#fff3b8', size: 8.4, life: 1.1 });
      this.cam.shake(this.box === 9 ? 0.9 : 0.45); this.cam.zoomPunch(this.box === 9 ? 0.14 : 0.06); this.party(this.box === 9 ? 120 : 40);
      this.fx.ring(0, p.y, { from: 20, to: 260, life: 0.6, color: P.yellow, width: 14 });
      if (this.box === 9) DA.sfx.fanfare(); else DA.sfx.levelup(); DA.sfx.voice('langit');
    }

    move(dt) {
      const p = this.player, s = this.stone, a = this.aim;
      p.squash = Math.max(0, p.squash - dt * 6);
      s.glow = Math.max(0, s.glow - dt * 0.8);
      if (this.state === 'handa') { if ((this.wait -= dt) <= 0) { this.state = 'hagis'; this.moves++; } } else if (this.state === 'hagis') {
        a.x = this.target.x + C.toss.sway(this.heat) * Math.sin(this.clock * C.toss.swayRate);
        if (a.held) { a.t += dt; a.y = C.toss.from - pingpong(Math.max(0, a.t - C.toss.wait) * this.aimSpeed, this.reach); DA.sfx.charge({ power: DA.clamp(-a.y / this.reach, 0, 1) }); } else a.y = C.toss.from;
      } else if (this.state === 'lipad') {
        s.t += dt; const u = Math.min(1, s.t / C.toss.air);
        s.x = DA.lerp(s.x0, s.x1, u); s.y = DA.lerp(s.y0, s.y1, u); s.z = 60 * (1 - u) + 4 * (110 + Math.abs(s.y1) * 0.12) * u * (1 - u); s.spin += dt * 16;
        if (this.fx.rng.chance(0.5)) this.fx.emit(s.x, s.y - s.z, 0, 0, 0.3, 7, '#fff6d8');
        if (u >= 1) { s.z = 0; this.stoneLands(); }
      } else if (this.state === 'pasok') { if ((this.wait -= dt) <= 0) this.stand(); } else if (this.state === 'tayo') this.standing(dt); else if (this.state === 'lundag') {
        this.air += dt; const u = Math.min(1, this.air / this.airTime);
        p.x = DA.lerp(this.from.x, this.land.x, u); p.y = DA.lerp(this.from.y, this.land.y, u); p.z = 4 * (30 + this.dist * 0.16) * u * (1 - u);
        if (u >= 1) this.lands();
      } else if (this.state === 'pulot') {
        if ((this.wait -= dt) <= 0.18 && s.on) { s.on = false; this.picks++; DA.sfx.grab(); this.pop(s.x, s.y - 40, W.pick, { color: '#ffffff', size: 4, life: 0.7 }); this.fx.burst(s.x, s.y, { count: 12, speed: 320, size: 8, life: 0.4, color: P.yellow, shape: 'spark' }); }
        if (this.wait <= 0) { if (this.path[this.at].turn) { this.state = 'ikot'; this.wait = 0.24; } else this.stand(); }
      } else if (this.state === 'ikot') { if ((this.wait -= dt) <= 0) this.stand(); } else if (this.state === 'lampas') { if ((this.wait -= dt) <= 0) this.nextBox(); } else if (this.state === 'tapak') {
        p.fall += dt; if (!this.dead && (this.wait -= dt) <= 0) this.ready(0.35);
      }
    }
    standing(dt) {
      const p = this.player, w = this.wobble;
      if (w) { w.t += dt; p.lean = w.side * (0.16 + 0.42 * (w.t / w.max)) + Math.sin(this.clock * 30) * 0.07; if (w.t >= w.max) { this.falls++; DA.sfx.lagapak(); return this.fault('fall', W.fall, '', p.x, p.y); } return; }
      this.stepT += dt;
      if (p.feet > 1 && this.at < 0) { p.lean = 0; return; }
      if (p.feet > 1) { p.lean = 0; return; }
      const was = this.bal; this.bal -= dt / this.last;
      p.lean = Math.sin(this.clock * 9) * 0.26 * Math.pow(1 - Math.max(0, this.bal), 1.5);
      if (was > 0.35 && this.bal <= 0.35) DA.sfx.alert();
      if (this.bal <= 0) { this.falls++; DA.sfx.lagapak(); this.fault('fall', W.fall, W.tired, p.x, p.y); }
    }

    // ---- Home, or not ---------------------------------------------------------------
    lampas() {
      const r = this.fx.rng, was = this.comboMul(), clean = this.path.length > 5 && this.streak >= this.path.length;
      this.state = 'lampas'; this.wait = 0.75; this.rounds++; this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo); this.cheer = 1.2; this.player.up = false;
      const pts = Math.round((C.points.round + this.box * 100) * (1 + this.ikot) * was); this.score += pts;
      this.pop(0, -200, clean ? W.great : W.clear, { color: '#9dffa8', size: 9.4, life: 1 }); this.pop(0, -136, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 4.4, life: 1 });
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, -270, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5, life: 1 }); }
      this.fx.burst(0, 0, { count: 26, speed: 560, size: 9, life: 0.6, color: '#9dffa8', shape: 'spark' }); this.party(20);
      this.flashScreen('#eaffea', 0.25); this.cam.shake(0.2); this.cam.zoomPunch(0.04);
      DA.sfx.levelup(); DA.sfx.voice('lampas');
      this.bubble = { who: r.int(0, 5), str: W.count[this.box - 1], life: 1.3, max: 1.3 }; this.bubbleCd = 2; // the barkada counts
    }
    nextBox() {
      if (this.box === 9) { // the whole court: pick a box to call your own
        const free = [1, 2, 3, 6].filter((n) => !this.bahay.includes(n)), own = free.length ? this.rng.pick(free) : 0, full = this.lives >= C.lives.max;
        if (own) this.bahay.push(own);
        this.ikot++; this.box = 1; this.score += C.points.bahay; if (!full) { this.lives++; DA.sfx.life(); }
        this.sign(W.bahay, 1.9); this.say(W.round + ' ' + (this.ikot + 1), full ? W.bahayFull : W.bahaySub, P.pink, 2.6); this.party(170); this.cheer = 1.6;
        this.cam.shake(0.8); this.flashScreen('#ffffff', 0.8); DA.sfx.fanfare(); DA.sfx.voice('bahay');
        if (own) { const b = boxAt(own); this.fx.ring(b.x, b.y, { from: 20, to: 200, life: 0.6, color: P.pink, width: 14 }); }
        this.reached(); return this.ready(1.5);
      }
      this.box++; this.reached(); this.sign(this.where(this.box, 0), 0.8); this.ready(0.35);
    }
    reached() { if (this.ikot > this.topIkot || this.box > this.top) { this.top = this.box; this.topIkot = this.ikot; } }
    party(n) { // confetti, in screen space
      const r = this.fx.rng, v = this.app.view;
      for (let i = 0; i < n; i++) this.confetti.push({ x: r.range(0, v.w), y: r.range(-v.h * 0.45, -10), vy: r.range(260, 480), a: r.range(0, 6), w: r.range(3, 8), s: r.range(9, 17), c: r.pick([P.red, P.yellow, P.blue, P.green, P.pink, '#ffffff']), life: 3.4 });
    }
    /** SAYANG, TAPAK or NATUMBA: a buhay gone, and the same box again. */
    fault(cause, word, why, x, y) {
      const p = this.player;
      this.state = 'tapak'; this.wait = 1.15; this.cause = cause; this.faults++; this.lives--; this.combo = 0; this.hurt = 1; this.bad = 1; this.badAt = { x, y }; this.wobble = null; this.streak = 0;
      p.fall = 0; p.lean = 0;
      this.fx.texts = [];
      this.fx.burst(x, y, { count: 26, speed: 520, size: 12, life: 0.55, color: P.chalk }); this.fx.burst(x, y, { count: 12, speed: 700, size: 7, life: 0.4, color: P.red, shape: 'spark' });
      this.fx.ring(x, y, { from: 14, to: 150, life: 0.4, color: P.alert, width: 12 });
      this.pop(x, y - 150, word, { color: P.alert, size: 9.2, life: 1.2 }); if (why) this.pop(x, y - 84, why, { color: '#ffffff', size: 4, life: 1.1 });
      this.cam.shake(0.7); this.flashScreen(P.red, 0.45);
      if (this.lives <= 0) {
        this.dead = true;
        this.time.hitstop(0.2); this.time.slowmo(0.25, 1.1); this.cam.shake(1); this.cam.zoomPunch(0.16);
        this.app.audio.playMusic(null); DA.sfx.fail(); return;
      }
      this.time.hitstop(0.08); this.time.slowmo(0.4, 0.3);
      if (this.lives === 1) this.say(...W.last, P.alert, 1.5);
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const { view } = this.app, room = Math.min(400, view.w / 2 / this.cam.zoom), size = Math.min(o.size, (room * 1.6) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.56);
      y = Math.max(y, this.cam.y - view.h / 2 / this.cam.zoom + (view.h > view.w ? 400 : 200) / this.cam.zoom); // clear of the score
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.4);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y + (t.size + size) * 4.5;
      this.fx.text(DA.clamp(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone by the wall yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.4, 4.6);
      this.bubble = { who: r.int(0, 5), str: r.pick(this.box > 6 ? W.top.concat(W.cheer) : W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    /** The big words over the court. */
    sign(str, life) { this.big = { str, max: life, at: this.real }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** The whole court always in the picture. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, y0 = PK.FAR - (tall ? 0 : 40), y1 = 92, top = tall ? 340 : 104, low = tall ? 150 : 74;
      const z = Math.min(view.w / 560, (view.h - top - low) / (y1 - y0)), y = (y0 + y1) / 2 - (top - low) / 2 / z;
      this.cam.px = this.cam.x; this.cam.py = this.cam.y; this.cam.zoom = z; this.cam.x = 0; this.cam.y = y;
      if (dt >= 1) this.cam.snap(0, y);
    }
    /** Title screen backdrop: an empty court. */
    idle(dt) { this.real += dt; this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = PK.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.court(ctx, this);
      A.barkada(ctx, this);
      if (!this.demo) {
        A.stone(ctx, this, false);
        A.bakas(ctx, this);
        A.hopper(ctx, this, alpha);
        A.stone(ctx, this, true); // in the air it is in front of everyone
      }
      A.props(ctx, this);
      A.dusk(ctx, this.t, rect);
      this.fx.render(ctx, alpha);
      if (!this.demo) A.cue(ctx, this);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) PK.HUD.render(ctx, this, view);
    }
  };
  PK.FAR = -LANGIT * K.deep - K.langit - 40; // where the alley ends and the houses begin
})(window.DA, window.PK);
