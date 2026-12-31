/* engine/ui.js - built-in 5x7 pixel font plus bars, panels and buttons.
 * A bitmap font in code keeps the look identical on every machine and stays
 * crisp in compressed video. Text is always upper case. */
(function (DA) {
  'use strict';
  // Five column bytes per glyph, lowest bit = top row.
  const RAW = {
    '!': '00005F0000', '"': '0007000700', '#': '147F147F14', '%': '2313086462', '&': '3649562050', "'": '0000070000',
    '(': '001C224100', ')': '0041221C00', '*': '2A1C7F1C2A', '+': '08083E0808', ',': '0050300000', '-': '0808080808',
    '.': '0060600000', '/': '2010080402', '0': '3E4141413E', '1': '00427F4000', '2': '7249494946', '3': '2141494D33',
    '4': '1814127F10', '5': '2745454539', '6': '3C4A494931', '7': '4121110907', '8': '3649494936', '9': '464949291E',
    ':': '0036360000', '<': '0008142241', '=': '1414141414', '>': '4122140800', '?': '0201590906', '[': '007F414100',
    ']': '0041417F00', A: '7C1211127C', B: '7F49494936', C: '3E41414122', D: '7F4141413E', E: '7F49494941',
    F: '7F09090901', G: '3E41415173', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241',
    L: '7F40404040', M: '7F021C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E',
    R: '7F09192946', S: '2649494932', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F',
    X: '6314081463', Y: '0304780403', Z: '6159494D43', '₱': '147F15150E',
  };
  const GLYPHS = {};
  for (const ch in RAW) {
    const cols = RAW[ch].match(/../g).map((h) => parseInt(h, 16));
    while (cols[0] === 0) cols.shift();
    while (cols[cols.length - 1] === 0) cols.pop();
    // Merge vertical runs so each glyph is only a handful of rectangles.
    const rects = [];
    cols.forEach((bits, x) => {
      for (let y = 0; y < 7; y++) {
        if (!(bits & (1 << y))) continue;
        let h = 1;
        while (y + h < 7 && bits & (1 << (y + h))) h++;
        rects.push(x, y, h);
        y += h;
      }
    });
    GLYPHS[ch] = { w: cols.length, rects };
  }
  const SPACE = { w: 3, rects: [] };
  const glyph = (ch) => (ch === ' ' ? SPACE : GLYPHS[ch] || GLYPHS['?']);

  /** Width of a string in view units (size = one font pixel; height = 7*size). */
  DA.textWidth = (str, size) => {
    let w = 0;
    for (const ch of String(str).toUpperCase()) w += glyph(ch).w + 1;
    return Math.max(0, w - 1) * size;
  };

  // Text is blitted from pre-rendered glyph sheets. Building letters from paths
  // every frame is very slow on integrated GPUs.
  const OUTLINE = 'rgba(5,3,20,0.9)';
  const CHARS = Object.keys(GLYPHS), PER_ROW = 8, CW = 9, CH = 11, PAD = 2; // cell size in font pixels
  CHARS.forEach((ch, i) => { GLYPHS[ch].col = i % PER_ROW; GLYPHS[ch].row = Math.floor(i / PER_ROW); });
  const sheets = new Map();
  const atlas = (color, res, outline) => {
    const key = color + res + outline;
    let c = sheets.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = PER_ROW * CW * res;
    c.height = Math.ceil(CHARS.length / PER_ROW) * CH * res;
    const g = c.getContext('2d');
    g.scale(res, res);
    g.fillStyle = g.strokeStyle = color;
    g.lineJoin = 'round';
    g.lineWidth = 2;
    for (const ch of CHARS) {
      const { rects, col, row } = GLYPHS[ch];
      g.beginPath();
      for (let i = 0; i < rects.length; i += 3) g.rect(col * CW + PAD + rects[i], row * CH + PAD + rects[i + 1], 1, rects[i + 2]);
      if (outline) g.stroke();
      g.fill();
    }
    sheets.set(key, c);
    return c;
  };
  const drawGlyphs = (ctx, sheet, str, x, y, size, res) => {
    for (const ch of str) {
      const g = glyph(ch);
      if (g !== SPACE) {
        const w = g.w + PAD * 2;
        ctx.drawImage(sheet, g.col * CW * res, g.row * CH * res, w * res, CH * res, x - PAD * size, y - PAD * size, w * size, CH * size);
      }
      x += (g.w + 1) * size;
    }
  };

  /** Draw text, vertically centred on y. options: size,color,align,outline,glow */
  DA.text = (ctx, str, x, y, { size = 3, color = '#ffffff', align = 'left', outline = false, glow = null } = {}) => {
    str = String(str).toUpperCase();
    const w = DA.textWidth(str, size);
    let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const top = y - 3.5 * size;
    if (glow) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const s = DA.glowSprite(glow);
      ctx.globalAlpha *= 0.55;
      ctx.drawImage(s.canvas, x - (align === 'center' ? w * 0.75 : align === 'right' ? w * 1.25 : w * 0.25), y - size * 11, w * 1.5, size * 22);
      ctx.restore();
    }
    const m = ctx.getTransform();
    const px = size * Math.hypot(m.a, m.b); // device pixels per font pixel
    const res = px > 8 ? 16 : px > 4 ? 8 : 4;
    // All outlines first, so one letter's outline never covers its neighbour.
    if (outline) drawGlyphs(ctx, atlas(OUTLINE, res, true), str, cx, top, size, res);
    drawGlyphs(ctx, atlas(color, res, false), str, cx, top, size, res);
    return w;
  };

  /** Word-wrap to maxWidth. Returns an array of lines. */
  DA.wrapText = (str, size, maxWidth) => {
    const lines = [];
    let line = '';
    for (const word of str.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && DA.textWidth(next, size) > maxWidth) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    return lines;
  };

  DA.panel = (ctx, x, y, w, h, { fill = 'rgba(12,8,36,0.92)', stroke = '#ffffff', line = 3, radius = 14 } = {}) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  };

  /** Progress bar. `ghost` draws a trailing "recent damage" segment. */
  DA.bar = (ctx, x, y, w, h, value, { color = '#ffffff', back = 'rgba(8,5,28,0.8)', ghost = 0, border = null } = {}) => {
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, h);
    if (ghost > value) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w * DA.clamp(ghost, 0, 1), h); }
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * DA.clamp(value, 0, 1), h);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x, y, w * DA.clamp(value, 0, 1), h * 0.35);
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, w + 2, h + 2); }
  };

  /** Immediate-mode button list. items: [{label, key, run}] - see menu.update. */
  DA.Menu = class Menu {
    constructor(items, color) { this.items = items; this.color = color; this.sel = 0; }
    layout(cx, top, w = 380, h = 58, gap = 14) {
      this.items.forEach((it, i) => { it.box = { x: cx - w / 2, y: top + i * (h + gap), w, h }; });
    }
    /** Items may name their own `sound`; the default is the select blip. */
    update(input) {
      const was = this.sel;
      if (input.pressed('ArrowDown', 'KeyS')) this.sel = (this.sel + 1) % this.items.length;
      if (input.pressed('ArrowUp', 'KeyW')) this.sel = (this.sel + this.items.length - 1) % this.items.length;
      let chosen = input.pressed('Space', 'Enter') ? this.items[this.sel] : null;
      this.items.forEach((it, i) => {
        if (it.key && input.pressed(it.key)) chosen = it;
        if (it.box && DA.pointInBox(input.pointer, it.box)) {
          if (input.pointer.moved) this.sel = i;
          if (input.pointer.clicked) chosen = it;
        }
      });
      if (chosen) { chosen.run(); DA.sfx.play(chosen.sound || 'select'); } else if (this.sel !== was) DA.sfx.move();
    }
    render(ctx) {
      this.items.forEach((it, i) => {
        if (!it.box) return;
        const b = it.box, on = i === this.sel;
        DA.panel(ctx, b.x, b.y, b.w, b.h, { stroke: this.color, line: on ? 4 : 2, fill: on ? this.color : 'rgba(12,8,36,0.85)', radius: 8 });
        DA.text(ctx, typeof it.label === 'function' ? it.label() : it.label, b.x + b.w / 2, b.y + b.h / 2, { size: 3, align: 'center', color: on ? '#080414' : '#ffffff' });
      });
    }
  };
})(window.DA);
