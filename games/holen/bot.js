/* holen/bot.js - the auto-play kid. It looks at the ring, plays a hundred or so flicks in its
 * head, picks the one that knocks out the most, draws back and lets go. The plan is good;
 * the thumb is not quite, and gets worse with the heat. */
(function (DA, HL) {
  'use strict';
  const C = HL.CONFIG, B = C.bot, F = C.flick;
  HL.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.shot = -1; }
    /** Moves the aim. Returns true to let go. */
    aim(play, dt) {
      const r = this.rng, a = play.aim, lot = play.lot, me = lot.list[0], bell = () => r.next() + r.next() + r.next() - 1.5; // about -1.5..1.5, mostly small
      if (this.shot !== play.shots) {
        this.shot = play.shots; this.age = 0; this.when = r.range(...B.think) + B.pull; this.best = { ang: 0, pow: 0.7, score: -1 };
        this.list = [];
        for (const b of lot.list) if (!b.pam && !b.out) {
          for (const off of [-0.75, -0.4, 0, 0.4, 0.75]) for (const pow of [0.5, 0.75, 1]) this.list.push({ b, off: off + r.range(-0.12, 0.12), pow });
        }
        this.list = this.list.map((q) => [r.next(), q]).sort((x, y) => x[0] - y[0]).map((q) => q[1]);
        this.err = bell() * 2 * B.angle(play.heat); this.errPow = bell() * 2 * B.power(play.heat); this.from = a.ang;
      }
      this.age += dt;
      const left = Math.max(0, this.when - this.age);
      if (left > B.pull * 0.4) for (let i = 0; i < B.tries && this.list.length; i++) {
        const q = this.list.pop(), s = lot.spin * left, dy = q.b.y - C.ring.y, spun = q.b.orbit; // where that marble will be by then
        const x = spun ? q.b.x * Math.cos(s) - dy * Math.sin(s) : q.b.x, y = spun ? C.ring.y + q.b.x * Math.sin(s) + dy * Math.cos(s) : q.b.y, d = Math.hypot(x - me.x, me.y - y);
        const ang = Math.atan2(x - me.x, me.y - y) + (q.off * (q.b.r + me.r)) / d; if (Math.abs(ang) > F.spread) continue;
        const e = HL.Physics.imagine(lot, ang, q.pow, left), score = e.out * 10 - (e.stuck ? 7 : 0) + (1 - Math.abs(q.off)) * 3;
        if (score > this.best.score) this.best = { ang, pow: q.pow, score };
      }
      const k = DA.clamp((this.age - (this.when - B.pull)) / B.pull, 0, 1); // draw back
      a.on = k > 0; a.ang = DA.lerp(this.from, DA.clamp(this.best.ang + this.err, -F.spread, F.spread), DA.ease.outCubic(Math.min(1, k * 1.25)));
      a.pow = DA.clamp((this.best.pow + this.errPow) * DA.ease.outCubic(k), 0, 1);
      return left <= 0;
    }
  };
})(window.DA, window.HL);
