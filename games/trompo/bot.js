/* trompo/bot.js - the auto-play kid. Winds the string and lets go near the green, then gets
 * between the middle and a rival and pushes outwards. It decides a few times a second, a little wrong. */
(function (DA, TR) {
  'use strict';
  const C = TR.CONFIG, B = C.bot, U = C.launch;
  TR.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.throwNo = -1; this.wait = 0; this.wish = { x: 0, y: 0 }; }
    bell() { const r = this.rng; return (r.next() + r.next() + r.next() - 1.5) * 1.3; }
    /** Winding up. Sets the aim and says whether the string is being held. */
    wind(play, dt) {
      const r = this.rng, a = play.aim;
      if (this.throwNo !== play.throws) {
        this.throwNo = play.throws; this.age = 0; this.start = r.range(...B.think);
        this.goal = DA.clamp((U.sweet[0] + U.sweet[1]) / 2 + this.bell() * B.power(play.heat) * 1.6, 0.4, 0.995);
        const t = play.rivals().sort((p, q) => q.y - p.y)[0]; // throw it at the nearest one
        this.ang = t ? DA.clamp(Math.atan2(t.x, play.arena.ring + U.from - t.y) + this.bell() * 0.1, -U.spread, U.spread) : 0;
      }
      this.age += dt; a.ang = DA.lerp(a.ang, this.ang, DA.damp(7, dt));
      return this.age > this.start && !(a.on && a.pow >= this.goal);
    }
    /** Battle. Sets play.steer, and play.lunge when it wants to ram. */
    drive(play, dt) {
      if ((this.wait -= dt) <= 0) { this.wait = B.react(play.heat) * this.rng.range(0.7, 1.4); this.think(play); }
      play.steer.x = this.wish.x; play.steer.y = this.wish.y;
    }
    think(play) {
      const me = play.me, ring = play.arena.ring, d0 = Math.hypot(me.x, me.y), w = this.wish, S = play.arena.slope, go = (x, y) => { const d = Math.hypot(x, y) || 1, e = this.bell() * B.aim(play.heat), c = Math.cos(e), s = Math.sin(e); x /= d; y /= d; w.x = x * c - y * s; w.y = x * s + y * c; };
      const reach = TR.Physics.reach(me, C.me.push * 0.8);
      if (reach > ring * B.careful(play.heat) && d0 > ring * 0.35) return go(-me.x - me.vx * 0.3 - S.x * 0.6, -me.y - me.vy * 0.3 - S.y * 0.6);
      let best = null, top = -99;
      for (const b of play.rivals()) {
        if (b.air > 0) continue;
        const d = Math.hypot(b.x - me.x, b.y - me.y), s = (Math.hypot(b.x, b.y) / ring) * 1.5 - (d / ring) * 0.9 - (b.m - 1) * 0.3 + (b === this.last ? 0.25 : 0) + this.rng.next() * 0.2;
        if (s > top) { top = s; best = b; }
      }
      this.last = best;
      if (!best) return go(-me.x, -me.y);
      const lead = 0.16, bx = best.x + best.vx * lead, by = best.y + best.vy * lead, far = Math.hypot(bx, by), dx = bx - me.x, dy = by - me.y, d = Math.hypot(dx, dy) || 1;
      const ux = far > 30 ? bx / far : dx / d, uy = far > 30 ? by / far : dy / d, line = (dx * ux + dy * uy) / d; // 1 = pushing straight outwards
      if (line > 0.5) {
        go(dx, dy);
        if (line > 0.72 && d < 190 && play.lungeCd <= 0 && me.spin > 14) play.lunge = { x: w.x, y: w.y };
        return;
      }
      const gap = best.r + me.r + 26, side = dx * uy - dy * ux > 0 ? 1 : -1; // go round it to the inside
      go(bx - ux * gap - me.x + uy * side * 34, by - uy * gap - me.y - ux * side * 34);
    }
  };
})(window.DA, window.TR);
