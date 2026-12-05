// The boy ("me"): a small 3D paper model, a frontal and a profile card per part, a red scarf that streams behind.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE } from './common.js';

export const HERO_AT = [3, -2];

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

// the hero, on the path in front of the yard
export function placeBoy() {
  const doll = heroDoll(), hero = H.popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.15, scale: 1.25 });
  H.setHero(hero, { stride: doll.userData.stride, surface: () => 'path' });
  return hero;
}

// the boy strolls a round by himself until someone takes the keys (and again a few seconds after they let go)
const ROUTE = [[1.5, -3.6], [-6.4, -3.0], [-9.6, -4.4], [-4, -1], [3.4, 0.6], [7, -4.9], [13.6, -4.2], [9.5, 1.2], [3, -2]];
let wp = 0, rest = 2.6, lastKey = -99, clock = 0, best = 1e9, stuck = 0;
// call once after the world is built; returns the per-frame step
export function startStroll() {
  addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) { lastKey = clock; window.__papercraft?.steer(null); } });
  H.onRestart(() => { wp = 0; rest = 2.6; lastKey = -99; best = 1e9; stuck = 0; });
  return (t, dt) => {
    clock = t;
    const pc = window.__papercraft; if (!pc || t < 2.5 || t - lastKey < 6) return;
    if (rest > 0) { rest -= dt; pc.steer(null); return; }
    const p = pc.heroPos, tx = ROUTE[wp][0] - p.x, tz = ROUTE[wp][1] - p.z, d = Math.hypot(tx, tz);
    if (d < best - 0.02) { best = d; stuck = 0; } else stuck += dt;
    if (d < 0.7 || stuck > 1.2) { rest = d < 0.7 ? 1.6 + (wp % 3) * 0.9 : 0.2; wp = (wp + 1) % ROUTE.length; best = 1e9; stuck = 0; pc.steer(null); return; }
    pc.steer(tx, tz);
  };
}
