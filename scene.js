// Merry Christmas: a pop-up paper card of Christmas Eve (papercraft skill, 3D path). harness.js and lib/ are the kit,
// unchanged. Each part of the world lives in parts/ (one file per part); this file lays them out, adds life and runs
// the clock. Build order matters: the parts share one seeded random stream (parts/common.js).
// PAPER SPEC
// BRIEF    Christmas Eve, night, snowing. Santa and nine reindeer fly over a snowy yard: a warm log house with a
//          fireplace, a huge decorated tree, a snowman, and a boy in a red scarf (the hero, "me").
// PALETTE  snow #d3dbea / drift shadow #aab6d3 / highlight #eef2f9, pine #2f5d4a, timber #a8623a, brick #b2573d,
//          Christmas red #c8332b, gold #e6b548, cream #f4ead6, window amber #ffc45a, ink #2b2233
// LIGHT    a pale-blue moon from the upper left, blue fill, navy far haze; the warmth is the fire, windows and lights
// LENS     26 deg, 44 deg down, tilt-shift band across the yard        FORMAT 16:9, live in the browser
// GROUND   snow with torn drift patches, a trodden path from the door to the tree, the house's plank floor
// MOTION   everything rises on hinges; Santa's team circles overhead; the boy walks; snowman wanders and waves
// LIFE     snowfall + big paper snowflakes, chimney smoke, hares, twinkling lights, a flickering fire
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, rnd, reseed, between } from './parts/common.js';
import { twinkle } from './parts/lights.js';
import { path, path2, printGround } from './parts/ground.js';
import { printFirs, pine } from './parts/firs.js';
import { K, gift, drift } from './parts/props.js';
import { HOUSE, toWorld, buildHouse, animateHouse } from './parts/house.js';
import { TREE, buildTree } from './parts/tree.js';
import { buildSnowman, animateSnowman } from './parts/snowman.js';
import { HERO_AT, placeBoy, startStroll } from './parts/boy.js';
import { buildFlight, animateFlight } from './parts/santa.js';

printGround();
printFirs();

// ---- the world ------------------------------------------------------------------------------------------------------
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const yard = (x, z) => (x / 22) ** 2 + ((z + 5.5) / 10) ** 2 < 1;             // the open yard: dressed by hand
const free = (x, z, m = 0) => path.dist(x, z) > 2 + m && path2.dist(x, z) > 2.2 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const LIFE = { hares: [] };
const place = (kind, x, z, o = {}) => { const [pts, paint] = K[kind](); mark(x, z, o.keep ?? 1.4); return H.popup(pts, paint, { x, z, ...o }); };

const house = buildHouse(); { const [cx, cz] = toWorld(0, -HOUSE.d / 2); mark(cx, cz, 7.5); }
const tree = buildTree(); mark(TREE[0], TREE[1], 6.2);
const snowman = buildSnowman(-1.2, -5.6); mark(-1.2, -5.6, 3);
const flight = buildFlight(); H.spots.flight = flight.position;
[[C.red, C.gold], [C.blue, C.cream], [C.green, C.red], [C.gold, C.red], [C.cream, C.green]].forEach(([c, rb], i) => {      // presents under the tree
  const [x, z, s] = [[5.6, -7.3, 1], [7.2, -6.5, 0.8], [9.3, -6.3, 1.05], [11, -6.9, 0.75], [12.4, -7.7, 0.95]][i], [pts, paint] = gift(c, rb, 1.2 + (i % 3) * 0.3, 1.0 + (i % 2) * 0.4);
  H.popup(pts, paint, { x, z, scale: s * 1.15, solid: 0.5 }); });
