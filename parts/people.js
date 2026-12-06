// The residents (session D): small paper T-models (adults in long coats, children, a little dog) and what they do on
// Christmas night. Couples stroll the paths, carolers sing by the giant tree, families dress snowmen, kids throw
// snowballs and sled down the hill, families sip cocoa and swap presents at the market, and the dog chases the snowballs.
// Each resident is one of the CHARACTERS (art/BRIEF.md sheets 05-07), whose look is a single swappable print function;
// the behaviours only touch the small rig a look returns, so a T-model today (built like parts/boy.js: front and profile
// cards, legs on hip pivots) and an imageCard figure tomorrow move the same. Prints are shared by every figure. Motion runs
// on the fixed clock and resets on restart, so a capture replays exactly. Residents are moving solids: the boy walks
// round them, walkers wait for him, and nobody leaves the paths and spots laid out here, which keep clear of the LOTS.
// Exports: build, update, hitAt(x, z, from) (a snowball landed: the nearest resident flinches, a child throws one
// back), SPOTS (where each vignette is, for the story's shots), setSlope(points) (the sled hill's run; parts/village.js's
// `slope` is picked up on its own when it exists).
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, THREE } from './common.js';
import { ZONES, LOTS, PATHS } from './map.js';
import { K } from './props.js';
import * as village from './village.js';

const R = P2.rng(4040), TAU = Math.PI * 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const wrapA = (a) => a - TAU * Math.round(a / TAU);
const lerp = (a, b, k) => a + (b - a) * k;
const mod = (a, n) => ((a % n) + n) % n;

// ---- where everything happens (the story's shots frame these) ------------------------------------------------------
const TREE = ZONES.square.tree;
export const SPOTS = {
  carols: [-6.2, -57.4],                       // south-west of the giant tree, singing toward the square
  snowmen: [[-48.5, -32.5], [-46, -42.5]],     // the playground's west edge (session E's playground is to the east)
  fight: [-12.5, -44.5],                       // the snowball fight, between the playground path and the road
  sled: { top: [-54, 0, -95], bottom: [-38, 0, -80] },   // down the hill toward the square (village.slope replaces it)
  market: [[30.6, -52.3], [37, -51.4]],        // at the market (village.stalls): the hot chocolate stand, then between the two stands
};
export const setSlope = (pts) => { if (!Array.isArray(pts) || pts.length < 2) return;
  slope = pts.map((p) => (p.length === 2 ? [p[0], 0, p[1]] : p)); SPOTS.sled.top = slope[0]; SPOTS.sled.bottom = slope[slope.length - 1]; };   // the story's sled shot follows
let slope = [SPOTS.sled.top, SPOTS.sled.bottom];

// ---- the palette: winter wool on a pale blue night ----------------------------------------------------------------
const SKINS = ['#f1d9b8', '#e7c09a', '#c99470', '#9a6545'];
const HAIRS = ['#6b3a22', '#2e2018', '#c9a36a', '#a8502a', '#8e8e9a'];
const LEGS = ['#4a3f5c', '#3a3a48', '#5a4636'];
const BOOT = '#3a2418', INK = '#2a1608';

// ---- the figure kit ------------------------------------------------------------------------------------------------
const T = 0.05, GAP = 0.03, PROFILE = -Math.PI / 2;
const DIM = {
  adult: { hip: 0.74, hem: 0.34, top: 1.84, wb: 0.42, wt: 0.3, d: 0.4, r: 0.28, legW: 0.18, hipX: 0.13, scale: 1.75 },
  kid: { hip: 0.5, hem: 0.36, top: 1.28, wb: 0.36, wt: 0.29, d: 0.32, r: 0.34, legW: 0.17, hipX: 0.115, scale: 1.5 },
};
const pieces = new Map(), mats = new Map();
const memo = (key, make) => { if (!pieces.has(key)) pieces.set(key, make()); return pieces.get(key); };
const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;        // a profile card's z: its front edge a gap behind z0
const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.06), P2.shade(c, -0.12), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 6 }); };
// one card: the first one cut from a print prints it, every later one stamps the same materials
function card(key, piece, parent, { x = 0, y = 0, z = 0, ry = 0, back = 'mirror', name = key } = {}) {
  const hit = mats.get(key);
  const m = hit ? makeCard(piece[0], { materials: hit, thickness: T })
    : makeCard(piece[0], { paint: piece[1], paper: H.paper, thickness: T, edgeWidth: 0.035, pxPerUnit: 64, seed: mats.size * 13 + 5, back, folds: [] });
  if (!hit) mats.set(key, m.material);
  m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
}

// coats: a long A-line coat (a short jacket on a child) with the sleeves, mittens and scarf printed on
const coatFront = (k, coat, scarf, pose) => memo(`cf${k.r}${coat}${scarf}${pose}`, () => P2.drawnPiece((g, ink) => {
  const h = k.top - k.hem, { wb, wt } = k, stripe = scarf === C.cream ? C.red : C.cream;
  g.fillStyle = ink(coat); D.poly(g, [[-wb, 0], [wb, 0], [wt + 0.03, h - 0.16], [wt - 0.08, h], [-wt + 0.08, h], [-wt - 0.03, h - 0.16]]);
  g.fillStyle = ink(P2.shade(coat, 0.12)); D.rect(g, -wb + 0.02, 0, (wb - 0.02) * 2, 0.09, 0.03);
  g.fillStyle = ink(P2.shade(coat, -0.18), 'print'); D.rect(g, -0.012, 0.1, 0.024, h * 0.7);
  g.fillStyle = ink('#3a2418', 'print'); for (const f of [0.66, 0.48, 0.3]) D.ell(g, 0.07, h * f, 0.03, 0.03);
  for (const s of pose === 'throw' ? [-1] : [-1, 1]) {
    g.fillStyle = ink(P2.shade(coat, -0.08));
    if (pose === 'hold') D.poly(g, [[s * (wt - 0.05), h - 0.05], [s * (wt + 0.12), h - 0.16], [s * 0.2, h * 0.5], [s * 0.06, h * 0.6]]);
    else D.poly(g, [[s * (wt - 0.05), h - 0.05], [s * (wt + 0.11), h - 0.14], [s * (wb + 0.1), h * 0.36], [s * (wb - 0.06), h * 0.34]]);
    g.fillStyle = ink(P2.shade(scarf, -0.1)); if (pose === 'hold') D.ell(g, s * 0.11, h * 0.56, 0.085, 0.085); else D.ell(g, s * (wb + 0.02), h * 0.33, 0.085, 0.085);
  }
  g.fillStyle = ink(scarf); D.rect(g, -wt + 0.01, h - 0.17, (wt - 0.01) * 2, 0.17, 0.07); D.poly(g, [[0.04, h - 0.12], [0.18, h - 0.12], [0.2, h * 0.5], [0.06, h * 0.52]]);
  g.fillStyle = ink(stripe, 'print'); D.rect(g, 0.07, h * 0.6, 0.12, 0.035); D.rect(g, 0.07, h * 0.68, 0.12, 0.035);
}, { w: 2 * k.wb + 0.7, h: k.top - k.hem + 0.1, name: 'coat' }));
const coatSide = (k, coat, scarf, pose) => memo(`cs${k.r}${coat}${scarf}${pose}`, () => P2.drawnPiece((g, ink) => {
  const h = k.top - k.hem, d = k.d;
  g.fillStyle = ink(P2.shade(coat, -0.05)); D.poly(g, [[0, 0], [-d - 0.05, 0], [-d + 0.02, h - 0.1], [-d + 0.12, h], [-0.1, h], [0, h - 0.14]]);
  g.fillStyle = ink(P2.shade(coat, 0.08)); D.rect(g, -d - 0.03, 0, d + 0.03, 0.09, 0.03);
  g.fillStyle = ink(P2.shade(coat, -0.15));
  if (pose === 'hold') D.poly(g, [[-d * 0.62, h - 0.08], [-d * 0.28, h - 0.06], [-0.04, h * 0.6], [-0.12, h * 0.5]]);
  else D.rect(g, -d * 0.64, h * 0.36, d * 0.3, h * 0.6, 0.07);
  g.fillStyle = ink(P2.shade(scarf, -0.1)); if (pose === 'hold') D.ell(g, -0.09, h * 0.55, 0.08, 0.08); else D.ell(g, -d * 0.49, h * 0.35, 0.08, 0.08);
  g.fillStyle = ink(scarf); D.rect(g, -d + 0.04, h - 0.17, d - 0.04, 0.17, 0.07); D.poly(g, [[-d + 0.02, h - 0.1], [-d + 0.15, h - 0.1], [-d + 0.11, h * 0.56], [-d - 0.01, h * 0.58]]);
}, { w: 2 * k.d + 0.4, h: k.top - k.hem + 0.1, name: 'coat side' }));

