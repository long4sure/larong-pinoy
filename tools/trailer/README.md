# Trailer

An animated 9:16 trailer drawn in code. A config file holds the script, the pictures and the voice slots.
The gameplay in it is real: each game's own bot plays a seeded run inside the trailer, so nothing is filmed beforehand.

- Watch it: open `tools/trailer/index.html` and click. Click or Space pauses.
- Save it: in `tools`, run `node record.js --trailer trailer-config`. It writes `demo/tara-laro-trailer.mp4`
  (1080x1920, 30 fps, with music and effects).

It works without a voice. The Tagalog lines are always on screen as subtitles.

## Add your voice

1. Record each line below as its own file. WAV, mono, 48 kHz, 16-bit is best; MP3, M4A and OGG also work.
2. Save them in `tools/trailer/voice/brand/` with exactly these names:

| File | Beat starts | Time to speak | Say |
| --- | --- | --- | --- |
| `01-hook.wav` | 0:00 | 5.5 s | Uy! Naaalala mo pa ba ang mga laro natin sa kanto? |
| `02-tara-laro.wav` | 0:06 | 5.5 s | Tara Laro! Mga laro ng bata, araw-araw! |
| `03-lusot.wav` | 0:12 | 9.5 s | Sa Patintero, lusot kung lusot! *(pause)* Sa Taguan, hanapin mo silang lahat! |
| `04-talon.wav` | 0:22 | 9.5 s | Luksong Baka: talon, tulak, lampas! *(pause)* Chinese Garter: pataas nang pataas! |
| `05-galing.wav` | 0:32 | 9.5 s | Sipa: bawal bumagsak! *(pause)* Holen: asinta, pitik, klak! |
| `06-marami.wav` | 0:42 | 5.5 s | At marami pang iba! Labing-apat na laro na! |
| `07-tatlong-minuto.wav` | 0:48 | 7.5 s | Pero teka... can you survive three minutes? |
| `08-follow.wav` | 0:56 | 7.5 s | Follow Tara Laro para sa araw-araw na laro! |

3. Run `node record.js --trailer trailer-config` again. It lists every recording it found.

- In beats 03, 04 and 05 the picture changes to the second game 5 seconds in. Start the second sentence about
  4.7 seconds into the recording.
- The voice starts 0.3 seconds after its beat, so trim silence from the start of the file.
- Loudness is evened out for you, and the music and game sounds dip while you speak.
- You can record only some beats. If a recording is too long, its beat grows by 2 seconds at a time until it fits.
- To hear the voice in the browser too, or to use another file name, set that beat's `audioFile` in the config, for example
  `audioFile: 'voice/brand/01-hook.wav'` (the path starts from this folder).
- Git does not ignore the recordings, so they go online if you push them. To keep them private, add
  `/tools/trailer/voice/` to `.gitignore`.

## Make a trailer for one game

1. Copy `trailer-config.js` to `trailer-sipa.js` in this folder.
2. Change `title`, `out` (the MP4's name) and `voiceFolder` (for example `voice/sipa`), then the beats.
3. Watch it at `index.html?config=trailer-sipa`, and save it with `node record.js --trailer trailer-sipa`.

Each beat can use any of these:

| Field | What it does |
| --- | --- |
| `id`, `seconds` | Name of the beat (and of its voice file), and how long it lasts. Use multiples of 2 to stay on the music |
| `music` | `simula` (light), `sabay` (groove), `todo` (everything) or `kaba` (tense) |
| `into` | How the beat arrives: `wipe`, `zoom` or `cut` |
| `backdrop` | A place, `{ setting, time, props, signs }` as in the games' `scene`, or two colours for the sunburst |
| `title`, `logo`, `tagline`, `buttons` | Big words, the Tara Laro logo, the red strip, the buttons at the end |
| `kids` | The barkada: `takbo` runs in, `talon` jumps in, `saya` cheers along |
| `shots` | Gameplay in a frame, one after another: `{ at, title, colors, clip }` |
| `grid` | Up to eight small clips at once |
| `full`, `orasan` | One clip over the whole screen, and a big clock that turns gold at that many seconds |
| `sounds` | Extra effects from `engine/sfx.js`: `[[0, 'fanfare']]` |
| `narration` | The subtitle: one line, or `[[0, 'first line'], [5, 'second line']]` |
| `audioFile` | The voice recording, or `null` |

A clip is `{ game, seed, from, focus, zoom }`: the folder name in `games/`, the run, the second to start at, the height to
centre on (0 is the top, 1280 the bottom) and how close. To find a good moment, watch
`games/sipa/index.html?bot=1&seed=sim8&aspect=9:16` and note the time on the clock. The clip shows the same run.
If you change a game's rules later, its runs change too, so check the clips again.

## Files

`trailer-config.js` script and settings, `trailer.js` timeline and sound cues, `look.js` drawing, `music.js` the tune,
`footage.js` gameplay clips, `voice.js` finds recordings for the recorder, `voice/` your recordings.
