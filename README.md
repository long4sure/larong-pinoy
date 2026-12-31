# Tara Laro

**TARA, LARO!** Mga laro ng araw-araw, gawa sa Pinas.

Fifteen Filipino arcade games on a small 2D browser engine with no dependencies. The menus and callouts are in
Tagalog and light Taglish.

- **Trompo**: battling tops at the plaza. Wind the string, throw, and ram the others out of the ring before your spin dies.
- **Piko**: hopscotch in the alley. Toss your pamato into the box, then hop the court and back without touching a line.
- **Luksong Baka**: Filipino leapfrog. Leap, push off the baka's back, and watch it stand taller every round.
- **Chinese Garter**: hop over the garter on the beat as it climbs from the knees to hands-up.
- **Taguan**: hide-and-seek under a full moon. Spot the peeking kids and tag them before they touch the base.
- **Holen**: street marbles. Aim, flick, and knock their marbles out of the chalk ring.
- **Sipa**: the foot-juggling street game. Keep the sipa in the air and keep the count climbing.
- **Agawan Base**: raid the other team's base, touch it, and run home before anyone tags you.
- **Luksong Tinik**: the jumping game. Leap over two players' stacked hands and feet, which rise after every clear.
- **Tumba Lata**: the street game with a stack of cans. Throw your tsinelas, then run in and get it back.
- **Patintero**: the street game (laro ng bata). Cross every chalk line and come back without being tagged.
- **Sari-sari Tindera**: run a neighbourhood store and serve the pila before their patience runs out.
- **Jeepney Rush**: weave a jeepney through a cheerful parody of Philippine traffic, all the way to EDSA.
- **Harurot Habal**: a habal-habal (motorcycle taxi) races through the provincial night, faster and faster.
- **Gabi ng Aswang**: a three-minute folk-horror survival roguelike with asin, bawang and a very large kapre.

Plain HTML5 Canvas and vanilla JavaScript. No frameworks, no build step, no image or sound files.
This is a personal project and will live on GitHub as its own repo.

The project was first called Daily Arcade, and two games were renamed on screen only. Their folders keep the
first names so that links, tools and saved records still work:

| Game | Folder | First called |
| --- | --- | --- |
| Harurot Habal | `games/neon-dash` | Neon Dash |
| Gabi ng Aswang | `games/survivor-arena` | Survivor Arena |

## Play

Open `index.html` in a browser and pick a game. You can also open a game's own page directly, such as
`games/neon-dash/index.html`.

In every game, P or Esc pauses (so does losing window focus), M mutes, and V turns the 9:16 reel frame
on or off.

### Trompo

Spinning tops in a chalk ring (**bilog**). Wind the string, throw your top in, then ram the others over the line. Your spin
(**IKOT**, the big bar) is your life: it runs down all the time, every clack costs some, and every rival out wins some back.

| Do this | When | Keys | Mouse / touch |
| --- | --- | --- | --- |
| Hold, then let go (throw) | Let go with the needle in the green for **SWAK!**, a full spin. Too short is weak, too long and the string slackens | Space or Enter | Hold and let go anywhere |
| Aim | While you wind | A / D or left / right | Slide sideways while holding |
| Steer | All through the battle | WASD or arrows | Hold and drag |
| **BANGGA** (ram) | When the arrow at your top is bright; costs a little spin | Space or Enter, the way you steer or at the nearest rival | Tap where you want to go |

- A rival over the chalk is **LABAS!** Two or more in quick succession are **DOBLE!**, **TRIPLE!** and up, for many times the points.
- Sliding onto the chalk yourself is **DELIKADO!** Time slows; steer back in for a **LIGTAS!** bonus.
- You lose a buhay when you are knocked out, or when your spin runs out (**PATAY!**). The rivals still in the ring stay there for your next throw.
- Three rings cleared in a row without losing a top bring back a lost buhay.
- Later rings are smaller and fuller: quick tops, heavy ones that take several hits, gold ones worth 500, cans that everything
  bounces off, and a floor that leans. Spin drains faster all the while, and much faster after 3:00.

It is played in the `plaza` scene at `hapon` (late afternoon), with a sorbetes cart, crates of Kilig Kola and a cat in front of the old church.
Spin, throw, collisions, ring, rivals, lives, the scene and all the words are in `games/trompo/config.js`; the collision rules are in `physics.js`.

### Piko

A chalk court of nine boxes: 1, 2, 3, the pair 4-5, 6, the pair 7-8, and **LANGIT** (heaven) at the top. Every turn has two
parts. **Toss** the pamato (a chip of roof tile) into the glowing box, then **hop** up the court and back: one foot on a
single box, both feet on a pair, never on a line and never in the box with the pamato. You pick it up on the way home.

| Do this | When | Keys | Mouse / touch |
| --- | --- | --- | --- |
| Hold, then let go (toss) | The aim slides up the court while you hold; let go over the glowing box | Space, Enter, WASD or arrows | Hold and let go anywhere |
| Press (hop) | The footprint, and the arrows beside the court, are level with the next box | Same | Click or tap anywhere |
| Press left or right | The pamato fills one half of a pair: hop to the other half | A / D or left / right | The left or right half of the screen |
| Press (steady yourself) | **DELIKADO!** You landed almost on the line and are teetering | Same | Click or tap anywhere |

