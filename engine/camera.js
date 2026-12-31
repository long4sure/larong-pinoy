/* engine/camera.js - smooth follow, trauma-based shake and zoom punch. */
(function (DA) {
  'use strict';
  DA.Camera = class Camera {
    /** zoom > 1 brings the action closer. */
    constructor(zoom = 1) {
      this.zoom = zoom;
      this.x = this.y = this.px = this.py = 0;
      this.trauma = 0; // 0..1, shake strength = trauma squared
      this.punch = 0;  // temporary extra zoom
      this.t = 0;
    }
    snap(x, y) { this.x = this.px = x; this.y = this.py = y; }
    /** bounds {w,h} + margin keep the view from drifting far outside a map. */
    follow(target, dt, view, bounds, margin = 140) {
      this.px = this.x; this.py = this.y;
      const lim = (v, half, size) => {
        const lo = half - margin, hi = size - half + margin;
        return lo > hi ? size / 2 : DA.clamp(v, lo, hi);
      };
      const vw = view.w / this.zoom, vh = view.h / this.zoom;
      const k = DA.damp(7, dt);
      this.x = DA.lerp(this.x, bounds ? lim(target.x, vw / 2, bounds.w) : target.x, k);
      this.y = DA.lerp(this.y, bounds ? lim(target.y, vh / 2, bounds.h) : target.y, k);
    }
    shake(amount) { this.trauma = Math.min(1, this.trauma + amount); }
    zoomPunch(amount) { this.punch = Math.min(0.25, this.punch + amount); }
    /** Visible world rectangle, grown by `pad`. */
    rect(view, pad = 0) {
      const w = view.w / this.zoom + pad * 2, h = view.h / this.zoom + pad * 2;
      return { x: this.x - w / 2, y: this.y - h / 2, w, h };
    }
    /** Runs on real time so shake keeps moving during hit-stop. */
    update(dt) {
      this.t += dt;
      this.trauma = Math.max(0, this.trauma - dt * 1.7);
      this.punch *= Math.exp(-7 * dt);
    }
    /** Apply the world transform. Pair with ctx.restore(). */
    begin(ctx, view, alpha = 1) {
      const s = this.trauma * this.trauma * 26;
      const t = this.t * 38;
      const z = this.zoom * (1 + this.punch);
      ctx.save();
      ctx.translate(view.w / 2 + Math.sin(t * 1.1) * s, view.h / 2 + Math.sin(t * 1.37 + 2) * s);
      ctx.rotate(Math.sin(t * 0.9 + 1) * s * 0.0009);
      ctx.scale(z, z);
      ctx.translate(-DA.ix(this, alpha), -DA.iy(this, alpha));
    }
  };
})(window.DA);
