// Merry Christmas: a pop-up paper card of Christmas Eve (papercraft skill, 3D path). harness.js and lib/ are the kit,
// unchanged; this file is the world.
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
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

const C = {
  snow: '#d3dbea', snowLo: '#aab6d3', snowHi: '#eef2f9', path: '#bcc7df',
  pine: '#2f5d4a', pineB: '#3c6a4c', trunk: '#6a3f2a', log: '#a8623a', logD: '#6e3a22', brick: '#b2573d', roof: '#7a3324',
  red: '#c8332b', gold: '#e6b548', cream: '#f4ead6', green: '#2f7a55', blue: '#3f6fb0', window: '#ffc45a', ink: '#2b2233',
  coat: '#d9a03a', hat: '#2f6f7a', skin: '#f1d9b8', hair: '#6b3a22', deer: '#a8703f', deerD: '#7a4c2a', antler: '#c9a36a', stone: '#8d93a3',
};
// Christmas Eve light: the kit's night set, a little brighter so every print reads, the far haze a deep navy
const EVE = { ...MOODS.night, ki: 2.0, fi: 0.9, glow: 1.5, lamp: 5, leak: '#3d4f9c',
  post: { ...MOODS.night.post, haze: '#101c48', hazeStart: 24, hazeEnd: 72, hazeAmount: 0.85 } };
const HERO_AT = [3, -2];
const H = createHarness({ ground: C.snow, stock: '#eef1f6', play: true, aspect: '16:9', moods: { ...MOODS, eve: EVE }, mood: 'eve',
  view: { pitch: 44, dist: 66, target: [0, 3.5, -9], follow: [-3, -7] }, bounds: { x0: -64, x1: 64, z0: -62, z1: 38 },
  walkArea: { x0: -22, x1: 22, z0: -17, z1: 5 }, camBox: { x0: -1.5, x1: 1.5, z0: -10, z1: -8 }, subject: [0, -6], lens: { greenDesat: 0.1 } });
const THREE = H.THREE, D = P2.draw2, TAU = Math.PI * 2;
let rnd = P2.rng(101);
const between = (a, b) => a + rnd() * (b - a);
const SN = { shadowColor: 'rgba(52,72,128,0.42)', lipColor: '#ffffff', shadeColor: '#5b6fa6', rimColor: '#ffffff' };   // snow layers: blue shadows, never warm
const snowShade = (P, alpha = 0.3) => P.innerShade('#4f66a6', { alpha, blurPx: 9 });

// the house (a box fold: the front wall stands on the hinge line, the box runs back from it)
const HOUSE = { x: -11, z: -7, yaw: 0.3, w: 10, d: 6.6, wallH: 5.2, roofH: 3.4 };
const toWorld = (lx, lz) => [HOUSE.x + lx * Math.cos(HOUSE.yaw) + lz * Math.sin(HOUSE.yaw), HOUSE.z - lx * Math.sin(HOUSE.yaw) + lz * Math.cos(HOUSE.yaw)];
const DOOR = { x0: -3.7, x1: 0.7, y0: 0.14, yr: 2.6, ry: 1.5 }, DOOR_X = (DOOR.x0 + DOOR.x1) / 2;
const TREE = [9, -10];
// the leading line: a trodden path from the door past the snowman to the tree, and one down to the bottom edge
const path = P2.pathLine([toWorld(DOOR_X, 1.6), [-7, -2.6], [-1, -1.6], [4, -3.4], [7.4, -5.6]]);
const path2 = P2.pathLine([[-1, -1.6], [1.2, 3], [-2, 9], [2, 16], [0, 28]]);

// ---- the printed ground -------------------------------------------------------------------------------------------
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
  washes([C.snowLo, C.snowLo, C.snowHi, C.snowHi, '#bcc7de']);
  for (let k = 0; k < 30; k++) {                                      // drifts: torn pale pieces on a periwinkle shadow
    const cx = -58 + r() * 116, cz = -52 + r() * 80, w = 6 + r() * 10, d = 2 + r() * 3.2, a = r() * 0.6 - 0.3;
    const blob = (ox, oz) => Array.from({ length: 22 }, (_, i) => { const t = i / 22 * TAU, q = 1 + 0.12 * Math.sin(t * 3 + k) + 0.08 * Math.sin(t * 5 + k * 2), u = Math.cos(t) * w / 2 * q, v = Math.sin(t) * d / 2 * q; return [cx + ox + u * Math.cos(a) - v * Math.sin(a), cz + oz + u * Math.sin(a) + v * Math.cos(a)]; });
    torn(blob(0.3, 0.35), P2.rgba(C.snowLo, 0.6), 'rgba(0,0,0,0)'); torn(blob(0, 0), P2.rgba(C.snowHi, 0.85), 'rgba(255,255,255,0.6)');
  }
  for (const p of [path, path2]) { torn(bandOf(p.pts, 1.45), C.path, 'rgba(244,247,253,0.75)'); line(p.pts, 1.2, P2.rgba('#a9b6d4', 0.45)); }
  for (const p of [path, path2]) for (let i = 2, s = 1; i < p.pts.length - 2; i += 2, s = -s) {   // boot prints, left and right
    const [x, z] = p.pts[i], [x1, z1] = p.pts[i + 1], a = Math.atan2(z1 - z, x1 - x), n = 0.32 * s;
    g.save(); g.translate(X(x - Math.sin(a) * n), Z(z + Math.cos(a) * n)); g.rotate(a); g.fillStyle = P2.rgba('#7f8fb8', 0.6);
    g.beginPath(); g.ellipse(0, 0, 0.3 * ppu, 0.15 * ppu, 0, 0, TAU); g.fill(); g.restore();
  }
  g.save(); g.translate(X(HOUSE.x), Z(HOUSE.z)); g.rotate(-HOUSE.yaw); g.scale(ppu, ppu);   // the house's plank floor and a rug by the fire
  g.fillStyle = '#9a6a42'; g.fillRect(-HOUSE.w / 2, -HOUSE.d, HOUSE.w, HOUSE.d);
  g.fillStyle = 'rgba(70,40,22,0.5)'; for (let x = -HOUSE.w / 2 + 0.9; x < HOUSE.w / 2; x += 0.9) g.fillRect(x, -HOUSE.d, 0.07, HOUSE.d);
  g.fillStyle = '#b8392f'; g.beginPath(); g.ellipse(DOOR_X, -0.75, 1.9, 0.6, 0, 0, TAU); g.fill();
  g.strokeStyle = '#f0dfc0'; g.lineWidth = 0.12; g.beginPath(); g.ellipse(DOOR_X, -0.75, 1.5, 0.4, 0, 0, TAU); g.stroke();
  g.restore();
  drifts((x, y) => {                                                  // sparkles gathered in drifts: dots and little crosses
    g.fillStyle = r() < 0.6 ? 'rgba(255,255,255,0.9)' : P2.rgba('#8fa2cf', 0.7); const s = 1.2 + r() * 1.6;
    if (r() < 0.7) { g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); } else { g.fillRect(x - s * 2, y - s * 0.4, s * 4, s * 0.8); g.fillRect(x - s * 0.4, y - s * 2, s * 0.8, s * 4); }
  });
});

