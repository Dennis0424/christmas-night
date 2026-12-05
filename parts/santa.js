// Santa (session B): a sleigh and nine reindeer (four pairs and Rudolph leading, his nose a glowing red light), flat
// cards flying broadside to the camera; Santa's waving arm is its own card. One flight at a time, each a path timed
// in seconds: scene 05's (story/ch2.js: a red light between the clouds, across the moon, a wave over the village,
// away to the north-east), a pass across the top of the frame now and then in exploration, and lowPass() over the
// square. A trail of golden paper sparkles follows the sleigh: each is a card with a gold star on one face and a
// snowflake on the other, and it flips over to fall as a glowing snowflake (in scene 05 as the music begins).
// Everything is a function of the clock (and, for an exploration pass, where the camera looked when it began).
//   lowPass()          the team low over the square now (the hidden-gifts surprise); returns how long it takes (s)
//   storyFlight(t)     scene 05's path at story time t: { p: Vector3, v: Vector3 } (ch2's camera aims with it)
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE, TAU } from './common.js';
import { ZONES } from './map.js';
import { MUSIC } from '../story/timeline.js';

// ---- the art: one small print function per piece, every piece in side view facing right (+x), x centred on its card's
// origin, y up from its base. These stand in for the illustrated sheets (art/BRIEF.md 03 and 04): to use those, make
// each function return imageCard(png, { height: h, ... }) at the same origin. Nothing else changes: sizes and places,
// in world units, are in TEAM; the gallop is a swap between three frames.
// a reindeer in gallop frame f: 0 legs stretched out front and back, 1 gathered under the body, 2 crossing
const LEGS = [
  [[0.55, 1.35, 1.0, 0.95, 1.5, 0.75], [-0.6, 1.35, -1.0, 1.05, -1.55, 0.6], [0.75, 1.3, 1.05, 0.7, 1.75, 0.45], [-0.75, 1.35, -0.95, 0.8, -1.3, 0.2]],
  [[0.55, 1.35, 0.35, 0.9, 0.05, 0.65], [-0.6, 1.35, -0.35, 0.95, 0.05, 0.75], [0.75, 1.3, 0.55, 0.75, 0.2, 0.45], [-0.75, 1.35, -0.45, 0.8, -0.05, 0.5]],
  [[0.55, 1.35, 0.4, 0.85, 0.15, 0.55], [-0.6, 1.35, -0.5, 0.9, -0.85, 0.5], [0.75, 1.3, 0.85, 0.75, 0.7, 0.3], [-0.75, 1.35, -0.9, 0.8, -0.65, 0.3]],
];
const reindeer = (rudolph, f) => P2.drawnPiece((g, ink) => {
  const L = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); }, [ff, fb, nf, nb] = LEGS[f], hoof = (l) => D.ell(g, l[4], l[5], 0.1, 0.08);
  L(C.deerD, ...ff, 0.24, 0.14); L(C.deerD, ...fb, 0.26, 0.14);                                                   // the far legs
  g.fillStyle = ink(C.cream); D.ell(g, -1.0, 1.75, 0.2, 0.14, 0.5);
  g.fillStyle = ink(C.deer); D.ell(g, 0, 1.5, 0.98, 0.5);
  L(C.deer, 0.7, 1.6, 0.95, 2.0, 1.2, 2.3, 0.5, 0.34);
  L(C.deer, ...nf, 0.26, 0.15); L(C.deer, ...nb, 0.3, 0.15);                                                      // the near legs
  g.fillStyle = ink(C.cream); D.ell(g, 0.5, 1.3, 0.34, 0.22, -0.3);
  g.fillStyle = ink(C.red); D.poly(g, [[0.62, 1.95], [1.02, 1.62], [1.14, 1.8], [0.74, 2.14]]);
  g.fillStyle = ink(C.gold); D.ell(g, 0.98, 1.6, 0.11, 0.11);
  L(C.antler, 1.25, 2.6, 1.0, 2.95, 1.05, 3.35, 0.15, 0.1); L(C.antler, 1.1, 2.95, 1.35, 3.1, 1.5, 3.3, 0.12, 0.09); L(C.antler, 1.05, 3.1, 0.8, 3.2, 0.7, 3.4, 0.11, 0.08);
  g.fillStyle = ink(C.deer); D.ell(g, 1.36, 2.45, 0.36, 0.27, -0.15); D.ell(g, 1.66, 2.36, 0.24, 0.18, -0.15);
  g.fillStyle = ink(C.deerD); D.poly(g, [[1.1, 2.62], [0.85, 2.82], [1.05, 2.5]]);
  g.fillStyle = ink(rudolph ? '#e0241c' : '#2a1810'); D.ell(g, 1.88, 2.38, rudolph ? 0.13 : 0.07, rudolph ? 0.13 : 0.07);
  g.fillStyle = ink('#2a1810', 'print'); D.ell(g, 1.42, 2.52, 0.05, 0.06); for (const l of LEGS[f]) hoof(l);
}, { w: 4.4, h: 3.7, name: rudolph ? 'rudolph' : 'reindeer' });
// the sleigh with Santa seated, his near arm left off (it waves on its own card)
const sleigh = () => P2.drawnPiece((g, ink) => {
  const L = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); };
  L(C.gold, -2.3, 0.14, 0, 0.1, 1.9, 0.14, 0.17, 0.17); L(C.gold, 1.9, 0.14, 2.55, 0.2, 2.5, 0.95, 0.17, 0.13);                 // the runner and its curl
  L(C.gold, -1.3, 0.14, -1.3, 0.4, -1.3, 0.7, 0.15, 0.15); L(C.gold, 1.0, 0.14, 1.0, 0.4, 1.0, 0.7, 0.15, 0.15);
  g.fillStyle = ink('#6f7f4a'); D.ell(g, -1.35, 2.35, 0.85, 0.8);                                                               // the sack, presents peeking out
  g.fillStyle = ink(C.gold); D.rect(g, -1.8, 2.9, 0.5, 0.45, 0.05); g.fillStyle = ink(C.blue); D.rect(g, -1.2, 3.0, 0.45, 0.4, 0.05);
  g.fillStyle = ink(C.red); D.ell(g, 0.15, 1.95, 0.62, 0.75);                                                                   // Santa's coat
  g.fillStyle = ink('#b3282a'); D.poly(g, [[-2.1, 0.6], [1.7, 0.6], [2.3, 1.2], [2.25, 1.75], [1.75, 1.75], [1.45, 1.3], [-0.9, 1.3], [-1.5, 2.3], [-2.45, 2.45], [-2.5, 1.4]]);
  g.fillStyle = ink(C.gold); D.rect(g, -2.2, 0.74, 4.0, 0.16, 0.08); D.ell(g, 2.1, 1.72, 0.26, 0.2);
  g.fillStyle = ink('#2a1810'); D.rect(g, -0.42, 1.55, 1.1, 0.16);
  L(C.red, 0.4, 2.3, 0.9, 2.1, 1.35, 2.0, 0.34, 0.26);
  g.fillStyle = ink(C.pine); D.ell(g, 1.45, 2.0, 0.17, 0.15);
  g.fillStyle = ink(C.skin); D.ell(g, 0.3, 2.95, 0.33, 0.33);
  g.fillStyle = ink(C.cream); D.ell(g, 0.38, 2.58, 0.36, 0.3);
  g.fillStyle = ink(C.red); D.poly(g, [[-0.02, 3.1], [0.62, 3.12], [0.3, 3.55], [-0.45, 3.5]]);
  g.fillStyle = ink(C.cream); D.rect(g, -0.06, 3.02, 0.74, 0.17, 0.08); D.ell(g, -0.5, 3.5, 0.15, 0.15);
  g.fillStyle = ink('#2a1810', 'print'); D.ell(g, 0.45, 3.0, 0.04, 0.05); g.fillStyle = ink('#e59a8a', 'print'); D.ell(g, 0.56, 2.9, 0.07, 0.05);
}, { w: 5.8, h: 4.0, name: 'sleigh' });
// Santa's near arm, raised to wave: drawn from the shoulder (0, 0) up, a fur cuff and a green mitten
const arm = () => P2.drawnPiece((g, ink) => {
  const L = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); };
  L(C.red, 0, 0.15, 0.05, 0.5, 0.12, 0.85, 0.3, 0.22);
  g.fillStyle = ink(C.cream); D.rect(g, -0.08, 0.78, 0.4, 0.16, 0.07);
  g.fillStyle = ink(C.pine); D.ell(g, 0.13, 1.06, 0.17, 0.19); D.ell(g, 0.0, 1.0, 0.07, 0.11, 0.5);
}, { w: 0.9, h: 1.4, name: 'santa arm' });

