// Session E. The Snowman Playground (ZONES.playground). E at the snow pile starts a snowball; walking pushes it and it
// grows by swapping to a bigger printed card (four sizes, never scaled); E lets go, or by the ink ring stacks it: a
// base, a middle (it gets its buttons and stick arms), a head (its face and carrot). Then the hat box and the scarf
// basket beside it dress him (E cycles the hat / the scarf colour). A finished snowman stays. Behind a snow fort three
// village kids start a snowball fight when he comes near: placeholders until session D's children kit lands (swap
// kidPiece() for D's model and keep the addTarget / throwBall calls). Exploration only.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, SN, THREE, snowShade } from '../parts/common.js';
import { interactable, onThrow } from './controls.js';
import { addTarget, throwBall } from './snowball.js';

const SIZES = [0.42, 0.72, 1.02, 1.32], GROW = [0, 5, 12, 21];    // ball radii, and the distance rolled to reach each
const MIN = [2, 1, 0];                                              // the smallest size the base, middle and head take
const BUILD = [-40, -35], PILE = [-47, -40.5], HATBOX = [-43.8, -33.6], BASKET = [-36.2, -33.6];
const FORT = [-30, -30.5], SIGN = [-32.5, -41.5], ZOFF = [0, 0.16, 0.32];
const rr = P2.rng(5301), between = (a, b) => a + rr() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const catchUp = (u) => (u <= 0 ? 0 : u < 1 ? sm(0, 1, u) + 0.35 * Math.sin(Math.PI * u) * u : 1 + 0.16 * Math.exp(-3.5 * (u - 1)) * Math.sin(26 * (u - 1)));
const popK = (u) => (u >= 1 ? 1 : Math.max(0.001, 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2));   // motion.md section 9: the pop verb

let S = null, clock = 0, life = null, puff = null, tier = 0, rolling = false, hatI = -1, scarfI = -1, marker = null, fightUntil = -1;
const slots = [], pops = [], deco = { hats: [], scarves: [] }, kids = [];
const pc = () => window.__papercraft;
const explore = () => S.mode === 'explore';