// ---- firs: tiered, every tier its own cut layer with a snow cap; the big one carries garlands, baubles and a star -----
function fir(r, { w, h, tiers = 4 }) {
  const tw = w * 0.13, tH = h * 0.1, th = (h - tH) / tiers, T = [];
  for (let i = 0; i < tiers; i++) T.push({ hw: (w / 2) * (1 - (i / tiers) * 0.7) * (0.95 + r() * 0.1), yb: tH + i * th * 0.94 });
  T.forEach((t, i) => { t.yv = i + 1 < tiers ? T[i + 1].yb : h; t.top = i + 1 < tiers ? T[i + 1].yb + (h - T[i + 1].yb) * 0.55 : h; });
  const R = [[tw / 2, 0], [tw / 2, tH * 0.9], [T[0].hw * 0.5, T[0].yb - th * 0.03]];
  T.forEach((t, i) => { R.push([t.hw, t.yb + th * 0.08], [t.hw * 0.97, t.yb + th * 0.2]); if (i + 1 < tiers) R.push([T[i + 1].hw * 0.6, t.yv + th * 0.04]); });
  R.push([0.02, h]);
  return { pts: [...R, ...R.slice().reverse().map(([x, y]) => [-x, y])], T, tw, tH, th, w, h };
}
const tierEdge = (F, t, y) => t.hw * 1.05 * (t.top + 0.5 - y) / (t.top + 0.5 - t.yb);      // a tier's half-width at height y
const paintFir = (F, { green = C.pine, fancy = false, extra = null } = {}) => (P) => {
  const { r } = P;
  P.fill(P2.shade(green, -0.22)); P.felt(1);
  P.layer((g) => g.fillRect(-F.tw / 2 - 0.05, -1, F.tw + 0.1, F.tH + 1 + F.th * 0.3), C.trunk, { lip: 0.6 });
  F.T.forEach((t, k) => {
    const n = Math.max(3, Math.round(t.hw * 2 / (F.w * 0.2))), sw = t.hw * 2.1 / n, dep = Math.min(sw * 0.3, F.th * 0.14), x0 = -t.hw * 1.05;
    P.layer((g) => { g.beginPath(); g.moveTo(x0, t.yb + dep); for (let i = 0; i < n; i++) g.quadraticCurveTo(x0 + (i + 0.5) * sw, t.yb - dep, x0 + (i + 1) * sw, t.yb + dep); g.lineTo(0, t.top + 0.5); g.closePath(); g.fill(); },
      k % 2 ? P2.mix(green, '#7fae7a', 0.16) : green, { rim: 0.5, lip: 0.7, rimColor: '#9cc49a' });
    const band = t.yv - t.yb, ys = t.yb + band * (fancy ? 0.64 : 0.46);
    P.draw((g) => {                                                   // needle dashes in the green fringe
      for (const [col, m] of [[P2.mix(green, '#dfe9a8', 0.5), 5], [P2.shade(green, -0.4), 4]]) { g.fillStyle = col;
        for (let i = 0; i < m; i++) { const u = (r() - 0.5) * 1.5, y = t.yb + dep * 1.6 + r() * (ys - t.yb) * 0.6; P2.fillLeaf(g, u * tierEdge(F, t, y) * 0.8, y, band * 0.2, -Math.PI / 2 + u * 0.5, 0.18); } }
    });
    P.layer((g) => {                                                  // the snow lying on this tier: a drippy lower edge
      const a = tierEdge(F, t, ys) * 0.97, m = Math.max(2, Math.round(a * 2 / (F.w * 0.22))), s = a * 2 / m;
      g.beginPath(); g.moveTo(-a, ys + 0.04); for (let i = 0; i < m; i++) g.quadraticCurveTo(-a + (i + 0.5) * s, ys - (0.1 + r() * 0.2) * band, -a + (i + 1) * s, ys + 0.04); g.lineTo(0, t.top + 0.5); g.closePath(); g.fill();
    }, C.snowHi, { ...SN, lip: 0.8 });
  });
  if (fancy) {
    F.T.forEach((t, k) => {                                           // a gold garland swagged across every tier
      const band = t.yv - t.yb, s = k % 2 ? 1 : -1, y0 = t.yb + band * 0.5, y1 = t.yb + band * 0.2, a0 = tierEdge(F, t, y0) * 0.92, a1 = tierEdge(F, t, y1) * 0.92;
      P.layer((g) => { g.lineWidth = 0.17; g.beginPath(); g.moveTo(-s * a0, y0); g.quadraticCurveTo(0, y1 - band * 0.16, s * a1, y1); g.stroke(); }, C.gold, { lip: 0.8, depth: 0.6 });
    });
    const B = baubles(F);
    P.layer((g) => { for (const [x, y, c] of B) { g.fillStyle = c; D.ell(g, x, y, 0.3, 0.3); } }, C.red, { lip: 1, depth: 0.8 });
    P.draw((g) => { for (const [x, y] of B) { g.fillStyle = C.gold; g.fillRect(x - 0.08, y + 0.27, 0.16, 0.12); g.fillStyle = 'rgba(255,255,255,0.75)'; D.ell(g, x - 0.1, y + 0.1, 0.07, 0.05, -0.6); } });
  }
  if (extra) extra(P);
  P.innerShade(P2.shade(green, -0.6), { alpha: 0.3, blurPx: 10 });
};
// decorations of the big tree, from its tiers alone (so the print and the 3D bulbs agree)
const BAUBLE = [C.red, C.gold, C.cream, C.blue];
function baubles(F) { const out = []; F.T.forEach((t, k) => { const band = t.yv - t.yb, n = Math.max(1, Math.round(t.hw / 1.05)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1 + (k % 2 ? 0.12 : -0.12), y = t.yb + band * (0.22 + 0.12 * ((i + k) % 2)); out.push([u * tierEdge(F, t, y) * 0.8, y, BAUBLE[(i + k * 3) % 4]]); } }); return out; }
const LIGHTS = ['#ffd27a', '#ff5a4a', '#7fe0a0', '#7fb8ff', '#ffd27a', '#ff9a4a'];
function bulbsOf(F) { const out = []; F.T.forEach((t, k) => { const band = t.yv - t.yb, y = t.yb + band * 0.74, a = tierEdge(F, t, y) * 0.86, n = Math.max(2, Math.round(a * 2 / 0.95)); for (let i = 0; i <= n; i++) out.push([-a + (2 * a * i) / n, y + Math.sin((i / n) * Math.PI) * band * 0.08, LIGHTS[(i + k * 2) % LIGHTS.length]]); }); return out; }
// little lights (tree, eaves): unlit discs just proud of a card, each twinkling on its own
const BULBS = [], _col = new THREE.Color(), _o = new THREE.Object3D();
function addBulbs(parent, list, { z = 0.11, size = 0.17 } = {}) {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(size, 12), new THREE.MeshBasicMaterial({ toneMapped: false }), list.length), cols = [];
  list.forEach(([x, y, c], i) => { _o.position.set(x, y, z); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); cols.push(new THREE.Color(c)); m.setColorAt(i, cols[i]); });
  m.castShadow = false; m.frustumCulled = false; parent.add(m); BULBS.push({ m, cols });
}