const BASE = { thickness: 0.07, edgeWidth: 0.07, pxPerUnit: 46, back: 'mirror', folds: [], contact: { amount: 0, height: 0.4 } };
const prints = new Map();      // one print per piece and frame; every copy reuses its material
const card = (key, make, opts = {}) => {
  const had = prints.get(key);
  if (had) return makeCard(had.pts, { ...BASE, paper: H.paper, materials: had.mat });
  const [pts, paint] = make(), c = makeCard(pts, { ...BASE, paper: H.paper, paint, ...opts });
  prints.set(key, { pts, mat: c.material }); return c;
};
const fit = (c, nat, h) => { c.scale.setScalar(h / nat); const g = new THREE.Group(); g.add(c); return g; };   // the card h world units tall
export const ART = {
  sleigh: (h) => fit(card('sleigh', sleigh, { seed: 13 }), 4.0, h),
  arm: (h) => fit(card('arm', arm, { seed: 15 }), 1.4, h),
  deer: (h, f) => fit(card('deer' + f, () => reindeer(false, f), { seed: 11 + f }), 3.7, h),
  rudolph: (h, f) => fit(card('rudolph' + f, () => { const [pts, paint] = reindeer(true, f); return [pts, (P) => { paint(P); P.glow((g) => D.ell(g, 1.88, 2.38, 0.15, 0.15)); }]; },
    { seed: 21 + f, glow: 3.2, glowColor: '#ff3a24' }), 3.7, h),
};

