/* survivor-arena/art.js - the creatures, the baryo and the weapons of Gabi ng
 * Aswang, all drawn in code. Art is drawn once into cached sprites, then blitted.
 * To reskin the game, rewrite the functions in SHAPES and ICONS. */
(function (DA, SA) {
  'use strict';
  const C = SA.CONFIG, P = C.palette, A = C.arena, TAU = DA.TAU;
  const Art = (SA.Art = {});

  // ---- Drawing helpers ------------------------------------------------------
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = fill; g.fill(); };
  const shape = (g, fill, ...pts) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); };
  const line = (g, w, ...pts) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const limb = (g, color, w, ...pts) => { g.strokeStyle = color; line(g, w, ...pts); };
  /** Shaggy oval: hair, fur and leaves. */
  const shag = (g, x, y, rx, ry, fill, n = 22, amp = 0.16) => {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, k = i % 2 ? 1 + amp * (0.6 + 0.4 * Math.sin(i * 7)) : 1 - amp * 0.4; g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
    g.closePath(); g.fillStyle = fill; g.fill();
  };
  const both = (fn) => { fn(-1); fn(1); };
  const glare = (g, x, y, r, color, core = '#fff6c0') => { oval(g, x, y, r * 1.5, r * 1.5, DA.rgba(color, 0.35)); oval(g, x, y, r, r, color); oval(g, x, y, r * 0.4, r * 0.4, core); };

  /** Cached figure with a moonlit rim, so dark creatures stand out from a dark field. */
  const figure = (key, size, rim, draw, flash) => DA.sprite(key, size, (g) => {
    const c = document.createElement('canvas');
    c.width = c.height = g.canvas.width;
    const q = c.getContext('2d');
    q.setTransform(g.getTransform());
    q.lineJoin = q.lineCap = 'round';
    draw(q);
    if (flash) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#ffffff'; q.fillRect(-size, -size, size * 2, size * 2); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.shadowColor = rim; g.shadowBlur = 9;
    for (let i = 0; i < 3; i++) g.drawImage(c, 0, 0);
  });

  // ---- Creatures: drawn at radius 1 around the origin, y down ---------------
  const SHAPES = {
    drone(g) { // Aswang: wild hair, long claws, torn duster
      shape(g, '#7c2438', -0.36, 0, 0.36, 0, 0.72, 1.05, 0.4, 0.86, 0.14, 1.12, -0.14, 0.88, -0.42, 1.1, -0.72, 0.95);
      both((s) => {
        limb(g, '#aebd94', 0.2, s * 0.32, 0.2, s * 0.86, 0.28, s * 1.0, -0.22);
        for (const d of [-0.16, 0, 0.16]) limb(g, '#f0f4dc', 0.07, s * 1.0, -0.24, s * (1.02 + d), -0.52);
      });
      shag(g, 0, -0.36, 0.72, 0.72, '#1a1424', 14, 0.26);
      oval(g, 0, -0.3, 0.45, 0.5, '#aebd94');
      shape(g, '#1a1424', -0.46, -0.44, 0, -0.9, 0.46, -0.44, 0.16, -0.62, 0, -0.42, -0.18, -0.62);
      both((s) => glare(g, s * 0.19, -0.33, 0.12, '#ff2222'));
      oval(g, 0, 0, 0.24, 0.13, '#3a0810');
      both((s) => shape(g, '#ffffff', s * 0.18, -0.08, s * 0.06, -0.08, s * 0.12, 0.1));
    },
    runner(g) { // Manananggal: half a body, bat wings
      both((s) => {
        shape(g, '#8a3426', s * 0.16, -0.1, s * 0.8, -1.05, s * 1.65, -0.5, s * 1.42, -0.32, s * 1.4, 0.16, s * 1.04, -0.02, s * 0.84, 0.36, s * 0.5, 0.1);
        limb(g, '#4a1712', 0.07, s * 0.2, -0.1, s * 0.8, -0.98, s * 1.58, -0.48); limb(g, '#4a1712', 0.06, s * 0.8, -0.98, s * 1.36, 0.08); limb(g, '#4a1712', 0.06, s * 0.8, -0.98, s * 0.84, 0.28);
      });
      limb(g, '#ff4358', 0.13, -0.14, 0.45, -0.24, 0.8, -0.08, 1.02, -0.2, 1.36);
      limb(g, '#ff8a94', 0.12, 0.1, 0.45, 0.02, 0.8, 0.18, 1.08, 0.08, 1.3);
      oval(g, 0, 0.16, 0.32, 0.44, '#e2bd9a');
      shag(g, 0, -0.42, 0.5, 0.5, '#1a1220', 11, 0.24);
      oval(g, 0, -0.36, 0.33, 0.37, '#e2bd9a');
      both((s) => glare(g, s * 0.14, -0.4, 0.1, '#ffd000', '#ffffff'));
      oval(g, 0, -0.14, 0.17, 0.09, '#5a0d14');
    },
    tank(g) { // Tikbalang: horse head on a man's body, facing right
      both((s) => { limb(g, '#4d352f', 0.3, s * 0.3, 0.5, s * 0.42, 1.0); oval(g, s * 0.45, 1.06, 0.2, 0.11, '#14100f'); });
      oval(g, 0, 0.3, 0.72, 0.5, '#6d4c40');
      both((s) => { limb(g, '#6d4c40', 0.27, s * 0.6, 0.12, s * 0.98, 0.42, s * 0.8, 0.8); oval(g, s * 0.8, 0.82, 0.17, 0.17, '#4d352f'); });
      shape(g, '#c23b3b', -0.45, 0.55, 0.45, 0.55, 0.34, 0.92, -0.34, 0.92);
      for (let i = 0; i < 7; i++) shape(g, '#17121c', -0.14 - i * 0.03, -1.12 + i * 0.2, -0.6 - (i % 2) * 0.14, -1.02 + i * 0.2, -0.1, -0.8 + i * 0.19);
      shape(g, '#7b574a', -0.34, 0.1, -0.26, -0.86, 0.24, -0.98, 0.42, -0.4, 0.36, 0.1);
      shape(g, '#7b574a', -0.2, -0.98, 0.3, -0.98, 1.02, -0.5, 1.0, -0.24, 0.72, -0.18, 0.2, -0.42);
      oval(g, 0.86, -0.36, 0.2, 0.17, '#a37a69', 0.4); oval(g, 0.92, -0.42, 0.05, 0.04, '#1a0f10');
      limb(g, '#ffffff', 0.05, 0.62, -0.24, 0.84, -0.22);
      shape(g, '#7b574a', -0.12, -0.92, -0.06, -1.4, 0.14, -0.96); shape(g, '#59403a', 0.1, -0.94, 0.24, -1.32, 0.3, -0.92);
      glare(g, 0.28, -0.7, 0.11, '#ff3b2a');
    },
    splitter(g) { // Nuno sa Punso: an old spirit in his mound, full of tiyanak
      g.beginPath(); g.moveTo(-1.12, 0.98); g.bezierCurveTo(-0.86, 0.3, -0.64, -0.9, 0, -0.98); g.bezierCurveTo(0.64, -0.9, 0.86, 0.3, 1.12, 0.98); g.closePath();
      g.fillStyle = '#8a5f38'; g.fill();
      for (const [x, y] of [[-0.6, 0.5], [0.66, 0.6], [-0.34, -0.62], [0.36, -0.5], [-0.78, 0.8], [0.8, 0.86]]) oval(g, x, y, 0.09, 0.06, '#5d3d22');
      oval(g, 0, 0.18, 0.56, 0.6, '#24150c');
      shape(g, '#e9ecdc', -0.4, 0.2, 0.4, 0.2, 0.24, 0.72, 0, 0.94, -0.24, 0.72);
      oval(g, 0, 0.08, 0.38, 0.36, '#c08a5c');
      both((s) => { glare(g, s * 0.16, 0.02, 0.09, '#ffe23d'); limb(g, '#f4f6e8', 0.09, s * 0.06, -0.14, s * 0.32, -0.22); });
      oval(g, 0, 0.18, 0.11, 0.13, '#a06a42');
      for (const x of [-0.42, -0.2, 0.05, 0.3]) { limb(g, '#7fd45a', 0.08, x, -0.8, x - 0.12, -1.14); limb(g, '#4f9a3a', 0.08, x + 0.05, -0.8, x + 0.16, -1.08); }
    },
    mini(g) { // Tiyanak: a baby, until it smiles
      oval(g, 0, 0.62, 0.42, 0.42, '#d7e0a4'); shape(g, '#f6f3e6', -0.44, 0.56, 0.44, 0.56, 0.2, 1.0, -0.2, 1.0);
      both((s) => { limb(g, '#d7e0a4', 0.2, s * 0.32, 0.44, s * 0.76, 0.2); shape(g, '#d7e0a4', s * 0.66, -0.5, s * 1.12, -0.74, s * 0.76, -0.06); });
      oval(g, 0, -0.26, 0.82, 0.74, '#d7e0a4');
      limb(g, '#3a3020', 0.1, 0, -0.96, 0.12, -1.16, -0.02, -1.2);
      both((s) => { oval(g, s * 0.32, -0.32, 0.26, 0.28, '#1d0a0e'); glare(g, s * 0.32, -0.3, 0.15, '#ff2a2a'); });
      oval(g, 0, 0.14, 0.38, 0.17, '#3a0810');
      for (const x of [-0.22, 0, 0.22]) shape(g, '#ffffff', x - 0.09, 0.02, x + 0.09, 0.02, x, 0.2);
    },
    shooter(g) { // White Lady: hair over her face, throws santelmo
      shape(g, '#e4f1fb', -0.3, -0.3, 0.3, -0.3, 0.56, 0.5, 0.86, 1.36, 0.5, 1.12, 0.24, 1.44, 0, 1.12, -0.28, 1.42, -0.52, 1.1, -0.86, 1.32, -0.56, 0.5);
      limb(g, '#b4cfe4', 0.06, -0.14, 0.2, -0.26, 1.1); limb(g, '#b4cfe4', 0.06, 0.16, 0.2, 0.26, 1.1);
      both((s) => { limb(g, '#e4f1fb', 0.24, s * 0.3, -0.1, s * 0.76, 0.24); oval(g, s * 0.84, 0.3, 0.12, 0.12, '#c9d8dc'); });
      oval(g, 0, -0.62, 0.36, 0.42, '#c9d8dc');
      both((s) => glare(g, s * 0.14, -0.58, 0.09, '#5ad0ff', '#ffffff'));
      shape(g, '#10131f', -0.46, 0.34, -0.5, -0.7, -0.24, -1.12, 0.24, -1.12, 0.5, -0.7, 0.46, 0.34, 0.3, 0.1, 0.27, -0.6, 0.06, -0.86, -0.02, 0.0, -0.1, -0.86, -0.27, -0.6, -0.3, 0.1);
    },
    boss(g) { // Haring Kapre: tree-sized, hairy, always smoking
      both((s) => { shag(g, s * 0.5, 0.98, 0.34, 0.24, '#2a1c16', 12); shag(g, s * 0.98, 0.34, 0.27, 0.56, '#38261d', 16); oval(g, s * 1.04, 0.86, 0.22, 0.2, '#5d4232'); for (const d of [-0.12, 0, 0.12]) limb(g, '#d9c9a4', 0.05, s * (1.04 + d), 0.98, s * (1.04 + d), 1.12); });
      shag(g, 0, 0.36, 0.88, 0.76, '#38261d', 30, 0.1);
      oval(g, 0, 0.42, 0.5, 0.46, '#4a3427');
      shape(g, '#b3262a', -0.6, 0.74, 0.6, 0.74, 0.24, 0.94, 0.18, 1.24, -0.18, 1.24, -0.24, 0.94);
      for (let i = -2; i <= 2; i++) shape(g, P.gold, i * 0.2 - 0.07, 0.83, i * 0.2, 0.77, i * 0.2 + 0.07, 0.83, i * 0.2, 0.89);
      shag(g, 0, -0.42, 0.68, 0.64, '#2a1c16', 26, 0.13);
      both((s) => oval(g, s * 0.62, -0.42, 0.13, 0.19, '#5d4232'));
      oval(g, 0, -0.34, 0.48, 0.42, '#6b4c39');
      shag(g, 0, 0.1, 0.42, 0.26, '#2a1c16', 16, 0.2);
      both((s) => { oval(g, s * 0.2, -0.42, 0.16, 0.13, '#140a08'); limb(g, '#1b110d', 0.12, s * 0.06, -0.52, s * 0.4, -0.66); });
      oval(g, 0, -0.22, 0.15, 0.11, '#4d3427');
      oval(g, 0, 0, 0.29, 0.13, '#210709');
      for (const x of [-0.19, -0.06, 0.08]) shape(g, '#fff3d0', x - 0.05, -0.1, x + 0.05, -0.1, x, 0.02);
      both((s) => shape(g, '#fff3d0', s * 0.24, 0.08, s * 0.12, 0.1, s * 0.2, -0.1));
      limb(g, '#7c4a22', 0.12, 0.2, 0.0, 0.62, 0.1); // tabako
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + (i / 8) * 0.84); oval(g, Math.cos(a) * 0.62, -0.46 + Math.sin(a) * 0.58, 0.17, 0.07, i % 2 ? '#3f7a34' : '#5aa045', a + 0.5); }
    },
  };
  const sprite = (type, r, color, flash) => figure(type + Math.round(r) + (flash ? 'f' : ''), r * 3.6 + 26, color, (g) => { g.scale(r, r); SHAPES[type](g); }, flash);

  Art.enemy = (ctx, e, alpha, time) => {
    const x = DA.ix(e, alpha), y = DA.iy(e, alpha);
    const s = sprite(e.type, e.r, e.color, e.flash > 0 && e.type !== 'boss');
    if (e.type === 'boss') return Art.boss(ctx, e, x, y, s, time);
    const wob = Math.sin(time * 9 + e.phase), pop = (e.flash > 0 ? 1.12 : 1) * Math.min(1, e.age * 4);
    if (e.elite) {
      DA.glow(ctx, x, y, e.r * 2.4, P.gold, 0.55);
      ctx.save(); ctx.translate(x, y); ctx.rotate(time * 1.6);
      ctx.strokeStyle = P.gold; ctx.lineWidth = 4; ctx.setLineDash([16, 10]);
      ctx.beginPath(); ctx.arc(0, 0, e.r * 1.4, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (e.charge > 0) DA.glow(ctx, x, y, e.r * (1 + e.charge * 2.4), P.enemyBullet, e.charge); // about to throw
    const face = e.vx < 0 ? -1 : 1;
    if (e.type === 'runner') DA.drawSprite(ctx, s, x, y, pop * (1 + 0.16 * Math.sin(time * 22 + e.phase)), pop, DA.clamp(e.vx / 420, -0.45, 0.45)); // wingbeats
    else if (e.type === 'shooter') DA.drawSprite(ctx, s, x, y + wob * 4, face * pop, pop, 0.001); // floats
    else DA.drawSprite(ctx, s, x, y, face * (1 + wob * 0.07) * pop, (1 - wob * 0.07) * pop, wob * 0.07);
    if (e.elite) {
      const w = e.r * 2;
      DA.bar(ctx, x - w / 2, y - e.r * 1.75, w, 7, e.hp / e.maxHp, { color: P.gold });
    }
  };

  Art.boss = (ctx, e, x, y, s, time) => {
    const r = e.r, rage = e.telegraph > 0;
    DA.glow(ctx, x, y, r * 2.6, e.color, 0.5 + 0.15 * Math.sin(time * 6));
    if (rage) { // charge warning lane
      ctx.save(); ctx.translate(x, y); ctx.rotate(e.aim);
      ctx.fillStyle = DA.rgba(P.danger, 0.14 + 0.22 * Math.abs(Math.sin(time * 22)));
      ctx.fillRect(0, -r * 0.8, 720, r * 1.6);
      ctx.restore();
    }
    ctx.save(); ctx.translate(x + (rage ? Math.sin(time * 70) * 4 : 0), y);
    const leaf = DA.sprite('dahon', 60, (g) => { oval(g, 0, 0, 20, 8, '#c8431f'); g.strokeStyle = '#ffb060'; line(g, 2, -18, 0, 18, 0); });
    for (let i = 0; i < 12; i++) { // leaves whirl round him, faster when he is about to charge
      const a = (i / 12) * TAU + time * (rage ? 7 : 1.6), d = r * (1.24 + 0.08 * Math.sin(time * 3 + i));
      DA.drawSprite(ctx, leaf, Math.cos(a) * d, Math.sin(a) * d, 0.9, 0.9, a + 1.9);
    }
    const k = (e.flash > 0 ? 1.04 : 1), step = Math.sin(time * 5) * 0.03;
    DA.drawSprite(ctx, s, 0, 0, k, k, step || 0.001);
    if (e.flash > 0) { // hit constantly, so tint instead of going solid white
      ctx.globalAlpha = 0.3;
      DA.drawSprite(ctx, sprite('boss', r, e.color, true), 0, 0, k, k, step || 0.001);
      ctx.globalAlpha = 1;
    }
    const lx = Math.cos(e.look) * r * 0.05, ly = Math.sin(e.look) * r * 0.04; // eyes follow the player
    both((d) => { DA.glow(ctx, d * r * 0.2, -r * 0.42, r * 0.3, '#ff5a1c', 0.9); circle(ctx, d * r * 0.2 + lx, -r * 0.42 + ly, r * 0.075); ctx.fillStyle = '#ffd84a'; ctx.fill(); circle(ctx, d * r * 0.2 + lx * 1.5, -r * 0.42 + ly * 1.5, r * 0.032); ctx.fillStyle = '#2a0500'; ctx.fill(); });
    DA.glow(ctx, r * 0.65, r * 0.1, r * (0.26 + 0.08 * Math.sin(time * 4)), '#ff7a1c', 1); // lit tabako and its smoke
    for (let i = 0; i < 4; i++) { const q = (time * 0.6 + i / 4) % 1; DA.glow(ctx, r * (0.68 + 0.14 * Math.sin(q * 6 + i)), r * (0.08 - q * 1.1), r * (0.14 + q * 0.3), '#b9c0cc', 0.5 * (1 - q)); }
    ctx.restore();
  };

  // ---- Hero: salakot, camisa and a lampara -----------------------------------
  const hero = (pose) => figure('bida' + pose, 96, P.player, (g) => {
    g.scale(17, 17);
    const k = [0, 0.26, -0.26][pose];
    limb(g, '#b57a4e', 0.26, -0.24, 0.7, -0.26 + k, 1.24); limb(g, '#b57a4e', 0.26, 0.24, 0.7, 0.26 - k, 1.24);
    shape(g, '#2f5fa8', -0.5, 0.45, 0.5, 0.45, 0.46, 0.96, 0.05, 0.9, -0.05, 0.9, -0.46, 0.96);
    shape(g, '#fff4dc', -0.42, -0.2, 0.42, -0.2, 0.56, 0.62, -0.56, 0.62);
    limb(g, '#fff4dc', 0.26, -0.42, 0, -0.74, 0.36); limb(g, '#fff4dc', 0.26, 0.42, 0, 0.86, 0.1);
    shape(g, '#e23b3b', -0.34, -0.24, 0.34, -0.24, 0, 0.16);
    oval(g, 0, -0.5, 0.44, 0.42, '#c98f62');
    both((s) => { oval(g, s * 0.17 + 0.06, -0.46, 0.075, 0.1, '#1a1016'); }); limb(g, '#1a1016', 0.06, -0.02, -0.24, 0.16, -0.24);
    shape(g, '#e0ad4c', -1.02, -0.62, 0, -1.46, 1.02, -0.62, 0.5, -0.5, -0.5, -0.5);
    g.strokeStyle = '#9a6a22'; line(g, 0.06, 0, -1.42, -0.45, -0.54); line(g, 0.06, 0, -1.42, 0.45, -0.54); line(g, 0.06, -0.98, -0.62, 0.98, -0.62);
    limb(g, '#6b4a2e', 0.08, 0.94, 0.06, 0.94, 0.26);
    g.fillStyle = '#ffe28a'; g.fillRect(0.76, 0.26, 0.36, 0.42); g.strokeStyle = '#5a3c1c'; g.lineWidth = 0.08; g.strokeRect(0.76, 0.26, 0.36, 0.42);
  });
  Art.player = (ctx, p, alpha, time) => {
    const x = DA.ix(p, alpha), y = DA.iy(p, alpha), v = Math.hypot(p.vx, p.vy), run = v > 40;
    DA.glow(ctx, x, y, 150 + Math.sin(time * 13) * 5, P.player, 0.55); // lamplight flickers
    if (p.invuln > 0 && Math.floor(time * 24) % 2) ctx.globalAlpha = 0.35;
    const face = Math.cos(p.aim) < 0 ? -1 : 1, pose = run ? 1 + (Math.floor(time * 11) % 2) : 0;
    DA.drawSprite(ctx, hero(pose), x, y - (run ? Math.abs(Math.sin(time * 34)) * 3 : 0), face, 1, DA.clamp(p.vx / 2200, -0.14, 0.14) || 0.001);
    DA.glow(ctx, x + face * 16, y + 8, 26, '#fff0b0', 0.9);
    ctx.globalAlpha = 1;
  };

  // ---- Things that fly --------------------------------------------------------
  Art.bullet = (ctx, b, alpha) => { // a pinch of asin
    const color = b.crit ? P.gold : P.bullet;
    const s = DA.sprite('asin' + color, 64, (g) => {
      const grad = g.createLinearGradient(-28, 0, 12, 0);
      grad.addColorStop(0, DA.rgba(color, 0)); grad.addColorStop(1, DA.rgba(color, 0.75));
      g.strokeStyle = grad; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-24, 0); g.lineTo(6, 0); g.stroke();
      g.shadowColor = color; g.shadowBlur = 10; g.fillStyle = '#ffffff';
      for (const [x, y, q] of [[10, 0, 9], [1, -6, 6], [2, 6, 5], [-9, 1, 5], [-16, -4, 3.5]]) { g.save(); g.translate(x, y); g.rotate(x + 0.6); g.fillRect(-q / 2, -q / 2, q, q); g.restore(); }
    });
    const k = b.r / 6;
    DA.drawSprite(ctx, s, DA.ix(b, alpha), DA.iy(b, alpha), k, k, b.a);
  };

  Art.enemyBullet = (ctx, b, alpha, time) => { // santelmo: a drifting ball of fire
    const s = DA.sprite('santelmo', 64, (g) => {
      g.shadowColor = P.enemyBullet; g.shadowBlur = 14;
      g.fillStyle = P.enemyBullet; g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(-8, -13, 3, -10); g.arc(3, 0, 10, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(-8, 13, -26, 0); g.fill(); g.fill();
      g.shadowBlur = 0; oval(g, 3, 0, 6, 6, '#fff3d6');
    });
    const k = 1 + 0.12 * Math.sin(time * 20 + b.x);
    DA.drawSprite(ctx, s, DA.ix(b, alpha), DA.iy(b, alpha), k, k, Math.atan2(b.vy, b.vx) || 0.001);
  };

  Art.gem = (ctx, p, alpha, time) => { // alitaptap (fireflies)
    const color = p.value >= 10 ? P.gold : p.value >= 3 ? '#5cc4ff' : P.xp;
    const r = p.value >= 10 ? 13 : p.value >= 3 ? 10 : 7.5;
    const s = DA.sprite('alitaptap' + color, r * 4 + 16, (g) => {
      DA.glow(g, 0, r * 0.3, r * 2, color, 1);
      both((d) => oval(g, d * r * 0.55, -r * 0.35, r * 0.62, r * 0.3, 'rgba(225,240,255,0.7)', d * -0.6));
      oval(g, 0, -r * 0.35, r * 0.3, r * 0.5, '#2b2230'); oval(g, 0, r * 0.4, r * 0.46, r * 0.62, color); oval(g, 0, r * 0.4, r * 0.22, r * 0.34, '#ffffff');
    });
    DA.drawSprite(ctx, s, DA.ix(p, alpha) + Math.cos(time * 3 + p.phase) * 2, DA.iy(p, alpha) + Math.sin(time * 5 + p.phase) * 3);
  };

  Art.pickup = (ctx, p, alpha, time) => {
    if (p.kind === 'gem') return Art.gem(ctx, p, alpha, time);
    const x = DA.ix(p, alpha), y = DA.iy(p, alpha) + Math.sin(time * 4) * 4;
    const color = p.kind === 'heart' ? P.hp : P.xp;
    DA.glow(ctx, x, y, 52 + Math.sin(time * 6) * 8, color, 0.8);
    ctx.save(); ctx.translate(x, y); ctx.scale(1.15, 1.15);
    Art.icon(ctx, p.kind, color);
    ctx.restore();
  };

  // Upgrade icons, drawn about 30 units wide around the origin.
  const cross = (g) => { g.fillRect(-3.2, -15, 6.4, 30); g.fillRect(-10, -7.5, 20, 6.4); };
  const ICONS = {
    damage(g) { // bawang
      g.beginPath(); g.moveTo(-2, -15); g.quadraticCurveTo(-3, -7, -12, 0); g.bezierCurveTo(-18, 14, 18, 14, 12, 0); g.quadraticCurveTo(3, -7, 3, -15); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.45)'; line(g, 1.8, 0, -7, -5, 2, -4, 9); line(g, 1.8, 0, -7, 5, 2, 4, 9);
    },
    rate(g) { for (const x of [-11, 0, 11]) line(g, 4.5, x - 4, -10, x + 4, 0, x - 4, 10); },
    multi(g) { shape(g, g.fillStyle, -11, -1, 11, -1, 14, 14, -14, 14); g.fillStyle = '#ffffff'; for (const [x, y] of [[-8, -7], [0, -8], [8, -7], [-4, -13], [5, -14]]) g.fillRect(x - 2.4, y - 2.4, 4.8, 4.8); },
    pierce(g) { g.save(); g.rotate(-0.75); shape(g, g.fillStyle, -4, -4, 13, -7, 19, 0, 13, 4, -4, 4); g.fillStyle = '#b07a3e'; g.fillRect(-17, -3.6, 13, 7.2); g.restore(); }, // itak
    crit(g) { g.lineWidth = 3; g.beginPath(); g.moveTo(0, -9); g.lineTo(13, 12); g.lineTo(-13, 12); g.closePath(); g.stroke(); circle(g, 0, 4, 3.6); g.fill(); line(g, 2, -7, -16, 0, -10, 7, -16); },
    speed(g) { g.save(); g.rotate(0.35); g.beginPath(); g.ellipse(0, 0, 8.5, 16, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.6)'; line(g, 3, -6, 2, 0, -9, 6, 2); g.restore(); },
    magnet(g) { g.lineWidth = 8; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-9, -13); g.lineTo(-9, 2); g.arc(0, 2, 9, Math.PI, 0, true); g.lineTo(9, -13); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(-13, -15, 8, 6); g.fillRect(5, -15, 8, 6); },
    hp(g) { g.beginPath(); g.arc(0, 0, 15, 0, Math.PI); g.closePath(); g.fill(); g.fillRect(-6, 13, 12, 3); g.strokeStyle = '#ffffff'; for (const x of [-7, 0, 7]) line(g, 2.4, x, -5, x + 2.5, -9, x, -13); },
    heart(g) { g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-24, -3, -11, -20, 0, -7); g.bezierCurveTo(11, -20, 24, -3, 0, 14); g.fill(); },
    regen(g) { g.fillRect(-3.5, -15, 7, 8); g.beginPath(); g.roundRect(-9, -7, 18, 22, 5); g.fill(); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(-1.8, -1, 3.6, 11); g.fillRect(-5.5, 2.7, 11, 3.6); },
    orbit(g) { cross(g); },
    nova(g) { g.beginPath(); g.moveTo(0, -16); g.bezierCurveTo(4, -8, 9, -4, 9, 2); g.arc(0, 2, 9, 0, Math.PI); g.bezierCurveTo(-9, -4, -4, -8, 0, -16); g.fill(); g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 11, 16, 5, 0, 0.1, Math.PI - 0.1); g.stroke(); },
    chain(g) { g.lineWidth = 6; g.beginPath(); g.moveTo(-14, 14); g.lineTo(-7, 6); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(-7, 6); g.bezierCurveTo(4, -8, -14, -14, -2, -15); g.bezierCurveTo(12, -16, 4, 6, 15, 2); g.stroke(); },
    skull(g) { circle(g, 0, -3, 11); g.fill(); g.fillRect(-6.5, 5, 13, 8); g.fillStyle = P.bg; circle(g, -4.3, -3, 3); g.fill(); circle(g, 4.3, -3, 3); g.fill(); g.fillRect(-1, 8, 2, 5); },
  };
  Art.icon = (ctx, id, color) => {
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineJoin = ctx.lineCap = 'round';
    ICONS[id](ctx);
    ctx.restore();
  };

  /** One circling krusipiho. */
  Art.saw = (ctx, x, y, time) => {
    const s = DA.sprite('krus', 84, (g) => {
      DA.glow(g, 0, 0, 40, '#ffe08a', 1);
      g.fillStyle = '#6b3f14'; g.save(); g.scale(1.35, 1.35); cross(g); g.restore();
      g.fillStyle = '#fff2c4'; g.scale(1.05, 1.05); cross(g);
    });
    DA.drawSprite(ctx, s, x, y, 1, 1, Math.sin(time * 9 + x * 0.02) * 0.3 || 0.001);
  };

  /** Buntot pagi: a whip crack through a list of points. */
  Art.lightning = (ctx, bolt, rng) => {
    const k = bolt.life / bolt.max;
    ctx.beginPath();
    bolt.pts.forEach((p, i) => {
      if (!i) return ctx.moveTo(p.x, p.y);
      const q = bolt.pts[i - 1], bow = (i % 2 ? 0.28 : -0.28) * (0.4 + k) + rng.range(-0.03, 0.03);
      ctx.quadraticCurveTo((p.x + q.x) / 2 - (p.y - q.y) * bow, (p.y + q.y) / 2 + (p.x - q.x) * bow, p.x, p.y);
    });
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = DA.rgba('#c79bff', k * 0.7); ctx.lineWidth = 14 * k; ctx.stroke();
    ctx.strokeStyle = DA.rgba('#ffffff', k); ctx.lineWidth = 5 * k; ctx.stroke();
  };

  // ---- The baryo ---------------------------------------------------------------
  // Scenery is flat and dark on purpose: nothing in the field blocks you.
  const SCENERY = {
    kubo(g) { // bahay kubo on stilts, one window lit
      const c = '#0a1424', d = '#101d33';
      for (const x of [-62, -22, 22, 62]) limb(g, c, 7, x, 40, x, 104);
      shape(g, d, -78, -18, 78, -18, 72, 48, -72, 48);
      g.strokeStyle = c; for (let x = -64; x <= 64; x += 16) line(g, 2, x, -16, x, 46);
      shape(g, c, -112, -10, -48, -92, 48, -92, 112, -10); g.strokeStyle = d; for (let x = -90; x <= 90; x += 18) line(g, 2, x * 0.5, -88, x, -14);
      DA.glow(g, 28, 14, 60, '#ffb04a', 0.8); g.fillStyle = '#ffc868'; g.fillRect(12, 0, 32, 28); limb(g, c, 4, 28, 0, 28, 28); limb(g, c, 4, 12, 14, 44, 14);
      limb(g, c, 5, -44, 48, -64, 104); limb(g, c, 5, -24, 48, -40, 104); for (const k of [0.25, 0.5, 0.75]) limb(g, c, 4, -44 - 20 * k, 48 + 56 * k, -24 - 16 * k, 48 + 56 * k);
    },
    niyog(g) {
      const c = '#0a1626'; g.strokeStyle = c; g.lineWidth = 13; g.beginPath(); g.moveTo(14, 130); g.quadraticCurveTo(-14, 40, 4, -56); g.stroke();
      for (const [dx, dy] of [[-96, 6], [-86, -44], [-40, -74], [30, -78], [82, -46], [100, 4], [-58, 40], [66, 38]]) {
        g.lineWidth = 6; g.beginPath(); g.moveTo(4, -56); g.quadraticCurveTo(4 + dx * 0.55, -70 + dy * 0.8, 4 + dx, -56 + dy); g.stroke();
        for (let i = 2; i <= 8; i++) { const k = i / 8, x = 4 + dx * k, y = -56 + dy * k - 16 * Math.sin(k * 3); line(g, 3.5, x, y, x + dx * 0.05, y + 24); }
      }
      for (const [x, y] of [[-5, -46], [12, -44], [4, -36]]) oval(g, x, y, 8, 9, '#152741');
    },
    balete(g) {
      const c = '#0a1424'; shape(g, c, -30, 128, -14, 10, 14, 10, 32, 128, 12, 112, 2, 130, -10, 112);
      for (const x of [-46, -30, 34, 48]) limb(g, c, 3, x, -10, x + 3, 74 - Math.abs(x) * 0.5);
      shag(g, 0, -48, 104, 72, c, 34, 0.1); shag(g, -30, -62, 50, 36, '#101f35', 20, 0.12); shag(g, 40, -44, 40, 28, '#101f35', 18, 0.12);
      both((s) => oval(g, 34 + s * 7, -46, 3, 3, '#ffcf4a')); // something is up there
    },
    lawa(g) { // a pond holding the full moon
      oval(g, 0, 0, 134, 62, '#16283f'); oval(g, 0, 2, 126, 55, '#0c1a31');
      DA.glow(g, 20, 0, 60, P.moon, 0.7); oval(g, 20, 0, 30, 15, P.moon);
      g.strokeStyle = 'rgba(12,26,49,0.8)'; line(g, 3, -14, 3, 30, 3); line(g, 3, 14, 9, 54, 9);
      g.strokeStyle = 'rgba(160,195,240,0.35)'; line(g, 2, -96, -8, -50, -8); line(g, 2, -70, 22, -30, 22);
      for (const [x, y] of [[-84, 16], [-62, 28], [88, -18]]) oval(g, x, y, 14, 6, '#2f5a3e');
    },
    kandila(g) { DA.glow(g, 0, 0, 70, '#ff9a3c', 0.5); for (const [x, h] of [[-16, 18], [0, 26], [15, 14]]) { g.fillStyle = '#d8cdb4'; g.fillRect(x - 4, 20 - h, 8, h); oval(g, x, 14 - h, 3.5, 7, '#ffd76a'); } },
  };
  const scenery = (kind) => DA.sprite('tanawin-' + kind, 300, (g) => { g.lineCap = g.lineJoin = 'round'; SCENERY[kind](g); });
  const props = [], inside = new DA.RNG('baryo'), kinds = ['kubo', 'niyog', 'lawa', 'balete', 'kandila', 'niyog'];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (i !== 2 || j !== 2) props.push({ kind: kinds[(i * 2 + j * 3 + (i * j) % 2) % 6], x: 192 + i * 384 + inside.range(-80, 80), y: 192 + j * 384 + inside.range(-80, 80), k: inside.range(0.85, 1.15) });
  props.push({ kind: 'lawa', x: A.w / 2 + 150, y: A.h / 2 + 200, k: 0.9 }, { kind: 'kubo', x: A.w / 2 - 170, y: A.h / 2 - 230, k: 1 });
  for (let x = 0; x <= A.w; x += 240) props.push({ kind: x % 480 ? 'niyog' : 'kubo', x, y: -100, k: 1.2 }, { kind: x % 480 ? 'kubo' : 'balete', x, y: A.h + 170, k: 1.2 });
  for (let y = 180; y < A.h; y += 250) props.push({ kind: 'niyog', x: -130, y, k: 1.2 }, { kind: 'balete', x: A.w + 140, y, k: 1.2 });

  Art.ground = (ctx, rect, grid, p, heat, time) => {
    // Seen from straight above there is no horizon: a scene here changes the ground, the light and the weather.
    const tanawin = DA.scenery.draw(ctx, C.scene, { rect, foot: -42000, t: time });
    const tile = DA.sprite('damuhan', 240, (g) => { // moonlit grass
      const r = new DA.RNG('damo');
      g.fillStyle = '#0d1c2a'; g.fillRect(-120, -120, 240, 240);
      for (let i = 0; i < 260; i++) { g.strokeStyle = r.pick(['#142a34', '#112534', '#18323a', '#0a1622']); const x = r.range(-112, 112), y = r.range(-108, 112); line(g, 2, x, y, x + r.range(-3, 3), y - r.range(3, 9)); }
    });
    if (!tanawin) for (let y = Math.floor(rect.y / 240) * 240; y < rect.y + rect.h; y += 240) for (let x = Math.floor(rect.x / 240) * 240; x < rect.x + rect.w; x += 240) ctx.drawImage(tile.canvas, x, y, 241, 241);
    DA.glow(ctx, p.x, p.y, 620, heat > 0.5 ? '#8a1c1c' : '#2f4f86', 0.55);
    for (const o of props) if (o.x > rect.x - 170 && o.x < rect.x + rect.w + 170 && o.y > rect.y - 170 && o.y < rect.y + rect.h + 170) DA.drawSprite(ctx, scenery(o.kind), o.x, o.y, o.k);
    // Grass tufts sit on the engine's warp grid, so blasts and footsteps ripple through them.
    const c = grid.cell, x0 = Math.max(0, Math.floor(rect.x / c)), x1 = Math.min(grid.cols - 1, Math.ceil((rect.x + rect.w) / c)), y0 = Math.max(0, Math.floor(rect.y / c)), y1 = Math.min(grid.rows - 1, Math.ceil((rect.y + rect.h) / c));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const h = (i * 73 + j * 151 + i * j * 7) % 11;
      if (h > 6) continue;
      const k = j * grid.cols + i, ox = grid.ox[k], oy = grid.oy[k];
      const lit = Math.abs(ox) + Math.abs(oy) > 5 ? 1 : 0;
      ctx.drawImage(tuft(h % 3, lit).canvas, i * c + ox + h * 5 - 34, j * c + oy + ((h * 17) % 30) - 34, 40, 40);
    }
    if (heat > 0) { ctx.fillStyle = DA.rgba('#a01010', heat * (0.2 + 0.05 * Math.sin(time * 5))); ctx.fillRect(rect.x, rect.y, rect.w, rect.h); } // pulang buwan
    fence(ctx, rect);
  };
  const tuft = (v, lit) => DA.sprite('damo' + v + lit, 40, (g) => {
    g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { g.strokeStyle = lit ? ['#7fd0a0', '#a4ecc0'][i % 2] : ['#24504a', '#2f6455'][i % 2]; line(g, 2.6, (i - 2) * 3, 12, (i - 2) * 5, 2 - ((i + v) % 3) * 4); }
    if (v === 2) { oval(g, 5, -8, 3.4, 3.4, lit ? '#ffffff' : '#c3cfe6'); oval(g, 5, -8, 1.3, 1.3, '#e8c04a'); }
  });
  /** Bamboo fence: the edge of the field. */
  const fence = (ctx, rect) => {
    const post = DA.sprite('kawayan', 76, (g) => { g.fillStyle = '#d2b66a'; g.fillRect(-6, -32, 12, 64); g.fillStyle = '#8c7232'; g.fillRect(2, -32, 4, 64); for (const y of [-14, 8]) g.fillRect(-7, y, 14, 3); });
    const see = (x, y) => x > rect.x - 60 && x < rect.x + rect.w + 60 && y > rect.y - 60 && y < rect.y + rect.h + 60;
    ctx.lineCap = 'butt';
    for (const [w, c, o] of [[13, '#6b5626', 0], [5, '#c4a75c', -3]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.strokeRect(-8 + o, -8 + o, A.w + 16, A.h + 16); }
    for (let q = 0; q <= A.w; q += 60) for (const [x, y] of [[q, -14], [q, A.h + 6], [-8, q], [A.w + 8, q]]) if (see(x, y)) DA.drawSprite(ctx, post, x, y);
  };
  /** Low mist drifting over everything. */
  Art.fog = (ctx, rect, time) => {
    for (let i = 0; i < 3; i++) {
      const x = rect.x + ((time * (14 + i * 7) + i * 520) % (rect.w + 700)) - 350;
      DA.glow(ctx, x, rect.y + rect.h * (0.25 + i * 0.27), 300, '#7f9cc8', 0.13);
    }
  };

  /** Title backdrop: the village under a full moon. */
  Art.baryo = (ctx, view, time) => {
    const { w, h } = view, m = Math.min(w * 0.3, h * 0.24), mx = w * 0.5, my = h * 0.24, gy = h * 0.82;
    const sky = DA.sprite('langit', 64, (g) => { const v = g.createLinearGradient(0, -32, 0, 32); v.addColorStop(0, '#050914'); v.addColorStop(0.6, '#152a4c'); v.addColorStop(1, '#31507c'); g.fillStyle = v; g.fillRect(-32, -32, 64, 64); });
    ctx.drawImage(sky.canvas, 0, 0, w, h);
    const r = new DA.RNG(4);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 60; i++) ctx.fillRect(r.next() * w, r.next() * h * 0.6, 2.5, 2.5);
    DA.glow(ctx, mx, my, m * 2.4, '#cfe0ff', 0.7);
    const moon = DA.sprite('buwan', 260, (g) => { oval(g, 0, 0, 128, 128, P.moon); for (const [x, y, q] of [[-44, -30, 26], [32, -56, 16], [50, 26, 30], [-20, 48, 20], [-72, 26, 12]]) oval(g, x, y, q, q * 0.9, '#e6d6a4'); });
    DA.drawSprite(ctx, moon, mx, my, m / 130);
    const bat = figure('silweta', 90, '#000000', (g) => { g.scale(24, 24); SHAPES.runner(g); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#0a1020'; g.fillRect(-9, -9, 18, 18); });
    DA.drawSprite(ctx, bat, mx + Math.sin(time * 0.6) * m * 1.5, my + Math.sin(time * 1.3) * 30 - m * 0.4, 1 + 0.2 * Math.sin(time * 16), 1, 0.001);
    for (let i = 0; i < 4; i++) DA.glow(ctx, ((time * 16 + i * w * 0.4) % (w * 1.7)) - w * 0.3, my + (i - 1) * 46, 210, '#9ab4dc', 0.24);
    const n = Math.ceil(w / 170);
    ['niyog', 'kubo', 'balete', 'kubo'].forEach((kind, q) => { for (let i = q; i <= n + 3; i += 4) DA.drawSprite(ctx, scenery(kind), (i - 0.7) * 170, gy - 112 - (q % 2) * 6, 1.15); });
    ctx.fillStyle = '#0a1522'; ctx.fillRect(0, gy, w, h - gy);
    for (let x = 0; x < w; x += 34) ctx.drawImage(tuft(x % 3, 0).canvas, x, gy - 26, 40, 40);
  };
})(window.DA, window.SA);