// heads: the face (or the back of the head) with the hat; the profile with the hat's side
const hatArt = (g, ink, hat, knit, r, cx = 0) => {
  if (hat === 'beanie') { g.fillStyle = ink(knit); D.rect(g, cx - r * 1.02, r * 1.32, r * 2.04, r * 0.78, r * 0.55); g.fillStyle = ink(P2.shade(knit, -0.16)); D.rect(g, cx - r * 1.07, r * 1.28, r * 2.14, r * 0.26, r * 0.1); g.fillStyle = ink(knit === C.cream ? C.red : C.cream); D.ell(g, cx, r * 2.16, r * 0.25, r * 0.23); }
  else if (hat === 'top') { g.fillStyle = ink('#2b2233'); D.rect(g, cx - r * 1.25, r * 1.6, r * 2.5, r * 0.15, r * 0.06); D.rect(g, cx - r * 0.78, r * 1.66, r * 1.56, r * 0.95, r * 0.08); g.fillStyle = ink(knit); D.rect(g, cx - r * 0.78, r * 1.72, r * 1.56, r * 0.2); }
  else if (hat === 'earmuff') { g.fillStyle = ink(P2.shade(knit, -0.2)); D.rect(g, cx - r * 0.98, r * 1.78, r * 1.96, r * 0.15, r * 0.07); g.fillStyle = ink(knit); D.ell(g, cx - r * 0.98, r * 1.02, r * 0.3, r * 0.34); D.ell(g, cx + r * 0.98, r * 1.02, r * 0.3, r * 0.34); }
  else if (hat === 'cap') { g.fillStyle = ink(knit); D.ell(g, cx, r * 1.6, r * 1.06, r * 0.46); g.fillStyle = ink(P2.shade(knit, -0.15)); D.rect(g, cx - r * 1.1, r * 1.42, r * 2.2, r * 0.22, r * 0.1); }
};
const headFront = (k, s, back) => memo(`hf${k.r}${s.hat}${s.knit}${s.skin}${s.hair}${s.mouth}${back}`, () => P2.drawnPiece((g, ink) => {
  const r = k.r;
  if (s.hat === 'bonnet') { g.fillStyle = ink(s.knit); D.ell(g, 0, r * 1.08, r * 1.32, r * 1.02); }
  g.fillStyle = ink(s.hair); D.ell(g, 0, r * 1.14, r * 1.05, r * 0.92);
  g.fillStyle = ink(back ? s.hair : s.skin); D.ell(g, 0, r, r, r);
  if (!back) {
    g.fillStyle = ink(s.hair); D.rect(g, -r * 0.78, r * 1.42, r * 1.56, r * 0.3, r * 0.15);
    g.fillStyle = ink(INK, 'print'); D.ell(g, -r * 0.34, r * 1.02, r * 0.1, r * 0.13); D.ell(g, r * 0.34, r * 1.02, r * 0.1, r * 0.13);
    g.fillStyle = ink('#e59a8a', 'print'); D.ell(g, -r * 0.58, r * 0.72, r * 0.16, r * 0.11); D.ell(g, r * 0.58, r * 0.72, r * 0.16, r * 0.11);
    g.fillStyle = ink('#7a2e1e', 'print'); if (s.mouth === 'sing') D.ell(g, 0, r * 0.5, r * 0.13, r * 0.17); else D.rect(g, -r * 0.2, r * 0.48, r * 0.4, r * 0.08, r * 0.04);
  }
  if (s.hat === 'bonnet') { g.fillStyle = ink(P2.shade(s.knit, -0.15)); D.ell(g, -r * 0.22, r * 0.08, r * 0.2, r * 0.12, 0.5); D.ell(g, r * 0.22, r * 0.08, r * 0.2, r * 0.12, -0.5); }
  hatArt(g, ink, s.hat, s.knit, r);
}, { w: k.r * 3.4, h: k.r * 3.4, name: 'head' }));
const headSide = (k, s) => memo(`hs${k.r}${s.hat}${s.knit}${s.skin}${s.hair}`, () => P2.drawnPiece((g, ink) => {
  const r = k.r, cx = -r * 0.8;
  if (s.hat === 'bonnet') { g.fillStyle = ink(s.knit); D.ell(g, cx - r * 0.12, r * 1.08, r * 1.12, r * 1.0); }
  g.fillStyle = ink(P2.shade(s.skin, -0.04)); D.ell(g, -r * 0.8, r, r * 0.8, r); D.ell(g, -r * 0.04, r * 0.86, r * 0.14, r * 0.12);
  g.fillStyle = ink(s.hair); D.ell(g, -r * 1.2, r * 1.14, r * 0.5, r * 0.84);
  g.fillStyle = ink(INK, 'print'); D.ell(g, -r * 0.34, r * 1.02, r * 0.07, r * 0.1);
  hatArt(g, ink, s.hat === 'earmuff' ? 'earside' : s.hat, s.knit, r * 0.95, cx);
  if (s.hat === 'earmuff') { g.fillStyle = ink(s.knit); D.ell(g, cx, r * 1.02, r * 0.34, r * 0.36); g.fillStyle = ink(P2.shade(s.knit, -0.2)); D.rect(g, cx - r * 0.1, r * 1.3, r * 0.2, r * 0.6, r * 0.08); }
}, { w: k.r * 4.4, h: k.r * 3.4, name: 'head side' }));
const legFront = (k, c) => memo(`lf${k.r}${c}`, () => P2.drawnPiece((g, ink) => { const L = k.hip, w = k.legW;
  g.fillStyle = ink(c); D.rect(g, -w / 2, 0.14, w, L - 0.14, 0.05); g.fillStyle = ink(BOOT); D.rect(g, -w / 2 - 0.02, 0, w + 0.04, 0.2, 0.06); }, { w: 0.45, h: k.hip + 0.05, name: 'leg' }));
const legSide = (k, c) => memo(`ls${k.r}${c}`, () => P2.drawnPiece((g, ink) => { const L = k.hip, w = k.legW;
  g.fillStyle = ink(P2.shade(c, -0.08)); D.rect(g, -w - 0.06, 0.14, w, L - 0.14, 0.05); g.fillStyle = ink(BOOT); D.rect(g, -w - 0.08, 0, w + 0.08, 0.2, 0.07); }, { w: 0.7, h: k.hip + 0.05, name: 'leg side' }));
const armPiece = (k, c, side) => memo(`a${k.r}${c}${side}`, () => P2.drawnPiece((g, ink) => { const L = (k.top - k.hem) * 0.6;
  g.fillStyle = ink(P2.shade(c, side ? -0.15 : -0.08)); D.rect(g, side ? -0.2 : -0.085, 0.1, 0.17, L - 0.08, 0.07); g.fillStyle = ink('#c8332b'); D.ell(g, side ? -0.115 : 0, 0.1, 0.085, 0.085); }, { w: 0.5, h: (k.top - k.hem) * 0.6 + 0.05, name: 'arm' }));

// the stride (parts/boy.js): legs linear in distance through the stance, so a planted foot stays put
const legAngle = (ph, A) => { const u = (ph / Math.PI) % 2; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };

/** The T-model look (like parts/boy.js): each part a front card with its profile card behind it, legs on hip pivots.
 *  o: { kid, coat, knit, scarf, skin, hair, hat, mouth, legs, pose: 'side' | 'hold' | 'throw', holds }. */
