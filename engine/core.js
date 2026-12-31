/* engine/core.js - namespace, math, easing, colour and sprite-cache helpers.
 * Classic scripts (not ES modules) on purpose: modules are blocked on file://,
 * and every game must run by double-clicking index.html. Load this file first. */
(function (root) {
  'use strict';
  const DA = (root.DA = root.DA || {});
  const TAU = Math.PI * 2;

  DA.TAU = TAU;
  DA.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  DA.lerp = (a, b, t) => a + (b - a) * t;
  /** Frame-rate independent smoothing factor: x = lerp(x, target, damp(8, dt)). */
  DA.damp = (rate, dt) => 1 - Math.exp(-rate * dt);
  DA.dist2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
  DA.dist = (a, b) => Math.sqrt(DA.dist2(a, b));
  DA.angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  /** Interpolated draw position of an entity that has px/py (previous step). */
  DA.ix = (e, alpha) => e.px + (e.x - e.px) * alpha;
  DA.iy = (e, alpha) => e.py + (e.y - e.py) * alpha;

  DA.formatTime = (s) => {
    s = Math.max(0, Math.floor(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  DA.ease = {
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  };

  /** Blend two '#rrggbb' colours. */
  DA.mix = (a, b, t) => {
    const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(DA.lerp((p >> s) & 255, (q >> s) & 255, t));
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
  };

  const rgbaCache = new Map();
  /** '#rrggbb' + alpha -> 'rgba(...)'. */
  DA.rgba = (hex, a) => {
    a = Math.round(a * 50) / 50;
    const key = hex + a;
    let v = rgbaCache.get(key);
    if (!v) {
      const n = parseInt(hex.slice(1), 16);
      v = 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
      rgbaCache.set(key, v);
    }
    return v;
  };

  // ---- Sprite cache -------------------------------------------------------
  // shadowBlur is far too slow to use per entity per frame. Draw glowing art
  // ONCE into an offscreen canvas, then blit it.
  const sprites = new Map();
  const SPRITE_RES = 2;

  /** Get/create a cached sprite. draw(ctx) runs once, origin at the centre. */
  DA.sprite = (key, size, draw) => {
    let s = sprites.get(key);
    if (!s) {
      const c = document.createElement('canvas');
      c.width = c.height = Math.ceil(size * SPRITE_RES);
      const g = c.getContext('2d');
      g.scale(SPRITE_RES, SPRITE_RES);
      g.translate(size / 2, size / 2);
      draw(g);
      s = { canvas: c, size };
      sprites.set(key, s);
    }
    return s;
  };

  /** Blit a cached sprite centred on x,y. */
  DA.drawSprite = (ctx, s, x, y, scaleX = 1, scaleY = scaleX, rot = 0) => {
    if (rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(s.canvas, (-s.size / 2) * scaleX, (-s.size / 2) * scaleY, s.size * scaleX, s.size * scaleY);
      ctx.restore();
    } else {
      ctx.drawImage(s.canvas, x - (s.size / 2) * scaleX, y - (s.size / 2) * scaleY, s.size * scaleX, s.size * scaleY);
    }
  };

  DA.glowSprite = (color) => DA.sprite('glow' + color, 64, (g) => {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    grad.addColorStop(0, DA.rgba(color, 0.9));
    grad.addColorStop(0.35, DA.rgba(color, 0.34));
    grad.addColorStop(1, DA.rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(-32, -32, 64, 64);
  });

  /** Soft radial light. Looks best with globalCompositeOperation 'lighter'. */
  DA.glow = (ctx, x, y, r, color, alpha = 1) => {
    if (r <= 0 || alpha <= 0) return;
    const s = DA.glowSprite(color);
    const old = ctx.globalAlpha;
    ctx.globalAlpha = old * alpha;
    ctx.drawImage(s.canvas, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = old;
  };
})(window);
