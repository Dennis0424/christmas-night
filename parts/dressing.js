// The village dressing (integrator): the generated yard, roadside, woodland, rink and lookout pieces (art/BRIEF.md
// sheets 15-19) that fill the ground between the zones, and the animals that wander it. Every piece is one cutout card:
// each kind is printed once and every repeat is a copy sharing its textures. Its own random stream (P2.rng).
//   put(name, x, z, opts)  stands one piece (the fill in scene.js uses it for its bushes, rocks and birches)
//   placed                 [x, z, r] of every piece put, for the fill to keep clear of
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, TAU } from './common.js';
import { cutout } from './boy.js';
import { VILLAGE, ZONES, PATHS, GIFT_SPOTS, inRect, inZone, pathDist } from './map.js';
import { houses } from './village.js';

// every piece: [sheet, height in world units (the boy is ~3.9), cross: upright and round, seen from every side]
// (an animal's frames share one scale, so their heights follow the art's pixel heights)
const S15 = '15-yard-items', S16 = '16-nature', S17 = '17-wildlife', S18 = '18-rink', S19 = '19-wishing-tree-viewpoint';
export const KIT = {
  mailbox: [S15, 2.4], woodpile: [S15, 1.9], barrel: [S15, 1.6], crates: [S15, 2.2], 'bird-feeder': [S15, 3.0],
  wheelbarrow: [S15, 1.5], well: [S15, 4.0], sign: [S15, 2.8],
  bush: [S16, 2.3], holly: [S16, 2.1], rock: [S16, 1.9], stump: [S16, 1.4], birch: [S16, 7.5, true], 'fir-small': [S16, 4.4, true],
  hedge: [S16, 1.7], snowballs: [S16, 1.3],
  'fox-stand': [S17, 1.5], 'fox-trot': [S17, 1.44], 'deer-stand': [S17, 3.4], 'deer-graze': [S17, 2.07],
  'hare-sit': [S17, 1.1], 'hare-hop': [S17, 0.99], owl: [S17, 1.3], robin: [S17, 0.55],
  'skater-girl': [S18, 3.45], 'skater-man': [S18, 3.55], 'skater-couple': [S18, 3.5], 'skater-child': [S18, 2.8],
  barrier: [S18, 1.7], 'bench-skates': [S18, 2.3], 'skate-hut': [S18, 5.4], 'lantern-pole': [S18, 6.0],
  'wish-tree': [S19, 13, true], 'tag-table': [S19, 2.4], telescope: [S19, 3.0], railing: [S19, 2.3], 'stone-wall': [S19, 1.8], shelter: [S19, 5.6],
};
const IMG = Object.fromEntries(await Promise.all(Object.entries(KIT).map(async ([n, [sheet]]) => [n, await cutout(`${sheet}/${n}`)])));
const rng = P2.rng(4507), pick = (a) => a[Math.floor(rng() * a.length)];
const at = (x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];   // local -> world
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- one print per kind, copies for every repeat (village.js does the same for its street pieces) -------------------
const lit = (img, [x0, y0, x1, y1]) => {   // the lantern's glow mask: white where its paper shade is, inside a box (fractions)
  const c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight, g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < w * h; i++) { const x = (i % w) / w, y = Math.floor(i / w) / h, on = p[i * 4 + 3] > 128 && x >= x0 && x <= x1 && y >= y0 && y <= y1 && p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] > 560;
    p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = on ? 255 : 0; p[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
};
const TPL = {};
function tpl(n) {
  if (TPL[n]) return TPL[n];
  const [, height, cross] = KIT[n], o = { height, paper: H.paper, rim: 0, back: 'mirror', cross: !!cross };
  if (n === 'lantern-pole') Object.assign(o, { glow: lit(IMG[n], [0.55, 0.3, 1, 0.9]), glowColor: '#ffd27a' });
  TPL[n] = imageCard(IMG[n], o);
  if (o.glow) H.glowing(TPL[n]);   // the copies share these materials: the mood lights them all
  return TPL[n];
}
function copy(n) {
  const T = tpl(n), c = T.clone(), src = [], dst = [];
  T.traverse((o) => src.push(o)); c.traverse((o) => dst.push(o));
  src.forEach((o, i) => { dst[i].customDepthMaterial = o.customDepthMaterial; });   // clone() drops the shadow cut to the silhouette
  c.userData = { card: T.userData.card };
  if (T.userData.follow) c.userData.follow = (p) => { T.userData.follow(p); c.children[1].rotation.y = T.children[1].rotation.y; c.children[2].rotation.y = T.children[2].rotation.y; };
  return c;
}
const widthOf = (n, scale = 1) => tpl(n).userData.card.width * scale;