// the forest: five fir prints stamped on many crosses (varied in size and turn)
const FIRS = Array.from({ length: 5 }, (_, i) => { const h = 7.4 + i * 0.9, F = fir(rnd, { w: h * between(0.54, 0.62), h, tiers: i > 2 ? 5 : 4 }); return { pts: F.pts, m: H.printed(F.pts, paintFir(F, { green: i % 2 ? C.pineB : C.pine }), { cross: true, res: 0.8 }) }; });
const pine = (x, z, s = 1) => { const p = FIRS[Math.floor(rnd() * FIRS.length)]; return H.popup(p.pts, null, { materials: p.m, cross: true, x, z, scale: s * between(0.85, 1.15), sway: 0.35, solid: 0.6 }); };

// ---- small pieces: each returns [outline, print] -------------------------------------------------------------------
const mound = (w, h, lobes = 6, depth = 0.14) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth }), rnd);
const snowCap = (P, share = 0.45, drips = 5) => P.layer((g) => {       // snow on top of a mound-like piece
  const { box, r } = P, y = box.y1 - box.h * share, s = (box.w + 0.4) / drips; g.beginPath(); g.moveTo(box.x0 - 0.2, box.y1 + 0.5); g.lineTo(box.x0 - 0.2, y);
  for (let i = 0; i < drips; i++) g.quadraticCurveTo(box.x0 - 0.2 + (i + 0.5) * s, y - box.h * (0.08 + r() * 0.16), box.x0 - 0.2 + (i + 1) * s, y); g.lineTo(box.x1 + 0.2, box.y1 + 0.5); g.closePath(); g.fill();
}, C.snowHi, { ...SN, lip: 0.8 });
const hump = (w, h, lean = 0) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, k = Math.min(1, Math.abs((0.5 - t) * 2 - lean)); p.push([w / 2 - t * w, h * (1 - Math.pow(k, 1.8))]); } p.push([-w / 2, 0]); return p; };
const gift = (c, ribbon, w = 1.5, h = 1.3) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(c); D.rect(g, -w / 2, 0, w, h, 0.05);
  g.fillStyle = ink(P2.shade(c, 0.14)); D.rect(g, -w / 2 - 0.08, h - 0.3, w + 0.16, 0.34, 0.06);
  g.fillStyle = ink(ribbon); D.rect(g, -0.13, 0, 0.26, h + 0.04); D.ell(g, -0.26, h + 0.2, 0.28, 0.17, 0.5); D.ell(g, 0.26, h + 0.2, 0.28, 0.17, -0.5);
}, { w: w + 0.4, h: h + 0.5, name: 'gift' });
const K = {
  bush: () => { const w = between(3.6, 4.8); return [mound(w, w * 0.5, 7), (P) => { const { box, r } = P; P.gradient(P2.shade(C.pineB, 0.08), P2.shade(C.pineB, -0.18), 0.5); P.felt(1);
    P.layer((g) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? C.red : '#a5241f'; D.ell(g, box.x0 + box.w * (0.12 + r() * 0.76), box.y0 + box.h * (0.12 + r() * 0.36), 0.13, 0.13); } }, C.red, { lip: 0.8, depth: 0.6 });
    snowCap(P, 0.5); snowShade(P); }]; },
  rock: () => { const w = between(2.8, 4.2); return [mound(w, w * 0.55, 4, 0.1), (P) => { const { box } = P; P.gradient(P2.shade(C.stone, 0.1), P2.shade(C.stone, -0.2), 0.5); P.felt(0.8);
    P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.5, box.y1 + 0.2); g.lineTo(box.x1 + 0.2, box.y0 - 0.2); g.lineTo(box.x0 + box.w * 0.38, box.y0 - 0.2); g.closePath(); g.fill(); }, P2.shade(C.stone, -0.26), { lip: 0.6 });
    snowCap(P, 0.4, 3); snowShade(P); }]; },
  tuft: () => [mound(between(2.2, 3), 0.9, 5, 0.3), (P) => { P.gradient(C.snowHi, C.snowLo, 0.4); P.felt(0.5); snowShade(P, 0.4); }],
  birch: () => { const h = between(6.5, 8); return [P2.fromDrawing((g) => { const L = (...a) => P2.fillLimb(g, ...a);
    L(0, 0, 0.1, h * 0.5, 0, h, 0.5, 0.16);
    for (const [y, s, l] of [[0.42, 1, 0.3], [0.52, -1, 0.34], [0.64, 1, 0.26], [0.74, -1, 0.24], [0.84, 1, 0.16]]) { const ex = s * h * l, ey = h * (y + l * 0.5); L(0, h * y, ex * 0.5, h * (y + 0.04), ex, ey, 0.2, 0.09); L(ex * 0.55, h * (y + l * 0.2), ex * 0.6, ey, ex * 0.5, ey + h * 0.07, 0.11, 0.07); }
  }, { w: h * 0.8, h: h * 1.04, name: 'birch' }), (P) => { P.gradient('#f1ece2', '#d9d6d8', 0.4); P.felt(0.6); P.marks('tick', { color: C.ink, alpha: 0.7, size: 0.05, density: 0.55, angle: 1.4, width: 2.2 }); snowShade(P, 0.35); }]; },
  cane: () => [P2.fromDrawing((g) => { P2.fillLimb(g, 0, 0, 0, 1, 0, 1.7, 0.32, 0.32); P2.fillLimb(g, 0, 1.7, 0.1, 2.25, 0.62, 2.1, 0.32, 0.3); P2.fillLimb(g, 0.62, 2.1, 0.86, 1.95, 0.84, 1.6, 0.3, 0.28); }, { w: 2.2, h: 2.5, name: 'candy cane' }),
    (P) => { const { box, g } = P; P.fill(C.cream); P.draw(() => { g.strokeStyle = C.red; g.lineWidth = 0.17; for (let y = box.y0 - 1; y < box.y1 + 1; y += 0.42) { g.beginPath(); g.moveTo(box.x0 - 0.2, y); g.lineTo(box.x1 + 0.2, y + 0.75); g.stroke(); } }); P.innerShade('#5a1a14', { alpha: 0.3, blurPx: 5 }); }],
  fence: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#8a5a38'); D.rect(g, -2.6, 0.75, 5.2, 0.26, 0.06); D.rect(g, -2.6, 1.35, 5.2, 0.26, 0.06);
    g.fillStyle = ink('#9a6844'); for (const x of [-2.3, 0, 2.3]) D.rect(g, x - 0.19, 0, 0.38, 2.0, 0.06);
    g.fillStyle = ink(C.snowHi); for (const x of [-2.3, 0, 2.3]) D.ell(g, x, 2.02, 0.3, 0.17); D.rect(g, -2.0, 1.56, 1.6, 0.14, 0.07); D.rect(g, 0.5, 1.56, 1.5, 0.14, 0.07);
  }, { w: 5.6, h: 2.4, name: 'fence' }),
  sled: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#8a5a38'); P2.fillLimb(g, -1.5, 0.1, 0.4, 0.06, 1.3, 0.12, 0.16, 0.16); P2.fillLimb(g, 1.3, 0.12, 1.85, 0.2, 1.75, 0.8, 0.16, 0.13);
    for (const x of [-1.0, 0.5]) D.rect(g, x - 0.1, 0.1, 0.2, 0.55);
    g.fillStyle = ink(C.red); D.rect(g, -1.5, 0.58, 2.7, 0.24, 0.08);
    g.fillStyle = ink(C.snowHi); D.rect(g, -1.2, 0.8, 1.6, 0.13, 0.06);
  }, { w: 4.2, h: 1.3, name: 'sled' }),
  woodpile: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#6e4428'); D.rect(g, -1.6, 0, 3.2, 1.5, 0.3);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - (j % 2); i++) { g.fillStyle = ink((i + j) % 2 ? '#d8a868' : '#c79254'); D.ell(g, -1.24 + i * 0.62 + (j % 2) * 0.31, 0.3 + j * 0.46, 0.26, 0.24); }
    g.fillStyle = ink(C.snowHi); D.ell(g, 0, 1.58, 1.7, 0.3);
  }, { w: 3.8, h: 2.0, name: 'woodpile', layer: { depth: 0.7 } }),
  lamp: () => { const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#3a3046'); D.rect(g, -0.11, 0, 0.22, 3.2); D.rect(g, -0.3, 0, 0.6, 0.2, 0.05); D.rect(g, -0.36, 3.1, 0.72, 0.82, 0.08);
    g.fillStyle = ink('#ffd98a'); D.rect(g, -0.25, 3.2, 0.5, 0.6, 0.04);
    g.fillStyle = ink(C.snowHi); D.ell(g, 0, 3.95, 0.46, 0.2);
    g.fillStyle = ink(C.green); D.ell(g, 0, 2.7, 0.3, 0.3); g.fillStyle = ink(C.red); D.ell(g, 0, 2.5, 0.14, 0.11);
  }, { w: 1.2, h: 4.3, name: 'lamp' }); return [pts, (P) => { paint(P); P.glow((g) => D.rect(g, -0.25, 3.2, 0.5, 0.6, 0.04)); }]; },
  hare: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#f4ead6'); D.ell(g, -0.62, 0.42, 0.16, 0.16);
    g.fillStyle = ink('#b08a62'); D.ell(g, 0, 0.42, 0.6, 0.42); D.ell(g, 0.5, 0.78, 0.3, 0.26); D.ell(g, 0.34, 1.22, 0.1, 0.34, 0.25); D.ell(g, 0.56, 1.24, 0.1, 0.34, -0.1); D.rect(g, -0.4, 0, 0.5, 0.2, 0.08); D.rect(g, 0.25, 0, 0.3, 0.3, 0.08);
    g.fillStyle = ink('#2a1810', 'print'); D.ell(g, 0.6, 0.84, 0.045, 0.05);
  }, { w: 1.9, h: 1.7, name: 'hare' }),
};
// a snow drift: nested curved sails, the back one tallest and bluest, each nearer one lower and paler
function drift(x, z, { w = 6, h = 2.8, n = 3 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => { const col = P2.mix('#8ea0c8', C.snowHi, 0.25 + k * 0.3);
    return { pts: P2.roughen(hump(w * (1 - k * 0.12), h * (1 - k * 0.24), k % 2 ? 0.25 : -0.2), rnd), d: k * 0.55, dx: (k - 1) * w * 0.14,
      paint: (P) => { const { box } = P; P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.08), 0.5); P.felt(0.5);
        P.layer((g) => { g.lineWidth = box.h * 0.12; g.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20, px = box.x0 + box.w * (0.08 + 0.84 * t), py = box.h * (0.92 - Math.pow(Math.abs(t - 0.5) * 2, 1.8) * 0.85); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }, P2.mix(col, '#ffffff', 0.5), { ...SN, shadow: 0.4 }); } }; });
  return H.stack(x, z, layers, { solid: w * 0.3 });
}

