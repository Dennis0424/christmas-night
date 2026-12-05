// Fireworks from midnight on (session B): a gold streak card rises and throws a few sparks, then a burst of glowing
// paper confetti and little cut stars (red, green, gold, silver) that hangs, droops and shrinks away, and a flash of
// coloured light on the roofs below through one of three lamps made at build time (only their intensity, colour and
// place change: the light count stays fixed). Every frame is a function of the clock and a seeded schedule, so a
// capture (restart(); step(T)) replays exactly. The story has its own schedule; exploration has a burst every few
// seconds over where the camera looks.
//   burst(x, y, z, colors?)   one burst now at (x, y, z), no rocket; colors: names (red, green, gold, silver) or hexes
//   finale()                  a volley of 14 rockets over ~5 s round where the camera looks (the hidden-gifts surprise)
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, THREE, TAU } from './common.js';
import { MIDNIGHT, END } from '../story/timeline.js';
import * as sound from '../audio/sound.js';

const COL = { red: '#ff4b3e', green: '#46e08a', gold: '#ffc443', silver: '#eef3ff' };
const PAL = [['red', 'gold'], ['green', 'silver'], ['gold'], ['silver', 'red'], ['green', 'gold'], ['red', 'silver'], ['gold', 'green'], ['silver']];
const N = 64, RISE = 1.15, LIFE = 2.9, MAXB = 18, GLOW = 2.4, DRAG = 2.3, FALL = 2.2, SPARKS = 6, PEAK = 26, PERIOD = 6.5;
const hexes = (c) => (Array.isArray(c) ? c : [c]).map((x) => COL[x] || x);

// ---- an event: where and when it bursts, its colours, and every particle's seeded flight ----------------------------
function make(tb, x, y, z, cols, rocket, size, seed) {
  const q = P2.rng(seed), P = new Float32Array(N * 9), cs = hexes(cols).map((h) => new THREE.Color(h));
  for (let j = 0; j < N; j++) {
    const yv = 1 - 2 * (j + 0.5) / N, rr = Math.sqrt(1 - yv * yv), a = j * 2.39996 + q() * 0.3, o = j * 9;   // a Fibonacci sphere, jittered
    P[o] = Math.cos(a) * rr; P[o + 1] = yv; P[o + 2] = Math.sin(a) * rr;
    P[o + 3] = (9.5 + q() * 3.5) * size;                       // speed
    P[o + 4] = (q() - 0.5) * 9; P[o + 5] = (q() - 0.5) * 11;   // tumble rates
    P[o + 6] = q() * TAU;                                      // phase
    P[o + 7] = Math.floor(q() * cs.length);                    // colour
    P[o + 8] = (0.42 + q() * 0.26) * Math.max(0.8, size);       // card size
  }
  return { tb, x, y, z, cs, rocket, size, P, sway: q() * TAU };
}

// ---- the story's schedule: hand-placed volleys for the shots, a seeded fill by the scene's mood ------------------
const story = [];
function storySchedule() {
  const q = P2.rng(7501), add = (tb, x, y, z, pal, size = 1) => story.push(make(tb, x, y, z, pal, true, size, 7600 + story.length));
  // the stroke of twelve over the village, then over the house roof while the door opens, then the crescendo of the reveal
  add(75.6, -8, 29, -58, ['gold', 'red'], 1.15); add(76.3, 10, 25, -54, ['green', 'silver']); add(77.0, -22, 26, -62, ['red']); add(77.6, 3, 34, -80, ['silver', 'gold'], 1.2);
  add(78.3, 18, 30, -70, ['gold', 'green']); add(79.0, -12, 32, -74, ['red', 'silver']);
  add(81.4, -24, 24, 32, ['gold', 'red']); add(82.6, -6, 28, 38, ['green', 'silver']); add(83.6, -36, 22, 24, ['red', 'gold']);   // south, behind the door shot: their light on the house front
  add(85.0, 18, 16, -8, ['gold', 'silver'], 1.1); add(85.8, 28, 20, -18, ['red', 'green']); add(86.7, 12, 19, -30, ['silver', 'red']);   // east, ahead of him as he stops to watch
  add(90.8, -14, 28, -60, ['red', 'gold'], 1.2); add(91.5, 18, 26, -52, ['silver', 'green']); add(92.1, -30, 25, -50, ['gold']); add(92.7, 4, 33, -76, ['green', 'red'], 1.25);
  add(93.3, 28, 29, -70, ['red', 'silver']); add(93.8, -22, 32, -84, ['silver', 'gold']); add(94.4, 12, 25, -44, ['gold', 'green']);
  const gap = (t) => (t < 80 ? 0.9 : t < 90 ? 1.6 : t < 95 ? 99 : t < 123 ? 6 + q() * 4 : 2.4 + q() * 2);
  for (let t = MIDNIGHT + 0.9; t < END - 2; t += gap(t)) {
    if (t >= 90 && t < 95) continue;
    const ch3 = t > 123;
    add(t + q() * 0.4, (q() - 0.5) * (ch3 ? 70 : 90), 26 + q() * 12, (ch3 ? -60 : -55) + (q() - 0.5) * 50, PAL[Math.floor(q() * PAL.length)], 0.9 + q() * 0.3);
  }
  story.sort((a, b) => a.tb - b.tb);
}

