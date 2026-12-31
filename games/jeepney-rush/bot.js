/* jeepney-rush/bot.js - drives the demo run with the same keys a person has.
 * It notices each row only after the last one, and reacts late on purpose. */
(function (DA, JR) {
  'use strict';
  const C = JR.CONFIG, B = C.bot;
  JR.Bot = class Bot {
    constructor(seed) { this.rng = new DA.RNG('bot' + seed); this.row = null; }
    /** Returns {steer: -1|0|1, hop, brake}. */
    act(play) {
      const out = { steer: 0, hop: false, brake: false }, r = this.rng, p = play.player, row = play.nextRow();
      if (!row) return out;
      if (row !== this.row) {
        this.row = row;
        this.wake = play.t + r.range(...B.reaction) + (r.chance(B.lapse(play.t)) ? B.lapseTime : 0);
        this.slack = r.range(...B.slack);
        this.hop = row.cells[row.safe] !== '.';
        this.hopAt = r.range(...B.hopAt);
        this.canBrake = r.chance(B.brakeSkill);
      }
      if (play.t < this.wake) return out;
      const eta = (row.d - play.dist) / play.speedNow, lanes = Math.abs(row.safe - p.lane);
      const need = Math.max(lanes, Math.abs(p.x - JR.laneX(row.safe)) / C.road.laneW) * C.player.laneTime;
      if (lanes && eta < need + this.slack) out.steer = Math.sign(row.safe - p.lane);
      if (this.canBrake && need > 0 && eta < need + 0.04) out.brake = true;
      if (this.hop && eta < this.hopAt) { out.hop = true; this.hop = false; }
      return out;
    }
  };
})(window.DA, window.JR);
