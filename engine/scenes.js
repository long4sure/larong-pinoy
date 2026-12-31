/* engine/scenes.js - scene stack (title, playing, level-up, pause, game over).
 * A scene is any object with optional: enter(app), exit(), update(dt),
 * render(ctx, alpha), onBlur(), and the flag updateBelow (keep the scene
 * underneath running - used by game over so the world stays alive behind it). */
(function (DA) {
  'use strict';
  DA.SceneManager = class SceneManager {
    constructor(app) { this.app = app; this.stack = []; }
    get top() { return this.stack[this.stack.length - 1]; }
    push(scene) { this.stack.push(scene); if (scene.enter) scene.enter(this.app); }
    pop() { const s = this.stack.pop(); if (s && s.exit) s.exit(); }
    replace(scene) { while (this.stack.length) this.pop(); this.push(scene); }
    update(dt) {
      const active = [];
      for (let i = this.stack.length - 1; i >= 0; i--) {
        active.push(this.stack[i]);
        if (!this.stack[i].updateBelow) break;
      }
      for (const s of active) if (this.stack.includes(s) && s.update) s.update(dt);
    }
    render(ctx, alpha) { for (const s of this.stack) if (s.render) s.render(ctx, alpha); }
    blur() { if (this.top && this.top.onBlur) this.top.onBlur(); }
  };
})(window.DA);
