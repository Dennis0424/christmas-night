// Shared by every part: the harness (camera, light, lens), the palette, the Christmas Eve mood, the seeded random
// and the snow-layer look.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createHarness, MOODS } from '../harness.js';
import { BOUNDS, VILLAGE, INTERIOR, inRect } from './map.js';

export const C = {
  snow: '#d3dbea', snowLo: '#aab6d3', snowHi: '#eef2f9', path: '#bcc7df',
  pine: '#2f5d4a', pineB: '#3c6a4c', trunk: '#6a3f2a', log: '#a8623a', logD: '#6e3a22', brick: '#b2573d', roof: '#7a3324',
  red: '#c8332b', gold: '#e6b548', cream: '#f4ead6', green: '#2f7a55', blue: '#3f6fb0', window: '#ffc45a', ink: '#2b2233',
  coat: '#d9a03a', hat: '#2f6f7a', skin: '#f1d9b8', hair: '#6b3a22', deer: '#a8703f', deerD: '#7a4c2a', antler: '#c9a36a', stone: '#8d93a3',
};
// Christmas Eve light: the kit's night set, a little brighter so every print reads, the far haze a deep navy
export const EVE = { ...MOODS.night, ki: 2.0, fi: 0.9, glow: 1.5, lamp: 5, leak: '#3d4f9c',
  post: { ...MOODS.night.post, haze: '#101c48', hazeStart: 24, hazeEnd: 72, hazeAmount: 0.85 } };
// the exploration camera (the harness's follow camera); the story drives the camera itself (story/director.js)
export const VIEW = { pitch: 44, dist: 66, target: [0, 3.5, -9], follow: [-3, -7] };
// a film and a walk: nothing rises until the story opens it (autoOpen false), every piece prints in full for a roaming
// camera (roam), crosses turn wider for orbiting shots (crossTurn). No walkArea: the hero walks the village and the
// interior set (the walk block below), and the fill covers what the camera can reach (scene.js).
export const H = createHarness({ ground: C.snow, stock: '#eef1f6', play: true, aspect: '16:9', moods: { ...MOODS, eve: EVE }, mood: 'eve',
  view: { ...VIEW }, bounds: { ...BOUNDS }, subject: [0, -6], lens: { greenDesat: 0.1 }, autoOpen: false, roam: true, crossTurn: 40 });
H.walk.block((x, z) => !inRect(VILLAGE, x, z) && !inRect(INTERIOR.walk, x, z));
export const THREE = H.THREE, D = P2.draw2, TAU = Math.PI * 2;
// one seeded random stream shared by every part, so the layout comes out the same on every load
let gen = P2.rng(101);
export const rnd = () => gen();
export const reseed = (seed) => { gen = P2.rng(seed); };
export const between = (a, b) => a + rnd() * (b - a);
export const SN = { shadowColor: 'rgba(52,72,128,0.42)', lipColor: '#ffffff', shadeColor: '#5b6fa6', rimColor: '#ffffff' };   // snow layers: blue shadows, never warm
export const snowShade = (P, alpha = 0.3) => P.innerShade('#4f66a6', { alpha, blurPx: 9 });

// ---- hanging things on a cross card (paperkit imageCard cross: plane A is its z = 0 plane, plane B its x = 0 plane) ----
// The wish tags (play/wishes.js) and the baubles on the giant tree (play/baubles.js). Both trees stand at yaw 45 deg, so
// A's +z face and B's -x face are the ones that look south, toward the camera.
/** Spots on a cross card's print where something can hang: solid print there (ok(r, g, b) picks the inks, e.g. only
 *  foliage), spread at least `gap` apart, none within minU of the trunk where the planes cross. y0..y1: heights as
 *  fractions of the card. Returns [{ plane: 0 | 1, u, y, phase }], left to right as the camera sees the tree. */
export function crossSpots(img, { width: w, height: h }, { per = 12, y0 = 0.48, y1 = 0.9, gap = 1.25, minU = 0.85, step = 0.3, seed = 1, ok = null } = {}) {
  const W = img.naturalWidth, Hp = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = Hp;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const a = g.getImageData(0, 0, W, Hp).data;
  const solid = (u, y) => { const x = Math.round((0.5 + u / w) * (W - 1)), r = Math.round((1 - y / h) * (Hp - 1)), i = (r * W + x) * 4;
    return x >= 0 && x < W && r >= 0 && r < Hp && a[i + 3] > 200 && (!ok || ok(a[i], a[i + 1], a[i + 2])); };
  const rng = P2.rng(seed), out = [];
  for (const plane of [0, 1]) {
    const cand = [];
    for (let u = -w / 2 + 0.6; u <= w / 2 - 0.6; u += step) for (let y = h * y0; y <= h * y1; y += step) if (Math.abs(u) > minU && solid(u, y) && solid(u, y + 0.2)) cand.push([u, y]);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const pick = [];
    for (const p of cand) if (pick.length < per && pick.every((q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.7) > gap)) pick.push(p);
    out.push(...pick.map(([u, y]) => ({ plane, u, y, phase: rng() * TAU })));
  }
  return out.sort((p, q) => p.u - q.u);
}
/** A pivot at spot s on the cross card `node`, `off` in front of its south face, facing out; things hang from its
 *  child `swing` (rotate swing.z to sway along the face, swing.x to swing out from it). */
export function hangOn(node, s, off = 0.15) {
  const pivot = new THREE.Group(), swing = new THREE.Group();
  if (s.plane === 0) pivot.position.set(s.u, s.y, off);
  else { pivot.position.set(-off, s.y, s.u); pivot.rotation.y = -Math.PI / 2; }
  pivot.add(swing); node.add(pivot);
  return { pivot, swing };
}
