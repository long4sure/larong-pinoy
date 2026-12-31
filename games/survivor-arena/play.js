/* survivor-arena/play.js - the playing scene: rules, combat, spawning, juice. */
(function (DA, SA) {
  'use strict';
  const C = SA.CONFIG, P = C.palette, A = C.arena;

  /** Player stats = base config with every owned upgrade applied. */
  const buildStats = (levels) => {
    const s = Object.assign({}, C.player);
    for (const u of C.upgrades) if (levels[u.id]) u.apply(s, levels[u.id]);
    return s;
  };

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4;
      const f = (n) => M.root * Math.pow(2, (n + [0, 0, -4, -2][bar]) / 12);
      if (s % 2 === 0 || intensity > 1) au.tone({ freq: f(M.bass[s]), dur: 0.13, type: 'sawtooth', vol: 0.09, at });
      if (s % 4 === 0) au.tone({ freq: 150, to: 38, dur: 0.16, type: 'sine', vol: 0.32, at });
      if (s % 4 === 2) au.noise({ dur: 0.04, vol: 0.06, cutoff: 7000, type: 'highpass', at });
      if (intensity > 0 && s % 2 === 0) au.tone({ freq: f(M.arp[(i / 2) % 8]) * 4, dur: 0.09, type: 'square', vol: 0.025, at });
      if (intensity > 1 && (s === 4 || s === 12)) au.noise({ dur: 0.12, vol: 0.13, cutoff: 2600, at });
    },
  };

  SA.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new SA.Bot(this.rng.seed) : null;
      this.world = new DA.World('enemies', 'bullets', 'enemyBullets', 'pickups');
      this.hash = new DA.SpatialHash(80);
      this.fx = new DA.Particles();
      this.cam = new DA.Camera(C.zoom);
      this.grid = new DA.WarpGrid(A.w, A.h, 60);
      this.time = new DA.TimeControl();

      this.levels = {}; // upgrade id -> level
      this.stats = buildStats(this.levels);
      this.player = { x: A.w / 2, y: A.h / 2, px: A.w / 2, py: A.h / 2, vx: 0, vy: 0, r: C.player.radius, hp: this.stats.maxHp, invuln: 0, aim: 0 };
      this.cam.snap(this.player.x, this.player.y);

      this.t = 0; this.real = 0;
      this.level = 1; this.xp = 0; this.need = C.xpForLevel(1);
      this.kills = 0; this.score = 0;
      this.combo = 0; this.comboLeft = 0; this.comboPop = 0; this.bestCombo = 0;
      this.fireCd = 0.4; this.novaCd = 1; this.chainCd = 1; this.orbitA = 0;
      this.arcs = []; this.saws = [];
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff';
      this.hurt = 0; this.ghostHp = 1; this.xpPop = 0;
      this.boss = null; this.survived = false; this.dead = false; this.deadFor = 0;
      this.spawner = new DA.Spawner({
        waves: C.waves, events: C.events, rng: this.rng,
        onWave: (w, i) => this.onWave(w, i),
        onSpawn: (type) => this.spawn(type),
        onEvent: (ev) => this.onEvent(ev),
      });
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new SA.PauseScene(this)); }

    // ---- Step ---------------------------------------------------------------
    update(rdt) {
      const { app } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new SA.PauseScene(this));
      this.real += rdt;
      this.world.snapshot();
      this.player.px = this.player.x; this.player.py = this.player.y;
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 2);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.xpPop = Math.max(0, this.xpPop - rdt * 5);
      this.ghostHp = Math.max(this.player.hp / this.stats.maxHp, this.ghostHp - rdt * 0.45);
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      app.audio.update(this.dead ? 0 : this.t > 125 ? 2 : this.t > 38 ? 1 : 0);

      if (dt > 0) {
        this.hash.rebuild(this.world.get('enemies'));
        if (!this.dead) this.updatePlayer(dt);
        this.updateEnemies(dt);
        this.updateBullets(dt);
        if (!this.dead) { this.updateWeapons(dt); this.updatePickups(dt); this.updateRun(dt); }
        this.fx.update(dt);
        this.grid.update(dt);
        for (const a of this.arcs) a.life -= dt;
        this.arcs = this.arcs.filter((a) => a.life > 0);
        this.world.sweep();
      }
      this.cam.follow(this.player, rdt, app.view, A);

      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new SA.GameOverScene(this)); }
      } else if (this.xp >= this.need && this.time.scale > 0) this.levelUp();
    }

    updateRun(dt) {
      this.t += dt;
      this.score += dt * 5;
      if (this.combo && (this.comboLeft -= dt) <= 0) this.combo = 0;
      this.spawner.update(dt, this.t, this.world.get('enemies').length, C.scaling.rate(this.t));
      if (!this.survived && this.t >= C.goalTime) {
        this.survived = true;
        this.say(...C.words.survived, P.gold, 3.2);
        this.flashScreen(P.gold, 0.9);
        this.cam.shake(0.7); this.cam.zoomPunch(0.15);
        this.shockwave(420, 900);
        this.score += 5000;
        DA.sfx.milestone(); DA.sfx.voice('uwi');
      }
    }

    updatePlayer(dt) {
      const p = this.player, s = this.stats;
      const ax = this.bot ? this.bot.axis(this) : this.app.input.axis();
      const k = DA.damp(16, dt);
      p.vx = DA.lerp(p.vx, ax.x * s.speed, k);
      p.vy = DA.lerp(p.vy, ax.y * s.speed, k);
      p.x = DA.clamp(p.x + p.vx * dt, p.r, A.w - p.r);
      p.y = DA.clamp(p.y + p.vy * dt, p.r, A.h - p.r);
      p.invuln = Math.max(0, p.invuln - dt);
      p.hp = Math.min(s.maxHp, p.hp + s.regen * dt);
      const v = Math.hypot(p.vx, p.vy);
      if (v > 60) {
        this.fx.emit(p.x - (p.vx / v) * p.r, p.y - (p.vy / v) * p.r, -p.vx * 0.25, -p.vy * 0.25, 0.32, 15, P.player, 'glow');
        this.grid.impulse(p.x, p.y, 90, v * 0.05);
      }
    }

    // ---- Weapons ------------------------------------------------------------
    nearest(x, y, range, skip) {
      let best = null, bd = range * range;
      this.hash.near(x, y, range, (e) => {
        if (skip && skip.has(e)) return false;
        const d = Math.max(0, DA.dist(e, { x, y }) - e.r); // edge distance: big targets count as close
        if (d * d < bd) { bd = d * d; best = e; }
        return false;
      });
      return best;
    }

    updateWeapons(dt) {
      const p = this.player, s = this.stats;
      const target = this.nearest(p.x, p.y, s.range);
      if (target) p.aim = Math.atan2(target.y - p.y, target.x - p.x);

      this.fireCd -= dt;
      if (target && this.fireCd <= 0) {
        this.fireCd = s.fireInterval;
        const lead = DA.dist(p, target) / s.bulletSpeed;
        const base = Math.atan2(target.y + target.vy * lead - p.y, target.x + target.vx * lead - p.x);
        for (let i = 0; i < s.projectiles; i++) {
          const a = base + (i - (s.projectiles - 1) / 2) * s.spread;
          const crit = this.rng.chance(s.crit);
          this.world.add('bullets', {
            x: p.x + Math.cos(a) * p.r, y: p.y + Math.sin(a) * p.r, a, r: s.bulletRadius * (crit ? 1.35 : 1),
            vx: Math.cos(a) * s.bulletSpeed, vy: Math.sin(a) * s.bulletSpeed,
            damage: s.damage * (crit ? s.critMul : 1), crit, pierce: s.pierce, life: 1.1, hit: null,
          });
        }
        this.fx.burst(p.x + Math.cos(base) * 24, p.y + Math.sin(base) * 24, { count: 4, speed: 260, life: 0.16, size: 4, color: P.bullet, shape: 'spark', angle: base, spread: 1 });
        DA.sfx.shot();
      }

      this.saws.length = 0;
      if (s.orbit) {
        this.orbitA += s.orbit.spin * dt;
        for (let i = 0; i < s.orbit.count; i++) {
          const a = this.orbitA + (i / s.orbit.count) * DA.TAU;
          const saw = { x: p.x + Math.cos(a) * s.orbit.radius, y: p.y + Math.sin(a) * s.orbit.radius, r: 17 };
          this.saws.push(saw);
          this.hash.near(saw.x, saw.y, saw.r, (e) => {
            if (this.t < e.sawReady || !DA.hitCircles(saw, e)) return false;
            e.sawReady = this.t + 0.32;
            this.damage(e, s.orbit.damage, a, 200, false);
            return false;
          });
        }
      }

      if (s.nova && (this.novaCd -= dt) <= 0) {
        this.novaCd = s.nova.every;
        this.fx.ring(p.x, p.y, { from: 20, to: s.nova.radius, life: 0.42, color: '#7a9bff', width: 16 });
        this.fx.ring(p.x, p.y, { from: 10, to: s.nova.radius * 0.8, life: 0.5, color: '#ffffff', width: 5 });
        this.grid.impulse(p.x, p.y, s.nova.radius * 1.5, 900);
        this.cam.shake(0.12);
        DA.sfx.pulse();
        this.hash.near(p.x, p.y, s.nova.radius, (e) => {
          if (DA.dist(e, p) < s.nova.radius + e.r) this.damage(e, s.nova.damage, DA.angleTo(p, e), 420, false);
          return false;
        });
      }

      if (s.chain && (this.chainCd -= dt) <= 0) {
        const hit = new Set(), pts = [{ x: p.x, y: p.y }];
        let from = p, range = 360;
        while (hit.size <= s.chain.jumps) {
          const e = this.nearest(from.x, from.y, range, hit);
          if (!e) break;
          hit.add(e); pts.push({ x: e.x, y: e.y });
          from = e; range = s.chain.range;
        }
        if (hit.size) {
          this.chainCd = s.chain.every;
          this.arcs.push({ pts, life: 0.24, max: 0.24 });
          for (const e of hit) { this.fx.burst(e.x, e.y, { count: 4, color: '#c79bff', shape: 'spark', speed: 300, life: 0.25 }); this.damage(e, s.chain.damage, 0, 0, false); }
          DA.sfx.zap();
        }
      }
    }

    updateBullets(dt) {
      for (const b of this.world.get('bullets')) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if ((b.life -= dt) <= 0) { b.dead = true; continue; }
        this.hash.near(b.x, b.y, b.r, (e) => {
          if ((b.hit && b.hit.has(e)) || !DA.hitCircles(b, e, 3)) return false;
          this.damage(e, b.damage, b.a, this.stats.knockback, b.crit);
          this.fx.burst(b.x, b.y, { count: 4, speed: 240, life: 0.2, size: 4, color: b.crit ? P.gold : P.bullet, shape: 'spark', angle: b.a + Math.PI, spread: 1.8 });
          if (b.pierce-- <= 0) { b.dead = true; return true; }
          (b.hit = b.hit || new Set()).add(e);
          return false;
        });
      }
      const p = this.player;
      for (const b of this.world.get('enemyBullets')) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if ((b.life -= dt) <= 0) b.dead = true;
        else if (!this.dead && DA.hitCircles(b, p, -3)) { b.dead = true; this.hitPlayer(b.damage, Math.atan2(b.vy, b.vx)); }
      }
    }

    damage(e, amount, angle, knock, crit) {
      if (e.dead) return;
      amount = Math.max(1, Math.round(amount * this.rng.range(0.9, 1.1)));
      e.hp -= amount;
      e.flash = 0.07;
      e.kx += (Math.cos(angle) * knock) / e.weight;
      e.ky += (Math.sin(angle) * knock) / e.weight;
      this.fx.text(e.x, e.y - e.r - 6, amount, { color: crit ? P.gold : '#ffffff', size: crit ? 5 : 3, life: crit ? 0.8 : 0.55 });
      if (crit) this.cam.shake(0.05);
      if (e === this.boss) DA.sfx.bossHit(); else DA.sfx.hit();
      if (e.hp <= 0) this.kill(e);
    }

    kill(e) {
      e.dead = true;
      const def = C.enemies[e.type], big = e.elite || e.type === 'boss' || e.type === 'tank';
      this.kills++;
      this.combo++; this.comboLeft = C.combo.window; this.comboPop = 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.score += def.score * (e.elite ? C.elite.score : 1) * this.comboMul();

      this.fx.burst(e.x, e.y, { count: big ? 26 : 11, speed: big ? 420 : 290, size: big ? 11 : 8, life: 0.55, color: e.color });
      this.fx.burst(e.x, e.y, { count: big ? 14 : 5, speed: big ? 620 : 420, size: 4, life: 0.3, color: '#ffffff', shape: 'spark' });
      this.fx.emit(e.x, e.y, 0, 0, 0.22, e.r * 3.4, e.color, 'glow');
      this.fx.ring(e.x, e.y, { from: e.r * 0.6, to: e.r * (big ? 5 : 2.6), life: big ? 0.45 : 0.28, color: e.color, width: big ? 12 : 5 });
      this.grid.impulse(e.x, e.y, e.r * 7, big ? 900 : 260);
      this.cam.shake(big ? 0.35 : 0.035);
      DA.sfx.kill({ step: this.combo });

      this.dropGem(e.x, e.y, def.xp + (e.elite ? C.elite.xp : 0));
      if (e.elite) {
        this.time.hitstop(0.09);
        if (C.drops.eliteHeart) this.dropPickup('heart', e.x - 26, e.y);
        if (C.drops.eliteMagnet) this.dropPickup('magnet', e.x + 26, e.y);
        DA.sfx.boom();
      } else if (this.rng.chance(C.drops.heartChance)) this.dropPickup('heart', e.x, e.y);
      if (def.splitInto && !this.dead) {
        for (let i = 0; i < def.splitCount; i++) {
          const a = (i / def.splitCount) * DA.TAU + this.rng.range(0, 1);
          const m = this.spawn(def.splitInto, e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14);
          m.kx = Math.cos(a) * 320; m.ky = Math.sin(a) * 320; m.age = 1;
        }
      }
      if (e === this.boss) this.bossDown(e);
    }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }

    bossDown(e) {
      this.boss = null;
      this.time.hitstop(0.18); this.time.slowmo(0.25, 0.9);
      this.cam.shake(1); this.cam.zoomPunch(0.2);
      this.flashScreen('#ffffff', 1);
      for (const c of [P.danger, P.gold, '#ffffff']) this.fx.burst(e.x, e.y, { count: 60, speed: 900, size: 14, life: 1.1, color: c });
      for (let i = 0; i < 4; i++) this.fx.ring(e.x, e.y, { from: 20, to: 260 + i * 170, life: 0.6 + i * 0.18, color: i % 2 ? P.gold : P.danger, width: 22 });
      this.grid.impulse(e.x, e.y, 900, 2600);
      for (let i = 0; i < 12; i++) this.dropGem(e.x + this.rng.range(-90, 90), e.y + this.rng.range(-90, 90), 5);
      this.dropPickup('heart', e.x, e.y + 30); this.dropPickup('magnet', e.x, e.y - 30);
      for (const b of this.world.get('enemyBullets')) b.dead = true;
      this.say(...C.words.bossDown, P.gold, 2.4);
      DA.sfx.boom({ big: true }); DA.sfx.fanfare();
    }

    hitPlayer(amount, angle) {
      const p = this.player;
      if (p.invuln > 0 || this.dead) return;
      amount = Math.round(amount * C.scaling.damage(this.t));
      p.hp -= amount;
      p.invuln = this.stats.invuln;
      p.vx += Math.cos(angle) * 420; p.vy += Math.sin(angle) * 420;
      this.hurt = 1;
      if (this.combo >= 25) this.fx.text(p.x, p.y - 74, C.words.comboLost, { color: '#ff8a3d', size: 3, life: 1.1 });
      this.combo = 0;
      this.cam.shake(0.5);
      this.time.hitstop(0.06);
      this.fx.text(p.x, p.y - 34, '-' + amount, { color: P.hp, size: 5.5, life: 0.9 });
      this.fx.burst(p.x, p.y, { count: 16, speed: 380, color: P.hp, size: 7 });
      this.grid.impulse(p.x, p.y, 260, 700);
      DA.sfx.hurt();
      if (p.hp <= 0) this.die();
      else if (p.hp / this.stats.maxHp < 0.25) this.time.slowmo(0.45, 0.35); // near-death beat
    }

    die() {
      const p = this.player;
      p.hp = 0; this.dead = true;
      this.time.hitstop(0.25); this.time.slowmo(0.22, 1.5);
      this.cam.shake(1); this.cam.zoomPunch(0.25);
      this.flashScreen(P.danger, 0.75);
      for (const c of [P.player, '#ffffff', P.hp]) this.fx.burst(p.x, p.y, { count: 50, speed: 700, size: 11, life: 1.4, color: c });
      for (let i = 0; i < 3; i++) this.fx.ring(p.x, p.y, { from: 10, to: 200 + i * 180, life: 0.6 + i * 0.2, color: i % 2 ? '#ffffff' : P.player, width: 18 });
      this.grid.impulse(p.x, p.y, 800, 2400);
      this.app.audio.playMusic(null);
      DA.sfx.boom({ big: true }); DA.sfx.fail();
    }

    // ---- Enemies ------------------------------------------------------------
    /** Without x,y the enemy appears just outside the visible screen. */
    spawn(type, x, y, elite = false) {
      const d = C.enemies[type], r = this.rng;
      if (x === undefined) {
        const v = this.cam.rect(this.app.view, 50), hw = v.w / 2, hh = v.h / 2;
        const along = r.range(-1, 1), side = r.chance(hh / (hw + hh)) ? 'x' : 'y', sign = r.chance(0.5) ? 1 : -1;
        x = this.cam.x + (side === 'x' ? sign * hw : along * hw);
        y = this.cam.y + (side === 'x' ? along * hh : sign * hh);
      }
      const E = elite ? C.elite : null, sc = C.scaling;
      const hp = d.hp * sc.hp(type === 'boss' ? 0 : this.t) * (E ? E.hp : 1);
      return this.world.add('enemies', {
        type, x, y, vx: 0, vy: 0, kx: 0, ky: 0, elite, hp, maxHp: hp, color: d.color, ai: d.ai,
        r: d.radius * (E ? E.radius : 1), weight: d.weight * (E ? 6 : 1),
        speed: d.speed * sc.speed(this.t) * r.range(0.9, 1.1) * (E ? E.speed : 1),
        damage: d.damage * (E ? E.damage : 1),
        age: 0, flash: 0, phase: r.range(0, 6), sawReady: 0, charge: 0, cd: r.range(1, d.shotEvery || 2),
        look: 0, aim: 0, telegraph: 0, dash: 0, move: 0,
      });
    }

    onWave(w, i) {
      this.waveNo = i + 1;
      if (w.boss || w.at >= C.goalTime) return; // these get their own banners
      this.say(C.words.wave + ' ' + (i + 1), w.name, i >= 6 ? P.danger : P.player, 1.9);
      DA.sfx.alert();
    }

    onEvent(ev) {
      const p = this.player, r = this.rng;
      if (ev.kind === 'elite') {
        this.spawn(ev.type, undefined, undefined, true);
        this.say(C.words.elite, null, P.gold, 1.2);
      } else if (ev.kind === 'ring') {
        const R = 400;
        for (let i = 0; i < ev.count; i++) {
          const a = (i / ev.count) * DA.TAU;
          const e = this.spawn(ev.type, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
          this.fx.emit(e.x, e.y, 0, 0, 0.5, 60, e.color, 'glow');
        }
        this.fx.ring(p.x, p.y, { from: R + 120, to: R, life: 0.6, color: P.danger, width: 14 });
        this.cam.shake(0.3);
      } else if (ev.kind === 'rush') { // a pack from one side
        const a = r.range(0, DA.TAU), v = this.cam.rect(this.app.view, 40), D = Math.hypot(v.w, v.h) / 2;
        for (let i = 0; i < ev.count; i++) this.spawn(ev.type, p.x + Math.cos(a) * D + r.range(-130, 130), p.y + Math.sin(a) * D + r.range(-130, 130));
      } else if (ev.kind === 'boss') {
        this.boss = this.spawn('boss');
        this.say(...C.words.boss, P.danger, 2.8);
        this.cam.shake(0.8);
        this.flashScreen(P.danger, 0.8);
        DA.sfx.siren();
      }
    }

    updateEnemies(dt) {
      const p = this.player, list = this.world.get('enemies');
      const kd = Math.exp(-7 * dt), turn = DA.damp(6, dt);
      for (const e of list) {
        if (e.dead) continue;
        e.age += dt;
        e.flash -= dt;
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        let sx = dx / d, sy = dy / d, speed = e.speed;
        if (this.dead) { sx = Math.cos(e.phase); sy = Math.sin(e.phase); speed *= 0.4; } // wander off
        else if (e.ai === 'shooter') speed = this.aiShooter(e, dt, d, speed);
        else if (e.ai === 'boss') speed = this.aiBoss(e, dt, sx, sy, d, speed);
        if (e.dash > 0) { sx = Math.cos(e.aim); sy = Math.sin(e.aim); }
        const k = e.dash > 0 ? 1 : turn;
        e.vx = DA.lerp(e.vx, sx * speed, k); e.vy = DA.lerp(e.vy, sy * speed, k);

        // Keep the crowd from collapsing into one blob.
        this.hash.near(e.x, e.y, e.r * 0.4, (o) => {
          if (o === e) return false;
          const ox = e.x - o.x, oy = e.y - o.y, min = (e.r + o.r) * 0.88, q = ox * ox + oy * oy;
          if (q < min * min && q > 0.01) {
            const l = Math.sqrt(q), push = ((min - l) / l) * (o.weight / (e.weight + o.weight)) * 0.5;
            e.x += ox * push; e.y += oy * push;
          }
          return false;
        });
        e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt;
        e.kx *= kd; e.ky *= kd;
        if (!this.dead && DA.hitCircles(e, p, -4)) this.hitPlayer(e.damage, Math.atan2(dy, dx));
      }
    }

    aiShooter(e, dt, d, speed) {
      const def = C.enemies.shooter;
      e.cd -= dt;
      e.charge = e.cd < 0.55 && d < 620 ? 1 - Math.max(0, e.cd) / 0.55 : 0;
      if (e.cd <= 0) {
        e.cd = def.shotEvery;
        if (d < 620) this.shoot(e.x, e.y, DA.angleTo(e, this.player), def.shotSpeed, def.shotDamage);
      }
      return d > def.keepAway + 40 ? speed : d < def.keepAway - 40 ? -speed : 0;
    }

    /** Boss loop: chase -> bullet rings -> telegraphed charge -> summon. */
    aiBoss(e, dt, sx, sy, d, speed) {
      e.look = Math.atan2(sy, sx);
      e.cd -= dt;
      if (e.telegraph > 0) {
        if (e.telegraph > 0.22) e.aim = e.look; // locks just before launching
        if ((e.telegraph -= dt) <= 0) { e.dash = 0.62; this.cam.shake(0.4); DA.sfx.boom(); }
        return 0;
      }
      if (e.dash > 0) {
        e.dash -= dt;
        this.fx.burst(e.x, e.y, { count: 3, speed: 160, size: 13, life: 0.5, color: e.color });
        this.grid.impulse(e.x, e.y, 240, 320);
        return 860;
      }
      if (e.cd <= 0) {
        const kind = e.move++ % 3;
        e.cd = 2.3;
        if (kind === 0) {
          for (const [i, v] of [170, 235].entries()) for (let j = 0; j < 16; j++) this.shoot(e.x, e.y, ((j + i * 0.5) / 16) * DA.TAU + e.phase, v, 11);
          this.fx.ring(e.x, e.y, { from: e.r, to: e.r * 3, color: P.enemyBullet, width: 16 });
          this.cam.shake(0.25);
        } else if (kind === 1) { e.telegraph = 0.85; DA.sfx.siren(); }
        else for (let j = 0; j < 8; j++) { const a = (j / 8) * DA.TAU; this.spawn('mini', e.x + Math.cos(a) * 110, e.y + Math.sin(a) * 110); }
      }
      return d > 60 ? speed : speed * 0.4;
    }

    shoot(x, y, a, speed, damage) {
      this.world.add('enemyBullets', { x, y, r: 10, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, damage, life: 4.5 });
    }

    /** Knock everything back around the player. Used for breathing room. */
    shockwave(radius, force) {
      const p = this.player;
      this.fx.ring(p.x, p.y, { from: 20, to: radius, life: 0.5, color: P.player, width: 20 });
      this.grid.impulse(p.x, p.y, radius * 1.5, 1500);
      for (const e of this.world.get('enemies')) {
        const d = DA.dist(e, p);
        if (d > radius) continue;
        const a = DA.angleTo(p, e), f = (force * (1.2 - d / radius)) / Math.sqrt(e.weight);
        e.kx += Math.cos(a) * f; e.ky += Math.sin(a) * f;
      }
      for (const b of this.world.get('enemyBullets')) if (DA.dist(b, p) < radius) b.dead = true;
    }

    // ---- Pickups and levelling ----------------------------------------------
    dropGem(x, y, value) {
      const all = this.world.get('pickups');
      if (all.length > 220) { // merge instead of piling up forever
        const g = all.find((q) => q.kind === 'gem' && !q.dead);
        if (g) { g.value += value; return; }
      }
      this.dropPickup('gem', x, y, value);
    }
    dropPickup(kind, x, y, value = 0) {
      const a = this.rng.range(0, DA.TAU), v = this.rng.range(40, 150);
      this.world.add('pickups', {
        kind, value, x: DA.clamp(x, 20, A.w - 20), y: DA.clamp(y, 20, A.h - 20), r: kind === 'gem' ? 9 : 18,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v, pulled: false, pull: 0, phase: this.rng.range(0, 6),
      });
    }
    updatePickups(dt) {
      const p = this.player, reach = this.stats.magnet;
      const drag = Math.exp(-5 * dt);
      for (const g of this.world.get('pickups')) {
        const d = DA.dist(g, p);
        if (d < reach) g.pulled = true;
        if (g.pulled) {
          g.pull = Math.min(1100, g.pull + 1500 * dt);
          const a = DA.angleTo(g, p);
          g.vx = Math.cos(a) * g.pull; g.vy = Math.sin(a) * g.pull;
        } else { g.vx *= drag; g.vy *= drag; }
        g.x += g.vx * dt; g.y += g.vy * dt;
        if (d > p.r + g.r + 6) continue;
        g.dead = true;
        if (g.kind === 'gem') {
          this.xp += g.value; this.xpPop = 1;
          this.fx.burst(p.x, p.y, { count: 3, speed: 170, life: 0.25, size: 4, color: P.xp });
          DA.sfx.xp({ fill: Math.min(1, this.xp / this.need) });
        } else if (g.kind === 'heart') {
          p.hp = Math.min(this.stats.maxHp, p.hp + C.drops.heartHeal);
          this.fx.text(p.x, p.y - 34, '+' + C.drops.heartHeal, { color: P.xp, size: 5, life: 1 });
          this.fx.ring(p.x, p.y, { to: 90, color: P.hp });
          DA.sfx.heart();
        } else {
          for (const q of this.world.get('pickups')) q.pulled = true;
          this.fx.ring(p.x, p.y, { from: 700, to: 20, life: 0.5, color: P.xp, width: 14 });
          DA.sfx.pickup();
        }
      }
    }

    levelUp() {
      const cards = this.rng.sample(C.upgrades.filter((u) => (this.levels[u.id] || 0) < u.max), 3, (u) => u.weight);
      this.xp -= this.need;
      this.level++;
      this.need = C.xpForLevel(this.level);
      if (cards.length) this.app.scenes.push(new SA.LevelUpScene(this, cards));
      else this.player.hp = this.stats.maxHp;
    }
    /** Called by the level-up scene once a card is chosen. */
    takeUpgrade(u) {
      const oldMax = this.stats.maxHp;
      this.levels[u.id] = (this.levels[u.id] || 0) + 1;
      this.stats = buildStats(this.levels);
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + Math.max(0, this.stats.maxHp - oldMax) + (u.healOnPick || 0));
      this.flashScreen(u.color, 0.5);
      this.cam.shake(0.45); this.cam.zoomPunch(0.1);
      this.shockwave(260, 520);
      this.fx.burst(this.player.x, this.player.y, { count: 34, speed: 520, size: 9, life: 0.7, color: u.color });
      this.fx.text(this.player.x, this.player.y - 60, u.name, { color: u.color, size: 4, life: 1.2 });
    }

    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    // ---- Drawing ------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, { cam, world, player: p } = this, T = this.t, Art = SA.Art;
      const frozen = this.app.scenes.top !== this && !this.app.scenes.top.updateBelow;
      if (frozen) alpha = 1; // no interpolation jitter while paused
      const heat = DA.clamp((T - 115) / 45, 0, 1); // the moon turns red for the climax
      cam.begin(ctx, view, alpha);
      const rect = cam.rect(view, 40);
      const seen = (e, m = 90) => e.x > rect.x - m && e.x < rect.x + rect.w + m && e.y > rect.y - m && e.y < rect.y + rect.h + m;

      Art.ground(ctx, rect, this.grid, p, heat, this.real);

      for (const g of world.get('pickups')) if (seen(g)) Art.pickup(ctx, g, alpha, T);
      ctx.globalCompositeOperation = 'lighter';
      for (const e of world.get('enemies')) if (seen(e)) DA.glow(ctx, DA.ix(e, alpha), DA.iy(e, alpha), e.r * 2, e.color, 0.3);
      ctx.globalCompositeOperation = 'source-over';
      for (const e of world.get('enemies')) if (e !== this.boss && seen(e, 200)) Art.enemy(ctx, e, alpha, T);
      if (this.boss) Art.enemy(ctx, this.boss, alpha, T);
      for (const b of world.get('bullets')) if (seen(b)) Art.bullet(ctx, b, alpha);
      this.fx.render(ctx, alpha);
      for (const a of this.arcs) Art.lightning(ctx, a, this.fx.rng);
      if (!this.dead) {
        const ox = DA.ix(p, alpha) - p.x, oy = DA.iy(p, alpha) - p.y;
        for (const s of this.saws) Art.saw(ctx, s.x + ox, s.y + oy, T);
        Art.player(ctx, p, alpha, this.real);
      }
      for (const b of world.get('enemyBullets')) if (seen(b)) Art.enemyBullet(ctx, b, alpha, T); // threats on top
      Art.fog(ctx, rect, this.real);
      this.fx.renderText(ctx);
      ctx.restore();
      SA.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.SA);
