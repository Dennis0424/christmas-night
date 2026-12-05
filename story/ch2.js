// Chapter II (session B): scenes 04-05, midnight outside (story/timeline.js has the times).
//  04 Christmas Has Arrived: fireworks over the village at the stroke of twelve; the house door swings open, a gust of
//     snow blows in, the boy steps out in his coat and scarf leaving footprints, stops to watch, walks to the road; the
//     camera follows him from behind and cranes up to reveal the village under the fireworks.
//  05 Santa Claus Appears: the camera tilts up to the sky; a red light between the clouds, the team across the moon
//     trailing gold, a wave over the village, away north-east until a cloud takes it; the gold flips into glowing
//     snowflakes as the music begins, and the camera comes down slowly to the street (the boy on the road for 06).
// The door, the gust and the footprints are this chapter's own pieces. The sky shots open the lens a little (less far
// haze, a wider sharp band) and hand it back exactly as the night set it by the end of scene 05.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE, EVE } from '../parts/common.js';
import { HOUSE, DOOR, DOOR_X, toWorld } from '../parts/house.js';
import * as boy from '../parts/boy.js';
import { storyFlight } from '../parts/santa.js';
import { MOON, MOON_CAM } from '../parts/sky.js';
import { T, MIDNIGHT } from './timeline.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ease = (k) => k * k * (3 - 2 * k), cl = (x) => Math.min(1, Math.max(0, x));
const pc = () => window.__papercraft, V = (v) => [v.x, v.y, v.z];
const at = (lx, y, lz) => { const [x, z] = toWorld(lx, lz); return [x, y, z]; };              // a point in the house's frame
const OPEN = 80.3, PLACE = 81.6, OUT = at(-1.0, 0, 5.2), ROAD = [[-1, -1.6], [3.2, -5.3]];

// ---- the lens per shot: w = 0 the night set's own, 1 the sky's (far haze held back, a wider sharp band) ---------------
const LENS0 = { focusBand: 0.3, ramp: 0.3, maxBlur: 18, hazeStart: EVE.post.hazeStart, hazeEnd: EVE.post.hazeEnd, hazeAmount: EVE.post.hazeAmount };
const SKYL = { focusBand: 0.62, ramp: 0.5, maxBlur: 7, hazeStart: 70, hazeEnd: 260, hazeAmount: 0.45 };
const lens = (post, w) => { for (const k in LENS0) post.o[k] = LENS0[k] + (SKYL[k] - LENS0[k]) * w; post.apply(); };
const snowAt = new THREE.Vector3();

