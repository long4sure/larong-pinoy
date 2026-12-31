/* neon-dash/play.js - the playing scene: road generator, moves, collisions, juice. */
(function (DA, ND) {
  'use strict';
  const C = ND.CONFIG, P = C.palette, R = C.road, M = C.player;
  const LAST = R.lanes - 1;
  const PASSABLE = '.-=';

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4;
      const f = (n) => S.root * Math.pow(2, (n + [0, 0, 3, -2][bar]) / 12);
      au.tone({ freq: f(S.bass[s]) * (s % 2 ? 2 : 1), dur: 0.1, type: 'sawtooth', vol: 0.075, at });
      if (s % 4 === 0) au.tone({ freq: 165, to: 40, dur: 0.14, type: 'sine', vol: 0.32, at });
      if (s % 2 === 1 || intensity > 1) au.noise({ dur: 0.03, vol: 0.05, cutoff: 8000, type: 'highpass', at });
      if (s % 8 === 4) au.noise({ dur: 0.11, vol: 0.12, cutoff: 3000, at });
      if (intensity > 0 && s % 2 === 0) au.tone({ freq: f(S.lead[(i / 2) % 8]) * 4, dur: 0.08, type: 'square', vol: 0.022, at });
    },
  };

  ND.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new ND.Bot(this.rng.seed) : null;
      this.world = new DA.World('hazards', 'orbs');
      this.fx = new DA.Particles({ max: 700 }); // lives in screen space
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.grid = new DA.WarpGrid(1600, 2500, 100);

      this.t = 0; this.real = 0;
      this.dist = this.pdist = 0;
      this.boost = 1; this.speedNow = C.speed(0);
      const lane = LAST / 2;
      this.player = { lane, x: 0, px: 0, y: 0, py: 0, vx: 0, air: -1, slide: 0, invuln: 0, jumpBuffer: 0, slid: -9 };
      this.leftLane = Array(R.lanes).fill(-9); // when the player was last inside each lane
      this.trail = [];
      this.rows = []; this.genD = 1900; this.genT = 0; this.genLane = lane; this.genMove = null; this.queue = [];
      this.streaks = Array.from({ length: 70 }, () => this.newStreak(this.fx.rng.range(0, 2600)));

      this.shields = C.shields.start; this.charge = 0;
      this.score = 0; this.orbs = 0; this.near = 0; this.insane = 0; this.hits = 0;
      this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.slowCd = 0;
      this.zone = -1; this.banner = null; this.flash = 0; this.flashColor = '#ffffff';
      this.hurt = 0; this.edge = { side: 0, left: 0, color: P.gold };
      this.survived = false; this.dead = false; this.deadFor = 0;
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new ND.PauseScene(this)); }

    get metres() { return this.dist / R.unitsPerMetre; }
    get kmh() { return (this.speedNow / R.unitsPerMetre) * 3.6; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    /** Next hazard row that has not reached the player yet. */
    nextRow() { return this.rows[0]; }
    // Used by tools/simulate.js and tools/record.js
    status() { return `zone ${this.zone + 1}, ${Math.floor(this.metres)} m, ${Math.round(this.kmh)} km/h`; }
    report() { return `${String(Math.floor(this.metres)).padStart(6)} m  hits ${this.hits}  near ${this.near} (${this.insane} insane)  orbs ${this.orbs}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }

    // ---- Step ---------------------------------------------------------------
    update(rdt) {
      const { app, player: p } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new ND.PauseScene(this));
      this.real += rdt;
      const dt = this.time.advance(rdt);
      this.pdist = this.dist; p.px = p.x; p.py = p.y;

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.4);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.edge.left = Math.max(0, this.edge.left - rdt * 3.5);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.slowCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      app.audio.update(this.dead ? 0 : this.t > 120 ? 2 : this.t > 30 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) { this.t += dt; this.boost = DA.lerp(this.boost, 1, DA.damp(1.3, dt)); }
        else this.boost *= Math.exp(-2.6 * dt);
        this.speedNow = C.speed(this.t) * this.boost;
        const step = this.speedNow * dt, cell = this.grid.cell * 2;
        const shifts = Math.floor((this.dist + step) / cell) - Math.floor(this.dist / cell);
        this.dist += step;
        for (let i = 0; i < shifts; i++) this.grid.shiftRows();
        this.generate();
        if (!this.dead) { this.steer(dt); this.collide(); this.progress(dt, step); if (!this.dead) DA.sfx.engine(this.speedNow / C.speed(C.goalTime)); }
        this.updateTrail(dt, step);
        this.grid.update(dt);
        this.fx.update(dt);
        for (const s of this.streaks) if (s.d < this.dist - 430) Object.assign(s, this.newStreak(this.dist + 2600));
        this.world.sweep();
      }
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.8 && !this.overShown) { this.overShown = true; app.scenes.push(new ND.GameOverScene(this)); }
      }
    }

    progress(dt, step) {
      this.score += (step / R.unitsPerMetre) * this.comboMul();
      const next = C.zones[this.zone + 1];
      if (next && this.t >= next.at) {
        this.zone++;
        const last = this.t >= C.goalTime;
        if (last) this.survived = true;
        if (this.zone > 0) { this.flashScreen(next.sun, last ? 1 : 0.6); this.cam.shake(last ? 0.8 : 0.4); this.cam.zoomPunch(0.12); }
        this.say(next.name, last ? C.words.goal : this.zone ? Math.round(this.kmh) + ' KM/H' : C.words.start, next.alarm ? P.danger : next.sun, last ? 2.6 : 1.7);
        if (last) { DA.sfx.milestone(); DA.sfx.voice('uwi'); } else if (next.alarm) DA.sfx.siren(); else DA.sfx.alert();
      }
    }

    // ---- Player -------------------------------------------------------------
    /** Turns keys, swipes or the bot into moves. */
    controls() {
      if (this.bot) return this.bot.act(this);
      const i = this.app.input, s = i.stick;
      const out = {
        steer: (i.pressed('KeyD', 'ArrowRight') ? 1 : 0) - (i.pressed('KeyA', 'ArrowLeft') ? 1 : 0),
        jump: i.pressed('KeyW', 'ArrowUp', 'Space'), slide: i.pressed('KeyS', 'ArrowDown'),
      };
      if (s) { // swipe: each 45 units of travel is one move
        const dx = s.x - s.ox, dy = s.y - s.oy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 45) {
          if (Math.abs(dx) > Math.abs(dy)) out.steer = Math.sign(dx); else if (dy < 0) out.jump = true; else out.slide = true;
          s.ox = s.x; s.oy = s.y;
        }
      }
      return out;
    }

    steer(dt) {
      const p = this.player, c = this.controls();
      if (c.steer) {
        const to = DA.clamp(p.lane + c.steer, 0, LAST);
        if (to !== p.lane) {
          p.lane = to;
          this.grid.impulse(p.x + 800, 230, 260, -c.steer * 300);
          DA.sfx.whoosh();
        }
      }
      const goal = ND.laneX(p.lane), max = (R.laneW / M.laneTime) * dt, dx = DA.clamp(goal - p.x, -max, max);
      p.vx = DA.lerp(p.vx, dx / dt, DA.damp(18, dt));
      p.x += dx;
      for (let l = 0; l <= LAST; l++) if (Math.abs(p.x - ND.laneX(l)) < 42 + M.halfWidth) this.leftLane[l] = this.t;

      if (c.jump) p.jumpBuffer = 0.12;
      p.jumpBuffer -= dt;
      p.slide -= dt;
      if (p.jumpBuffer > 0 && p.air < 0) {
        p.air = 0; p.slide = 0; p.jumpBuffer = 0;
        DA.sfx.jump();
      }
      if (c.slide) {
        p.slide = M.slideTime; p.slid = this.t;
        if (p.air >= 0) p.air = Math.max(p.air, M.airTime * 0.9); // slam down out of a jump
        DA.sfx.slide();
      }
      if (p.air >= 0) {
        p.air += dt;
        if (p.air >= M.airTime) {
          p.air = -1; p.y = 0; DA.sfx.land();
          this.grid.impulse(p.x + 800, 230, 300, 420);
          this.fx.burst(ND.Art.sx(p.x, 0), ND.Art.sy(0, 0), { count: 10, speed: 320, size: 6, life: 0.3, color: P.trail });
        } else { const k = p.air / M.airTime; p.y = 4 * M.jumpHeight * k * (1 - k); }
      }
      p.invuln = Math.max(0, p.invuln - dt);
    }

    updateTrail(dt, step) {
      for (const q of this.trail) q.back += step;
      if (!this.dead) this.trail.unshift({ x: this.player.x, h: this.player.y, back: 0 });
      this.trail = this.trail.filter((q, i) => i < 14 && q.back < 400);
    }
    newStreak(d) {
      const r = this.fx.rng, side = r.chance(0.5) ? 1 : -1;
      return { x: side * r.range(300, 1100), h: r.range(10, 700), d: d + r.range(0, 700), white: r.chance(0.35) };
    }

    // ---- Road generator -----------------------------------------------------
    /** Keeps the road filled up to the view distance, one row at a time. */
    generate() {
      while (this.genD < this.dist + R.viewDist) {
        // Difficulty is judged for the moment the row will be reached.
        const t = this.t + (this.genD - this.dist) / C.speed(this.t);
        if (!this.queue.length) this.pickPattern(t);
        const { cells, gapMul } = this.queue.shift();
        // Safest-to-reach lane; orbs lead there, so a fair route is always shown.
        let safe = -1, best = Infinity;
        for (let l = 0; l <= LAST; l++) {
          if (!PASSABLE.includes(cells[l])) continue;
          const cost = Math.abs(l - this.genLane) + (cells[l] === '.' ? 0 : 0.6) + this.rng.range(0, 1.5);
          if (cost < best) { best = cost; safe = l; }
        }
        const move = cells[safe] === '.' ? null : cells[safe];
        let gap = Math.max(C.rowGap(t) * gapMul, Math.abs(safe - this.genLane) * M.laneTime + C.mercy(t));
        if (move === '-' && this.genMove === '-') gap = Math.max(gap, M.airTime + 0.06); // land before the next jump
        const v = C.speed(t), d = this.genD + gap * v;
        this.addRow(d, cells, safe);
        if (this.rng.chance(C.orbs.chance)) this.addOrbs(this.genD, d, this.genLane, safe, move);
        this.genD = d; this.genLane = safe; this.genMove = move;
      }
    }
    pickPattern(t) {
      const flip = this.rng.chance(0.5);
      const [p] = this.rng.sample(C.patterns.filter((q) => t >= q.from && t < (q.until || Infinity)), 1, (q) => q.weight);
      p.rows.forEach((row, i) => {
        const cells = flip ? [...row].reverse().map((ch) => (ch === '<' ? '>' : ch === '>' ? '<' : ch)).join('') : row;
        this.queue.push({ cells, gapMul: i ? p.gap || 1 : 1 });
      });
    }
    addRow(d, cells, safe) {
      this.rows.push({ d, cells, safe });
      const KIND = { '#': 'wall', '-': 'hurdle', '=': 'beam', '<': 'wall', '>': 'wall' };
      for (let l = 0; l <= LAST; ) {
        const ch = cells[l];
        let w = 1;
        if (ch === '#' || ch === '-' || ch === '=') while (cells[l + w] === ch) w++; // merge neighbours into one shape
        if (ch !== '.') {
          const x = ND.laneX(l + (w - 1) / 2);
          this.world.add('hazards', { kind: KIND[ch], w, d, x, y: 0, from: ch === '<' ? x + 200 : ch === '>' ? x - 200 : null });
        }
        l += w;
      }
    }
    addOrbs(d0, d1, l0, l1, move) {
      const n = C.orbs.perRow;
      for (let i = 1; i <= n; i++) {
        const k = i / (n + (move ? 0 : 1)); // for jumps the last orb floats over the hazard
        const lane = k < 0.45 ? l0 : l1;
        this.world.add('orbs', { x: ND.laneX(lane), y: 0, h: move === '-' && i === n ? 135 : 34, d: DA.lerp(d0, d1, k) });
      }
    }

    // ---- Contact ------------------------------------------------------------
    collide() {
      const p = this.player;
      while (this.rows.length && this.rows[0].d <= this.dist) this.passRow(this.rows.shift());
      for (const h of this.world.get('hazards')) if (h.d < this.dist - 420) h.dead = true;
      for (const o of this.world.get('orbs')) {
        if (o.d > this.dist + 30) continue;
        if (o.d < this.dist - 200) o.dead = true;
        else if (!o.passed) {
          if (o.d <= this.dist) o.passed = true;
          if (Math.abs(o.x - p.x) < 62 && Math.abs(o.h - 34 - p.y) < 110) { o.dead = true; this.collect(); }
        }
      }
    }

    passRow(row) {
      const p = this.player, N = C.nearMiss;
      const reach = 42 + M.halfWidth;
      let near = Infinity, side = 0, hit = null;
      for (let l = 0; l <= LAST; l++) {
        const ch = row.cells[l], x = ND.laneX(l);
        if (ch === '.') continue;
        const over = Math.abs(p.x - x) < reach;
        if (ch === '-' || ch === '=') {
          if (!over) continue;
          const ok = ch === '-' ? p.y > M.hurdleHeight : p.slide > 0 && p.y < 20;
          if (!ok) hit = ch === '-' ? 'hurdle' : 'beam';
          else near = Math.min(near, ch === '-' ? p.air : this.t - p.slid);
        } else if (over) hit = 'wall';
        else if (this.t - this.leftLane[l] < near) { near = this.t - this.leftLane[l]; side = Math.sign(x - p.x); }
      }
      DA.sfx.pass();
      if (hit) return this.crash(hit);
      if (near < N.window && p.invuln <= 0) this.nearMiss(near < N.insane, side);
    }

    nearMiss(insane, side) {
      const N = C.nearMiss, A = ND.Art, p = this.player;
      const X = A.sx(p.x + side * 50, 0), Y = A.sy(p.y + 40, 0), color = insane ? '#ffffff' : P.gold;
      this.near++; if (insane) this.insane++;
      const pts = Math.round(N.points * (insane ? 2 : 1) * this.comboMul());
      this.score += pts;
      this.addCombo(N.combo * (insane ? 2 : 1));
      this.fx.burst(X, Y, { count: insane ? 34 : 20, speed: insane ? 1100 : 800, size: 6, life: 0.45, color: P.gold, shape: 'spark', angle: Math.PI / 2 + side * 0.5, spread: 2.2 });
      this.fx.burst(X, Y, { count: 10, speed: 500, size: 8, life: 0.4, color: P.wall });
      this.fx.emit(X, Y, 0, 0, 0.2, 130, color, 'glow');
      this.fx.text(A.sx(p.x, 0), A.sy(p.y + 185, 0), this.pick(insane ? C.words.insane : C.words.near), { color, size: insane ? 7.5 : 5.5, life: 0.8 });
      this.fx.text(A.sx(p.x, 0), A.sy(p.y + 140, 0), '+' + pts, { color: P.gold, size: 3.4, life: 0.8 });
      this.edge = { side, left: 1, color: P.gold };
      this.cam.shake(insane ? 0.42 : 0.26);
      this.cam.zoomPunch(insane ? 0.07 : 0.03);
      this.grid.impulse(p.x + 800, 230, 420, insane ? 900 : 500);
      if (this.slowCd <= 0) { this.slowCd = N.slowmoEvery; this.time.slowmo(insane ? 0.3 : 0.5, insane ? 0.16 : 0.09); }
      DA.sfx.near({ big: insane }); DA.sfx.voice(insane ? 'daplis' : 'lusot');
    }

    /** Callouts take turns, without touching any random numbers. */
    pick(list) { return list[this.near % list.length]; }

    addCombo(n) {
      const before = this.comboMul();
      this.combo += n; this.comboPop = 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (this.comboMul() > before) DA.sfx.combo({ step: this.comboMul() });
      if (this.comboMul() > before) this.fx.text(this.app.view.w / 2, this.app.view.h * 0.56, C.words.mul + ' x' + this.comboMul(), { color: P.trail, size: 8, life: 0.8, rise: 40 });
    }

    collect() {
      const A = ND.Art, p = this.player;
      const X = A.sx(p.x, 0), Y = A.sy(p.y + 40, 0), pts = Math.round(C.orbs.points * this.comboMul());
      this.orbs++; this.score += pts; this.addCombo(1);
      this.fx.burst(X, Y, { count: 9, speed: 480, size: 7, life: 0.35, color: P.orb });
      this.fx.ring(X, Y, { from: 20, to: 85, life: 0.22, color: P.orb, width: 6 });
      if (this.combo % 5 === 0) this.fx.text(X + 70, Y - 30, '+' + pts, { color: P.orb, size: 3.2 });
      this.cam.shake(0.03);
      DA.sfx.coin({ step: this.combo });
      if (this.shields < C.shields.max && ++this.charge >= C.shields.orbsPerShield) {
        this.charge = 0; this.shields++;
        this.fx.ring(X, Y, { from: 30, to: 240, life: 0.5, color: P.trail, width: 16 });
        this.fx.text(X, Y - 90, C.words.helmet, { color: P.trail, size: 4.5, life: 1.1 });
        DA.sfx.life();
      }
    }

    crash(kind) {
      const p = this.player, A = ND.Art;
      if (p.invuln > 0) return;
      const X = A.sx(p.x, 0), Y = A.sy(p.y + 40, 0);
      this.hits++; this.hurt = 1;
      this.fx.burst(X, Y, { count: 46, speed: 900, size: 11, life: 0.7, color: P[kind] });
      this.fx.burst(X, Y, { count: 20, speed: 1200, size: 6, life: 0.4, color: '#ffffff', shape: 'spark' });
      this.grid.impulse(p.x + 800, 230, 700, 1600);
      DA.sfx.crash();
      if (this.shields <= 0) return this.die(X, Y);
      this.shields--;
      this.fx.text(X, Y - 100, this.combo >= C.combo.step ? C.words.comboLost : C.words.hit, { color: P.danger, size: 5, life: 1.1 });
      this.combo = 0;
      p.invuln = M.invuln;
      this.boost = C.hitSlowdown;
      this.cam.shake(0.8);
      this.flashScreen(P.danger, 0.7);
      this.time.hitstop(0.09); this.time.slowmo(0.4, 0.3);
      if (this.shields === 0) this.say(...C.words.last, P.danger, 1.5);
    }

    die(X, Y) {
      this.dead = true;
      this.time.hitstop(0.22); this.time.slowmo(0.25, 1.3);
      this.cam.shake(1); this.cam.zoomPunch(0.25);
      this.flashScreen('#ffffff', 1);
      for (const c of [P.trail, '#ffffff', P.wall, P.gold]) this.fx.burst(X, Y, { count: 50, speed: 1100, size: 13, life: 1.3, color: c });
      for (let i = 0; i < 3; i++) this.fx.ring(X, Y, { from: 10, to: 240 + i * 200, life: 0.6 + i * 0.2, color: i % 2 ? '#ffffff' : P.wall, width: 20 });
      this.app.audio.playMusic(null);
      DA.sfx.boom({ big: true }); DA.sfx.fail();
    }

    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** Zone colours, blended over the first two seconds of each zone. */
    look() {
      const z = C.zones[Math.max(0, this.zone)], q = C.zones[Math.max(0, this.zone - 1)];
      const k = Math.round(DA.clamp((this.t - z.at) / 2, 0, 1) * 6) / 6; // few steps: colours key cached sprites
      return { grid: DA.mix(q.grid, z.grid, k), sky: DA.mix(q.sky, z.sky, k), sun: DA.mix(q.sun, z.sun, k), alarm: z.alarm };
    }

    // ---- Drawing ------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, { cam, player: p } = this, A = ND.Art, T = this.real;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      const dist = DA.lerp(this.pdist, this.dist, alpha), x = DA.ix(p, alpha), y = DA.iy(p, alpha);
      const rush = DA.clamp((this.speedNow - 900) / 1900, 0, 1.3), look = this.look();
      const bend = C.camera.bend * Math.sin(dist / 7000) * (0.5 + rush * 0.5);
      A.setView(view, bend, rush);

      cam.snap(view.w / 2, view.h / 2);
      cam.begin(ctx, view, 1);
      // Lean into swerves, and rumble as the speed climbs.
      ctx.translate(view.w / 2, view.h * 0.8);
      ctx.rotate(DA.clamp(-p.vx / 26000, -0.045, 0.045) + bend * 0.0003);
      const rumble = rush * rush * 1.6;
      ctx.scale(1.05, 1.05);
      ctx.translate(-view.w / 2 - x * 0.16 + Math.sin(T * 71) * rumble, -view.h * 0.8 + Math.sin(T * 83) * rumble);

      A.backdrop(ctx, look, T, -bend * 5 - x * 0.12);
      A.floor(ctx, look, this.grid, dist, look.alarm);
      if (!this.dead) A.headlight(ctx, x, y);
      A.streaks(ctx, this.streaks, dist, 60 + rush * 420, look.sun, 0.35 + rush * 0.4);

      // Everything standing on the road, far to near
      const items = [];
      for (let d = Math.ceil((dist - 430) / 400) * 400; d < dist + R.viewDist; d += 400) items.push({ z: d - dist, arch: true, big: d % 2400 === 0, n: d / 400 });
      for (const o of this.world.get('orbs')) if (!o.dead) items.push({ z: o.d - dist, orb: o });
      for (const h of this.world.get('hazards')) {
        const z = h.d - dist;
        // Sliding walls settle into their final lane just before you reach them.
        h.sx = h.from === null ? h.x : DA.lerp(h.x, h.from, DA.clamp((z - 350) / 1500, 0, 1));
        items.push({ z, hazard: h });
      }
      items.push({ z: 0, me: true });
      items.sort((a, b) => b.z - a.z);
      for (const it of items) {
        if (it.arch) A.arch(ctx, it.z, look, it.big, it.n);
        else if (it.orb) A.orb(ctx, it.orb, it.z, T);
        else if (it.hazard) A.hazard(ctx, it.hazard, it.z, T);
        else if (!this.dead) {
          A.trail(ctx, this.trail, this.combo >= C.combo.step * 4 ? P.gold : P.trail);
          A.player(ctx, x, y, p, T, this.shields);
        }
      }
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      ND.HUD.render(ctx, this, view, rush);
    }
  };
})(window.DA, window.ND);
