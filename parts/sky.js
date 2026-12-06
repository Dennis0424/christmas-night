// The night sky, the paper way (session B): a ring of deep-blue card panels printed with stars round the whole village
// and a starry ceiling (a stage cyclorama, unlit so it reads evenly), a cream moon disc with printed craters that
// glows, layered cloud flats that drift a little, and three rows of snowy mountain flats along the north edge.
// Only the story's low shots see it: the 44 deg exploration view looks down past it (its top edge meets the page).
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, D, THREE, TAU } from './common.js';

export const SKY = { x: 0, z: -50, r: 250, h: 300, n: 20 };          // the panorama: centre, radius, height, panels
export const MOON_CAM = [4, 16, 18];                                   // story/ch2.js's moon shot stands here...
export const MOON = { x: -49.7, y: 104.8, z: -200.3, r: 18 };          // ...and Santa crosses this at 103 s (parts/santa.js)
const FACE = new THREE.Vector3(0, 18, 14);                              // where the flats turn to face (the story's camera)
const INK = { deep: '#0a1036', mid: '#141f55', low: '#22306e', star: '#fff2cf', starB: '#ffe9a8', hill: '#0b1336' };

const r = P2.rng(4242);
const starPath = (g, x, y, R, n = 5, inner = 0.45, rot = 0) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? R * inner : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); g.fill();
};
const unlit = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t }); };
const noShadow = (o) => o.traverse((m) => { m.castShadow = false; m.receiveShadow = false; });
const facing = (obj) => { obj.lookAt(FACE.x, obj.position.y, FACE.z); };

// ---- the panorama: panels of deep-blue card, star dust printed on, cut-paper stars laid on, far hills along the foot --
const PANEL = { w: 7.83, h: 30 };    // shape units (x10 in the world)
const paintPanel = (seed) => (P) => {
  const { box } = P, q = P2.rng(seed), b = (a, c) => a + q() * (c - a);
  P.draw((g) => { const gr = g.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, INK.low); gr.addColorStop(0.16, '#1a2862'); gr.addColorStop(0.55, INK.mid); gr.addColorStop(1, INK.deep);
    g.fillStyle = gr; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h + 2); });
  P.felt(0.5);
  P.draw((g) => { for (let i = 0; i < 260; i++) { const y = b(2.2, box.y1), s = b(0.012, 0.035) * (q() < 0.1 ? 2 : 1);
    g.fillStyle = P2.rgba(q() < 0.3 ? INK.starB : INK.star, b(0.35, 0.95)); D.ell(g, b(box.x0, box.x1), y, s, s); } });
  P.layer((g) => { for (let i = 0; i < 9; i++) starPath(g, b(box.x0 + 0.3, box.x1 - 0.3), b(4, box.y1 - 0.5), b(0.07, 0.16), q() < 0.5 ? 4 : 5, q() < 0.5 ? 0.38 : 0.45, b(0, 1)); }, INK.star, { lip: 0.7, shadow: 0.9, depth: 0.5 });
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 1, -1); let x = box.x0 - 1; g.lineTo(x, 1.2);
    while (x < box.x1 + 1) { const w = b(0.8, 2.2); g.quadraticCurveTo(x + w / 2, b(1.4, 2.4), x + w, b(0.9, 1.4)); x += w; }
    g.lineTo(box.x1 + 1, -1); g.closePath(); g.fill(); }, INK.hill, { lip: 0.4, shadow: 0.6, depth: 0.6 });
};
function buildPanorama(group) {
  const prints = [0, 1, 2, 3, 4].map((i) => unlit(P2.printCard(P2.shape.rect(PANEL.w, PANEL.h), { pxPerUnit: 50, sheet: H.paper.sheet, seed: 900 + i, bleed: INK.mid, paint: paintPanel(900 + i) }).canvas));
  const apo = SKY.r * Math.cos(Math.PI / SKY.n), geo = new THREE.PlaneGeometry(PANEL.w * 10 * 1.03, SKY.h);
  for (let i = 0; i < SKY.n; i++) {
    const a = (i / SKY.n) * TAU, m = new THREE.Mesh(geo, prints[i % prints.length]);
    m.position.set(SKY.x + Math.sin(a) * apo, SKY.h / 2 - 2, SKY.z - Math.cos(a) * apo);
    m.lookAt(SKY.x, SKY.h / 2 - 2, SKY.z); group.add(m);
  }
  // the ceiling: one round card of the deepest blue, more stars
  const c = P2.printCard(P2.shape.rect(10, 10), { pxPerUnit: 60, sheet: H.paper.sheet, seed: 950, paint: (P) => {
    P.fill('#090e30'); P.felt(0.5); const q = P2.rng(951);
    P.draw((g) => { for (let i = 0; i < 420; i++) { const s = 0.008 + q() * 0.02; g.fillStyle = P2.rgba(INK.star, 0.3 + q() * 0.6); D.ell(g, -5 + q() * 10, q() * 10, s, s); } });
  } }).canvas;
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(SKY.r * 1.02, SKY.n), unlit(c));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(SKY.x, SKY.h - 2, SKY.z); group.add(ceil);
}