const tModel = (o) => (body, { pose = o.pose ?? 'side' } = {}) => {
  const s = { mouth: 'smile', ...o, pose }, k = s.kid ? DIM.kid : DIM.adult, h = k.top - k.hem, sk = `${s.coat}${s.scarf}${s.pose}`;
  card(`cf${k.r}${sk}`, coatFront(k, s.coat, s.scarf, s.pose), body, { y: k.hem, back: plain(P2.shade(s.coat, -0.06)), name: 'coat' });
  const cs = coatSide(k, s.coat, s.scarf, s.pose); card(`cs${k.r}${sk}`, cs, body, { y: k.hem, z: behind(cs, 0), ry: PROFILE, name: 'coat side' });
  const hf = headFront(k, s, false), hz = 0.06;
  card(`hf${k.r}${s.hat}${s.knit}${s.skin}${s.hair}${s.mouth}`, hf, body, { y: k.top + 0.02, z: hz, back: headFront(k, s, true)[1], name: 'head' });
  const hs = headSide(k, s); card(`hs${k.r}${s.hat}${s.knit}${s.skin}${s.hair}`, hs, body, { y: k.top + 0.02, z: behind(hs, hz), ry: PROFILE, name: 'head side' });
  const legs = [-k.hipX, k.hipX].map((x, i) => { const hip = new THREE.Group(); hip.position.set(x, k.hip, -0.12); body.add(hip); const ls = legSide(k, s.legs);
    card(`lf${k.r}${s.legs}`, legFront(k, s.legs), hip, { y: -k.hip, name: `leg ${i}` }); card(`ls${k.r}${s.legs}`, ls, hip, { y: -k.hip, z: behind(ls, 0), ry: PROFILE, name: `leg ${i} side` }); return hip; });
  let arm = null;
  if (s.pose === 'throw') {          // the throwing arm on a shoulder pivot just outside the coat
    arm = new THREE.Group(); arm.position.set(k.wt + 0.15, k.top - 0.06, 0); body.add(arm); const L = h * 0.6, as = armPiece(k, s.coat, 1);
    card(`a${k.r}${s.coat}0`, armPiece(k, s.coat, 0), arm, { y: -L, name: 'arm' }); card(`a${k.r}${s.coat}1`, as, arm, { y: -L, z: behind(as, 0), ry: PROFILE, name: 'arm side' });
  }
  const stepLen = k.hip * k.scale * 1.25, A = stepLen / (2 * k.hip * k.scale);
  return { h: k.top + 3 * k.r, top: k.top + 2.4 * k.r, hand: [0, k.hem + h * 0.56, 0.24], mouth: k.top + k.r * 0.55, holds: s.holds,
    stride: (walked, gait) => { const ph = (walked / stepLen) * Math.PI; legs[0].rotation.x = -legAngle(ph, A * gait); legs[1].rotation.x = -legAngle(ph + Math.PI, A * gait); return Math.abs(Math.sin(ph)) * 0.035 * gait; },
    arm: arm && ((a) => { arm.rotation.x = a; }),
    sit: (on) => { if (!on) return null; for (const L of legs) L.rotation.x = 1.45; return 0.32 / k.scale - k.hip + 0.12; } };   // kneel on the sled
};
/** A look of two figures in one piece (the carolers arm in arm). */
const pair = (a, b, gap = 0.44) => (body, o) => { const rigs = [[a, -gap], [b, gap]].map(([look, x]) => { const g = new THREE.Group(); g.position.x = x; body.add(g); return look(g, o); });
  return { h: Math.max(...rigs.map((r) => r.h)), top: Math.max(...rigs.map((r) => r.top)), hand: rigs[0].hand, mouth: rigs[0].mouth }; };

// ---- the characters: one look each, the only place the art lives ---------------------------------------------------
// A look prints a resident into `body` (feet at y 0, facing +z, in model units: the world scales adults x1.75 and
// children x1.5) and returns its rig, which is all the behaviours below ever touch, each hook optional:
//   h, top      the hinge's height and where a snowball hits (model units)     hand  [x, y, z] for a held thing
//   mouth       y of the mouth (cocoa)                   holds  a prop the behaviour puts in the hand ('book')
//   stride(walked, gait) -> bob   swing the legs           arm(angle)  the throwing arm (+ back)
//   sit(on) -> body y | null      kneel on the sled, or show a sitting card (set ownSled if it prints its own sled)
//   update(p)   every step after placing (an image look turns its front card to the camera, or shows its side card,
//               mirrored to the walking direction, while p.gait > 0.5)
// Today every look is a T-model in the colours of art/BRIEF.md sheets 05-07; an imageCard look slots in under the same id
// (and drops `holds` where the art prints the prop). The dog's rig: run(walked, gait, t), sit(on).
const ch = (o) => ({ kid: !!o.kid, look: tModel(o) });
const CHARACTERS = {
  // adults (sheet 05)
  'man-green': ch({ coat: '#2f5d4a', hat: 'cap', knit: '#5a4a3a', scarf: '#8e8e9a', skin: SKINS[0], hair: HAIRS[1], legs: LEGS[1] }),
  'woman-red': ch({ coat: '#c8332b', hat: 'beanie', knit: C.cream, scarf: C.gold, skin: SKINS[1], hair: HAIRS[3], legs: LEGS[0] }),
  'old-man': ch({ coat: '#6b3a22', hat: 'cap', knit: '#3a3a48', scarf: C.cream, skin: SKINS[0], hair: '#e8e8ee', legs: LEGS[2] }),
  'old-woman': ch({ coat: '#3f6fb0', hat: 'bonnet', knit: '#2f6f7a', scarf: '#2f6f7a', skin: SKINS[2], hair: '#d8d8e0', legs: LEGS[0] }),
  // children (sheet 06)
  'girl': ch({ kid: true, coat: '#d9a03a', hat: 'beanie', knit: C.red, scarf: C.red, skin: SKINS[1], hair: HAIRS[0], legs: LEGS[0] }),
  'boy-blue': ch({ kid: true, coat: '#3f6fb0', hat: 'beanie', knit: '#2f7a55', scarf: C.gold, skin: SKINS[3], hair: HAIRS[1], legs: LEGS[1] }),
  'sled-kid': ch({ kid: true, coat: C.red, hat: 'earmuff', knit: C.cream, scarf: '#2f7a55', skin: SKINS[0], hair: HAIRS[2], legs: LEGS[1] }),
  'thrower': ch({ kid: true, coat: '#2f6f7a', hat: 'beanie', knit: C.gold, scarf: C.red, skin: SKINS[2], hair: HAIRS[0], legs: LEGS[2] }),
  // carolers (sheet 07): all singing; the T-models hold a book where the art will print a book, lantern, bell or candle
  'caroler-tophat': ch({ coat: '#3a3046', hat: 'top', knit: C.red, scarf: C.red, skin: SKINS[0], hair: HAIRS[1], legs: LEGS[1], mouth: 'sing', holds: 'book' }),
  'caroler-hood': ch({ coat: '#7a2f3a', hat: 'bonnet', knit: '#7a2f3a', scarf: C.gold, skin: SKINS[1], hair: HAIRS[0], legs: LEGS[0], mouth: 'sing', holds: 'book' }),
  'caroler-girl': ch({ kid: true, coat: '#2f7a55', hat: 'bonnet', knit: C.cream, scarf: C.red, skin: SKINS[0], hair: HAIRS[3], legs: LEGS[0], mouth: 'sing', holds: 'book' }),
  'caroler-bell': ch({ coat: C.red, hat: 'top', knit: '#2f5d4a', scarf: C.cream, skin: SKINS[2], hair: HAIRS[4], legs: LEGS[1], mouth: 'sing', holds: 'book' }),
  'caroler-couple': { kid: false, r: 1.3, look: pair(tModel({ coat: '#3b4a6b', hat: 'cap', knit: C.gold, scarf: C.gold, skin: SKINS[1], hair: HAIRS[0], legs: LEGS[1], mouth: 'sing' }),
    tModel({ coat: '#9a7a3a', hat: 'bonnet', knit: C.red, scarf: C.cream, skin: SKINS[0], hair: HAIRS[2], legs: LEGS[0], mouth: 'sing' })) },
  'caroler-candle': ch({ kid: true, coat: '#5a4a7a', hat: 'beanie', knit: C.gold, scarf: C.red, skin: SKINS[3], hair: HAIRS[1], legs: LEGS[2], mouth: 'sing', holds: 'book' }),
};