// ---- exploration: a window every PERIOD s, its rocket aimed where the camera looks at launch (the top of the frame) --
const explore = new Map(), extra = [];
function exploreEvents(t) {
  const k1 = Math.floor(t / PERIOD);
  for (let k = k1 - 1; k <= k1; k++) {
    if (k < 0 || explore.has(k)) continue;
    const q = P2.rng(8800 + k * 31), tb = k * PERIOD + 2 + q() * (PERIOD - 3);
    if (t < tb - RISE) continue;
    const g = H.target, n = q() < 0.35 ? 2 : 1, list = [];
    for (let i = 0; i < n; i++) list.push(make(tb + i * 0.7, g.x + (q() - 0.5) * 44, 12 + q() * 4, g.z + 2 + q() * 9, PAL[(k + i) % PAL.length], true, 0.75, 9000 + k * 7 + i));
    explore.set(k, list);
  }
  for (const k of explore.keys()) if (k < k1 - 2) explore.delete(k);
  return [...explore.values()].flat();
}

let now = 0, mode = () => 'story';
/** One burst now at (x, y, z), no rocket. */
export function burst(x, y, z, colors = ['gold', 'red']) { extra.push(make(now, x, y, z, colors, false, 1, 5000 + extra.length * 13)); }
/** A volley of 14 rockets over ~5 s round where the camera looks. */
export function finale() {
  const g = H.target.clone(), q = P2.rng(6100 + extra.length);
  for (let i = 0; i < 14; i++) extra.push(make(now + RISE + 0.2 + i * 0.34 + q() * 0.15, g.x + (q() - 0.5) * 50, 12 + q() * 5, g.z + 1 + q() * 10, PAL[i % PAL.length], true, 0.8 + q() * 0.3, 6200 + extra.length));
}