- Each cleared turn (**LAMPAS!**) moves the pamato one box farther, so the toss and the hopping both get longer.
- On one foot the bar over your head runs down. When it is empty, you fall over.
- A toss that misses (**SAYANG!**), a foot on a line or in the wrong box (**TAPAK!**) or a fall (**NATUMBA!**) costs a buhay and the
  combo, and you try the same box again. Three and the run is over.
- Clearing LANGIT wins a **bahay**: a box of your own where you never teeter, and a buhay back if you have lost one. Then the
  pamato goes back to box 1, but from now on every turn hops all the way to LANGIT.
- The aim, the footprint and your tired leg all get faster as the run goes on, and much faster after 3:00.

It is played in the `eskinita` scene at `umaga` (morning), with a pandesal bike, a taho vendor and a cat going by. The court layout, toss and
hop windows, balance, lives, the scene and all the words are in `games/piko/config.js`.

### Luksong Baka

One kid is the **baka**, bent over in the middle of the covered court. Run up, leap, plant your hands on their back and
push yourself over. The baka straightens up a little after every clear, and changes stance after every round:
**NAKAYUKO, KAMAY-SA-TUHOD, BABA, TAYO** (crouched, hands on knees, bent at the waist, standing with arms up).

| Press | When | Keys | Mouse / touch |
| --- | --- | --- | --- |
| Talon (leap) | At the green mark on the floor | Space, Enter, WASD or arrows | Click or tap anywhere |
| Tulak (push) | When the ring closes on the baka's back | Same | Same |

- NAKAYUKO needs only the leap; the push comes by itself. From KAMAY-SA-TUHOD on you need both.
- Two clean presses are a **LAMPAS!** or **LUSOT!** and build the combo. One that is a little off is a **DAPLIS!**: you graze
  the baka's back in slow motion. It still counts, but not for the combo.
- Too early, too late or no push at all is a **BAGSAK!** and costs a buhay. Three and the run is over.
- Twelve clean vaults in a row (**SALBA!**) win one back.
- After TAYO the baka stands on blocks, higher each round, while the run-up gets faster and the timing tighter.

It is played in the `covered-court` scene at `tanghali` (noon), with a buko stand, and a tricycle and a sorbetes cart going by. Stances,
heights, timing windows, run-up speed, lives, the scene and all the words are in `games/luksong-baka/config.js`.

### Chinese Garter

Two kids hold the garter and you hop over it **on the beat**. Beats slide along the lane at the bottom; press when one
sits in the ring. Clear enough patterns and the garter goes up a level:
**TUHOD, HITA, BAYWANG, DIBDIB, LEEG, TAAS-KAMAY** (knee, thigh, waist, chest, neck, hands up).

| Beat | Keys | Mouse / touch |
| --- | --- | --- |
| Talon (yellow, arrow up) | Space, Enter, or any key below | Click or tap anywhere |
| Kaliwa / kanan (blue arrow) | A / D or left / right | Click or tap that half of the screen |
| Kawit (pink hook with a tail) | Hold, let go at the end of the tail | Hold, let go at the end of the tail |

- Green is a clean hop. Yellow is a **DAPLIS!**: your foot grazes the garter, it still counts, but not for the combo.
- Too early, too late or the wrong side is a **SABIT!** and costs a buhay. Three and the run is over.
- Seven patterns in a row without a sabit (**SALBA!**) win one back.
- Side steps start at HITA, hooks at BAYWANG, and quick double hops at DIBDIB.
- TAAS-KAMAY is the top, but the beat keeps getting faster and the timing tighter. Each extra round there is worth more.
- The music plays on the same beat, so you can also play by ear.

Garter heights, the patterns of each level, timing windows, tempo, lives and all the words are in
`games/chinese-garter/config.js`.

### Taguan

You are the **taya**. Count to three, then find every kid before they sneak back to the **base** (the lamp post in the
middle) and before the clock runs out.

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Tumakbo (run) | WASD or arrows | Click or tap the street, or hold and lead him |
| Sumilip (look behind something) | Space or Enter next to it | Click or tap the hiding place |
| Humabol (chase a runner) | Run into them | Click or tap the kid |
| Sumipol (whistle) | Space or Enter in the open | Click or tap yourself |

- Watch for the giveaways: a head peeking over, eyes in the dark, a rustle, tsinelas sticking out. While he counts you
  can just make out where they are running.
- **Cats rustle too.** A head with pointed ears or an orange tail is only a pusa (**MIYAW!**), and it wastes your time.
- The whistle makes kids nearby giggle and peek. The ring at your feet shows when you can whistle again.
- When you are far away a kid steps out (**!**) and runs for the base. Tag them just before they touch it for
  **SAKTO!** and a big bonus.
- A kid who gets home (**NAKATAKAS!**) or a clock that runs out costs one of your three moons. No moons left ends the run.
- Four rounds in a row with nobody home and time to spare win a moon back, up to four.
- Quick finds in a row raise the score multiplier, up to x5. Looking behind the wrong thing ends the combo.
- Every round brings more kids, more hiding places, more cats, faster runners and a darker street.