// ---- prints ---------------------------------------------------------------------------------------------------------
const disc = (r) => { const p = []; for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, k = 1 + (rr() - 0.5) * 0.05; p.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); } return p; };
const ballPaint = (r, kind) => (P) => {
  const { r: rnd } = P;
  P.gradient('#ffffff', P2.mix(C.snowLo, '#ffffff', 0.25), 0.6); P.felt(0.5);
  P.draw((g) => { g.strokeStyle = 'rgba(110,132,186,0.32)'; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { g.lineWidth = r * 0.06; g.beginPath(); const a0 = rnd() * 6.3; g.arc((rnd() - 0.5) * r * 0.3, (rnd() - 0.5) * r * 0.3, r * (0.3 + k * 0.17), a0, a0 + 1.6 + rnd()); g.stroke(); } });
  P.layer((g) => { for (let k = 0; k < 4; k++) D.ell(g, (rnd() - 0.5) * r * 1.2, (rnd() - 0.2) * r * 1.1, r * 0.2, r * 0.13, rnd()); }, C.snowHi, { ...SN, depth: 0.5 });
  P.layer((g) => { g.lineWidth = r * 0.05; g.beginPath(); const a = rnd() * 6.3; g.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); g.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); g.stroke(); }, '#6a4630', { depth: 0.4 });   // a rolled-in twig: the turn reads
  const q = r / 0.72;
  if (kind === 'face') P.layer((g) => { D.ell(g, -0.2 * q, 0.2 * q, 0.07, 0.08); D.ell(g, 0.2 * q, 0.2 * q, 0.07, 0.08); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.36; D.ell(g, Math.cos(a) * 0.3 * q, (-0.02 + Math.sin(a) * 0.28) * q, 0.045, 0.045); } }, '#2a2233', { depth: 0.4 });
  if (kind === 'buttons') P.layer((g) => { for (const y of [0.42, 0.06, -0.3]) D.ell(g, 0.03, y * q, 0.08, 0.08); }, '#2a2233', { depth: 0.4 });
  P.innerShade('#4f66a6', { alpha: 0.35, blurPx: 9 });
};
const HATS = [
  P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3a3046'); D.rect(g, -0.66, 0, 1.32, 0.15, 0.05); D.rect(g, -0.42, 0.08, 0.84, 0.82, 0.06);
    g.fillStyle = ink(C.red); D.rect(g, -0.42, 0.16, 0.84, 0.17); g.fillStyle = ink(C.green); D.ell(g, 0.2, 0.3, 0.13, 0.07, 0.5); D.ell(g, 0.34, 0.27, 0.13, 0.07, -0.4); g.fillStyle = ink(C.red); D.ell(g, 0.27, 0.34, 0.06, 0.06); }, { w: 1.5, h: 1.0, name: 'top hat' }),
  P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.blue); D.ell(g, 0, 0.12, 0.6, 0.62); g.fillStyle = ink(C.cream); D.rect(g, -0.62, 0, 1.24, 0.24, 0.1); D.ell(g, 0, 0.8, 0.2, 0.2);
    g.fillStyle = ink(C.cream, 'print'); for (const y of [0.4, 0.55]) D.rect(g, -0.55, y, 1.1, 0.06); }, { w: 1.4, h: 1.1, name: 'bobble hat' }),
  P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.pine); D.rect(g, -0.6, 0, 1.2, 0.14, 0.06); for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.2; D.ell(g, x, 0.2, 0.09, 0.2, (i % 2 ? -1 : 1) * 0.35); }
    g.fillStyle = ink(C.red); for (const x of [-0.3, 0.02, 0.33]) D.ell(g, x, 0.18, 0.07, 0.07); }, { w: 1.4, h: 0.5, name: 'holly crown' }),
  P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.red); D.poly(g, [[-0.55, 0.12], [0.55, 0.12], [0.2, 0.7], [0.7, 0.62], [0.74, 0.5], [0.05, 0.98]]); g.fillStyle = ink(C.cream); D.rect(g, -0.62, 0, 1.24, 0.24, 0.1); D.ell(g, 0.76, 0.5, 0.14, 0.14); }, { w: 1.7, h: 1.1, name: 'santa hat' }),
];
const SCARVES = [C.red, C.green, C.blue, C.gold, '#8a4a8a'];
const scarfPiece = (c) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(c); D.rect(g, -0.72, 0.7, 1.44, 0.3, 0.13); D.poly(g, [[0.15, 0.85], [0.45, 0.85], [0.5, 0.05], [0.22, 0.0]]);
  g.fillStyle = ink(c === C.gold ? C.red : C.cream, 'print'); D.rect(g, 0.24, 0.24, 0.24, 0.06); D.rect(g, 0.25, 0.38, 0.24, 0.06); D.rect(g, -0.4, 0.72, 0.06, 0.26); D.rect(g, -0.2, 0.72, 0.06, 0.26); }, { w: 1.6, h: 1.05, name: 'scarf' });
const carrot = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#e8842c'); D.poly(g, [[0, 0.1], [0, -0.1], [0.62, 0.0]]); g.fillStyle = ink('#b5601c', 'print'); D.rect(g, 0.18, -0.07, 0.03, 0.13); D.rect(g, 0.34, -0.05, 0.03, 0.09); }, { w: 0.8, h: 0.3, name: 'carrot' });
const arm = P2.fromDrawing((g) => { P2.fillLimb(g, 0, 0.1, 0.5, 0.35, 1.15, 0.5, 0.15, 0.1); P2.fillLimb(g, 0.75, 0.4, 0.95, 0.7, 1.2, 0.82, 0.1, 0.08); P2.fillLimb(g, 0.8, 0.4, 1.05, 0.3, 1.3, 0.22, 0.1, 0.08); }, { w: 2.8, h: 1.0, name: 'stick arm' });
const kidPiece = (coat, hat, scarf) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#3a2418'); D.rect(g, -0.36, 0, 0.3, 0.3, 0.1); D.rect(g, 0.06, 0, 0.3, 0.3, 0.1);
  g.fillStyle = ink('#4a3f5c'); D.rect(g, -0.32, 0.22, 0.24, 0.55); D.rect(g, 0.08, 0.22, 0.24, 0.55);
  g.fillStyle = ink(P2.shade(coat, -0.12)); P2.fillLimb(g, 0.4, 1.5, 0.75, 1.75, 0.85, 2.2, 0.2, 0.17); P2.fillLimb(g, -0.4, 1.5, -0.62, 1.2, -0.62, 0.9, 0.2, 0.17);
  g.fillStyle = ink(coat); D.rect(g, -0.48, 0.66, 0.96, 1.06, 0.24);
  g.fillStyle = ink(hat); D.ell(g, 0.85, 2.25, 0.14, 0.14); D.ell(g, -0.62, 0.86, 0.14, 0.14);
  g.fillStyle = ink(scarf); D.rect(g, -0.42, 1.58, 0.84, 0.2, 0.09); D.poly(g, [[-0.32, 1.66], [-0.1, 1.66], [-0.08, 1.12], [-0.3, 1.1]]);
  g.fillStyle = ink(C.skin); D.ell(g, 0, 2.08, 0.38, 0.38);
  g.fillStyle = ink(hat); D.ell(g, 0, 2.3, 0.4, 0.3); D.rect(g, -0.42, 2.22, 0.84, 0.14, 0.06); g.fillStyle = ink(C.cream); D.ell(g, 0, 2.66, 0.13, 0.13);
  g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.13, 2.06, 0.045, 0.055); D.ell(g, 0.13, 2.06, 0.045, 0.055); g.fillStyle = ink('#e59a8a', 'print'); D.ell(g, -0.24, 1.94, 0.07, 0.045); D.ell(g, 0.24, 1.94, 0.07, 0.045);
  g.fillStyle = ink('#8a3a22', 'print'); D.rect(g, -0.08, 1.86, 0.16, 0.035, 0.015);
}, { w: 2.0, h: 2.9, name: 'kid' });

