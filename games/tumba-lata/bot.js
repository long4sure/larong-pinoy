/* tumba-lata/bot.js - the auto-play kid. It aims with a small error, then picks a way
 * to run several times a second by imagining where the taya will be a moment later.
 * The mistakes grow with the heat, and that is what gets it caught. */
(function (DA, TL) {
  'use strict';
  const C = TL.CONFIG, B = C.bot, F = C.field;
  TL.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.plan = null; this.tick = 0; this.go = 0; this.out = { x: 0, y: 0, burst: false }; }

    /** Returns true to let go. Eases the aim in, the way a hand would. */
    aim(play, dt) {
      const r = this.rng, a = play.aim, two = () => r.next() + r.next() - 1;
      if (!this.plan) {
        const dx = play.base.x - play.player.x, dy = play.player.y - play.base.y, [lo, hi] = C.throw.range;
        this.plan = { wait: r.range(...B.pause), ang: Math.atan2(dx, dy) + two() * B.angle(play.h), pow: (Math.hypot(dx, dy) + 14 - lo) / (hi - lo) + two() * B.power(play.h), t: 0 };
        this.go = r.range(...B.react);
      }
      const p = this.plan;
      if ((p.wait -= dt) > 0) return false;
      p.t += dt; a.on = true;
      const k = DA.ease.outCubic(Math.min(1, p.t / 0.5));
      a.ang = p.ang * k; a.pow = p.pow * k;
      if (p.t < 0.62) return false;
      this.plan = null;
      return true;
    }

    run(play, dt) {
      const o = this.out, p = play.player;
      o.burst = false;
      if ((this.go -= dt) > 0) { o.x = o.y = 0; return o; }
      if (this.tick++ % B.think) return o;
      const late = play.lateness(), fear = B.fear(play.h) * (1 - late * 0.75), S = C.player.speed, v = C.taya.speed(play.h);
      const goal = play.pamato.held ? { x: p.x, y: F.home } : play.pamato, up = play.up ? 0 : Math.max(0, play.win + this.rng.range(-0.25, 0.15));
      let best = -Infinity;
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * DA.TAU, sx = i === 16 ? 0 : Math.cos(a), sy = i === 16 ? 0 : Math.sin(a);
        let score = i === 16 ? -12 : 0;
        for (const T of [0.15, 0.35, 0.6]) {
          const x = DA.clamp(p.x + sx * S * T, -F.w / 2, F.w / 2), y = DA.clamp(p.y + sy * S * T, F.far, 100);
          score -= Math.hypot(goal.x - x, goal.y - y) * 0.34;
          if (y > 0) { score -= T < 0.2 ? 0 : 1; continue; } // nobody can touch you here
          if (T > up) for (const g of play.taya) {
            const run = (g.state === 'recover' ? 0.35 : 1) * v * Math.max(0, T - up), d = Math.hypot(g.x - x, g.y - y), gap = d - run * 0.75 - C.taya.reach;
            if (gap < fear) score -= (fear - gap) * (fear - gap) * 0.03;
          }
          if (play.up) { const d = Math.hypot(play.base.x - x, play.base.y - y); if (d < 78) score -= (78 - d) * 1.2; }
        }
        if (score > best) { best = score; o.x = sx; o.y = sy; }
      }
      const near = Math.min(...play.taya.map((g) => (play.up ? Math.hypot(g.x - p.x, g.y - p.y) : 999)));
      o.burst = p.y < 0 && (near < 125 || (play.pamato.held && !play.up && play.win < 0.4));
      return o;
    }
  };
})(window.DA, window.TL);