/** A resident of character `id`, placed at { x, z, heading }; `pose` is a hint to looks that print one ('hold', 'throw'). */
function person(id, { x = 0, z = 0, heading = 0, pose } = {}) {
  const c = CHARACTERS[id], k = c.kid ? DIM.kid : DIM.adult, scale = k.scale, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const rig = c.look(body, { pose, scale });
  const hinge = H.popup(null, null, { node: g, height: rig.h * scale, x, z, scale });
  const p = { id, kid: c.kid, rig, g, body, hinge, scale, x, z, y: 0, heading, walked: 0, gait: 0, flinch: -9, r: c.r ?? (c.kid ? 0.45 : 0.55) * scale, top: rig.top * scale, hand: rig.hand };
  p.stride = () => { body.position.y = rig.stride ? rig.stride(p.walked, p.gait) : 0.05 * p.gait * Math.abs(Math.sin(p.walked * 3.2)); };
  p.solid = { x, z, r: p.r, base: -Infinity, top: Infinity }; H.walk.solids.push(p.solid);
  ALL.push(p); return p;
}

// ---- small props: song books, mugs, presents, snowballs, the snowman's things -----------------------------------------
const PROPS = {
  book: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#8a2a2a'); D.rect(g, -0.34, 0, 0.68, 0.42, 0.04); g.fillStyle = ink(C.cream); D.rect(g, -0.3, 0.04, 0.29, 0.36, 0.02); D.rect(g, 0.01, 0.04, 0.29, 0.36, 0.02);
    g.fillStyle = ink('#6a5a4a', 'print'); for (let i = 0; i < 4; i++) { D.rect(g, -0.26, 0.3 - i * 0.07, 0.22, 0.02); D.rect(g, 0.05, 0.3 - i * 0.07, 0.22, 0.02); } g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.16, 0.08, 0.04, 0.04); }, { w: 0.9, h: 0.5, name: 'song book' }),
  mug: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.red); D.rect(g, -0.12, 0, 0.24, 0.26, 0.04); D.ell(g, 0.15, 0.13, 0.07, 0.08); g.fillStyle = ink(C.cream); D.rect(g, -0.12, 0.08, 0.24, 0.06); g.fillStyle = ink('#eef1f8');
    D.ell(g, -0.03, 0.34, 0.05, 0.08); D.ell(g, 0.04, 0.44, 0.05, 0.07); g.fillStyle = ink('#6a3a22', 'print'); D.rect(g, -0.1, 0.22, 0.2, 0.03); }, { w: 0.5, h: 0.6, name: 'cocoa' }),
  gift: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3f6fb0'); D.rect(g, -0.2, 0, 0.4, 0.34, 0.03); g.fillStyle = ink(C.gold); D.rect(g, -0.04, 0, 0.08, 0.35); D.rect(g, -0.2, 0.15, 0.4, 0.06); D.ell(g, -0.08, 0.4, 0.09, 0.06, 0.5); D.ell(g, 0.08, 0.4, 0.09, 0.06, -0.5); }, { w: 0.6, h: 0.55, name: 'present' }),
  ball: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#f7f9fd'); D.ell(g, 0, 0.16, 0.16, 0.16); g.fillStyle = ink('#c9d3ea', 'print'); D.ell(g, 0.05, 0.11, 0.06, 0.05); }, { w: 0.4, h: 0.4, name: 'snowball', finish: false }),
  topHat: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3a3046'); D.rect(g, -0.62, 0, 1.24, 0.14, 0.05); D.rect(g, -0.42, 0.08, 0.84, 0.66, 0.06); g.fillStyle = ink(C.red); D.rect(g, -0.42, 0.14, 0.84, 0.15); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.24, 0.21, 0.05, 0.05); }, { w: 1.4, h: 0.8, name: 'snowman hat' }),
  scarf: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.green); D.rect(g, -0.62, 0.5, 1.24, 0.26, 0.11); D.poly(g, [[0.2, 0.6], [0.5, 0.6], [0.58, 0.0], [0.3, 0.04]]); g.fillStyle = ink(C.red, 'print'); D.rect(g, -0.5, 0.58, 0.18, 0.1); D.rect(g, -0.1, 0.58, 0.18, 0.1); D.rect(g, 0.34, 0.16, 0.2, 0.08); }, { w: 1.4, h: 0.85, name: 'snowman scarf' }),
  nose: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#e8842c'); D.poly(g, [[0, 0], [0, 0.17], [0.5, 0.07]]); g.fillStyle = ink('#c86a1c', 'print'); D.rect(g, 0.12, 0.04, 0.02, 0.1); D.rect(g, 0.24, 0.05, 0.02, 0.07); }, { w: 1.1, h: 0.3, name: 'carrot' }),
};
// props and the sled's runners are lopsided: back: false prints the back through, true to the cut ('mirror' only suits symmetric cards)
const propCard = (kind, scale = 1) => { const m = card(`p${kind}`, memo(`p${kind}`, PROPS[kind]), SCENE_ROOT, { name: kind, back: false }); m.scale.setScalar(scale); return m; };
let SCENE_ROOT = null;

// ---- the snowmen being dressed: a T of two printed planes, bare-headed, the dressing carried by the family ----------
const snowmanPiece = () => memo('snowman', () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.snowHi); D.rect(g, -0.85, 0, 1.7, 0.5, 0.1); D.ell(g, 0, 0.9, 1.12, 0.86);
  g.fillStyle = ink('#f7f9fd'); D.ell(g, 0, 2.0, 0.84, 0.7); g.fillStyle = ink('#ffffff'); D.ell(g, 0, 2.95, 0.58, 0.54);
  g.fillStyle = ink('#6a4630'); P2.fillLimb(g, 0.7, 2.05, 1.15, 2.35, 1.5, 2.6, 0.09, 0.06); P2.fillLimb(g, -0.7, 2.05, -1.15, 2.3, -1.5, 2.45, 0.09, 0.06); P2.fillLimb(g, 1.3, 2.48, 1.45, 2.75, 1.42, 2.9, 0.05, 0.04);
  g.fillStyle = ink('#2a2233', 'print'); D.ell(g, -0.2, 3.08, 0.06, 0.07); D.ell(g, 0.22, 3.08, 0.06, 0.07);
  for (const [bx, by] of [[-0.22, 2.74], [-0.08, 2.68], [0.08, 2.67], [0.22, 2.72]]) D.ell(g, bx, by, 0.035, 0.035);
  for (const by of [2.1, 1.8, 1.15]) D.ell(g, 0, by, 0.075, 0.075);
}, { w: 3.4, h: 3.6, name: 'snowman', finish: false }));

