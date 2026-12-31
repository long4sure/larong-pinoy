/* tools/trailer/footage.js - real gameplay inside the trailer.
 *
 * Nothing is filmed beforehand. The game's own files are loaded and its bot plays a seeded run on a small
 * canvas, so a clip is the same every time and always shows the game as it is now. Game files are only read. */
(function (DA) {
  'use strict';
  const T = (DA.trailer = DA.trailer || {});
  const GAMES = new URL('../../games/', document.currentScript.src).href;
  const EXTRA = { holen: ['physics'] }; // files besides the usual ones, loaded after config.js

  const script = (T.script = (src) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error('Cannot load ' + src));
    document.head.appendChild(s);
  }));
  const loaded = {};
  /** Loads a game once and gives its namespace (window.SP for Sipa, and so on). */
  T.loadGame = (id) => (loaded[id] = loaded[id] || (async () => {
    const before = new Set(Object.keys(window)), at = GAMES + id + '/';
    await script(at + 'config.js');
    const name = Object.keys(window).find((k) => !before.has(k) && window[k] && window[k].CONFIG);
    if (!name) throw new Error('No game found in games/' + id);
    for (const f of [...(EXTRA[id] || []), 'art', 'bot', 'hud', 'play', 'screens']) await script(at + f + '.js');
    return window[name];
  })());

  const quiet = new DA.SFX(new DA.Audio({ enabled: false }));
  const input = { stick: { active: false, x: 0, y: 0 }, pointer: {}, keys: new Set(), pressed: () => false, down: () => false, axis: () => ({ x: 0, y: 0 }) };

  T.Clip = class Clip {
    /** o: { game, seed, from (seconds into the run), focus (height shown in the middle, 0-1280), zoom } */
    constructor(o, ns, sfx) {
      Object.assign(this, { o, ns, sfx });
      const noMusic = Object.assign(Object.create(DA.Audio.prototype), { enabled: false, last: {}, playMusic() {}, update() {} });
      this.app = { view: { w: 720, h: 1280, scale: 1 }, portrait: true, manual: true, params: new URLSearchParams('bot=1'), seed: o.seed, audio: noMusic, input, sfx: quiet };
      this.app.scenes = new DA.SceneManager(this.app);
      this.play = new ns.PlayScene({ bot: true, seed: o.seed });
      this.as(quiet, () => this.app.scenes.replace(this.play));
    }
    /** Runs fn with this clip's sounds, and keeps games that use the same picture names apart. */
    as(sfx, fn) {
      const was = DA.sfx, sprite = DA.sprite, id = this.o.game + '/';
      DA.sfx = sfx; DA.sprite = (key, ...rest) => sprite(id + key, ...rest);
      try { return fn(); } finally { DA.sfx = was; DA.sprite = sprite; }
    }
    step(sound) { this.as(sound ? this.sfx : quiet, () => this.app.scenes.update(1 / 60)); }
    /** Plays silently up to `from`, a slice at a time. True when it is there. */
    seek(steps = 1200) {
      while (steps-- > 0 && this.play.t < this.o.from) {
        if (this.play.dead) throw new Error(`${this.o.game}: the bot lost at ${this.play.t.toFixed(0)}s with seed "${this.o.seed}", before from: ${this.o.from}`);
        this.step(false);
      }
      return this.play.t >= this.o.from;
    }
    /** Draws the part of the game that fills w x h, centred on `focus`. */
    draw(ctx, x, y, w, h, res) {
      const z = this.o.zoom || 1, vw = 720 / z, vh = Math.min(1280, (vw * h) / w), top = DA.clamp((this.o.focus || 640) - vh / 2, 0, 1280 - vh);
      const scale = Math.max(0.2, Math.min(2, Math.ceil(((w * res) / vw) * 20) / 20)), c = (this.canvas = this.canvas || document.createElement('canvas'));
      if (c.width !== Math.round(720 * scale)) { c.width = Math.round(720 * scale); c.height = Math.round(1280 * scale); this.g = c.getContext('2d', { alpha: false }); }
      const g = this.g;
      this.app.view.scale = scale;
      g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#05030f'; g.fillRect(0, 0, 720, 1280);
      this.as(quiet, () => this.app.scenes.render(g, 1));
      ctx.drawImage(c, ((720 - vw) / 2) * scale, top * scale, vw * scale, vh * scale, x, y, w, h);
    }
  };
})(window.DA);
