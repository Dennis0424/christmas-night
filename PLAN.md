# Christmas Night: how the project is built

This project is a papercraft Christmas story of about 3½ minutes, followed by free exploration of a snowy village. It runs in the browser with three.js and the papercraft skill (`.claude/skills/papercraft`). Everything is printed card on hinges.

The design brief is the user's "Christmas Night — A Winter Wonderland" document. It covers:
- **Chapter I:** the house on Christmas Eve, decorating, and the countdown.
- **Chapter II:** midnight, with bells, fireworks and Santa crossing the moon.
- **Chapter III:** the village celebrating and the Christmas message.
- **Exploration:** the village afterwards.

Round 1 covers the whole story and three activities: Your Christmas House, the Snowman Playground and Hidden Gifts. The Market, Ice Rink, Wishing Tree (shared wishes) and Viewpoint come in round 2.

## Run it

```bash
python3 -m http.server 8123        # or the launch.json entry for your session (christmas-a..f: ports 8124-8129)
```

Open `http://localhost:<port>/`. The live site is on GitHub Pages at https://dennis0424.github.io/christmas-night/, served from `main` as it is (`.nojekyll`): every push to `main` publishes. The site loads the cutouts as WebP (about 5 MB, against 34 MB of PNG masters): after cutting new art run `python3 art/webp.py`. Phones print the paper at `?res=0.6`, and every print's canvas is let go once it is on the graphics card (scene.js). A browser without 3D graphics gets a card that says what to try and plays `christmas-night.mp4` (the recorded story, 720p, 37 MB) instead. `og.jpg` (the story at 88 s) and `icon.png` are the link's preview and icon. Add these URL switches to test:

| Switch | Effect |
|---|---|
| `?t=SEC` | Start the story at SEC (a fixed-clock fast-forward; every earlier cue has run) |
| `?explore` | Skip the story and start in the village square |
| `?debug` | Show the story time and scene name |
| `?capture` | Hide the page UI, as `capture.py` does |
| `?to=Mei&from=Guan` | A personal card (`+` for a space): the loading card, the story's message and the village greeting name them (index.html's `CARD`, story/ch3.js) |

In the console, `__papercraft` reproduces any frame and measures the build:
- `__papercraft.restart(); __papercraft.step(T)` shows the exact frame at story time T (the video uses the same call).
- `look(x, z, dist, y)` frames a close-up for review; `restart()` releases it.
- `buildMs` and `printStats()` give the build time; `cards()` counts the cards in frame; `clips()` lists the hero's cards that cut into each other.

## How it fits together

- **`scene.js`** wires everything:
  1. dresses the yard and builds every module in a fixed order;
  2. fills the woods round the village;
  3. starts life (snow, smoke, hares);
  4. registers the story chapters;
  5. runs `update(t, dt, S)` on every module each step.

  **Nobody but the integrator edits it.**
- **Module contract:** every part and play module exports `build(S)`, called once, and `update(t, dt, S)`, called every step. `S` is the story director, `story/director.js`.
- **The story director (`S`)** shares the harness's fixed clock with the story. Its API:

| Call | What it does |
|---|---|
| `S.shot(t0, t1, (t, k, ctx) => ({ pos, look, fov?, near?, focus? }))` | A camera shot. `k` runs 0..1 through the shot. `fov` defaults to the lens and `near` to 0.3; the lens focuses on `look` unless `focus` is given. |
| `S.at(t, fn)` | Runs `fn` once at story time `t`; re-armed on restart, never in exploration. |
| `S.text(html, t0, t1, { style })` | A paper text card, styles `note \| line \| date \| title \| count \| message`. Defined in `story/overlay.js`. |
| `S.fade(t0, t1, from, to)` | Fades the black veil. |
| `S.place(t, x, z)` | Cuts the boy to a spot. |
| `S.walk(t0, points)` | Walks the boy, steered like the keys. |
| `S.keepFlat(handle)` | Keeps a popup flat when the story opens the world. Raise it later with `H.fold(handle, true, delay)` on a cue. |
| `S.onExplore(fn)` / `S.onStory(fn)` | Puts your pieces in their after-story or before-story state. |
| `S.followPose(x, z)` | The exploration camera's pose. End the last story shot on it. |
| `S.snowAt` | A `THREE.Vector3` that moves the snowfall, for example outside the window while indoors. |
| `S.mode` | `'story'` or `'explore'`. |
| `S.spawn` | Where exploration starts. |

- **`story/timeline.js`** holds the scene times. It is one source for the chapters, the cards and the music.

| Scene | Seconds |
|---|---|
| s01 | 0–18 |
| s02 | 18–55 |
| s03 | 55–75 |
| s04 | 75–95 |
| s05 | 95–123 |
| s06 | 123–160 |
| s07 | 160–205 |

  Named moments: `MIDNIGHT` = 75, `MUSIC` = 108, `END` = 205.

- **`parts/map.js`** holds the village layout:
  - `ZONES` (anchors and footprints) and the 10 house `LOTS`;
  - `PATHS` and the ten `GIFT_SPOTS`;
  - `INTERIOR`, the room set at z ≈ 240, away from the village. Going in or out is a cut.

  Build inside your own zone and ask before moving one.
- **The art** is generated (`art/BRIEF.md`):
  - The sheets in `art/sheets/` are cut with `extract_cutouts.py` into `art/cutouts/<sheet>/`.
  - Each cutout is mounted with `imageCard` (`rim: 0`, a mirrored or printed back), sized in world units and preloaded with a top-level await.
  - `boy.cutout(path)` loads one.
