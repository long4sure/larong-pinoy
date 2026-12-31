/* engine/sfx-config.js - TUNE THE SOUND HERE. Used by every game.
 * 1 = as designed, 0.5 = half as loud, 0 = off. Save, then reload the game.
 * To hear one sound: open a game, click once, then type DA.sfx.coin() in the browser console. */
(function (DA) {
  'use strict';
  DA.sfxConfig = {
    master: 1,      // all sound effects together
    music: 0.7,     // the background tune (a little lower, so the effects stand out)
    voice: 1,       // recorded callouts (see `voices` at the bottom)
    maxVoices: 26,  // busiest moment: beyond this, small sounds are skipped
    duck: 0.05,     // how much quieter each small sound gets per sound already playing

    volumes: {
      // Menus, the same in all games
      move: 1, select: 1, pause: 1, resume: 1, restart: 1, over: 1,
      // Good news
      near: 1, coin: 1, chaching: 1, xp: 1, pickup: 1, heart: 1, grab: 1, combo: 1, life: 1,
      success: 1, levelup: 1, agaw: 1, kita: 1, fanfare: 1, milestone: 1,
      // Bad news
      tag: 1, hurt: 1, crash: 1, fail: 1, wrong: 1, buzzer: 1, alert: 1, rush: 1, siren: 1, delikado: 1, sablay: 1, sabit: 1, takas: 1, kaba: 1,
      // Moving about
      step: 1, dash: 1, whoosh: 1, pass: 1, lunge: 1, jump: 1, land: 1, slide: 1, tuck: 1, kaluskos: 1, sipol: 1, miyaw: 1, charge: 1, ready: 1, brake: 1, engine: 1,
      // Hitting and throwing
      shot: 1, hit: 1, kill: 1, boom: 1, bossHit: 1, zap: 1, pulse: 1, throw: 1, tumble: 1, clink: 1, tulak: 1, lagapak: 1, pamato: 1, hop: 1, tapak: 1, sipa: 1, flick: 1, clack: 1, pok: 1, twang: 1, unat: 1, thud: 1, splash: 1,
      // Trompo: winding, the throw, the hum, wood on wood, the last ticks, toppling
      ikid: 1, itsa: 1, spin: 1, banga: 1, gewang: 1, tumba: 1,
      // Tindahan and street
      pop: 1, ask: 1, horn: 1, shutter: 1, raise: 1,
    },

    /* ==== TAGALOG VOICE CALLOUTS GO HERE ====================================================
     * The games already call sfx.voice('lusot') and so on at the right moments. Until there is
     * a recording nothing extra plays: you just hear the normal sound effect.
     * To add one: make a folder named `voices` next to `games`, put lusot.mp3 in it, and change
     * null to 'lusot.mp3' below. That is all; no game code needs to change. */
    voices: {
      lusot: null,   // near miss, every game; a cleared pattern (Chinese Garter), a clean vault (Luksong Baka)
      daplis: null,  // the closest near misses
      huli: null,    // "HULI KA!" - you are tagged (Patintero, Tumba Lata, Agawan Base)
      agaw: null,    // you touch their base (Agawan Base)
      tumba: null,   // the cans fall (Tumba Lata)
      sablay: null,  // you clip the tinik (Luksong Tinik), or knock nothing out (Holen)
      labas: null,   // a marble (Holen) or a top (Trompo) leaves the ring
      patay: null,   // your top stops spinning (Trompo)
      doble: null,   // two in one flick (Holen), two in a row (Trompo)
      triple: null,  // three (Holen, Trompo)
      nakita: null,    // you find someone (Taguan)
      nakatakas: null, // someone touches the base (Taguan)
      sakto: null,     // you tag them just before the base (Taguan)
      handa: null,     // "Aready na lahat?" as a round starts (Taguan)
      sabit: null,     // you are caught in the garter (Chinese Garter)
      tuhod: null, hita: null, baywang: null, dibdib: null, leeg: null, taaskamay: null, // the garter goes up to this level (Chinese Garter)
      ligtas: null,  // home safe (Tumba Lata, Agawan Base)
      para: null,    // a pasahero gets on (Jeepney Rush)
      pabili: null,  // a rush starts (Sari-sari Tindera)
      lebel: null,   // level up (Gabi ng Aswang)
      salo: null,    // a save just off the ground (Sipa)
      delikado: null, // the sipa is about to land (Sipa); you teeter on one foot (Piko) or on the chalk (Trompo)
      bagsak: null,  // it did (Sipa); you fall off the baka (Luksong Baka)
      lampas: null,  // a clean vault (Luksong Baka); home from the court (Piko)
      pasok: null, sayang: null, tapak: null, // the pamato is in, it is not, a foot on the line (Piko)
      langit: null, bahay: null, // the top of the court, a box of your own (Piko)
      nakayuko: null, kamay: null, baba: null, tayo: null, // the baka now stands like this (Luksong Baka)
      galing: null,  // every 50 kicks (Sipa)
      uwi: null,     // 3:00 reached
    },
  };
})(window.DA);
