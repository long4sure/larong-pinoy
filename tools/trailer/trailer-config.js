/* tools/trailer/trailer-config.js - the BRAND trailer: script, pictures and voice slots.
 * To make another trailer, copy this file and change what is inside. README.md explains every field.
 *
 * The music runs at 120 beats per minute, so 2 seconds = one bar. Keep `seconds` a multiple of 2 and every cut lands on the beat. */
window.TRAILER = {
  title: 'Tara Laro',
  out: 'tara-laro-trailer', // the MP4's name in demo/
  voiceFolder: 'voice/brand', // recordings go here, named after each beat's id: voice/brand/01-hook.wav
  beats: [
    {
      id: '01-hook', seconds: 6, music: 'simula', into: 'cut',
      backdrop: { setting: 'kanto', time: 'hapon', props: ['fishball', 'jeepney'], signs: ['aling-nena', 'kilig', 'load'] },
      title: ['NAAALALA', 'MO PA?'],
      kids: 'takbo',
      narration: 'Uy! Naaalala mo pa ba ang mga laro natin sa kanto?',
      audioFile: null, // or 'voice/brand/01-hook.wav'
    },
    {
      id: '02-tara-laro', seconds: 6, music: 'todo', into: 'wipe',
      backdrop: ['#18a7e8', '#45bdf2'],
      logo: true, tagline: 'MGA LARO NG BATA, ARAW-ARAW!',
      kids: 'talon',
      sounds: [[0, 'fanfare']],
      narration: 'Tara Laro! Mga laro ng bata, araw-araw!',
      audioFile: null,
    },
    {
      id: '03-lusot', seconds: 10, music: 'sabay', into: 'wipe',
      shots: [
        { at: 0, title: 'PATINTERO', colors: ['#ff8c1a', '#ffb400'], clip: { game: 'patintero', seed: 'sim11', from: 60.5, focus: 720 } },
        { at: 5, title: 'TAGUAN', colors: ['#4b3fb8', '#5d50d0'], clip: { game: 'taguan', seed: 'sim11', from: 103, focus: 690 } },
      ],
      kids: 'saya',
      narration: [[0, 'Sa Patintero, lusot kung lusot!'], [5, 'Sa Taguan, hanapin mo silang lahat!']],
      audioFile: null,
    },
    {
      id: '04-talon', seconds: 10, music: 'todo', into: 'wipe',
      shots: [
        { at: 0, title: 'LUKSONG BAKA', colors: ['#18a7e8', '#45bdf2'], clip: { game: 'luksong-baka', seed: 'sim8', from: 91, focus: 640 } },
        { at: 5, title: 'CHINESE GARTER', colors: ['#ff5fa2', '#ff82b8'], clip: { game: 'chinese-garter', seed: 'sim8', from: 100, focus: 700 } },
      ],
      kids: 'saya',
      narration: [[0, 'Luksong Baka: talon, tulak, lampas!'], [5, 'Chinese Garter: pataas nang pataas!']],
      audioFile: null,
    },
    {
      id: '05-galing', seconds: 10, music: 'sabay', into: 'wipe',
      shots: [
        { at: 0, title: 'SIPA', colors: ['#e3262e', '#f0474e'], clip: { game: 'sipa', seed: 'sim8', from: 102, focus: 700 } },
        { at: 5, title: 'HOLEN', colors: ['#0f9a4b', '#22b562'], clip: { game: 'holen', seed: 'sim1', from: 74, focus: 785 } },
      ],
      kids: 'saya',
      narration: [[0, 'Sipa: bawal bumagsak!'], [5, 'Holen: asinta, pitik, klak!']],
      audioFile: null,
    },
    {
      id: '06-marami', seconds: 6, music: 'todo', into: 'zoom',
      backdrop: 'araw',
      title: ['14 NA LARO!'],
      grid: [
        { game: 'tumba-lata', seed: 'sim1', from: 44, focus: 560 },
        { game: 'piko', seed: 'sim1', from: 96, focus: 560 },
        { game: 'luksong-tinik', seed: 'sim1', from: 45, focus: 760 },
        { game: 'agawan-base', seed: 'sim1', from: 72, focus: 420 },
        { game: 'jeepney-rush', seed: 'sim4', from: 58, focus: 800 },
        { game: 'sari-sari', seed: 'sim4', from: 38, focus: 640 },
        { game: 'neon-dash', seed: 'sim1', from: 43, focus: 800 },
        { label: ['TARA,', 'LARO!'] },
      ],
      kids: 'saya',
      narration: 'At marami pang iba! Labing-apat na laro na!',
      audioFile: null,
    },
    {
      id: '07-tatlong-minuto', seconds: 8, music: 'kaba', into: 'zoom',
      full: { game: 'survivor-arena', seed: 'sim1', from: 174.5, focus: 640, zoom: 1.25 },
      orasan: 180, // big clock that follows the game's own time and turns gold here
      title: ['KAYA MO BA?'],
      narration: 'Pero teka... can you survive three minutes?',
      audioFile: null,
    },
    {
      id: '08-follow', seconds: 8, music: 'todo', into: 'wipe',
      backdrop: { setting: 'plaza', time: 'tanghali', props: ['jeepney', 'taho'], signs: [] },
      logo: true,
      buttons: ['FOLLOW', 'SUBSCRIBE'],
      kids: 'talon',
      sounds: [[0, 'levelup']],
      narration: 'Follow Tara Laro para sa araw-araw na laro! 🎮',
      audioFile: null,
    },
  ],
};
