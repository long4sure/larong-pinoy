/* engine/audio.js - tiny WebAudio synth. No sound files.
 * Used for the music, and by sfx.js for every sound effect.
 * Silent until unlock() runs inside a user gesture (browser autoplay rule). */
(function (DA) {
  'use strict';
  DA.Audio = class GameAudio {
    constructor({ enabled = true } = {}) {
      this.enabled = enabled;
      this.muted = false;
      this.ctx = null;
      this.last = {};
      this.music = null;
    }
    unlock() {
      if (!this.enabled) return;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { this.enabled = false; return; }
        this.attach(new AC());
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }
    /** Builds the mixer: music and effects -> master (mute) -> compressor -> speakers. */
    attach(ctx) {
      this.ctx = ctx;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = DA.sfxConfig ? DA.sfxConfig.music : 1;
      this.musicBus.connect(this.master);
      this.bus = this.master; // where new notes go
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    toggleMute() {
      this.muted = !this.muted;
      if (this.ctx) this.master.gain.value = this.muted ? 0 : 0.5;
      if (this.voice) this.voice.muted = this.muted; // a recorded callout, see sfx.js
      return this.muted;
    }
    /** True at most once per `gap` seconds per name; stops sound pile-ups. */
    ready(name, gap) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return false;
      const now = this.ctx.currentTime;
      if (now - (this.last[name] || -1) < gap) return false;
      this.last[name] = now;
      return true;
    }
    _out(at, dur, vol, attack) {
      const g = this.ctx.createGain();
      if (attack) { // effects: soft edge, a fuller body, then a quick clean end
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(vol, at + attack);
        g.gain.exponentialRampToValueAtTime(vol * 0.03, at + dur);
        g.gain.linearRampToValueAtTime(0, at + dur + 0.015);
      } else {
        g.gain.setValueAtTime(vol, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      }
      g.connect(this.bus);
      return g;
    }
    /** Pitched blip sliding from freq to `to`. */
    tone({ freq = 440, to = freq, dur = 0.1, type = 'square', vol = 0.15, delay = 0, at, attack = 0 }) {
      if (!this.ctx) return;
      const t = at === undefined ? this.ctx.currentTime + delay : at;
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
      o.connect(this._out(t, dur, vol, attack));
      o.start(t); o.stop(t + dur + 0.02);
    }
    /** Filtered noise: explosions, hats. The filter can slide from cutoff to `to`; q = how narrow. */
    noise({ dur = 0.2, vol = 0.2, cutoff = 1200, type = 'lowpass', delay = 0, at, to, q, attack = 0 }) {
      if (!this.ctx) return;
      const t = at === undefined ? this.ctx.currentTime + delay : at;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = type; f.frequency.setValueAtTime(cutoff, t);
      if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
      if (q) f.Q.value = q;
      n.connect(f).connect(this._out(t, dur, vol, attack));
      n.start(t, Math.random() * 0.5, dur + 0.02);
    }
    /** song: { bpm, step(audio, i, time, intensity) } - step runs per 16th note. */
    playMusic(song) { this.music = song ? { song, i: 0, next: 0 } : null; }
    /** Call every update; schedules notes slightly ahead of time. */
    update(intensity = 0) {
      const m = this.music;
      if (!m || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (m.next < now) m.next = now + 0.05;
      this.bus = this.musicBus;
      while (m.next < now + 0.12) {
        if (!this.muted) m.song.step(this, m.i, m.next, intensity);
        m.i++;
        m.next += 60 / m.song.bpm / 4;
      }
      this.bus = this.master;
    }
  };
})(window.DA);