// ---- the dog's look (sheet 06): a profile card, its face in front, four legs that bound, a tail that wags --------------
function dogLook(body) {
  const fur = '#b8834e', furD = '#7a4c2a';
  const side = memo('dog', () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(fur); D.ell(gg, -0.12, 0.55, 0.44, 0.2); D.rect(gg, 0.12, 0.5, 0.18, 0.34, 0.08); D.ell(gg, 0.3, 0.8, 0.2, 0.19); D.ell(gg, 0.47, 0.73, 0.13, 0.085);
    gg.fillStyle = ink(furD); D.ell(gg, 0.22, 0.86, 0.09, 0.17, -0.35); gg.fillStyle = ink(C.red); D.rect(gg, 0.1, 0.62, 0.17, 0.07, 0.03);
    gg.fillStyle = ink(furD, 'print'); D.ell(gg, -0.28, 0.62, 0.14, 0.09); gg.fillStyle = ink(INK, 'print'); D.ell(gg, 0.37, 0.85, 0.035, 0.045); D.ell(gg, 0.59, 0.75, 0.045, 0.035);
  }, { w: 1.5, h: 1.15, name: 'dog' }));
  const face = memo('dogFace', () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(furD); D.ell(gg, -0.2, 0.2, 0.09, 0.17, 0.3); D.ell(gg, 0.2, 0.2, 0.09, 0.17, -0.3); gg.fillStyle = ink(fur); D.ell(gg, 0, 0.22, 0.19, 0.19); gg.fillStyle = ink('#e8d4b4'); D.ell(gg, 0, 0.13, 0.11, 0.08);
    gg.fillStyle = ink(INK, 'print'); D.ell(gg, -0.08, 0.27, 0.03, 0.04); D.ell(gg, 0.08, 0.27, 0.03, 0.04); D.ell(gg, 0, 0.16, 0.04, 0.03); gg.fillStyle = ink('#d86a7a', 'print'); D.ell(gg, 0, 0.07, 0.035, 0.03);
  }, { w: 0.6, h: 0.5, name: 'dog face' }));
  card('dog', side, body, { z: 0, ry: PROFILE, name: 'dog' });
  const fz = ext(side).x1 + T / 2 + GAP; card('dogFace', face, body, { y: 0.58, z: fz, name: 'dog face' });
  const leg = memo('dogLeg', () => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(fur); D.rect(gg, -0.045, 0.04, 0.09, 0.32, 0.04); gg.fillStyle = ink('#e8d4b4'); D.ell(gg, 0.02, 0.04, 0.065, 0.045); }, { w: 0.25, h: 0.4, name: 'dog leg' }));
  const legs = [];
  for (const [lz, front] of [[0.18, 1], [-0.38, 0]]) for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.075, 0.42, lz); body.add(piv); card('dogLeg', leg, piv, { y: -0.42, ry: PROFILE, name: 'dog leg' }); legs.push([piv, front]); }
  const tail = new THREE.Group(); tail.position.set(0, 0.62, -0.52); body.add(tail);
  card('dogTail', memo('dogTail', () => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(fur); P2.fillLimb(gg, 0, 0.06, -0.14, 0.16, -0.22, 0.32, 0.07, 0.04); }, { w: 0.6, h: 0.45, name: 'dog tail' })), tail, { ry: PROFILE, name: 'dog tail' });
  return { h: 1.4 / 1.3,
    run: (walked, gait, t) => { const s = Math.sin(walked / 0.55 * Math.PI) * gait; for (const [piv, front] of legs) piv.rotation.x = (front ? -0.7 : 0.7) * s; tail.rotation.y = 0.5 * Math.sin(t * (gait > 0.5 ? 9 : 13)); } };
}
CHARACTERS.dog = { look: dogLook };
function dog(x, z) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const scale = 1.3, rig = CHARACTERS.dog.look(body, { scale }), hinge = H.popup(null, null, { node: g, height: rig.h * scale, x, z, scale });
  return { rig, g, body, hinge, scale, x, z, heading: 0, walked: 0, gait: 0, tx: x, tz: z, mode: 'idle', timer: 0, home: [x, z] };
}

// ---- the illustrated looks: art/sheets 05-07, cut into art/cutouts/<sheet>/ by extract_cutouts.py ---------------------
// Loaded before build() (which is synchronous). If they do not load, the T-models above stay and a warning says so.
const CUTS = {
  '05': ['man-green-front', 'woman-red-front', 'old-man-front', 'old-woman-front', 'man-green-side', 'woman-red-side', 'old-man-side', 'old-woman-side'],
  '06': ['girl-front', 'girl-side', 'boy-front', 'boy-side', 'sled-kid', 'thrower', 'dog-run', 'dog-sit'],
  '07': ['caroler-tophat', 'caroler-hood', 'caroler-girl', 'caroler-bell', 'caroler-couple', 'caroler-candle'],
};
const ART = await Promise.all(Object.entries(CUTS).flatMap(([sheet, names]) => names.map((n) => {
  const img = new Image(); img.src = new URL(`../art/cutouts/${sheet}/${n}.webp`, import.meta.url).href; return img.decode().then(() => [n, img]); })))
  .then(Object.fromEntries).catch((e) => { console.warn('people: the villager art did not load; using the T-models', e); return null; });
// one imageCard per picture and size, cloned for every other resident wearing it (geometry, prints and shadow shapes shared)
const artCards = new Map();
const artCard = (name, height) => {
  const key = `${name}@${height.toFixed(3)}`, src = artCards.get(key);
  if (!src) { const c = imageCard(ART[name], { height, paper: H.paper, rim: 0, back: 'mirror' }); artCards.set(key, c); return c; }
  const c = src.clone(), a = [], b = []; src.traverse((o) => a.push(o)); c.traverse((o) => b.push(o));
  a.forEach((o, i) => { b[i].customDepthMaterial = o.customDepthMaterial; b[i].customDistanceMaterial = o.customDistanceMaterial; }); return c;
};
const _cam = new THREE.Vector3();
const camIn = (g) => { g.updateWorldMatrix(true, false); return g.worldToLocal(H.camera.getWorldPosition(_cam)); };   // the lens in the figure's frame
// turn a card from its yaw `base` toward the lens, front or back (whichever is nearer), by at most `max`: never edge-on
const faceLens = (card, base, c, max = 0.9) => { let d = wrapA(Math.atan2(c.x, c.z) - base); if (d > Math.PI / 2) d -= Math.PI; else if (d < -Math.PI / 2) d += Math.PI;
  card.rotation.y = base + Math.max(-max, Math.min(max, d)); };
/** An illustrated resident, `h` tall in the world: its front card, and for walkers a side card (drawn facing right, its
 *  mirrored back makes it face either way) shown instead whenever the lens sees the figure's side, as parts/boy.js
 *  does. A figure with no side card turns its front card toward the lens (never edge-on). `sit` swaps in a sitting card
 *  on the sled (it prints its own sled). The side card stands a little lower, so it never pokes up past the front. */
const imgLook = ({ front, side, sit, h }) => (body, { scale = 1 } = {}) => {
  const H0 = h / scale, fig = new THREE.Group(); body.add(fig);
  const f = artCard(front, H0); fig.add(f);
  const sd = side && artCard(side, H0 * 0.96); if (sd) { sd.rotation.y = PROFILE; sd.visible = false; fig.add(sd); }
  const st = sit && artCard(sit, 2.7 / scale); if (st) { st.rotation.y = PROFILE; st.visible = false; body.add(st); }
  let showSide = false;
  return { h: H0 * 1.04, top: H0 * 0.9, hand: [0, H0 * 0.45, 0.18], mouth: H0 * 0.8, ownSled: !!st,
    stride: (walked, gait) => { const ph = walked * Math.PI; fig.rotation.x = 0.05 * Math.sin(ph) * gait; return 0.07 * Math.abs(Math.sin(ph)) * gait; },   // a toddle
    sit: st && ((on) => { fig.visible = !on; st.visible = on; return on ? 0 : null; }),
    update: (p) => { const c = camIn(p.g), m = 0.08 * Math.hypot(c.x, c.z);
      if (sd) { showSide = Math.abs(c.x) - Math.abs(c.z) > (showSide ? -m : m); f.visible = !showSide; sd.visible = showSide; }
      else faceLens(f, 0, c); } };
};
/** The illustrated dog: its running card (side) while it runs, sitting (front, turned toward the lens) while it waits. */
const dogImg = (body, { scale = 1 } = {}) => {
  const run = artCard('dog-run', 1.45 / scale), sit = artCard('dog-sit', 1.75 / scale); run.rotation.y = PROFILE; run.visible = false; body.add(run, sit);
  return { h: 1.85 / scale, sit: (on) => { sit.visible = on; run.visible = !on; },
    update: (d) => { const c = camIn(d.g); faceLens(sit, 0, c); faceLens(run, PROFILE, c, 0.7); } };
};
if (ART) {
  const kid = (front, side, h, sit) => ({ kid: true, look: imgLook({ front, side, h, sit }) });
  Object.assign(CHARACTERS, {
    'man-green': { look: imgLook({ front: 'man-green-front', side: 'man-green-side', h: 4.7 }) },
    'woman-red': { look: imgLook({ front: 'woman-red-front', side: 'woman-red-side', h: 4.5 }) },
    'old-man': { look: imgLook({ front: 'old-man-front', side: 'old-man-side', h: 4.4 }) },
    'old-woman': { look: imgLook({ front: 'old-woman-front', side: 'old-woman-side', h: 4.3 }) },
    'girl': kid('girl-front', 'girl-side', 3.4, 'sled-kid'),
    'boy-blue': kid('boy-front', 'boy-side', 3.3, 'sled-kid'),
    'sled-kid': kid('boy-front', 'boy-side', 3.3, 'sled-kid'),
    'thrower': kid('thrower', null, 3.5),
    'caroler-tophat': { look: imgLook({ front: 'caroler-tophat', h: 4.8 }) },
    'caroler-hood': { look: imgLook({ front: 'caroler-hood', h: 4.7 }) },
    'caroler-girl': kid('caroler-girl', null, 3.4),
    'caroler-bell': { look: imgLook({ front: 'caroler-bell', h: 4.6 }) },
    'caroler-couple': { r: 1.6, look: imgLook({ front: 'caroler-couple', h: 4.6 }) },
    'caroler-candle': kid('caroler-candle', null, 3.4),
    dog: { look: dogImg },
  });
}