// ---- the moon: a cream disc, craters as layered paper, the whole face glowing softly -------------------------------
function buildMoon(group) {
  const R = 3, pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; pts.push([Math.cos(a) * R, R + Math.sin(a) * R]); }
  const craters = [[-0.9, 3.9, 0.62], [0.8, 4.4, 0.4], [1.1, 2.4, 0.75], [-1.3, 1.9, 0.38], [-0.2, 1.1, 0.5], [0.15, 3.1, 0.28], [1.9, 3.6, 0.24], [-1.9, 3.0, 0.3]];
  const moon = makeCard(pts, { paper: H.paper, seed: 960, pxPerUnit: 70, thickness: 0.05, edgeWidth: 0.05, folds: [], back: 'mirror', contact: { amount: 0 },
    glow: 1.0, glowColor: '#fff2d4', paint: (P) => {
      P.gradient('#fbf3dc', '#eadcb6', 0.6); P.felt(0.6);
      P.layer((g) => { D.ell(g, -0.4, 3.4, 1.5, 1.1, 0.4); D.ell(g, 1.0, 1.6, 1.2, 0.8, -0.3); }, '#efe2bf', { lip: 0.6, shadow: 0.4, depth: 0.8 });   // the seas
      P.layer((g) => { for (const [x, y, s] of craters) D.ell(g, x, y, s, s); }, '#d8c79c', { lip: 1, shadow: 0.9, shade: 1, depth: 0.8 });
      P.layer((g) => { for (const [x, y, s] of craters) D.ell(g, x + s * 0.12, y - s * 0.1, s * 0.62, s * 0.62); }, '#e6d8b2', { lip: 0.5, shadow: 0.6, depth: 0.5 });
      P.innerShade('#a8946a', { alpha: 0.35, blurPx: 14 });
      P.glow((g) => { D.ell(g, 0, R, R, R); g.fillStyle = 'rgba(0,0,0,0.45)'; for (const [x, y, s] of craters) D.ell(g, x, y, s, s); });
    } });
  moon.scale.setScalar(MOON.r / R); moon.position.set(MOON.x, MOON.y - MOON.r, MOON.z); facing(moon);
  group.add(moon); return moon;
}