Hiding places, sneaking, the clock, lives, night and all the words are in `games/taguan/config.js`.

### Holen

Flick your **pamato** (the big red, white and blue marble) into the ring and knock the other marbles **out**. That is
the whole game: aim, flick, LABAS!

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Umasinta (aim) | A / D or left / right | Press anywhere and pull back, like a tirador |
| Pumitik (flick) | Hold Space for power, let go | Let go. Pull further for more power |

- The dots show the path, the dashed circle shows where your pamato will hit, and the arrow shows where that marble
  goes. The bar beside your hand is the power. As the afternoon wears on you see less and less of the path.
- To change your mind, bring your finger back to where you pressed, then let go.
- Two in one flick is **DOBLE!**, three is **TRIPLE!**, and each extra marble is worth more than the last.
- Knock nothing out and it is **SABLAY!**: you lose one of your three holens. No holens left ends the run.
- If your pamato stops inside the ring you lose your combo, and that ring no longer counts as clean.
- Clear a ring cleanly (no sablay, pamato never left inside) to win a holen back, up to four.
- Good flicks in a row raise the score multiplier. Golden marbles are worth five times as much.
- A white circle round your pamato counts down. When it runs out, your thumb slips and it flicks by itself.
- Rings get smaller and fuller. Some lie on a slope (**HILIG**, the chevrons point downhill) and curve every marble.
  In others the marbles turn (**UMIIKOT**), so aim where they will be.

Ring size, friction, flick power, waves, lives and all the words are in `games/holen/config.js`.

### Sipa

Kick the **sipa** (a lead washer with plastic streamers) back up each time it falls. The big number is your count,
and it never goes back down: how many can you do before it drops for good?

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Tumapat (get under it) | A / D or left / right | Move the mouse, or drag a finger |
| Sumipa (kick) | Space, Enter, W or up | Click or tap |

- A **ring on the ground** shows where the sipa will land. Kick when the closing ring meets the still one; both turn
  green when the moment is right. Kick on the beat for **SAKTO!** and a straighter next one.
- Too early and you kick air and lose your balance. Pressing long before it arrives does nothing.
- Too late and time slows down: **DELIKADO!** Kick before it touches the ground for a **SALO!** save.
- The barkada calls tricks: **TUHOD!** (knee, the moment comes earlier) and **SA LIKOD!** (heel, behind you). Same
  button, more points. Every 10 kicks in a row raise the score multiplier, up to x5.
- From 0:38 the wind (hangin) can push the sipa halfway through its flight. Watch the ring, not the sipa.
- You have three buhay. A drop costs one and resets the combo, not the count. 40 clean kicks win one back.
- The sipa falls faster, flies further and gets blown harder over time. After 3:00 nobody lasts long.

Gravity, kick power and timing, wind, tricks, lives and all the words are in `games/sipa/config.js`.

### Agawan Base

Two teams, two bases. Run in, touch their base, run home, don't get caught. The street rule decides every chase:
**whoever left their base last can tag the other.**

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Run | WASD or arrows | Hold the mouse where you want to go, or drag a finger |
| Takbo (short burst of speed) | Space or Shift | Press or tap twice quickly |

- A **red ring** means that defender left base after you and can tag you. A **green ring** means you left after
  them, so you can tag them. A tagged defender sits out for six seconds.
- Your own base is safe and makes you the fresh one again. Their circle does the same for them, so wait for a
  defender to wander out, then dash.
- Touch their base for **AGAW!** and the flag. Getting home with it counts as a clean raid. Every 3 clean raids in
  a row raise your score multiplier, up to x5.
- A lunge that just misses, or slipping home with someone at your heels, is a **LUSOT!**: slow motion and bonus score.
- Hide at home too long and one of them comes for your base. Tag them before they reach it.
- You have three buhay. Being tagged costs one, sends you back to base and resets the combo. Five clean raids in a
  row win one back.
- It starts with 2 defenders and grows to 7. They get faster, cut off your way home, and after 3:00 nobody lasts long.

Base positions, defender count and speed, the tag rule, lives and all the words are in `games/agawan-base/config.js`.

### Luksong Tinik

Two players make the **tinik** (thorns) with stacked feet and hands. You run at it by yourself: hold to gather
power, let go to jump. Every clear raises the tinik, from feet on the ground, to kneeling, standing, tiptoe and
finally standing on stools.

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Gather power (buwelo), then jump | Hold Space, W, up or Enter, then let go | Hold anywhere, then let go |
| Tuck your legs (tiklop) in the air | Press again | Press or tap again |

- Let go while the bar is full and you are inside the **green strip** on the ground. The strip shrinks as the
  tinik rises. In the yellow part you also need a tiklop. Hold too long and your legs tire.
- Your shadow in the air tells you what is coming: green clears, yellow grazes, red clips. On red, try a tiklop.
- Barely brush the top for a **DAPLIS!**: slow motion and bonus score.
- Every 5 clears in a row raises your score multiplier, up to x5. A **SABLAY** (touching the tinik) resets it and
  costs a buhay. You try the same height again.
- You have three buhay. Nine clears in a row win one back. Late in the game the hands start to bob up and down, and
  after 3:00 nobody lasts long.