- **`play/controls.js`** handles exploration input:
  - Shift runs, Space jumps, E interacts, F throws, C swaps the camera;
  - a touch stick and buttons on touch screens;
  - register things to use with `interactable({ x, z, r, label, use, when })`, and react to throws with `onThrow(fn)`.

## Who owns what

Each file is edited only by its owner.

| Owner | Files |
|---|---|
| Integrator (main session) | `scene.js`, `index.html`, `parts/common.js`, `parts/map.js`, `parts/ground.js`, `story/director.js`, `story/timeline.js`, `story/overlay.js`, `play/controls.js`, `PLAN.md`. `harness.js` and `lib/` are never edited. |
| A: Chapter I and the house | `parts/interior.js`, `story/ch1.js`, `play/house.js`, `parts/boy.js` |
| B: Chapter II, the midnight sky | `parts/sky.js`, `parts/fireworks.js`, `parts/aurora.js`, `parts/santa.js`, `story/ch2.js` |
| C: the village | `parts/village.js` |
| D: people and Chapter III | `parts/people.js`, `story/ch3.js` |
| E: play | `play/playground.js`, `play/gifts.js`, `play/snowball.js` |
| F: sound and music | `audio/sound.js`, `audio/score.js` |

The existing card parts (`house.js`, `tree.js`, `snowman.js`, `firs.js`, `props.js`, `lights.js`) belong to the integrator. You may import from them; you may not edit them.

## Rules for every session

1. **Edit only your own files.** If a shared file needs a change (a new zone, a timeline shift, a director feature, an import in `scene.js`), describe it in your report instead.
2. **Seed your own random:** `P2.rng(<your seed>)`. Never import the shared `rnd`, `reseed` or `between` from `parts/common.js`; they lay out the yard and the fill.
3. **Papercraft laws apply** (the skill's SKILL.md section 1): flat printed cards with a cut edge, layered prints, matte, hinge motion, nothing scales or fades in. Where the brief needs a sky, an interior, eye-level shots or text, build them the paper way, as the "How the doc maps to papercraft" notes in this file describe.
4. **Budgets:**
   - Share prints for repeated pieces (`H.printed`, or `materials` on `H.popup`).
   - Use `res: 0.6-0.8` on far pieces.
   - The whole build stays under about 8 s; today it takes about 1.3 s with about 1,000 pieces.
   - Keep the light count fixed: add lamps at build time and vary their intensity.
5. **Story pieces that appear later** start flat with `S.keepFlat(h)` and rise with `H.fold`. In `S.onExplore`, put everything in its final state.
6. **Before you report:**
   - no console errors;
   - `__papercraft.clips()` is empty;
   - note the build time;
   - take screenshots of your work at its key story times (`?t=` or `restart(); step(T)`) and in `?explore`;
   - commit on your branch, and do not merge.

## How the doc maps to papercraft

- **The house interior** is a pop-up room set: a floor and three walls, open toward the camera like a theatre set, built at `INTERIOR`.
  - The window looks out on layered backdrop flats of rooftops with lit windows, with snow falling between the window and the flats.
  - "First-person" shots are low and close over the boy's shoulder, with `near` set to 0.3. Turn cards to face the shot (crosses, or `back: 'mirror'`).
- **The sky** is a curved paper panorama behind the village: deep-blue card with printed stars, a moon disc, cloud cards and layered mountain flats. It shows only in low shots and at the viewpoint.
- **Fireworks** are a streak card rising, then a burst of glowing paper confetti (`life.bursts` with `glow`), with a light flash made by raising a lamp's intensity.
- **The aurora** is tissue-paper ribbons, translucent gradient cards waving slowly.
- **On-screen text** uses the paper cards in `story/overlay.js`.
- **Sound** uses `lib/paper-sound.js` building blocks and `lib/paper-music.js` (felt piano, harp, bells). It is rendered offline through `H.setMusicRenderer` so the video has it.

## Later

- **Integration:** merge the session branches, wire the hooks between sessions, a performance pass, and a full run-through.
- **The video:** `.claude/skills/papercraft/scripts/capture.py . clip:timeline=205,30 --audio`. It needs Playwright, which is not installed yet.
- **Round 2:** done so far: skating on the rink (`play/rink.js`), the viewpoint telescope with the aurora and shooting stars (`play/lookout.js`), the market (`play/market.js`: hot chocolate, and a treat at each of the five stalls on a paper card, with fireworks for all five), a bauble from the ornaments hut hung on the giant tree (`play/baubles.js`), singing "Deck the Halls" with the carolers (`play/carols.js`, through `sound.perform`), handing the presents found in the hunt to villagers (`play/giving.js`), footprints and breath (`parts/trail.js`), and the Wishing Tree (`play/wishes.js`): write a wish at the tag table, read them all at the tree. Shared wishes go through Supabase: `supabase/wishes.sql` makes the table, then fill in `SUPABASE_URL` and `SUPABASE_KEY` at the top of `play/wishes.js` (until then, wishes stay in the visitor's browser). On phones (`story/director.js`, `index.html`): the story waits for a tap so the sound starts with it, a turn-sideways card holds the clock while the phone is upright, and the touch layout keeps the prompt, the treat and wish cards and the sound button clear of the stick and buttons. Still to come: hosting.
