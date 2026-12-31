/* survivor-arena/bot.js - simple steering AI that plays the demo run.
 * It scores a ring of possible directions by predicted danger, then adds a pull
 * toward gems and hearts. It only sees positions on screen and gets no bonuses. */
(function (DA, SA) {
  'use strict';
  const C = SA.CONFIG;
  const DIRS = 20;
  const HORIZONS = [0.12, 0.3, 0.55, 0.9];

  SA.Bot = class Bot {
    constructor(seed) {
      this.rng = new DA.RNG('bot' + seed);
      this.dir = { x: 0, y: 0 };
      this.out = { x: 0, y: 0 };
      this.tick = 0;
    }
    /** Movement vector, same shape as input.axis(). */
    axis(play) {
      if (this.tick++ % C.bot.thinkEvery === 0) this.dir = this.think(play);
      this.out.x = DA.lerp(this.out.x, this.dir.x, 0.25);
      this.out.y = DA.lerp(this.out.y, this.dir.y, 0.25);
      return this.out;
    }
    think(play) {
      const p = play.player, A = C.arena;
      const foes = play.world.get('enemies').filter((e) => DA.dist2(e, p) < 420 * 420);
      const shots = play.world.get('enemyBullets').filter((b) => DA.dist2(b, p) < 340 * 340);

      // Best pickup: value over distance, hearts matter more when hurt.
      let goal = null, best = 0;
      const hurt = 1 - p.hp / play.stats.maxHp;
      for (const g of play.world.get('pickups')) {
        const v = g.kind === 'heart' ? hurt * 40 : g.kind === 'magnet' ? 14 : Math.min(g.value, 8);
        const s = v / (60 + DA.dist(g, p));
        if (s > best) { best = s; goal = g; }
      }
      const ga = goal ? DA.angleTo(p, goal) : DA.angleTo(p, { x: A.w / 2, y: A.h / 2 });
      const pull = goal ? 24 + Math.min(40, best * 700) : 5;

      let choice = { x: 0, y: 0 }, low = Infinity;
      for (let i = 0; i <= DIRS; i++) {
        const a = (i / DIRS) * DA.TAU, still = i === DIRS;
        const d = still ? { x: 0, y: 0 } : { x: Math.cos(a), y: Math.sin(a) };
        let cost = this.rng.range(0, C.bot.sloppiness);
        cost -= still ? 0 : Math.cos(a - ga) * pull;
        cost -= (d.x * this.dir.x + d.y * this.dir.y) * 7; // commit to a direction
        for (const t of HORIZONS) {
          const x = DA.clamp(p.x + d.x * play.stats.speed * t, p.r, A.w - p.r);
          const y = DA.clamp(p.y + d.y * play.stats.speed * t, p.r, A.h - p.r);
          const w = 1.25 - t; // nearer in time = more certain
          for (const e of foes) {
            const gap = Math.hypot(e.x + e.vx * t - x, e.y + e.vy * t - y) - e.r - p.r;
            cost += w * (gap < 4 ? 130 : 95 * Math.exp(-gap / 42));
          }
          for (const b of shots) {
            const gap = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y) - b.r - p.r;
            cost += w * (gap < 6 ? 110 : 40 * Math.exp(-gap / 18));
          }
          const edge = Math.min(x, y, A.w - x, A.h - y); // corners are death traps
          if (edge < 220) cost += w * (220 - edge) * 0.22;
        }
        if (cost < low) { low = cost; choice = d; }
      }
      return choice;
    }
    /** Index of the preferred card. */
    pick(cards, play) {
      const hurt = play.player.hp / play.stats.maxHp < 0.4;
      let bi = 0, bs = -1;
      cards.forEach((u, i) => {
        const s = C.bot.likes[u.id] + (hurt && u.id === 'hp' ? 8 : 0) + this.rng.range(0, 5);
        if (s > bs) { bs = s; bi = i; }
      });
      return bi;
    }
  };
})(window.DA, window.SA);
