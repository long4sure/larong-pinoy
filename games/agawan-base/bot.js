/* agawan-base/bot.js - the auto-play kid. Several times a second it imagines a step in each
 * direction and scores it: closer to the goal is good, near anyone who could tag it is bad,
 * and a taya it is allowed to tag is worth a small detour. It decides less well over time. */
(function (DA, AB) {
  'use strict';
  const C = AB.CONFIG, B = C.bot, F = C.field;
  AB.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.tick = 0; this.wait = 1; this.was = true; this.out = { x: 0, y: 0, burst: false }; }

    run(play, dt) {
      const o = this.out, p = play.player, r = this.rng;
      o.burst = false;
      if (p.home && !this.was) this.wait = r.range(...B.rest);
      this.was = p.home;
      const raider = play.taya.find((g) => g.raid);
      if (p.home && !raider && (this.wait -= dt) > 0) { o.x = DA.clamp(this.rng.range(-1, 1) * 0.2, -1, 1); o.y = p.y < F.home ? 0.5 : 0; return o; }
      if (this.tick++ % B.think) return o;
      const S = C.player.speed, v = C.taya.speed(play.h), fear = B.fear(play.h) * (1 - 0.8 * Math.min(1, p.flag ? 0 : play.outFor / B.nerve)), goal = raider ? raider : p.flag ? { x: p.x * 0.9, y: F.home } : C.base;
      let best = -Infinity, near = 999;
      for (const g of play.taya) if (play.canTag(g)) near = Math.min(near, Math.hypot(g.x - p.x, g.y - p.y));
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * DA.TAU, sx = i === 16 ? 0 : Math.cos(a), sy = i === 16 ? 0 : Math.sin(a);
        let score = i === 16 ? -12 : 0;
        for (const T of [0.15, 0.35, 0.6]) {
          const x = DA.clamp(p.x + sx * S * T, -F.w / 2, F.w / 2), y = DA.clamp(p.y + sy * S * T, F.far, 100);
          score -= Math.hypot(goal.x - x, goal.y - y) * 0.34;
          if (y > 0) continue; // nobody can touch you here
          for (const g of play.taya) {
            const d = Math.hypot(g.x - x, g.y - y);
            if (g.state === 'sit') continue;
            if (play.canBeTagged(g) && !p.home) { if (d < 120) score += (120 - d) * 0.4; continue; }
            const slow = g.state === 'recover' || g.state === 'shock' ? 0.35 : 1, L = C.taya.lunge, leap = g.state === 'wind' ? L.speed * DA.clamp(T - g.wait, 0, L.time) : g.state === 'lunge' ? L.speed * Math.min(T, g.wait) : 0,
              gap = d - Math.max(leap, slow * v * T * 0.75) - C.taya.reach;
            if (gap < fear) score -= (fear - gap) * (fear - gap) * 0.03;
          }
        }
        if (score > best) { best = score; o.x = sx; o.y = sy; }
      }
      const post = Math.hypot(p.x - C.base.x, p.y - C.base.y);
      o.burst = p.y < 0 && (near < 125 || (!p.flag && post < 190 && post > 60));
      return o;
    }
  };
})(window.DA, window.AB);