// ---- the house: a log cabin box fold with an open arch, the fireplace standing just inside it ---------------------------
const archPts = (grow = 0) => { const rx = (DOOR.x1 - DOOR.x0) / 2 + grow, y0 = grow ? -0.6 : DOOR.y0, p = [[DOOR_X + rx, y0]]; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; p.push([DOOR_X + Math.cos(a) * rx, DOOR.yr + Math.sin(a) * (DOOR.ry + grow)]); } p.push([DOOR_X - rx, y0]); return p; };
const logs = (P, yTop) => { const { box } = P, n = 8, lh = HOUSE.wallH / n;
  P.fill(C.logD); P.felt(0.8);
  P.layer((g) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? P2.shade(C.log, -0.07) : P2.shade(C.log, 0.06); D.rect(g, box.x0 - 0.4, i * lh + 0.05, box.w + 0.8, lh - 0.1, lh * 0.42); }
    if (yTop > HOUSE.wallH) for (let x = box.x0 - 0.3; x < box.x1; x += 0.72) { g.fillStyle = P2.shade(C.log, x % 1.4 < 0.7 ? 0.02 : -0.08); D.rect(g, x, HOUSE.wallH + 0.06, 0.64, yTop); } }, C.log, { lip: 0.7, depth: 0.8 });
  P.draw((g) => { g.fillStyle = P2.rgba(C.logD, 0.5); for (let i = 0; i < 26; i++) { const y = (Math.floor(P.r() * n) + 0.5) * lh; g.fillRect(box.x0 + P.r() * box.w, y - 0.02, 0.3 + P.r() * 0.6, 0.045); } }); };
const windowAt = (P, x, y, w, h) => { const panes = (g) => { for (const i of [0, 1]) for (const j of [0, 1]) D.rect(g, x + i * (w / 2 + 0.05), y + j * (h / 2 + 0.05), w / 2 - 0.05, h / 2 - 0.05); };
  P.layer((g) => D.rect(g, x - 0.22, y - 0.22, w + 0.44, h + 0.44, 0.08), '#57301e', { lip: 0.8 });
  P.layer(panes, C.window, { lip: 0, shadow: 0.6 }); P.glow(panes);
  P.layer((g) => D.rect(g, x - 0.42, y - 0.46, w + 0.84, 0.3, 0.14), C.snowHi, SN); };
