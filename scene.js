// Christmas Night: a papercraft Christmas story and a village to explore (papercraft skill, 3D path). harness.js and
// lib/ are the kit, unchanged. This file wires everything together and nobody else edits it: the yard is dressed
// here, every part and play module is built in a fixed order, the fill goes round the village, life runs, the story
// registers, and the clock runs them all. PLAN.md says who owns which file. The parts share one seeded random stream
// (parts/common.js) for the yard and the fill; every other module seeds its own.
// PAPER SPEC
// BRIEF    Christmas Eve into Christmas Day, night, snowing. A boy in a red scarf ("me") decorates his log house, steps
//          out at midnight under fireworks and Santa's sleigh, walks to the village square; then the village is his.
// PALETTE  snow #d3dbea / drift shadow #aab6d3 / highlight #eef2f9, pine #2f5d4a, timber #a8623a, brick #b2573d,
//          Christmas red #c8332b, gold #e6b548, cream #f4ead6, window amber #ffc45a, ink #2b2233
// LIGHT    a pale-blue moon from the upper left, blue fill, navy far haze; the warmth is the fire, windows and lights
// LENS     26 deg, 44 deg down in exploration; the story's own shots (story/)          FORMAT 16:9, live in the browser
// GROUND   snow with torn drift patches, trodden paths between the zones (parts/map.js), the trampled square
// MOTION   everything rises on hinges; the story's camera; the boy walks, runs, jumps; Santa and fireworks overhead
// LIFE     snowfall + big paper snowflakes, chimney smoke, residents, skaters, hares, foxes, deer, owls, robins (dressing.js), lights, the fire
import { createLife } from 'papercraft/lib/paper-life.js';
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, rnd, reseed, between } from './parts/common.js';
import { VILLAGE, inZone, pathDist, lotDist } from './parts/map.js';
import { twinkle } from './parts/lights.js';
import { printGround } from './parts/ground.js';
import { printFirs, pine } from './parts/firs.js';
import { K, drift } from './parts/props.js';
import { HOUSE, toWorld, buildHouse, animateHouse } from './parts/house.js';
import { TREE, TREE_SCALE, buildTree } from './parts/tree.js';
import { buildSnowman, animateSnowman } from './parts/snowman.js';
import * as boy from './parts/boy.js';
import * as santa from './parts/santa.js';
import * as sky from './parts/sky.js';
import * as village from './parts/village.js';
import * as interior from './parts/interior.js';
import * as people from './parts/people.js';
import * as fireworks from './parts/fireworks.js';
import * as aurora from './parts/aurora.js';
import * as dressing from './parts/dressing.js';
import * as trail from './parts/trail.js';
import * as controls from './play/controls.js';
import * as housePlay from './play/house.js';
import * as playground from './play/playground.js';
import * as gifts from './play/gifts.js';
import * as snowball from './play/snowball.js';
import * as rink from './play/rink.js';
import * as lookout from './play/lookout.js';
import * as market from './play/market.js';
import * as wishes from './play/wishes.js';
import * as baubles from './play/baubles.js';
import * as carols from './play/carols.js';
import * as giving from './play/giving.js';
import * as sound from './audio/sound.js';
import * as score from './audio/score.js';
import * as ch1 from './story/ch1.js';
import * as ch2 from './story/ch2.js';
import * as ch3 from './story/ch3.js';
import { S, install, begin, update as storyUpdate } from './story/director.js';

printGround();
printFirs();

// ---- the yard round the house -----------------------------------------------------------------------------------------
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const place = (kind, x, z, o = {}) => { mark(x, z, o.keep ?? 1.4); if (dressing.KIT[kind]) return dressing.put(kind, x, z, o); const [pts, paint] = K[kind](); return H.popup(pts, paint, { x, z, ...o }); };

