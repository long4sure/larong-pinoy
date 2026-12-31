/* engine/rng.js - small seedable random generator (mulberry32).
 * Same seed + same inputs = same run, which is what makes the recorder and the
 * balance simulations repeatable. */
(function (DA) {
  'use strict';
  const hash = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  };

  DA.RNG = class RNG {
    constructor(seed) {
      if (seed === undefined || seed === null || seed === '') seed = (Math.random() * 4294967296) >>> 0;
      this.seed = seed;
      this.s = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
    }
    /** Float in [0,1). */
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) | 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    /** weighted({a: 3, b: 1}) -> 'a' about 75% of the time. */
    weighted(table) {
      let total = 0;
      for (const k in table) total += table[k];
      let r = this.next() * total;
      let last;
      for (const k in table) { last = k; r -= table[k]; if (r < 0) return k; }
      return last;
    }
    /** Up to n distinct items, chosen by weightFn(item). */
    sample(arr, n, weightFn = () => 1) {
      const pool = arr.slice();
      const out = [];
      while (out.length < n && pool.length) {
        const table = {};
        pool.forEach((item, i) => { table[i] = weightFn(item); });
        out.push(pool.splice(Number(this.weighted(table)), 1)[0]);
      }
      return out;
    }
  };
})(window.DA);
