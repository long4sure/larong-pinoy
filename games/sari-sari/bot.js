/* sari-sari/bot.js - plays the demo with one hand: look, move to the item, tap.
 * It uses the same play.tap(x, y) as a finger, so it has no unfair shortcuts. */
(function (DA, ST) {
  'use strict';
  const C = ST.CONFIG, B = C.bot;
  ST.Bot = class Bot {
    constructor(seed, L) { this.rng = new DA.RNG('tindera' + seed); this.x = this.px = L.x + L.w / 2; this.y = this.py = L.grid.y; this.wait = 0.6; this.goal = null; this.press = 0; }
    /** Choose the next thing to tap: mostly whoever is closest to walking out. */
    choose(play) {
      const r = this.rng, s = play.sukli;
      if (s && s.age > B.sukliLook) {
        const i = r.chance(B.sukliWrong) ? r.int(0, 2) : s.choices.indexOf(s.change);
        return { box: play.L.change[i], still: () => play.sukli === s };
      }
      let who = null, best = Infinity;
      for (const c of play.atWindow()) {
        if (!c.need.some((n) => n.left)) continue;
        const v = c.patience + c.units * 0.35 + r.range(0, 1.2);
        if (v < best) { best = v; who = c; }
      }
      if (!who) return null;
      let i = C.items.findIndex((it) => it.id === who.need.find((n) => n.left).id);
      if (r.chance(B.misTap)) i = Math.min(play.open - 1, i + 1);
      return { box: play.L.tiles[i], item: C.items[i].id, still: () => play.wants(C.items[i].id) || r.chance(0.5) };
    }
    act(play, dt) {
      const r = this.rng;
      this.px = this.x; this.py = this.y;
      this.press = Math.max(0, this.press - dt * 7);
      if ((this.wait -= dt) > 0) return;
      if (!this.goal) {
        this.goal = this.choose(play);
        if (!this.goal) return;
        const b = this.goal.box;
        this.tx = b.x + b.w * r.range(0.38, 0.62); this.ty = b.y + b.h * r.range(0.4, 0.65);
      }
      const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy), step = B.handSpeed * dt;
      if (d > step) { this.x += (dx / d) * step; this.y += (dy / d) * step; return; }
      this.x = this.tx; this.y = this.ty;
      const g = this.goal;
      if (g.still()) { play.tap(this.x, this.y); this.press = 1; }
      if (g.item && play.wants(g.item)) { this.wait = B.again; return; } // more of the same
      this.goal = null;
      this.wait = r.range(...B.look) + (r.chance(B.lapse(play.t)) ? B.lapseTime : 0);
    }
  };
})(window.DA, window.ST);
