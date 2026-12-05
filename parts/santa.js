// Santa: a sleigh and nine reindeer (four pairs and Rudolph), flat cards flying broadside to the camera.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE, TAU } from './common.js';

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
let flight = null;
export function buildFlight() {
  const G = new THREE.Group(), base = { paper: H.paper, thickness: 0.07, edgeWidth: 0.07, pxPerUnit: 46, back: 'mirror', folds: [], contact: { amount: 0, height: 0.4 } };
  const put = (mesh, x, z, s, pace) => { const hold = new THREE.Group(); hold.position.set(x, 1.5 * s, z); mesh.scale.setScalar(s); mesh.position.y = -1.5 * s; hold.add(mesh); G.add(hold); RIDERS.push([hold, 1.5 * s, pace]); };
  const [dp, dpaint] = reindeer(false), first = makeCard(dp, { ...base, paint: dpaint, seed: 11 });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) put(i === 0 && s === 1 ? first : makeCard(dp, { ...base, materials: first.material }), -3.8 + i * 3.3 + (s < 0 ? 0.4 : 0), s * 0.7, 0.9, 7);
  const [rp, rpaint] = reindeer(true);
  put(makeCard(rp, { ...base, seed: 12, glow: 3.2, glowColor: '#ff3a24', paint: (P) => { rpaint(P); P.glow((g) => D.ell(g, 1.88, 2.38, 0.15, 0.15)); } }), 9.7, 0, 0.9, 7);
  const [sp, spaint] = sleigh(); put(makeCard(sp, { ...base, paint: spaint, seed: 13 }), -8.6, 0, 1, 2.2);
  const rein = makeCard(P2.shape.rect(15.4, 0.11), { ...base, seed: 14, paint: (P) => P.fill('#d9c7a2') }); rein.position.set(0.7, 1.68, 0); rein.rotation.z = -0.02; G.add(rein);
  G.scale.setScalar(0.92); H.scene.add(G); flight = G; return G;
}

// Santa's round: a long loop broadside to the camera, turning beyond the frame edges
export function animateFlight(t) {
  const u = FLY.u0 + (t / FLY.T) * TAU, dx = -FLY.A * Math.sin(u), dz = FLY.B * Math.cos(u);
  flight.position.set(FLY.A * Math.cos(u), FLY.alt + 0.9 * Math.sin(u * 2 + 1) - 0.8 * Math.sin(u), FLY.zc + FLY.B * Math.sin(u));
  flight.rotation.y = Math.atan2(-dz, dx);
  RIDERS.forEach(([hold, y0, pace], i) => { hold.position.y = y0 + (pace > 3 ? 0.2 : 0.1) * Math.sin(t * pace + i * 0.9); hold.rotation.z = (pace > 3 ? 0.1 : 0.04) * Math.sin(t * pace + i * 0.9 + 1.2); });
}

// the module contract (scene.js): build(S) once, update(t, dt, S) every step
export const build = () => buildFlight();
export const update = (t) => animateFlight(t);