const house = buildHouse(); { const [cx, cz] = toWorld(0, -HOUSE.d / 2); mark(cx, cz, 7.5); }
const tree = buildTree(); mark(TREE[0], TREE[1], 6.2 * TREE_SCALE / 1.22);
const snowman = buildSnowman(-1.2, -5.6); mark(-1.2, -5.6, 3);
{ const k = TREE_SCALE / 1.22, P = await Promise.all(['red', 'cream', 'blue', 'gold', 'striped'].map((c) => boy.cutout(`13-presents/present-${c}`)));   // presents under the giant tree
  [[-3.4, 2.7, 1.5], [-1.8, 3.5, 1.15], [0.3, 3.7, 1.6], [2, 3.1, 1.1], [3.4, 2.3, 1.4]].forEach(([ox, oz, h], i) =>
    H.popup(null, null, { node: imageCard(P[i], { height: h * k, paper: H.paper, back: 'mirror' }), height: h * k, x: TREE[0] + ox * k, z: TREE[1] + oz * k, yaw: (i - 2) * 0.12, solid: 0.5 * k })); }
place('sled', -4.6, 0.6, { yaw: 0.35, scale: 1.1, solid: 0.5 });
{ const [x, z] = toWorld(7.4, -1.6); place('woodpile', x, z, { yaw: 0.15, scale: 1.2, solid: 0.45, keep: 2.4 }); }
for (const [x, z] of [[6.8, -8.6], [-5.4, 1.9]]) { H.glowing(place('lamp', x, z, { scale: 1.15, solid: 0.3 }).group); H.lamp(x, 4.2, z + 0.4, 0.66, 10); }
for (const [x, z, yaw] of [[-3.6, -3.9, -0.3], [1.9, -0.2, 0.3], [5.6, -2.2, -0.2], [-0.4, 4.6, 0.25], [8.9, -3.9, 0.3]]) place('cane', x, z, { yaw, keep: 1, solid: 0.3 });
for (const [x, z, yaw] of [[-18.5, -1.2, 0.25], [-13.4, 0.3, 0.1], [14.5, -0.6, -0.15], [19.6, -2.2, -0.3]]) place('fence', x, z, { yaw, keep: 3, solid: 0.5 });
for (const [x, z] of [[-17.2, -5.2], [-4.6, -10.4], [16.4, -6.4], [8.4, -12.4]]) place('bush', x, z, { keep: 2.6, sway: 0.3, solid: 0.4 });
for (const [x, z] of [[15.6, -11.2], [-7.4, 2.9]]) place('rock', x, z, { keep: 2.4, solid: 0.45 });
for (const [x, z] of [[-3, -13.4], [17.5, 2.6]]) { drift(x, z); mark(x, z, 4); }
const hero = boy.placeBoy();

// ---- every other part and play module (each seeds its own random) -----------------------------------------------------
const MODULES = [sky, village, interior, people, santa, fireworks, aurora, housePlay, playground, gifts, snowball, market, lookout, wishes, baubles, carols, giving, sound, score, boy, dressing, rink, trail];   // rink glides him before trail stamps
for (const m of [sky, village, interior, people, fireworks, aurora, housePlay, playground, gifts, snowball, sound, score]) m.build(S);
H.spots.flight = santa.build(S).position;
dressing.build(S, hero.group.position);                                      // yards, roadsides, meadows, rink, wishing tree, viewpoint, animals
for (const [x, z, r] of dressing.placed) mark(x, z, r);
for (const m of [market, lookout, wishes, baubles, carols, giving, rink, trail]) m.build(S);   // round 2: the market, the telescope, wishes, baubles, carols, presents, skating, footprints

