/* sari-sari/play.js - the playing scene: the pila, serving, sukli, patience and juice. */
(function (DA, ST) {
  'use strict';
  const C = ST.CONFIG, P = C.palette, W = C.words;
  const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF'];
  const CHANGE_KEYS = ['KeyZ', 'KeyX', 'KeyC'];
  const ITEM = Object.fromEntries(C.items.map((it) => [it.id, it]));

  const song = {
    bpm: C.music.bpm,
    step(au, i, at, intensity) {
      const S = C.music, s = i % 16, bar = Math.floor(i / 16) % 4, f = (n) => S.root * Math.pow(2, (n + [0, 5, 7, 0][bar]) / 12);
      if (S.bass[s] !== null) au.tone({ freq: f(S.bass[s]) / 2, dur: 0.16, type: 'triangle', vol: 0.2, at });
      if (s % 8 === 0) au.tone({ freq: 140, to: 50, dur: 0.12, type: 'sine', vol: 0.26, at });
      if (s % 8 === 4) au.noise({ dur: 0.07, vol: 0.09, cutoff: 2200, at });
      if (s % 4 === 2 || (intensity > 1 && s % 2)) au.noise({ dur: 0.03, vol: 0.05, cutoff: 6500, type: 'highpass', at });
      if (S.lead[s] !== null && (bar % 2 || intensity > 0)) au.tone({ freq: f(S.lead[s]) * 2, dur: 0.1, type: 'square', vol: 0.022, at });
      if (intensity > 1 && s % 4 === 0) au.tone({ freq: f(S.lead[s] === null ? 12 : S.lead[s]) * 4, dur: 0.05, type: 'square', vol: 0.014, at });
    },
  };

  /** Where everything goes. Tall: window over shelf. Wide: window left, shelf right. */
  ST.layout = (view) => {
    const tall = view.h > view.w, L = { tall, x: 0 };
    if (tall) {
      const shelf = Math.min(520, view.h * 0.385), extra = Math.max(0, view.h - 1280);
      L.w = view.w; L.winY = 262 + extra * 0.4; L.counterH = 122; L.counterY = view.h - shelf - 26 - L.counterH;
      L.grid = { x: 20, y: L.counterY + L.counterH + 10, w: view.w - 40, h: shelf - 4 };
      L.hud = 84;
    } else {
      L.w = Math.round(view.w * 0.58); L.winY = 172; L.counterH = 122; L.counterY = view.h - L.counterH;
      L.grid = { x: L.w + 24, y: 22, w: view.w - L.w - 46, h: view.h - 44 };
      L.hud = 0;
    }
    const G = L.grid, gap = 11, w = (G.w - gap * 3) / 4, h = (G.h - gap * 2) / 3;
    L.tiles = C.items.map((_, i) => ({ x: G.x + (i % 4) * (w + gap), y: G.y + Math.floor(i / 4) * (h + gap), w, h }));
    L.slotW = L.w / C.slots;
    L.slotX = (i) => L.x + (i + 0.5) * L.slotW;
    L.bubbleY = L.winY + 4;
    L.change = [0, 1, 2].map((i) => ({ x: L.x + L.w / 2 - 330 * Math.min(1, L.w / 720) + i * 224 * Math.min(1, L.w / 720), y: L.counterY + 48, w: 212 * Math.min(1, L.w / 720), h: 66 }));
    return L;
  };

  ST.PlayScene = class PlayScene {
    constructor({ bot = false, seed } = {}) { this.botMode = bot; this.seed = seed; }

    enter(app) {
      this.app = app;
      this.rng = new DA.RNG(this.seed);
      this.fx = new DA.Particles({ max: 500, blend: 'source-over' });
      this.cam = new DA.Camera();
      this.time = new DA.TimeControl();
      this.relayout();
      this.bot = this.botMode ? new ST.Bot(this.rng.seed, this.L) : null;

      this.t = 0; this.real = 0;
      this.pila = [];                             // waiting behind, first in line first
      this.slots = Array(C.slots).fill(null);     // being served at the window
      this.freeAt = Array(C.slots).fill(0);       // when each spot opens up again
      this.leaving = [];                          // walking off, happy or not
      this.flying = [];                           // goods on their way to a suki
      this.sukli = null;
      this.next = 0.4; this.open = C.items.filter((it) => it.at <= 0).length;
      this.hearts = C.hearts.start; this.heartPop = 0;
      this.kita = 0; this.shown = 0; this.served = 0; this.lost = 0; this.sakto = 0; this.sukliOk = 0;
      this.streak = 0; this.bestStreak = 0; this.streakPop = 0; this.kitaPop = 0; this.slowCd = 0;
      this.phase = 0; this.phaseAge = 9; this.rush = null; this.rushAge = 0;
      this.banner = null; this.flash = 0; this.flashColor = '#ffffff'; this.hurt = 0;
      this.tapped = { i: -1, left: 0 }; this.catJoy = 0;
      this.survived = false; this.dead = false; this.deadFor = 0;
      this.say(C.phases[0].name, 'PINDUTIN ANG ITEM, IBIGAY SA SUKI', P.yellow, 2);
      app.audio.playMusic(song);
    }
    exit() { this.app.audio.playMusic(null); }
    onBlur() { if (!this.bot && !this.dead) this.app.scenes.push(new ST.PauseScene(this)); }
    relayout() { this.L = ST.layout(this.app.view); this.shape = this.app.view.w + 'x' + this.app.view.h; }

    mul() { return Math.min(C.streak.maxMul, 1 + Math.floor(this.streak / C.streak.step) * C.streak.bonus); }
    atWindow() { return this.slots.filter((c) => c && c.state === 'wait'); }
    wants(id) { return this.slots.some((c) => c && c.state === 'wait' && c.need.some((n) => n.id === id && n.left)); }
    // Used by tools/simulate.js and tools/record.js
    status() { return `P${this.kita}, ${this.served} suki served, ${this.hearts} hearts, pila ${this.pila.length}`; }
    report() { return `P${String(this.kita).padStart(6)}  served ${String(this.served).padStart(3)}  lost ${this.lost}  sakto ${this.sakto}  sukli ${this.sukliOk}  best streak ${this.bestStreak}`; }

    // ---- Step ------------------------------------------------------------------------
    update(rdt) {
      const { app } = this;
      if (!this.dead && app.input.pressed('KeyP', 'Escape')) return app.scenes.push(new ST.PauseScene(this));
      if (this.shape !== app.view.w + 'x' + app.view.h) this.relayout();
      this.real += rdt;
      const dt = this.time.advance(rdt);
      this.cam.update(rdt);
      const fade = (k, rate) => { this[k] = Math.max(0, this[k] - rdt * rate); };
      fade('flash', 3.4); fade('hurt', 1.5); fade('streakPop', 4); fade('kitaPop', 5); fade('heartPop', 2.5); fade('catJoy', 1); fade('slowCd', 1);
      this.tapped.left = Math.max(0, this.tapped.left - rdt * 6);
      this.phaseAge += rdt; this.rushAge += rdt;
      this.shown = DA.lerp(this.shown, this.kita, DA.damp(9, rdt));
      if (this.banner && (this.banner.life -= rdt) <= 0) this.banner = null;
      app.audio.update(this.dead ? 0 : this.rush ? 2 : this.t > 45 ? 1 : 0);

      if (dt > 0) {
        if (!this.dead) {
          this.t += dt;
          this.clock(); this.arrivals(dt); this.controls(dt); this.waiting(dt);
        }
        this.walk(dt); this.fly(dt);
        this.fx.update(dt);
      }
      if (this.dead) {
        this.deadFor += rdt;
        if (this.deadFor > 1.9 && !this.overShown) { this.overShown = true; app.scenes.push(new ST.GameOverScene(this)); }
      }
    }

    /** Time of day, new stock and rushes. */
    clock() {
      const next = C.phases[this.phase + 1];
      if (next && this.t >= next.at) { this.phase++; this.phaseAge = 0; }
      const open = C.items.filter((it) => it.at <= this.t).length;
      if (open > this.open) {
        const fresh = C.items.slice(this.open, open);
        for (let i = this.open; i < open; i++) { const b = this.L.tiles[i]; this.fx.ring(b.x + b.w / 2, b.y + b.h / 2, { from: 20, to: 120, life: 0.6, color: P.yellow, width: 12 }); this.fx.burst(b.x + b.w / 2, b.y + b.h / 2, { count: 22, speed: 420, size: 11, life: 0.7, color: P.yellow }); }
        this.open = open;
        this.say(W.stock, fresh.map((it) => it.name).join(' AT '), P.good, 1.9);
        DA.sfx.levelup();
      }
      const rush = C.rushes.find((r) => this.t >= r.at && this.t < r.until) || null;
      if (rush && rush !== this.rush) {
        const last = rush.at >= C.goalTime;
        if (last) this.survived = true;
        this.rushAge = 0;
        this.say(rush.name, rush.sub, P.alert, last ? 2.8 : 2.1);
        this.flashScreen(P.red, 0.7); this.cam.shake(last ? 0.8 : 0.55); this.cam.zoomPunch(0.06);
        if (last) { DA.sfx.fanfare(); DA.sfx.voice('uwi'); } else { DA.sfx.rush(); DA.sfx.voice('pabili'); }
        for (let i = 0; i < rush.crowd && this.pila.length < C.maxPila; i++) { this.rush = rush; this.pila.push(this.customer()); }
      }
      this.rush = rush;
    }

    // ---- The pila -----------------------------------------------------------------------
    arrivals(dt) {
      this.next -= dt;
      if (this.next <= 0) {
        this.next = (C.gap(this.t) / (this.rush ? this.rush.rate : 1)) * this.rng.range(0.7, 1.3);
        if (this.pila.length < C.maxPila) this.pila.push(this.customer());
      }
      for (const i of [1, 2, 0, 3]) if (this.pila.length && !this.slots[i] && this.t >= this.freeAt[i]) { // middle spots first
        const c = this.pila.shift();
        c.slot = i; c.state = 'wait'; c.age = 0;
        this.slots[i] = c;
      }
    }
    customer() {
      const r = this.rng, t = this.t, rush = this.rush, L = this.L;
      const crowd = rush && rush.who && r.chance(0.75) ? C.suki.filter((s) => rush.who.includes(s.type)) : C.suki;
      const who = r.sample(crowd, 1, (s) => s.weight)[0];
      const pick = (weights) => { let v = r.range(0, weights.reduce((a, b) => a + b, 0)); for (let i = 0; i < weights.length; i++) if ((v -= weights[i]) < 0) return i + 1; return 1; };
      const kinds = pick(C.kinds(t)), stock = C.items.slice(0, this.open).filter((it) => !(who.kid && it.adult));
      const need = r.sample(stock, kinds, () => 1).map((it) => { const n = Math.min(it.max || 4, kinds > 1 ? Math.min(3, pick(C.counts(t))) : pick(C.counts(t))); return { id: it.id, n, left: n, landed: 0, pop: 0 }; });
      const units = need.reduce((a, n) => a + n.n, 0), max = C.patience(t) + units * C.patiencePerUnit;
      const text = need.length > 1 ? r.pick(W.many) : r.pick(ITEM[need[0].id].say).replace('{n}', C.numbers[need[0].n]);
      const x = r.chance(0.5) ? L.x - 90 : L.x + L.w + 90;
      return { type: who.type, need, units, text, max, patience: max, state: 'line', age: 0, x, px: x, y: 0, k: 0.6, pop: 0, seed: r.range(0, 9), shake: 0 };
    }
    waiting(dt) {
      for (const c of this.pila) c.patience = Math.max(1.5, c.patience - dt * C.linePatience);
      for (const c of this.atWindow()) {
        c.age += dt;
        if (c.age < 0.35 || !c.need.some((n) => n.left)) continue; // still walking up, or the goods are in the air
        const was = c.patience / c.max;
        c.patience -= dt;
        const f = c.patience / c.max;
        if (was >= 0.25 && f < 0.25) { c.shake = 1; DA.sfx.alert(); }
        if (c.patience <= 0) this.walkOut(c);
        if (this.dead) return;
      }
      const s = this.sukli;
      if (s && (s.age += dt) > C.sukli.time) { this.fx.text(this.L.slotX(s.who.slot), this.L.counterY - 190, W.sukliLate, { color: '#ffffff', size: 2.8, life: 1 }); this.sukli = null; this.pay(s.who, 0); }
    }
    /** Smooth walking for everyone on screen. */
    walk(dt) {
      const L = this.L, go = (c, x, y, k, rate) => { const q = DA.damp(rate, dt); c.px = c.x; c.x = DA.lerp(c.x, x, q); c.y = DA.lerp(c.y, y, q); c.k = DA.lerp(c.k, k, q); c.pop = Math.max(0, c.pop - dt * 4); c.shake = Math.max(0, c.shake - dt * 2); for (const n of c.need) n.pop = Math.max(0, n.pop - dt * 5); };
      this.pila.forEach((c, i) => go(c, L.x + L.w * (0.09 + 0.82 * (((i * 5) % C.maxPila) + 0.5) / C.maxPila), -96 - (i % 2) * 14, 0.6, 5));
      for (const c of this.slots) if (c) go(c, L.slotX(c.slot), 0, 1, 9);
      for (const c of this.leaving) { c.age += dt; c.px = c.x; if (c.age > 0.45) { c.x += c.dir * dt * (c.state === 'angry' ? 520 : 400); c.y = Math.abs(Math.sin(c.age * 13)) * -14; } }
      this.leaving = this.leaving.filter((c) => c.age < 2.2);
    }

    // ---- Player actions -----------------------------------------------------------------------
    controls(dt) {
      if (this.bot) return this.bot.act(this, dt);
      const i = this.app.input;
      KEYS.forEach((k, n) => { if (i.pressed(k)) this.serve(n); });
      CHANGE_KEYS.forEach((k, n) => { if (this.sukli && i.pressed(k)) this.giveChange(n); });
      if (i.pointer.clicked) this.tap(i.pointer.x, i.pointer.y);
    }
    tap(x, y) {
      const p = { x, y }, L = this.L;
      if (this.sukli) { const n = L.change.findIndex((b) => DA.pointInBox(p, b)); if (n >= 0) return this.giveChange(n); }
      const n = L.tiles.findIndex((b) => DA.pointInBox(p, b));
      if (n >= 0) return this.serve(n);
    }

    /** Send one item to whoever wants it and is closest to leaving. */
    serve(n) {
      if (n >= this.open || this.dead) return;
      const it = C.items[n], L = this.L, b = L.tiles[n];
      this.tapped = { i: n, left: 1 };
      let who = null;
      for (const c of this.atWindow()) if (c.need.some((q) => q.id === it.id && q.left) && (!who || c.patience < who.patience)) who = c;
      if (!who) return this.wrong(b);
      const need = who.need.find((q) => q.id === it.id && q.left);
      need.left--;
      this.flying.push({ id: it.id, who, need, x0: b.x + b.w / 2, y0: b.y + b.h / 2, t: 0, spin: this.fx.rng.range(-3, 3) });
      DA.sfx.pop();
    }
    wrong(b) {
      this.breakStreak();
      for (const c of this.atWindow()) { c.patience = Math.max(0.3, c.patience - c.max * C.wrongTap); c.shake = 0.5; }
      this.fx.text(DA.clamp(b.x + b.w / 2, 130, this.app.view.w - 130), b.y + 10, this.fx.rng.pick(W.wrong), { color: P.alert, size: 3, life: 0.8 });
      this.cam.shake(0.22);
      DA.sfx.wrong();
    }
    breakStreak() { if (this.streak >= C.streak.step) this.fx.text(this.L.x + this.L.w / 2, this.L.counterY - 40, 'STREAK TAPOS NA', { color: '#ffffff', size: 2.8, life: 0.9 }); this.streak = 0; }

    fly(dt) {
      const L = this.L;
      for (const f of this.flying) {
        f.t += dt / 0.2;
        const k = Math.min(1, f.t), x1 = L.slotX(f.who.slot), y1 = L.counterY - 60;
        f.x = DA.lerp(f.x0, x1, k); f.y = DA.lerp(f.y0, y1, k) - Math.sin(k * Math.PI) * 90;
        if (f.t >= 1) this.land(f, x1, y1);
      }
      this.flying = this.flying.filter((f) => f.t < 1);
    }
    land(f, x, y) {
      const c = f.who;
      f.need.landed++; f.need.pop = 1; c.pop = 1;
      this.fx.burst(x, y, { count: 7, speed: 340, size: 9, life: 0.35, color: '#ffffff' });
      this.fx.text(x + 34, y - 26, '+₱' + ITEM[f.id].price, { color: P.yellow, size: 2.4, life: 0.5, rise: 90 });
      DA.sfx.pop({ high: true });
      if (this.dead || c.state !== 'wait' || c.need.some((n) => n.landed < n.n)) return;
      this.complete(c);
    }

    /** Whole order handed over. Some suki now need change. */
    complete(c) {
      const S = C.sukli, r = this.rng, left = Math.max(0, c.patience / c.max);
      c.total = c.need.reduce((a, n) => a + n.n * ITEM[n.id].price, 0);
      c.tip = Math.round(c.total * C.tip * left);
      c.clutch = left < C.sakto.below;
      const bill = S.bills.find((b) => b > c.total);
      if (!this.sukli && this.t > S.from && bill && r.chance(S.chance)) {
        const change = bill - c.total, set = new Set([change]);
        while (set.size < 3) { const v = change + r.pick([-10, 10, -5, 5, -1, 1, 20, -2, 2]); if (v > 0 && v < bill) set.add(v); }
        c.state = 'sukli'; c.text = r.pick(W.sukli); c.bill = bill;
        this.sukli = { who: c, change, bill, choices: r.sample([...set], 3, () => 1), age: 0 };
        DA.sfx.ask();
        return;
      }
      this.pay(c, 0);
    }
    giveChange(n) {
      const s = this.sukli, ok = s.choices[n] === s.change, b = this.L.change[n], x = b.x + b.w / 2;
      this.sukli = null;
      if (ok) { this.sukliOk++; this.fx.burst(x, b.y + 20, { count: 16, speed: 520, size: 11, life: 0.5, color: P.coin }); }
      else { this.breakStreak(); this.cam.shake(0.2); DA.sfx.wrong(); }
      this.fx.text(this.L.x + this.L.w / 2, this.L.counterY + 20, ok ? W.sukliGood : W.sukliBad, { color: ok ? P.good : P.alert, size: 3.6, life: 1 });
      this.pay(s.who, ok ? C.sukli.bonus : 0);
    }

    /** The happy ending: money, streak, sparks and a wave goodbye. */
    pay(c, extra) {
      const L = this.L, X = L.slotX(c.slot), Y = L.counterY - 120, r = this.fx.rng, S = C.sakto;
      const before = this.mul();
      this.served++; this.streak++; this.streakPop = 1; this.kitaPop = 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const mul = this.mul(), sum = Math.round((c.total + c.tip + extra + (c.clutch ? S.bonus : 0)) * mul);
      this.kita += sum;
      this.release(c, 'happy');
      c.text = r.pick(c.clutch ? W.sakto : W.served);
      this.fx.burst(X, Y, { count: c.clutch ? 34 : 18, speed: c.clutch ? 900 : 620, size: 13, life: 0.6, color: P.coin });
      this.fx.burst(X, Y, { count: 10, speed: 500, size: 9, life: 0.5, color: r.pick([P.red, P.green, P.pink, P.blue]) });
      this.fx.ring(X, Y, { from: 20, to: c.clutch ? 170 : 110, life: 0.32, color: '#ffffff', width: 10 });
      this.fx.text(X, Y - 60, '+₱' + sum, { color: P.yellow, size: Math.min(5, 3.4 + sum / 120), life: 1, rise: 110 });
      for (let i = 0; i < 4; i++) this.fx.emit(X, Y, r.range(-260, 260), r.range(-620, -380), 0.7, 14, '#ffe07a', 'bit', 1.5);
      DA.sfx.chaching({ step: this.streak }); // the till climbs with the streak
      if (c.clutch) {
        this.sakto++; DA.sfx.near(); DA.sfx.voice('lusot'); // served at the last second
        this.cam.shake(0.3); this.cam.zoomPunch(0.05);
        if (this.slowCd <= 0) { this.slowCd = S.slowmoEvery; this.time.slowmo(0.4, 0.14); }
      }
      if (mul > before) {
        this.catJoy = 1.6; DA.sfx.combo({ step: mul * 2 });
        this.cam.shake(0.45); this.cam.zoomPunch(0.05); this.flashScreen(P.yellow, 0.35);
        this.fx.text(L.x + L.w / 2, L.counterY - 230, W.streak + ' X' + mul, { color: P.yellow, size: 5.6, life: 1.2, rise: 40 });
        for (const k of [P.red, P.yellow, P.blue, P.green, P.pink]) this.fx.burst(L.x + L.w / 2, L.counterY - 200, { count: 12, speed: 900, size: 12, life: 0.9, color: k });
      }
      if (this.streak % C.hearts.streak === 0 && this.hearts < C.hearts.max) { this.hearts++; this.heartPop = 1; DA.sfx.life(); this.fx.text(L.x + L.w / 2, L.counterY - 290, W.heart, { color: P.good, size: 4, life: 1.3 }); }
    }
    /** Free the window spot and send them on their way. */
    release(c, state) { this.slots[c.slot] = null; this.freeAt[c.slot] = this.t + C.stepUp; c.state = state; c.age = 0; c.dir = c.slot < C.slots / 2 ? -1 : 1; this.leaving.push(c); }

    walkOut(c) {
      const L = this.L, X = L.slotX(c.slot), Y = L.counterY - 150;
      this.release(c, 'angry');
      c.text = this.fx.rng.pick(W.angry);
      this.lost++; this.hearts--; this.hurt = 1; this.heartPop = 1;
      this.breakStreak();
      this.cam.shake(0.65); this.flashScreen(P.red, 0.45);
      this.fx.burst(X, Y, { count: 24, speed: 620, size: 13, life: 0.6, color: P.red });
      this.fx.text(X, Y - 60, 'UMALIS!', { color: P.alert, size: 4, life: 1 });
      DA.sfx.buzzer();
      if (this.hearts <= 0) return this.close();
      if (this.hearts === 1) this.say(W.last[0], W.last[1], P.alert, 1.6);
    }
    close() {
      const au = this.app.audio;
      this.dead = true; this.sukli = null; this.banner = null;
      this.time.hitstop(0.12); this.time.slowmo(0.3, 0.7);
      this.cam.shake(1); this.cam.zoomPunch(0.12); this.flashScreen('#ffffff', 0.8);
      au.playMusic(null);
      DA.sfx.shutter(); DA.sfx.fail();
    }

    say(title, sub, color, life) { this.banner = { title, sub, color, life, max: life }; }
    flashScreen(color, amount) { this.flash = amount; this.flashColor = color; }

    // ---- Drawing --------------------------------------------------------------------------------
    render(ctx, alpha) {
      const { view } = this.app, { L, cam } = this, A = ST.Art, T = this.real;
      if (this.shape !== view.w + 'x' + view.h) this.relayout();
      const top = this.L === L ? L : this.L;
      cam.snap(view.w / 2, view.h / 2);
      cam.begin(ctx, view, 1);
      if (this.phaseAge < 2 && this.phase) { A.street(ctx, view, top, this.phase - 1, T); ctx.globalAlpha = this.phaseAge / 2; }
      A.street(ctx, view, top, this.phase, T);
      ctx.globalAlpha = 1;

      for (let i = this.pila.length - 1; i >= 0; i--) this.person(ctx, this.pila[i], alpha, T);
      for (const c of this.leaving) if (c.age > 0.45) this.person(ctx, c, alpha, T);
      for (const c of this.slots) if (c) this.person(ctx, c, alpha, T);
      for (const c of this.leaving) if (c.age <= 0.45) this.person(ctx, c, alpha, T);
      A.store(ctx, view, top, this.open);
      for (let i = 0; i <= C.slots; i++) A.sway(ctx, top.x + DA.clamp(i * top.slotW, 22, top.w - 22), top.winY - 18, i, T);
      A.cat(ctx, top.x + top.w * 0.5, top.counterY + 6, 0.78, this.catJoy > 0 ? 2 : this.rush ? 1 : 0, T);
      for (const c of this.leaving) if (c.age < 0.95) this.shout(ctx, c);
      for (const c of this.slots) if (c && c.age > 0.12) this.bubble(ctx, c, T);
      if (this.sukli) ST.HUD.sukli(ctx, this, top);

      // Shelf highlights: what you just tapped, and early on what to tap
      C.items.forEach((it, i) => {
        if (i >= this.open) return;
        const hint = this.t < C.hintUntil && !this.bot && this.wants(it.id), hot = i === this.tapped.i ? this.tapped.left : 0;
        if (hot > 0) A.tile(ctx, top.tiles[i], it, true, hot);
        if (hint) { const b = top.tiles[i]; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(T * 8); DA.panel(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, { fill: null, stroke: P.orange, line: 7, radius: 12 }); ctx.globalAlpha = 1; }
      });
      if (this.dead) A.shutter(ctx, view, top, DA.ease.inCubic(DA.clamp((this.deadFor - 0.5) / 0.6, 0, 1)));
      for (const f of this.flying) if (f.x !== undefined) A.item(ctx, f.id, f.x, f.y, 0.95 - f.t * 0.25, f.spin * f.t);
      this.fx.render(ctx, alpha);
      if (this.bot && !this.dead) A.hand(ctx, DA.ix(this.bot, alpha), DA.iy(this.bot, alpha), this.bot.press);
      this.fx.renderText(ctx);
      ctx.restore();
      ST.HUD.render(ctx, this, view, top);
    }

    person(ctx, c, alpha, T) {
      const f = c.patience / c.max;
      const mood = c.state === 'angry' ? 3 : c.state === 'happy' || c.state === 'sukli' ? 0 : f > 0.62 ? 0 : f > 0.38 ? 1 : f > 0.2 ? 2 : 3;
      const fidget = c.state === 'wait' && f < 0.38 ? Math.sin(T * 38) * (0.38 - f) * 13 : 0;
      ST.Art.suki(ctx, c.type, mood, DA.ix(c, alpha) + fidget + Math.sin(T * 60) * c.shake * 6, this.L.counterY + 8 + c.y - Math.abs(Math.sin(T * 2.4 + c.seed)) * 4 - c.pop * 12, c.k * (1 + c.pop * 0.05), c.state === 'angry' ? Math.sin(c.age * 20) * 0.05 : 0);
    }

    /** Order bubble with the patience bar: the thing viewers watch. */
    bubble(ctx, c, T) {
      const L = this.L, w = Math.min(166, L.slotW - 12), h = 148, k = DA.ease.outBack(Math.min(1, (c.age - 0.12) * 5)), f = DA.clamp(c.patience / c.max, 0, 1);
      const late = c.state === 'wait' && f < 0.25, beat = late ? 1 + Math.sin(T * 16) * 0.025 : 1;
      ctx.save();
      ctx.translate(L.slotX(c.slot), L.bubbleY + h); ctx.scale(k * beat, k * beat);
      DA.panel(ctx, -w / 2, -h, w, h, { fill: late ? '#ffe0d8' : '#fffdf5', stroke: late ? P.red : P.ink, line: 4, radius: 16 });
      ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(0, 16); ctx.lineTo(12, -3); ctx.closePath(); ctx.fillStyle = late ? '#ffe0d8' : '#fffdf5'; ctx.fill();
      if (c.state === 'sukli') { DA.panel(ctx, -w / 2 + 22, -h + 18, w - 44, 48, { fill: '#a8d8a0', stroke: P.ink, line: 3, radius: 5 }); DA.text(ctx, '₱' + c.bill, 0, -h + 43, { size: 4, align: 'center', color: '#1f5a30' }); }
      else {
        const n = c.need.length, size = n === 1 ? 0.78 : n === 2 ? 0.62 : 0.5, step = n === 1 ? 0 : (w - 18) / n;
        c.need.forEach((q, i) => {
          const x = (i - (n - 1) / 2) * step - (n === 1 ? 24 : 0), y = -h + (n === 1 ? 45 : 36), left = q.n - q.landed;
          if (!left) { ctx.globalAlpha = 0.28; ST.Art.item(ctx, q.id, x, y, size); ctx.globalAlpha = 1; ctx.strokeStyle = P.green; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 4, y + 11); ctx.lineTo(x + 16, y - 13); ctx.stroke(); return; }
          ST.Art.item(ctx, q.id, x, y, size * (1 + q.pop * 0.25));
          if (n === 1) DA.text(ctx, 'x' + left, 42, y, { size: 4.6 + q.pop, align: 'center', color: P.red });
          else DA.text(ctx, 'x' + left, x, y + 35, { size: 2.6 + q.pop * 0.6, align: 'center', color: P.red });
        });
      }
      const lines = c.lines && c.lineFor === c.text ? c.lines : (c.lineFor = c.text, c.lines = DA.wrapText(c.text, 2, w - 16));
      lines.slice(0, 2).forEach((s, i) => ST.Art.label(ctx, s, 0, -h + (lines.length > 1 ? 94 : 101) + i * 18, w - 14, 2, P.ink));
      if (c.state === 'wait') DA.bar(ctx, -w / 2 + 10, -21, w - 20, 13, f, { color: f > 0.55 ? P.green : f > 0.25 ? '#f5a91c' : P.red, back: '#d8c9ae', border: P.ink });
      ctx.restore();
    }
    /** Parting words. */
    shout(ctx, c) {
      const L = this.L, angry = c.state === 'angry', w = Math.min(172, L.slotW - 8), lines = DA.wrapText(c.text, 2.6, w - 14), h = 26 + lines.length * 24;
      const x = L.slotX(c.slot), y = L.bubbleY + 78 - c.age * 26;
      ctx.globalAlpha = Math.min(1, (0.95 - c.age) * 5);
      DA.panel(ctx, x - w / 2, y - h / 2, w, h, { fill: angry ? P.red : P.green, stroke: P.ink, line: 4, radius: 14 });
      lines.forEach((s, i) => ST.Art.label(ctx, s, x, y + (i - (lines.length - 1) / 2) * 24, w - 14, 2.6, '#ffffff'));
      ctx.globalAlpha = 1;
    }
  };
})(window.DA, window.ST);
