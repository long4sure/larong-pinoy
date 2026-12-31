# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Sipa is now played at the plaza at dusk, Luksong Tinik among the rice fields in the morning, and Tumba Lata in an alley on a
  rainy night. Rules and balance are unchanged, and their demos are re-recorded in the new look.
- More compact launcher grid to fit more games on screen: a slimmer header, smaller cards and up to five in a row, so all
  the games fit a 1080p screen without scrolling. The description, controls and bot link moved behind a "?" on each card.
- Re-recorded the first eight demos with the games' music and sound effects. Bot footage, not stored in git.
- Rebranded the project from Daily Arcade to Tara Laro, with a new Tagalog launcher in jeepney-art colours and a
  hand-drawn cover for each game.
- Survivor Arena is now Gabi ng Aswang: Filipino folk horror under a full moon, with new creature, weapon, scenery
  and boss art. Rules and balance are unchanged.
- Neon Dash is now Harurot Habal: a habal-habal ride through the provincial night, with new road, traffic and
  roadside art. Rules and balance are unchanged.
- All the games share the same Tagalog menu, pause and result words (`games/wika.js`).
- The folders `games/survivor-arena` and `games/neon-dash` keep their names, so links and saved records still work.

### Added

- Trompo, the fifteenth game: wind the string, throw your top into the bilog, and ram the others out before your spin dies.
  Tops clack, wobble and topple; it has its own sounds (winding, throw, a hum that follows the spin, wood on wood) and is
  played at the plaza in the late afternoon.
- Animated trailer system in `tools/trailer/`: a timeline of beats in one config file, live gameplay clips, its own music,
  Tagalog subtitles, and a slot for a recorded voice in every beat. `record.js --trailer` saves it with sound.
- The 64-second Tara Laro brand trailer, ready for a voice-over.
- Pinoy food and drink props for the shared scenery: fishball and kwek-kwek cart, banana cue and turon stall, buko stand,
  halo-halo stand, mais cart, pandesal bike, and stacks of soda crates and beer cases. `tinda` picks what is sold at that hour.
- Parody signs, chosen with `signs` in a game's `scene` line: store boards, tarps, small wall signs and old election posters.
  Every name is invented, and the README has the rule for adding more.
- Luksong Baka, Piko and Tumba Lata use the new pack. Rules, balance and seeded runs are unchanged in all fourteen games, and
  the other eleven look the same as before.
- Piko: hopscotch, with sound from the start, set in the eskinita scene (morning, with a taho vendor and a cat passing). Toss
  the pamato into the box, then hop the chalk court and back on one foot and two. The target moves farther every turn, up to
  LANGIT. With "PASOK!", "LAMPAS!", slow-motion "DELIKADO!" teetering, a barkada that counts, confetti at LANGIT, a bahay of
  your own for clearing the whole court, and its own auto-play bot.
- Shared sounds `pamato` (a chip of tile on cement), `hop` (bare feet on chalk) and `tapak` (a foot on the line), and voice hooks
  for "PASOK!", "SAYANG!", "TAPAK!", "LANGIT!" and "BAHAY!". No recordings are included.
- Luksong Baka: Filipino leapfrog, with sound from the start and the first game set in the covered-court scene (noon, with a
  tricycle and a sorbetes cart passing). Leap at the mark, push off the baka's back, and clear a baka that rises from
  NAKAYUKO to TAYO. With "LAMPAS!", slow-motion "DAPLIS!", a barkada that counts every clear, confetti at TAYO, and its
  own auto-play bot.
- Shared sounds `tulak` (hands on a back, and push) and `lagapak` (two kids in a heap), and voice hooks for "LAMPAS!" and the
  four stance names. No recordings are included.
- Shared scenery, time-of-day and ambient-prop system (`engine/scenery.js`, `timeofday.js`, `props.js`): seven places, four
  times of day, rain, and jeepneys, vendors and cats passing by. A game opts in with one `scene` line in its config, and
  `?scene=` in the address previews a look. It only draws, so seeded runs are identical with or without it.
- Chinese Garter: the first rhythm game, with sound from the start. Hop over the rubber garter on the beat as it climbs
  from TUHOD to TAAS-KAMAY, with side steps, hooks that stretch it, "LUSOT!", slow-motion "DAPLIS!", music that keeps
  the game's own beat, confetti at the top, and its own auto-play bot.
- Shared sounds `twang`, `unat` (rubber pulled tight) and `sabit`, and voice hooks for "SABIT!" and the six level names.
  No recordings are included.
- Taguan: Filipino hide-and-seek, the first game about spotting, with sound from the start. Look for peeking heads, eyes
  in the dark, rustling and tsinelas, and tag every kid before they reach the base or time runs out. With "NAKITA
  KITA!", last-second "SAKTO!" slow motion, a whistle that makes them giggle, cats that fool you, a street that
  goes from dusk to moonlight, and its own auto-play bot.
- Shared sounds `kaba` (a heartbeat that quickens), `kaluskos`, `kita`, `takas`, `sipol` and `miyaw`, and voice hooks
  for "NAKITA KITA!", "NAKATAKAS!", "SAKTO!" and "AREADY NA LAHAT?". No recordings are included.
- Holen: the Filipino marbles game, with sound from the start. Pull back to aim, let go to flick, and knock marbles out
  of a shrinking chalk ring. With real marble collisions, an aim line and power meter, "DOBLE!" and "TRIPLE!"
  knockouts, "DAPLIS!" slow motion, sloped and turning rings, and its own auto-play bot.