Jump physics, heights, timing, lives and all the words are in `games/luksong-tinik/config.js`.

### Tumba Lata

Knock down the cans (lata) with your tsinelas, the **pamato**. Then dash in, pick it up and get back over the
chalk line before a **taya** tags you. While the cans are down the taya are busy standing them up again, and nobody
can touch you. The bar under the cans shows how long that lasts.

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Aim and throw | A / D or left / right to turn; hold Space for power, let go to throw | Pull back anywhere like a slingshot, let go to throw |
| Run | WASD or arrows | Hold the mouse where you want to go; touch: drag |
| Burst of speed (takbo) | Space or Shift | Click while running |

- Hit the stack near the middle for **SABOG ANG LATA!**: every can flies, for a bonus and a longer safe window.
  Clip the edge and only some fall. Miss, and the taya are free from the start.
- Higher cans are worth more. Sometimes the top one is golden.
- Get away from a lunge by a hair for a **LUSOT!**: slow motion and bonus score.
- Every 4 clean grabs in a row raises your score multiplier, up to x5. Being tagged resets it.
- Don't leave your tsinelas lying there. Once the cans are up, a ring around it counts down, and then the taya keep it.
- You have three buhay. Nine clean grabs in a row win one back. Stacks grow from three cans to ten, the taya get
  faster and up to five of them guard, and the safe window shrinks. After 3:00 nobody lasts long.

Stacks, throw physics, taya, safe window, lives and all the words are in `games/tumba-lata/config.js`.

### Patintero

You are the runner in the yellow shirt. Cross the chalk court line by line to the far end (dulo), then come
all the way back. Each line has a **taya** who can only move along it. Stand to one side, wait for them to
drift away, and dash.

| Action | Keys | Mouse / touch |
| --- | --- | --- |
| Sidestep inside your box | Hold A / D or left / right | Touch: drag sideways |
| Dash (takbo) across the next line | Space, W or S, up or down | Click or tap where you want to land; touch can also swipe up or down |

Hold a direction while you dash to run diagonally. The circle at a taya's feet is as far as they can reach.

- Slip past a reaching hand by a hair for a **LUSOT!**: slow motion, bonus score and extra combo.
- Every 10 combo raises your score multiplier, up to x5. Being tagged resets it.
- A full round trip (ikot) is a **SAKTO!** bonus. The next court is harder: more lines, a narrower court,
  faster and smarter taya. From round 2 a **patotot** runs the centre line, and later some lines get two taya.
- Don't stand still for long. The taya beside you start leaning into your box.
- You have three buhay, shown as tsinelas. Four clean rounds in a row win one back. At 3:00 it is getting dark
  and nanay is calling; after that nobody lasts long.

Court sizes, taya speeds, lives and all the words are in `games/patintero/config.js`.

### Sari-sari Tindera

You run a sari-sari store. Suki step up to the window with their order in a speech bubble. Tap the matching
item on the shelf and it goes to whoever ordered it and is closest to leaving. "x2" means tap twice.

| Action | Mouse / touch | Keys |
| --- | --- | --- |
| Give an item | Tap it on the shelf | 1 2 3 4 / Q W E R / A S D F (same layout as the shelf) |
| Give change (sukli) | Tap the right amount | Z / X / C |

- Each suki has a **patience bar**. If it empties they walk out, and you lose a heart and your streak.
  At zero hearts the store closes. Every 25 suki in a row wins a heart back.
- **Suki streak** multiplies your earnings, up to x5. Grabbing something nobody ordered breaks it and annoys
  everyone at the window.
- **Sukli**: some suki pay with a bill. Tap the right change within five seconds for a bonus. A wrong amount
  breaks your streak; running out of time only loses the bonus.
- Serve someone with almost no patience left for a "SAKTO LANG!" bonus.
- The shelf grows from 6 to 12 items. Rushes hit at recess, meryenda and uwian, and at 3:00 the barangay
  fiesta begins and the pila never ends.

Like Jeepney Rush, this is an affectionate parody. The brands are invented and drawn in code, and the project
is not connected to any real product. Items, prices, jokes and difficulty are in `games/sari-sari/config.js`.
Children in the game never order the cigarettes.

### Jeepney Rush

You drive a jeepney from Calamba to Cubao. It never stops speeding up, and rush hour never ends. Swerve round
traffic, double-parked trucks, tricycles cutting in and strolling kalabaw. Lubak (potholes), baha (floods)
and sleepy dogs have a yellow arrow over them: hop those, or go round.

| Action | Keys |
| --- | --- |
| Change lane (one tap, one lane) | A / D or left / right (touch: swipe sideways) |
| Hop | W, up or Space (touch: swipe up) |
| Preno (brake) | Hold S or down (touch: swipe down and hold) |

- **Pasahero** wave "PARA!" at the kerb. Pass in the lane beside them to pick them up. Fill all 14 seats
  for a "PUNO NA!" bonus and one extra kabig.
- **Barya** (coins) add score and combo, and always lead to a lane you can get through.
- **Kabig** are your spare hits, shown as tyres. You start with two and can hold three. A hit with none left
  ends the run.
- **Preno** lasts 1.3 seconds and takes 7 to refill, so save it.
- A last-moment dodge is a near miss ("LUSOT!", "SAKTO LANG!"): slow motion, bonus score and combo.

