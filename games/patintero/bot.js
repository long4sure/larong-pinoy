/* patintero/bot.js - the auto-play runner. It imagines each possible dash with the
 * same rules the taya follow, then goes when it sees enough daylight. Its guesses
 * are off by a little, more so late in the game, and that is what gets it caught. */
(function (DA, PT) {
  'use strict';
  const C = PT.CONFIG, B = C.bot;
  PT.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG(seed + '-bot'); this.wait = 0.6; this.dare = 20; this.tick = 0; this.box = null; this.move = 0; }
    /** Daylight left if we dashed to x = aim right now. */
    imagine(play, aim) {
      const p = play.player, D = C.player.dashTime, dt = 1 / 30, line = play.lineAhead(), y1 = play.rowY(p.row + play.dir);
      const guards = play.guards.filter((g) => g.line === line || g.line === -1).map((g) => Object.assign({}, g));
      let gap = Infinity;
      for (let q = 0; q <= D; q += dt) {
        const k = q / D, x = DA.lerp(p.x, aim, k), y = DA.lerp(p.y, y1, k);
        for (const g of guards) {
          play.moveGuard(g, dt, { x, y, line, cross: (p.x + aim) / 2 });
          gap = Math.min(gap, Math.hypot(g.x - x, g.y - y) - C.guard.reach);
        }
      }
      return gap;
    }
    act(play, dt) {
      const p = play.player, out = { side: this.move, dash: null }, box = p.row + ':' + play.round + ':' + play.dir;
      if (box !== this.box) { this.box = box; this.wait = this.rng.range(...B.pause); this.dare = this.rng.range(...B.dare); this.move = 0; }
      this.wait -= dt;
      if (++this.tick % B.think || p.dash) return out;
      const half = play.W / 2 - 24, err = B.error(play.h), late = Math.max(0, play.linger / C.linger.limit(play.h) - 0.45);
      let best = null;
      for (const off of [-150, -80, 0, 80, 150]) {
        const aim = DA.clamp(p.x + off, -half, half), gap = this.imagine(play, aim) + (this.rng.next() + this.rng.next() - 1) * err;
        if (!best || gap > best.gap) best = { aim, gap };
      }
      if (this.wait <= 0 && best.gap > this.dare - late * 45) out.dash = best.aim;
      else { // drift away from the patotot and from whoever guards the next line
        const g = play.guards.filter((q) => q.line === play.lineAhead()).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
        const flee = g ? Math.sign(p.x - g.x) || 1 : 1;
        this.move = Math.abs(p.x) < 80 ? Math.sign(p.x) || flee : (p.x * flee > 0 && Math.abs(p.x) > half - 20) || Math.abs(p.x + flee * 40) < 80 ? 0 : flee * 0.6;
        out.side = this.move;
      }
      return out;
    }
  };
})(window.DA, window.PT);
