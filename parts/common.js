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