// ---- standing a piece, and where one fits ----------------------------------------------------------------------------
export const placed = [];
/** Stands piece n at (x, z). wall: r blocks the walk along its width (a barrier, a railing); solid: a round blocker. */
export function put(n, x, z, { yaw = (rng() - 0.5) * 0.5, wall = 0, solid = 0, sway = 0, scale = 1, node = null } = {}) {
  const height = KIT[n][1] * scale;
  const h = H.popup(null, null, { node: node || copy(n), height, x, z, yaw, sway, scale: node ? 1 : scale, solid, sight: false });
  if (wall) { const s = widthOf(n, scale) / 2 - wall, [ax, az] = at(x, z, yaw, -s, 0), [bx, bz] = at(x, z, yaw, s, 0); H.walk.wall(ax, az, bx, bz, { r: wall, name: n }); }
  placed.push([x, z, Math.max(0.8, widthOf(n, scale) * 0.45)]);
  return h;
}
let anchors = [];   // what stood before the dressing began: every hinge, the gift spots
const inHouse = (x, z, m) => houses.some((b) => { const dx = x - b.x, dz = z - b.z, u = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw), v = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw);
  return Math.abs(u) < b.w / 2 + m && v > -b.d - m && v < 0.8 + m; });
const free = (x, z, r, zones = false) => inRect(VILLAGE, x, z, -2) && (zones || !inZone(x, z, 1.5)) && pathDist(x, z) > r + 1.7 && !inHouse(x, z, r)
  && !H.walk.why(x, z, 0, false) && anchors.every(([ax, az, ar]) => Math.hypot(x - ax, z - az) > r + ar) && placed.every(([ax, az, ar]) => Math.hypot(x - ax, z - az) > r + ar);
// a small group round (x, z): the first piece there, the rest beside it, each only where it fits
const group = (kinds, x, z, zones = false) => { let n = 0; kinds.forEach((k, i) => { const a = rng() * TAU, d = i ? 1.6 + rng() * 0.8 : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.6;
  if (free(px, pz, 0.9, zones)) { put(k, px, pz, { sway: k === 'bush' || k === 'holly' ? 0.3 : 0, solid: 0.35 }); n++; } }); return n; };

// ---- the animals: life's critters; a two-frame animal shows its moving frame while it moves -----------------------------
let life = null, heroAt = null;
const movers = [];   // { h, still, moving, last: [x, z] }
function animal(still, moving, x, z, behaviour, o = {}) {
  if (!free(x, z, 0.6, true)) return null;
  const node = new H.THREE.Group(), a = copy(still), b = moving ? copy(moving) : null;
  node.add(a); if (b) { node.add(b); b.visible = false; }
  a.position.y = o.lift || 0;   // an owl sits on its stump
  const h = put(still, x, z, { yaw: 0, node });
  life.critter(h.group, { behaviour, hero: heroAt, walk: H.walk, ...o });
  if (b) movers.push({ h, still: a, moving: b, last: [x, z] });
  return h;
}

// ---- the yards: a woodpile against a wall, a mailbox by the path, one more thing by the other corner -------------------
let feeders = [];
function yards() {
  for (const b of houses) {
    const s = rng() < 0.5 ? -1 : 1, other = pick(['barrel', 'crates', 'wheelbarrow', 'bird-feeder', 'snowballs', 'crates', 'bird-feeder']);
    for (const [n, lx, lz, r] of [['woodpile', s * (b.w / 2 + 1.5), -b.d * 0.45, 1.2], [other, -s * (b.w / 2 + 1.4), 0.4, 1.0], ['mailbox', s * (b.w / 2 - 0.4), 2.4, 0.5]]) {
      const [x, z] = at(b.x, b.z, b.yaw, lx, lz);
      if (!free(x, z, r, true)) continue;
      put(n, x, z, { yaw: b.yaw + (rng() - 0.5) * 0.3, solid: r * 0.5 });
      if (n === 'bird-feeder') feeders.push([x, z]);
    }
  }
}