// ---- clouds: banks of lobes, three layers each (the back one darkest), a moonlit lip on the top edges ---------------
const CLOUD_INK = ['#4a5488', '#66709f', '#8b94c0'];
function cloudDesign(seed) {
  const q = P2.rng(seed), w = 12, lobes = [];
  let x = -w / 2 + 1.6; while (x < w / 2 - 1.6) { const s = 1.3 + q() * 1.2, mid = 1 - Math.abs(x) / (w / 2); lobes.push([x, 0.9 + mid * 1.2 + q() * 0.4, s * (0.75 + mid * 0.45)]); x += s * (1.0 + q() * 0.4); }
  const layer = (k) => P2.fromDrawing((g) => { g.beginPath(); g.rect(-w / 2 - 2, 0, w + 4, 6); g.clip();   // a flat base: the low lobes are cut there
    D.rect(g, -w / 2 + 0.6 + k * 0.5, 0, w - 1.2 - k, 1.1, 0.5); for (const [lx, ly, s] of lobes) D.ell(g, lx * (1 - k * 0.08), ly * (1 - k * 0.15), s * (1 - k * 0.14), s * (1 - k * 0.2)); },
    { w: w + 4, h: 6, res: 16, simplify: 0.6, name: 'cloud' });
  return [0, 1, 2].map((k) => { const pts = layer(k), col = CLOUD_INK[k];
    const mesh = makeCard(pts, { paper: H.paper, seed: seed * 3 + k, pxPerUnit: 22, thickness: 0.06, edgeWidth: 0.07, folds: [], back: 'mirror', contact: { amount: 0 }, effects: 1,
      paint: (P) => { P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.12), 0); P.felt(0.6);
        P.layer((g) => { for (const [lx, ly, s] of lobes) D.ell(g, lx * (1 - k * 0.08) - s * 0.15, ly * (1 - k * 0.15) + s * 0.25, s * 0.55, s * 0.45); }, P2.mix(col, '#dfe4f6', 0.3), { lip: 1.4, shadow: 0.5, depth: 0.7, lipColor: '#fff6de' });
        P.innerShade('#1c2050', { alpha: 0.3, blurPx: 10 }); } });
    return { pts, mesh }; });
}
// [x, y, z, scale, design, flip]: where the team shows between them, one low across the moon's foot, one to vanish behind
export const CLOUDS = [[-150, 98, -148, 5.2, 0, 1], [-86, 76, -170, 4.2, 1, -1], [-64, 84, -188, 3.4, 2, 1], [-8, 122, -232, 5.6, 1, 1], [44, 106, -214, 4.6, 0, -1],
  [128, 95, -200, 5.0, 2, -1], [168, 74, -116, 4.6, 1, 1], [-176, 72, -60, 4.4, 2, -1], [90, 130, -180, 4.0, 0, 1], [-120, 132, -205, 4.2, 2, 1]];
const clouds = [];
function buildClouds(group) {
  const designs = [cloudDesign(31), cloudDesign(47), cloudDesign(59)], used = [];
  for (const [x, y, z, s, d, flip] of CLOUDS) {
    const c = new THREE.Group(); c.position.set(x, y, z); facing(c);
    designs[d].forEach(({ pts, mesh }, k) => { const m = used[d] ? makeCard(pts, { materials: mesh.material, thickness: 0.06 }) : mesh;
      m.position.set(k * 0.35 * flip, -k * 0.15, k * 0.5); m.scale.set(flip, 1, 1); c.add(m); });
    used[d] = true;
    c.scale.setScalar(s); group.add(c); clouds.push({ c, x, z, ph: r() * TAU });
  }
}