The theme is an affectionate parody of Filipino street life, with light Taglish. Every shop, vehicle and
logo is invented and drawn in code, and the project is not connected to any real brand. The jokes, shop names
and colours are all in `games/jeepney-rush/config.js`.

### Harurot Habal

You ride a habal-habal with an angkas and a chicken on the back, and it keeps getting faster. The colour of a
hazard tells you the move: **red traffic = iwas (swerve), yellow barrier = talon (jump), blue trapal = yuko
(duck)**. Follow the green pamasahe (fares): they always lead to a lane you can get through.

| Action | Keys |
| --- | --- |
| Change lane (one tap, one lane) | A / D or left / right (touch: swipe sideways) |
| Jump | W, up or Space (touch: swipe up) |
| Duck, or drop out of a jump | S or down (touch: swipe down) |

Dodging at the last moment is a near miss ("LUSOT!", "SAKTO!"), worth bonus score and combo. You start
with two helmets and can hold three; collecting pamasahe earns more. A hit costs a helmet, your combo and some
speed. A hit with no helmets ends the run. Past 3:00 the gaps shrink until nobody can keep up.

### Gabi ng Aswang

It is a full moon and everything in the stories is real. Your character throws asin (salt) at the nearest
creature by itself. You move, collect alitaptap (fireflies) for XP, and pick one of three upgrades each time you
level up: bawang, krusipiho, holy water, buntot pagi and more. The Haring Kapre arrives at 2:30. Reach 3:00 and you have survived;
after that, overtime ramps up until it kills you.

| Action | Keys |
| --- | --- |
| Move | WASD or arrow keys (touch: drag anywhere) |
| Pick an upgrade | 1 / 2 / 3, or arrows + Space, or click |

The creatures: aswang, manananggal (fast), tikbalang (tough), nuno sa punso (bursts into tiyanak), white lady
(throws santelmo) and the Haring Kapre. Folklore varies by region; this is a playful version, all drawn in code.

### Recording a reel with OBS

Press **V** to letterbox the game to 9:16, then crop your OBS source to that frame. The HUD moves
down in this shape to leave room for the phone interface at the top.

### URL options

| Option | Effect |
| --- | --- |
| `?bot=1` | The game plays itself, and restarts after each run |
| `?seed=abc` | The same run every time: spawns, upgrades, road layout |
| `?aspect=9:16` | Start in the reel frame |

