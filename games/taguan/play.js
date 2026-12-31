/* taguan/play.js - the playing scene: count, look for tells, run, tag, and guard the base. */
(function (DA, TG) {
  'use strict';
  const C = TG.CONFIG, P = C.palette, W = C.words, H = C.hiders, CLAMP = DA.clamp;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const song = { // mostly crickets and a low, creeping bass
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const M = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => M.root * Math.pow(2, (n + [0, 0, -2, 1][bar]) / 12);
      if (M.bass[s] !== null) au.tone({ freq: f(M.bass[s]) / 2, dur: 0.3, type: 'triangle', vol: 0.2, at });
      if (s % 8 === 0) au.tone({ freq: f(0) / 2, dur: 1.1, type: 'sine', vol: 0.09, at });
      if (bar % 2 === 0 && (s === 4 || s === 5 || s === 6)) au.tone({ freq: 4300, dur: 0.035, type: 'sine', vol: 0.02, at }); // kuliglig
      if (s % 4 === 2) au.noise({ dur: 0.03, vol: 0.03 + intensity * 0.012, cutoff: 6500, type: 'highpass', at });
      if (M.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(M.lead[s]) * 2, dur: 0.16, type: 'sine', vol: 0.04 + intensity * 0.008, at });
      if (intensity > 0 && s % 8 === 4) au.noise({ dur: 0.05, vol: 0.08, cutoff: 1300, type: 'bandpass', at });
      if (intensity > 1 && s % 4 === 0) au.tone({ freq: 120, to: 48, dur: 0.1, type: 'sine', vol: 0.18, at });
    },
  };

  TG.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.bot = this.botMode ? new TG.Bot(this.rng.seed) : null;
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.t = 0; this.real = 0; this.heat = 0;
      this.lives = C.lives.start; this.score = 0;
      this.combo = 0; this.bestCombo = 0; this.comboLeft = 0; this.comboPop = 0; this.foundPop = 0;
      this.level = 0; this.found = 0; this.escaped = 0; this.timeouts = 0; this.sakto = 0; this.fooled = 0; this.fooledCat = 0; this.cleared = 0; this.whistles = 0; this.streak = 0; this.seen = {};
      this.slowCd = 0; this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0; this.kabaCd = 0;
      this.cheer = 0; this.bubble = null; this.bubbleCd = 2; this.whistleCd = 0; this.ring = 0; this.cause = 'takas';
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.base = { x: C.base.x, y: C.base.y }; this.taya = { x: 0, y: C.base.y + 26, px: 0, py: C.base.y + 26, vx: 0, vy: 0, face: 1, look: Math.PI / 2, stun: 0, act: 0 };
      this.goal = null; this.press = null; this.kids = []; this.spots = [];
      this.newRound();
      this.frame(1);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { this.press = null; if (!this.bot && !this.dead) this.app.scenes.push(new TG.PauseScene(this)); }

    // Used by tools/simulate.js and tools/record.js
    status() { return `round ${this.level}, ${this.found} found, ${this.lives} left`; }
    report() { return `rounds ${String(this.level).padStart(2)}  found ${String(this.found).padStart(3)}  takas ${this.escaped}  oras ${this.timeouts}  sakto ${this.sakto}  wala ${this.fooled}  pusa ${this.fooledCat}  best combo ${this.bestCombo}  score ${Math.floor(this.score)}`; }
    comboMul() { return Math.min(C.combo.maxMul, 1 + Math.floor(this.combo / C.combo.step) * C.combo.bonus); }
    hiding() { let n = 0; for (const k of this.kids) if (k.state === 'hide' || k.state === 'step' || k.state === 'dash') n++; return n; }

    // ---- A round ------------------------------------------------------------------
    newRound() {
      const r = this.rng, h = this.heat, s = C.spread(h), n = H.count(h), b = C.base;
      const shuffle = (a) => a.map((v) => [r.next(), v]).sort((x, y) => x[0] - y[0]).map((q) => q[1]);
      this.level++; this.lost = 0;
      const deck = []; while (deck.length < C.slots.length) deck.push(...shuffle(C.things));
      // One thing in every row first, so there is something to search everywhere; then the rest
      const rows = [[0, 3], [3, 6], [6, 8], [8, 10], [10, 13], [13, 16]].map(([a, z]) => shuffle(C.slots.slice(a, z))), picked = [...rows.map((q) => q.pop()), ...shuffle(rows.flat())].slice(0, Math.max(n + 3, C.spots(h)));
      this.spots = picked.map(([x, y], i) => ({ x: b.x + (x - b.x) * s + r.range(-14, 14), y: b.y + (y - b.y) * s + r.range(-12, 12), kind: deck[i], flip: r.chance(0.5), hider: null, cat: false, shake: 0, tell: null, next: 0, pop: 0 }));
      for (const q of this.spots) { // nothing tall right in front of another hiding place
        const blocks = this.spots.some((o) => o !== q && Math.abs(o.x - q.x) < 150 && q.y > o.y && q.y - o.y < 200); if (blocks && C.tall.includes(q.kind)) q.kind = r.pick(C.things.filter((k) => !C.tall.includes(k)));
      }
      const where = shuffle(this.spots), looks = shuffle(['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 't0', 't1', 't2', 't3', 't4']);
      this.kids = where.slice(0, n).map((spot, i) => {
        const a = (i / n) * DA.TAU + r.range(-0.3, 0.3), k = { who: looks[i % looks.length], spot, state: 'scatter', x: b.x + Math.cos(a) * 70, y: b.y + 30 + Math.sin(a) * 40, px: 0, py: 0, speed: H.speed(h) * r.range(0.9, 1.1), dare: r.range(...H.dare(h)), fade: 1, age: 0 };
        k.x0 = k.px = k.x; k.y0 = k.py = k.y; spot.hider = k; return k;
      });
      where.slice(n, n + C.cats(h)).forEach((q) => { q.cat = true; });
      for (const q of this.spots) q.next = r.range(0.3, H.tell(h)[1]);
      const p = this.taya; p.x = p.px = b.x; p.y = p.py = b.y + 26; p.vx = p.vy = 0; p.stun = 0;
      this.goal = null; this.press = null; this.state = 'bilang'; this.counting = 0; this.countFor = Math.max(1.05, 1.75 - 0.5 * h); this.counted = 0;
      this.limit = C.time(h, n); this.left = this.limit;
      if (this.bot) this.bot.reset();
    }
    begin() { // "Aready na lahat?"
      const h = this.heat, first = (k) => !this.seen[k] && (this.seen[k] = true);
      this.state = 'hanap'; for (const k of this.kids) { k.state = 'hide'; k.x = k.px = k.spot.x; k.y = k.py = k.spot.y - 4; }
      if (this.level === 1) this.say(...W.ready, P.yellow, 2.4); else if (this.lives === 1 && first('last')) this.say(...W.last, P.alert, 1.6); else if (C.cats(h) && first('cats')) this.say(...W.cats, P.orange, 1.8); else if (h > 0.4 && first('dark')) this.say(...W.dark, P.moon, 1.6); else if (this.kids.length > 4 && first('more')) this.say(...W.more, P.pink, 1.6);
      DA.sfx.ready(); DA.sfx.voice('handa');
    }

    // ---- Step -----------------------------------------------------------------------
    update(rdt) {
      const { app } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new TG.PauseScene(this));
      this.real += rdt;
      const p = this.taya; p.px = p.x; p.py = p.y; for (const k of this.kids) { k.px = k.x; k.py = k.y; }
      if (!this.dead && !this.bot) this.listen();
      const dt = this.time.advance(rdt), ease = (k, v) => { this[k] = Math.max(0, this[k] - rdt * v); };

      this.cam.update(rdt);
      ease('flash', 3.2); ease('hurt', 1.6); ease('comboPop', 5); ease('foundPop', 4); ease('cheer', 0.6); ease('ring', 1.5);
      this.slowCd -= rdt; this.bubbleCd -= rdt;
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      if (this.bubble && (this.bubble.life -= rdt) <= 0) this.bubble = null;
      const hot = this.state === 'hanap' && (this.left < C.hurry || this.kids.some((k) => k.state === 'dash'));
      app.audio.update(this.dead ? 0 : this.left < C.hurry || this.t > 120 ? 2 : this.t > 40 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) {
          this.t += dt; this.heat = C.heat(this.t);
          if (!this.survived && this.t >= C.goalTime) {
            this.survived = true; this.cheer = 1; this.score += 5000;
            this.say(...W.dusk, P.pink, 2.6); this.flashScreen(P.orange, 0.6); this.cam.shake(0.4);
            DA.sfx.milestone(); DA.sfx.voice('uwi');
          }
          this.whistleCd = Math.max(0, this.whistleCd - dt);
          if (this.combo && (this.comboLeft -= dt) <= 0) this.combo = 0;
          if (this.state === 'bilang') this.count(dt); else if (this.state === 'hanap') this.search(dt, hot); else if ((this.pause -= dt) <= 0) this.newRound();
        }
        this.moveKids(dt);
        this.fx.update(dt);
      }
      this.frame(rdt);
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new TG.GameOverScene(this)); }
      }
    }
    count(dt) {
      this.counting += dt; const n = Math.min(3, Math.floor((this.counting / this.countFor) * 3) + 1);
      if (n > this.counted) { this.counted = n; DA.sfx.kaba(); if (n === 1) DA.sfx.kaluskos(); }
      if (this.counting >= this.countFor) this.begin();
    }

    // ---- You, the taya ----------------------------------------------------------------
    /** Tap a thing to look behind it, tap a running kid to chase, tap the ground to go there, hold to be led. */
    listen() {
      const i = this.app.input, q = i.pointer;
      if (q.clicked) { this.press = { x: q.x, y: q.y, led: false }; if (this.state === 'hanap') this.point(this.world(q)); }
      if (this.press) {
        if (!q.down) this.press = null;
        else if (this.state === 'hanap' && (this.press.led || Math.hypot(q.x - this.press.x, q.y - this.press.y) > 34)) { this.press.led = true; const w = this.world(q); this.go({ x: w.x, y: w.y }); }
      }
      const ax = (i.held('KeyD', 'ArrowRight') ? 1 : 0) - (i.held('KeyA', 'ArrowLeft') ? 1 : 0), ay = (i.held('KeyS', 'ArrowDown') ? 1 : 0) - (i.held('KeyW', 'ArrowUp') ? 1 : 0);
      this.keys = ax || ay ? { x: ax, y: ay } : null; if (this.keys) this.goal = null;
      if (i.pressed('Space', 'Enter') && this.state === 'hanap') { // look behind the nearest thing; nothing near? whistle
        const near = this.nearest(this.taya, 105); if (near) this.go({ spot: near }); else this.whistle();
      }
    }
    world(q) { const { view } = this.app; return { x: (q.x - view.w / 2) / this.cam.zoom + this.cam.x, y: (q.y - view.h / 2) / this.cam.zoom + this.cam.y }; }
    nearest(at, max) { let best = null, d = max; for (const s of this.spots) { const e = Math.hypot(s.x - at.x, s.y + 14 - at.y); if (e < d) { d = e; best = s; } } return best; }
    point(w) {
      let kid = null, d = 85; for (const k of this.kids) if (k.state === 'dash' || k.state === 'step') { const e = Math.hypot(k.x - w.x, k.y - 45 - w.y); if (e < d) { d = e; kid = k; } }
      if (kid) return this.go({ kid });
      let spot = null; d = 1; for (const s of this.spots) { const [sw, sh] = TG.Art.sizes[s.kind], e = Math.max(Math.abs(s.x - w.x) / (sw / 2 + 24), Math.abs(s.y - sh / 2 - w.y) / (sh / 2 + 24)); if (e < d) { d = e; spot = s; } }
      if (spot) { spot.pop = 1; return this.go({ spot }); }
      if (Math.hypot(this.taya.x - w.x, this.taya.y - 50 - w.y) < 62) return this.whistle();
      this.go({ x: w.x, y: w.y });
    }
    go(goal) { this.goal = goal; }
    whistle() {
      if (this.whistleCd > 0 || this.state !== 'hanap') return;
      this.whistleCd = C.whistle.every; this.whistles++; this.ring = 1; const p = this.taya;
      this.fx.ring(p.x, p.y - 50, { from: 20, to: C.whistle.r, life: 0.6, color: P.moon, width: 8 });
      this.pop(p.x, p.y - 130, 'PSST!', { color: P.moon, size: 3.6, life: 0.7 }); DA.sfx.sipol();
      for (const s of this.spots) if (s.hider && s.hider.state === 'hide' && dist(s, p) < C.whistle.r) { s.next = 0.12 + dist(s, p) / 900; s.giggle = true; }
    }
    movePlayer(dt) {
      const p = this.taya, g = this.goal, V = C.taya.speed;
      if (p.stun > 0) { p.stun -= dt; p.vx = p.vy = 0; return; }
      let tx = 0, ty = 0, stop = 4;
      if (this.keys) { const l = Math.hypot(this.keys.x, this.keys.y); tx = (this.keys.x / l) * 999; ty = (this.keys.y / l) * 999; } else if (g) {
        if (g.kid) { const k = g.kid; if (k.state !== 'dash' && k.state !== 'step') { this.goal = null; return; } const lead = Math.min(0.5, dist(p, k) / V) * 0.8; tx = k.x + k.vx * lead - p.x; ty = k.y + k.vy * lead - p.y; } // run to where it will be
        else if (g.spot) { tx = g.spot.x - p.x; ty = g.spot.y + 16 - p.y; stop = 24; } else { tx = g.x - p.x; ty = g.y - p.y; }
      }
      const d = Math.hypot(tx, ty);
      if (d <= stop) { p.vx = p.vy = 0; if (g && g.spot) { if ((p.act += dt) >= C.taya.check) { p.act = 0; this.goal = null; this.check(g.spot); } } else if (g && !g.kid) this.goal = null; return; }
      p.act = 0; if (d === 0) { p.vx = p.vy = 0; return; }
      const v = Math.min(V, (d - stop * 0.5) / dt); p.vx = (tx / d) * v; p.vy = (ty / d) * v; p.x += p.vx * dt; p.y += p.vy * dt;
      const lim = C.field.w / 2 + 20; p.x = CLAMP(p.x, -lim, lim); p.y = CLAMP(p.y, C.field.far + 20, 60);
      if (Math.abs(p.vx) > 20) p.face = Math.sign(p.vx);
      const a = Math.atan2(p.vy, p.vx), turn = Math.atan2(Math.sin(a - p.look), Math.cos(a - p.look)); p.look += turn * DA.damp(12, dt);
      if (this.fx.rng.chance(0.18)) this.fx.emit(p.x, p.y, this.fx.rng.range(-30, 30), -10, 0.35, 8, '#d8cfc0');
    }
    /** Look behind something. */
    check(s) {
      s.shake = 1; if (this.bot) this.bot.checked(s);
      if (s.hider && (s.hider.state === 'hide' || s.hider.state === 'step')) return this.catch(s.hider);
      this.taya.stun = C.taya.fooled; if (this.combo >= C.combo.step) this.pop(s.x, s.y - 40, W.comboLost, { color: '#ffffff', size: 2.8, life: 0.9 }); this.combo = 0;
      if (s.cat) { s.cat = false; this.fooledCat++; s.leap = 1; this.pop(s.x, s.y - 130, W.cat, { color: P.orange, size: 4.8, life: 1 }); DA.sfx.miyaw(); return; }
      this.fooled++; this.pop(s.x, s.y - 130, this.fx.rng.pick(W.none), { color: '#ffffff', size: 4, life: 0.8 }); DA.sfx.wrong();
    }
    catch(k) {
      const ran = k.state === 'dash', close = ran && dist(k, this.base) < C.sakto.base, last = this.hiding() === 1, was = this.comboMul(), fx = this.fx;
      if (k.spot.hider === k) k.spot.hider = null; k.spot.shake = 1; if (this.goal && this.goal.kid === k) this.goal = null;
      k.state = 'caught'; k.age = 0; k.vx = k.vy = 0; k.row = this.kids.filter((q) => q.state === 'caught').length - 1; if (!ran) { k.y = k.spot.y + 8; k.x = k.spot.x + (k.spot.flip ? -1 : 1) * 40; }
      this.found++; this.foundPop = 1; this.combo++; this.comboLeft = C.combo.window; this.comboPop = 1; this.bestCombo = Math.max(this.bestCombo, this.combo); this.cheer = 1;
      const pts = Math.round((C.points.find + (close ? C.points.sakto : 0)) * this.comboMul()), x = k.x, y = k.y - 60; this.score += pts;
      fx.ring(x, y, { from: 14, to: 130, life: 0.35, color: '#ffffff', width: 14 }); fx.burst(x, y, { count: 16, speed: 520, size: 8, life: 0.45, color: P.yellow, shape: 'spark' }); fx.burst(x, y, { count: 10, speed: 360, size: 10, life: 0.6, color: P.pink });
      this.call(close ? W.sakto : ran ? W.find[1] : last ? W.find[0] : fx.rng.pick([W.find[0], W.find[0], W.find[2]]), close ? P.good : P.yellow, close ? 10 : 7.4);
      this.pop(x, k.y - 128, '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.4, life: 0.9 });
      this.flashScreen(close ? P.good : '#ffffff', close ? 0.4 : 0.26); this.cam.shake(close ? 0.5 : 0.28); this.cam.zoomPunch(close ? 0.12 : 0.075); this.time.hitstop(0.05);
      if (close || last) this.time.slowmo(0.35, close ? 0.35 : 0.25);
      DA.sfx.kita({ step: Math.min(10, this.combo - 1) }); DA.sfx.grab();
      if (close) { this.sakto++; DA.sfx.near(); DA.sfx.voice('sakto'); } else DA.sfx.voice('nakita');
      if (this.comboMul() > was) { DA.sfx.combo({ step: this.comboMul() * 2 }); this.pop(this.taya.x, this.taya.y + 30, 'COMBO x' + this.comboMul(), { color: P.orange, size: 4.6, life: 1 }); }
      if (last) this.clear();
    }
    clear() {
      const pts = Math.round((C.points.clear + C.points.second * Math.floor(this.left)) * this.comboMul()); this.score += pts; if (!this.lost) this.cleared++;
      this.state = 'tapos'; this.pause = 1.05; this.goal = null; this.streak = this.lost ? 0 : this.streak + 1; const more = this.streak >= C.perfect && this.lives < C.lives.max;
      if (more) { this.lives++; this.streak = 0; DA.sfx.life(); }
      const b = this.base; this.pop(b.x, b.y - 30, this.lost ? W.rest : W.clear, { color: P.good, size: this.lost ? 4.6 : 6.6, life: 1.2 }); this.pop(b.x, b.y + 34, (more ? W.perfect + '  ' : '') + '+' + pts.toLocaleString('en-US'), { color: P.yellow, size: 3.6, life: 1.1 });
      for (const c of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(b.x, b.y - 40, { count: 8, speed: 640, size: 12, life: 0.9, color: c });
      if (this.lost) DA.sfx.coin({ step: 4 }); else DA.sfx.success({ step: Math.min(12, this.cleared) });
    }

    // ---- The search ---------------------------------------------------------------------
    search(dt, hot) {
      const r = this.rng, h = this.heat, p = this.taya;
      this.left -= dt; this.kabaCd -= dt;
      if (this.kabaCd <= 0) { const k = CLAMP(this.left / this.limit, 0, 1); this.kabaCd = hot ? 0.42 : 0.55 + k * 0.75; DA.sfx.kaba({ power: hot ? 1 : 1 - k * 0.7 }); }
      if (this.bot) this.bot.think(this, dt);
      this.movePlayer(dt);
      for (const s of this.spots) { // the giveaways
        if (s.tell && (s.tell.age += dt) > s.tell.max) s.tell = null;
        if (!s.hider && !s.cat) continue;
        if (s.hider && s.hider.state !== 'hide') continue;
        if ((s.next -= dt) > 0 || s.tell) continue;
        const kinds = s.kind === 'sampayan' ? ['silip', 'paa', 'paa'] : ['silip', 'silip', 'galaw', 'galaw', 'paa'];
        s.tell = { kind: s.giggle ? 'silip' : r.pick(kinds), age: 0, max: H.show(h), side: r.chance(0.5) ? 1 : -1 }; s.next = s.tell.max + r.range(...H.tell(h));
        if (s.tell.kind === 'galaw') { s.shake = 0.8; this.leaves(s); }
        DA.sfx.kaluskos({ power: 0.5 });
        if (s.giggle) { s.giggle = false; this.pop(s.x, s.y - TG.Art.sizes[s.kind][1] - 62, this.fx.rng.pick(W.giggle), { color: '#ffffff', size: 2.8, life: 0.8 }); DA.sfx.tuck(); }
        if (this.bot) this.bot.notice(s, this);
        if (this.bubbleCd <= 0 && s.hider && this.fx.rng.chance(0.4)) { this.bubbleCd = this.fx.rng.range(4, 7); this.bubble = { str: (this.fx.rng.chance(0.5) ? W.andyan : '') + W.where[s.kind], life: 1.5, max: 1.5 }; } // the caught ones and the neighbours tell on them
      }
      for (const k of this.kids) {
        if (k.state === 'hide') {
          k.dare -= dt; const d = dist(p, k), me = dist(k, this.base);
          if (k.dare <= 0 && ((d > H.far && dist(p, this.base) > me * 0.3) || k.dare < -4)) { k.state = 'step'; k.age = 0; k.side = Math.sign(this.base.x - k.x) || 1; k.spot.tell = null; k.spot.shake = 1; DA.sfx.kaluskos({ power: 1 }); this.leaves(k.spot); }
        } else if (k.state === 'step') { if ((k.age += dt) > H.warn(h)) { k.state = 'dash'; k.age = 0; if (k.spot.hider === k) k.spot.hider = null; DA.sfx.pass(); } } else if (k.state === 'dash') this.runHome(k, dt, p);
        if ((k.state === 'dash' || k.state === 'step') && dist(p, k) < C.taya.reach && p.stun <= 0) this.catch(k);
        if (this.state !== 'hanap') return;
      }
      if (this.left <= 0) this.timeUp();
    }
    runHome(k, dt, p) {
      const b = this.base; let dx = b.x - k.x, dy = b.y + 8 - k.y; const d = Math.hypot(dx, dy) || 1, near = dist(p, k); k.age += dt;
      dx /= d; dy /= d;
      if (near < 150 && d > 90) { const ax = (k.x - p.x) / (near || 1), ay = (k.y - p.y) / (near || 1), side = Math.sign(dx * ay - dy * ax) || 1; dx += -dy * side * 0.45; dy += dx * side * 0.45; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; } // dodges round you
      k.vx = dx * k.speed; k.vy = dy * k.speed; k.x += k.vx * dt; k.y += k.vy * dt;
      if (this.fx.rng.chance(0.2)) this.fx.emit(k.x, k.y, 0, -10, 0.35, 8, '#d8cfc0');
      if (!k.close && d < C.sakto.base && near < C.sakto.taya) { // will you make it?
        k.close = true; DA.sfx.delikado(); this.cam.zoomPunch(0.06); this.cam.shake(0.16);
        if (this.slowCd <= 0) { this.slowCd = C.sakto.every; this.time.slowmo(0.32, 0.55); this.pop(k.x, k.y - 125, W.almost, { color: P.alert, size: 4.4, life: 0.6 }); }
      }
      if (d < 34) this.home(k);
    }
    home(k) {
      const b = this.base; k.state = 'home'; k.age = 0; k.vx = k.vy = 0; this.escaped++; this.lost++; this.combo = 0; this.streak = 0;
      this.call(W.escape, P.alert, 8.4); this.fx.ring(b.x, b.y, { from: 20, to: 170, life: 0.45, color: P.alert, width: 14 }); this.fx.burst(b.x, b.y - 40, { count: 20, speed: 460, size: 11, life: 0.55, color: P.red });
      DA.sfx.takas(); DA.sfx.voice('nakatakas');
      if (this.loseMoon('takas')) return;
      if (!this.hiding()) { this.state = 'tapos'; this.pause = 0.9; this.goal = null; }
    }
    timeUp() {
      this.timeouts++; this.combo = 0; this.streak = 0; this.left = 0; this.goal = null; this.call(W.timeout, P.alert, 7.4); DA.sfx.buzzer();
      for (const k of this.kids) if (k.state === 'hide' || k.state === 'step' || k.state === 'dash') { k.state = 'home'; k.age = 0; k.vx = k.vy = 0; if (k.spot.hider === k) { k.x = k.spot.x + (k.spot.flip ? -1 : 1) * 44; k.y = k.spot.y + 6; } } // out they come, laughing
      this.state = 'tapos'; this.pause = 1.2; this.loseMoon('oras');
    }
    loseMoon(cause) {
      this.lives--; this.hurt = 1; this.cam.shake(0.6); this.flashScreen(P.red, 0.45);
      if (this.lives > 0) { DA.sfx.hurt(); return false; }
      this.cause = cause; this.dead = true; this.state = 'over'; this.goal = null;
      this.time.hitstop(0.2); this.time.slowmo(0.25, 1.2); this.cam.shake(1); this.cam.zoomPunch(0.15);
      this.app.audio.playMusic(null); DA.sfx.fail(); return true;
    }
    leaves(s) { const r = this.fx.rng, green = s.kind === 'halaman' || s.kind === 'puno'; for (let i = 0; i < 7; i++) this.fx.emit(s.x + r.range(-40, 40), s.y - r.range(40, 95), r.range(-90, 90), r.range(-120, -20), 0.6, green ? 10 : 7, green ? '#6fce5e' : '#e8dcc4'); }
    /** Everyone who is not being chased: running to hide, walking to the line, cheering. */
    moveKids(dt) {
      for (const s of this.spots) { s.shake = Math.max(0, s.shake - dt * 1.6); s.pop = Math.max(0, s.pop - dt * 4); if (s.leap) s.leap = Math.max(0, s.leap - dt * 1.3); }
      this.kids.forEach((k) => {
        if (k.state === 'scatter') { const q = DA.ease.inOutQuad ? DA.ease.inOutQuad(CLAMP(this.counting / this.countFor / 0.92, 0, 1)) : CLAMP(this.counting / this.countFor / 0.92, 0, 1), x = DA.lerp(k.x0, k.spot.x, q), y = DA.lerp(k.y0, k.spot.y - 6, q); k.vx = (x - k.x) / dt; k.vy = (y - k.y) / dt; k.x = x; k.y = y; return; }
        if (k.state === 'caught') { k.age += dt; if (k.age < 0.55) return; const tx = -C.field.w / 2 + 40 + k.row * 74, ty = 66, dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy); if (d < 8) { k.vx = k.vy = 0; k.inRow = true; return; } const v = Math.min(620, d / dt); k.vx = (dx / d) * v; k.vy = (dy / d) * v; k.x += k.vx * dt; k.y += k.vy * dt; return; }
        if (k.state === 'home') { k.age += dt; if (k.age > 1.1 && !this.dead) k.fade = Math.max(0, k.fade - dt * 3); }
      });
    }

    /** The big word; a better one replaces it. Always in the same place, over the base. */
    call(str, color, size) {
      this.fx.texts = this.fx.texts.filter((t) => !t.big);
      this.fx.text(0, this.base.y - 205, str, { color, size: Math.min(size, 700 / DA.textWidth(str, 1) / 1.15), life: 1.1, rise: 30 }); this.fx.texts[this.fx.texts.length - 1].big = true;
    }
    /** Floating word that stays inside the picture and never covers another fresh one. */
    pop(x, y, str, o) {
      const room = C.field.w / 2 + 50, size = Math.min(o.size, (room * 1.4) / DA.textWidth(str, 1)), lim = Math.max(0, room - DA.textWidth(str, size) * 0.72);
      const clash = () => this.fx.texts.find((t) => t.life > t.max * 0.3 && Math.abs(t.y - y) < (t.size + size) * 4.4 && Math.abs(t.x - x) < (DA.textWidth(t.str, t.size) + DA.textWidth(str, size)) * 0.6);
      y = Math.max(y, C.field.far + 20);
      for (let i = 0, t; i < 5 && (t = clash()); i++) y = t.y + (t.size + size) * 4.5;
      this.fx.text(CLAMP(x, -lim, lim), y, str, Object.assign({}, o, { size }));
    }
    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = Math.max(this.flash, amount); this.flashColor = color; }

    /** Camera: the whole street always fits, so every tell can be seen. */
    frame(dt) {
      const { view } = this.app, tall = view.h > view.w, top = tall ? 268 : 84, low = tall ? 34 : 0, s = this.demo ? 1 : C.spread(this.heat), y0 = C.base.y + (C.field.far + 12 - C.base.y) * s, y1 = 112;
      const z = Math.min(view.w / (C.field.w * s + 40), (view.h - top - low) / (y1 - y0)), y = (y0 + y1) / 2 - (top - low) / 2 / z;
      this.cam.px = this.cam.x; this.cam.py = this.cam.y;
      this.cam.zoom = dt >= 1 ? z : DA.lerp(this.cam.zoom, z, DA.damp(4, dt)); this.cam.x = 0; this.cam.y = dt >= 1 ? y : DA.lerp(this.cam.y, y, DA.damp(4, dt));
      if (dt >= 1) this.cam.snap(0, y);
    }
    /** Title screen backdrop: a quiet street where things keep rustling. */
    idle(dt) {
      this.real += dt; this.heat = 0.45; this.state = 'hanap'; this.frame(1);
      for (const k of this.kids) { k.state = 'hide'; k.x = k.px = k.spot.x; k.y = k.py = k.spot.y; }
      for (const s of this.spots) { if (s.tell && (s.tell.age += dt) > s.tell.max) s.tell = null; s.shake = Math.max(0, s.shake - dt * 1.6); if (s.hider && (s.next -= dt) <= 0) { s.tell = { kind: 'silip', age: 0, max: 1.3, side: 1 }; s.next = this.fx.rng.range(2, 4); } }
    }

    // ---- Drawing ------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, A = TG.Art;
      if (this.app.scenes.top !== this && !this.app.scenes.top.updateBelow) alpha = 1;
      this.cam.begin(ctx, view, alpha);
      const rect = this.cam.rect(view, 50);
      A.kalye(ctx, this, rect);
      A.guhit(ctx, this);
      A.everyone(ctx, this, alpha);
      A.night(ctx, this, rect, alpha);
      A.glints(ctx, this);
      A.bubble(ctx, this);
      this.fx.render(ctx, alpha);
      if (this.state === 'bilang' && !this.demo) A.pikit(ctx, this, rect);
      this.fx.renderText(ctx);
      ctx.restore();
      if (!this.demo) TG.HUD.render(ctx, this, view);
    }
  };
})(window.DA, window.TG);
