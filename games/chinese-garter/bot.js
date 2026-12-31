/* chinese-garter/bot.js - the auto-play kid. It presses on the beat like anyone would, with a
 * small mistake each time, and now and then a big one. Both grow with the heat. */
(function (DA, CG) {
  'use strict';
  const B = CG.CONFIG.bot;
  CG.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.note = null; }
    /** What it does this step: { down: side } to press, { up: true } to let go, or nothing. */
    act(play) {
      const r = this.rng, now = play.clock, off = () => (r.next() + r.next() + r.next() - 1.5) * 2 * B.shaky(play.heat);
      if (play.hook) {
        if (this.hook !== play.hook) { this.hook = play.hook; this.letGo = play.hook.end + off(); }
        return now >= this.letGo ? { up: true } : null;
      }
      const n = play.next();
      if (!n) return null;
      if (this.note !== n) { // plan this one
        this.note = n; this.at = n.t + off(); this.side = n.side;
        if (r.chance(B.slip(play.heat))) { if (n.side && r.chance(0.4)) this.side = -n.side; else this.at = n.t + r.pick([-1, 1]) * (play.graze + r.range(0.01, 0.05)); }
      }
      return now >= this.at ? { down: this.side } : null;
    }
  };
})(window.DA, window.CG);
