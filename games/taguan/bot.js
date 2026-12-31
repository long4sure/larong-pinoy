/* taguan/bot.js - the auto-play taya. It only knows what is on the screen: things that moved,
 * eyes that peeked, kids that are running. It reacts late, misses some, and trusts some cats. */
(function (DA, TG) {
  'use strict';
  const C = TG.CONFIG, B = C.bot;
  TG.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.reset(); }
    reset() { this.clues = []; this.seen = new Map(); this.idle = 0; this.tried = new Set(); }
    /** Called when anything visible happens behind a thing. */
    notice(spot, play) {
      const r = this.rng, real = !!spot.hider;
      if (!r.chance(B.see(play.heat)) || (!real && !r.chance(B.cat)) || this.clues.some((c) => c.spot === spot)) return;
      this.clues.push({ spot, at: play.t + r.range(...B.react), until: play.t + 6 });
    }
    think(play, dt) {
      const r = this.rng, p = play.taya, base = play.base, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      this.clues = this.clues.filter((c) => play.t < c.until && !(c.spot.hider && c.spot.hider.state === 'dash'));
      // Someone is running: go for the one closest to home that can still be caught
      let run = null, best = 1e9;
      for (const k of play.kids) {
        if (k.state !== 'dash' && k.state !== 'step') continue;
        if (!this.seen.has(k)) this.seen.set(k, play.t + r.range(...B.run));
        if (play.t < this.seen.get(k)) continue;
        const togo = D(k, base) / k.speed, me = Math.max(0, D(p, k) - C.taya.reach) / (C.taya.speed + k.speed * 0.4), score = togo + (me > togo * 1.25 ? 50 : 0) + me * 0.3;
        if (score < best) { best = score; run = k; }
      }
      if (run) { this.idle = 0; return play.go({ kid: run }); }
      if (play.goal && play.goal.spot && this.clues.some((c) => c.spot === play.goal.spot)) return; // on its way
      const ripe = this.clues.filter((c) => play.t >= c.at);
      if (ripe.length) { // nearest clue, but do not wander off while the base is wide open
        ripe.sort((a, b) => D(p, a.spot) + D(base, a.spot) * 0.25 - D(p, b.spot) - D(base, b.spot) * 0.25);
        this.idle = 0; return play.go({ spot: ripe[0].spot });
      }
      this.idle += dt;
      if (play.goal && play.goal.spot) return;
      if (this.idle > 0.8 && play.whistleCd <= 0) { play.whistle(); this.idle = 0.3; return; }
      if (this.idle > B.guess) { // no idea: look behind something nearby
        const open = play.spots.filter((s) => !this.tried.has(s)).sort((a, b) => D(p, a) - D(p, b)), s = open[r.int(0, Math.min(2, open.length - 1))];
        if (s) { this.tried.add(s); this.idle = 0; play.go({ spot: s }); } else this.tried.clear();
      } else if (!play.goal && D(p, base) > 190) play.go({ x: base.x + r.range(-90, 90), y: base.y + r.range(20, 120) }); // drift back to guard
    }
    checked(spot) { this.clues = this.clues.filter((c) => c.spot !== spot); this.tried.add(spot); }
  };
})(window.DA, window.TG);