// ---- scenery: the pile, the hat box, the scarf basket, the sign, the fort, the ink ring --------------------------
function scenery() {
  H.popup(...P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#8a5a38'); P2.fillLimb(g, 0.6, 1.0, 0.9, 2.0, 1.15, 2.9, 0.13, 0.12); g.fillStyle = ink('#3a3046'); D.rect(g, 0.95, 2.85, 0.42, 0.14, 0.06);
    g.fillStyle = ink(C.snowHi); D.ell(g, 0, 0, 2.2, 1.35); g.fillStyle = ink('#ffffff'); D.ell(g, -0.7, 0.2, 1.1, 0.75); D.ell(g, 0.9, 0.1, 0.9, 0.55);
    g.fillStyle = ink(C.red); D.poly(g, [[0.32, 0.9], [0.98, 1.2], [1.06, 0.66], [0.5, 0.45]]);
    g.fillStyle = ink(C.blue); D.poly(g, [[-1.75, 0.0], [-1.0, 0.0], [-0.92, 0.75], [-1.83, 0.75]]); g.fillStyle = ink(P2.shade(C.blue, 0.2), 'print'); D.rect(g, -1.85, 0.62, 0.95, 0.1);
  }, { w: 4.8, h: 3.2, name: 'snow pile', layer: SN }), { x: PILE[0], z: PILE[1], solid: 0.9, yaw: 0.2 });
  H.popup(...P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#3a3046'); D.rect(g, -0.55, 1.1, 0.7, 0.75, 0.06); g.fillStyle = ink(C.red); D.ell(g, 0.45, 1.35, 0.42, 0.4); g.fillStyle = ink(C.cream); D.ell(g, 0.45, 1.74, 0.13, 0.13);
    g.fillStyle = ink('#c9a36a'); D.rect(g, -1.0, 0, 2.0, 1.25, 0.12); g.fillStyle = ink('#e8d4a8'); D.rect(g, -1.08, 1.08, 2.16, 0.26, 0.1);
    g.fillStyle = ink(C.red, 'print'); for (let x = -0.85; x < 0.95; x += 0.42) D.rect(g, x, 0.05, 0.16, 1.0);
    g.fillStyle = ink(C.snowHi); D.ell(g, 0.6, 1.36, 0.42, 0.08);
  }, { w: 2.4, h: 2.1, name: 'hat box' }), { x: HATBOX[0], z: HATBOX[1], solid: 0.45 });
  H.popup(...P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.green); D.poly(g, [[-0.7, 1.0], [-0.4, 1.0], [-0.55, 0.2], [-0.8, 0.25]]); g.fillStyle = ink(C.blue); D.poly(g, [[0.6, 1.0], [0.85, 1.0], [0.95, 0.35], [0.7, 0.3]]);
    g.fillStyle = ink(C.red); D.ell(g, -0.2, 1.08, 0.45, 0.2); g.fillStyle = ink(C.gold); D.ell(g, 0.35, 1.1, 0.4, 0.18);
    g.fillStyle = ink('#a8723e'); D.poly(g, [[-1.0, 1.05], [1.0, 1.05], [0.8, 0], [-0.8, 0]]); D.rect(g, -1.08, 0.95, 2.16, 0.18, 0.08);
    g.fillStyle = ink('#7a4c2a', 'print'); for (let y = 0.15; y < 0.95; y += 0.2) D.rect(g, -0.9, y, 1.8, 0.05); for (let x = -0.7; x < 0.8; x += 0.28) D.rect(g, x, 0.05, 0.05, 0.9);
  }, { w: 2.4, h: 1.5, name: 'scarf basket' }), { x: BASKET[0], z: BASKET[1], solid: 0.45 });
  H.popup(...P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#8a5a38'); D.rect(g, -0.12, 0, 0.24, 2.0); g.fillStyle = ink('#b07a4a'); D.rect(g, -0.95, 1.7, 1.9, 1.1, 0.08);
    g.fillStyle = ink(C.cream); D.ell(g, 0, 1.98, 0.3, 0.26); D.ell(g, 0, 2.38, 0.22, 0.2); D.ell(g, 0, 2.66, 0.15, 0.13);
    g.fillStyle = ink(C.red); D.rect(g, -0.2, 2.5, 0.4, 0.07); g.fillStyle = ink('#3a3046'); D.rect(g, -0.17, 2.76, 0.34, 0.2, 0.03);
    g.fillStyle = ink(C.snowHi); D.rect(g, -1.0, 2.72, 2.0, 0.14, 0.07);
  }, { w: 2.2, h: 3.1, name: 'playground sign' }), { x: SIGN[0], z: SIGN[1], solid: 0.3 });
  H.popup(...P2.drawnPiece((g, ink) => {                                   // the kids' snow fort: two rows of snow bricks, a dip to throw over
    for (const [y, n, h0] of [[0, 6, 0.64], [0.56, 5, 0.6]]) for (let i = 0; i < n; i++) { if (y && i === 2) continue; g.fillStyle = ink(i % 2 ? '#c9d3e8' : C.snowHi); D.rect(g, -2.85 + (y ? 0.47 : 0) + i * 0.94, y, 1.0, h0, 0.2); }
  }, { w: 6.0, h: 1.3, name: 'snow fort', layer: SN }), { x: FORT[0], z: FORT[1], solid: 0, yaw: -0.1 });
  for (const [dx, dz] of [[-3.3, -0.8], [3.2, -0.6]]) H.walk.solid(FORT[0] + dx * 0.6, FORT[1] + dz, 1.2);
  H.popup(...P2.drawnPiece((g, ink) => { for (const [x, y] of [[-0.42, 0.28], [0, 0.28], [0.42, 0.28], [-0.21, 0.66], [0.21, 0.66], [0, 1.03]]) { g.fillStyle = ink(x < 0 ? '#ffffff' : C.snowHi); D.ell(g, x, y, 0.24, 0.24); } },
    { w: 1.4, h: 1.4, name: 'snowball stack', layer: SN }), { x: FORT[0] + 3.6, z: FORT[1] + 0.6 });
  // the ink ring where the snowman goes: a trodden circle printed flat on a card lying on the page
  marker = makeCard(disc(2.1).map(([x, y]) => [x, y]), { ...H.cardOpts(...BUILD), folds: [], thickness: 0.02, edgeWidth: 0.01, contact: { amount: 0 }, seed: 5311,
    paint: (P) => { P.fill(P2.mix(C.snow, C.snowLo, 0.25)); P.felt(0.4);
      P.draw((g) => { g.strokeStyle = 'rgba(43,34,51,0.55)'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2, w = (0.55 + rr() * 0.1) * (Math.PI * 2 / 9); g.lineWidth = 0.07 + rr() * 0.04; g.beginPath(); g.arc(0, 0, 1.75 * (0.97 + rr() * 0.06), a, a + w); g.stroke(); } }); } });
  marker.rotation.x = -Math.PI / 2; marker.position.set(BUILD[0], 0.025, BUILD[1] + 0.6); marker.castShadow = false; H.scene.add(marker);
}

