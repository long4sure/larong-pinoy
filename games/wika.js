/* games/wika.js - menu and result words shared by every Tara Laro game, so they
 * all speak the same Tagalog. Change a label here and it changes everywhere.
 * Loaded after the engine and before each game's own files. */
(function (DA) {
  'use strict';
  const W = (DA.wika = {
    play: 'LARO NA!', bot: 'PANOORIN ANG BOT',
    reelOn: 'REEL 9:16: BUKAS', reelOff: 'REEL 9:16: SARADO',
    soundOn: 'TUNOG: BUKAS', soundOff: 'TUNOG: PATAY',
    paused: 'NAKAHINTO', resume: 'ITULOY', restart: 'ULITIN', title: 'BUMALIK SA SIMULA',
    best: 'REKORD', newBest: 'BAGONG REKORD!',
    score: 'PUNTOS', time: 'ORAS', bestCombo: 'PINAKAMATAAS NA COMBO', near: 'LUSOT',
  });

  /** The same three menus in every game, with the same sounds. Each argument is what the button does. */
  W.titleMenu = (app, color, start) => new DA.Menu([
    { label: W.play, run: () => start(false) },
    { label: W.bot, key: 'KeyB', run: () => start(true) },
    { label: () => (app.aspect ? W.reelOn : W.reelOff), run: () => app.toggleReelFrame() },
    { label: () => (app.audio.muted ? W.soundOff : W.soundOn), run: () => app.audio.toggleMute() },
  ], color);
  W.pauseMenu = (app, color, restart, title) => {
    DA.sfx.pause();
    return new DA.Menu([
      { label: W.resume, key: 'KeyP', sound: 'resume', run: () => app.scenes.pop() },
      { label: W.restart, key: 'KeyR', sound: 'restart', run: restart },
      { label: W.title, run: title },
    ], color);
  };
  W.overMenu = (color, restart, title) => {
    DA.sfx.over(); // the result screen just opened
    return new DA.Menu([
      { label: W.restart, key: 'KeyR', sound: 'restart', run: restart },
      { label: W.title, key: 'Escape', run: title },
    ], color);
  };
})(window.DA);
