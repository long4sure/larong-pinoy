/* engine/spawner.js - data-driven wave timeline.
 * waves:  [{ at, name, rate, max, mix: {type: weight} }]  rate = spawns/second
 * events: [{ at, ...anything }]                           fired once, in order */
(function (DA) {
  'use strict';
  DA.Spawner = class Spawner {
    constructor({ waves, events = [], rng, onWave, onSpawn, onEvent }) {
      Object.assign(this, { waves, rng, onWave, onSpawn, onEvent });
      this.events = events.slice().sort((a, b) => a.at - b.at);
      this.index = -1;
      this.budget = 0;
    }
    get wave() { return this.waves[Math.max(0, this.index)]; }
    /** alive = current enemy count, rateMul = extra pressure (overtime etc). */
    update(dt, time, alive, rateMul = 1) {
      while (this.index + 1 < this.waves.length && time >= this.waves[this.index + 1].at) {
        this.index++;
        this.onWave(this.wave, this.index);
      }
      while (this.events.length && time >= this.events[0].at) this.onEvent(this.events.shift());
      const next = this.waves[this.index + 1];
      const w = this.wave;
      // Ease the rate toward the next wave so pressure climbs inside a wave too.
      const t = next ? (time - w.at) / (next.at - w.at) : 0;
      this.budget += dt * rateMul * (next ? DA.lerp(w.rate, next.rate, t * 0.5) : w.rate);
      while (this.budget >= 1) {
        this.budget--;
        if (alive < w.max) { alive++; this.onSpawn(this.rng.weighted(w.mix)); }
      }
    }
  };
})(window.DA);