- Shared sounds `flick`, `clack` (louder the harder they hit), `pok` (climbs with each knockout) and `sablay`, and voice
  hooks for "LABAS!", "DOBLE!" and "TRIPLE!". No recordings are included.
- Sipa: the Filipino foot-juggling game, the first about pure timing, with sound from the start. Get under the falling
  sipa and kick it on the beat while the count climbs. With live plastic streamers, knee and heel tricks, wind,
  "DELIKADO!" slow motion and "SALO!" saves, a barkada that counts along in Tagalog, and its own auto-play bot.
- Shared sounds `sipa` (its note climbs with the combo) and `delikado`, and voice hooks for "SALO!", "DELIKADO!",
  "BAGSAK!" and "GALING!". No recordings are included.
- The demo recorder now records the game's music and sound effects in time with the picture. `--silent` leaves them out.
- Sound effects across all the games, from one shared library (`engine/sfx.js`): near-miss chimes, coins, crashes,
  tumbling cans, footsteps, jumps, tags, level-ups, and the same menu, pause, restart and game-over sounds everywhere.
  Volumes are in `engine/sfx-config.js`. Rules and balance are unchanged.
- Voice hooks left for future Tagalog callouts ("LUSOT!", "AGAW!", "HULI KA!", "TUMBA!"): add a recording and name it
  in `engine/sfx-config.js`. No recordings are included.
- Agawan Base: the Filipino base-raiding game. Touch the other team's base and run home, under the real street rule
  that whoever left base last can tag the other. Up to 7 defenders, tags both ways, a raider who punishes hiding,
  near-miss slow motion, clean-raid combos and its own auto-play bot.
- Luksong Tinik: the Filipino jumping game, the first with a hold-and-release jump. Leap over two players' stacked
  hands and feet, which rise from the ground to tiptoe on stools. With a shadow that shows whether you will clear,
  a mid-air tiklop, "DAPLIS!" slow-motion grazes, a tinik that starts to bob, and its own auto-play bot.
- Tumba Lata: the Filipino can-knocking street game, the first with aiming and throwing. Pull back and let go to throw
  your tsinelas, scatter the cans, then grab it and run home while the taya stand them up again. With tumbling cans,
  "SABOG ANG LATA!", near-miss "LUSOT!" slow motion, golden cans, growing stacks, up to five taya, and its own
  auto-play bot.
- `DA.Input` pointer now reports `down`, so a game can tell when a mouse button or finger is let go.
- Brand assets drawn in code (`brand/`): a transparent logo, a Facebook profile picture and cover, and a Tara Laro
  tab icon on the launcher and every game. `tools/brand.js` exports them.
- Patintero: the Filipino street game as a timing game. Dash across chalk lines guarded by taya and come back,
  with near-miss "LUSOT!" slow motion, combo, "SAKTO!" round trips, courts that grow from three to six lines, a
  patotot on the centre line, second taya, a cheering barkada, an afternoon that turns to dusk, and its own
  auto-play bot.
- Patintero demo recording (`demo/patintero-demo.mp4`, bot footage, not stored in git).
- Sari-sari Tindera: a serving game set in a Filipino neighbourhood store, with a tap-to-serve shelf of 12
  parody items, eight kinds of suki with patience bars and moods, sukli (change) rounds, suki streaks, three
  timed rushes, a fiesta finale at 3:00 and its own auto-play bot.
- Sari-sari Tindera demo recording (`demo/sari-sari-demo.mp4`, bot footage, not stored in git).
- Engine: the pixel font has a peso sign.
- Jeepney Rush: a Filipino-themed traffic dodger with swerve, hop and brake, 25 hazard patterns, seven
  zones from the kanto to an EDSA rush hour, passengers to pick up, invented parody shops, Taglish
  near-miss callouts and its own auto-play bot.
- Jeepney Rush demo recording (`demo/jeepney-rush-demo.mp4`, bot footage, not stored in git).
- Engine: `Particles` takes a `blend` option, so effects also show up on bright backgrounds.
- Neon Dash: an endless dodge runner in 3D perspective with swerve, jump and slide, 24 hazard patterns,
  seven speed zones, near-miss slow motion and bonuses, orb combos, shields, and its own auto-play bot.
- Neon Dash demo recording (`demo/neon-dash-demo.mp4`, bot footage, not stored in git).
- Engine: `WarpGrid` can be drawn through a projection and scrolled, for floors in perspective.
- Tools: any game can supply its own simulator and recorder summary, and the simulator prints a histogram
  of run lengths.
- Reusable engine with no dependencies: fixed-timestep loop, input (keyboard, mouse, touch), entities,
  collision, wave spawner, particles, camera shake, warping grid, WebAudio synth, scene stack, pixel-font
  UI and seeded random numbers.
- Survivor Arena: a three-minute survival roguelike with six regular enemy types, elites, a boss at
  2:30, twelve upgrades, a no-hit combo multiplier and an overtime mode after 3:00.
- Title, level-up, pause and game-over screens, with the best result saved in the browser.
- Auto-play bot (`?bot=1`) and a 9:16 reel frame (`V` key or `?aspect=9:16`).
- Launcher page listing the available games.
- Demo recorder that writes an MP4 through headless Edge or Chrome without ffmpeg, with a JPEG-frame
  fallback.
- Balance simulator that plays many bot runs without drawing.