// ---- the door: a planked arch on a hinge at the arch's right side, swinging out (paper on a crease) ------------------
let door = null;
function buildDoor() {
  const rx = (DOOR.x1 - DOOR.x0) / 2 - 0.06, cx = -rx - 0.06, top = DOOR.yr - DOOR.y0, pts = [[-0.06, 0]];
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; pts.push([cx + Math.cos(a) * rx, top + Math.sin(a) * (DOOR.ry - 0.06)]); }
  pts.push([cx - rx, 0]);
  const card = makeCard(pts, { ...H.cardOpts(HOUSE.x, HOUSE.z), thickness: 0.12, edgeWidth: 0.07, folds: ['right'], back: 'mirror', contact: { amount: 0.15, height: 0.5 }, paint: (P) => {
    const { box } = P, n = 6, pw = box.w / n;
    P.fill('#5a2c18'); P.felt(0.7);
    P.layer((g) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#8a4a2a' : '#7c4126'; D.rect(g, box.x0 + i * pw + 0.04, -1, pw - 0.08, box.h + 2, 0.06); } }, '#8a4a2a', { lip: 0.8, depth: 0.6 });
    P.layer((g) => { for (const y of [0.9, 3.0]) D.rect(g, box.x0 + 0.2, y, box.w - 0.4, 0.28, 0.08); }, '#6a3520', { lip: 0.7 });              // the ledges
    P.layer((g) => { for (const y of [0.85, 2.95]) { D.rect(g, -1.5, y + 0.06, 1.42, 0.16, 0.06); D.ell(g, -1.5, y + 0.14, 0.13, 0.13); } }, C.ink, { lip: 0.5, depth: 0.5 });   // strap hinges
    P.layer((g) => { D.ell(g, cx, 3.55, 0.55, 0.42); }, '#57301e', { lip: 0.8 });
    const pane = (g) => D.ell(g, cx, 3.55, 0.4, 0.3); P.layer(pane, C.window, { lip: 0, shadow: 0.6 }); P.glow(pane);
    P.layer((g) => { g.lineWidth = 0.22; g.beginPath(); g.arc(cx, 2.05, 0.48, 0, Math.PI * 2); g.stroke(); }, C.green, { lip: 0.9 });          // a wreath
    P.layer((g) => { D.ell(g, cx - 0.17, 1.62, 0.17, 0.1, 0.5); D.ell(g, cx + 0.17, 1.62, 0.17, 0.1, -0.5); D.ell(g, cx, 1.62, 0.07, 0.07); }, C.red, { depth: 0.6 });
    P.layer((g) => D.ell(g, box.x0 + 0.45, 1.9, 0.12, 0.12), C.gold, { lip: 1, depth: 0.5 });                                              // the knob
    P.innerShade('#2a1408', { alpha: 0.3, blurPx: 10 });
  } });
  H.glowing(card);
  const [x, y, z] = at(DOOR.x1, DOOR.y0, 0.1);
  door = new THREE.Group(); door.position.set(x, y, z); door.add(card); H.scene.add(door);
}
const swing = (t, S) => {
  if (S.mode === 'explore') return 1.75;
  const u = t - OPEN; return u <= 0 ? 0 : 1.75 * (1 - Math.exp(-4 * u) * Math.cos(5.5 * u));
};

// ---- the gust: paper flakes swirling in at the open door, then the warm dark takes them -------------------------------
const GUST = 40, GUST_T = OPEN + 0.15;
let gust = null;
function buildGust() {
  const pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, s = i % 2 ? 0.2 : 0.5; pts.push(new THREE.Vector2(Math.cos(a) * s, Math.sin(a) * s)); }
  gust = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), new THREE.MeshLambertMaterial({ color: '#f4f7fd', side: THREE.DoubleSide }), GUST);
  gust.frustumCulled = false; gust.castShadow = false; gust.count = 0; gust.instanceMatrix.setUsage(THREE.DynamicDrawUsage); H.scene.add(gust);
}
const _o = new THREE.Object3D();
function drawGust(t, S) {
  let n = 0;
  if (S.mode === 'story') for (let i = 0; i < GUST; i++) {
    const q = P2.rng(400 + i), delay = q() * 0.7, dur = 0.9 + q() * 0.7, u = (t - GUST_T - delay) / dur;
    if (u < 0 || u > 1) continue;
    const s = ease(u), a = at(-1.5 + (q() - 0.5) * 8, 0.4 + q() * 3.8, 4 + q() * 6), b = at(-1.5 + (q() - 0.5) * 2.6, 0.8 + q() * 2.6, -0.7), ph = q() * 6.3;
    _o.position.set(...mix(a, b, s)); _o.position.x += Math.sin(u * 4.5 + ph) * 0.7 * (1 - u); _o.position.y += Math.cos(u * 4.5 + ph) * 0.5 * (1 - u);
    _o.rotation.set(ph + u * 7, ph * 2 + u * 5, u * 4); _o.scale.setScalar((0.5 + q() * 0.4) * (u > 0.82 ? (1 - u) / 0.18 : Math.min(1, u * 8))); _o.updateMatrix();
    gust.setMatrixAt(n++, _o.matrix);
  }
  gust.count = n; gust.instanceMatrix.needsUpdate = true;
}

