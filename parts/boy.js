// The boy ("me"): a small 3D paper model, a frontal and a profile card per part. Two outfits: indoors a green
// Christmas jumper and bare head, outdoors the yellow coat, teal hat and the red scarf that streams behind. Poses for
// the story (typing, turning, carrying, sitting with a mug, looking up, waving) bend his hips, shoulders and neck
// about their pivots; the walk stride works under every standing pose.
//   pose(name, { look, face })   name: stand | walk | type | turn | sit | mug | carry | tree | lookUp | reach | wave
//                                look: head tilt (rad, negative = up); face: a world yaw to turn him to (null = his heading)
//                                the seated ones (type, turn, sit, mug) are for the jumper: the coat's skirt would cross his legs
//   outfit('indoor' | 'outdoor')
//   carry(node | null)           put a construction in his hand at his side (the indoor tree), null drops it
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE } from './common.js';
import { INTERIOR } from './map.js';

export const HERO_AT = INTERIOR.start;   // the story opens with him at his desk
const JUMPER = C.green, JUMPER_D = '#24603f', SKIN = C.skin;

// text in a print: the print's y runs up, so flip it back for the glyphs (size in shape units)
export function printText(g, s, x, y, size, color, { font = 'Georgia, serif', weight = '', align = 'center', italic = false } = {}) {
  g.save(); g.translate(x, y); g.scale(0.01, -0.01); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.font = `${italic ? 'italic ' : ''}${weight} ${Math.round(size * 100)}px ${font}`; g.fillText(s, 0, 0); g.restore();
}

