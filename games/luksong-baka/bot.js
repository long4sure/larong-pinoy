/* luksong-baka/bot.js - the auto-play kid. It presses at the mark and again when its hands
 * land, with a small mistake each time and now and then a big one. Both grow with the heat. */
(function (DA, LB) {
  'use strict';
  const B = LB.CONFIG.bot;
  LB.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.want = null; this.at = 0; }
    /** True on the step it presses. */
    act(play) {
      const r = this.rng, n = play.next();
      if (!n) return false;
      if (this.want !== n) { // plan this one
        this.want = n; this.done = false;
        this.at = n.t + (r.next() + r.next() + r.next() - 1.5) * 2 * B.shaky(play.heat);
        if (r.chance(B.slip(play.heat))) this.at = n.t + r.pick([-1, 1]) * (play.graze + r.range(0.01, 0.05));
      }
      if (this.done || play.clock < this.at) return false;
      return (this.done = true);
    }
  };
})(window.DA, window.LB);
