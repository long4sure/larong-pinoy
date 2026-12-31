/* luksong-tinik/bot.js - the auto-play kid. For every run-up it works out the power it
 * wants and the spot to leave the ground, gets both slightly wrong, and pulls its feet up
 * in the air when it sees it is going to be close. The mistakes grow with the heat. */
(function (DA, LT) {
  'use strict';
  const C = LT.CONFIG, B = C.bot, J = C.jump;
  LT.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.plan = null; this.down = false; }
    /** Is the button held right now? */
    hold(play) {
      const r = this.rng, p = play.player, bell = () => r.next() + r.next() + r.next() - 1.5; // about -1.5..1.5, mostly small
      if (play.state === 'run') {
        if (this.plan !== play.tries) {
          this.plan = play.tries;
          const need = play.h + play.sway + B.spare, pow = DA.clamp((Math.sqrt(2 * J.gravity * need) - J.low) / (J.high - J.low), 0.45, 1), vy = DA.lerp(J.low, J.high, pow);
          this.off = -(play.speed * vy) / J.gravity + bell() * 2 * B.timing(play.heat) * play.speed;
          this.time = pow * J.charge + (pow === 1 ? 0.1 : 0) + bell() * B.power(play.heat);
          this.sees = r.chance(B.tuck(play.heat)); this.when = r.range(0.13, 0.22);
        }
        const left = (this.off - p.s) / play.speed;
        this.down = left <= this.time && left > 0;
      } else if (play.state === 'air') this.down = this.sees && !p.tuckAt && p.vz < 500 && play.ahead < 12 && -p.s / play.speed < this.when;
      else this.down = false;
      return this.down;
    }
  };
})(window.DA, window.LT);