const footSnow = (P) => P.layer((g) => { const { box, r } = P, n = Math.round(box.w / 1.3), s = (box.w + 1) / n; g.beginPath(); g.moveTo(box.x0 - 0.5, -1); g.lineTo(box.x0 - 0.5, 0.3); for (let i = 0; i < n; i++) g.quadraticCurveTo(box.x0 - 0.5 + (i + 0.5) * s, 0.35 + r() * 0.35, box.x0 - 0.5 + (i + 1) * s, 0.3); g.lineTo(box.x1 + 0.5, -1); g.closePath(); g.fill(); }, C.snowHi, SN);
const paintFront = (P) => {
  logs(P, 0);
  P.layer((g) => { g.lineWidth = 0.44; P2.tracePath(g, archPts(0.12)); g.stroke(); }, '#57301e', { lip: 0.8 });      // the arch's frame
  const rx = (DOOR.x1 - DOOR.x0) / 2 + 0.5;
  P.layer((g) => { for (let i = 0; i <= 12; i++) { const a = 0.22 + (i / 12) * (Math.PI - 0.44); D.ell(g, DOOR_X + Math.cos(a) * rx, DOOR.yr + Math.sin(a) * (DOOR.ry + 0.5), 0.42, 0.3, a + Math.PI / 2); } }, C.green, { lip: 0.8 });   // a fir garland over it
  P.layer((g) => { for (const a of [0.22, Math.PI / 2, Math.PI - 0.22]) { const x = DOOR_X + Math.cos(a) * rx, y = DOOR.yr + Math.sin(a) * (DOOR.ry + 0.5); D.ell(g, x - 0.2, y, 0.22, 0.14, 0.5); D.ell(g, x + 0.2, y, 0.22, 0.14, -0.5); D.ell(g, x, y, 0.1, 0.1); } }, C.red, { lip: 0.9, depth: 0.7 });
  windowAt(P, 2.05, 1.9, 2.2, 2.2); footSnow(P); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 10 });
};
const paintGable = (P) => { const { box } = P, cx = (box.x0 + box.x1) / 2; logs(P, box.y1 + 1); windowAt(P, cx - 0.8, 2.0, 1.6, 1.8); footSnow(P); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 10 }); };
const paintRoof = (P) => { const { box, r } = P;
  P.fill(C.roof); P.felt(0.8);
  P2.scallopTiles(P, { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.42 }, { color: C.roof, rows: 3 });
  P.layer((g) => { const y = box.y0 + box.h * 0.34, n = 9, s = (box.w + 1) / n; g.beginPath(); g.moveTo(box.x0 - 0.5, box.y1 + 0.5); g.lineTo(box.x0 - 0.5, y); for (let i = 0; i < n; i++) g.quadraticCurveTo(box.x0 - 0.5 + (i + 0.5) * s, y - (0.25 + r() * 0.5), box.x0 - 0.5 + (i + 1) * s, y + r() * 0.2); g.lineTo(box.x1 + 0.5, box.y1 + 0.5); g.closePath(); g.fill(); }, C.snowHi, { ...SN, rim: 0.4 });
  P.draw((g) => { g.fillStyle = P2.rgba(C.snowLo, 0.5); for (let i = 0; i < 7; i++) D.ell(g, box.x0 + r() * box.w, box.y0 + box.h * (0.42 + r() * 0.5), 0.5 + r() * 0.9, 0.1 + r() * 0.1, (r() - 0.5) * 0.3); });
};
const paintHearth = (P) => {
  P.gradient('#ecd0a2', '#d6ae7c', 0.3); P.felt(0.7); P.marks('dot', { color: '#b9854f', alpha: 0.45, size: 0.035, density: 0.5 });
  P.layer((g) => D.rect(g, -1.95, -0.3, 3.9, 3.1, 0.1), C.brick, { lip: 0.8 });
  P.marks('brick', { color: '#4a2214', alpha: 0.5, size: 0.085, region: { x0: -1.95, x1: 1.95, y0: 0, y1: 2.8 } });
  P.layer((g) => { g.beginPath(); g.moveTo(-1.2, -0.3); g.lineTo(-1.2, 1.1); g.quadraticCurveTo(0, 2.35, 1.2, 1.1); g.lineTo(1.2, -0.3); g.closePath(); g.fill(); }, '#3b1d16', { lip: 0, shadow: 0, shade: 0 });   // the firebox
  P.layer((g) => { g.fillStyle = '#6b3d22'; D.rect(g, -0.9, 0.02, 1.8, 0.3, 0.14); g.fillStyle = '#80502e'; D.rect(g, -0.62, 0.26, 1.24, 0.26, 0.12); }, '#6b3d22');
  P.layer((g) => D.rect(g, -2.3, 2.76, 4.6, 0.36, 0.08), '#7a4526', { lip: 1 });                                           // the mantel
  P.layer((g) => { for (const [x, c] of [[-1.5, C.red], [-0.05, C.green], [1.35, C.red]]) { g.fillStyle = c; D.rect(g, x - 0.2, 1.95, 0.4, 0.75, 0.1); D.ell(g, x + 0.14, 1.99, 0.34, 0.2); } }, C.red, { lip: 0.9 });   // stockings
  P.layer((g) => { for (const x of [-1.5, -0.05, 1.35]) D.rect(g, x - 0.25, 2.52, 0.5, 0.2, 0.07); }, C.cream, { lip: 0.8, depth: 0.6 });
  P.layer((g) => { g.lineWidth = 0.34; g.beginPath(); g.arc(0, 3.62, 0.4, 0, TAU); g.stroke(); }, C.green, { lip: 0.8 });   // a wreath
  P.layer((g) => { D.ell(g, 0, 3.2, 0.16, 0.12); for (const x of [-1.85, 1.85]) D.rect(g, x - 0.08, 3.12, 0.16, 0.42); }, C.red, { depth: 0.6 });   // its bow, two candles
  P.glow((g) => { for (const x of [-1.85, 1.85]) D.ell(g, x, 3.68, 0.1, 0.16); g.globalAlpha = 0.45; D.ell(g, 0, 0.55, 0.95, 0.45); });
  P.innerShade('#2a1408', { alpha: 0.35, blurPx: 12 });
};
const FLAMES = [];
function buildHouse() {
  const { w, d, wallH, roofH } = HOUSE, print = H.cardOpts(HOUSE.x, HOUSE.z);
  const house = boxFold({ w, d, wallH, roofH, overhang: 0.35, paper: H.paper, seed: 71, paints: { front: paintFront, gable: paintGable, roof: paintRoof }, holes: { front: [archPts()] }, print });
  // a brick chimney with a snow cap on the ridge frame (it rides the roof and folds flat with it)
  const chim = makeCard(P2.fromDrawing((g) => { D.rect(g, -0.6, 0, 1.2, 2.3); D.rect(g, -0.82, 2.1, 1.64, 0.56, 0.22); }, { w: 1.9, h: 2.8, name: 'chimney' }), { ...H.cardOpts(HOUSE.x, HOUSE.z), paint: (P) => {
    P.gradient(C.brick, P2.shade(C.brick, -0.2), 0.5); P.marks('brick', { color: '#4a2214', alpha: 0.5, size: 0.14 }); P.layer((g) => D.rect(g, -0.9, 2.08, 1.8, 0.7, 0.22), C.snowHi, SN); } });
  chim.position.set(2.6, -roofH * 0.2, 0); house.userData.ridge.add(chim); house.userData.chimneyTop = { object: chim, offset: [0, 2.8, 0] };
  // the fireplace wall, just inside the arch (the camera looks down at 44 deg: only what stands near the opening shows)
  const hearth = makeCard(P2.shape.rect(5.8, 4.3), { ...H.cardOpts(HOUSE.x, HOUSE.z), paint: paintHearth });
  hearth.position.set(DOOR_X, 0, -1.5); house.add(hearth);
  const flame = (h) => { const pts = P2.fromDrawing((g) => P2.fillLeaf(g, 0, 0, h, Math.PI / 2, 0.44), { w: h * 0.9, h: h * 1.02, name: 'flame' });
    return makeCard(pts, { paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 60, seed: 5, folds: [], contact: { amount: 0, height: 0.4 }, glow: 1.2,
      paint: (P) => { P.fill('#f07f24'); P.layer((g) => P2.fillLeaf(g, 0, h * 0.05, h * 0.62, Math.PI / 2, 0.4), '#ffd24a', { lip: 0, shadow: 0.5 }); P.glow((g) => P2.fillLeaf(g, 0, 0, h, Math.PI / 2, 0.44)); } }); };
  for (const [dx, h, dz] of [[-0.45, 1.0, 0.16], [0.05, 1.4, 0.24], [0.5, 0.95, 0.32]]) { const m = flame(h); m.position.set(DOOR_X + dx, 0.3, -1.5 + dz); house.add(m); FLAMES.push(m); }
  // fairy lights along the front eave
  const eave = []; for (let x = -w / 2 - 0.1, i = 0; x <= w / 2 + 0.1; x += 0.74, i++) eave.push([x, -0.35 + 0.2 + (i % 2) * 0.1, LIGHTS[i % LIGHTS.length]]);
  addBulbs(house.userData.parts.roofFront.children[0], eave, { size: 0.15 });
  const h = H.popup(null, null, { node: house, height: wallH + roofH, x: HOUSE.x, z: HOUSE.z, yaw: HOUSE.yaw, level: true });
  H.glowing(h.group);
  const [lx, lz] = toWorld(DOOR_X, -0.7); H.lamp(lx, 1.5, lz, 1.5, 15);                            // the fire's light, spilling out of the arch
  const c = Math.cos(HOUSE.yaw), s = Math.sin(HOUSE.yaw);
  H.walk.block((x, z) => { const dx = x - HOUSE.x, dz = z - HOUSE.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < w / 2 + 0.5 && v > -d - 0.5 && v < 0.6; });
  return house;
}