// ---- the roads: a small group every ~10 units, side to side; and open meadow groups between the zones ------------------
const ROADSIDE = [['bush', 'holly'], ['rock', 'stump'], ['snowballs'], ['hedge'], ['barrel', 'crates'], ['holly', 'rock'], ['bush', 'stump'], ['fir-small', 'bush'], ['woodpile']];
const MEADOW = [['fir-small', 'bush', 'rock'], ['birch', 'stump'], ['holly', 'rock', 'bush'], ['hedge', 'holly'], ['fir-small', 'fir-small', 'stump'], ['birch', 'bush'], ['snowballs', 'rock']];
function roads() {
  let g = 0;
  for (const p of Object.values(PATHS)) {
    let side = rng() < 0.5 ? -1 : 1, next = 4;
    for (let i = 1, run = 0; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
      for (; next < run + L; next += 9 + rng() * 4) {
        const s = next - run, off = 3.4 + rng() * 1.4, x = ax + tx * s - tz * off * side, z = az + tz * s + tx * off * side;
        if (group(ROADSIDE[g % ROADSIDE.length], x, z)) g++;
        side = -side;
      }
      run += L;
    }
  }
}
function meadows() {
  for (let z = VILLAGE.z0 + 5; z < VILLAGE.z1 - 3; z += 8) for (let x = VILLAGE.x0 + 5; x < VILLAGE.x1 - 4; x += 8) {
    const px = x + (rng() - 0.5) * 4, pz = z + (rng() - 0.5) * 4;
    if (rng() < 0.5 && free(px, pz, 2.2) && pathDist(px, pz) > 5) group(pick(MEADOW), px, pz);
  }
}

// ---- the Ice Skating Rink: printed ice (ground.js), a barrier on the near and far arcs, skaters, the hire hut --------------
const skaters = [];
function rink() {
  const R = ZONES.rink, a = 9.8, b = 7.6, n = 18;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n * TAU, x = R.x + a * Math.cos(t), z = R.z + b * Math.sin(t);
    let yaw = Math.atan2(-b * Math.cos(t), -a * Math.sin(t)); if (Math.cos(yaw) < 0) yaw += Math.PI;   // its +x along the arc, its face to the lens
    if (Math.abs(wrapA(yaw)) > 0.9) continue;                                                           // the sides would be edge-on: left open
    put('barrier', x, z, { yaw: wrapA(yaw), wall: 0.3 });
  }
  put('skate-hut', 35.2, -9.6, { yaw: 0.25, wall: 0.5 });
  put('bench-skates', 48.5, -9.4, { yaw: -0.2, wall: 0.4 });
  put('sign', 30.2, -18.6, { yaw: 0.2, solid: 0.3 });
  for (const [x, z] of [[31.4, -13.2], [53, -15.5], [46, -29.6]]) put('lantern-pole', x, z, { yaw: (rng() - 0.5) * 0.3, solid: 0.3 });
  // round the ice, the way a rink goes (life's 'float': an ellipse round home, the paper flip at each end)
  for (const [n, roam, speed] of [['skater-girl', 2.15, 0.85], ['skater-man', 1.75, 0.95], ['skater-couple', 1.4, 0.6]]) {
    const h = put(n, R.x, R.z, { yaw: 0 }); life.critter(h.group, { behaviour: 'float', roam, speed });
  }
  const child = copy('skater-child'); put('skater-child', R.x - 3.5, R.z + 4.6, { yaw: 0.1, node: child });   // wobbling by the near barrier
  skaters.push(child);
}