// ---- the cast ----------------------------------------------------------------------------------------------------
const ALL = [], couples = [], carolers = [], fighters = [], sledders = [], families = [], carries = [], balls = [], thrown = [];
let pup = null, puffs = null, life = null, clock = 0;

// a walker ping-pongs along a polyline at `speed`, resting `rest` seconds at each end, side by side at `side` units
function couple(path, phase, [ia, ib], speed = 2.1) {
  const pts = path.map(([x, z]) => [x, z]), segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push([L, l, i]); L += l; }
  const a = person(ia), b = person(ib);
  couples.push({ pts, segs, L, a, b, speed, s0: phase * L * 2, s: 0, rest: 3 });
}
const along = (c, s) => {   // ping-pong distance s -> point, the path's own direction there, and whether walking
  const P = c.rest * c.speed, cyc = 2 * c.L + 2 * P; s = mod(s, cyc);
  let d, dir = 1, moving = true;
  if (s < c.L) d = s; else if (s < c.L + P) { d = c.L; moving = false; } else if (s < 2 * c.L + P) { d = 2 * c.L + P - s; dir = -1; } else { d = 0; moving = false; dir = -1; }
  const seg = c.segs.find(([l0, l]) => d <= l0 + l + 1e-6) || c.segs[c.segs.length - 1], [l0, l, i] = seg, u = clamp01((d - l0) / l), A = c.pts[i - 1], B = c.pts[i];
  const tx = (B[0] - A[0]) / l, tz = (B[1] - A[1]) / l;
  return { x: A[0] + (B[0] - A[0]) * u, z: A[1] + (B[1] - A[1]) * u, tx, tz, dir, moving };
};

function cast() {
  // couples along the lanes, under the lamps
  couple([[9, -21], [18, -26], [32, -22]], 0.15, ['man-green', 'woman-red']);
  couple([[8, -74], [24, -88], [32, -94]], 0.6, ['old-man', 'old-woman']);
  couple([[-15, -54], [-24, -44], [-33, -38.5]], 0.35, ['woman-red', 'old-man']);
  // carolers south-west of the giant tree, facing the square: the six of sheet 07, the children in front
  const book = (p) => carries.push({ item: propCard('book', p.scale * 0.8), keys: [[0, p, 'book']] });
  [[112, 8.6, 'caroler-tophat'], [131, 8.8, 'caroler-hood'], [150, 8.8, 'caroler-bell'], [172, 8.7, 'caroler-couple'], [122, 6.4, 'caroler-candle'], [140, 6.6, 'caroler-girl']].forEach(([a, r, id], i) => {
    const x = TREE[0] + Math.cos(a * Math.PI / 180) * r, z = TREE[1] + Math.sin(a * Math.PI / 180) * r;
    const p = person(id, { pose: 'hold', x, z, heading: Math.atan2(2 - x, -44 - z) });
    p.sway = i * 0.35; carolers.push(p); if (p.rig.holds === 'book') book(p);
  });
  // two families dressing snowmen: the parent carries the hat (or scarf), a child the carrot nose, another pats it down
  SPOTS.snowmen.forEach(([sx, sz], i) => {
    const yaw = 0.5 - i * 0.15, sm = H.popup(...snowmanPiece(), { x: sx, z: sz, yaw, cross: 'half', scale: 1.05, solid: 0.8 });
    const fwd = [Math.sin(yaw), Math.cos(yaw)], rt = [Math.cos(yaw), -Math.sin(yaw)], at = (lx, lz) => [sx + rt[0] * lx + fwd[0] * lz, sz + rt[1] * lx + fwd[1] * lz];
    const face = (x, z) => Math.atan2(sx - x, sz - z);
    const [px, pz] = at(-1.9, -1.5), [kx, kz] = at(1.9, -1.3), [jx, jz] = at(-1.6, 0.7);
    const parent = person(i ? 'man-green' : 'woman-red', { pose: 'hold', x: px, z: pz, heading: face(px, pz) }), kid = person(i ? 'boy-blue' : 'girl', { pose: 'hold', x: kx, z: kz, heading: face(kx, kz) });
    const kid2 = person(i ? 'girl' : 'boy-blue', { x: jx, z: jz, heading: face(jx, jz) }); kid2.pat = i * 0.7;
    const slot = (ly, lz = 0.16) => ({ snowman: sm, x: sx, z: sz, yaw, ly: ly * 1.05, lz });
    // every 20 s: the hat (or scarf) goes on at 4.6 s, off again for another try at 19; the nose goes on at 9 s
    const t0 = i ? 128 : 126.9;
    carries.push({ item: propCard(i ? 'scarf' : 'topHat', 1.05), period: 20, t0, keys: [[0, parent, i ? 'scarf' : 'hat'], [4.6, slot(i ? 2.34 : 3.38)], [19, parent, 'hat']] });
    carries.push({ item: propCard('nose', 1.05), period: 20, t0: t0 + 1, keys: [[0, kid, 'nose'], [9, slot(2.88, 0.2)], [18.9, kid, 'nose']] });
    parent.lean = kid.lean = 1;
  });
  // the snowball fight, and the dog
  const [fx, fz] = SPOTS.fight;
  [[-1.5, 2.5, 'thrower'], [-5.5, -1.5, 'girl'], [2.5, -5.5, 'boy-blue']].forEach(([dx, dz, id]) => fighters.push(person(id, { pose: 'throw', x: fx + dx, z: fz + dz })));
  pup = dog(fx + 1, fz + 1);
  // sledders: three children, each a run down and a walk back up
  for (let i = 0; i < 3; i++) {
    const p = person(['sled-kid', 'girl', 'boy-blue'][i], { pose: 'hold' }), sled = new THREE.Group(); SCENE_ROOT.add(sled);
    for (const s of [-1, 1]) { const m = card('sled', memo('sled', K.sled), sled, { x: s * 0.36, y: 0, ry: PROFILE, name: 'sled', back: false }); m.scale.setScalar(0.48); }
    sledders.push({ p, sled, phase: i / 3, lane: -0.8 });
  }
  // families at the market: cocoa, and a present passed round
  SPOTS.market.forEach(([mx, mz], i) => {
    const members = [[-1.5, -0.2], [1.5, -0.1], [0.1, -1.1]].map(([dx, dz], j) => { const x = mx + dx, z = mz + dz;   // open to the south
      return person([['old-man', 'old-woman', 'boy-blue'], ['man-green', 'woman-red', 'girl']][i][j], { pose: 'hold', x, z, heading: Math.atan2(mx - x, mz - 0.55 - z) }); });
    families.push(members);
    for (const [j, m] of members.entries()) if (j < 2 || !i) { m.mug = propCard('mug', m.scale * 0.85); m.sip = j * 2.3 + i * 1.1; }
    if (i) carries.push({ item: propCard('gift', 1.4), period: 9, t0: 0, keys: [[0, members[1], 'gift'], [1, members[2], 'gift'], [4, members[0], 'gift'], [7, members[1], 'gift']], hop: true });
  });
  for (let i = 0; i < 6; i++) { const m = propCard('ball', 1.3); m.visible = false; balls.push(m); }
}

