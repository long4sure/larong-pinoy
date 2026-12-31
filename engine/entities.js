/* engine/entities.js - lightweight entity container.
 * Entities are plain objects with x,y in named groups ('enemies', 'bullets'...).
 * Kill with e.dead = true; it is removed at the next sweep(), so it is always
 * safe to kill things while iterating. */
(function (DA) {
  'use strict';
  DA.World = class World {
    constructor(...groups) {
      this.groups = {};
      for (const g of groups) this.groups[g] = [];
    }
    add(group, e) {
      e.px = e.x; e.py = e.y; e.dead = false;
      this.groups[group].push(e);
      return e;
    }
    get(group) { return this.groups[group]; }
    /** Remember positions so rendering can interpolate. Call at step start. */
    snapshot() {
      for (const g in this.groups) for (const e of this.groups[g]) { e.px = e.x; e.py = e.y; }
    }
    /** Remove dead entities (keeps order, no allocation). */
    sweep() {
      for (const g in this.groups) {
        const a = this.groups[g];
        let n = 0;
        for (let i = 0; i < a.length; i++) if (!a[i].dead) a[n++] = a[i];
        a.length = n;
      }
    }
  };
})(window.DA);