// ---- the Wishing Tree: the ribbon tree, the table of blank tags, a low stone wall behind, lanterns ---------------------------
export let wishTree = null;                   // the ribbon tree's cross card: play/wishes.js ties the wish tags onto it
export const TAG_TABLE = [31, -91.2, 0.2];    // x, z, yaw
function wishing() {
  const W = ZONES.wishingTree;
  wishTree = copy('wish-tree');
  put('wish-tree', W.x + 1, W.z - 1.5, { yaw: Math.PI / 4, solid: 1.2, sway: 0.05, node: wishTree });   // yaw: wishes.js picks the faces that look south
  put('tag-table', TAG_TABLE[0], TAG_TABLE[1], { yaw: TAG_TABLE[2], wall: 0.5 });
  for (const [x, z, yaw] of [[30.5, -103, 0.3], [34.4, -104.2, 0.08], [38.4, -104.3, -0.06], [42.3, -103.2, -0.3]]) put('stone-wall', x, z, { yaw, wall: 0.35 });
  for (const [x, z] of [[29.4, -97], [44.2, -92.4]]) put('lantern-pole', x, z, { yaw: 0, solid: 0.3 });
  for (const [x, z] of [[40.6, -90.6], [43.2, -95.8]]) put('stump', x, z, { solid: 0.4 });
  for (const [x, z] of [[45, -99.5], [28.2, -100.5]]) put('holly', x, z, { sway: 0.3, solid: 0.4 });
  put('sign', 29.6, -89.4, { yaw: 0.15, solid: 0.3 });
}

// ---- the Mountain Viewpoint: a railing at the edge of the world, a telescope, the shelter, stone walls -------------------
function viewpoint() {
  for (const x of [-6, -2, 2, 6]) put('railing', x, -104, { yaw: 0, wall: 0.3 });
  put('stone-wall', -9.6, -102.8, { yaw: 0.45, wall: 0.35 }); put('stone-wall', 9.6, -102.8, { yaw: -0.45, wall: 0.35 });
  put('telescope', 2.6, -101.6, { yaw: 0, solid: 0.4 });
  put('shelter', -5.6, -95.8, { yaw: 0.25, wall: 0.6 });
  put('sign', 3, -89.2, { yaw: -0.15, solid: 0.3 });
  put('fir-small', 7.5, -94, { solid: 0.5 }); put('bush', 6.2, -92.2, { sway: 0.3 });
}

// ---- the wildlife: hares in the yard and the meadows, foxes and deer at the woods' edge, owls on stumps, robins at feeders --
function wildlife() {
  for (const [x, z] of [[13.2, 1.6], [-16.4, -9.6], [-48, -50], [47, -88], [-30, -4]]) animal('hare-sit', 'hare-hop', x, z, 'shy', { roam: 1.4 });
  for (const [x, z] of [[-55, -78], [53, -50], [-56, -14]]) animal('fox-stand', 'fox-trot', x, z, 'shy', { roam: 2.4, speed: 0.8 });
  for (const [x, z] of [[-22, -100], [-27.5, -97.5], [52, -98], [-56, -96]]) animal('deer-graze', 'deer-stand', x, z, 'graze', { roam: 1.6, speed: 0.4 });
  for (const f of feeders.slice(0, 4)) for (let i = 0; i < 2; i++) animal('robin', null, f[0] + (i ? 1.1 : -1), f[1] + 0.9, 'peck', { roam: 0.6 });
  let owls = 0;   // an owl on a stump at the meadows' edge
  for (let k = 0; k < 60 && owls < 3; k++) {
    const x = VILLAGE.x0 + 6 + rng() * (VILLAGE.x1 - VILLAGE.x0 - 12), z = VILLAGE.z0 + 6 + rng() * (VILLAGE.z1 - VILLAGE.z0 - 12);
    if (!free(x, z, 1.4) || pathDist(x, z) < 6) continue;
    put('stump', x, z, { solid: 0.4 }); placed.pop();
    animal('owl', null, x, z + 0.05, 'perch', { lift: KIT.stump[1] * 0.8 }); owls++;
  }
}

export function build(S, hero) {
  heroAt = hero;
  anchors = [...H.hinges.map((h) => [h.group.position.x, h.group.position.z, 1.1]), ...GIFT_SPOTS.map(([x, z]) => [x, z, 2.2])];
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 4508, wind: [0.9, 0.3] });
  yards(); rink(); wishing(); viewpoint(); roads(); meadows(); wildlife();
  life.reset(); H.onRestart(() => life.reset());
}
export function update(t, dt) {
  if (!life) return;
  life.update(dt);
  for (const m of movers) {   // the moving frame while it travels, the still one when it stops
    const p = m.h.group.position, go = Math.hypot(p.x - m.last[0], p.z - m.last[1]) > 1e-3;
    m.moving.visible = go; m.still.visible = !go; m.last[0] = p.x; m.last[1] = p.z;
  }
  for (const c of skaters) c.rotation.z = 0.09 * Math.sin(t * 4.2) + 0.04 * Math.sin(t * 7.3);   // the wobble
}
