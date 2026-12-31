/* piko/bot.js - the auto-play kid. It lets go when the aim is over the box, hops when the footprint is, and
 * steadies itself after a moment; always slightly off, and now and then badly. The mistakes grow with the heat. */
(function (DA, PK) {
  'use strict';
  const C = PK.CONFIG, B = C.bot;
  PK.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.plan = null; }
    /** What it does this step: { hold } while aiming, { press: side } on the court. */
    act(play) {
      const r = this.rng, off = (s) => (r.next() + r.next() + r.next() - 1.5) * 2 * s, bad = () => (r.chance(B.slip(play.heat)) ? r.pick([-1, 1]) * r.range(0.12, 0.2) : 0), key = play.state + play.moves;
      const fresh = this.plan !== key; this.plan = key;
      if (play.state === 'hagis') {
        if (fresh || (this.held > 0.1 && !play.aim.held)) { this.wait = r.range(0.25, 0.5); this.miss = off(B.toss(play.heat)) + bad(); this.pass = 0; this.held = 0; }
        if ((this.wait -= 1 / 60) > 0) return { hold: false };
        this.held += 1 / 60;
        const far = C.toss.from - play.target.y, turn = 2 * play.reach * Math.ceil(this.pass / 2), at = (turn + (this.pass % 2 ? -far : far)) / play.aimSpeed + C.toss.wait; // over the box going up, then coming back
        if (this.held >= at + this.miss) {
          if (Math.abs(play.aim.x - play.target.x) < C.court.wide / 2 - C.toss.size - 3) return { hold: false };
          this.pass++; // drifted too far aside: wait for it to come round again
        }
        return { hold: true };
      }
      if (play.state !== 'tayo') return {};
      if (play.wobble) {
        if (this.saving !== play.wobble) { this.saving = play.wobble; this.steady = r.range(...B.react) + (r.chance(B.slip(play.heat) * 4) ? 0.6 : 0); }
        return play.wobble.t >= this.steady ? { press: 0 } : {};
      }
      const n = play.stop();
      if (fresh || this.hop !== play.moves) { this.hop = play.moves; this.at = play.dist / play.footSpeed + off(B.hop(play.heat)) + bad(); }
      return play.stepT >= this.at ? { press: n.side } : {};
    }
  };
})(window.DA, window.PK);
