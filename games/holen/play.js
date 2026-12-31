/* holen/play.js - the playing scene: aim, flick, clack, and count what leaves the ring. */
(function (DA, HL) {
  'use strict';
  const C = HL.CONFIG, P = C.palette, W = C.words, F = C.flick, R = C.rings, X = HL.Physics, CY = C.ring.y, HOLD = ['Space', 'Enter', 'ArrowUp', 'KeyW'];

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => M.root * Math.pow(2, (n + [0, 0, 5, 3][bar]) / 12);
      if (M.bass[s] !== null) au.tone({ freq: f(M.bass[s]) / 2, dur: 0.14, type: 'triangle', vol: 0.2, at });
      if (s % 8 === 0 || s === 11) au.tone({ freq: 145, to: 50, dur: 0.1, type: 'sine', vol: 0.2, at });
      if (s % 8 === 4) au.noise({ dur: 0.05, vol: 0.1, cutoff: 1500, type: 'bandpass', at });
      if (s % 4 === 2) au.tone({ freq: 2300 + (s % 3) * 340, dur: 0.025, type: 'sine', vol: 0.03 + intensity * 0.006, at }); // glass on glass
      if (M.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(M.lead[s]) * 2, dur: 0.1, type: 'square', vol: 0.018 + intensity * 0.004, at });
      if (intensity > 1 && s % 2 === 1) au.noise({ dur: 0.02, vol: 0.04, cutoff: 6500, type: 'highpass', at });
    },
  };

  HL.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new HL.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 600, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0;
      this.lives = C.lives.start; this.score = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.wonPop = 0;
      this.level = 0; this.shots = 0; this.won = 0; this.multis = 0; this.bestMulti = 0; this.misses = 0; this.stucks = 0; this.daplis = 0; this.edges = 0; this.cleared = 0; this.clacks = 0; this.seen = {};
      this.slowCd = 0; this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 1.5;
      this.survived = false; this.dead = false; this.deadFor = 0; this.snap = 0;
      this.on = { hit: (a, b, v) => this.clack(a, b, v), out: (b) => this.labas(b) };
      this.standX = 0; this.newRing(); this.newShot();
      this.say(...W.start, P.yellow, 2.6);
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { this.aim.drag = null; this.aim.hold = 0; this.aim.on = false; if (!this.bot && !this.dead) this.app.scenes.push(new HL.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `ring ${this.level}, ${this.won} won, ${this.lives} left`; }
    report() { return `rings ${String(this.level).padStart(2)}  flicks ${String(this.shots).padStart(3)}  won ${String(this.won).padStart(3)}  multi ${this.multis} (best ${this.bestMulti})  sablay ${this.misses}  stuck ${this.stucks}  daplis ${this.daplis}  edge ${this.edges}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    inRing() { let n = 0; for (const b of this.lot.list) if (!b.pam && !b.out) n++; return n; }
    /** Share of the time to shoot that is gone. */
    lateness() { return this.state === 'aim' ? DA.clamp(this.aim.age / F.limit(this.heat), 0, 1) : 0; }

    // ---- Setting up ---------------------------------------------------------------
    newRing() {
      const r = this.rng, h = this.heat, ring = C.ring.r(h), size = R.size(h), n = R.count(h), room = ring - size * 1.9;
      this.level++; this.clean = true;
      const table = {}; for (const k in R.shapes) if (h >= R.shapes[k].from) table[k] = R.shapes[k].w;
      const spots = this.spots(r.weighted(table), n, room, size * 2 + 3, r), turn = r.range(0, DA.TAU), gold = this.level > 1 && r.chance(R.gold) ? r.int(0, spots.length - 1) : -1;
      const spin = h >= R.spin.from && r.chance(R.spin.chance(h)) ? R.spin.speed(h) * (r.chance(0.5) ? 1 : -1) : 0, lean = !spin && h >= R.slope.from && r.chance(R.slope.chance(h)) ? R.slope.pull(h) * (r.chance(0.5) ? 1 : -1) : 0;
      const me = { pam: true, r: C.physics.pamato.r, m: C.physics.pamato.mass, look: 'pamato', out: false, orbit: false };
      this.lot = { ring, spin, slope: { x: lean, y: 0 }, list: [me, ...spots.map(([x, y], i) => ({ x: x * Math.cos(turn) - y * Math.sin(turn), y: CY + x * Math.sin(turn) + y * Math.cos(turn), vx: 0, vy: 0, r: size, m: 1, pam: false, out: false, orbit: spin !== 0, gold: i === gold, look: i === gold ? 'ginto' : r.int(0, C.marbles.length - 1), rot: r.range(0, 6), roll: 0, fade: 1 }))] };
      this.me = me; me.rot = 0; me.roll = 0; me.fade = 1; this.drop = 0.35;
      for (const b of this.lot.list) { b.px = b.x; b.py = b.y; }
      if (this.level === 1) return;
      const first = (k) => { if (this.seen[k]) return false; return (this.seen[k] = true); };
      if (spin && first('spin')) this.say(...W.spin, P.pink, 1.8); else if (lean && first('slope')) this.say(...W.slope, P.orange, 1.8); else if (h > 0.6 && first('small')) this.say(...W.small, P.yellow, 1.6); else if (this.level === 2) this.say(...W.next, P.yellow, 1.5);
    }
    /** Where the marbles go, round (0, 0). gap = closest two may be. */
    spots(shape, n, room, gap, r) {
      const out = [], add = (x, y) => { if (Math.hypot(x, y) <= room && out.every(([a, b]) => Math.hypot(a - x, b - y) >= gap - 0.5)) out.push([x, y]); };
      if (shape === 'krus') for (let i = 0; out.length < n && i < 20; i++) { const d = Math.ceil(i / 4) * gap * 1.12, a = (i % 4) * (Math.PI / 2); add(Math.cos(a) * d, Math.sin(a) * d); }
      if (shape === 'bilog') { const m = Math.max(4, n - 1), d = Math.max(room * 0.62, (gap * 1.05) / 2 / Math.sin(Math.PI / m)); add(0, 0); for (let i = 0; i < m; i++) add(Math.cos((i / m) * DA.TAU) * d, Math.sin((i / m) * DA.TAU) * d); }
      if (shape === 'hanay') for (let i = 0; i < n; i++) { const two = n > 6, row = two ? i % 2 : 0, k = two ? Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2 : i - (n - 1) / 2; add(k * gap * 1.1, two ? (row - 0.5) * gap * 1.5 : 0); }
      if (shape === 'kumpol') { const s = [[0, 0]]; for (let q = 1; q < 4; q++) for (let i = 0; i < 6 * q; i++) { const a = Math.floor(i / q) * (Math.PI / 3), b = a + (Math.PI * 2) / 3, k = i % q; s.push([Math.cos(a) * q + Math.cos(b) * k, Math.sin(a) * q + Math.sin(b) * k]); } for (const [x, y] of s) if (out.length < n) add(x * gap, y * gap); }
      for (let i = 0; out.length < n && i < 400; i++) { const a = r.range(0, DA.TAU), d = Math.sqrt(r.next()) * room; add(Math.cos(a) * d, Math.sin(a) * d); } // kalat, and whatever did not fit
      return out;
    }
    newShot() {
      const me = this.me, w = F.walk(this.heat);
      this.standX = this.shots ? this.rng.range(-w, w) : 0;
      Object.assign(me, { x: this.standX, y: 0, px: this.standX, py: 0, vx: 0, vy: 0, passed: false, gone: false, fade: 1 });
      this.state = 'aim'; this.aim = { on: false, ang: 0, pow: 0, age: 0, drag: null, hold: 0, release: false }; this.outs = 0; this.touched = false;
      this.near = { d: 99, done: false, edge: false };
    }

    // ---- Step -----------------------------------------------------------------------
    update(rdt) {
      const { app } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new HL.PauseScene(this));
      this.real += rdt;
      for (const b of this.lot.list) { b.px = b.x; b.py = b.y; }
      if (!this.dead && !this.bot) this.listen(rdt);
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.wonPop = Math.max(0, this.wonPop - rdt * 4);
      this.cheer = Math.max(0, this.cheer - rdt * 0.6);
      this.snap = Math.max(0, this.snap - rdt * 5);
      this.drop = Math.max(0, this.drop - rdt);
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
        this.roll(dt);
        if (!this.dead) {
          if (this.state === 'aim') this.stepAim(dt);
          else if (this.state === 'roll') this.watch(dt);
          else if ((this.pause -= dt) <= 0) { if (!this.inRing()) this.newRing(); this.newShot(); }
        }
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new HL.GameOverScene(this)); }
      }
    }

    // ---- Aim and flick ----------------------------------------------------------------
    /** Pull back anywhere, like a tirador, then let go. Read on real time, so nothing is lost in slow motion. */
    listen(rdt) {
      const i = this.app.input, a = this.aim, q = i.pointer;
      if (this.state !== 'aim') return;
      if (q.clicked) a.drag = { x: q.x, y: q.y };
      if (a.drag) {
        const dx = a.drag.x - q.x, dy = q.y - a.drag.y, len = Math.hypot(dx, dy);
        a.on = len > 26;
        if (a.on) { a.ang = DA.clamp(Math.atan2(dx, Math.max(1, dy)), -F.spread, F.spread); a.pow = DA.clamp((len - 26) / F.pull, 0, 1); }
        if (!q.down) { a.drag = null; if (a.on) a.release = true; }
        return;
      }
      const turn = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0);
      a.turning = turn ? Math.min(1, (a.turning || 0.15) + rdt * 1.6) : 0; // a tap nudges, holding sweeps
      a.ang = DA.clamp(a.ang + turn * a.turning * F.turn * rdt, -F.spread, F.spread);
      if (i.pressed(...HOLD)) a.hold = 0.0001;
      if (a.hold) { // power climbs, then falls again: let go in time
        a.on = true; a.hold += rdt; const k = (a.hold / F.charge) % 2; a.pow = k < 1 ? k : 2 - k;
        if (!i.held(...HOLD)) { a.release = true; a.hold = 0; }
      } else if (turn) { a.on = true; a.pow = 0.6; }
    }
    /** The aim, with a hand that shakes a little. */
    angle() { return this.aim.ang + Math.sin(this.aim.age * 5.1) * F.sway(this.heat); }
    stepAim(dt) {
      const a = this.aim, me = this.me;
      a.age += dt;
      me.x = this.standX; me.y = 0;
      if (a.on && a.pow > 0.02) { if (Math.floor(a.pow * 8) > (a.tick || 0)) DA.sfx.charge({ power: a.pow }); a.tick = Math.floor(a.pow * 8); }
      if (this.bot && this.bot.aim(this, dt)) a.release = true;
      if (a.age > F.limit(this.heat) && !a.release) { a.release = true; if (!a.on) a.pow = 0.5; this.pop(me.x, -70, W.slow, { color: P.alert, size: 4.4, life: 1 }); }
      if (a.release) this.pitik();
    }
    pitik() {
      const me = this.me, a = this.aim, ang = this.angle();
      this.state = 'roll'; this.shots++; this.rolled = 0; this.snap = 1; this.shotAng = ang;
      X.flick(me, ang, a.pow);
      this.fx.burst(me.x, 12, { count: 10, speed: 260, size: 9, life: 0.35, color: '#f0d9b0', angle: Math.PI / 2 - ang, spread: 1.6 });
      this.cam.shake(0.08 + a.pow * 0.1);
      DA.sfx.flick({ power: a.pow });
    }

    // ---- Marbles ------------------------------------------------------------------------
    roll(dt) {
      this.speed = Math.hypot(this.me.vx, this.me.vy); // before anything hits
      X.step(this.lot, dt, this.state === 'roll' ? this.on : null);
      const r = this.fx.rng;
      for (const b of this.lot.list) {
        const dx = b.x - b.px, dy = b.y - b.py, d = Math.hypot(dx, dy);
        b.roll += d; if (d > 0.05) b.rot += (d / b.r) * (dx < 0 ? -1 : 1) * 0.9;
        if (d > 4 && r.chance(0.35)) this.fx.emit(b.x, b.y + b.r * 0.5, r.range(-20, 20), r.range(-20, 20), 0.35, 8, '#e8cfa4');
        if (b.out || b.gone) b.fade = Math.max(0, b.fade - dt * 1.5);
      }
    }
    /** While they roll: near misses, marbles creeping to the line, and the end of the shot. */
    watch(dt) {
      const lot = this.lot, me = this.me, N = this.near, v = Math.hypot(me.vx, me.vy);
      this.rolled += dt;
      if (!this.touched && !N.done && v > 200) {
        let gap = 99, who = null; for (const b of lot.list) if (!b.pam && !b.out) { const g = Math.hypot(b.x - me.x, b.y - me.y) - b.r - me.r; if (g < gap) { gap = g; who = b; } }
        if (gap > N.d + 0.01 && N.d < C.daplis) { N.done = true; this.graze(N.who || who); } else if (gap < N.d) { N.d = gap; N.who = who; }
      }
      if (!N.edge && !this.outs) for (const b of lot.list) { // rolling slowly for the line: will it?
        if (b.pam || b.out || b.orbit) continue;
        const dy = b.y - CY, d = Math.hypot(b.x, dy) || 1, s = Math.hypot(b.vx, b.vy), away = (b.vx * b.x + b.vy * dy) / d;
        if (away < 40 || away < s * 0.7 || s > 330 || d < lot.ring - 62) continue;
        const stop = d + (s * s) / (2 * C.physics.friction) * (away / s) - lot.ring;
        if (stop > -24 && stop < 26) { N.edge = true; this.edges++; if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.28, 0.42); } this.cam.zoomPunch(0.05); DA.sfx.delikado(); N.creep = b; break; }
      }
      const left = this.inRing();
      if ((X.still(lot) || !left || this.rolled > 3.4) && this.rolled > 0.3) this.judge(left);
    }
    graze(b) {
      const me = this.me; this.daplis++; this.cheer = Math.max(this.cheer, 0.6);
      const x = (b.x + me.x) / 2, y = (b.y + me.y) / 2;
      this.fx.burst(x, y, { count: 18, speed: 460, size: 7, life: 0.4, color: P.yellow, shape: 'spark' });
      if (!this.outs) this.call(W.daplis, P.yellow, 6.4);
      if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.3, 0.28); }
      this.cam.zoomPunch(0.05); DA.sfx.near(); DA.sfx.voice('daplis');
    }
    clack(a, b, v) {
      this.clacks++;
      if (v < 24) return;
      const k = Math.min(1, v / 900), x = a.x + ((b.x - a.x) * a.r) / (a.r + b.r), y = a.y + ((b.y - a.y) * a.r) / (a.r + b.r);
      DA.sfx.clack({ power: k });
      this.fx.burst(x, y, { count: 3 + Math.round(k * 12), speed: 140 + 640 * k, size: 4 + 3 * k, life: 0.32, color: '#ffffff', shape: 'spark' });
      if (a.pam && !this.touched) { // the hit everyone waits for
        this.touched = true;
        if (!this.near.done && v < this.speed * 0.42 && this.speed > 200) { this.near.done = true; this.graze(b); } // barely brushed it
        this.fx.ring(x, y, { from: 8, to: 50 + 100 * k, life: 0.3, color: '#ffffff', width: 5 + 8 * k });
        this.fx.burst(x, y, { count: 10, speed: 520 * k + 80, size: 7, life: 0.4, color: P.yellow, shape: 'spark' });
        this.cam.shake(0.12 + 0.3 * k); this.cam.zoomPunch(0.02 + 0.05 * k); this.time.hitstop(0.02 + 0.045 * k);
      }
    }
    labas(b) {
      const n = ++this.outs, dy = b.y - CY, d = Math.hypot(b.x, dy) || 1, ux = b.x / d, uy = dy / d, x = ux * this.lot.ring, y = CY + uy * this.lot.ring;
      this.won++; this.wonPop = 1;
      const pts = Math.round((b.gold ? C.points.gold : C.points.out) * n * this.comboMul()); this.score += pts;
      const col = b.gold ? P.yellow : C.marbles[b.look][0];
      this.fx.burst(x, y, { count: 14, speed: 420, size: 9, life: 0.5, color: col, angle: Math.atan2(uy, ux), spread: 1.7 });
      this.fx.burst(x, y, { count: 6, speed: 300, size: 6, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.fx.ring(x, y, { from: 10, to: 74, life: 0.32, color: '#ffffff', width: 9 });
      this.pop(x + ux * 20, Math.max(y + uy * 20 - 18, CY - this.lot.ring + 66), '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.4, life: 0.9 });
      DA.sfx.pok({ step: n + Math.min(this.combo, 8) }); this.cheer = 1;
      if (b.gold) { this.pop(x, y - 60, W.gold, { color: P.yellow, size: 4.6, life: 1.2 }); DA.sfx.coin({ step: 4 }); }
      if (n === 1) { this.call(this.fx.rng.pick(W.out), '#ffffff', 7); DA.sfx.voice('labas'); this.cam.shake(0.16); return; }
      if (n === 2) this.multis++;
      this.bestMulti = Math.max(this.bestMulti, n);
      this.call(W.multi[n] || W.mega, [P.yellow, P.orange, P.pink, P.good][Math.min(3, n - 2)], 8 + Math.min(4, n - 1));
      this.cam.shake(0.18 + 0.12 * n); this.cam.zoomPunch(0.03 + 0.015 * n); this.flashScreen('#ffffff', 0.12 * Math.min(4, n - 1));
      if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.4, 0.3); } // long enough to watch the rest scatter
      for (const c of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(0, CY, { count: 2 + n, speed: 600, size: 11, life: 0.8, color: c });
      DA.sfx.combo({ step: n * 2 }); if (n === 3) DA.sfx.levelup();
      if (n < 4) DA.sfx.voice(n === 2 ? 'doble' : 'triple');
    }
    /** The big word for this shot; a better one replaces it. */
    call(str, color, size) {
      this.fx.texts = this.fx.texts.filter((t) => !t.big);
      this.fx.text(0, CY - this.lot.ring - 6, str, { color, size, life: 1.15, rise: 30 }); // always the same place: just above the ring
      this.fx.texts[this.fx.texts.length - 1].big = true;
    }

    judge(left) {
      const me = this.me, n = this.outs, c = this.near.creep;
      this.state = 'next'; this.pause = 0.42;
      for (const b of this.lot.list) if (!b.orbit) b.vx = b.vy = 0;
      if (!n) { if (c && !c.out) this.pop(c.x, c.y - 40, this.fx.rng.pick(W.edge), { color: P.orange, size: 5, life: 1 }); return this.sablay(); }
      const was = this.comboMul();
      if (!me.gone && Math.hypot(me.x, me.y - CY) < this.lot.ring && left) { // it worked, but your pamato is stuck in there
        if (this.clean || this.combo >= 1) this.pop(me.x, me.y - 44, W.stuck, { color: '#ffffff', size: 3.8, life: 1 });
        this.combo = 0; this.clean = false; this.stucks++; DA.sfx.wrong();
      } else {
        this.combo++; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo);
        if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, -70, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5.2, life: 1 }); }
      }
      if (left) return;
      this.cleared++; this.pause = 0.75; this.cheer = 1;
      const pts = Math.round(C.points.clear * this.comboMul()), more = this.clean && this.lives < C.lives.max; this.score += pts;
      if (more) this.lives++;
      this.pop(0, CY - 20, W.clear[0], { color: P.good, size: 5.4, life: 1.3 }); this.pop(0, CY + 40, (more ? W.clear[1] + '  ' : '') + '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.2, life: 1.2 });
      for (const q of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(0, CY, { count: 9, speed: 640, size: 12, life: 0.9, color: q });
      this.fx.ring(0, CY, { from: 40, to: this.lot.ring * 1.2, life: 0.5, color: P.good, width: 14 }); this.cam.shake(0.35);
      if (more) DA.sfx.life(); DA.sfx.success({ step: Math.min(12, this.cleared) });
    }
    sablay() {
      this.misses++; this.clean = false; this.lives--; this.hurt = 1;
      this.call(W.miss, P.alert, 9);
      if (this.combo >= C.combo.step) this.pop(0, CY - this.lot.ring + 66, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0; this.cam.shake(0.55); this.flashScreen(P.red, 0.45);
      this.fx.burst(this.me.x, this.me.y, { count: 20, speed: 420, size: 11, life: 0.5, color: P.red });
      DA.sfx.sablay(); DA.sfx.voice('sablay');
      if (this.lives <= 0) {
        this.dead = true; this.state = 'over';
        this.time.hitstop(0.2); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.15);
        this.app.audio.playMusic(null); DA.sfx.fail();
        return;
      }
      this.pause = 0.7;
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const room = C.field.w / 2 + 50, size = Math.min(o.size, (room * 1.4) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.72);
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.4 && Math.abs(t.x - x) < (DA.textWidth(t.str, t.size) + DA.textWidth(str, size)) * 0.6);
      y = Math.max(y, C.field.far + 60); // clear of the score
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.big ? y - 0 + (y > t.y ? 14 : -14) : t.y + (t.size + size) * 4.5;
      this.fx.text(DA.clamp(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    shout() { // someone round the ring yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.2, 4.5);
      this.bubble = { who: r.int(0, 5), str: r.pick(W.cheer), life: 1.3, max: 1.3 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = Math.max(this.flash, amount); this.flashColor = color; }

    /** Camera: the ring and your line always fit. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, top = tall ? 270 : 90, low = tall ? 40 : 0, y0 = C.field.far, y1 = tall ? 190 : 130;
      const z = Math.min(view.w / (C.field.w + 104), (view.h - top - low) / (y1 - y0)), y = (y0 + y1) / 2 - (top - low) / 2 / z;
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = dt >= 1 ? z : DA.lerp(this.cam.zoom, z, DA.damp(8, dt)); this.cam.x = 0; this.cam.y = y;
      if (dt >= 1) this.cam.snap(0, y);
    }
    /** Title screen backdrop: a ring laid out and waiting. */
    idle(dt) { this.real += dt; this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = HL.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.lot(ctx, this, rect);
      A.ring(ctx, this);
      A.barkada(ctx, this, false);
      if (this.state === 'aim' && !this.demo) A.aim(ctx, this);
      A.marbles(ctx, this, alpha);
      if (!this.demo) A.tirador(ctx, this, alpha);
      A.barkada(ctx, this, true);
      A.dusk(ctx, this.t, rect);
      A.props(ctx, this);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) HL.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.HL);
