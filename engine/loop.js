/* engine/loop.js - fixed-timestep game loop + time control (slow-mo, hit-stop). */
(function (DA) {
  'use strict';

  /** Calls update(step) at a fixed 60Hz and render(alpha) once per display frame. */
  DA.Loop = class Loop {
    constructor({ update, render, step = 1 / 60, maxSteps = 5 }) {
      Object.assign(this, { update, render, step, maxSteps });
      this.acc = 0;
      this.last = 0;
      this.running = false;
      this._tick = this._tick.bind(this);
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this._tick);
    }
    stop() { this.running = false; }
    _tick(now) {
      if (!this.running) return;
      requestAnimationFrame(this._tick);
      let dt = (now - this.last) / 1000;
      this.last = now;
      // Snap to exactly one step on ~60Hz displays: stops 0/2-step judder.
      if (Math.abs(dt - this.step) < 0.002) dt = this.step;
      this.acc += Math.min(dt, this.step * this.maxSteps); // clamp after a stall
      while (this.acc >= this.step - 1e-6) {
        this.update(this.step);
        this.acc -= this.step;
      }
      this.render(DA.clamp(this.acc / this.step, 0, 1));
    }
    /** Manual mode (recorder/tests): run n steps without touching the clock. */
    advance(n) { for (let i = 0; i < n; i++) this.update(this.step); }
  };

  /** Scales gameplay time without affecting UI time. */
  DA.TimeControl = class TimeControl {
    constructor() { this.freezeLeft = 0; this.slowLeft = 0; this.slowScale = 1; this.scale = 1; }
    /** Freeze for a few ms - gives heavy hits their "thunk". */
    hitstop(sec) { this.freezeLeft = Math.max(this.freezeLeft, sec); }
    slowmo(scale, sec) { this.slowScale = scale; this.slowLeft = sec; }
    /** Returns the scaled dt to use for gameplay this step. */
    advance(dt) {
      if (this.freezeLeft > 0) { this.freezeLeft -= dt; this.scale = 0; return 0; }
      const target = this.slowLeft > 0 ? this.slowScale : 1;
      this.slowLeft -= dt;
      if (this.scale === 0) this.scale = target;
      this.scale = DA.lerp(this.scale, target, DA.damp(10, dt));
      return dt * this.scale;
    }
  };
})(window.DA);