// ---- the big Christmas tree ------------------------------------------------------------------------------------------
function buildTree() {
  const F = fir(P2.rng(7), { w: 9.6, h: 12.6, tiers: 6 }), cy = F.h + 0.5;
  const star = (R, r0) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r0 : R; return [Math.cos(a) * q, cy + Math.sin(a) * q]; });
  const pts = P2.fromDrawing((g) => { D.poly(g, F.pts); D.rect(g, -0.2, F.h - 0.7, 0.4, 0.9); D.poly(g, star(1.05, 0.48)); }, { w: 10.6, h: cy + 1.2, name: 'christmas tree' });
  const paint = paintFir(F, { fancy: true, extra: (P) => { P.layer(star(0.92, 0.42), C.gold, { lip: 1 }); P.glow((g) => D.poly(g, star(0.7, 0.32))); } });
  const h = H.popup(pts, paint, { cross: true, x: TREE[0], z: TREE[1], scale: 1.22, sway: 0.12, solid: 2.6 });
  addBulbs(h.pivot.children[0].children[0], bulbsOf(F));
  H.glowing(h.group); H.lamp(TREE[0] - 0.5, 6, TREE[1] + 4, 0.5, 14);
  return h;
}

// ---- the snowman: a layered print, two stick arms on shoulder pivots that wave ----------------------------------------
const WAVERS = [];
function buildSnowman(x, z) {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.snowHi); D.rect(g, -0.85, 0, 1.7, 0.6, 0.1); D.ell(g, 0, 0.9, 1.15, 0.88);
    g.fillStyle = ink('#f7f9fd'); D.ell(g, 0, 2.02, 0.86, 0.72);
    g.fillStyle = ink('#ffffff'); D.ell(g, 0, 2.98, 0.6, 0.56);
    g.fillStyle = ink(C.green); D.rect(g, -0.6, 2.42, 1.2, 0.26, 0.1); D.poly(g, [[0.2, 2.5], [0.52, 2.5], [0.62, 1.75], [0.3, 1.8]]);
    g.fillStyle = ink('#3a3046'); D.rect(g, -0.66, 3.36, 1.32, 0.15, 0.05); D.rect(g, -0.42, 3.44, 0.84, 0.66, 0.06);
    g.fillStyle = ink(C.red); D.rect(g, -0.42, 3.5, 0.84, 0.16);
    g.fillStyle = ink('#e8842c'); D.poly(g, [[0.02, 3.06], [0.02, 2.88], [0.58, 2.93]]);
    g.fillStyle = ink('#2a2233', 'print'); D.ell(g, -0.2, 3.12, 0.06, 0.07); D.ell(g, 0.24, 3.12, 0.06, 0.07);
    for (const [bx, by] of [[-0.24, 2.78], [-0.1, 2.72], [0.06, 2.7], [0.2, 2.73]]) D.ell(g, bx, by, 0.035, 0.035);
    for (const by of [2.16, 1.86, 1.2]) D.ell(g, -0.05, by, 0.075, 0.075);
  }, { w: 2.6, h: 4.3, name: 'snowman', finish: false, layer: SN });
  const o = H.cardOpts(x, z), node = new THREE.Group();
  node.add(makeCard(pts, { ...o, paint: (P) => { paint(P); snowShade(P, 0.35); } }));
  const arm = P2.fromDrawing((g) => { P2.fillLimb(g, 0, 0.1, 0.5, 0.35, 1.15, 0.5, 0.15, 0.1); P2.fillLimb(g, 0.75, 0.4, 0.95, 0.7, 1.2, 0.82, 0.1, 0.08); P2.fillLimb(g, 0.8, 0.4, 1.05, 0.3, 1.3, 0.22, 0.1, 0.08); }, { w: 2.8, h: 1.0, name: 'stick arm' });
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.72, 2.0, -0.1); piv.scale.x = s;
    piv.add(makeCard(arm, { ...o, seed: o.seed + 3, folds: [], contact: { amount: 0, height: 0.4 }, paint: (P) => { P.fill('#6a4630'); P.innerShade('#22140a', { alpha: 0.3, blurPx: 3 }); } })); node.add(piv); WAVERS.push([piv, s]); }
  return H.popup(null, null, { node, height: 4.1, x, z, yaw: 0.05 });
}