// ---- the mountains: three rows of snowy peaks along the north edge, the back row tallest and darkest -----------------
const ROCK = ['#5c6aa0', '#4a5790', '#3a467e'], SNOWCAP = ['#e9eef8', '#d5ddef', '#c3cce6'];
function rangeDesign(seed, k) {
  const q = P2.rng(seed), w = 24, peaks = [];
  let x = -w / 2 - 0.5; while (x < w / 2 + 0.5) { const h = 3.2 + q() * 3.6 + k * 0.6; peaks.push([x + q() * 0.8, h, 1.6 + q() * 1.6]); x += 2.4 + q() * 2.6; }
  const top = (px) => Math.max(0.8, ...peaks.map(([cx, h, s]) => h - Math.abs(px - cx) * (h / (s * 1.6))));
  const pts = [[w / 2, 0]]; for (let i = 0; i <= 96; i++) { const px = w / 2 - (i / 96) * w; pts.push([px, top(px) + (q() - 0.5) * 0.1]); } pts.push([-w / 2, 0]);
  const paint = (P) => {
    const rock = ROCK[k], snow = SNOWCAP[k];
    P.gradient(P2.shade(rock, 0.06), P2.shade(rock, -0.18), 0); P.felt(0.7);
    P.layer((g) => { for (const [cx, h, s] of peaks) { const L = s * 1.6; g.beginPath(); g.moveTo(cx, h); g.lineTo(cx + L * 0.9, 0); g.lineTo(cx + L * 0.1, 0); g.closePath(); g.fill(); } }, P2.shade(rock, -0.14), { lip: 0.3, shadow: 0.6, depth: 1.2 });   // the shaded faces
    P.layer((g) => { for (const [cx, h, s] of peaks) { const L = s * 1.6, d = h * (0.34 + q() * 0.12), y = h - d, hw = d * L / h; g.beginPath(); g.moveTo(cx, h + 0.1); g.lineTo(cx + hw, y);
      const n = 5; for (let j = 1; j <= n; j++) { const u = j / n; g.lineTo(cx + hw - u * 2 * hw, y + (j % 2 ? -0.25 - q() * 0.35 : 0.1 + q() * 0.25)); } g.closePath(); g.fill(); } }, snow, { lip: 1, shadow: 0.9, depth: 1.2 });
    if (k === 0) P.layer((g) => { for (let px = -w / 2; px < w / 2; px += 0.32 + q() * 0.25) { const hh = 0.5 + q() * 0.55; g.beginPath(); g.moveTo(px - hh * 0.32, 0); g.lineTo(px, hh); g.lineTo(px + hh * 0.32, 0); g.closePath(); g.fill(); } }, '#24375a', { lip: 0.4, shadow: 0.5, depth: 0.8 });   // a far fir line at the foot
    P.innerShade('#141a44', { alpha: 0.3, blurPx: 12 });
  };
  return { pts, mesh: makeCard(pts, { paper: H.paper, seed, pxPerUnit: 18, thickness: 0.08, edgeWidth: 0.09, back: 'mirror', contact: { amount: 0.2, height: 0.8 }, paint }) };
}
// rows: z, scale, and the x of each flat; each nearer row lower and lighter, fanned a little so they read in depth
const ROWS = [{ z: -146, s: 4.4, xs: [-190, -95, 0, 95, 190], k: 0 }, { z: -160, s: 5.2, xs: [-220, -110, 4, 112, 220], k: 1 }, { z: -176, s: 6.0, xs: [-250, -125, -6, 122, 250], k: 2 }];
function buildMountains(group) {
  for (const row of ROWS) {
    const designs = [rangeDesign(700 + row.k * 10, row.k), rangeDesign(701 + row.k * 10, row.k)];
    row.xs.forEach((x, i) => { const d = designs[i % 2], m = i < 2 ? d.mesh : makeCard(d.pts, { materials: d.mesh.material });
      m.scale.set(row.s * (i % 3 === 2 ? -1 : 1), row.s * (0.92 + (i % 3) * 0.06), row.s);
      m.position.set(x, 0, row.z + Math.abs(x) * 0.18); m.rotation.y = -Math.atan2(x, 230) * 0.6; group.add(m); });
  }
}

let moon = null;
export function build(S) {
  const sky = new THREE.Group(); sky.name = 'sky';
  buildPanorama(sky); moon = buildMoon(sky); buildClouds(sky); buildMountains(sky);
  noShadow(sky); H.scene.add(sky);
  return sky;
}

// the clouds drift a few units and back over a few minutes; the moon glows a touch brighter at night's height
export function update(t) {
  for (const { c, x, z, ph } of clouds) { c.position.x = x + 6 * Math.sin(t * 0.021 + ph); c.position.z = z + 1.5 * Math.sin(t * 0.017 + ph); }
}
