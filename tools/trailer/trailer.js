/* tools/trailer/trailer.js - plays a trailer config on the canvas: the timeline, sound cues and voice slots.
 *
 *   index.html                         the brand trailer (trailer-config.js)
 *   index.html?config=trailer-sipa     another config file in this folder
 *   node ../record.js --trailer trailer-config      saves it as an MP4 with sound
 *
 * It is stepped at a fixed 60 per second like the games, so the recorder films it the same way. */
(function (DA) {
  'use strict';
  const T = DA.trailer, L = T.look, HOME = new URL('.', document.currentScript.src).href;
  const VOICE_AT = 0.3; // a recording starts this long after its beat
  const BAR = T.SIXTEENTH * 16;

  class Trailer {
    constructor(config) { this.config = config; this.voices = {}; this.t = 0; this.dead = false; this.ready = false; this.paused = false; this.fit(); }
    /** Lays the beats end to end. A recording longer than its beat makes the beat longer, by whole bars. */
    fit() {
      let at = 0;
      this.beats = this.config.beats.map((b, i) => {
        const v = this.voices[b.id], need = v ? VOICE_AT + v.seconds + 0.15 : 0, seconds = need > b.seconds ? b.seconds + Math.ceil((need - b.seconds) / BAR - 1e-6) * BAR : b.seconds;
        const beat = { b, i, at, seconds, end: at + seconds }; at += seconds; return beat;
      });
      this.total = at;
    }
    /** Where each recording is expected, for the recorder. */
    voiceSlots() { return this.beats.map(({ b, seconds }) => ({ id: b.id, folder: this.config.voiceFolder, audioFile: b.audioFile || null, seconds })); }
    /** The recorder hands over decoded files here; the page itself plays them with setVoiceFile. */
    async setVoice(id, bytes) {
      const buffer = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes), d = buffer.getChannelData(0), win = 4800, rms = [];
      for (let i = 0; i + win <= d.length; i += win) { let e = 0; for (let j = i; j < i + win; j++) e += d[j] * d[j]; rms.push(Math.sqrt(e / win)); }
      const loud = rms.sort((a, b) => a - b)[Math.floor(rms.length * 0.85)] || 0;
      this.voices[id] = { buffer, seconds: buffer.duration, gain: loud > 0.001 ? DA.clamp(0.2 / loud, 0.1, 12) : 1 }; // quiet or loud microphones end up equal
      this.fit();
      return buffer.duration;
    }
    setVoiceFile(id, file) {
      return new Promise((done) => {
        const el = new Audio(HOME + file);
        el.preload = 'auto';
        el.onloadedmetadata = () => { this.voices[id] = { el, seconds: el.duration }; this.fit(); done(); };
        el.onerror = () => { console.warn('Trailer: cannot open ' + file + ', so this beat plays without a voice'); done(); };
      });
    }

    // ---- Footage ---------------------------------------------------------------
    async load() {
      await T.loadGame('luksong-baka'); // the barkada
      this.wanted = [];
      for (const b of this.config.beats) for (const o of [...(b.shots || []).map((s) => s.clip), ...(b.grid || []), b.full]) if (o && o.game) this.wanted.push([o, await T.loadGame(o.game)]);
      for (const b of this.config.beats) if (b.audioFile && !this.app.manual) await this.setVoiceFile(b.id, b.audioFile);
      await this.rewind();
    }
    /** Back to the start, with every clip waiting at its moment. */
    async rewind() {
      this.ready = false; this.t = 0; this.note = 0; this.fired = -1; this.clips = new Map(); this.goal = null;
      for (const [o, ns] of this.wanted) {
        const c = new T.Clip(o, ns, this.clipSfx());
        this.clips.set(o, c);
        while (!c.seek()) await new Promise((r) => setTimeout(r)); // let the page breathe
      }
      this.ready = true;
    }
    /** Sounds made inside the footage go through their own volume, so they can sit under the voice. */
    clipSfx() {
      const main = this.app.audio, side = Object.create(main, { last: { value: {} }, enabled: { value: false } }), bus = () => {
        if (this.busOf !== main.ctx) { this.busOf = main.ctx; this.clipBus = main.ctx.createGain(); this.clipBus.gain.value = 0.55; this.clipBus.connect(main.master); }
        return this.clipBus;
      };
      Object.defineProperty(side, 'bus', { get: bus }); Object.defineProperty(side, 'master', { get: bus });
      return new DA.SFX(side);
    }

    // ---- Time ------------------------------------------------------------------
    enter(app) { this.app = app; }
    at(t) { return this.beats.find((x) => t < x.end) || this.beats[this.beats.length - 1]; }
    shotOf(b, t) { return (b.shots || []).filter((s) => t >= s.at).pop(); }
    update(dt) {
      if (!this.ready || this.paused || this.t >= this.total) return;
      const now = this.t, beat = this.at(now + 1e-6), bt = now - beat.at;
      this.sound(now, dt); this.music(now);
      const { b } = beat, shot = this.shotOf(b, bt + 1e-6);
      if (shot) this.clips.get(shot.clip).step(true);
      for (const o of b.grid || []) if (o.game) this.clips.get(o).step(false);
      if (b.full) { const c = this.clips.get(b.full); c.step(true); if (this.goal === null && b.orasan && c.play.t >= b.orasan) { this.goal = bt; if (c.o.from >= b.orasan) this.goal = null; } }
      this.t = Math.min(this.total, now + dt);
      if (this.total - this.t < 1e-6) this.t = this.total;
    }
    /** Runs everything whose moment falls inside this step. */
    sound(now, dt) {
      const hit = (at) => at >= now - 1e-6 && at < now + dt - 1e-6, fx = DA.sfx;
      this.beats.forEach((x, i) => {
        const { b } = x;
        if (i && b.into === 'wipe' && hit(x.at - 0.3)) fx.throw();
        if (i && b.into === 'zoom' && hit(x.at - 0.25)) fx.dash();
        if (i && hit(x.at)) fx.thud();
        if (now < x.at - 0.5 || now > x.end) return;
        if (b.title) b.title.forEach((_, k) => hit(x.at + 0.12 + k * 0.16) && fx.pop({ high: k > 0, gap: 0 }));
        if (b.logo) { if (hit(x.at + 0.42)) fx.thud({ gap: 0 }); if (hit(x.at + 0.67)) fx.boom(); }
        for (const s of b.shots || []) { if (hit(x.at + s.at + 0.12)) fx.pop({ high: true, gap: 0 }); if (s.at && hit(x.at + s.at)) fx.thud(); if (s.at && hit(x.at + s.at - 0.16)) fx.whoosh(); }
        (b.grid || []).forEach((_, k) => hit(x.at + 0.1 + k * 0.125) && fx.coin({ step: k, gap: 0 }));
        (b.buttons || []).forEach((_, k) => { if (hit(x.at + 0.8 + k * 0.25)) fx.pop({ gap: 0 }); if (hit(x.at + 0.8 + L.TAPS[k])) fx.pickup(); });
        for (const [at, name, o] of b.sounds || []) if (hit(x.at + at)) fx.play(name, o);
        if (this.voices[b.id] && hit(x.at + VOICE_AT)) this.speak(this.voices[b.id]);
      });
    }
    /** Plays a recording and turns the music and footage down while it lasts. */
    speak(v) {
      const au = this.app.audio, ctx = au.ctx;
      if (!ctx) return;
      if (v.buffer) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = v.buffer; g.gain.value = v.gain; s.connect(g).connect(au.master); s.start(ctx.currentTime); }
      else { v.el.currentTime = 0; v.el.muted = au.muted; this.speaking = au.voice = v.el; v.el.play().catch((e) => console.warn('Trailer voice: ' + e.message)); }
      const end = ctx.currentTime + v.seconds, music = DA.sfxConfig.music;
      this.clipSfx().audio.bus; // makes sure the footage volume exists
      for (const [p, level] of [[au.musicBus.gain, music], [this.clipBus.gain, 0.55]]) { p.setTargetAtTime(level * 0.55, ctx.currentTime, 0.06); p.setTargetAtTime(level, end, 0.15); }
    }
    music(now) {
      const au = this.app.audio, ctx = au.ctx;
      if (!ctx || au.muted || ctx.state !== 'running') { this.note = Math.ceil(now / T.SIXTEENTH - 1e-6); return; }
      const last = Math.round(this.total / T.SIXTEENTH) - 16; // the final bar is one held chord
      au.bus = au.musicBus;
      while (this.note * T.SIXTEENTH < now + 0.1 && this.note <= last) {
        const i = this.note++, at = i * T.SIXTEENTH, x = this.at(at + 1e-6), when = Math.max(ctx.currentTime, ctx.currentTime + at - now);
        if (i === last) T.finish(au, when); else T.note(au, i, when, x.b.music || 'sabay', Math.round((x.end - at) / T.SIXTEENTH));
      }
      au.bus = au.master;
    }

    // ---- Picture ---------------------------------------------------------------
    render(ctx) {
      const t = Math.min(this.t, this.total - 1e-4), x = this.at(t), next = this.beats[x.i + 1], bt = t - x.at, before = next ? t - next.at : -9;
      ctx.fillStyle = '#1d1140'; ctx.fillRect(0, 0, 720, 1280);
      if (!this.clips || !this.ready) return L.message(ctx, 'SANDALI...', 'HINAHANDA ANG MGA LARO');
      ctx.save();
      const k = (next && next.b.into === 'zoom' ? L.zoom(Math.min(before, -1e-6)) : 1) * (x.i && x.b.into === 'zoom' ? L.zoom(bt) : 1);
      if (k !== 1) { ctx.translate(360, 640); ctx.scale(k, k); ctx.translate(-360, -640); }
      this.beat(ctx, x, bt, t);
      ctx.restore();
      if (x.i && x.b.into !== 'wipe') L.flash(ctx, bt);
      if (next && next.b.into === 'wipe') L.wipe(ctx, before); if (x.i && x.b.into === 'wipe') L.wipe(ctx, bt);
      if (!this.app.manual && this.t >= this.total) L.message(ctx, 'ULITIN?', 'PINDUTIN ANG SCREEN');
      else if (!this.app.manual && this.paused) L.message(ctx, 'TRAILER', 'PINDUTIN PARA MAG-PLAY');
    }
    beat(ctx, x, bt, t) {
      const { b } = x, res = this.app.view.scale, clock = t * (T.BPM / 60), nod = Math.pow(1 - (clock % 1), 3), shot = this.shotOf(b, bt);
      const film = (o) => (g, X, Y, w, h) => this.clips.get(o).draw(g, X, Y, w, h, res);
      if (b.full) { film(b.full)(ctx, 0, 0, 720, 1280); L.shade(ctx); }
      else if (b.backdrop && b.backdrop.setting) L.place(ctx, b.backdrop, bt);
      else L.sunburst(ctx, (shot && shot.colors) || (Array.isArray(b.backdrop) ? b.backdrop : ['#ffd21f', '#ffb400']), t);
      if (shot) {
        const st = bt - shot.at, n = b.shots.indexOf(shot), side = (x.i + n) % 2 ? 1 : -1;
        L.frame(ctx, 40, 236, 640, 650, side * (0.022 + 0.05 * Math.exp(-st * 7)), 0.9 + 0.1 * L.pop(st, 0.3) + nod * 0.008, film(shot.clip));
        L.title(ctx, [].concat(shot.title), 186, st, nod, { max: 92 });
        if (n) L.flash(ctx, st, 0.7);
      }
      (b.grid || []).forEach((o, i) => {
        const w = 306, h = 142, X = 42 + (i % 2) * 330, Y = 246 + Math.floor(i / 2) * 161;
        L.frame(ctx, X, Y, w, h, ((i * 7) % 3 - 1) * 0.018, L.pop(bt - 0.1 - i * 0.125, 0.26), o.game ? film(o) : (g, ...r) => L.label(g, o.label, ...r));
      });
      if (b.kids) L.kids(ctx, b.kids, bt, clock);
      if (b.logo) { L.logo(ctx, b.buttons ? 420 : 470, bt, nod, 0.94); if (bt > 0.7) L.confetti(ctx, bt - 0.7); }
      if (b.tagline) L.tagline(ctx, b.tagline, 850, bt - 1);
      if (b.title) L.title(ctx, b.title, b.full ? 210 : b.grid ? 182 : 230, bt, nod, { max: b.grid ? 92 : 124 });
      if (b.orasan) L.clock(ctx, this.clips.get(b.full).play.t, b.orasan, 400, this.goal === null ? 9 : bt - this.goal);
      if (b.buttons) L.buttons(ctx, b.buttons, 830, bt - 0.8);
      const lines = [].concat(typeof b.narration === 'string' ? [[0, b.narration]] : b.narration || []), n = lines.filter(([at]) => bt >= at).length - 1;
      if (n >= 0) L.subtitle(ctx, lines[n][1], bt - lines[n][0] - 0.12, lines[n + 1] ? lines[n + 1][0] - bt : x.i < this.beats.length - 1 ? x.seconds - bt : 9);
    }
    status() { return `beat ${this.at(this.t - 1e-6).b.id} of ${this.total}s`; }

    // ---- Watching it in the browser ----------------------------------------------
    async tap() {
      if (!this.ready) return;
      const au = this.app.audio;
      if (this.t >= this.total) { await this.rewind(); this.paused = false; return; }
      this.paused = !this.paused;
      if (au.ctx) au.ctx[this.paused ? 'suspend' : 'resume']();
      if (this.speaking && !this.speaking.ended && this.speaking.currentTime > 0) this.speaking[this.paused ? 'pause' : 'play']();
    }
    onBlur() { if (!this.app.manual && this.ready && !this.paused && this.t < this.total) this.tap(); }
  }

  (async () => {
    const app = new DA.App({ canvas: document.getElementById('game'), background: '#1d1140' }), name = app.params.get('config') || 'trailer-config';
    app.aspect = 9 / 16; app.toggleReelFrame = () => {}; app.resize(); // always a Reel
    try {
      if (!/^[\w-]+$/.test(name)) throw new Error('config must be a file name in tools/trailer, without .js');
      await T.script(HOME + name + '.js');
      const show = new Trailer(window.TRAILER);
      show.paused = !app.manual;
      document.title = window.TRAILER.title + ' - Trailer';
      window.__trailer = show; show.app = app;
      if (!app.manual) app.start(show);
      await show.load();
      if (app.manual) app.start(show); // the recorder waits for this
      app.canvas.addEventListener('click', () => show.tap());
      addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); app.audio.unlock(); show.tap(); } });
    } catch (e) { console.error('Trailer: ' + e.message); }
  })();
})(window.DA);
