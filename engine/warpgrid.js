/* engine/warpgrid.js - neon floor grid that ripples when things explode. */
(function (DA) {
  'use strict';
  DA.WarpGrid = class WarpGrid {
    constructor(w, h, cell = 60) {
      this.cell = cell;
      this.cols = Math.round(w / cell) + 1;
      this.rows = Math.round(h / cell) + 1;
      const n = this.cols * this.rows;
      this.ox = new Float32Array(n); this.oy = new Float32Array(n);
      this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    }
    /** Push grid points away from x,y (negative force pulls them in). */
    impulse(x, y, radius, force) {
      const c = this.cell;
      const x0 = Math.max(0, Math.floor((x - radius) / c)), x1 = Math.min(this.cols - 1, Math.ceil((x + radius) / c));
      const y0 = Math.max(0, Math.floor((y - radius) / c)), y1 = Math.min(this.rows - 1, Math.ceil((y + radius) / c));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const dx = i * c - x, dy = j * c - y;
        const d = Math.hypot(dx, dy);
        if (d > radius || d < 1) continue;
        const f = (force * (1 - d / radius)) / d;
        const k = j * this.cols + i;
        this.vx[k] += dx * f; this.vy[k] += dy * f;
      }
    }
    update(dt) {
      const { ox, oy, vx, vy, cols, rows } = this;
      const drag = Math.exp(-4.5 * dt);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        const l = i ? k - 1 : k, r = i < cols - 1 ? k + 1 : k, u = j ? k - cols : k, d = j < rows - 1 ? k + cols : k;
        // Spring to rest + coupling to neighbours = travelling ripples.
        vx[k] = (vx[k] + (-ox[k] * 60 + (ox[l] + ox[r] + ox[u] + ox[d] - 4 * ox[k]) * 70) * dt) * drag;
        vy[k] = (vy[k] + (-oy[k] * 60 + (oy[l] + oy[r] + oy[u] + oy[d] - 4 * oy[k]) * 70) * dt) * drag;
      }
      for (let k = 0; k < ox.length; k++) {
        ox[k] = DA.clamp(ox[k] + vx[k] * dt, -45, 45);
        oy[k] = DA.clamp(oy[k] + vy[k] * dt, -45, 45);
      }
    }
    /** Move every row down one index (row 0 drops out, a calm row enters at the
     *  far end). Lets a scrolling floor carry its ripples along with it. */
    shiftRows() {
      for (const a of [this.ox, this.oy, this.vx, this.vy]) { a.copyWithin(0, this.cols); a.fill(0, a.length - this.cols); }
    }
    /** rect = visible world area {x,y,w,h}. Optional project(x, y, out) maps grid
     *  points to the screen (writes out.x/out.y), e.g. for a floor in perspective. */
    render(ctx, rect, color, width = 1.5, project = null) {
      const { cell: c, cols, rows, ox, oy } = this;
      const x0 = DA.clamp(Math.floor(rect.x / c) - 1, 0, cols - 1), x1 = DA.clamp(Math.ceil((rect.x + rect.w) / c) + 1, 0, cols - 1);
      const y0 = DA.clamp(Math.floor(rect.y / c) - 1, 0, rows - 1), y1 = DA.clamp(Math.ceil((rect.y + rect.h) / c) + 1, 0, rows - 1);
      // Every segment is its own stroke: GPUs draw single lines quickly, but one
      // big path covering the screen is very slow. Calm stretches are merged.
      const calm = (k) => Math.abs(ox[k]) + Math.abs(oy[k]) < 0.4;
      const p = { x: 0, y: 0 };
      const at = (k, i, j) => {
        p.x = i * c + ox[k]; p.y = j * c + oy[k];
        if (project) project(p.x, p.y, p);
      };
      const line = (k, dk, n, i, j, di, dj) => {
        const every = !project || dj === 0 ? Infinity : 3; // projected lines into the distance may curve
        at(k, i, j);
        let ax = p.x, ay = p.y;
        for (let s = 1; s <= n; s++) {
          k += dk; i += di; j += dj;
          if (s % every && s < n && calm(k - dk) && calm(k) && calm(k + dk)) continue;
          at(k, i, j);
          const bx = p.x, by = p.y;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ax = bx; ay = by;
        }
      };
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let j = y0; j <= y1; j++) line(j * cols + x0, 1, x1 - x0, x0, j, 1, 0);
      for (let i = x0; i <= x1; i++) line(y0 * cols + i, cols, y1 - y0, i, y0, 0, 1);
    }
  };
})(window.DA);
