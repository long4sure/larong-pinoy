/* engine/app.js - wires canvas, loop, input, audio and scenes together.
 *
 *   const app = new DA.App({ canvas, title: 'My Game' });
 *   app.start(new TitleScene());
 *
 * URL options every game gets for free:
 *   ?bot=1        ask the game to play itself      (app.params.get('bot'))
 *   ?seed=abc     repeatable run                   (app.seed)
 *   ?aspect=9:16  letterbox to a reel-shaped frame (key V toggles it)
 *   ?manual=1     no realtime clock; tools step frames through window.__arcade */
(function (DA) {
  'use strict';
  DA.App = class App {
    /** minSide: the shorter screen side is always this many view units. */
    constructor({ canvas, minSide = 720, background = '#05030f' }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.minSide = minSide;
      this.background = background;
      this.params = new URLSearchParams(location.search);
      this.manual = this.params.get('manual') === '1';
      this.seed = this.params.get('seed');
      this.aspect = this._parseAspect(this.params.get('aspect'));
      this.view = { w: 1280, h: 720, scale: 1 };
      this.audio = new DA.Audio({ enabled: !this.manual });
      this.sfx = DA.sfx = new DA.SFX(this.audio); // one per page; games call DA.sfx.coin() and so on
      this.scenes = new DA.SceneManager(this);
      this.input = new DA.Input(canvas, (cx, cy) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((cx - r.left) / r.width) * this.view.w, y: ((cy - r.top) / r.height) * this.view.h };
      });
      this.input.onFirstGesture = () => this.audio.unlock();
      this.loop = new DA.Loop({ update: (dt) => this._update(dt), render: (a) => this._render(a) });
      addEventListener('resize', () => this.resize());
      addEventListener('blur', () => this.scenes.blur());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.scenes.blur(); });
      this.resize();
      window.__arcade = this; // hook for the recorder and tests
    }
    _parseAspect(s) {
      const m = /^(\d+):(\d+)$/.exec(s || '');
      return m ? Number(m[1]) / Number(m[2]) : 0;
    }
    resize() {
      let w = innerWidth, h = innerHeight;
      if (this.aspect) { if (w / h > this.aspect) w = h * this.aspect; else h = w / this.aspect; }
      // Cap the backing store so 4K / high-DPI screens stay at 60fps.
      let dpr = Math.min(devicePixelRatio || 1, 2);
      dpr *= Math.min(1, Math.sqrt(2.8e6 / (w * h * dpr * dpr)));
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.canvas.width = Math.max(1, Math.round(w * dpr));
      this.canvas.height = Math.max(1, Math.round(h * dpr));
      this.view.scale = Math.min(this.canvas.width, this.canvas.height) / this.minSide;
      this.view.w = this.canvas.width / this.view.scale;
      this.view.h = this.canvas.height / this.view.scale;
    }
    get portrait() { return this.view.h > this.view.w; }
    toggleReelFrame() { this.aspect = this.aspect ? 0 : 9 / 16; this.resize(); }
    _update(dt) {
      if (this.input.pressed('KeyM')) this.audio.toggleMute();
      if (this.input.pressed('KeyV')) this.toggleReelFrame();
      this.scenes.update(dt);
      this.input.endStep();
    }
    _render(alpha) {
      const { ctx, view } = this;
      ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = this.background;
      ctx.fillRect(0, 0, view.w, view.h);
      this.scenes.render(ctx, alpha);
    }
    start(scene) {
      this.scenes.replace(scene);
      if (this.manual) this._render(1); else this.loop.start();
    }
    /** Manual mode: advance n fixed steps (60 per game second) and draw. */
    step(n = 1, draw = true) { this.loop.advance(n); if (draw) this._render(1); }
  };
})(window.DA);
