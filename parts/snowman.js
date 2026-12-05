// The snowman: a layered print, two stick arms on shoulder pivots that wave.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE, SN, snowShade } from './common.js';

const WAVERS = [];
export function buildSnowman(x, z) {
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

export function animateSnowman(t) {
  for (const [piv, s] of WAVERS) piv.rotation.z = s * (0.25 + 0.22 * Math.sin(t * 2.4 + s));
}