// ---- the rules of the place: nobody stands in a house ----------------------------------------------------------------
const inLot = (x, z, m = 1) => LOTS.some(([lx, lz, yaw]) => { const dx = x - lx, dz = z - lz, u = dx * Math.cos(yaw) - dz * Math.sin(yaw), v = dx * Math.sin(yaw) + dz * Math.cos(yaw); return Math.abs(u) < 5 + m && v > -7 - m && v < m; });
function checkLots() {
  const bad = [];
  for (const p of ALL) if (inLot(p.x, p.z)) bad.push(`${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  for (const c of couples) for (let s = 0; s < c.L; s += 0.5) { const q = along(c, s); if (inLot(q.x, q.z)) { bad.push(`couple path ${q.x.toFixed(1)},${q.z.toFixed(1)}`); break; } }
  for (const u of [0, 0.5, 1]) { const q = slopeAt(u); if (inLot(q[0], q[2])) bad.push('sled run'); }
  if (bad.length) console.warn('people: residents inside a house lot', bad);
}
const slopeAt = (u) => { const n = slope.length - 1, f = clamp01(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return [0, 1, 2].map((j) => lerp(slope[i][j], slope[i + 1][j], k)); };

export function build(S) {
  SCENE_ROOT = new THREE.Group(); SCENE_ROOT.name = 'people'; H.scene.add(SCENE_ROOT);
  if (village.slope) setSlope(village.slope);
  cast();
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 707 });
  puffs = life.bursts({ capacity: 90, cut: 'flake', colors: ['#ffffff', '#eef2f9', '#dfe7f6'], size: [0.06, 0.11], gravity: 1.4, drag: 2.2 });
  checkLots();
  reset(); H.onRestart(reset);
}
function reset() {
  clock = 0; life.reset();
  for (const c of couples) c.s = c.s0;
  for (const p of ALL) { p.walked = 0; p.gait = 0; p.flinch = -9; p.joy = -9; p.back = null; }
  Object.assign(pup, { x: pup.home[0], z: pup.home[1], tx: pup.home[0], tz: pup.home[1], mode: 'idle', timer: 1, walked: 0, gait: 0, rng: P2.rng(99) });
  thrown.length = 0; lastFight = -1;
}

// ---- the snowball fight: a fixed 6 s round of throws, so every replay is the same fight ----------------------------------
const ROUND = 6, THROWS = [[0, 1, 0.2], [1, 0, 1.6], [2, 1, 2.7], [1, 2, 3.9], [0, 2, 5.0]], FLIGHT = 0.75;
let lastFight = -1;
const throwPose = (u) => {   // u: seconds from the release -> [arm angle (+ back), body lean (+ forward)]
  if (u < -1.0 || u > 0.7) return [0, 0];
  if (u < -0.5) { const e = Math.sin(Math.PI * (u + 1.0) / 0.5); return [0.2 * e, 0.42 * e]; }   // scoop up snow
  if (u < -0.08) { const e = ease((u + 0.5) / 0.42); return [2.3 * e, -0.08 * e]; }                // wind up
  if (u < 0.14) { const e = ease((u + 0.08) / 0.22); return [lerp(2.3, -1.5, e), lerp(-0.08, 0.14, e)]; }   // throw
  const e = ease((u - 0.14) / 0.56); return [lerp(-1.5, 0, e), lerp(0.14, 0, e)];
};
const handOf = (p) => { const f = [Math.sin(p.heading), Math.cos(p.heading)]; return [p.x + f[0] * 0.5 + f[1] * 0.4, p.y + p.top * 0.72, p.z + f[1] * 0.5 - f[0] * 0.4]; };
const arc = (a, b, u, hgt) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + hgt * 4 * u * (1 - u), lerp(a[2], b[2], u)];

/** A snowball landed at (x, z) (session E's throws): the nearest resident within reach flinches; a child (and now and
 *  then a grown-up) throws one back at `from` (default: the boy). Returns that resident ({ x, z, top }) or null. */
export function hitAt(x, z, from = null) {
  let best = null, bd = Infinity;
  for (const p of ALL) { const d = Math.hypot(p.x - x, p.z - z); if (d < p.r + 0.6 && d < bd) { bd = d; best = p; } }
  if (pup && Math.hypot(pup.home[0] - x, pup.home[1] - z) < 18) { pup.tx = x; pup.tz = z; pup.mode = 'chase'; }
  if (!best) return null;
  best.flinch = clock;
  if (best.kid || R() < 0.4) best.back = { at: clock + 0.75, to: from ? [from[0], from[1]] : null };
  return { x: best.x, z: best.z, top: best.top };
}

/** The resident nearest (x, z) within r (play/giving.js hands them a present), or null. */
export function nearest(x, z, r = 2.6) {
  let best = null, bd = r;
  for (const p of ALL) { const d = Math.hypot(p.x - x, p.z - z) - p.r; if (d < bd) { bd = d; best = p; } }
  return best;
}
/** A present: they hop and twirl with delight. */
export function delight(p) { p.joy = clock; }

// ---- every step ----------------------------------------------------------------------------------------------------
const _v = new THREE.Vector3();
const heroAt = () => H.hero?.group.position;
const turnTo = (p, want, dt, rate = 6) => { p.heading = wrapA(p.heading + wrapA(want - p.heading) * (1 - Math.exp(-rate * dt))); };
const place = (p) => { p.hinge.group.position.x = p.x; p.hinge.group.position.z = p.z; p.hinge.group.position.y = p.y; p.g.rotation.y = p.heading; p.solid.x = p.x; p.solid.z = p.z; p.rig.update?.(p); };
const localToWorld = (p, [lx, ly, lz], out) => { p.g.updateWorldMatrix(true, false); return p.g.localToWorld(out.set(lx, ly, lz)); };

export function update(t, dt) {
  clock = t; life.update(dt, H.target);
  const hero = heroAt();
  // couples: walk unless the boy is in the way, side by side, the inner one a little ahead
  for (const c of couples) {
    const q = along(c, c.s), ahead = along(c, c.s + 2.5);
    const near = hero && Math.min(Math.hypot(hero.x - ahead.x, hero.z - ahead.z), Math.hypot(hero.x - q.x, hero.z - q.z)) < 2.6;
    if (!near) c.s += c.speed * dt;
    const n = along(c, c.s), nx = -n.tz, nz = n.tx;
    [[c.a, 0.8], [c.b, -0.8]].forEach(([p, off]) => {
      const x = n.x + nx * off, z = n.z + nz * off, d = Math.hypot(x - p.x, z - p.z);
      p.walked += d; p.gait += ((d > 1e-4 ? 1 : 0) - p.gait) * (1 - Math.exp(-dt * 8)); p.x = x; p.z = z;
      turnTo(p, Math.atan2(n.tx * n.dir, n.tz * n.dir), dt, n.moving ? 6 : 2.5); p.stride();
    });
  }
  // carolers: sway together to the song, the books rocking with them
  for (const p of carolers) { p.body.rotation.z = 0.045 * Math.sin(t * 1.7 + p.sway); p.body.position.y = 0.02 * Math.max(0, Math.sin(t * 3.4 + p.sway)); p.body.rotation.x = 0.03 * Math.sin(t * 0.85 + p.sway); }
  // the snowball fight
  const cyc = Math.floor(t / ROUND), ct = t - cyc * ROUND;
  fighters.forEach((p, i) => {
    let tgt = null, arm = 0, lean = 0;
    for (const [a, b, tt] of THROWS) { if (a !== i) continue; const [ar, ln] = throwPose(ct - tt); if (ar || ln) { arm = ar; lean = ln; tgt = fighters[b]; } }
    if (!tgt) { const nx = THROWS.find(([a, , tt]) => a === i && tt > ct) || THROWS.find(([a]) => a === i); tgt = fighters[nx[1]]; }
    turnTo(p, Math.atan2(tgt.x - p.x, tgt.z - p.z), dt, 5);
    p.rig.arm?.(arm); p.body.rotation.x = lean;
  });
  for (const [a, b, tt] of THROWS) {     // a ball lands: the target flinches, snow puffs, the dog goes for it
    const land = cyc * ROUND + tt + FLIGHT;
    if (land > lastFight && land <= t) { const q = fighters[b], miss = (a - 1) * 0.5; fighters[b].flinch = land; puffs.spawn([q.x + miss, 0.4, q.z + 0.6], { count: 9, speed: [0.5, 1.1], scale: 1.4, life: [0.6, 1.1] });
      if (pup.mode !== 'chase') { pup.tx = q.x + miss; pup.tz = q.z + 0.8; pup.mode = 'chase'; } }
  }
  lastFight = t;
  // the balls in flight: the fight's, then any thrown back at the boy
  let bi = 0;
  for (const [a, b, tt] of THROWS) { const u = (ct - tt) / FLIGHT; if (u < 0 || u > 1 || bi >= balls.length - 2) continue;
    const A = handOf(fighters[a]), B = fighters[b], miss = (a - 1) * 0.5, P = arc(A, [B.x + miss, 0.5, B.z + 0.6], u, 2.2); balls[bi].position.set(...P); balls[bi].visible = true; bi++; }
  for (const p of ALL) if (p.back && t >= p.back.at) {   // throw one back
    const to = p.back.to || (hero ? [hero.x, hero.z] : [p.x, p.z + 4]); thrown.push({ from: handOf(p), to: [to[0], 0.6, to[1]], t0: t }); p.back = null; p.flinch = -9; p.throwT = t; }
  for (let i = thrown.length - 1; i >= 0; i--) { const b = thrown[i], u = (t - b.t0) / 0.8;
    if (u >= 1) { puffs.spawn(b.to, { count: 8, speed: [0.5, 1], scale: 1.4, life: [0.6, 1] }); thrown.splice(i, 1); continue; }
    if (bi < balls.length) { balls[bi].position.set(...arc(b.from, b.to, u, 2)); balls[bi].visible = true; bi++; } }
  for (; bi < balls.length; bi++) balls[bi].visible = false;
  for (const m of balls) if (m.visible) m.quaternion.copy(H.camera.quaternion);
  // the dog: bounds after the last snowball, sniffs, trots about the children
  const d = pup, dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz);
  if (d.mode === 'idle') { d.timer -= dt; if (d.timer <= 0) { const a = d.rng() * TAU, r = 1.5 + d.rng() * 4.5; d.tx = d.home[0] + Math.cos(a) * r; d.tz = d.home[1] + Math.sin(a) * r * 0.8; d.mode = 'trot'; } }
  let moved = 0;
  if (d.mode === 'trot' || d.mode === 'chase') {
    if (dist < 0.15) { d.timer = d.mode === 'chase' ? 1.6 : 1.2 + d.rng() * 2.5; d.mode = 'idle'; }
    else { moved = Math.min(dist, (d.mode === 'chase' ? 8.5 : 3) * dt); d.x += dx / dist * moved; d.z += dz / dist * moved; turnTo(d, Math.atan2(dx, dz), dt, 9); }
  }
  d.walked += moved; d.gait += ((moved > 1e-4 ? 1 : 0) - d.gait) * (1 - Math.exp(-dt * 10));
  { const ph = d.walked / 0.55 * Math.PI;
    d.rig.run?.(d.walked, d.gait, t); d.rig.sit?.(d.mode === 'idle');
    d.body.rotation.x = 0.12 * Math.cos(ph) * d.gait + (d.mode === 'idle' ? 0.12 * Math.max(0, Math.sin(t * 0.9)) : 0);
    d.body.position.y = 0.09 * Math.abs(Math.sin(ph)) * d.gait; }
  d.hinge.group.position.x = d.x; d.hinge.group.position.z = d.z; d.g.rotation.y = d.heading; d.rig.update?.(d);
  // sledders: sit, slide down the run, stand, walk back up beside it pulling the sled
  const SP = 14;
  for (const sd of sledders) {
    const p = sd.p, u = mod(t / SP + sd.phase, 1) * SP, top = slopeAt(0), bot = slopeAt(1), dirx = bot[0] - top[0], dirz = bot[2] - top[2], len = Math.hypot(dirx, dirz);
    const nx = -dirz / len, nz = dirx / len, lane = sd.lane, back = 1.7;   // one slides on the left half of the deck (village.js: 3.4 wide), the others climb back up the right half
    let k, onSled, x, y, z, head;
    if (u < 4.2) { k = ease(u / 4.2) * 0.7 + clamp01((u - 0.4) / 3.8) ** 2 * 0.3; onSled = true; head = Math.atan2(dirx, dirz); }
    else if (u < 5) { k = 1; onSled = u < 4.6; head = Math.atan2(dirx, dirz); }
    else if (u < 13.2) { k = 1 - ease((u - 5) / 8.2); onSled = false; head = Math.atan2(-dirx, -dirz); }
    else { k = 0; onSled = true; head = Math.atan2(dirx, dirz); }
    const q = slopeAt(k), side = onSled ? lane : lane + back;
    x = q[0] + nx * side; y = q[1]; z = q[2] + nz * side;
    if (!onSled && hero && Math.hypot(hero.x - x, hero.z - z) < 2.2) { x = p.x; z = p.z; y = p.y; }   // wait for the boy
    const m = Math.hypot(x - p.x, z - p.z); p.walked += onSled ? 0 : m; p.gait += ((!onSled && m > 1e-4 ? 1 : 0) - p.gait) * (1 - Math.exp(-dt * 8));
    p.x = x; p.y = y; p.z = z; turnTo(p, head, dt, onSled ? 12 : 6); p.stride();
    const seat = p.rig.sit?.(onSled); if (onSled) p.body.position.y = seat ?? 0;
    p.body.rotation.x = onSled && u > 0.4 && u < 4.2 ? -0.12 + 0.04 * Math.sin(u * 9) : 0;
    sd.sled.visible = !(onSled && p.rig.ownSled);
    const f = [Math.sin(p.heading), Math.cos(p.heading)], sb = onSled ? 0 : -1.4;   // the sled under him, or behind him on its rope
    sd.sled.position.set(p.x + f[0] * sb, p.y + 0.02, p.z + f[1] * sb); sd.sled.rotation.y = onSled ? p.heading : Math.atan2(dirx, dirz) + Math.PI;
  }
  // the market: sips of cocoa
  for (const fam of families) for (const p of fam) if (p.mug) {
    const u = mod(t + p.sip, 7), up = u < 0.7 ? ease(u / 0.7) : u < 2 ? 1 : u < 2.7 ? 1 - ease((u - 2) / 0.7) : 0;
    localToWorld(p, [0.1 * (1 - up), lerp(p.hand[1], p.rig.mouth ?? p.hand[1] + 0.6, up), lerp(p.hand[2], 0.2, up)], _v); p.mug.position.copy(_v); p.mug.rotation.y = p.heading;
  }
  // carried things: from hand to hand, or onto a snowman, on a small arc
  for (const c of carries) {
    const u = c.period ? mod(t - c.t0, c.period) : 0; let i = 0; for (let j = 0; j < c.keys.length; j++) if (c.keys[j][0] <= u) i = j;
    const cur = c.keys[i], prev = c.keys[(i - 1 + c.keys.length) % c.keys.length], travel = c.period ? clamp01((u - cur[0]) / 0.9) : 1;
    const at = (key, out) => { const a = key[1]; if (a.snowman) { const f = [Math.sin(a.yaw), Math.cos(a.yaw)]; return [out.set(a.x + f[0] * a.lz, a.ly, a.z + f[1] * a.lz), a.yaw]; }
      localToWorld(a, a.hand, out); return [out, a.heading]; };
    const [B, yb] = at(cur, new THREE.Vector3()); let yaw = yb;
    if (travel < 1) { const [A, ya] = at(prev, _v), e = ease(travel); c.item.position.set(lerp(A.x, B.x, e), lerp(A.y, B.y, e) + 0.9 * Math.sin(Math.PI * e), lerp(A.z, B.z, e)); yaw = ya + wrapA(yb - ya) * e; }
    else c.item.position.copy(B);
    c.item.rotation.y = yaw; c.item.rotation.z = cur[2] === 'book' ? 0.06 * Math.sin(t * 1.7 + cur[1].sway) : 0;
    if (c.hop && travel < 1 && cur[1].kid) cur[1].body.position.y = 0.12 * Math.abs(Math.sin(travel * Math.PI * 2));
  }
  // the snowman families: the parent leans in to dress it, the child pats it down
  for (const p of ALL) {
    if (p.pat != null) p.body.rotation.x = 0.16 + 0.1 * Math.max(0, Math.sin(t * 5 + p.pat));
    else if (p.lean) p.body.rotation.x = 0.1 + 0.05 * Math.sin(t * 0.8 + p.x);
    if (p.flinch > clock - 0.7) { const e = (clock - p.flinch) / 0.7; p.body.rotation.x = -0.35 * Math.sin(Math.PI * e) * (1 - e * 0.5); p.body.rotation.z = 0.08 * Math.sin(e * 18) * (1 - e); }
    if (p.joy > clock - 1.4) { const e = (clock - p.joy) / 1.4; p.body.position.y = 0.4 * Math.abs(Math.sin(e * Math.PI * 2)) * (1 - e * 0.4); p.body.rotation.y = Math.PI * 2 * ease(Math.min(1, e / 0.7)); }
    if (p.throwT != null && t - p.throwT < 0.6) p.body.rotation.x = 0.15 * Math.sin(Math.PI * (t - p.throwT) / 0.6);
    place(p);
  }
}