// ---- the boy ("me"): a small 3D paper model, a frontal and a profile card per part, a red scarf that streams behind ----
const heroDoll = () => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;      // a profile card's +x points forward (+z)
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m; };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;       // a profile card's z: its front edge a gap behind a card at z0
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => { const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } }); return out; }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const coat = C.coat, coatSide = '#c58f30', trousers = '#4a3f5c', boot = '#3a2418', mitt = C.hat;
  const Z = { hat: 0.24, face: 0.16, scarf: 0.08, coat: 0, legs: -0.16 };   // the layers, front to back
  const coatFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coat); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.22);
    gg.fillStyle = ink('#b77f24', 'print'); D.rect(gg, -0.02, 0.05, 0.04, 1.0); D.rect(gg, -0.3, 0.2, 0.2, 0.2, 0.04); D.rect(gg, 0.1, 0.2, 0.2, 0.2, 0.04);
    gg.fillStyle = ink('#5a3a22', 'print'); for (const y of [0.9, 0.66, 0.42]) D.ell(gg, 0.09, y, 0.035, 0.035);
  }, { w: 0.85, h: 1.3, name: 'coat' });
  const coatY = 0.78, jx = ext(coatFront), coatTop = coatY + jx.y1;
  card(coatFront, 301, { y: coatY, z: Z.coat, back: plain(P2.shade(coat, -0.06)), name: 'coat' });
  const coatSidePiece = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(coatSide); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18); gg.fillStyle = ink('#a87620', 'print'); D.rect(gg, 0.06, 0.2, 0.14, 0.16, 0.03); }, { w: 0.55, h: 1.3, name: 'coat side' });
  const TORSO = 0.32, coatSideZ = behind(coatSidePiece, Z.coat), coatBack = Z.coat - T / 2 - GAP - TORSO;
  card(coatSidePiece, 302, { y: 0.8, z: coatSideZ, ry: PROFILE, name: 'coat side', cut: band(coatSidePiece[0], coatBack - coatSideZ, 9, 0) });
  // legs from hip pivots, a layer behind the coat
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(boot); D.rect(gg, -0.12, 0, 0.24, 0.24, 0.07); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(boot); D.rect(gg, -0.1, 0, 0.3, 0.24, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => { const hip = new THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip); const side = legSide(i);
    card(legFront(i), 310 + i, { y: -0.97, parent: hip, name: `leg ${i}` }); card(side, 320 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` }); return hip; });
  // the red scarf: a band round the neck with one end down the chest, a layer in front of the coat and behind the face
  const scarf = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.red); D.rect(gg, -0.36, 0.58, 0.72, 0.27, 0.11); D.poly(gg, [[-0.3, 0.7], [-0.04, 0.7], [0.0, 0.02], [-0.26, 0.0]]);
    gg.fillStyle = ink('#f4ead6', 'print'); D.rect(gg, -0.25, 0.1, 0.24, 0.05); D.rect(gg, -0.26, 0.22, 0.24, 0.05); }, { w: 0.8, h: 0.9, name: 'scarf' });
  card(scarf, 303, { y: coatTop - 0.86, z: Z.scarf, name: 'scarf' });
  // its other end streams out behind him, a profile card on a pivot beside the centre plane
  const tailArt = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.red); D.poly(gg, [[0, 0.36], [0, 0.12], [-0.22, 0.04], [-0.42, 0.1], [-0.62, 0.02], [-0.66, 0.24], [-0.44, 0.32], [-0.22, 0.27]]);
    gg.fillStyle = ink('#f4ead6', 'print'); D.rect(gg, -0.6, 0.05, 0.045, 0.2); D.rect(gg, -0.51, 0.08, 0.045, 0.2); }, { w: 1.4, h: 0.4, name: 'scarf tail' });
  const tail = new THREE.Group(); tail.position.set(0.2, coatTop - 0.34, coatBack - GAP); body.add(tail);
  card(tailArt, 308, { y: -0.26, ry: PROFILE, parent: tail, name: 'scarf tail' });
  // head: a face in front (hair on its back), its profile behind, trimmed between the collar and the hat
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(C.hair, 'print'); D.rect(gg, -0.3, 0.5, 0.6, 0.12, 0.06);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.36, 0.04, 0.05); D.ell(gg, 0.12, 0.36, 0.04, 0.05);
    gg.fillStyle = ink('#e59a8a', 'print'); D.ell(gg, -0.22, 0.25, 0.06, 0.04); D.ell(gg, 0.22, 0.25, 0.06, 0.04);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.08, 0.17, 0.16, 0.03, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 304, { y: 1.88, z: Z.face, back: plain(C.hair), name: 'face' });
  const hatY = 2.42, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(C.skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38); gg.fillStyle = ink(C.hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.22, 0.36, 0.03, 0.045); }, { w: 0.75, h: 0.8, name: 'head side' });
  card(headSide, 305, { y: headY, z: behind(headSide, Z.face), ry: PROFILE, name: 'head side', cut: band(headSide[0], coatTop + GAP - headY, hatY - GAP - headY) });
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.34, 0, 0.68, 0.38, 0.16);
    gg.fillStyle = ink(C.cream); D.rect(gg, -0.36, 0, 0.72, 0.12, 0.05); D.ell(gg, 0, 0.44, 0.13, 0.12);
    gg.fillStyle = ink(C.red, 'print'); D.rect(gg, -0.34, 0.2, 0.68, 0.05);
  }, { w: 0.8, h: 0.6, name: 'hat' });
  card(hatPiece(C.hat), 306, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(P2.shade(C.hat, -0.06)); card(hatSide, 307, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });
  // arms from shoulder pivots just outside the coat, mittens on
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09); gg.fillStyle = ink(mitt); D.ell(gg, 0, 0.1, 0.1, 0.1); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(coat, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => { const sh = new THREE.Group(); sh.position.set(x, 1.98, Z.coat); body.add(sh); const side = armArt(coatSide, `arm ${i} side`);
    card(armArt(coat, `arm ${i}`), 330 + i, { y: -0.8, parent: sh, name: `arm ${i}` }); card(side, 340 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` }); return sh; });
  // the stride: legs linear in distance through the stance (the planted foot stays put), arms opposite, a small bob
  const legLen = 0.97 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => { const ph = (walked / stepLen) * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait; tail.rotation.x = -0.6 + gait * (0.62 + 0.12 * Math.sin(ph * 2)); };
  return g;
};

// ---- Santa: a sleigh and nine reindeer (four pairs and Rudolph), flat cards flying broadside to the camera -------------
const reindeer = (rudolph) => P2.drawnPiece((g, ink) => {
  const L = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); };
  L(C.deerD, 0.55, 1.35, 1.0, 0.95, 1.5, 0.75, 0.24, 0.14); L(C.deerD, -0.6, 1.35, -1.0, 1.05, -1.55, 0.6, 0.26, 0.14);   // the far legs, galloping
  g.fillStyle = ink(C.cream); D.ell(g, -1.0, 1.75, 0.2, 0.14, 0.5);
  g.fillStyle = ink(C.deer); D.ell(g, 0, 1.5, 0.98, 0.5);
  L(C.deer, 0.7, 1.6, 0.95, 2.0, 1.2, 2.3, 0.5, 0.34);
  L(C.deer, 0.75, 1.3, 1.05, 0.7, 1.75, 0.45, 0.26, 0.15); L(C.deer, -0.75, 1.35, -0.95, 0.8, -1.3, 0.2, 0.3, 0.15);
  g.fillStyle = ink(C.cream); D.ell(g, 0.5, 1.3, 0.34, 0.22, -0.3);
  g.fillStyle = ink(C.red); D.poly(g, [[0.62, 1.95], [1.02, 1.62], [1.14, 1.8], [0.74, 2.14]]);
  g.fillStyle = ink(C.gold); D.ell(g, 0.98, 1.6, 0.11, 0.11);
  L(C.antler, 1.25, 2.6, 1.0, 2.95, 1.05, 3.35, 0.15, 0.1); L(C.antler, 1.1, 2.95, 1.35, 3.1, 1.5, 3.3, 0.12, 0.09); L(C.antler, 1.05, 3.1, 0.8, 3.2, 0.7, 3.4, 0.11, 0.08);
  g.fillStyle = ink(C.deer); D.ell(g, 1.36, 2.45, 0.36, 0.27, -0.15); D.ell(g, 1.66, 2.36, 0.24, 0.18, -0.15);
  g.fillStyle = ink(C.deerD); D.poly(g, [[1.1, 2.62], [0.85, 2.82], [1.05, 2.5]]);
  g.fillStyle = ink(rudolph ? '#e0241c' : '#2a1810'); D.ell(g, 1.88, 2.38, rudolph ? 0.13 : 0.07, rudolph ? 0.13 : 0.07);
  g.fillStyle = ink('#2a1810', 'print'); D.ell(g, 1.42, 2.52, 0.05, 0.06); D.ell(g, 1.75, 0.45, 0.1, 0.08); D.ell(g, -1.3, 0.2, 0.1, 0.08); D.ell(g, 1.5, 0.75, 0.09, 0.07); D.ell(g, -1.55, 0.6, 0.09, 0.07);
}, { w: 4.4, h: 3.7, name: 'reindeer' });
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
const FLY = { A: 46, B: 3.4, zc: -12.5, alt: 9.0, T: 24, u0: Math.PI + 0.35 }, RIDERS = [];
function buildFlight() {
  const G = new THREE.Group(), base = { paper: H.paper, thickness: 0.07, edgeWidth: 0.07, pxPerUnit: 46, back: 'mirror', folds: [], contact: { amount: 0, height: 0.4 } };
  const put = (mesh, x, z, s, pace) => { const hold = new THREE.Group(); hold.position.set(x, 1.5 * s, z); mesh.scale.setScalar(s); mesh.position.y = -1.5 * s; hold.add(mesh); G.add(hold); RIDERS.push([hold, 1.5 * s, pace]); };
  const [dp, dpaint] = reindeer(false), first = makeCard(dp, { ...base, paint: dpaint, seed: 11 });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) put(i === 0 && s === 1 ? first : makeCard(dp, { ...base, materials: first.material }), -3.8 + i * 3.3 + (s < 0 ? 0.4 : 0), s * 0.7, 0.9, 7);
  const [rp, rpaint] = reindeer(true);
  put(makeCard(rp, { ...base, seed: 12, glow: 3.2, glowColor: '#ff3a24', paint: (P) => { rpaint(P); P.glow((g) => D.ell(g, 1.88, 2.38, 0.15, 0.15)); } }), 9.7, 0, 0.9, 7);
  const [sp, spaint] = sleigh(); put(makeCard(sp, { ...base, paint: spaint, seed: 13 }), -8.6, 0, 1, 2.2);
  const rein = makeCard(P2.shape.rect(15.4, 0.11), { ...base, seed: 14, paint: (P) => P.fill('#d9c7a2') }); rein.position.set(0.7, 1.68, 0); rein.rotation.z = -0.02; G.add(rein);
  G.scale.setScalar(0.92); H.scene.add(G); return G;
}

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
const doll = heroDoll(), hero = H.popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.15, scale: 1.25 });
H.setHero(hero, { stride: doll.userData.stride, surface: () => 'path' }); mark(HERO_AT[0], HERO_AT[1], 2.5);

