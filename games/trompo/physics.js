/* trompo/physics.js - gliding, clacking tops. No drawing and no randomness in here.
 *
 * arena = { ring, list, cans, slope: {x, y} }
 * top   = { x, y, vx, vy, ax, ay (steering), r, m, spin, out, air, hitAt } */
(function (DA, TR) {
  'use strict';
  const F = TR.CONFIG.physics, X = (TR.Physics = {});
  /** A top that hardly spins is easy to push around. */
  const weight = (X.weight = (b) => b.m * DA.lerp(F.weak, 1, Math.min(1, b.spin / 70)));

  /** One game step. on.hit(a, b, speed, x, y), on.can(top, can, speed), on.out(top). */
  X.step = (arena, dt, on) => {
    const L = arena.list; let fast = 0;
    for (const b of L) { const v = b.vx * b.vx + b.vy * b.vy; if (v > fast) fast = v; }
    const n = Math.max(1, Math.min(5, Math.ceil((Math.sqrt(fast) * dt) / F.step))), h = dt / n, keep = Math.exp(-F.drag * h);
    for (let i = 0; i < n; i++) {
      for (const b of L) {
        if (b.air > 0) continue;
        if (!b.out) { b.vx += (b.ax + arena.slope.x) * h; b.vy += (b.ay + arena.slope.y) * h; }
        if (!b.out) {
          const d = Math.hypot(b.x, b.y);
          if (d > arena.ring - F.lipWide) { const ux = b.x / d, uy = b.y / d, o = b.vx * ux + b.vy * uy; if (o > 0) { const j = Math.min(o, F.lip * h); b.vx -= ux * j; b.vy -= uy * j; } }
        }
        b.vx *= keep; b.vy *= keep; b.x += b.vx * h; b.y += b.vy * h;
      }
      for (let j = 0; j < L.length; j++) { // nine tops at most, so testing every pair is the cheap way
        const a = L[j]; if (a.out || a.air > 0) continue;
        for (let k = j + 1; k < L.length; k++) {
          const b = L[k]; if (b.out || b.air > 0) continue;
          const dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 < r * r) clack(a, b, dx, dy, Math.sqrt(d2) || 0.01, r, on);
        }
        for (const c of arena.cans) {
          const dx = a.x - c.x, dy = a.y - c.y, r = a.r + c.r, d2 = dx * dx + dy * dy;
          if (d2 >= r * r) continue;
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, v = -(a.vx * nx + a.vy * ny);
          a.x = c.x + nx * r; a.y = c.y + ny * r;
          if (v > 0) { const j = v * 1.9 + F.kick * 0.6; a.vx += nx * j; a.vy += ny * j; if (on && on.can) on.can(a, c, v); }
        }
      }
      for (const b of L) if (!b.out && !b.safe && !(b.air > 0) && b.x * b.x + b.y * b.y > (arena.ring + b.r * 0.35) ** 2) { b.out = true; if (on && on.out) on.out(b); }
    }
  };
  const clack = (a, b, dx, dy, d, r, on) => {
    const nx = dx / d, ny = dy / d, ma = weight(a), mb = weight(b), push = (r - d) / (ma + mb);
    a.x -= nx * push * mb; a.y -= ny * push * mb; b.x += nx * push * ma; b.y += ny * push * ma;
    const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny, v = va - vb; if (v <= 0) return;
    const spin = (a.spin + b.spin) / 200, j = ((1 + F.bounce) * v + F.kick * (0.4 + spin)) / (1 / ma + 1 / mb), s = j * F.twist * spin; // s: the sideways throw
    a.vx -= (j * nx - s * ny) / ma; a.vy -= (j * ny + s * nx) / ma; b.vx += (j * nx - s * ny) / mb; b.vy += (j * ny + s * nx) / mb;
    const loss = v * F.cost, hitter = va > -vb; // whoever brought the speed pays less
    a.spin = Math.max(0, a.spin - (loss * (hitter ? F.hitter : 1)) / a.m); b.spin = Math.max(0, b.spin - (loss * (hitter ? 1 : F.hitter)) / b.m);
    if (on && on.hit) on.hit(a, b, v, a.x + nx * a.r, a.y + ny * a.r);
  };
  /** How far out a top would drift if it only braked with `force`. */
  X.reach = (b, force) => { const d = Math.hypot(b.x, b.y) || 1, out = (b.vx * b.x + b.vy * b.y) / d; return out > 0 ? d + (out * out) / (2 * force) : d; };
})(window.DA, window.TR);