| `?scene=plaza/hapon/taho,cat` | Try another look: setting / time / props / signs (see [Scenery](#scenery)) |
| `?scene=off` | The game's own original street |

Example: `games/survivor-arena/index.html?bot=1&aspect=9:16`

## Scenery

Any game can be moved to another place, time of day and weather with one line in its `config.js`:

```js
scene: { setting: 'kanto', time: 'hapon', props: ['fishball', 'jeepney', 'cat'], signs: ['aling-nena', 'kilig', 'load'] },
```

Only the look changes. A game with no `scene` line keeps the street it has always had.

| `setting` | What you see |
| --- | --- |
| `kanto` | The usual street: patchwork houses, a sari-sari store, wires and banderitas |
| `palengke` | Wet market: a long roof, striped tarps, stalls of isda, gulay and prutas |
| `plaza` | Stone church with two bell towers, acacias, lamp posts, benches, pigeons |
| `baybayin` | Beach: sea with moving waves, bangka under sail, palms, umbrellas, nipa cottages |
| `probinsya` | Rice fields under a volcano, a bahay kubo, a kalabaw, white egrets (fireflies at night) |
| `eskinita` | Narrow alley: walls on both sides, spaghetti wires, laundry, drums of water |
| `covered-court` | Barangay court: bleachers full of people, scoreboard, the ring |

| `time` | Light |
| --- | --- |
| `umaga` | Morning gold, low sun |
| `tanghali` | Bright noon (the default) |
| `hapon` | Orange dusk, lamps coming on |
| `gabi` | Night: moon, stars, lit windows and lamps |
| `ulan` | Overcast, rain and puddles. Add it to any time: `'gabi+ulan'` is a rainy night |

`props` is who is around:

| `props` | |
| --- | --- |
| Passing by | `jeepney`, `tricycle`, `cat`, and the vendors `taho`, `sorbetes` (dirty ice cream), `balut`, `mais` (corn on the coals), `pandesal` (by bike) |
| Standing | `fishball` (with kwek-kwek), `bananacue` (with turon), `buko`, `halohalo`, `softdrinks` (crates), `beer` (cases) |
| Extras | `laundry` (hanging), `kids` (drawing with chalk) |

- At most four are on screen at once, and at most three of those are stalls, whatever the list says.
- `tinda` means whatever is sold at that hour: pandesal and taho at umaga, halo-halo and sorbetes at tanghali, fishball,
  banana cue and mais at hapon, balut and fishball at gabi.
- `'fishball@-300'` says where a stall stands: 0 is the middle of the backdrop, minus is left. Use it to keep a stall away
  from where the action is.

`signs` is what hangs in the background. Each place has its own spots for them.

| `signs` | What it says |
| --- | --- |
| `aling-nena`, `mang-berto` | Store boards: "Aling Nena Store", "Tindahan ni Mang Berto" |
| `bubuyum` | Fried chicken by a bee in a salakot: "Bubuyum. Pritong manok, bzzz!" |
| `8-12` | "8-12 Mini-Mini Mart. Bukas hanggang antok" |
| `kilig`, `teleponggoy` | Tarps for a soda, "Kilig Kola", and a phone company run by a monkey, "Teleponggoy" |
| `barangay`, `liga`, `court` | Tarps: "Barangay Masaya", "Liga ng Barangay", "Court ng Bayan. Bawal ang pikon" |
| `load`, `labada`, `yelo` | "May Load Dito", "Labada 20/kilo", "Ice Dito" |
| `ihi` | "Bawal Umihi Dito. Multa: 1 pandesal" |
| `halalan` | Old election posters of Kapitan Pangako, Kagawad Kaway and Konsehal Ngiti |

> **Invented names only.** Every sign and cart uses a made-up name or plain words. Never add a real company, product, logo,
> slogan, mascot, party or candidate, or a name spelled almost like one, because the videos are posted publicly. Check a new
> name with a quick web search first. If in doubt, invent something sillier.

Set now: **Trompo** at the plaza at hapon, **Piko** in the eskinita at umaga, **Luksong Baka** in the covered court at tanghali, **Sipa** at the plaza at hapon, **Luksong Tinik** in the probinsya
at umaga, and **Tumba Lata** in an eskinita on a
rainy night. To try a look first, add it to the address as setting / time / props / signs:
`games/chinese-garter/index.html?scene=palengke/tanghali/fishball,buko/barangay,kilig,load`.

How it stays out of the way of the game:

- It is drawn first: background, then props, then light and rain, then the game and its HUD on top.
- It is a pure function of the clock and keeps nothing between frames. It has its own fixed numbers for who passes and when,
  and never touches a game's random numbers, so the same seed still gives the same run.
- Walls, signs, ground and props are painted once per light into cached canvases. Signs are part of the backdrop, so they cost
  nothing per frame.
- In the two driving games it replaces what is on the horizon. Gabi ng Aswang is seen from above, so there it changes the
  ground, light and rain, and has no props. In Sari-sari Tindera it is the view through the store window.

To add a place, add an entry to `SETTINGS` in `engine/scenery.js`; a new vendor or passer-by is an entry in `KINDS`
in `engine/props.js`, and a new sign is an entry in `KARATULA` in `engine/scenery.js`.

## Sound

Every sound is made in the browser with WebAudio; there are no sound files. All fifteen games share one library of
effects (`engine/sfx.js`), so a near miss, a coin or a game over sounds the same everywhere. **M** mutes everything.

**Change the volume** in `engine/sfx-config.js`, then reload the game:

- `master`: all effects together. `music`: the background tune. `voice`: recorded callouts.
- `volumes`: one number for each sound. 1 is normal, 0.5 is half as loud, 0 is off.
- To hear one sound by itself, open a game, click once, and type `DA.sfx.near()` in the browser console.

**Tagalog voice callouts (ready, but no recordings yet).** The games already call `DA.sfx.voice('lusot')`,
`'agaw'`, `'huli'`, `'tumba'`, `'salo'`, `'labas'`, `'doble'`, `'patay'`, `'nakita'`, `'taaskamay'` and others at the right moments. Without a recording nothing extra plays. To add one:

1. Make a folder named `voices` next to `games` and put your recording in it, for example `voices/lusot.mp3`.
2. In `engine/sfx-config.js`, under `voices`, change `lusot: null` to `lusot: 'lusot.mp3'`.

The demo recorder below puts the same music and effects in its clips, at the volumes set in `sfx-config.js`.

## Demo recorder

> The demo video is **bot-played footage** for testing and thumbnails. It is not a recording of a
> person playing. Record your own run with OBS for anything you present as your gameplay.

You need Node 18+ and Microsoft Edge or Chrome. Once, in the `tools` folder:

```
npm install
```

Then:

```
node record.js
node record.js --game neon-dash --seed sim29 --start 155
node record.js --game jeepney-rush --seed sim19 --start 168
node record.js --game sari-sari --seed sim32 --start 157
node record.js --game patintero --seed sim46 --start 142
node record.js --game tumba-lata --seed sim28 --start 161.5
node record.js --game luksong-tinik --seed sim29 --start 155.7
node record.js --game agawan-base --seed sim46 --start 148.8
node record.js --game sipa --seed sim32 --start 161.7
node record.js --game holen --seed sim12 --start 167.05
node record.js --game taguan --seed sim11 --start 177.21
node record.js --game chinese-garter --seed sim52 --start 86.98
node record.js --game luksong-baka --seed sim56 --start 91.06
node record.js --game piko --seed sim7 --start 167.93
node record.js --game trompo --seed sim31 --start 148.37
node record.js --game sipa --seed sim32 --start 62 --seconds 30 --out scenery-demo
node record.js --game luksong-baka --seed sim11 --start 18 --seconds 30 --out props-pack-demo
```

The brand trailer is made with `node record.js --trailer trailer-config`, see [Trailer](#trailer).

The first line records Gabi ng Aswang, the second records Harurot Habal (`demo/neon-dash-demo.mp4`, about
89 MB: the last stretch of a long run, past 3:00 and into the crash). The third does the same for
Jeepney Rush (`demo/jeepney-rush-demo.mp4`, about 90 MB), and the fourth for Sari-sari Tindera
(`demo/sari-sari-demo.mp4`, about 94 MB). The fifth records Patintero
(`demo/patintero-demo.mp4`, about 94 MB). The sixth records Tumba Lata
(`demo/tumba-lata-demo.mp4`, about 92 MB, ending on the final tag). The seventh records Luksong Tinik
(`demo/luksong-tinik-demo.mp4`, about 91 MB, ending on the final sablay). The eighth
records Agawan Base (`demo/agawan-base-demo.mp4`, about 93 MB, ending on the final tag). The ninth records Sipa
(`demo/sipa-demo.mp4`, about 90 MB, past 200 kicks and ending on the final drop). The tenth
records Holen (`demo/holen-demo.mp4`, about 90 MB, full of doubles and triples and ending on the last sablay). The eleventh records Taguan
(`demo/taguan-demo.mp4`, about 88 MB, late rounds with many last-second saves). The twelfth records Chinese Garter
(`demo/chinese-garter-demo.mp4`, about 91 MB, the climb from LEEG to TAAS-KAMAY and the last sabit). The thirteenth records Luksong Baka
(`demo/luksong-baka-demo.mp4`, about 90 MB, the climb through BABA to TAYO and the last bagsak). The fourteenth records Piko
(`demo/piko-demo.mp4`, about 90 MB, the far boxes, LANGIT and the last fault). The fifteenth records Trompo
(`demo/trompo-demo.mp4`, about 90 MB, crowded late rings with four doubles, past 3:00 and to the final totals). The last two are 30-second looks at
the scenery: Sipa in its plaza (`demo/scenery-demo.mp4`), and the food and signs around Luksong Baka's court
(`demo/props-pack-demo.mp4`). All the clips are bot footage with the
game's own sound.

The game's own music and effects are recorded in time with the picture and raised to a normal video loudness. Add
`--silent` to leave them out and use your own music. Recorded voice callouts (`voices/`) are not captured yet.

The Gabi ng Aswang line writes `demo/survivor-arena-demo.mp4`: 60 seconds, 1080x1920, 30 fps, about 90 MB.
It takes about a minute. By default it records the boss fight through to the 3:00 mark, using a
seed chosen because the bot does well on it.

| Option | Default | Meaning |
| --- | --- | --- |
| `--game` | survivor-arena | Folder name inside `games/` |
| `--seconds` | 60 | Clip length |
| `--start` | 137 | In-game second to start from |
| `--size` | 1080x1920 | Use `1920x1080` for landscape |
| `--seed` | sim3 | Which run to record |
| `--fps` | 30 | 30 or 60 |
| `--mbps` | 12 | Target video bitrate |
| `--out` | | File name inside `demo/`, without extension |
| `--silent` | | Leave the game's sound out |
| `--frames` | | Save JPEG frames instead of a video, and the sound as a WAV |

ffmpeg is not needed: the browser encodes H.264 and AAC itself. If it can't encode video, the recorder saves JPEG frames
and prints the ffmpeg command that turns them into an MP4.

In Gabi ng Aswang the same seed plays differently at another `--size`, because enemies spawn just outside
the screen.

## Brand assets

The logo, tab icon and Facebook pictures are drawn in code by `brand/brand.js`, in the launcher's style. Open
`brand/index.html` to see them. After a change, save them again with `node brand.js` (in `tools`):

| File in `brand/out/` | Size | Use |
| --- | --- | --- |
| `logo.png` | 1024x1024 | Logo on a transparent background |
| `fb-profile.png` | 1080x1080 | Facebook profile picture, safe inside the circular crop |
| `fb-cover.png` | 1640x624 | Facebook cover; phones trim the sides, so the main things sit in the middle |
| `favicon.ico` | 16, 32, 48 | Browser tab icon, used by the launcher and every game |
| `favicon.png` | 32x32 | Browser tab icon |
| `apple-touch-icon.png` | 180x180 | Phone home-screen icon |

Export on Windows or macOS, which have the title font (Arial Black).

## Balance simulator

`node simulate.js --game neon-dash --runs 12 --jobs 4` (in `tools`) plays bot runs without drawing and
prints how long each lasted. Use it after changing a game's `config.js`. Results when the games were tuned:

| Game | Runs | Shortest to longest | Median | Reached 3:00 |
| --- | --- | --- | --- | --- |
| Trompo | 60 | 2:09 to 3:32 | 3:03 | 37 of 60 |
| Piko | 60 | 1:24 to 3:40 | 3:00 | 29 of 60 |
| Luksong Baka | 60 | 2:05 to 3:37 | 3:05 | 34 of 60 |
| Chinese Garter | 60 | 1:36 to 3:34 | 3:04 | 34 of 60 |
| Taguan | 60 | 2:17 to 3:41 | 3:08 | 38 of 60 |
| Holen | 60 | 1:13 to 4:14 | 3:00 | 31 of 60 |
| Sipa | 60 | 1:42 to 3:45 | 3:09 | 37 of 60 |
| Agawan Base | 60 | 1:29 to 3:22 | 3:04 | 37 of 60 |
| Luksong Tinik | 60 | 2:07 to 3:27 | 3:05 | 38 of 60 |
| Tumba Lata | 60 | 1:36 to 3:32 | 3:04 | 32 of 60 |
| Patintero | 60 | 0:54 to 3:35 | 3:06 | 31 of 60 |
| Sari-sari Tindera | 40 | 1:53 to 3:32 | 3:10 | 23 of 40 |
| Jeepney Rush | 40 | 2:02 to 3:40 | 2:59 | 18 of 40 |
| Harurot Habal | 40 | 1:56 to 3:27 | 3:01 | 20 of 40 |
| Gabi ng Aswang | 12 | 2:15 to 3:36 | 3:13 | 8 of 12 |

That measures the bots; people will differ.

## Trailer

`tools/trailer/` is an animated 64-second trailer for Tara Laro, with real gameplay, music and Tagalog subtitles. Open
`tools/trailer/index.html` to watch it, or run this in `tools` to save `demo/tara-laro-trailer.mp4`:

```
node record.js --trailer trailer-config
```

It has a slot for your own voice in every beat, and one config file holds the whole script, so a copy of it makes a trailer
for a single game. The file names to record and the config fields are in
[tools/trailer/README.md](tools/trailer/README.md).

## Structure

```
index.html               launcher
engine/
  core.js                maths, easing, colour, cached sprites and glow
  rng.js                 seeded random numbers
  loop.js                fixed 60 Hz loop, slow motion, hit-stop
  input.js               keyboard, mouse, touch stick
  entities.js            entity groups
  collision.js           circle and box tests, spatial hash
  spawner.js             wave timeline and one-off events
  particles.js           particles, shockwave rings, floating text
  camera.js              follow, zoom, screen shake
  warpgrid.js            rippling floor grid
  audio.js               WebAudio synth, mixer, mute and music sequencer
  sfx-config.js          volumes and voice recordings: tune the sound here
  sfx.js                 the sound effects every game shares
  scenes.js              scene stack
  ui.js                  pixel font, bars, panels, menus
  app.js                 ties it all together
  scenery.js             places a game can be set in, and the `scene` hook
  timeofday.js           light, night and rain for the scenery
  props.js               jeepneys, food carts, vendors and cats in the background
games/
  games.js               list of games shown in the launcher
  covers.js              the launcher's card pictures, drawn in code
  wika.js                menu words and menus shared by every game
  trompo/                same file layout as below, plus physics.js
  piko/                  same file layout as below
  luksong-baka/          same file layout as below
  chinese-garter/        same file layout as below
  taguan/                same file layout as below
  holen/                 same file layout as below, plus physics.js (rolling and collisions)
  sipa/                  same file layout as below
  agawan-base/           same file layout as below
  luksong-tinik/         same file layout as below
  tumba-lata/            same file layout as below
  patintero/             same file layout as below
  sari-sari/             same file layout as below
  jeepney-rush/          same file layout as below
  neon-dash/             Harurot Habal, same file layout as below
  survivor-arena/        Gabi ng Aswang
    index.html           loads the engine, then the game
    config.js            ALL tuning: enemies or road patterns, difficulty, palette, bot
    art.js               every shape, drawn in code
    play.js              game rules
    hud.js               timer, bars, banners
    screens.js           title, pause, game over (and level-up cards)
    bot.js               the auto-play AI
brand/                   logo, icon and Facebook pictures; out/ holds the PNGs
tools/                   recorder, simulator and brand export (optional)
  trailer/               the animated trailer, its script and voice slots
demo/                    recorder output (ignored by git)
```

## Make a new game

1. Copy the closer game folder to `games/your-game`. The steps below describe Gabi ng Aswang; in Harurot
   Habal and Jeepney Rush the levels are the lane `patterns` in `config.js`.
2. Edit `config.js`: title, `storageKey`, palette, enemies, waves, upgrades, and a `scene` if you want one. Change the `<title>` in `index.html` too.
3. Redraw the shapes in `art.js`. Each enemy type needs a function of the same name in `SHAPES`, and
   each upgrade `id` needs one in `ICONS`.
4. Add an entry to `games/games.js` so it shows in the launcher, and a picture in `games/covers.js` (without one
   you get a plain burst of the game's colours).
5. Check it: `node simulate.js --game your-game`, then `node record.js --game your-game --start 0`.

For a different kind of game, keep the engine and replace `play.js`. The tools expect the play scene to have
`t`, `dead` and `overShown`. Add `report()` for the simulator's summary line and `status()` for the
recorder's, as `games/neon-dash` does.

Three things to know:

- Scripts are plain `<script>` tags, not ES modules, because browsers block modules when a page is
  opened from disk.
- For sound, call the shared effects (`DA.sfx.coin()`, `DA.sfx.near()`, `DA.sfx.tag()`). A new one is one entry in
  `SOUNDS` in `engine/sfx.js`.
- Draw glowing or detailed art through `DA.sprite`, which renders once and reuses the result.
  `shadowBlur` or large paths every frame will drop the frame rate on integrated graphics.
