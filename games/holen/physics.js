/* holen/physics.js - rolling, clacking marbles. No drawing and no randomness in here, so the
 * bot can play a flick in its head with exactly the rules the real one will follow.
 *
 * lot  = { ring, list, slope: {x, y}, spin }
 * ball = { x, y, vx, vy, r, m, pam, out, orbit, passed }   (orbit = still turning with the set) */
(function (DA, HL) {
  'use strict';
  const C = HL.CONFIG, F = C.physics, Y = C.ring.y;
  const X = (HL.Physics = {});

  /** One game step. on.hit(a, b, speed) for every clack, on.out(ball) for every target that leaves. */
  X.step = (lot, dt, on) => {
    const L = lot.list; let top = 0;
    for (const b of L) { const v = b.vx * b.vx + b.vy * b.vy; if (v > top) top = v; }
    const n = Math.max(1, Math.min(6, Math.ceil((Math.sqrt(top) * dt) / F.step))), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const b of L) roll(lot, b, h);
      for (let j = 0; j < L.length; j++) { // a dozen marbles at most, so testing every pair is the cheap way
        const a = L[j]; if (a.out || a.gone) continue;
        for (let k = j + 1; k < L.length; k++) {
          const b = L[k]; if (b.out || b.gone) continue;
          const dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 < r * r) clack(lot, a, b, dx, dy, Math.sqrt(d2) || 0.01, r, on);
        }
      }
      for (const b of L) {
        if (b.pam || b.out) continue;
        const dy = b.y - Y, edge = lot.ring + b.r * 0.25;
        if (b.x * b.x + dy * dy > edge * edge) { b.out = true; b.orbit = false; if (on && on.out) on.out(b); }
      }
    }
  };
  const roll = (lot, b, h) => {
    if (b.gone) return;
    if (b.orbit) { // the set turns about the middle of the ring
      const s = lot.spin, dx = b.x, dy = b.y - Y, c = Math.cos(s * h), q = Math.sin(s * h);
      b.x = dx * c - dy * q; b.y = Y + dx * q + dy * c; return;
    }
    const v = Math.hypot(b.vx, b.vy); if (v === 0) return;
    const dy = b.y - Y, far = Math.hypot(b.x, dy), inside = far < lot.ring;
    if (b.pam && inside) b.passed = true;
    const rough = !inside && (b.passed || b.out || b.y < Y || Math.abs(b.x) > lot.ring + 40) ? F.rough : 1, left = v - F.friction * rough * (b.pam ? F.pamato.roll : 1) * h;
    if (left <= 0) { b.vx = b.vy = 0; return; }
    b.vx = (b.vx / v) * left + lot.slope.x * h; b.vy = (b.vy / v) * left + lot.slope.y * h;
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.pam && (Math.abs(b.x) > C.field.w || b.y < C.field.far - 60)) { b.gone = true; b.vx = b.vy = 0; }
  };
  const clack = (lot, a, b, dx, dy, d, r, on) => {
    const nx = dx / d, ny = dy / d;
    for (const q of [a, b]) if (q.orbit) { q.vx = -lot.spin * (q.y - Y); q.vy = lot.spin * q.x; q.orbit = false; }
    const push = (r - d) / (a.m + b.m); a.x -= nx * push * b.m; a.y -= ny * push * b.m; b.x += nx * push * a.m; b.y += ny * push * a.m;
    const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) return;
    const j = ((1 + F.bounce) * v) / (1 / a.m + 1 / b.m);
    a.vx -= (j / a.m) * nx; a.vy -= (j / a.m) * ny; b.vx += (j / b.m) * nx; b.vy += (j / b.m) * ny;
    if (on && on.hit) on.hit(a, b, v);
  };

  /** True once nothing that matters is still rolling. */
  X.still = (lot) => lot.list.every((b) => b.out || b.gone || b.orbit || (b.vx === 0 && b.vy === 0));
  /** A flick at angle `ang` (0 = straight up the lot) and power 0..1. */
  X.flick = (b, ang, pow) => { const v = DA.lerp(C.flick.speed[0], C.flick.speed[1], pow); b.vx = Math.sin(ang) * v; b.vy = -Math.cos(ang) * v; b.passed = false; };
  const copy = (b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, m: b.m, pam: b.pam, out: b.out, orbit: b.orbit, passed: false, gone: false });

  /** What would happen? Returns { out, stuck }: how many leave, and whether the pamato stays inside. */
  X.imagine = (lot, ang, pow, wait = 0) => {
    const q = { ring: lot.ring, slope: lot.slope, spin: lot.spin, list: lot.list.map(copy) }, me = q.list[0]; let out = 0;
    if (wait > 0) for (const b of q.list) if (b.orbit) { const s = lot.spin * wait, dy = b.y - Y, x = b.x; b.x = x * Math.cos(s) - dy * Math.sin(s); b.y = Y + x * Math.sin(s) + dy * Math.cos(s); }
    X.flick(me, ang, pow);
    const on = { out: () => { out++; } };
    for (let i = 0; i < 150; i++) { X.step(q, 1 / 60, on); if (X.still(q)) break; }
    return { out, stuck: !me.gone && Math.hypot(me.x, me.y - Y) < lot.ring };
  };
  /** The pamato's path up to the first marble: { pts, hit, dir }. Used by the aim line. */
  X.path = (lot, ang, pow) => {
    const me = copy(lot.list[0]), pts = [me.x, me.y]; let hit = null;
    X.flick(me, ang, pow);
    for (let i = 0; i < 360 && !hit; i++) {
      roll(lot, me, 1 / 240); if (me.gone || (me.vx === 0 && me.vy === 0)) break;
      for (let k = 1; k < lot.list.length; k++) { const b = lot.list[k]; if (!b.out && (b.x - me.x) ** 2 + (b.y - me.y) ** 2 < (b.r + me.r) ** 2) { hit = b; break; } }
      if (i % 4 === 3 || hit) pts.push(me.x, me.y);
    }
    return { pts, hit, x: me.x, y: me.y };
  };
})(window.DA, window.HL);