// ---- the three balls: one hinge each, four size cards in it (a print per size, shared), the dressed variants -------
function buildSlots() {
  const outline = SIZES.map(disc), plain = SIZES.map((r, k) => H.printed(outline[k], ballPaint(r, 'plain'), { cross: true }));
  const o = H.cardOpts(...BUILD);
  const card = (k, mat) => makeCard(outline[k], { ...o, materials: mat, folds: [], contact: { amount: 0 } });
  for (let i = 0; i < 3; i++) {
    const node = new THREE.Group(), cap = i === 0 ? 3 : 3 - i, holders = [];
    for (let k = 0; k <= cap; k++) {
      const g = new THREE.Group(); g.position.y = SIZES[k]; g.visible = false; node.add(g);
      const pl = card(k, plain[k]); g.add(pl);
      let alt = null;
      if (i > 0 && k >= MIN[i]) { alt = card(k, H.printed(outline[k], ballPaint(SIZES[k], i === 1 ? 'buttons' : 'face'), { cross: true })); alt.visible = false; g.add(alt); }
      holders.push({ g, pl, alt });
    }
    node.visible = false;
    const h = H.popup(null, null, { node, height: 2, x: BUILD[0], z: BUILD[1], yaw: 0, sight: false });
    slots.push({ h, node, holders, size: 0, rolled: 0, spin: 0, x: 0, z: 0, y0: h.group.position.y, out: false, lift: null, hop: -9 });
  }
}
function dressing() {
  const o = H.cardOpts(...BUILD), g = new THREE.Group(); g.position.set(BUILD[0], 0, BUILD[1]); H.scene.add(g); deco.group = g;
  const add = ([pts, paint], seed, extra = {}) => { const m = makeCard(pts, { ...o, paint, seed, ...extra }); m.visible = false; g.add(m); return m; };
  deco.carrot = add(carrot, 5321, { folds: [], back: 'mirror' });
  deco.arms = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.scale.x = s; piv.visible = false; g.add(piv);
    piv.add(makeCard(arm, { ...o, seed: 5322, folds: [], contact: { amount: 0 }, paint: (P) => { P.fill('#6a4630'); P.innerShade('#22140a', { alpha: 0.3, blurPx: 3 }); } })); return piv; });
  deco.hats = HATS.map((p, i) => add(p, 5330 + i, { folds: [] }));
  deco.scarves = SCARVES.map((c, i) => add(scarfPiece(c), 5340 + i, { folds: [] }));
}
const pop = (obj) => { obj.visible = true; pops.push({ obj, t0: clock }); };

