/* engine/collision.js - circle / AABB tests and a spatial hash. */
(function (DA) {
  'use strict';
  DA.hitCircles = (a, b, pad = 0) => {
    const r = a.r + b.r + pad;
    return DA.dist2(a, b) < r * r;
  };
  /** Circle {x,y,r} against box {x,y,w,h} (x,y = top-left). */
  DA.hitCircleBox = (c, b) => {
    const dx = c.x - DA.clamp(c.x, b.x, b.x + b.w);
    const dy = c.y - DA.clamp(c.y, b.y, b.y + b.h);
    return dx * dx + dy * dy < c.r * c.r;
  };
  DA.pointInBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  /** Broad phase: rebuild(list) once per step, then near(x, y, radius, fn). */
  DA.SpatialHash = class SpatialHash {
    constructor(cell = 80) { this.cell = cell; this.map = new Map(); this.maxR = 0; }
    rebuild(list) {
      this.map.clear();
      this.maxR = 0;
      for (const e of list) {
        if (e.r > this.maxR) this.maxR = e.r;
        const k = this._key(Math.floor(e.x / this.cell), Math.floor(e.y / this.cell));
        const bucket = this.map.get(k);
        if (bucket) bucket.push(e); else this.map.set(k, [e]);
      }
    }
    _key(cx, cy) { return (cx + 5000) * 10007 + cy + 5000; }
    /** Visits every entity that could touch the circle. fn returning true stops. */
    near(x, y, radius, fn) {
      const c = this.cell;
      const r = radius + this.maxR;
      for (let cx = Math.floor((x - r) / c); cx <= Math.floor((x + r) / c); cx++) {
        for (let cy = Math.floor((y - r) / c); cy <= Math.floor((y + r) / c); cy++) {
          const bucket = this.map.get(this._key(cx, cy));
          if (bucket) for (const e of bucket) if (!e.dead && fn(e)) return;
        }
      }
    }
  };
})(window.DA);