// ---- the team, in world units: four pairs of reindeer and Rudolph leading, the rein, the sleigh, Santa's shoulder
// (where the arm's card origin sits on the sleigh card) and Rudolph's nose (on his card). fps: gallop frames a second.
const TEAM = {
  deer: { h: 3.33, fps: 8, slots: [0, 1, 2, 3].flatMap((i) => [[-3.8 + i * 3.3, 0.7], [-3.4 + i * 3.3, -0.7]]) },
  rudolph: { x: 9.7, h: 3.33, nose: [1.69, 2.14, 0.2] },
  sleigh: { x: -8.6, h: 4.0, shoulder: [-0.05, 2.45, 0.09] },
  arm: { h: 1.4 },
  rein: { x: 0.7, y: 1.68, len: 15.4 },
  scale: 0.92,
};
const RIDERS = [];             // [hold, pivot height, bob pace, gallop frames | null]
let team = null, waveArm = null, nose = null, noseHold = null;
function buildTeam() {
  const G = new THREE.Group();
  const put = (x, z, h, pace, frames) => { const hold = new THREE.Group(); hold.position.set(x, h * 0.4, z); for (const c of frames) { c.position.y = -h * 0.4; hold.add(c); } G.add(hold); RIDERS.push([hold, h * 0.4, pace, frames.length > 1 ? frames : null]); return hold; };
  const gallop = (make, h) => [0, 1, 2].map((f) => make(h, f));
  for (const [x, z] of TEAM.deer.slots) put(x, z, TEAM.deer.h, 7, gallop(ART.deer, TEAM.deer.h));
  noseHold = put(TEAM.rudolph.x, 0, TEAM.rudolph.h, 7, gallop(ART.rudolph, TEAM.rudolph.h));
  const sh = put(TEAM.sleigh.x, 0, TEAM.sleigh.h, 2.2, [ART.sleigh(TEAM.sleigh.h)]);
  waveArm = new THREE.Group(); waveArm.position.set(TEAM.sleigh.shoulder[0], TEAM.sleigh.shoulder[1] - TEAM.sleigh.h * 0.4, TEAM.sleigh.shoulder[2]); waveArm.add(ART.arm(TEAM.arm.h)); sh.add(waveArm);
  const rein = makeCard(P2.shape.rect(TEAM.rein.len, 0.11), { ...BASE, paper: H.paper, seed: 14, paint: (P) => P.fill('#d9c7a2') }); rein.position.set(TEAM.rein.x, TEAM.rein.y, 0); rein.rotation.z = -0.02; G.add(rein);
  // Rudolph's nose as a light: a glowing red paper disc that turns to the lens, larger with distance so it reads as a
  // light between the clouds and stays a nose up close
  nose = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3424').multiplyScalar(3.2), toneMapped: false }));
  const [nx, ny, nz] = TEAM.rudolph.nose; nose.position.set(nx, ny - TEAM.rudolph.h * 0.4, nz); nose.castShadow = false; noseHold.add(nose);
  G.rotation.order = 'YZX'; G.scale.setScalar(TEAM.scale); G.visible = false; H.scene.add(G); team = G; return G;
}