// ---- rolling, stacking, dressing ------------------------------------------------------------------------------------
const hero = () => pc().heroPos;
const facing = () => { const a = H.hero.group.rotation.y; return [Math.sin(a), Math.cos(a)]; };
const cur = () => slots[tier];
const nearBuild = (s) => Math.hypot(s.x - BUILD[0], s.z - BUILD[1]) < 3.2;
const capOf = (i) => (i === 0 ? 3 : slots[i - 1].size - 1);
function showSize(s, k) { s.holders.forEach((hd, j) => { hd.g.visible = j === k; }); s.size = k; s.hop = clock; }
function startBall() {
  const s = cur(), p = hero(), [fx, fz] = facing();
  Object.assign(s, { out: true, rolled: 0, spin: 0, x: p.x + fx * (1.0 + SIZES[0]), z: p.z + fz * (1.0 + SIZES[0]) });
  showSize(s, 0); s.node.visible = true; s.h.reset(0); H.fold(s.h, true); rolling = true;
  puff.spawn([s.x, 0.3, s.z], { count: 10, speed: [0.3, 0.7], life: [0.4, 0.7] });
}
const bottoms = () => { const b = [0]; for (let i = 1; i < 3; i++) b[i] = b[i - 1] + 2 * SIZES[slots[i - 1].size] - 0.3 * SIZES[slots[i].size]; return b; };
function stack() {
  const s = cur(); rolling = false;
  s.lift = { t0: clock, x0: s.x, z0: s.z, y0: s.y0, spin0: Math.atan2(Math.sin(s.spin), Math.cos(s.spin)), y1: bottoms()[tier] };
}
function landed(s) {
  const i = tier, b = bottoms(), r = SIZES[s.size];
  s.lift = null; s.spin = 0; s.holders[s.size].g.rotation.z = 0;
  if (s.holders[s.size].alt) { s.holders[s.size].pl.visible = false; s.holders[s.size].alt.visible = true; }
  puff.spawn([BUILD[0], b[i] + 0.2, BUILD[1] + 0.6], { count: 16, speed: [0.4, 1.0], life: [0.5, 0.9] });
  if (i === 0) H.walk.solid(BUILD[0], BUILD[1], r * 0.9);
  if (i === 1) deco.arms.forEach((a, k) => { a.position.set((k ? 1 : -1) * r * 0.86, b[1] + r * 1.1, ZOFF[1] - 0.1); a.t0 = clock; a.visible = true; });
  if (i === 2) {
    deco.carrot.position.set(0.02, b[2] + r * 1.02, ZOFF[2] + 0.12); pop(deco.carrot);
    const top = b[2] + 2 * r;
    for (const h of deco.hats) h.position.set(0, top - 0.16, ZOFF[2] + 0.1);
    for (const sc of deco.scarves) sc.position.set(0, b[2] - 0.8, ZOFF[2] + 0.16);
    marker.visible = false;
  }
  tier++;
}
function cycle(list, i) { if (i >= 0) list[i].visible = false; const n = (i + 1) % list.length; pop(list[n]); return n; }

