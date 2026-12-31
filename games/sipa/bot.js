/* sipa/bot.js - the auto-play kid. It watches where the sipa will come down, shuffles there,
 * and kicks on the beat. Its feet and its timing are both slightly off, and more so with the heat. */
(function (DA, SP) {
  'use strict';
  const C = SP.CONFIG, B = C.bot;
  SP.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.plan = -1; this.wait = 0; }
    /** Returns { x: where to stand, kick: press now? } */
    think(play, dt) {
      const r = this.rng, h = play.heat, bell = () => r.next() + r.next() + r.next() - 1.5; // about -1.5..1.5, mostly small
      if (this.plan !== play.flight) {
        this.plan = play.flight; this.wait = B.react(h);
        this.off = bell() * 2 * B.aim(h); this.err = bell() * 2 * B.timing(h); this.pressed = false;
        if (r.chance(B.lapse(h))) this.err = -(C.kick.late(h) + B.scramble(h) * r.next()); // caught napping: only a save can help now
      }
      this.wait -= dt;
      const out = { x: this.wait > 0 ? play.player.x : play.landX + this.off, kick: false };
      if (play.state !== 'air' || this.pressed || play.sipa.vz > 0) return out;
      if (play.eta <= this.err) out.kick = this.pressed = true;
      return out;
    }
  };
})(window.DA, window.SP);
