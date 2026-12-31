/* neon-dash/bot.js - plays the demo run. It uses the same three moves as a
 * person, notices each row only after the previous one, and reacts late. */
(function (DA, ND) {
  'use strict';
  const C = ND.CONFIG, B = C.bot;
  ND.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG('bot' + seed); this.row = null; }
    /** Returns {steer: -1|0|1, jump, slide} like a key press. */
    act(play) {
      const out = { steer: 0, jump: false, slide: false }, r = this.rng, p = play.player;
      const row = play.nextRow();
      if (!row) return out;
      if (row !== this.row) {
        this.row = row;
        this.wake = play.t + r.range(...B.reaction) + (r.chance(B.lapse(play.t)) ? B.lapseTime : 0);
        this.slack = r.range(...B.slack);
        this.lane = row.safe; // follow the orbs: always an open or passable lane
        const cell = row.cells[this.lane];
        this.move = cell === '-' ? 'jump' : cell === '=' ? 'slide' : null;
        this.moveAt = this.move ? r.range(...B[this.move + 'At']) : 0;
      }
      if (play.t < this.wake) return out;
      const eta = (row.d - play.dist) / play.speedNow;
      const lanes = Math.abs(this.lane - p.lane);
      if (lanes && eta < lanes * C.player.laneTime + this.slack) out.steer = Math.sign(this.lane - p.lane);
      if (this.move && eta < this.moveAt) { out[this.move] = true; this.move = null; }
      return out;
    }
  };
})(window.DA, window.ND);