// ---- flights: keys [t, x, y, z], a smooth curve through them (Hermite, tangents from the neighbours) ---------------------
const pathAt = (K, t, p, v) => {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [t0, ...a] = K[i], [t1, ...b] = K[i + 1], dt = t1 - t0, u = Math.min(1, Math.max(0, (t - t0) / dt));
  const tan = (j) => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)]; return [1, 2, 3].map((c) => (B[c] - A[c]) / (B[0] - A[0])); };
  const m0 = tan(i), m1 = tan(i + 1), u2 = u * u, u3 = u2 * u;
  const h = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2], dh = [6 * u2 - 6 * u, 3 * u2 - 4 * u + 1, -6 * u2 + 6 * u, 3 * u2 - 2 * u];
  const P = [0, 1, 2].map((c) => h[0] * a[c] + h[1] * dt * m0[c] + h[2] * b[c] + h[3] * dt * m1[c]);
  const V = [0, 1, 2].map((c) => (dh[0] * a[c] + dh[1] * dt * m0[c] + dh[2] * b[c] + dh[3] * dt * m1[c]) / dt);
  p.set(...P); if (v) v.set(...V); return p;
};
// scene 05 (story/ch2.js frames it): far west behind a cloud, across the moon broadside, down over the village with a
// wave, away north-east until a cloud takes it
export const STORY = { keys: [[96.5, -150, 104, -88], [98.6, -98, 82, -84], [100.4, -60, 70, -82], [103.0, -19.2, 60.0, -91.2], [105.5, 16, 54, -93], [108.2, 40, 40, -66], [110.8, 66, 36, -56],
  [113.6, 92, 46, -92], [116.6, 116, 66, -152], [119.6, 136, 90, -214], [121.0, 146, 100, -240]], trail: [99.2, 114.5, 22], wave: [108.2, 112.6], flipAt: (te, i) => Math.max(te + 1.6, MUSIC + 4.2 * ((i * 0.618) % 1)) };
