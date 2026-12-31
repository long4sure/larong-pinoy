/* jeepney-rush/play.js - the playing scene: street generator, driving, collisions, juice. */
(function (DA, JR) {
  'use strict';
  const C = JR.CONFIG, P = C.palette, R = C.road, M = C.player, W = C.words;
  const LAST = R.lanes - 1, HALF = (R.lanes * R.laneW) / 2;
  const KIND = { '#': 'traffic', '<': 'tricycle', '>': 'tricycle', '(': 'kalabaw', ')': 'kalabaw', '-': 'lubak', '=': 'baha', d: 'aso' };
  const LOW = '-=d';                                        // can be hopped
  const FLIP = { '<': '>', '>': '<', '(': ')', ')': '(' };
  const COMES_FROM = { '<': 200, '>': -200, '(': 100, ')': -100 };
  const COLOR = { traffic: P.red, tricycle: P.blue, kalabaw: '#8a8590', lubak: '#8a7350', baha: '#8fb0a6', aso: '#c98d45' };

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 5, 7, 0][bar]) / 12);
      if (s % 2 === 0) au.tone({ freq: f(S.bass[s]), dur: 0.12, type: 'triangle', vol: 0.2, at });
      if (s % 4 === 0) au.tone({ freq: 150, to: 45, dur: 0.13, type: 'sine', vol: 0.3, at });
      if (s % 4 === 2) au.noise({ dur: 0.05, vol: 0.09, cutoff: 5000, type: 'highpass', at });
      if (s % 8 === 4) au.noise({ dur: 0.1, vol: 0.12, cutoff: 2500, at });
      if (intensity > 0 || bar % 2) { if (s % 2 === 0) au.tone({ freq: f(S.lead[s / 2 + (bar % 2) * 8]) * 4, dur: 0.1, type: 'square', vol: 0.03, at }); }
      if (intensity > 1 && s % 2) au.tone({ freq: f(S.lead[(i * 3) % 16]) * 8, dur: 0.05, type: 'square', vol: 0.014, at });
    },
  };

  JR.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new JR.Bot(this.rng.seed) : null;
      this.world = new DA.World('hazards', 'coins', 'people', 'side');
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' }); // screen space, bright scene
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();

      this.t = 0; this.real = 0; this.dist = this.pdist = 0;
      this.boost = 1; this.speedNow = C.speed(0);
      const lane = LAST / 2;
      this.player = { lane, x: 0, px: 0, y: 0, py: 0, vx: 0, air: -1, invuln: 0, hopBuffer: 0, brake: 0, preno: 1 };
      this.leftLane = Array(R.lanes).fill(-9); // when the jeep was last inside each lane
      this.rows = []; this.genD = 1900; this.genLane = lane; this.genHop = false; this.queue = [];
      this.sideD = [-200, 0]; this.sideLast = ['', ''];
      this.streaks = Array.from({ length: 34 }, () => this.newStreak(this.fx.rng.range(0, 2200)));

      this.kabig = C.kabig.start; this.seated = 0; this.pasahero = 0; this.puno = 0;
      this.score = 0; this.coins = 0; this.near = 0; this.insane = 0; this.hits = 0; this.cause = 'traffic';
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.seatPop = 0; this.slowCd = 0;
      this.zone = -1; this.banner = null; this.flash = 0; this.flashColor = '#ffffff';
      this.hurt = 0; this.edge = { side: 0, left: 0 };
      this.survived = false; this.dead = false; this.deadFor = 0;
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new JR.PauseScene(this)); }

    get metres() { return this.dist / R.unitsPerMetre; }
    get kmh() { return (this.speedNow / R.unitsPerMetre) * 3.6; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    /** Next hazard row that has not reached the jeep yet. */
    nextRow() { return this.rows[0]; }
    // Used by tools/simulate.js and tools/record.js
    status() { return `zone ${this.zone + 1}, ${Math.floor(this.metres)} m, ${Math.round(this.kmh)} km/h, ${this.pasahero} pasahero`; }
    report() { return `${String(Math.floor(this.metres)).padStart(5)} m  hits ${this.hits}  near ${this.near} (${this.insane} insane)  pasahero ${this.pasahero}  puno ${this.puno}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}  ended by ${this.cause}`; }

    // ---- Step ---------------------------------------------------------------
    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new JR.PauseScene(this));
      this.real += rdt;
      const dt = this.time.advance(rdt);
      this.pdist = this.dist; p.px = p.x; p.py = p.y;

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.4);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.edge.left = Math.max(0, this.edge.left - rdt * 3.5);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.seatPop = Math.max(0, this.seatPop - rdt * 4);
      this.slowCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      app.audio.update(this.dead ? 0 : this.t > 120 ? 2 : this.t > 30 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) { this.t += dt; this.boost = DA.lerp(this.boost, 1, DA.damp(1.3, dt)); }
        else this.boost *= Math.exp(-2.6 * dt);
        this.speedNow = C.speed(this.t) * this.boost * (1 - M.brakePower * p.brake);
        const step = this.speedNow * dt;
        this.dist += step;
        this.generate(); this.scenery();
        if (!this.dead) { this.drive(dt); this.collide(); this.progress(step); }
        this.fx.update(dt);
        for (const s of this.streaks) if (s.d < this.dist - 430) Object.assign(s, this.newStreak(this.dist + 2200));
        this.world.sweep();
      }
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.8 && !this.overShown) { this.overShown = true; app.scenes.push(new JR.GameOverScene(this)); }
      }
    }

    progress(step) {
      this.score += (step / R.unitsPerMetre) * 5 * this.comboMul();
      const next = C.zones[this.zone + 1];
      if (next && this.t >= next.at) {
        this.zone++;
        const last = next.at >= C.goalTime;
        if (last) this.survived = true;
        if (this.zone > 0) { this.flashScreen('#ffffff', last ? 0.9 : 0.5); this.cam.shake(last ? 0.7 : 0.3); this.cam.zoomPunch(0.1); }
        this.say(next.name, last ? W.milestone : this.zone ? Math.round(this.kmh) + ' KM/H NA TAYO' : 'IWAS - TALON - PRENO', next.alarm ? P.alert : P.yellow, last ? 2.6 : 1.8);
        if (last) { DA.sfx.milestone(); DA.sfx.voice('uwi'); } else DA.sfx.horn({ big: true });
      }
    }

    // ---- Driving --------------------------------------------------------------
    /** Turns keys, swipes or the bot into moves. */
    controls() {
      if (this.bot) return this.bot.act(this);
      const i = this.app.input, s = i.stick;
      const out = {
        steer: (i.pressed('KeyD', 'ArrowRight') ? 1 : 0) - (i.pressed('KeyA', 'ArrowLeft') ? 1 : 0),
        hop: i.pressed('KeyW', 'ArrowUp', 'Space'), brake: i.held('KeyS', 'ArrowDown'),
      };
      if (s) { // swipe sideways or up; drag down and hold to brake
        const dx = s.x - s.ox, dy = s.y - s.oy;
        if (dy > 45 && dy > Math.abs(dx)) out.brake = true;
        else if (Math.max(Math.abs(dx), -dy) > 45) {
          if (Math.abs(dx) > -dy) out.steer = Math.sign(dx); else out.hop = true;
          s.ox = s.x; s.oy = s.y;
        }
      }
      return out;
    }

    drive(dt) {
      const p = this.player, c = this.controls(), A = JR.Art;
      if (c.steer) {
        const to = DA.clamp(p.lane + c.steer, 0, LAST);
        if (to !== p.lane) { p.lane = to; DA.sfx.whoosh(); }
      }
      const goal = JR.laneX(p.lane), max = (R.laneW / M.laneTime) * dt, dx = DA.clamp(goal - p.x, -max, max);
      p.vx = DA.lerp(p.vx, dx / dt, DA.damp(16, dt));
      p.x += dx;
      for (let l = 0; l <= LAST; l++) if (Math.abs(p.x - JR.laneX(l)) < 42 + M.halfWidth) this.leftLane[l] = this.t;

      // Preno: a short supply of brakes that slowly comes back
      const braking = c.brake && p.preno > 0 && p.air < 0;
      if (braking && p.brake < 0.1) DA.sfx.brake();
      p.brake = DA.lerp(p.brake, braking ? 1 : 0, DA.damp(18, dt));
      p.preno = DA.clamp(p.preno + (braking ? -dt / M.brakeTime : dt / M.brakeRefill), 0, 1);

      if (c.hop) p.hopBuffer = 0.12;
      p.hopBuffer -= dt;
      if (p.hopBuffer > 0 && p.air < 0) { p.air = 0; p.hopBuffer = 0; DA.sfx.jump(); }
      if (p.air >= 0) {
        p.air += dt;
        if (p.air >= M.airTime) {
          p.air = -1; p.y = 0;
          this.cam.shake(0.1);
          this.fx.burst(A.sx(p.x, 0), A.sy(0, 0), { count: 12, speed: 340, size: 13, life: 0.4, color: '#e2d2b0' });
          DA.sfx.land();
        } else { const k = p.air / M.airTime; p.y = 4 * M.hopHeight * k * (1 - k); }
      } else if (this.fx.rng.chance(braking ? 0.9 : 0.35)) { // tyre dust, and diesel smoke
        const side = this.fx.rng.chance(0.5) ? 1 : -1;
        this.fx.emit(A.sx(p.x + side * 44, 0), A.sy(4, 0), -p.vx * 0.2 + side * 40, 190, 0.4, braking ? 20 : 13, braking ? '#f4efe4' : '#d9c8a4');
      }
      p.invuln = Math.max(0, p.invuln - dt);
    }
    newStreak(d) { const r = this.fx.rng, side = r.chance(0.5) ? 1 : -1; return { x: side * r.range(270, 420), h: r.range(4, 110), d: d + r.range(0, 700) }; }

    // ---- Street generator -------------------------------------------------------
    generate() {
      while (this.genD < this.dist + R.viewDist) {
        // Difficulty is judged for the moment the row will be reached.
        const t = this.t + (this.genD - this.dist) / C.speed(this.t);
        if (!this.queue.length) this.pickPattern(t);
        const { cells, gapMul } = this.queue.shift();
        // Easiest lane to reach; barya lead there, so a fair route is always shown.
        let safe = -1, best = Infinity;
        for (let l = 0; l <= LAST; l++) {
          if (cells[l] !== '.' && !LOW.includes(cells[l])) continue;
          const cost = Math.abs(l - this.genLane) + (cells[l] === '.' ? 0 : 0.6) + this.rng.range(0, 1.5);
          if (cost < best) { best = cost; safe = l; }
        }
        const hop = cells[safe] !== '.';
        let gap = Math.max(C.rowGap(t) * gapMul, Math.abs(safe - this.genLane) * M.laneTime + C.mercy(t));
        if (hop && this.genHop) gap = Math.max(gap, M.airTime + 0.06); // land before the next hop
        const d = this.genD + gap * C.speed(t);
        this.addRow(d, cells, safe);
        if (this.rng.chance(C.coins.chance)) this.addCoins(this.genD, d, this.genLane, safe, hop);
        if ((safe === 0 || safe === LAST) && this.rng.chance(C.pasahero.chance)) {
          this.world.add('people', { d: d + 50, x: Math.sign(safe - 1) * (HALF + 34), y: 0, lane: safe, v: this.rng.int(0, 3) });
        }
        this.genD = d; this.genLane = safe; this.genHop = hop;
      }
    }
    pickPattern(t) {
      const flip = this.rng.chance(0.5);
      const [p] = this.rng.sample(C.patterns.filter((q) => t >= q.from && t < (q.until || Infinity)), 1, (q) => q.weight);
      p.rows.forEach((row, i) => this.queue.push({ cells: flip ? [...row].reverse().map((ch) => FLIP[ch] || ch).join('') : row, gapMul: i ? p.gap || 1 : 1 }));
    }
    addRow(d, cells, safe) {
      this.rows.push({ d, cells, safe });
      const r = this.fx.rng;
      let v = r.int(0, 9);
      for (let l = 0; l <= LAST; ) {
        const ch = cells[l];
        let w = 1;
        if (ch === '=') while (cells[l + w] === ch) w++; // one wide flood
        if (ch !== '.') {
          const x = JR.laneX(l + (w - 1) / 2), from = COMES_FROM[ch];
          this.world.add('hazards', { kind: KIND[ch], w, d, x, y: 0, v: (v += r.int(1, 3)), from: from ? x + from : null, dir: from ? -Math.sign(from) : r.chance(0.5) ? 1 : -1 });
        }
        l += w;
      }
    }
    addCoins(d0, d1, l0, l1, hop) {
      const n = C.coins.perRow;
      for (let i = 1; i <= n; i++) {
        const k = i / (n + (hop ? 0 : 1)); // for hops the last coin floats over the hazard
        this.world.add('coins', { x: JR.laneX(k < 0.45 ? l0 : l1), y: 0, h: hop && i === n ? 135 : 38, d: DA.lerp(d0, d1, k) });
      }
    }
    /** Shops, trees and tambays down both sides; cosmetic, so it uses fx.rng. */
    scenery() {
      const r = this.fx.rng;
      for (const s of [0, 1]) while (this.sideD[s] < this.dist + R.viewDist) {
        const t = this.t + (this.sideD[s] - this.dist) / this.speedNow;
        const zone = C.zones.filter((z) => z.at <= Math.max(0, t)).pop();
        let kind = r.weighted(zone.side);
        if (kind === this.sideLast[s]) kind = r.weighted(zone.side); // avoid twins next door
        this.sideLast[s] = kind;
        this.sideD[s] += C.shops[kind] ? 520 : kind === 'simbahan' ? 620 : 400;
        this.world.add('side', { kind, v: r.int(0, 5), side: s ? 1 : -1, d: this.sideD[s], x: 0, y: 0 });
      }
      for (const o of this.world.get('side')) if (o.d < this.dist - 200) o.dead = true;
    }

    // ---- Contact ------------------------------------------------------------------
    collide() {
      const p = this.player;
      while (this.rows.length && this.rows[0].d <= this.dist) this.passRow(this.rows.shift());
      for (const h of this.world.get('hazards')) if (h.d < this.dist - 340) h.dead = true;
      for (const o of this.world.get('coins')) {
        if (o.d > this.dist + 30) continue;
        if (o.d < this.dist - 160) o.dead = true;
        else if (!o.passed) {
          if (o.d <= this.dist) o.passed = true;
          if (Math.abs(o.x - p.x) < 62 && Math.abs(o.h - 38 - p.y) < 105) { o.dead = true; this.collectCoin(); }
        }
      }
      for (const o of this.world.get('people')) {
        if (o.d < this.dist - 260) o.dead = true;
        else if (!o.passed && o.d <= this.dist) { o.passed = true; if (Math.abs(p.x - JR.laneX(o.lane)) < 62) { o.dead = true; this.pickUp(o); } }
      }
    }

    passRow(row) {
      const p = this.player, N = C.nearMiss, reach = 42 + M.halfWidth;
      let near = Infinity, side = 0, hit = null;
      for (let l = 0; l <= LAST; l++) {
        const ch = row.cells[l], x = JR.laneX(l);
        if (ch === '.') continue;
        const over = Math.abs(p.x - x) < reach;
        if (LOW.includes(ch)) {
          if (!over) continue;
          if (p.y > M.clearHeight) near = Math.min(near, p.air); else hit = KIND[ch];
        } else if (over) hit = KIND[ch];
        else if (this.t - this.leftLane[l] < near) { near = this.t - this.leftLane[l]; side = Math.sign(x - p.x); }
      }
      DA.sfx.pass();
      if (hit) return this.crash(hit);
      if (near < N.window && p.invuln <= 0) this.nearMiss(near < N.insane, side);
    }

    nearMiss(insane, side) {
      const N = C.nearMiss, A = JR.Art, p = this.player, r = this.fx.rng;
      const X = A.sx(p.x + side * 50, 0), Y = A.sy(p.y + 50, 0), pts = Math.round(N.points * (insane ? 2 : 1) * this.comboMul());
      this.near++; if (insane) this.insane++;
      this.score += pts;
      this.addCombo(N.combo * (insane ? 2 : 1));
      this.fx.burst(X, Y, { count: insane ? 34 : 20, speed: insane ? 1100 : 800, size: 8, life: 0.45, color: P.yellow, shape: 'spark', angle: Math.PI / 2 + side * 0.5, spread: 2.4 });
      this.fx.burst(X, Y, { count: 14, speed: 560, size: 10, life: 0.4, color: P.orange });
      this.fx.ring(X, Y, { from: 20, to: insane ? 190 : 130, life: 0.3, color: '#ffffff', width: 12 });
      const word = r.pick(insane ? W.insane : W.near), size = Math.min(insane ? 7 : 6.5, 560 / DA.textWidth(word, 1));
      const half = (DA.textWidth(word, size) * 0.72), tx = DA.clamp(A.sx(p.x, 0), half + 10, this.app.view.w - half - 10); // long words stay on screen
      this.fx.text(tx, A.sy(p.y + 235, 0), word, { color: insane ? '#ffffff' : P.yellow, size, life: 0.85 });
      this.fx.text(tx, A.sy(p.y + 192, 0), '+' + pts, { color: P.yellow, size: 3.4, life: 0.85 });
      this.edge = { side, left: 1 };
      this.cam.shake(insane ? 0.42 : 0.26);
      this.cam.zoomPunch(insane ? 0.07 : 0.03);
      if (this.slowCd <= 0) { this.slowCd = N.slowmoEvery; this.time.slowmo(insane ? 0.3 : 0.5, insane ? 0.16 : 0.09); }
      DA.sfx.near({ big: insane }); DA.sfx.voice(insane ? 'daplis' : 'lusot'); if (insane) DA.sfx.horn();
    }

    addCombo(n) {
      const before = this.comboMul();
      this.combo += n; this.comboPop = 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (this.comboMul() > before) DA.sfx.combo({ step: this.comboMul() });
      if (this.comboMul() > before) this.fx.text(this.app.view.w / 2, this.app.view.h * 0.56, 'x' + this.comboMul(), { color: P.yellow, size: 11, life: 0.8, rise: 40 });
    }

    collectCoin() {
      const A = JR.Art, p = this.player, X = A.sx(p.x, 0), Y = A.sy(p.y + 60, 0);
      this.coins++; this.score += Math.round(C.coins.points * this.comboMul()); this.addCombo(1);
      this.fx.burst(X, Y, { count: 7, speed: 480, size: 9, life: 0.35, color: P.coin });
      this.fx.ring(X, Y, { from: 20, to: 80, life: 0.2, color: '#fff3b0', width: 6 });
      DA.sfx.coin({ step: this.combo });
    }

    pickUp(o) {
      const A = JR.Art, p = this.player, G = C.pasahero, side = Math.sign(o.x), X = A.sx(p.x + side * 60, 0), Y = A.sy(70, 0);
      const pts = Math.round(G.points * this.comboMul());
      this.pasahero++; this.seated++; this.score += pts; this.seatPop = 1;
      this.addCombo(G.combo);
      this.fx.burst(X, Y, { count: 16, speed: 460, size: 9, life: 0.45, color: P.green });
      this.fx.ring(X, Y, { from: 20, to: 120, life: 0.3, color: '#ffffff', width: 9 });
      this.fx.text(A.sx(p.x - side * 40, 0), A.sy(190, 0), this.fx.rng.pick(W.para), { color: '#ffffff', size: 4, life: 1 });
      this.cam.shake(0.08);
      DA.sfx.pickup(); DA.sfx.voice('para');
      if (this.seated >= C.seats) this.fullJeep();
    }
    /** Every seat taken: big payout, everyone gets off, and one kabig is restored. */
    fullJeep() {
      const v = this.app.view, pts = Math.round(C.puno.points * this.comboMul());
      this.seated = 0; this.puno++; this.score += pts;
      const more = this.kabig < C.kabig.max;
      if (more) this.kabig++;
      this.say(W.puno, (more ? '+1 KABIG   ' : '') + '+' + pts.toLocaleString('en-US'), '#7dffa0', 1.7);
      this.flashScreen(P.yellow, 0.5); this.cam.shake(0.3); this.cam.zoomPunch(0.08);
      for (const c of [P.red, P.yellow, P.blue, P.green, '#ffffff']) this.fx.burst(v.w / 2, v.h * 0.35, { count: 18, speed: 900, size: 14, life: 1, color: c });
      DA.sfx.horn({ big: true }); DA.sfx.levelup();
    }

    crash(kind) {
      const p = this.player, A = JR.Art, v = this.app.view;
      if (p.invuln > 0) return;
      const X = A.sx(p.x, 0), Y = A.sy(p.y + 50, 0);
      this.hits++; this.hurt = 1; this.cause = kind;
      this.fx.burst(X, Y, { count: 40, speed: 900, size: 15, life: 0.7, color: COLOR[kind] });
      this.fx.burst(X, Y, { count: 18, speed: 1200, size: 8, life: 0.4, color: '#ffffff', shape: 'spark' });
      if (kind === 'baha') DA.sfx.splash(); else if (kind === 'lubak') DA.sfx.thud(); else DA.sfx.crash();
      if (this.kabig <= 0) return this.die(X, Y);
      this.kabig--;
      const word = W.hit[kind], size = Math.min(6, 600 / DA.textWidth(word, 1));
      this.fx.text(v.w / 2, A.sy(230, 0), word, { color: P.alert, size, life: 1.2 });
      this.combo = 0;
      p.invuln = M.invuln;
      this.boost = C.hitSlowdown;
      this.cam.shake(0.8);
      this.flashScreen(P.danger, 0.55);
      this.time.hitstop(0.09); this.time.slowmo(0.4, 0.3);
      if (this.kabig === 0) this.say(W.lastHit[0], W.lastHit[1], P.alert, 1.6);
    }

    die(X, Y) {
      this.dead = true;
      this.time.hitstop(0.22); this.time.slowmo(0.25, 1.3);
      this.cam.shake(1); this.cam.zoomPunch(0.22);
      this.flashScreen('#ffffff', 1);
      for (const c of [P.red, P.yellow, P.blue, P.chrome, P.green]) this.fx.burst(X, Y, { count: 34, speed: 1000, size: 16, life: 1.3, color: c });
      for (let i = 0; i < 3; i++) this.fx.ring(X, Y, { from: 10, to: 240 + i * 180, life: 0.6 + i * 0.2, color: i % 2 ? '#ffffff' : P.yellow, width: 20 });
      this.app.audio.playMusic(null);
      DA.sfx.boom({ big: true }); DA.sfx.fail();
    }

    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** Zone colours, blended over the first two seconds of each zone. */
    look() {
      const z = C.zones[Math.max(0, this.zone)], q = C.zones[Math.max(0, this.zone - 1)];
      const f = DA.clamp((this.t - z.at) / 2, 0, 1), k = Math.round(f * 6) / 6; // few steps: colours key cached sprites
      const out = { rain: z.rain, city: k < 0.5 ? q.city : z.city, wet: (z.rain ? f : 0) + (q.rain ? 1 - f : 0) * (q === z ? 0 : 1) };
      for (const c of ['top', 'low', 'land', 'road']) out[c] = DA.mix(q[c], z[c], k);
      out.hills = k < 0.5 ? q.hills : z.hills;
      return out;
    }

    // ---- Drawing --------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, { cam, player: p } = this, A = JR.Art, T = this.real;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      const dist = DA.lerp(this.pdist, this.dist, alpha), x = DA.ix(p, alpha), y = DA.iy(p, alpha);
      const rush = DA.clamp((this.speedNow - 900) / 1800, 0, 1.3), look = this.look();
      const bend = C.camera.bend * Math.sin(dist / 7000) * (0.5 + rush * 0.5);
      A.setView(view, bend, rush);

      cam.snap(view.w / 2, view.h / 2);
      cam.begin(ctx, view, 1);
      ctx.translate(view.w / 2, view.h * 0.8);
      ctx.rotate(DA.clamp(-p.vx / 32000, -0.035, 0.035));
      const rumble = 0.4 + rush * rush * 1.6; // rough road
      ctx.scale(1.05, 1.05);
      ctx.translate(-view.w / 2 - x * 0.2 + Math.sin(T * 71) * rumble, -view.h * 0.8 + Math.sin(T * 83) * rumble);

      A.backdrop(ctx, look, T, -bend * 5 - x * 0.1);
      A.ground(ctx, look, dist, this.zone >= 5 ? 1 : 0);

      // Everything standing on the street, far to near
      const items = [], far = dist + R.viewDist;
      for (let d = Math.ceil((dist - 330) / 700) * 700; d < far; d += 700) { items.push({ z: d - dist, post: true }); if (d % 2100 === 0) items.push({ z: d - dist + 5, flags: true }); }
      for (const o of this.world.get('side')) items.push({ z: o.d - dist, side: o });
      for (const o of this.world.get('coins')) if (!o.dead) items.push({ z: o.d - dist, coin: o });
      for (const o of this.world.get('people')) if (!o.dead) items.push({ z: o.d - dist, tao: o });
      for (const h of this.world.get('hazards')) {
        const z = h.d - dist; // crossers reach their final lane just before you do
        h.sx = h.from === null ? h.x : DA.lerp(h.x, h.from, DA.clamp((z - 350) / 1500, 0, 1));
        items.push({ z, hazard: h });
      }
      items.push({ z: 0, me: true });
      items.sort((a, b) => b.z - a.z);
      for (const it of items) {
        if (it.side) A.roadside(ctx, it.side, it.z);
        else if (it.hazard) A.hazard(ctx, it.hazard, it.z, T);
        else if (it.coin) A.coin(ctx, it.coin, it.z, T);
        else if (it.tao) A.pasahero(ctx, it.tao, it.z, T);
        else if (it.post) { A.post(ctx, it.z, -1, 700); A.post(ctx, it.z, 1, 700); }
        else if (it.flags) A.banderitas(ctx, it.z);
        else if (!this.dead) A.player(ctx, x, y, p, T, Math.ceil((this.seated / C.seats) * 6));
      }
      A.streaks(ctx, this.streaks, dist, 50 + rush * 330, 0.25 + rush * 0.35);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      A.rain(ctx, T, look.wet * 0.8);
      JR.HUD.render(ctx, this, view, rush);
    }
  };
})(window.DA, window.JR);