// ---- the cards: confetti and stars in two instanced pools, the streaks and their sparks, three lamps ------------------
const star = (R, r0) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, s = i % 2 ? r0 : R; return [Math.cos(a) * s, Math.sin(a) * s]; });
const shapeGeo = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
const pool = (geo, n, mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })) => {
  const m = new THREE.InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
  m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; H.scene.add(m); return m;
};
// a soft glow behind each burst (the paper has no bloom): a radial-gradient disc added over the sky, facing the camera
function haloTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let conf, stars, streaks, sparks, halos; const lamps = [];
export function build(S) {
  mode = () => S.mode;
  storySchedule();
  conf = pool(shapeGeo([[-0.5, -0.3], [0.5, -0.3], [0.5, 0.3], [-0.5, 0.3]]), MAXB * N / 2);
  stars = pool(shapeGeo(star(0.62, 0.26)), MAXB * N / 2);
  streaks = pool(shapeGeo([[-0.09, -1.4], [0.09, -1.4], [0.05, 1.4], [-0.05, 1.4]]), MAXB);
  sparks = pool(shapeGeo(star(0.3, 0.12)), MAXB * SPARKS);
  halos = pool(new THREE.PlaneGeometry(1, 1), MAXB, new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  for (let i = 0; i < 3; i++) { const L = new THREE.PointLight('#ffffff', 0, 75, 1); L.castShadow = false; H.scene.add(L); lamps.push(L); }
  const clear = () => { explore.clear(); extra.length = 0; };
  S.onStory(clear); H.onRestart(clear);
}

const _o = new THREE.Object3D(), _c = new THREE.Color(), _w = new THREE.Color(1, 1, 1), cam = new THREE.Vector3();
const ease = (u) => 1 - (1 - u) * (1 - u);
let heard = 0;   // the clock at the last step: a launch or a burst the clock crosses is heard (audio/sound.js records it for the video)
export function update(t) {
  now = t;
  const list = (mode() === 'story' ? story : exploreEvents(t)).concat(extra);
  if (t < heard) heard = t;                                     // a restart: nothing to hear
  for (const e of list) { if (e.rocket && heard < e.tb - RISE && e.tb - RISE <= t) sound.whistle(e.x, 1, e.z); if (heard < e.tb && e.tb <= t) sound.boom(e.x, e.y, e.z); }
  heard = t;
  let nc = 0, ns = 0, nk = 0, np = 0, nh = 0; const flashes = [];
  cam.copy(H.camera.position);
  for (const e of list) {
    const a = t - e.tb;
    if (a < -RISE || a > LIFE || (!e.rocket && a < 0)) continue;
    if (a < 0) {                                                  // the rocket: a streak card climbing, sparks behind it
      if (nk >= MAXB) continue;
      const u = (a + RISE) / RISE, y = 1 + (e.y - 1) * ease(u), yaw = Math.atan2(cam.x - e.x, cam.z - e.z), wob = 0.25 * Math.sin(u * 9 + e.sway);
      _o.position.set(e.x + wob, y, e.z); _o.rotation.set(0, yaw, wob * 0.15); _o.scale.set(1.2, 0.7 + 0.6 * (1 - u), 1); _o.updateMatrix();
      streaks.setMatrixAt(nk, _o.matrix); streaks.setColorAt(nk, _c.set(COL.gold).multiplyScalar(GLOW * 1.2)); nk++;
      for (let i = 1; i <= SPARKS && np < MAXB * SPARKS; i++) {
        const v = Math.max(0, u - i * 0.035), sy = 1 + (e.y - 1) * ease(v) - 1.6;
        _o.position.set(e.x + 0.25 * Math.sin(v * 9 + e.sway) + Math.sin(i * 2.1 + e.sway) * 0.15 * i, sy, e.z); _o.rotation.set(0, yaw, i + t * 6); _o.scale.setScalar(Math.max(0.05, 0.9 - i * 0.13)); _o.updateMatrix();
        sparks.setMatrixAt(np, _o.matrix); sparks.setColorAt(np, _c.set(COL.gold).multiplyScalar(GLOW)); np++;
      }
      continue;
    }
    if (a < 1.4) flashes.push(e);
    const s = (1 - Math.exp(-DRAG * a)) / DRAG, u = a / LIFE, pop = Math.min(1, a / 0.08), shrink = u > 0.55 ? Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2) : 1;
    for (let j = 0; j < N; j++) {
      const o = j * 9, P = e.P, isStar = j % 2, mesh = isStar ? stars : conf, n = isStar ? ns : nc;
      if (n >= MAXB * N / 2) continue;
      const v = P[o + 3], ph = P[o + 6], sw = 0.35 * Math.sin(2.1 * a + ph) * Math.min(1, a);
      _o.position.set(e.x + P[o] * v * s + sw, e.y + P[o + 1] * v * s - FALL * (a - s), e.z + P[o + 2] * v * s + sw * 0.5);
      _o.rotation.set(ph + P[o + 4] * a, ph * 0.7 + P[o + 5] * a, ph * 1.3 + P[o + 4] * 0.6 * a);
      _o.scale.setScalar(Math.max(1e-3, P[o + 8] * pop * shrink)); _o.updateMatrix();
      const c = e.cs[P[o + 7]], hot = a < 0.18 ? 1 + (0.18 - a) * 4 : 1;       // a white-hot start, then the colour
      const tw = c.r > 0.85 && c.g > 0.7 ? 0.7 + 0.6 * Math.max(0, Math.sin(13 * a + ph)) : 0.92 + 0.12 * Math.sin(7 * a + ph);
      _c.copy(c).lerp(_w, Math.min(1, (hot - 1) * 0.9)).multiplyScalar(GLOW * tw * hot);
      mesh.setMatrixAt(n, _o.matrix); mesh.setColorAt(n, _c);
      if (isStar) ns++; else nc++;
    }
    if (nh < MAXB) {                                               // the glow: a white flash that spreads, then the colour fading
      const f = (a < 0.06 ? a / 0.06 : Math.exp(-(a - 0.06) * 2.2)) * 0.9 + 0.12 * (1 - u);
      _o.position.set(e.x, e.y - FALL * (a - s) * 0.5, e.z); _o.quaternion.copy(H.camera.quaternion); _o.scale.setScalar(e.size * (6 + 9 * Math.min(1, s * 2.3))); _o.updateMatrix();
      halos.setMatrixAt(nh, _o.matrix); halos.setColorAt(nh, _c.copy(e.cs[0]).lerp(_w, Math.max(0.25, 1 - a * 3)).multiplyScalar(f)); nh++;
    }
  }
  for (const [m, n] of [[conf, nc], [stars, ns], [streaks, nk], [sparks, np], [halos, nh]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  // the flash: the three newest bursts light the roofs, a quick white-hot peak and a coloured fall
  flashes.sort((p, q) => q.tb - p.tb);
  lamps.forEach((L, i) => {
    const e = flashes[i]; if (!e) { L.intensity = 0; return; }
    const a = t - e.tb, f = a < 0.05 ? a / 0.05 : Math.exp(-(a - 0.05) * 3.4);
    L.position.set(e.x, e.y, e.z); L.color.copy(e.cs[0]).lerp(_w, 0.35); L.intensity = PEAK * e.size * f;
  });
}