export const storyFlight = (t) => { const p = new THREE.Vector3(), v = new THREE.Vector3(); pathAt(STORY.keys, t, p, v); return { p, v }; };
const passFlight = (t0, gx, gz, dir, y = 16.5) => ({ keys: [[t0, gx - 85 * dir, y + 3, gz + 6], [t0 + 5.5, gx, y, gz + 4], [t0 + 11, gx + 85 * dir, y + 4, gz + 2]], trail: [t0 + 0.5, t0 + 10.5, 9], wave: [t0 + 3.5, t0 + 7.5], flipAt: (te, i) => te + 2 + 1.5 * ((i * 0.618) % 1), seed: t0 });
let low = null, pass = null, now = 0, mode = () => 'story';
const sq = ZONES.square;
/** The team low over the square now, west to east south of the big tree, waving and trailing sparkles. */
export function lowPass() {
  low = { keys: [[now, sq.x - 95, 26, sq.z + 16], [now + 5, sq.x, 12.5, sq.z + 10], [now + 10, sq.x + 95, 25, sq.z + 4]], trail: [now + 0.5, now + 9.5, 14], wave: [now + 3, now + 7], flipAt: (te, i) => te + 2 + 1.5 * ((i * 0.618) % 1), seed: now };
  trails.push(low); return 10;
}
// exploration: a pass every ~80 s across the top of the frame, aimed where the camera looked as it began
function explorePass(t) {
  const P = 80, k = Math.floor(t / P), q = P2.rng(5100 + k * 17), t0 = k * P + 20 + q() * 40;
  if (pass && pass.k === k) return t <= pass.f.keys[2][0] ? pass.f : null;
  if (t < t0 || t > t0 + 11) return null;
  pass = { k, f: passFlight(t0, H.target.x, H.target.z, q() < 0.5 ? 1 : -1) }; trails.push(pass.f); return pass.f;
}