const doll = {};   // the parts the poses move (filled by heroDoll)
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
  const Z = { hat: 0.24, hair: 0.22, face: 0.16, scarf: 0.08, coat: 0, legs: -0.16 };   // the layers, front to back
  const outdoor = [], indoor = [];
  const coatFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coat); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.22);
    gg.fillStyle = ink('#b77f24', 'print'); D.rect(gg, -0.02, 0.05, 0.04, 1.0); D.rect(gg, -0.3, 0.2, 0.2, 0.2, 0.04); D.rect(gg, 0.1, 0.2, 0.2, 0.2, 0.04);
    gg.fillStyle = ink('#5a3a22', 'print'); for (const y of [0.9, 0.66, 0.42]) D.ell(gg, 0.09, y, 0.035, 0.035);
  }, { w: 0.85, h: 1.3, name: 'coat' });
  const coatY = 0.78, jx = ext(coatFront), coatTop = coatY + jx.y1;
  outdoor.push(card(coatFront, 301, { y: coatY, z: Z.coat, back: plain(P2.shade(coat, -0.06)), name: 'coat' }));
  const coatSidePiece = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(coatSide); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18); gg.fillStyle = ink('#a87620', 'print'); D.rect(gg, 0.06, 0.2, 0.14, 0.16, 0.03); }, { w: 0.55, h: 1.3, name: 'coat side' });
  const TORSO = 0.32, coatSideZ = behind(coatSidePiece, Z.coat), coatBack = Z.coat - T / 2 - GAP - TORSO;
  outdoor.push(card(coatSidePiece, 302, { y: 0.8, z: coatSideZ, ry: PROFILE, name: 'coat side', cut: band(coatSidePiece[0], coatBack - coatSideZ, 9, 0) }));
  // the jumper: short, its hem above the hips, so his legs swing up to sit without passing through it
  const HEM = 1.03;
  const jumperFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(JUMPER); D.rect(gg, -0.38, 0, 0.76, coatTop - HEM, 0.16);
    gg.fillStyle = ink(C.cream); D.rect(gg, -0.38, 0.34, 0.76, 0.24, 0.02);                          // the Fair Isle band
    gg.fillStyle = ink(C.red, 'print'); for (let i = 0; i < 5; i++) { const x = -0.3 + i * 0.15; D.poly(gg, [[x, 0.36], [x + 0.06, 0.46], [x, 0.56], [x - 0.06, 0.46]]); }
    gg.fillStyle = ink(C.red); D.rect(gg, -0.38, 0, 0.76, 0.1, 0.04); D.rect(gg, -0.2, coatTop - HEM - 0.12, 0.4, 0.14, 0.06);   // the ribbed hem and collar
    gg.fillStyle = ink(C.cream, 'print'); for (const x of [-0.24, 0, 0.24]) { D.rect(gg, x - 0.05, 0.75, 0.1, 0.022); D.rect(gg, x - 0.011, 0.7, 0.022, 0.11); }
  }, { w: 0.85, h: coatTop - HEM + 0.05, name: 'jumper' });
  indoor.push(card(jumperFront, 351, { y: HEM, z: Z.coat, back: plain(JUMPER_D), name: 'jumper' }));
  const jumperSidePiece = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(JUMPER_D); D.rect(gg, -0.24, 0, 0.48, coatTop - HEM - 0.02, 0.14); gg.fillStyle = ink(C.cream); D.rect(gg, -0.24, 0.34, 0.48, 0.24, 0.02); }, { w: 0.55, h: coatTop - HEM, name: 'jumper side' });
  indoor.push(card(jumperSidePiece, 352, { y: HEM + 0.02, z: behind(jumperSidePiece, Z.coat), ry: PROFILE, name: 'jumper side', cut: band(jumperSidePiece[0], coatBack - behind(jumperSidePiece, Z.coat), 9, 0) }));
  // legs from hip pivots, a layer behind the coat; the trousers run a little above the hip, under the jumper
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.18, 0.2, 0.88, 0.05); gg.fillStyle = ink(boot); D.rect(gg, -0.12, 0, 0.24, 0.24, 0.07); }, { w: 0.3, h: 1.1, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(boot); D.rect(gg, -0.1, 0, 0.3, 0.24, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => { const hip = new THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip); const side = legSide(i);
    card(legFront(i), 310 + i, { y: -0.97, parent: hip, name: `leg ${i}` }); card(side, 320 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` }); return hip; });
  // the red scarf: a band round the neck with one end down the chest, a layer in front of the coat and behind the face
  const scarf = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.red); D.rect(gg, -0.36, 0.58, 0.72, 0.27, 0.11); D.poly(gg, [[-0.3, 0.7], [-0.04, 0.7], [0.0, 0.02], [-0.26, 0.0]]);
    gg.fillStyle = ink('#f4ead6', 'print'); D.rect(gg, -0.25, 0.1, 0.24, 0.05); D.rect(gg, -0.26, 0.22, 0.24, 0.05); }, { w: 0.8, h: 0.9, name: 'scarf' });
  outdoor.push(card(scarf, 303, { y: coatTop - 0.86, z: Z.scarf, name: 'scarf' }));
  // its other end streams out behind him, a profile card on a pivot beside the centre plane
  const tailArt = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.red); D.poly(gg, [[0, 0.36], [0, 0.12], [-0.22, 0.04], [-0.42, 0.1], [-0.62, 0.02], [-0.66, 0.24], [-0.44, 0.32], [-0.22, 0.27]]);
    gg.fillStyle = ink('#f4ead6', 'print'); D.rect(gg, -0.6, 0.05, 0.045, 0.2); D.rect(gg, -0.51, 0.08, 0.045, 0.2); }, { w: 1.4, h: 0.4, name: 'scarf tail' });
  const tail = new THREE.Group(); tail.position.set(0.2, coatTop - 0.34, coatBack - GAP); body.add(tail);
  outdoor.push(card(tailArt, 308, { y: -0.26, ry: PROFILE, parent: tail, name: 'scarf tail' }));
  // head on a neck pivot (it tilts to look up): a face in front, its profile behind on a plane of its own, trimmed above the collar
  const NECK = coatTop - 0.02, head = new THREE.Group(); head.position.set(0, NECK, 0); body.add(head);
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(SKIN); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(C.hair, 'print'); D.rect(gg, -0.3, 0.5, 0.6, 0.12, 0.06);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.36, 0.04, 0.05); D.ell(gg, 0.12, 0.36, 0.04, 0.05);
    gg.fillStyle = ink('#e59a8a', 'print'); D.ell(gg, -0.22, 0.25, 0.06, 0.04); D.ell(gg, 0.22, 0.25, 0.06, 0.04);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.08, 0.17, 0.16, 0.03, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 304, { y: 1.88 - NECK, z: Z.face, back: plain(C.hair), parent: head, name: 'face' });
  const hatY = 2.42, headY = 1.86, HEAD_X = 0.065;                        // the profile plane sits 1.3 thicknesses aside of the torso's
  const headSide = (hair) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(SKIN, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38); gg.fillStyle = ink(C.hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    if (hair) D.ell(gg, -0.02, 0.6, 0.32, 0.16);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.22, 0.36, 0.03, 0.045); }, { w: 0.75, h: 0.8, name: 'head side' });
  const hs = headSide(false), hsIn = headSide(true);
  outdoor.push(card(hs, 305, { x: HEAD_X, y: headY - NECK, z: behind(hs, Z.face), ry: PROFILE, parent: head, name: 'head side', cut: band(hs[0], coatTop + GAP - headY, hatY - GAP - headY) }));
  indoor.push(card(hsIn, 355, { x: HEAD_X, y: headY - NECK, z: behind(hsIn, Z.face), ry: PROFILE, parent: head, name: 'head side', cut: band(hsIn[0], coatTop + GAP - headY, 9) }));
  // indoors: his hair, a cap with a fringe a layer in front of the face (its top above the profile's, so no "ear")
  const hair = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.hair); gg.beginPath(); gg.ellipse(0, 0.42, 0.39, 0.42, 0, 0, Math.PI); gg.fill();
    for (const [x, r] of [[-0.24, 0.13], [-0.06, 0.15], [0.14, 0.14], [0.3, 0.1]]) D.ell(gg, x, 0.5, r, 0.12);
    gg.fillStyle = ink(P2.shade(C.hair, 0.25), 'print'); D.rect(gg, -0.18, 0.7, 0.2, 0.03, 0.015); D.rect(gg, 0.06, 0.74, 0.16, 0.03, 0.015); }, { w: 0.85, h: 0.9, name: 'hair' });
  indoor.push(card(hair, 356, { y: 1.88 - NECK, z: Z.hair, back: plain(C.hair), parent: head, name: 'hair' }));
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.34, 0, 0.68, 0.38, 0.16);
    gg.fillStyle = ink(C.cream); D.rect(gg, -0.36, 0, 0.72, 0.12, 0.05); D.ell(gg, 0, 0.44, 0.13, 0.12);
    gg.fillStyle = ink(C.red, 'print'); D.rect(gg, -0.34, 0.2, 0.68, 0.05);
  }, { w: 0.8, h: 0.6, name: 'hat' });
  outdoor.push(card(hatPiece(C.hat), 306, { y: hatY - NECK, z: Z.hat, parent: head, name: 'hat' }));
  const hatSide = hatPiece(P2.shade(C.hat, -0.06)); outdoor.push(card(hatSide, 307, { x: HEAD_X, y: hatY - NECK, z: behind(hatSide, Z.face), ry: PROFILE, parent: head, name: 'hat side' }));
  // arms from shoulder pivots just outside the body: coat sleeves and mittens, or jumper sleeves and hands
  const armArt = (c, hand, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09);
    if (hand === SKIN) { gg.fillStyle = ink(C.red); D.rect(gg, -0.1, 0.14, 0.2, 0.08, 0.03); }
    gg.fillStyle = ink(hand); D.ell(gg, 0, 0.1, 0.1, 0.1); }, { w: 0.3, h: 0.85, name });
  const shoulderX = Math.max(jx.x1, ext(jumperFront).x1) + ext(armArt(coat, mitt, 'arm')).x1 + SIDE;   // clear of the coat and the (wider) jumper
  const arms = [-shoulderX, shoulderX].map((x, i) => { const sh = new THREE.Group(); sh.position.set(x, 1.98, Z.coat); body.add(sh);
    const side = armArt(coatSide, mitt, `arm ${i} side`), sideIn = armArt(JUMPER_D, SKIN, `arm ${i} side`);
    outdoor.push(card(armArt(coat, mitt, `arm ${i}`), 330 + i, { y: -0.8, parent: sh, name: `arm ${i}` }), card(side, 340 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` }));
    indoor.push(card(armArt(JUMPER, SKIN, `arm ${i}`), 360 + i, { y: -0.8, parent: sh, name: `arm ${i}` }), card(sideIn, 370 + i, { y: -0.8, z: behind(sideIn, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` }));
    return sh; });
  // carried things: a box of decorations held in front, a mug of cocoa with paper steam, a slot at his side
  const props = {};
  const box = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink('#b98a5a'); D.rect(gg, -0.36, 0, 0.72, 0.56, 0.03); gg.fillStyle = ink('#a5774a'); D.rect(gg, -0.39, 0.46, 0.78, 0.14, 0.03);
    gg.fillStyle = ink(C.red); D.rect(gg, -0.3, 0.12, 0.6, 0.26, 0.03); }, { w: 0.85, h: 0.65, name: 'box' });
  props.box = new THREE.Group(); props.box.position.set(0, 1.25, 0.9); body.add(props.box);
  card([box[0], (P) => { box[1](P); P.draw((gg) => { printText(gg, 'CHRISTMAS', 0, 0.3, 0.085, C.cream, { weight: 'bold' }); printText(gg, 'Decorations', 0, 0.19, 0.08, C.cream, { italic: true }); }); }], 380, { parent: props.box, name: 'box' });
  const mug = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.red); D.rect(gg, -0.17, 0, 0.34, 0.36, 0.06); gg.lineWidth = 0.07; gg.strokeStyle = C.red; gg.beginPath(); gg.arc(0.15, 0.18, 0.1, -1.4, 1.4); gg.stroke();
    gg.fillStyle = ink('#f7f0e2'); D.ell(gg, 0, 0.2, 0.08, 0.08); gg.fillStyle = ink('#5a2f1c'); D.rect(gg, -0.16, 0.31, 0.32, 0.07, 0.03); }, { w: 0.6, h: 0.45, name: 'mug' });
  props.mug = new THREE.Group(); props.mug.position.set(0, 1.42, 0.76); body.add(props.mug);
  card(mug, 381, { parent: props.mug, name: 'mug' });
  const curl = P2.fromDrawing((gg) => P2.fillLimb(gg, 0, 0.04, 0.13, 0.2, -0.02, 0.4, 0.11, 0.05), { w: 0.5, h: 0.5, name: 'steam' });
  const steamMat = makeCard(curl, { paper: H.paper, thickness: T, edgeWidth: 0.03, pxPerUnit: 64, seed: 382, back: 'mirror', folds: [], paint: (P) => { P.gradient('#ffffff', '#e6ecf6', 0); P.innerShade('#9aa6c4', { alpha: 0.3, blurPx: 4 }); } }).material;
  const steam = [[-0.08, 0.4, 0.06], [0.05, 0.42, 0], [0.12, 0.38, -0.06]].map(([x, y, z], i) => { const piv = new THREE.Group(); piv.position.set(x, y, z); props.mug.add(piv);
    const m = makeCard(curl, { materials: steamMat, thickness: T }); m.name = `steam ${i}`; m.scale.setScalar(0.8 + i * 0.15); piv.add(m); return piv; });
  props.side = new THREE.Group(); props.side.position.set(-2.1, 0.25, -0.25); body.add(props.side);
  for (const k in props) props[k].visible = false;
  Object.assign(doll, { g, body, head, legs, arms, tail, props, steam, outdoor, indoor });
  // the stride: legs linear in distance through the stance (the planted foot stays put), arms opposite, a small bob
  const legLen = 0.97 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => { const ph = (walked / stepLen) * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    arms[0].rotation.z = arms[1].rotation.z = 0; body.rotation.y = 0; head.rotation.x = 0;   // pose() (update) bends them again after
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait; tail.rotation.x = -0.6 + gait * (0.62 + 0.12 * Math.sin(ph * 2)); };
  return g;
};

// the hero
let hero = null;
export function placeBoy() {
  hero = H.popup(null, null, { node: heroDoll(), height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.15, scale: 1.25 });
  H.setHero(hero, { stride: doll.g.userData.stride, surface: () => 'path' });
  outfit('outdoor');
  return hero;
}

export function outfit(name) {
  const inside = name === 'indoor';
  for (const m of doll.indoor) m.visible = inside;
  for (const m of doll.outdoor) m.visible = !inside;
  doll.outfit = name;
}
export function carry(node) {
  for (const c of [...doll.props.side.children]) doll.props.side.remove(c);
  if (node) doll.props.side.add(node);
  doll.carried = node;
}

// poses: legs (hip angle, null = the stride), lift (body up when seated), arms [[x, z], [x, z]] (null = the stride's
// swing), head tilt, the prop shown, flutter (typing), wave. Arm 0 is his right (at -x); +z swings arm 0 in, -z arm 1.
const SIT = { legs: -1.42, lift: 0.1 };
const POSES = {
  stand: {}, walk: {},
  type: { ...SIT, legs: -1.3, arms: [[-1.12, 0.22], [-1.12, -0.22]], flutter: 1 },
  turn: { ...SIT, legs: -1.3, arms: [[-0.55, 0.12], [-0.55, -0.12]], head: -0.08 },
  sit: { ...SIT, arms: [[-0.3, 0.06], [-0.3, -0.06]] },
  mug: { ...SIT, arms: [[-1.05, 0.34], [-1.05, -0.34]], prop: 'mug' },
  carry: { arms: [[-1.25, 0.26], [-1.25, -0.26]], prop: 'box' },
  tree: { arms: [[-0.3, -0.72], [0, 0]], prop: 'side' },
  lookUp: { head: -0.32 },
  reach: { head: -0.16, arms: [[-2.35, 0.1], [-0.35, -0.05]] },
  wave: { arms: [[0, -2.5], [0, 0.03]], wave: 1, head: -0.06 },
};
let want = POSES.stand, wantLook = null, wantFace = null;
const cur = { legs: 0, lw: 0, lift: 0, a: [[0, 0], [0, 0]], aw: 0, head: 0, yaw: 0 };
/** Pose him (eased over ~0.3 s). look: head tilt override (negative looks up); face: world yaw to turn to, or null. */
export function pose(name, { look = null, face = null } = {}) {
  want = POSES[name] || POSES.stand; wantLook = look; wantFace = face;
  for (const k in doll.props) doll.props[k].visible = want.prop === k;
}
/** Jump straight to the pose (a cut, a restart). */
export function snap() { ease(1, 0); }
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function ease(k, t) {
  const legsOn = want.legs != null, armsOn = !!want.arms;
  cur.lw += ((legsOn ? 1 : 0) - cur.lw) * k; if (legsOn) cur.legs += (want.legs - cur.legs) * k;
  cur.lift += ((want.lift || 0) - cur.lift) * k;
  cur.aw += ((armsOn ? 1 : 0) - cur.aw) * k;
  if (armsOn) want.arms.forEach(([x, z], i) => { cur.a[i][0] += (x - cur.a[i][0]) * k; cur.a[i][1] += (z - cur.a[i][1]) * k; });
  cur.head += ((wantLook ?? want.head ?? 0) - cur.head) * k;
  const yawTo = wantFace == null ? 0 : wrapA(wantFace - hero.group.rotation.y);
  cur.yaw += wrapA(yawTo - cur.yaw) * k;
  // apply over the stride (it set the legs, arms and bob this step)
  const { legs, arms, body, head, steam } = doll;
  for (const L of legs) L.rotation.x += (cur.legs - L.rotation.x) * cur.lw;
  arms.forEach((A, i) => {
    let [x, z] = cur.a[i];
    if (want.flutter) x += 0.07 * Math.sin(t * 17 + i * 2.6);
    if (want.wave && i === 0) z += 0.32 * Math.sin(t * 8.5);
    A.rotation.x += (x - A.rotation.x) * cur.aw; A.rotation.z = z * cur.aw;
  });
  body.position.y += cur.lift; body.rotation.y = cur.yaw; head.rotation.x = cur.head;
  if (doll.props.mug.visible) steam.forEach((s, i) => { s.rotation.z = 0.22 * Math.sin(t * 1.7 + i * 2.1); });
}

// every step (scene.js), after the harness's stride: ease to the pose
export function update(t, dt, S) {
  if (hero) ease(1 - Math.exp(-dt * 9), t);
}
