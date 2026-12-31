/* sipa/play.js - the playing scene: shuffle under the sipa, kick it on the beat, keep counting. */
(function (DA, SP) {
  'use strict';
  const C = SP.CONFIG, P = C.palette, W = C.words, S = C.sipa, K = C.kick, KEYS = ['Space', 'Enter', 'ArrowUp', 'KeyW'];

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => M.root * Math.pow(2, (n + [0, 0, 5, 7][bar]) / 12);
      if (M.bass[s] !== null) au.tone({ freq: f(M.bass[s]) / 2, dur: 0.13, type: 'triangle', vol: 0.2, at });
      if (s % 4 === 0) au.tone({ freq: 145, to: 50, dur: 0.1, type: 'sine', vol: 0.2, at });
      if (s % 8 === 4) au.noise({ dur: 0.06, vol: 0.12, cutoff: 1700, type: 'bandpass', at }); // hand claps
      if (s % 2 === 1) au.noise({ dur: 0.02, vol: 0.022 + intensity * 0.012, cutoff: 6500, type: 'highpass', at });
      if (M.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(M.lead[s]) * 2, dur: 0.09, type: 'square', vol: 0.019 + intensity * 0.004, at });
      if (intensity > 1 && s % 4 === 2) au.tone({ freq: f(12 + [0, 4, 7, 4][(s - 2) / 4]) * 2, dur: 0.06, type: 'triangle', vol: 0.045, at });
    },
  };

  SP.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new SP.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 600, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0;
      // x is where the kicking foot goes; the body is drawn beside it (see Art.bata)
      this.player = { x: 0, px: 0, y: 0, py: 0, vx: 0, goal: null, face: 1, side: 1, pside: 1, pose: '', poseFor: 0, off: 0 };
      this.sipa = { x: 0, z: 120, vx: 0, vz: 0, px: 0, pz: 120, spin: 0, trail: [], squash: 0 };
      this.kind = 'paa'; this.flight = 0; this.landX = 0; this.eta = 9; this.wind = 0; this.gust = null; this.breeze = 0;
      this.lives = C.lives.start; this.score = 0;
      this.count = 0; this.combo = 0; this.bestCombo = 0; this.comboPop = 0; this.countPop = 0; this.clean = 0;
      this.saktos = 0; this.saves = 0; this.tricks = 0; this.drops = 0; this.misses = 0; this.gusts = 0; this.close = false;
      this.slowCd = 0; this.danger = 0;
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 2;
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.state = 'toss'; this.wait = 1.5; this.hold();
      this.say(...W.start, P.yellow, 2.4);
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new SP.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `${this.count} sipa, ${this.lives} lives`; }
    report() { return `count ${String(this.count).padStart(3)}  sakto ${this.saktos}  salo ${this.saves}  tricks ${this.tricks}  drops ${this.drops}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }

    update(rdt) {
      const { app } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new SP.PauseScene(this));
      this.real += rdt;
      const p = this.player, s = this.sipa;
      p.px = p.x; p.pside = p.side; s.px = s.x; s.pz = s.z;
      const dt = this.time.advance(rdt);

      this.cam.update(rdt);
      this.flash = Math.max(0, this.flash - rdt * 3.2);
      this.hurt = Math.max(0, this.hurt - rdt * 1.6);
      this.comboPop = Math.max(0, this.comboPop - rdt * 5);
      this.countPop = Math.max(0, this.countPop - rdt * 4.5);
      this.danger = Math.max(0, this.danger - rdt * 2.4);
      this.cheer = Math.max(0, this.cheer - rdt * 0.7);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      if (this.bubbleCd <= 0) this.shout(this.fx.rng.pick(W.cheer));
      app.audio.update(this.dead ? 0 : this.t > 120 ? 2 : this.t > 40 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += 5000;
            this.say(...W.dusk, P.pink, 2.6); this.flashScreen(P.orange, 0.7); this.cam.shake(0.4);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
        }
        if (!this.dead) this.walk(dt);
        this.move(dt);
        this.fx.update(dt);
      } else if (!this.dead) this.listen(0); // a press during a hit-stop still counts
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new SP.GameOverScene(this)); }
      }
    }

    // ---- Feet ---------------------------------------------------------------------
    /** Works out where to stand, and kicks if asked. Mouse: go to the pointer. Finger: drag anywhere. */
    listen(dt) {
      const i = this.app.input, p = this.player, st = i.stick;
      if (this.bot) { const b = this.bot.think(this, dt); p.goal = b.x; if (b.kick) this.kick(); return; }
      const key = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0);
      if (st) {
        if (p.finger !== st.ox) { p.finger = st.ox; p.grab = p.x; }
        if (Math.abs(st.x - st.ox) > 4) p.goal = p.grab + ((st.x - st.ox) / this.cam.zoom) * 1.35;
      } else { p.finger = null; if (i.pointer.moved) p.goal = this.cam.x + (i.pointer.x - this.app.view.w / 2) / this.cam.zoom; }
      if (key) p.goal = p.x + key * 200; else if (p.wasKey) p.goal = p.x;
      p.wasKey = key;
      if (i.pointer.clicked || i.pressed(...KEYS)) this.kick();
    }
    walk(dt) {
      this.listen(dt);
      const p = this.player, lim = C.half + 45;
      p.off = Math.max(0, p.off - dt); p.poseFor = Math.max(0, p.poseFor - dt);
      const gap = p.goal === null ? 0 : DA.clamp(p.goal, -lim, lim) - p.x, busy = p.off > 0 || this.state === 'bagsak' ? 0.35 : 1;
      const want = DA.clamp(gap * 14, -C.player.speed, C.player.speed) * busy;
      p.vx = DA.lerp(p.vx, want, DA.damp(C.player.grip, dt));
      p.x = DA.clamp(p.x + p.vx * dt, -lim, lim);
      if (Math.abs(p.vx) > 90) DA.sfx.steps(Math.abs(p.vx));
      // Face the middle of the street; a trick from behind turns the body the other way round
      if (p.x > 60) p.face = -1; else if (p.x < -60) p.face = 1;
      const side = p.face * (this.kind === 'likod' && this.state === 'air' ? -1 : 1);
      p.side = DA.lerp(p.side, side, DA.damp(16, dt));
    }

    // ---- Sipa ----------------------------------------------------------------------
    /** Seconds until something at height z, speed vz, comes down to `to` (0 if it already has). */
    drop(z, vz, to) {
      const cap = S.fall(this.heat), g = S.gravity; let t = 0;
      if (vz > 0) { t = vz / g; z += (vz * vz) / (2 * g); vz = 0; }
      if (z <= to) return t;
      const v = -vz, brake = Math.max(0, (cap * cap - v * v) / (2 * g)); // distance until it falls at top speed
      if (z - to <= brake) return t + (Math.sqrt(v * v + 2 * g * (z - to)) - v) / g;
      return t + Math.max(0, cap - v) / g + (z - to - brake) / cap;
    }
    sweet() { return C.tricks[this.kind].z; }
    /** Sends it up from where it is, to come down `drift` further along. */
    launch(drift, apex) {
      const s = this.sipa, r = this.rng, h = this.heat, T = C.tricks;
      this.state = 'air'; this.flight++; this.close = false;
      this.kind = 'paa';
      if (this.flight > 1) for (const k of ['likod', 'tuhod']) if (this.kind === 'paa' && this.t > T[k].from && r.chance(T[k].rate(h))) this.kind = k;
      s.vz = Math.sqrt(2 * S.gravity * Math.max(40, apex - s.z));
      const time = this.drop(s.z, s.vz, this.sweet());
      let to = s.x + drift; const w = C.half; if (to > w) to = 2 * w - to; if (to < -w) to = -2 * w - to; to = DA.clamp(to, -w, w);
      s.vx = (to - s.x) / time;
      this.gust = null; this.wind = 0;
      if (this.t > C.wind.from && r.chance(C.wind.chance(h))) {
        const at = time * r.range(0.32, 0.5), dir = Math.abs(to) > w * 0.4 ? -Math.sign(to) : r.chance(0.5) ? 1 : -1;
        this.gust = { at, dir, push: C.wind.push(h) * r.range(0.6, 1), life: 0 };
      }
      if (this.kind !== 'paa') this.shout(W.trick[this.kind]);
      this.look();
    }
    /** Where and when it comes down. Read by the ring on the ground and by the bot. */
    look() {
      const s = this.sipa, z = this.sweet();
      if (s.vz <= 0 && s.z <= z) { this.eta = (s.z - z) / Math.max(200, -s.vz); this.landX = s.x; return; }
      this.eta = this.drop(s.z, s.vz, z);
      this.landX = DA.clamp(s.x + s.vx * this.eta + 0.5 * this.wind * this.eta * this.eta, -C.half - 40, C.half + 40);
    }

    kick() {
      const p = this.player, s = this.sipa, eta = this.eta;
      if (this.state !== 'air' || p.off > 0 || s.vz > 0 || eta > K.ignore) return;
      const dx = Math.abs(s.x - p.x), save = eta < -K.late(this.heat);
      if (eta > K.early || dx > (save ? K.saveReach : K.reach)) return this.whiff(eta > K.early ? W.early : W.far);
      const good = save ? 'salo' : Math.abs(eta) <= K.sakto ? 'sakto' : 'ayos', trick = this.kind, T = C.tricks[trick], r = this.rng, h = this.heat, was = this.comboMul();
      this.count++; this.countPop = 1; this.combo++; this.comboPop = 1; this.clean++; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const pts = Math.round((C.points[good] + (save ? 0 : T.points)) * this.comboMul()); this.score += pts;
      p.pose = save ? 'salo' : trick; p.poseFor = 0.24; s.squash = 1;
      const x = s.x, y = -s.z, n = this.count, big = n % C.milestones.every === 0, small = !big && n % C.milestones.small === 0;
      // Pop!
      const col = save ? P.good : good === 'sakto' ? P.yellow : '#ffffff';
      this.fx.burst(x, y, { count: good === 'sakto' ? 18 : 9, speed: 480, size: 7, life: 0.35, color: col, shape: 'spark' });
      this.fx.ring(x, y, { from: 10, to: good === 'ayos' ? 62 : 100, life: 0.28, color: col, width: 9 });
      this.cam.zoomPunch(good === 'sakto' ? 0.03 : 0.018); this.cam.shake(good === 'sakto' ? 0.16 : 0.1);
      DA.sfx.sipa({ step: Math.min(this.combo, 60), good: good === 'sakto' });
      if (save) {
        this.saves++; this.cheer = 1; s.z = Math.max(s.z, 14);
        this.hush(); this.pop(x, -262, W.salo, { color: P.good, size: 9, life: 1 });
        this.fx.burst(x, 0, { count: 26, speed: 420, size: 13, life: 0.55, color: '#efe6d2' }); this.fx.ring(x, y, { from: 20, to: 200, life: 0.4, color: P.good, width: 14 });
        this.cam.shake(0.7); this.cam.zoomPunch(0.1); this.time.slowLeft = Math.min(this.time.slowLeft, 0.05); this.time.hitstop(0.07);
        DA.sfx.near({ big: true }); DA.sfx.voice('salo');
      } else {
        if (good === 'sakto') this.saktos++;
        if (trick !== 'paa') { this.tricks++; this.cheer = Math.max(this.cheer, 0.7); this.pop(x, -235, W.trick[trick], { color: P.pink, size: 6, life: 0.8 }); DA.sfx.tuck(); } else if (good === 'sakto' && this.fx.rng.chance(0.3)) this.pop(x, -235, W.sakto, { color: P.yellow, size: 4.6, life: 0.6 });
      }
      this.tally(n, big, small);
      if (this.comboMul() > was && !big) { DA.sfx.combo({ step: this.comboMul() }); this.pop(0, -330, 'COMBO x' + this.comboMul(), { color: P.orange, size: 5, life: 0.9 }); }
      if (this.clean % C.lives.everyClean === 0 && this.lives < C.lives.max) { this.lives++; DA.sfx.life(); this.pop(p.x, -290, W.life, { color: '#9dffa8', size: 4.5, life: 1.4 }); }
      // Off it goes: early kicks fly forward, late ones back over the shoulder
      const lean = save ? 0 : DA.clamp(eta / K.early, -1, 1) * S.angle * p.face, [lo, hi] = S.apex(h);
      this.launch(lean + r.range(-1, 1) * S.drift[good](h), save ? lo : r.range(lo, hi) + (good === 'sakto' ? 12 : 0));
    }
    /** Numbers worth shouting about, and the barkada counting along. */
    tally(n, big, small) {
      if (big) {
        this.cheer = 1; this.flashScreen('#ffffff', 0.5); this.cam.shake(0.5); this.cam.zoomPunch(0.08);
        this.pop(0, -400, n + '!', { color: P.yellow, size: 13, life: 1.3 }); this.pop(0, -300, W.milestone[(n / C.milestones.every - 1) % W.milestone.length], { color: P.pink, size: 7.5, life: 1.3 });
        C.streamers.forEach((c) => this.fx.burst(0, -380, { count: 12, speed: 720, size: 12, life: 1.1, color: c }));
        DA.sfx.levelup(); DA.sfx.voice('galing');
      } else if (small) { this.cheer = Math.max(this.cheer, 0.8); this.pop(0, -350, n + '!', { color: P.yellow, size: 8, life: 0.9 }); DA.sfx.success({ step: Math.min(12, n / 20) }); }
      if (n <= 10 || small || big || this.fx.rng.chance(0.35)) this.shout(SP.bilang(n) + '!');
    }
    whiff(word) {
      const p = this.player;
      this.misses++; p.off = K.miss; p.pose = 'paa'; p.poseFor = 0.2;
      this.pop(p.x, -215, word, { color: '#ffffff', size: 4.2, life: 0.7 });
      DA.sfx.whoosh();
    }

    move(dt) {
      const s = this.sipa, r = this.fx.rng;
      s.squash = Math.max(0, s.squash - dt * 6); s.spin += dt * (4 + Math.abs(s.vx) * 0.02);
      if (this.state === 'toss') {
        this.hold();
        if (!this.dead && (this.wait -= dt) <= 0) { this.player.pose = 'hagis'; this.player.poseFor = 0.3; this.kind = 'paa'; DA.sfx.throw(); this.launch(0, 370); }
      } else if (this.state === 'air') {
        const g = this.gust;
        if (g && (g.life += dt) >= g.at && !this.wind) {
          this.wind = g.push * g.dir; this.gusts++; DA.sfx.pass();
          if (this.gusts === 1) this.say(...W.wind, P.blue, 2);
        }
        if (this.wind && r.chance(0.6)) this.fx.emit(this.cam.x - Math.sign(this.wind) * r.range(60, 330), -r.range(40, 520), this.wind * 0.9 + Math.sign(this.wind) * 260, r.range(-20, 30), 0.5, 6, r.pick(['#ffffff', '#8fd46a', '#fff3c0']), r.chance(0.5) ? 'spark' : 'bit', 1);
        s.vx += this.wind * dt; s.vz = Math.max(-S.fall(this.heat), s.vz - S.gravity * dt);
        s.x += s.vx * dt; s.z += s.vz * dt;
        if (Math.abs(s.x) > C.half + 40) { s.x = Math.sign(s.x) * (C.half + 40); s.vx = 0; }
        this.look();
        // Nearly on the ground: time stretches, everyone gasps
        if (!this.close && s.vz < 0 && this.eta < -K.late(this.heat) * 0.6 && !this.dead) {
          this.close = true; this.danger = 1;
          if (this.slowCd <= 0) { this.slowCd = C.slowmoEvery; this.time.slowmo(0.2, 0.34); this.time.scale = 0.3; this.pop(s.x, -262, W.danger, { color: P.alert, size: 6.6, life: 0.8 }); DA.sfx.delikado(); DA.sfx.voice('delikado'); }
        }
        if (s.z <= K.floor) this.bagsak();
      } else { // on the ground: a couple of sad bounces, then pick it up
        s.vz -= S.gravity * dt; s.z += s.vz * dt; s.x += s.vx * dt; s.vx *= Math.exp(-3 * dt);
        if (s.z < K.floor) { s.z = K.floor; if (s.vz < -160) { s.vz *= -0.34; DA.sfx.clink(); } else s.vz = 0; }
        if (!this.dead) { this.player.goal = s.x; if ((this.wait -= dt) <= 0) { this.state = 'toss'; this.wait = 0.6; this.pop(this.player.x, -230, W.again, { color: '#ffffff', size: 5, life: 0.8 }); } }
      }
      this.breeze = DA.lerp(this.breeze, this.wind, DA.damp(4, dt));
      s.trail.unshift({ x: s.x, y: -s.z }); if (s.trail.length > 22) s.trail.pop();
    }
    /** In the hand before a throw-up. */
    hold() { const s = this.sipa, p = this.player; s.x = p.x; s.z = 118; s.vx = s.vz = 0; s.trail.length = 0; this.landX = p.x; this.eta = 9; this.wind = 0; this.gust = null; }

    bagsak() {
      const p = this.player, s = this.sipa, au = this.app.audio;
      this.state = 'bagsak'; this.wait = 1.15; this.drops++; this.lives--; this.clean = 0; this.hurt = 1; this.wind = 0; this.gust = null; this.eta = 9;
      s.z = K.floor; s.vz = 330; s.vx = (s.x > p.x ? 1 : -1) * 70;
      this.fx.burst(s.x, 0, { count: 30, speed: 520, size: 13, life: 0.6, color: '#efe6d2' }); this.fx.burst(s.x, 0, { count: 14, speed: 700, size: 7, life: 0.4, color: P.red, shape: 'spark' });
      this.fx.ring(s.x, 0, { from: 16, to: 180, life: 0.4, color: P.alert, width: 14 });
      this.hush(); this.pop(s.x, -262, W.drop, { color: P.alert, size: 9, life: 1.2 });
      if (this.combo >= C.combo.step) this.pop(s.x, -200, W.comboLost, { color: '#ffffff', size: 3, life: 1.1 });
      this.combo = 0; this.time.slowLeft = 0;
      this.cam.shake(0.85); this.flashScreen(P.red, 0.5);
      DA.sfx.thud(); DA.sfx.hurt(); DA.sfx.voice('bagsak');
      if (this.lives <= 0) {
        this.dead = true;
        this.time.hitstop(0.22); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.18);
        au.playMusic(null); DA.sfx.fail();
        return;
      }
      this.time.hitstop(0.1); this.time.slowmo(0.4, 0.25);
      if (this.lives === 1) this.say(...W.last, P.alert, 1.4);
    }

    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const { view } = this.app, room = Math.min(470, view.w / 2 / this.cam.zoom), size = Math.min(o.size, (room * 1.6) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.74);
      y = Math.max(y, this.cam.y - view.h / 2 / this.cam.zoom + (view.h > view.w ? 330 : 222) + size * 4.5); // clear of the count
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.4);
      for (let i = 0, t; i < 4 && (t = clash()); i++) y = t.y + (t.size + size) * 4.5;
      this.fx.text(DA.clamp(x, this.cam.x - lim, this.cam.x + lim), y, str, Object.assign({}, o, { size }));
    }
    /** The danger is over, one way or the other. */
    hush() { this.fx.texts = this.fx.texts.filter((t) => t.str !== W.danger); }
    shout(str) { // someone by the wall yells
      const r = this.fx.rng;
      this.bubbleCd = r.range(2.2, 4);
      this.bubble = { who: r.int(0, 3), str, life: 0.95, max: 0.95 };
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    /** The street hardly moves: only a small lean towards the sipa. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, z = tall ? view.w / 620 : Math.min(view.w / 1000, (view.h - 150) / 590), ground = tall ? view.h * 0.75 : view.h - 84;
      const y = -(ground - view.h / 2) / z, x = this.sipa.x * (tall ? 0.1 : 0.25), k = dt >= 1 ? 1 : DA.damp(4, dt);
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = z; this.cam.x = DA.lerp(this.cam.x, x, k); this.cam.y = y;
      if (dt >= 1) this.cam.snap(x, y);
    }
    /** Title screen backdrop: nobody plays yet. */
    idle(dt) { this.real += dt; this.frame(1); }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = SP.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.street(ctx, this, rect);
      A.dusk(ctx, this.t, rect);
      if (!this.demo) SP.HUD.count(ctx, this, view); // painted on the sky, so the sipa flies in front of it
      A.barkada(ctx, this);
      if (!this.demo) {
        A.ground(ctx, this, alpha);
        A.trail(ctx, this);
        A.bata(ctx, this, alpha);
        A.sipaNow(ctx, this, alpha);
      }
      A.props(ctx, this);
      this.fx.render(ctx, alpha);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) SP.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.SP);