place('sled', -4.6, 0.6, { yaw: 0.35, scale: 1.1, solid: 0.5 });
{ const [x, z] = toWorld(7.4, -1.6); place('woodpile', x, z, { yaw: 0.15, scale: 1.2, solid: 0.45, keep: 2.4 }); }
for (const [x, z] of [[3.2, -7.4], [-5.4, 1.9]]) { H.glowing(place('lamp', x, z, { scale: 1.15, solid: 0.3 }).group); H.lamp(x, 4.2, z + 0.4, 0.66, 10); }
for (const [x, z, yaw] of [[-3.6, -3.9, -0.3], [1.9, -0.2, 0.3], [5.6, -2.2, -0.2], [-0.4, 4.6, 0.25], [8.9, -3.9, 0.3]]) place('cane', x, z, { yaw, keep: 1, solid: 0.3 });
for (const [x, z, yaw] of [[-18.5, -1.2, 0.25], [-13.4, 0.3, 0.1], [14.5, -0.6, -0.15], [19.6, -2.2, -0.3]]) place('fence', x, z, { yaw, keep: 3, solid: 0.5 });
for (const [x, z] of [[-17.2, -5.2], [-4.6, -10.4], [16.4, -6.4], [1.6, -11.6]]) place('bush', x, z, { keep: 2.6, sway: 0.3, solid: 0.4 });
for (const [x, z] of [[15.6, -11.2], [-7.4, 2.9]]) place('rock', x, z, { keep: 2.4, solid: 0.45 });
for (const [x, z] of [[-3, -13.4], [17.5, 2.6]]) { drift(x, z); mark(x, z, 4); }
for (const [x, z] of [[13.2, 1.6], [-16.4, -9.6]]) LIFE.hares.push(place('hare', x, z, { yaw: 0, scale: 1.05 }));
// the hero, on the path in front of the yard
const hero = placeBoy(); mark(HERO_AT[0], HERO_AT[1], 2.5);

// the fill round the yard: firs in woods, small groups between them, only where a camera can see
reseed(202);
const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
const lush = (x, z) => 0.5 + 0.26 * Math.sin(x * 0.13 + 1.3) * Math.sin(z * 0.15 + 0.4) + 0.16 * Math.sin(x * 0.22 + z * 0.16 + 2.2);
const SMALL = ['bush', 'rock', 'tuft', 'tuft', 'birch', 'bush', 'tuft'];
for (let gz = -46; gz <= 20; gz += 3.4) for (let gx = -50; gx <= 50; gx += 3.4) {
  reseed(cellSeed(gx, gz, 19));
  const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
  if (!H.inReach(x, z, 0.12, 4) || yard(x, z) || !free(x, z, 0.8)) continue;
  const front = z > 3;                                                        // keep the foreground low: nothing tall before the yard
  if (l > 0.44 && !(front && Math.abs(x) < 26)) { pine(x, z); mark(x, z, 2.6); }
  else if (l > 0.3 || rnd() < 0.5) { const k = SMALL[Math.floor(rnd() * SMALL.length)];
    if (k === 'birch') { if (!front) H.popup(...K.birch(), { x, z, cross: true, sway: 0.4, solid: 0.4 }); }
    else if (l < 0.2 && !front) { drift(x, z, { w: between(4.5, 6.5), h: between(2, 3) }); mark(x, z, 3.6); }
    else H.popup(...K[k](), { x, z, scale: between(0.8, 1.1), sway: k === 'bush' ? 0.3 : 0 }); }
}
reseed(303);                                                                 // big blurred firs across the bottom edge: the miniature scale
for (const [sx, dz, s] of [[-1.05, 5.5, 1.9], [-0.55, 8, 1.5], [1.06, 6.5, 2.0], [0.5, 8.6, 1.4]]) { const p = H.groundAt(sx, -1); if (p) pine(p.x, p.z + dz, s); }

// ---- a living world ---------------------------------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 24, wind: [0.9, 0.3] });
life.fallers({ count: 460, cut: 'flake', colors: ['#ffffff', '#f3f6fc', '#dfe7f6'], size: [0.07, 0.12], fall: [0.8, 1.4], sway: 0.27, land: 2.6 });
life.fallers({ count: 46, cut: 'flake', colors: ['#ffffff', '#eaf0fb'], size: [0.2, 0.32], fall: [0.45, 0.8], sway: 0.5, tumble: 0.9, land: 4 });   // big paper snowflakes
life.puffs({ at: [house.userData.chimneyTop], perEmitter: 4, life: 4.5, rise: 0.45, size: [0.2, 0.5], colors: ['#eef1f8', '#dfe5f2'], night: 1 });
life.critter(snowman.group, { behaviour: 'graze', roam: 1.1, speed: 0.5, hero: hero.group.position, walk: H.walk, hop: 0.05, rock: 0.09, solid: 0.3 });
for (const h of LIFE.hares) life.critter(h.group, { behaviour: 'shy', hero: hero.group.position, walk: H.walk, roam: 1.4 });
life.reset(H.target);
H.onRestart(() => life.reset(H.target));

const stroll = startStroll();
H.onStep((t, dt) => {
  life.update(dt, H.target);
  animateFlight(t);
  twinkle(t);
  animateHouse(t);
  animateSnowman(t);
  stroll(t, dt);
});

H.start();