// the fill round the yard: firs in woods, small groups between them, only where a camera can see
rnd = P2.rng(202);
const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
const lush = (x, z) => 0.5 + 0.26 * Math.sin(x * 0.13 + 1.3) * Math.sin(z * 0.15 + 0.4) + 0.16 * Math.sin(x * 0.22 + z * 0.16 + 2.2);
const SMALL = ['bush', 'rock', 'tuft', 'tuft', 'birch', 'bush', 'tuft'];
for (let gz = -46; gz <= 20; gz += 3.4) for (let gx = -50; gx <= 50; gx += 3.4) {
  rnd = P2.rng(cellSeed(gx, gz, 19));
  const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
  if (!H.inReach(x, z, 0.12, 4) || yard(x, z) || !free(x, z, 0.8)) continue;
  const front = z > 3;                                                        // keep the foreground low: nothing tall before the yard
  if (l > 0.44 && !(front && Math.abs(x) < 26)) { pine(x, z); mark(x, z, 2.6); }
  else if (l > 0.3 || rnd() < 0.5) { const k = SMALL[Math.floor(rnd() * SMALL.length)];
    if (k === 'birch') { if (!front) H.popup(...K.birch(), { x, z, cross: true, sway: 0.4, solid: 0.4 }); }
    else if (l < 0.2 && !front) { drift(x, z, { w: between(4.5, 6.5), h: between(2, 3) }); mark(x, z, 3.6); }
    else H.popup(...K[k](), { x, z, scale: between(0.8, 1.1), sway: k === 'bush' ? 0.3 : 0 }); }
}
rnd = P2.rng(303);                                                            // big blurred firs across the bottom edge: the miniature scale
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

// the boy strolls a round by himself until someone takes the keys (and again a few seconds after they let go)
const ROUTE = [[1.5, -3.6], [-6.4, -3.0], [-9.6, -4.4], [-4, -1], [3.4, 0.6], [7, -4.9], [13.6, -4.2], [9.5, 1.2], [3, -2]];
let wp = 0, rest = 2.6, lastKey = -99, clock = 0, best = 1e9, stuck = 0;
addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) { lastKey = clock; window.__papercraft?.steer(null); } });
H.onRestart(() => { wp = 0; rest = 2.6; lastKey = -99; best = 1e9; stuck = 0; });

H.onStep((t, dt) => {
  clock = t;
  life.update(dt, H.target);
  // Santa's round: a long loop broadside to the camera, turning beyond the frame edges
  const u = FLY.u0 + (t / FLY.T) * TAU, dx = -FLY.A * Math.sin(u), dz = FLY.B * Math.cos(u);
  flight.position.set(FLY.A * Math.cos(u), FLY.alt + 0.9 * Math.sin(u * 2 + 1) - 0.8 * Math.sin(u), FLY.zc + FLY.B * Math.sin(u));
  flight.rotation.y = Math.atan2(-dz, dx);
  RIDERS.forEach(([hold, y0, pace], i) => { hold.position.y = y0 + (pace > 3 ? 0.2 : 0.1) * Math.sin(t * pace + i * 0.9); hold.rotation.z = (pace > 3 ? 0.1 : 0.04) * Math.sin(t * pace + i * 0.9 + 1.2); });
  // lights twinkle, the fire flickers, the snowman waves
  for (const { m, cols } of BULBS) { cols.forEach((c, i) => m.setColorAt(i, _col.copy(c).multiplyScalar(1.2 + 1.6 * Math.max(0, Math.sin(t * (1.3 + (i % 5) * 0.35) + i * 2.4)) ** 2))); m.instanceColor.needsUpdate = true; }
  const flick = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 7.3 + 1) + 0.12 * Math.sin(t * 23);
  FLAMES.forEach((f, i) => { f.rotation.z = 0.16 * Math.sin(t * (6 + i * 1.7) + i * 2); f.userData.setGlow(1.25 * flick); });
  if (H.lampLights[0]) H.lampLights[0].intensity = EVE.lamp * H.lampLights[0].userData.k * flick;
  for (const [piv, s] of WAVERS) piv.rotation.z = s * (0.25 + 0.22 * Math.sin(t * 2.4 + s));
  // the stroll
  const pc = window.__papercraft; if (!pc || t < 2.5 || t - lastKey < 6) return;
  if (rest > 0) { rest -= dt; pc.steer(null); return; }
  const p = pc.heroPos, tx = ROUTE[wp][0] - p.x, tz = ROUTE[wp][1] - p.z, d = Math.hypot(tx, tz);
  if (d < best - 0.02) { best = d; stuck = 0; } else stuck += dt;
  if (d < 0.7 || stuck > 1.2) { rest = d < 0.7 ? 1.6 + (wp % 3) * 0.9 : 0.2; wp = (wp + 1) % ROUTE.length; best = 1e9; stuck = 0; pc.steer(null); return; }
  pc.steer(tx, tz);
});

H.start();