// ---- the fill: woods round the village, a few groups inside it, never on a zone, a lot or a path ------------------------
reseed(202);
const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
const lush = (x, z) => 0.5 + 0.26 * Math.sin(x * 0.13 + 1.3) * Math.sin(z * 0.15 + 0.4) + 0.16 * Math.sin(x * 0.22 + z * 0.16 + 2.2);
const SMALL = ['bush', 'rock', 'tuft', 'holly', 'birch', 'stump', 'tuft', 'fir-small', 'hedge'];
const V = VILLAGE, outside = (x, z) => Math.max(V.x0 - x, x - V.x1, V.z0 - z, z - V.z1, 0);   // how far past the village edge
const free = (x, z, m) => !inZone(x, z, 1.5 + m) && pathDist(x, z) > 2.4 + m && lotDist(x, z) > 7.5 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
for (let gz = V.z0 - 30; gz <= V.z1 + 22; gz += 4.2) for (let gx = V.x0 - 30; gx <= V.x1 + 30; gx += 4.2) {
  reseed(cellSeed(gx, gz, 19));
  const x = gx + (rnd() - 0.5) * 3.2, z = gz + (rnd() - 0.5) * 3.2, l = lush(x, z), out = outside(x, z) > 1, front = z > 3 && Math.abs(x) < 26;
  if (!free(x, z, 0.8)) continue;
  if (!front && l > (out ? 0.3 : 0.66)) { pine(x, z); continue; }                 // the woods: thick outside, a few inside
  if (rnd() > (out ? 0.35 : 0.2)) continue;
  const k = SMALL[Math.floor(rnd() * SMALL.length)];
  if (k === 'birch' || k === 'fir-small') { if (!front) dressing.put(k, x, z, { scale: between(0.85, 1.15), sway: 0.3, solid: 0.4 }); }
  else if (l < 0.2 && !front) drift(x, z, { w: between(4.5, 6.5), h: between(2, 3) });
  else if (k === 'tuft') H.popup(...K.tuft(), { x, z, scale: between(0.8, 1.1) });
  else dressing.put(k, x, z, { scale: between(0.8, 1.1), sway: k === 'bush' || k === 'holly' ? 0.3 : 0 });
}
reseed(303);                                                                 // big blurred firs across the bottom edge: the miniature scale
for (const [sx, dz, s] of [[-1.05, 5.5, 1.9], [-0.55, 8, 1.5], [1.06, 6.5, 2.0], [0.5, 8.6, 1.4]]) { const p = H.groundAt(sx, -1); if (p) pine(p.x, p.z + dz, s); }

// ---- a living world ---------------------------------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 24, wind: [0.9, 0.3] });
life.fallers({ count: 460, cut: 'flake', colors: ['#ffffff', '#f3f6fc', '#dfe7f6'], size: [0.07, 0.12], fall: [0.8, 1.4], sway: 0.27, land: 2.6 });
life.fallers({ count: 46, cut: 'flake', colors: ['#ffffff', '#eaf0fb'], size: [0.2, 0.32], fall: [0.45, 0.8], sway: 0.5, tumble: 0.9, land: 4 });   // big paper snowflakes
life.puffs({ at: [house.userData.chimneyTop], perEmitter: 4, life: 4.5, rise: 0.45, size: [0.2, 0.5], colors: ['#eef1f8', '#dfe5f2'], night: 1 });
life.critter(snowman.group, { behaviour: 'graze', roam: 1.1, speed: 0.5, hero: hero.group.position, walk: H.walk, hop: 0.05, rock: 0.09, solid: 0.3 });
const snowAt = () => S.snowAt || H.target;                                    // indoors the interior moves the snow outside
life.reset(snowAt());
H.onRestart(() => life.reset(snowAt()));

// ---- the story, then the clock ----------------------------------------------------------------------------------------
for (const ch of [ch1, ch2, ch3]) ch.register(S);
install();
H.onStep((t, dt) => {
  storyUpdate(t);
  life.update(dt, snowAt());
  twinkle(t);
  animateHouse(t);
  animateSnowman(t);
  for (const m of MODULES) m.update?.(t, dt, S);
  controls.update(t, dt);
});

// ---- the prints go to the graphics card and their canvases are let go ------------------------------------------------
// Nothing repaints a texture once it is built, and holding both copies of ~1100 prints (~0.4 GB on a desktop) is what
// made laptops' and phones' browsers give up. Prints made later (wish tags, baubles) keep their canvas. A lost context
// cannot upload them again, so the page reloads once; a second loss says what to try (index.html's card).
{
  const uses = new Map();
  H.scene.traverse((o) => { for (const m of [o.material, o.customDepthMaterial, o.customDistanceMaterial].flat()) if (m) for (const k in m) {
    const t = m[k]; if (t?.isTexture && t.image instanceof HTMLCanvasElement) { if (!uses.has(t.image)) uses.set(t.image, new Set()); uses.get(t.image).add(t); } } });
  for (const [c, ts] of uses) { for (const t of ts) H.renderer.initTexture(t); c.width = c.height = 1; }
  H.renderer.domElement.addEventListener('webglcontextlost', () => {
    if (sessionStorage.getItem('cn-lost')) { if (typeof noGL === 'function') noGL(); } else { sessionStorage.setItem('cn-lost', 1); location.reload(); }
  });
}
H.start();
begin();
