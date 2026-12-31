/* engine/particles.js - pooled particles, shockwave rings and floating text.
 * Purely cosmetic: uses its own RNG so visuals never change gameplay. */
(function (DA) {
  'use strict';
  DA.Particles = class Particles {
    /** blend: 'lighter' glows on dark scenes; use 'source-over' on bright ones. */
    constructor({ max = 1100, seed = 7, blend = 'lighter' } = {}) {
      this.blend = blend;
      this.pool = Array.from({ length: max }, () => ({}));
      this.n = 0;
      this.rings = [];
      this.texts = [];
      this.rng = new DA.RNG(seed);
    }
    /** shape: 'spark' (streak), 'bit' (pixel square) or 'glow' (soft light). */
    emit(x, y, vx, vy, life, size, color, shape = 'bit', drag = 3) {
      // When full, recycle a random particle rather than dropping the new one.
      const i = this.n < this.pool.length ? this.n++ : Math.floor(this.rng.next() * this.n);
      const p = this.pool[i];
      p.x = p.px = x; p.y = p.py = y; p.vx = vx; p.vy = vy;
      p.life = p.max = life; p.size = size; p.color = color; p.shape = shape; p.drag = drag;
    }
    burst(x, y, { count = 12, speed = 220, life = 0.5, size = 5, color = '#ffffff', shape = 'bit', angle = 0, spread = DA.TAU } = {}) {
      const r = this.rng;
      for (let i = 0; i < count; i++) {
        const a = angle + (r.next() - 0.5) * spread;
        const v = speed * r.range(0.25, 1);
        this.emit(x, y, Math.cos(a) * v, Math.sin(a) * v, life * r.range(0.5, 1), size * r.range(0.5, 1), color, shape);
      }
    }
    ring(x, y, { from = 10, to = 120, life = 0.4, color = '#ffffff', width = 8 } = {}) {
      this.rings.push({ x, y, from, to, life, max: life, color, width });
    }
    /** Floating number/word that pops, rises and fades. */
    text(x, y, str, { color = '#ffffff', size = 3, life = 0.65, rise = 70 } = {}) {
      if (this.texts.length > 70) this.texts.shift();
      this.texts.push({ x: x + this.rng.range(-10, 10), y, str: String(str), color, size, life, max: life, rise });
    }
    update(dt) {
      for (let i = 0; i < this.n; i++) {
        const p = this.pool[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.n--;
          this.pool[i] = this.pool[this.n];
          this.pool[this.n] = p;
          i--;
          continue;
        }
        p.px = p.x; p.py = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const k = Math.exp(-p.drag * dt);
        p.vx *= k; p.vy *= k;
      }
      for (const r of this.rings) r.life -= dt;
      for (const t of this.texts) { t.life -= dt; t.y -= t.rise * dt * (t.life / t.max); }
      this.rings = this.rings.filter((r) => r.life > 0);
      this.texts = this.texts.filter((t) => t.life > 0);
    }
    render(ctx, alpha = 1) {
      ctx.save();
      ctx.globalCompositeOperation = this.blend;
      ctx.lineCap = 'round';
      for (let i = 0; i < this.n; i++) {
        const p = this.pool[i];
        const k = p.life / p.max;
        const x = DA.ix(p, alpha), y = DA.iy(p, alpha);
        if (p.shape === 'glow') { DA.glow(ctx, x, y, p.size * (0.4 + k * 0.6), p.color, k); continue; }
        ctx.globalAlpha = Math.min(1, k * 1.6);
        if (p.shape === 'spark') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * k;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - p.vx * 0.05, y - p.vy * 0.05);
          ctx.stroke();
        } else {
          const s = p.size * (0.35 + k * 0.65);
          ctx.fillStyle = p.color;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      for (const r of this.rings) {
        const k = 1 - r.life / r.max;
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width * (1 - k) + 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, DA.lerp(r.from, r.to, DA.ease.outCubic(k)), 0, DA.TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
    /** Separate pass so text sits on top of everything. */
    renderText(ctx) {
      for (const t of this.texts) {
        const age = t.max - t.life;
        const pop = age < 0.1 ? 0.6 + (age / 0.1) * 0.8 : Math.max(1, 1.4 - (age - 0.1) * 4);
        ctx.globalAlpha = DA.clamp((t.life / t.max) * 2.2, 0, 1);
        DA.text(ctx, t.str, t.x, t.y, { size: t.size * pop, color: t.color, align: 'center', outline: true });
      }
      ctx.globalAlpha = 1;
    }
  };
})(window.DA);