// ---- the kids' snowball fight (placeholders for session D's children) -----------------------------------------------
function buildKids() {
  [[C.blue, C.red, C.gold, -2.0, -1.6], [C.green, C.gold, C.red, 0.2, -2.1], ['#8a4a8a', C.cream, C.green, 2.2, -1.5]].forEach(([coat, hat, scarf, dx, dz], i) => {
    const [pts, paint] = kidPiece(coat, hat, scarf), home = [FORT[0] + dx, FORT[1] + dz];
    const h = S.keepFlat(H.popup(pts, paint, { x: home[0], z: home[1], yaw: 0, scale: 1.2 }));
    const k = { h, home, y0: h.group.position.y, card: h.pivot.children[0], flip: 1, next: 3 + i * 1.3, downUntil: -1, riseAt: -1, hopT: -9, i };
    k.target = addTarget({ x: home[0], z: home[1], r: 0.9, h: 3.2, team: 'kids', onHit: () => hitKid(k) });
    kids.push(k);
  });
  kids.boy = addTarget({ x: 0, z: 0, r: 0.8, h: 4, team: 'me' });   // the boy, for the kids' throws
}
function hitKid(k) {
  if (k.downUntil > clock) return;
  k.downUntil = clock + 2.4; k.riseAt = clock + 1.3; k.target.off = true;
  H.fold(k.h, false);                                          // knocked flat on the page, up again in a moment
}
function updateKids(t, dt) {
  const p = hero(), near = explore() && Math.hypot(p.x - FORT[0], p.z - FORT[1]) < 18, fight = near && t < fightUntil;
  kids.boy.x = p.x; kids.boy.z = p.z;
  for (const k of kids) {
    if (k.riseAt > 0 && t > k.riseAt) { k.riseAt = -1; H.fold(k.h, true); }
    if (k.downUntil > 0 && t > k.downUntil) { k.downUntil = -1; k.target.off = false; }
    const x = k.home[0] + 0.9 * Math.sin(t * 0.55 + k.i * 2.1), z = k.home[1];
    k.h.group.position.x = k.target.x = x; k.target.z = z;
    const u = (t - k.hopT) / 0.32; k.h.group.position.y = k.y0 + (u < 1 ? 0.35 * 4 * u * (1 - u) : 0);
    const want = near ? Math.sign(p.x - x) || 1 : Math.sign(Math.cos(t * 0.55 + k.i * 2.1)) || 1;   // the paper flip toward the boy
    k.flip += (want - k.flip) * (1 - Math.exp(-11 * dt)); if (Math.abs(k.flip) < 0.3) k.flip = want * 0.3;
    k.card.scale.x = 1.2 * k.flip;
    if (fight && k.downUntil < 0 && t > k.next) {
      k.next = t + between(2.2, 4.0); k.hopT = t;
      throwBall([x + 0.4 * want, 2.8, z + 0.3], [p.x + between(-1.4, 1.4), p.z + between(-1.2, 1.2)], { team: 'kids', y: 1.6 });
    }
  }
}