// ---- footprints: little boot prints pressed into the snow, one per step, left and right --------------------------------
const PRINTS = 140;
let prints = null, nPrint = 0, last = null, foot = 0;
function buildPrints() {
  const s = new THREE.Shape(); s.absellipse(0, 0.07, 0.11, 0.15, 0, Math.PI * 2);
  const heel = new THREE.Shape(); heel.absellipse(0, -0.17, 0.09, 0.08, 0, Math.PI * 2);
  const geo = new THREE.ShapeGeometry([s, heel]); geo.rotateX(-Math.PI / 2);
  prints = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#97a5cb' }), PRINTS);
  prints.receiveShadow = true; prints.castShadow = false; prints.frustumCulled = false; prints.count = 0; H.scene.add(prints);
}
function stepPrints(t, S) {
  if (S.mode !== 'story' || t < PLACE + 0.1) return;
  const p = pc().heroPos;
  if (!last) { last = { x: p.x, z: p.z }; return; }
  const dx = p.x - last.x, dz = p.z - last.z, d = Math.hypot(dx, dz);
  if (d > 6) { last = { x: p.x, z: p.z }; return; }                     // a cut (place): no trail across it
  if (d < 0.6) return;
  const nx = dx / d, nz = dz / d, side = foot++ % 2 ? 0.2 : -0.2;
  _o.position.set(p.x - nz * side, 0.035, p.z + nx * side); _o.rotation.set(0, Math.atan2(nx, nz), 0); _o.scale.setScalar(1.25); _o.updateMatrix();
  prints.setMatrixAt(nPrint % PRINTS, _o.matrix); nPrint++; prints.count = Math.min(PRINTS, nPrint); prints.instanceMatrix.needsUpdate = true;
  last = { x: p.x, z: p.z };
}

// ---- the shots ------------------------------------------------------------------------------------------------------------
const MOONC = [MOON.x, MOON.y, MOON.z];
const sky = (az, el, d, from = MOON_CAM) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [from[0] + d * Math.sin(a) * Math.cos(e), from[1] + d * Math.sin(e), from[2] - d * Math.cos(a) * Math.cos(e)]; };
const team = (t) => V(storyFlight(t).p);
const hero = () => { const p = pc().heroPos; return [p.x, 0, p.z]; };
// follow the boy from behind: low from the west while he walks east, swinging round to the south as he turns up the road
const behind = (k) => { const e = ease(cl(k * 1.4)), h = hero();
  return { pos: [h[0] - 8.2 + 6.5 * e, 3.4 + 1.4 * e, h[2] + 2.8 + 7 * e], look: [h[0] + 12 - 11 * e, 6.2 - 0.8 * e, h[2] - 3 - 19 * e], fov: 34 }; };
const REVEAL = { pos: [9, 31, 27], look: [-3, 17, -58] };
const E_LOOK = sky(-38, 25, 150);