// ---- the golden trail: sparkle cards that flip into snowflakes; two pools of billboards (star front, flake back) -----
const trails = [], CAP = 900;
const star = (R, r0, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, s = i % 2 ? r0 : R; return [Math.cos(a) * s, Math.sin(a) * s]; });
const flake = () => { const p = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, k = i % 4; p.push([Math.cos(a) * [0.5, 0.2, 0.34, 0.2][k], Math.sin(a) * [0.5, 0.2, 0.34, 0.2][k]]); } return p; };
const pool = (pts, color) => {
  const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), new THREE.MeshBasicMaterial({ color, toneMapped: false }), CAP);
  for (let i = 0; i < CAP; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
  m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; H.scene.add(m); return m;
};
let golds, flakes;
const _p = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _c = new THREE.Color(), _flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const SLOW = 0.9, FAST = 2.3, REST = 2.5, HOME = new THREE.Vector3(0, 0, -45);
function drawTrails(t) {
  let ng = 0, nf = 0; const camQ = H.camera.quaternion;
  for (const f of trails) {
    const [e0, e1, rate] = f.trail, n = Math.floor((Math.min(t, e1) - e0) * rate);
    for (let i = 0; i < n; i++) {
      const te = e0 + i / rate, a = t - te, q = P2.rng(((f.seed ?? 7) * 1000 + i) | 0), tf = f.flipAt(te, i), af = tf - te;
      pathAt(f.keys, te, _p, _v); const sp = _v.length() || 1;
      const y0 = _p.y + (q() - 0.3) * 1.2, fs = FAST * (0.75 + 0.5 * q()), land = af * SLOW >= y0 - 0.08 ? (y0 - 0.08) / SLOW : af + (y0 - 0.08 - af * SLOW) / fs;
      if (a > land + REST) continue;
      const aa = Math.min(a, land), kx = 1 - Math.exp(-0.035 * aa), sw = 1.1 * Math.sin(0.9 * aa + q() * TAU) * Math.min(1, aa);
      const sc = (5 + q() * 24) * (1 - Math.exp(-0.3 * Math.max(0, aa - af))), sa = q() * TAU;   // as snow the line breaks up and spreads over the roofs
      const x = _p.x - (_v.x / sp) * 9 + (q() - 0.5) * 2.2 + (HOME.x - _p.x) * kx + 0.5 * aa + sw + Math.cos(sa) * sc, z = _p.z - (_v.z / sp) * 9 + (q() - 0.5) * 2.2 + (HOME.z - _p.z) * kx + 0.2 * aa + sw * 0.4 + Math.sin(sa) * sc;
      const y = Math.max(0.08, y0 - SLOW * Math.min(aa, af) - fs * Math.max(0, aa - af));
      const flip = Math.PI * Math.min(1, Math.max(0, (a - af) / 0.45)), u = a > land ? 1 - (a - land) / REST : 1;
      const size = (a > af ? 0.55 + q() * 0.22 : 0.42 + q() * 0.2) * Math.min(1, a * 6) * Math.max(0, u);
      _q.copy(camQ); _e.set(0, flip + 0.35 * Math.sin(2.3 * a + i), (q() - 0.5) * 6 + a * (q() - 0.5) * 2); _q2.setFromEuler(_e); _q.multiply(_q2); _s.setScalar(Math.max(1e-3, size));
      if (flip < Math.PI * 0.999 && ng < CAP) { golds.setMatrixAt(ng, _m.compose(_p.set(x, y, z), _q, _s)); golds.setColorAt(ng, _c.set('#ffcf5a').multiplyScalar(1.6 + 1.2 * Math.max(0, Math.sin(9 * a + i * 1.7)) ** 2)); ng++; }
      if (flip > 0.001 && nf < CAP) { _q.multiply(_flip); flakes.setMatrixAt(nf, _m.compose(_p.set(x, y, z), _q, _s)); flakes.setColorAt(nf, _c.set('#e6efff').multiplyScalar(1.5 + 0.4 * Math.sin(3 * a + i))); nf++; }
    }
  }
  for (const [m, n] of [[golds, ng], [flakes, nf]]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  for (let i = trails.length - 1; i >= 0; i--) if (t > trails[i].trail[1] + 60) trails.splice(i, 1);
}

// ---- the module contract (scene.js): build(S) once, update(t, dt, S) every step ---------------------------------------
export function build(S) {
  mode = () => S.mode;
  golds = pool(star(0.5, 0.2), '#ffffff'); flakes = pool(flake(), '#ffffff');
  const clear = () => { low = null; pass = null; trails.length = 0; };
  S.onStory(clear); H.onRestart(clear);
  return buildTeam();
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _wq = new THREE.Quaternion();
export function update(t, dt, S) {
  now = t;
  if (low && t > low.keys[2][0]) low = null;
  let f = low;
  if (!f && mode() === 'story') { f = t >= STORY.keys[0][0] && t <= STORY.keys[STORY.keys.length - 1][0] ? STORY : null; if (f && !trails.includes(STORY)) trails.push(STORY); }
  if (!f && mode() !== 'story') f = explorePass(t);
  team.visible = !!f;
  if (f) {
    pathAt(f.keys, t, _a, _b); team.position.copy(_a);
    const yaw = Math.atan2(-_b.z, _b.x), hs = Math.hypot(_b.x, _b.z);
    pathAt(f.keys, t + 0.15, _p, _v); let turn = Math.atan2(-_v.z, _v.x) - yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    team.rotation.set(THREE.MathUtils.clamp(-turn * 1.6, -0.4, 0.4), yaw, THREE.MathUtils.clamp(Math.atan2(_b.y, hs) * 0.7, -0.3, 0.3));
    RIDERS.forEach(([hold, y0, pace, frames], i) => {
      hold.position.y = y0 + (pace > 3 ? 0.2 : 0.1) * Math.sin(t * pace + i * 0.9); hold.rotation.z = (pace > 3 ? 0.1 : 0.04) * Math.sin(t * pace + i * 0.9 + 1.2);
      if (frames) { const f = Math.floor(t * TEAM.deer.fps + i * 1.3) % 3; frames.forEach((c, j) => { c.visible = j === f; }); }   // the gallop
    });
    const [w0, w1] = f.wave, up = Math.min(1, Math.max(0, Math.min(t - w0, w1 - t) / 0.35));
    waveArm.rotation.z = -2.5 + up * (2.5 + 0.3 + 0.45 * Math.sin((t - w0) * 13));
    team.updateMatrixWorld(); nose.getWorldPosition(_p); noseHold.getWorldQuaternion(_wq);
    nose.quaternion.copy(_wq.invert().multiply(H.camera.quaternion));
    nose.scale.setScalar(THREE.MathUtils.clamp(_p.distanceTo(H.camera.position) * 0.0055, 0.15, 1.4) / TEAM.scale);
  }
  drawTrails(t);
}