export function build(s) {
  S = s;
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 5303 });
  puff = life.bursts({ capacity: 90, cut: 'flake', colors: ['#ffffff', '#eef2f9', '#dfe7f6'], size: [0.05, 0.09], gravity: 1.3, drag: 2.4 });
  H.onRestart(() => life.reset());
  scenery(); buildSlots(); dressing(); buildKids();
  S.onExplore(() => kids.forEach((k, i) => H.fold(k.h, true, 0.5 + i * 0.15)));
  S.onStory(() => { rolling = false; fightUntil = -1; });
  onThrow(({ from }) => {                                // his first snowball near the fort starts the fight; it lasts while he plays
    if (explore() && Math.hypot(from[0] - FORT[0], from[2] - FORT[1]) < 18) { if (fightUntil < clock) kids.forEach((k, i) => { k.next = clock + 0.8 + i * 0.7; }); fightUntil = clock + 25; }
  });
  interactable({ x: PILE[0], z: PILE[1] + 1, r: 3.8, label: 'Roll a snowball', when: () => explore() && !rolling && tier < 3 && !cur().out, use: startBall });
  const loose = interactable({ x: 0, z: 0, r: 2.8, label: 'Push the snowball', when: () => explore() && !rolling && tier < 3 && cur().out && !cur().lift, use: () => { rolling = true; } });
  const roll = interactable({ x: 0, z: 0, r: 4, label: 'Let go', when: () => explore() && rolling,
    use: () => { const s = cur(); if (!nearBuild(s)) rolling = false; else if (s.size >= MIN[tier]) stack(); } });
  interactable({ x: HATBOX[0], z: HATBOX[1] + 0.8, r: 2.6, label: 'Change the hat', when: () => explore() && tier === 3, use: () => { hatI = cycle(deco.hats, hatI); } });
  interactable({ x: BASKET[0], z: BASKET[1] + 0.8, r: 2.6, label: 'Change the scarf', when: () => explore() && tier === 3, use: () => { scarfI = cycle(deco.scarves, scarfI); } });
  slots.loose = loose; slots.roll = roll;
}

export function update(t, dt) {
  clock = t; life.update(dt);
  if (S.mode === 'explore' && H.hero && tier < 3) {
    const s = cur(), p = hero();
    if (rolling) {                                        // pushed ahead of him; the distance rolled grows it card by card
      const [fx, fz] = facing(), r = SIZES[s.size], k = 1 - Math.exp(-dt * 12);
      const dx = (p.x + fx * (1.0 + r) - s.x) * k, dz = (p.z + fz * (1.0 + r) - s.z) * k;
      s.x += dx; s.z += dz; s.rolled += Math.hypot(dx, dz); s.spin -= (dx - 0.4 * dz) / r;
      if (s.size < Math.min(3, capOf(tier)) && s.rolled >= GROW[s.size + 1]) { showSize(s, s.size + 1); puff.spawn([s.x, 0.3, s.z], { count: 12, speed: [0.3, 0.8], life: [0.4, 0.8] }); }
      slots.roll.x = p.x; slots.roll.z = p.z;
      slots.roll.label = !nearBuild(s) ? 'Let go' : s.size >= MIN[tier] ? 'Stack it' : `Roll it bigger for the ${['base', 'middle', 'head'][tier]}`;
    }
    slots.loose.x = s.x; slots.loose.z = s.z;
  }
  for (const s of slots) {
    if (!s.out) continue;
    const hd = s.holders[s.size];
    if (s.lift) {                                         // lifted onto the stack along a little arc
      const L = s.lift, u = Math.min(1, (t - L.t0) / 0.5), e = sm(0, 1, u);
      s.x = L.x0 + (BUILD[0] - L.x0) * e; s.z = L.z0 + (BUILD[1] + ZOFF[tier] - L.z0) * e;
      s.h.group.position.set(s.x, L.y0 + (L.y1 - L.y0) * e + 1.2 * Math.sin(Math.PI * u), s.z);
      hd.g.rotation.z = L.spin0 * (1 - e);
      if (u >= 1) landed(s);
      continue;
    }
    if (s === slots[tier] || (rolling && s === cur())) {
      const u = (t - s.hop) / 0.25;
      s.h.group.position.set(s.x, s.y0 + (u < 1 ? 0.2 * Math.sin(Math.PI * u) : 0), s.z);
      hd.g.rotation.z = s.spin;
    }
  }
  for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i], u = (t - q.t0) / 0.22; q.obj.scale.setScalar(popK(u)); if (u >= 1) pops.splice(i, 1); }
  for (const [k, a] of deco.arms.entries()) if (a.visible) { const s = k ? 1 : -1; a.rotation.z = s * (-1.3 + (1.3 + 0.25 + 0.12 * Math.sin(t * 1.6 + s)) * catchUp((t - a.t0) / 0.6)); }
  updateKids(t, dt);
}