export function register(S) {
  buildDoor(); buildGust(); buildPrints();
  const shot = (t0, t1, w, fn) => S.shot(t0, t1, (t, k, ctx) => {
    const c = fn(t, k, ctx); lens(ctx.post, typeof w === 'function' ? w(k) : w);
    const dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], l = Math.hypot(dx, dz) || 1; snowAt.set(c.pos[0] + (dx / l) * 30, 0, c.pos[2] + (dz / l) * 30); S.snowAt = snowAt;
    return c;
  });

  // 04: midnight over the rooftops (fireworks: parts/fireworks.js)
  S.fade(MIDNIGHT, MIDNIGHT + 1.2, 1, 0);
  shot(T.s04[0], 79.8, 0.8, (t, k) => ({ pos: mix([7, 3.2, 10], [5, 5, 4], ease(k)), look: mix([-5, 24, -60], [-3, 27, -60], ease(k)) }));
  // the door swings open, the warm nook behind it, a gust of snow blows in; cut on the action: he steps out, looks up
  shot(79.8, PLACE, 0.35, (t, k) => ({ pos: mix(at(-4.4, 4.8, 12.5), at(-4.0, 4.4, 11.3), ease(k)), look: mix(at(-1.3, 1.7, 0.5), at(-1.2, 1.8, 0.8), ease(k)) }));
  shot(PLACE, 84.6, 0.35, (t, k) => ({ pos: mix(at(-0.6, 2.4, 11.8), at(-0.9, 2.7, 11.0), ease(k)), look: mix(at(-1.2, 2.2, 2.5), at(-0.8, 2.8, 4.6), ease(k)) }));
  S.at(OPEN, () => H.recordFlap({ size: 0.7, up: true, pan: -0.4, distance: 6, key: 'door' }));
  S.place(PLACE, ...toWorld(-1.5, 1.2));          // just clear of the house's walk block (v < 0.6 plus a foot)
  S.at(PLACE, () => { boy.outfit?.('outdoor'); boy.pose?.(null); last = null; });
  S.walk(PLACE + 0.3, [[OUT[0], OUT[2]]]);
  S.at(82.9, () => boy.pose?.('lookUp'));
  S.at(84.0, () => boy.pose?.(null));
  S.walk(84.1, [[-5.6, -1.3]]);                       // along the house front, a stop to watch, then up the road
  S.at(85.3, () => boy.pose?.('lookUp'));
  S.at(86.4, () => boy.pose?.(null));
  S.walk(86.5, ROAD);
  // follow from behind, then crane up over him to the whole village under the fireworks
  shot(84.6, 90.2, 0.55, (t, k) => behind(k));
  shot(90.2, T.s04[1], (k) => 0.55 + 0.15 * k, (t, k) => { const b = behind(1), e = ease(k); return { pos: mix(b.pos, REVEAL.pos, e), look: mix(b.look, REVEAL.look, e), fov: 34 - 6 * e }; });
  S.at(88.6, () => boy.pose?.('lookUp'));

  // 05: tilt up to the north-west sky, where a red light shows between the clouds
  shot(T.s05[0], 99.2, (k) => 0.7 + 0.3 * k, (t, k) => { const e = ease(k); return { pos: mix(REVEAL.pos, MOON_CAM, e), look: mix(REVEAL.look, E_LOOK, e), fov: 26 + 4 * e }; });
  // held still: the look settles on the moon, the team crosses it, then the look goes with them
  shot(99.2, 106.2, 1, (t) => { const a = ease(cl((t - 99.6) / 3.0)), b = ease(cl((t - 103.9) / 2.3));
    return { pos: MOON_CAM, look: mix(mix(E_LOOK, MOONC, a), team(t + 0.4), b), fov: 30, focus: b > 0 ? team(t) : MOONC }; });
  // a long lens from the south of the village: the team swoops over broadside and Santa waves (the lens holds their size)
  const CG = [50, 12, 12], tele = (p, c) => Math.min(30, Math.max(12, 2 * Math.atan(12 / Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])) * 180 / Math.PI));
  shot(106.2, 111.2, 1, (t, k) => { const pos = mix(CG, [48, 12.5, 13], k), p = team(t); return { pos, look: team(t + 0.35), fov: tele(p, pos), focus: p }; });
  S.at(108.4, () => boy.pose?.('lookUp'));
  S.text('&ldquo;Ho, ho, ho! Merry Christmas, everyone!&rdquo;', 108, 113, { style: 'line' });
  // low behind the boy and the snowman: he waves; the team climbs away north-east into a cloud, the gold falls as snow
  const WATCH = [24.3, 8.6, -26.6];
  shot(111.2, 118.8, 1, (t, k) => ({ pos: mix([-4.6, 2.4, 3.4], [-4.0, 2.3, 2.6], ease(k)), look: mix(WATCH, team(t), 0.16), fov: 34 }));
  S.at(111.3, () => boy.pose?.('wave'));
  S.at(114.8, () => boy.pose?.('lookUp'));
  // the glowing snow comes down over the village and the camera with it, down to the street behind him (handover: 06)
  shot(118.8, T.s05[1], (k) => 1 - ease(k), (t, k) => { const e = ease(k); return { pos: mix([10, 24, 22], [6.0, 3.6, 5.5], e), look: mix([0, 8, -45], [2.5, 3.0, -20], e), fov: 30 }; });
  S.at(120.5, () => boy.pose?.(null));
  S.at(T.s05[1], () => { lens(pc().post, 0); S.snowAt = null; });
  S.onExplore(() => { lens(pc().post, 0); S.snowAt = null; prints.count = 0; });
  S.onStory(() => { nPrint = 0; prints.count = 0; last = null; foot = 0; });

  H.onStep((t) => {
    if (!pc()) return;
    door.rotation.y = HOUSE.yaw + swing(t, S);
    drawGust(t, S); stepPrints(t, S);
  });
}
