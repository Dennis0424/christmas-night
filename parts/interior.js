// The house's room: a pop-up room set at INTERIOR (parts/map.js), a plank floor and three walls open toward the camera
// like a theatre set. Desk and glowing monitor, desk lamp, bookshelf, sofa under a big window, a fireplace with a
// flickering fire and a clock over the mantel that strikes midnight at MIDNIGHT, a cupboard of decoration boxes, the
// door. Beyond the window: a snowy yard, rooftops with lit windows, pines and the night sky as backdrop flats, with
// the room's own snow falling between the glass and the flats. The tree and every decoration start folded and swing
// or rise in on their cues (story/ch1.js, play/house.js); nothing scales or fades.
// Local coordinates: x across (-13 .. 13), z toward the camera (back wall -8, open front 8); world = INTERIOR + local.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, prismFold, crossCard, FlapSpring } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, THREE, TAU, EVE } from './common.js';
import { INTERIOR as I } from './map.js';
import { fir } from './firs.js';
import { LIGHTS } from './lights.js';
import { printText } from './boy.js';
import { MIDNIGHT } from '../story/timeline.js';

const r = P2.rng(4242), V3 = THREE.Vector3;
export const WH = 11, X0 = -I.w / 2, X1 = I.w / 2, ZB = -I.d / 2;
export const W = (lx, lz) => [I.x + lx, I.z + lz];                     // local -> world (x, z)
export const SPOT = {
  desk: [-10.5, -4.45], sofa: [-4.1, -6.45], tree: [2.9, -5.7], fire: [8.3, -7.0], rug: [7.6, -3.4], door: [11.7, -3.8], stool: [6.6, -2.7],
  cupboard: [9.4, 3.6], basket: [-0.7, -3.5], trim: [0.1, -2.2], switch: [12.0, -0.3], front: [0, 4],
};
const WIN = { x0: -7.5, x1: -0.7, y0: 3.1, y1: 8.6 }, DOOR = { z0: -5.6, z1: -2.0, h: 6.6 }, FIRE = { x: 8.3, w: 5.6, d: 1.0 };
export const SNOW_AT = new V3(I.x - 3, 0, I.z + ZB - 8.5);              // the room's snow box, just outside the window
// indoors: lamplight and firelight, the key from the open front (the camera's side) so no wall shades the room
export const INDOOR = { ...EVE, key: '#ffd9ad', ki: 1.35, dir: [-0.5, 1.0, 1.0], fill: '#f0c49a', fi: 0.55, sky: '#7a6a80', skyG: '#3a2618', si: 0.55, leak: '#5a3424', wrap: 0.45, glow: 1.5, lamp: 5,
  post: { ...EVE.post, exposure: 1.0, tint: [1.04, 1.0, 0.95], saturation: 1.1, haze: '#1a2450', hazeStart: 30, hazeEnd: 110, hazeAmount: 0.55, vignette: 0.2, vignetteColor: '#1a0c06', shadowTint: '#2a1830' } };
export const SNOW_SHARED = new V3(I.x, 0, I.z + ZB - 55);                // the shared snowfall's centre while he is indoors

// ---- small helpers ---------------------------------------------------------------------------------------------------
const WALL = '#5d7f8c', WALL_D = '#4b6a78', WOOD = '#8a5a38', WOOD_D = '#6a4026', CREAM = C.cream, BRICK = C.brick;
const card = (pts, paint, o = {}) => makeCard(pts, { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 40, seed: Math.floor(r() * 1e5), ...(o.back === greenBack ? { edgeColor: '#2a5c3e' } : {}), ...o, paint });
// a piece's art on a popup hinge: [pts, paint] (printed by the hinge) or a ready node (an imageCard, a folded body)
const popArt = (art, o) => Array.isArray(art) ? H.popup(art[0], art[1], o) : H.popup(null, null, { ...o, node: art, height: o.height ?? new THREE.Box3().setFromObject(art).max.y });
const pop = (art, lx, lz, o = {}) => { const [x, z] = W(lx, lz); return popArt(art, { yaw: 0, level: true, ...o, x, z, wx: x, wz: z }); };
const popNode = (node, lx, lz, height, o = {}) => pop(node, lx, lz, { height, ...o });
// a flat piece's card: [pts, paint] printed with the card options o, or a ready node as it is
const make = (art, o = {}) => Array.isArray(art) ? card(art[0], art[1], o) : art;
// one print for many copies: copy(name) is another card on the same material (a node art: a clone of it)
const share = (art, o) => { const m = make(art, o), copy = Array.isArray(art) ? () => makeCard(art[0], { materials: m.material, thickness: 0.06 }) : () => m.clone();
  return (name) => { const c = copy(); c.name = name; return c; }; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const plain = (c, k = 0.08) => (P) => { P.gradient(P2.shade(c, k), P2.shade(c, -k), 0.4); P.felt(0.6); P.innerShade(P2.shade(c, -0.55), { alpha: 0.28, blurPx: 8 }); };
const greenBack = (P) => { P.fill('#2e6b45'); P.felt(0.6); P.marks('leaf', { color: '#3f7a52', alpha: 0.8, size: 0.18, density: 0.9 }); };   // folded against the tree, they read as more of it
// a piece drawn hanging below its hook (y -h .. 0): drawn shifted up into its cut box; sink() hangs the card back down
const hungPiece = (draw, o) => P2.drawnPiece((g, ink) => { g.save(); g.translate(0, o.h); draw(g, ink); g.restore(); }, o);
const sink = (m, h) => { m.position.y -= h; return m; };
const wallBack = (P) => { P.fill(WALL); P.felt(0.5); P.innerShade(WALL_D, { alpha: 0.3, blurPx: 4 }); };

// movers: my own hinges and doors on the kit's flap spring, driven on the story clock (one per hinged decoration)
const MOVERS = [];
function mover(apply, size = 0.25) { const m = { s: new FlapSpring({ p: 0, size }), apply, wait: -1, to: 0, size }; MOVERS.push(m); apply(0); return m; }
export function go(m, open = true, delay = 0) { m.to = open ? 1 : 0; m.wait = delay; }
export function setNow(m, p) { m.s.reset(p); m.wait = -1; m.to = p; m.apply(p); }
// a card that hangs from a hook (its outline hangs down from y = 0, or stands up from it with up: true), folded up
// against what it hangs on (its back printed to match) until it swings down into place
function hang(c, parent, x, y, z, { from = -Math.PI + 0.07, yaw = 0, size = 0.22 } = {}) {
  const yg = new THREE.Group(); yg.position.set(x, y, z); yg.rotation.y = yaw; parent.add(yg);
  const piv = new THREE.Group(); yg.add(piv); piv.add(c);
  const m = mover((p) => { piv.rotation.x = from * (1 - p); }, size); m.node = yg; return m;
}

// bulbs: little lit discs just proud of a card, dull paper when the lights are off, twinkling when on
const BULBS = [], _c = new THREE.Color(), _o = new THREE.Object3D(), bulbGeo = new THREE.CircleGeometry(0.12, 10);
function bulbs(parent, list, z = 0.1) {
  const m = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), list.length), cols = [];
  list.forEach(([x, y, c], i) => { _o.position.set(x, y, z); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); cols.push(new THREE.Color(c)); m.setColorAt(i, cols[i]); });
  m.castShadow = false; m.frustumCulled = false; parent.add(m); BULBS.push({ m, cols });
}

// ---- prints ----------------------------------------------------------------------------------------------------------
const planks = (P, { along = 'z', w = 1.1, cols = ['#b07a4a', '#a26d40', '#ba8656', '#9a6338'] } = {}) => { const { box, g } = P;
  P.fill('#7a4b2c'); P.felt(0.5);
  P.draw(() => { let i = 0; for (let u = box.x0 - 0.5; u < box.x1 + 0.5; u += w, i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(u + 0.04, box.y0 - 1, w - 0.08, box.h + 2);
    g.fillStyle = 'rgba(60,30,12,0.55)'; for (let v = box.y0 + ((i * 2.3) % 4); v < box.y1; v += 4.6) g.fillRect(u + 0.04, v, w - 0.08, 0.05); } });
  P.marks('tick', { color: '#5a3018', alpha: 0.25, size: 0.3, density: 0.25, angle: Math.PI / 2, width: 1.4 }); };
function paintFloor(P) {
  planks(P);
  const rug = (cx, cy, rx, ry, cols) => cols.forEach((c, k) => P.layer((g) => D.ell(g, cx, cy, rx - k * 0.35, ry - k * 0.3), c, { lip: 0.6, shadow: 0.7, depth: 0.8 }));
  // the card's x is the room's; its y runs from the front (local z 16) back to the wall: y = 16 - z
  rug(SPOT.rug[0], 16 - SPOT.rug[1] + 0.4, 3.4, 2.0, ['#8e2a24', C.cream, '#b8402e', '#e2b25a', '#8e2a24']);   // the hearth rug, braided rings
  P.layer((g) => { D.rect(g, -7.0, 13.0, 9.6, 6.0, 0.3); }, '#3f5f7c', { lip: 0.6, depth: 0.8 });                       // the middle rug
  P.layer((g) => { D.rect(g, -6.5, 13.5, 8.6, 5.0, 0.2); }, '#c9a96a', { lip: 0.5, depth: 0.6 });
  P.layer((g) => { D.rect(g, -6.0, 14.0, 7.6, 4.0, 0.2); }, '#4a6c8a', { lip: 0.5, depth: 0.6 });
  P.draw((g) => { g.fillStyle = 'rgba(244,234,214,0.8)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const x = -5.3 + i * 0.9, y = 14.5 + j * 1.0; g.beginPath(); g.moveTo(x, y - 0.25); g.lineTo(x + 0.22, y); g.lineTo(x, y + 0.25); g.lineTo(x - 0.22, y); g.fill(); } });
  P.innerShade('#2a140a', { alpha: 0.35, blurPx: 30 });
}
// wallpaper: a muted teal with cream sprigs, a wainscot of wood below, a picture rail above
function paintWall(P, { w, wainscot = 2.4 }) {
  const { box, g } = P;
  P.gradient(P2.shade(WALL, 0.06), P2.shade(WALL, -0.08), 0); P.felt(0.6);
  P.draw(() => { for (let x = box.x0 + 0.6; x < box.x1; x += 1.2) { g.fillStyle = 'rgba(70,100,112,0.55)'; g.fillRect(x - 0.18, wainscot, 0.36, box.y1); } });
  P.draw(() => { g.fillStyle = 'rgba(244,234,214,0.55)'; for (let x = box.x0 + 1.2, i = 0; x < box.x1; x += 1.2, i++) for (let y = wainscot + 0.9 + (i % 2) * 0.8; y < WH - 1.3; y += 1.6) { D.ell(g, x, y, 0.09, 0.09); P2.fillLeaf(g, x, y, 0.28, Math.PI / 2 + 0.6, 0.35); P2.fillLeaf(g, x, y, 0.28, Math.PI / 2 - 0.6, 0.35); } });
  P.layer((g2) => D.rect(g2, box.x0 - 1, 0, box.w + 2, wainscot), WOOD, { lip: 0.8, depth: 1 });
  P.draw(() => { for (let x = box.x0 + 0.4; x < box.x1; x += 1.6) { g.fillStyle = 'rgba(70,36,18,0.45)'; g.fillRect(x, 0.35, 1.2, wainscot - 0.9); g.fillStyle = 'rgba(255,220,170,0.15)'; g.fillRect(x + 0.08, 0.43, 1.04, 0.08); } });
  P.layer((g2) => { D.rect(g2, box.x0 - 1, wainscot - 0.05, box.w + 2, 0.22); D.rect(g2, box.x0 - 1, 0, box.w + 2, 0.32); D.rect(g2, box.x0 - 1, WH - 1.05, box.w + 2, 0.24); }, WOOD_D, { lip: 1, depth: 0.8 });
  P.layer((g2) => D.rect(g2, box.x0 - 1, WH - 0.5, box.w + 2, 0.5), CREAM, { lip: 0.8, depth: 0.8 });           // the ceiling's edge
}
const winHole = () => { const { x0, x1, y0, y1 } = WIN, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, p = [[x0, y0], [x1, y0], [x1, y1 - rx * 0.5]];
  for (let i = 1; i < 16; i++) { const a = (i / 16) * Math.PI; p.push([cx + Math.cos(a) * rx, y1 - rx * 0.5 + Math.sin(a) * rx * 0.5]); } p.push([x0, y1 - rx * 0.5]); return p; };
function paintBackWall(P) {
  paintWall(P, { w: I.w });
  const { x0, x1, y0 } = WIN;
  P.layer((g) => { g.lineWidth = 0.5; P2.tracePath(g, winHole()); g.stroke(); }, '#efe3cc', { lip: 1, depth: 1 });      // the window's moulding
  P.layer((g) => D.rect(g, x0 - 0.7, y0 - 0.55, x1 - x0 + 1.4, 0.4, 0.05), '#efe3cc', { lip: 1, depth: 1.2 });          // the sill
  // a framed picture over the desk: a snowy cabin
  P.layer((g) => D.rect(g, -12.0, 5.6, 2.8, 2.2, 0.06), '#7a4a2a', { lip: 1 });
  P.layer((g) => D.rect(g, -11.78, 5.82, 2.36, 1.76), '#2c3f6a', { lip: 0.5 });
  P.layer((g) => { D.ell(g, -10.6, 5.9, 1.3, 0.45); }, '#e8eef8', { lip: 0.6 });
  P.layer((g) => { D.poly(g, [[-11.1 + 0, 6.3], [-10.1, 6.3], [-10.1, 6.8], [-10.6, 7.25], [-11.1, 6.8]]); }, '#a8623a', { lip: 0.8 });
  P.glow((g) => D.rect(g, -10.75, 6.45, 0.3, 0.3));
}
function paintSideWall(P, { door = false }) {
  paintWall(P, { w: I.d });
  if (!door) return;
  P.layer((g) => { const { z0, z1, h } = DOOR; g.lineWidth = 0.45; g.strokeRect(z0 - 0.2, -1, z1 - z0 + 0.4, h + 1.2); }, '#efe3cc', { lip: 1, depth: 1 });   // the door's frame
  P.layer((g) => { D.rect(g, -0.6, 3.5, 0.6, 0.9, 0.06); }, CREAM, { lip: 1 });                                         // the light switch
  P.layer((g) => { D.rect(g, -0.4, 3.75, 0.2, 0.4, 0.04); }, '#b9a888', { lip: 0.6 });
}

// ---- the room ---------------------------------------------------------------------------------------------------------
export const R = { decor: {}, presents: [], hooks: [], tray: [], lampK: { desk: 1, fire: 1, tree: 0 }, lit: 0, litOn: false, litAt: -99, now: 0, snowK: 0, inside: false };
const LAMP = { desk: 0, fire: 0, tree: 0 }, FLAMES = [];
let clock = null, life = null, flakes = [];

export function build(S) {
  const floorW = I.w + 0.6, floorD = 24, floor = card(P2.shape.rect(floorW, floorD), paintFloor, { pxPerUnit: 26, folds: [] });
  floor.rotation.x = -Math.PI / 2; floor.position.set(I.x, 0.012, I.z + ZB + floorD); floor.castShadow = false; H.scene.add(floor);
  // the three walls: hinged on the floor, folding outward; the window cut through the back, the door through the right
  pop([P2.shape.rect(I.w + 0.5, WH), paintBackWall], 0, ZB, { holes: [winHole()], order: 0, sight: false });
  pop([P2.shape.rect(I.d, WH), (P) => paintSideWall(P, {})], X0, 0, { yaw: Math.PI / 2, order: 0.1, sight: false });
  pop([P2.shape.rect(I.d, WH), (P) => paintSideWall(P, { door: true })], X1, 0, { yaw: -Math.PI / 2, order: 0.1, sight: false,
    holes: [[[DOOR.z0, 0], [DOOR.z1, 0], [DOOR.z1, DOOR.h], [DOOR.z0, DOOR.h]]] });
  buildWindow(); buildOutside(); buildDesk(); buildShelf(); buildSofa(); buildFire(); buildCupboard(); buildDoor(); buildTree(S); buildFront(S);
  // practical lights (a fixed count; story and play vary their power): the desk lamp, the fire, the tree's lights
  LAMP.desk = H.lamp(...lw(-11.9, 4.1, -6.6), 0.55, 9) - 1;
  LAMP.fire = H.lamp(...lw(FIRE.x, 1.6, -5.6), 1.2, 15) - 1;
  LAMP.tree = H.lamp(...lw(SPOT.tree[0], 4.6, -3.8), 0.9, 13) - 1;
  // the room's own snow, just outside the window: its amount follows the story (setNight scales the counts)
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 61, wind: [0.6, 0.2], box: { w: 26 / H.heroHeight, d: 14 / H.heroHeight, h: 13 / H.heroHeight } });
  life.fallers({ count: 1500, cut: 'flake', colors: ['#ffffff', '#f3f6fc', '#dfe7f6'], size: [0.06, 0.11], fall: [0.8, 1.4], sway: 0.25, land: 2.4, day: 0, night: 1 });
  life.fallers({ count: 140, cut: 'flake', colors: ['#ffffff', '#eaf0fb'], size: [0.18, 0.3], fall: [0.45, 0.8], sway: 0.45, tumble: 0.9, land: 4, day: 0, night: 1 });
  life.reset(SNOW_AT); life.setNight(0);
  life.group.traverse((o) => { o.receiveShadow = false; o.castShadow = false; o.material?.emissive?.set('#4a5470'); });   // outside, beyond the wall's shadow and the room's warm bounce: never a dark flake
  S.onStory(() => { life.reset(SNOW_AT); });
}
const lw = (lx, y, lz) => [I.x + lx, y, I.z + lz];

function buildWindow() {
  const { x0, x1, y0, y1 } = WIN, cx = (x0 + x1) / 2, m = 0.18;
  // the sash: a cream frame with six panes cut out (we look through them), on the wall's face
  const outer = winHole().map(([x, y]) => [x - cx, y - y0]);
  const panes = []; const pw = (x1 - x0 - m * 3) / 2, ph = (y1 - y0 - (x1 - x0) * 0.25 - m * 4) / 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const px = -(x1 - x0) / 2 + m + i * (pw + m), py = m + j * (ph + m); panes.push([[px, py], [px + pw, py], [px + pw, py + ph], [px, py + ph]]); }
  const archTop = []; { const rx = (x1 - x0) / 2 - m, by = m * 4 + ph * 3 + m * 0 - 0.02; archTop.push([rx, by]); for (let i = 1; i < 16; i++) { const a = (i / 16) * Math.PI; archTop.push([Math.cos(a) * rx, by + Math.sin(a) * (rx * 0.5 - m * 0.4)]); } archTop.push([-rx, by]); }
  panes.push(archTop);
  const sash = card(outer, (P) => { P.fill('#f1e6d0'); P.felt(0.4); P.innerShade('#8a7050', { alpha: 0.3, blurPx: 4 }); }, { holes: panes, back: (P) => P.fill('#d9ccb4'), folds: [] });
  sash.position.set(I.x + cx, y0, I.z + ZB + 0.1); H.scene.add(sash);
  // red curtains held back either side
  const curtain = (s) => { const pts = P2.fromDrawing((g) => { g.beginPath(); g.moveTo(-0.9, 0); g.quadraticCurveTo(-0.6, 3.2, -0.55, 4.4); g.quadraticCurveTo(-0.9, 5.2, -1.0, 7.2); g.lineTo(0.9, 7.2); g.quadraticCurveTo(0.2, 5.4, 0.35, 4.4); g.quadraticCurveTo(0.9, 3.0, 0.7, 0); g.closePath(); g.fill(); }, { w: 2.2, h: 7.4, name: 'curtain' });
    const c = card(pts, (P) => { const { g } = P; P.fill('#9e2a24'); P.felt(0.6); P.draw(() => { for (let x = -1; x < 1; x += 0.36) { g.fillStyle = 'rgba(60,8,8,0.35)'; g.fillRect(x, 0, 0.12, 7.4); } });
      P.layer((g2) => D.rect(g2, -1, 4.2, 2, 0.32, 0.12), C.gold, { lip: 1 }); P.innerShade('#3a0808', { alpha: 0.35, blurPx: 8 }); }, { back: (P) => P.fill('#7a2020'), folds: [] });
    c.scale.x = s * 0.75; c.position.set(I.x + (s < 0 ? x0 - 0.55 : x1 + 0.55), 2.2, I.z + ZB + 0.3); H.scene.add(c); };
  curtain(1); curtain(-1);
  // the curtain rod
  const rod = card(P2.shape.rect(x1 - x0 + 3.4, 0.24), (P) => { P.fill(WOOD_D); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 2 }); }, { folds: [] });
  rod.position.set(I.x + cx, y1 + 0.35, I.z + ZB + 0.45); H.scene.add(rod);
}

// outside: the yard behind the house, rooftops with lit windows, pines, a far ridge and the sky, layered flats
function buildOutside() {
  const ground = card(P2.shape.rect(140, 60), (P) => { P.gradient('#c9d3e8', '#aab6d3', 0); P.felt(0.4); P.marks('dab', { color: '#eef2f9', alpha: 0.4, size: 1.6, density: 0.25 }); }, { pxPerUnit: 5, effects: 0, folds: [] });
  ground.rotation.x = -Math.PI / 2; ground.position.set(I.x, 0.005, I.z + ZB - 0.2); ground.castShadow = false; H.scene.add(ground);
  const sky = card(P2.shape.rect(170, 70), (P) => { const { g, r: pr } = P; P.gradient('#0c1640', '#2a3a7a', 0); P.felt(0.3);
    P.draw(() => { for (let i = 0; i < 260; i++) { g.fillStyle = pr() < 0.2 ? '#fff2c8' : '#dfe6ff'; D.ell(g, -85 + pr() * 170, 8 + pr() * 62, 0.12 + pr() * 0.16, 0.12 + pr() * 0.16); } });
    P.layer((g) => D.ell(g, -14, 34, 3.2, 3.2), '#f4ecd2', { lip: 0.6, shadow: 0, depth: 2 }); P.layer((g) => { D.ell(g, -15, 34.6, 0.7, 0.6); D.ell(g, -12.8, 33, 0.5, 0.45); }, '#ddd3b4', { lip: 0, shadow: 0 });
    P.glow((g) => { g.fillStyle = '#666'; D.ell(g, -14, 34, 3.2, 3.2); }); }, { pxPerUnit: 7, effects: 1, folds: ['bottom'] });
  sky.position.set(I.x - 4, 0, I.z + ZB - 62); H.scene.add(sky); H.glowing(sky);
  const ridge = (w, h, n, col, seed) => { const rr = P2.rng(seed), pts = [[-w / 2, 0]]; for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w, k = 0.55 + 0.45 * rr(); pts.push([x - w / n * 0.42, h * k * 0.55], [x, h * k], [x + w / n * 0.42, h * k * 0.55]); } pts.push([w / 2, 0]); return pts; };
  const pineRow = (w, h, n, col, snow, seed) => [ridge(w, h, n, col, seed), (P) => { P.gradient(P2.shade(col, 0.06), P2.shade(col, -0.12), 0); P.felt(0.4);
    P.layer((g) => { const rr = P2.rng(seed + 1); for (let i = 0; i < n * 2; i++) { const x = -w / 2 + rr() * w, y = h * (0.15 + rr() * 0.45); D.ell(g, x, y, 0.9, 0.22); } }, snow, { lip: 0.6, depth: 0.8 }); }];
  const far = pineRow(110, 12, 42, '#1f3a4a', '#9fb0d0', 71);
  pop(far, 0, ZB - 46, { res: 0.3, order: 0.5, sight: false });
  // rooftops: gabled snowy roofs with warm lit windows, a chimney or two; two rows
  const roofs = (w, n, seed, hMin, hMax) => { const rr = P2.rng(seed), parts = []; let x = -w / 2;
    while (x < w / 2) { const bw = 5 + rr() * 4, bh = hMin + rr() * (hMax - hMin), rh = 2 + rr() * 1.6; parts.push({ x, bw, bh, rh, chim: rr() < 0.5, lit: [rr() < 0.75, rr() < 0.6, rr() < 0.4] }); x += bw + 0.5 + rr() * 2; }
    const pts = P2.fromDrawing((g) => { for (const p of parts) { D.rect(g, p.x, 0, p.bw, p.bh); D.poly(g, [[p.x - 0.5, p.bh], [p.x + p.bw + 0.5, p.bh], [p.x + p.bw / 2, p.bh + p.rh]]); if (p.chim) D.rect(g, p.x + p.bw * 0.68, p.bh, 0.8, p.rh + 0.3); D.rect(g, p.x - 0.5, 0, p.bw + 2.8, 0.6); } }, { w: w + 12, h: hMax + 5, res: 12, name: 'rooftops' });
    const paint = (P) => { P.fill('#3a3550'); P.felt(0.4);
      P.layer((g) => { for (const p of parts) D.rect(g, p.x, 0, p.bw, p.bh); }, '#6b4a52', { lip: 0.7 });
      P.layer((g) => { for (const p of parts) D.poly(g, [[p.x - 0.5, p.bh], [p.x + p.bw + 0.5, p.bh], [p.x + p.bw / 2, p.bh + p.rh]]); }, '#e8eef8', { lip: 0.8 });
      P.layer((g) => { for (const p of parts) if (p.chim) D.rect(g, p.x + p.bw * 0.68, p.bh, 0.8, p.rh + 0.3); }, BRICK, { lip: 0.7 });
      const wins = (g) => { for (const p of parts) p.lit.forEach((on, k) => { if (on && p.bw > 4 + k * 1.6) D.rect(g, p.x + 0.8 + k * 1.6, p.bh * 0.35, 0.9, 1.1, 0.06); }); };
      P.layer(wins, C.window, { lip: 0, shadow: 0.5 }); P.glow(wins);
      P.layer((g) => D.rect(g, -w / 2 - 2, 0, w + 4, 0.7), '#dfe6f4', { lip: 0.6 }); };
    return [pts, paint]; };
  const mid = roofs(90, 0, 83, 4.5, 6.5), near = roofs(60, 0, 97, 5, 7.5);
  pop(mid, -6, ZB - 36, { res: 0.45, order: 0.6, sight: false }).group.traverse((o) => o.isMesh && H.glowing(o));
  const midPines = pineRow(80, 9, 30, '#2a4a40', '#dfe6f4', 89);
  pop(midPines, 6, ZB - 29, { res: 0.5, order: 0.65, sight: false });
  pop(near, 2, ZB - 22, { res: 0.6, order: 0.7, sight: false }).group.traverse((o) => o.isMesh && H.glowing(o));
  // two hero snowflakes that drift past the glass before the snow sets in
  const flake = P2.fromDrawing((g) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P2.fillLimb(g, 0, 0.5, 0.25 * Math.cos(a), 0.5 + 0.25 * Math.sin(a), 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a), 0.09, 0.07); P2.fillLeaf(g, 0.33 * Math.cos(a), 0.5 + 0.33 * Math.sin(a), 0.16, a + 0.8, 0.4); P2.fillLeaf(g, 0.33 * Math.cos(a), 0.5 + 0.33 * Math.sin(a), 0.16, a - 0.8, 0.4); } D.ell(g, 0, 0.5, 0.12, 0.12); }, { w: 1.2, h: 1.1, name: 'flake' });
  const fm = card(flake, (P) => { P.fill('#ffffff'); P.innerShade('#b8c4e0', { alpha: 0.4, blurPx: 4 }); }, { back: 'mirror', folds: [], pxPerUnit: 60 }).material;
  flakes = [[2.4, -5.6, 0.9], [5.2, -2.4, 0.75]].map(([t0, x, s]) => { const m = makeCard(flake, { materials: fm, thickness: 0.05 }); m.scale.setScalar(s); m.visible = false; m.userData.f = { t0, x }; H.scene.add(m); return m; });
}

// ---- the art: one function per printed piece ------------------------------------------------------------------------
// Each returns a piece's print, at the sizes the build code below gives it: a flat piece as [pts, paint] (standing on
// y = 0, centred in x, facing +z; a hung piece is drawn up from y = 0 and the build sinks it below its hook) or a
// folded body as a node. Where a piece stands, its hinge and its size in world units stay in the build code. To mount
// cut-out art instead (art/BRIEF.md, sheets 09-13), return a node such as imageCard(img, { height }) from the piece's
// function: pop(), make() and share() take either. Folded bodies carry what the build attaches to them: the desk's
// userData.top (monitor, keyboard, lamp, books), the cupboard's front wall (its doors hinge there), a present's top
// (its lid). The tree stays [pts, paint]: its decorations hang on its front plane, at the tiers of F.
export const ART = {
  /** the kneehole desk, w x d x h */
  desk(w, d, h) {
    const knee = [[1.15, 0], [w - 1.15, 0], [w - 1.15, 1.45], [1.15, 1.45]];
    const front = (P) => { P.gradient('#a8703f', '#8a5a34', 0); P.felt(0.5); const { g } = P;
      P.layer((g2) => { D.rect(g2, 0.15, 0.15, 0.9, 1.75, 0.06); D.rect(g2, w - 1.05, 0.15, 0.9, 1.75, 0.06); D.rect(g2, 1.2, 1.5, w - 2.4, 0.38, 0.05); }, '#b98048', { lip: 1 });
      P.draw(() => { g.fillStyle = C.gold; for (const x of [0.6, w - 0.6]) for (const y of [0.6, 1.4]) D.ell(g, x, y, 0.07, 0.07); D.ell(g, w / 2, 1.69, 0.07, 0.07); }); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 6 }); };
    return prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { h, paper: H.paper, seed: 501, holes: { 0: [knee] }, paints: { wall: [front, plain('#8a5a34'), plain('#7a4a2a'), plain('#8a5a34')], roof: plain('#b98048', 0.05) }, print: { pxPerUnit: 40, effects: 1 } });
  },
  /** the desk lamp (1.85 tall), its shade glowing underneath */
  lamp() {
    const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6b5030'); D.rect(g, -0.4, 0, 0.8, 0.14, 0.05); P2.fillLimb(g, 0, 0.1, 0.15, 0.7, 0.05, 1.3, 0.09, 0.07);
      g.fillStyle = ink('#2f6a4a'); D.poly(g, [[-0.55, 1.15], [0.55, 1.15], [0.3, 1.7], [-0.3, 1.7]]); g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.55, 1.15, 1.1, 0.07); }, { w: 1.3, h: 1.85, name: 'desk lamp' });
    return [pts, (P) => { paint(P); P.glow((g) => { g.fillStyle = '#ffffff'; D.rect(g, -0.5, 1.15, 1.0, 0.1); }); }];
  },
  keyboard: () => [P2.shape.rect(1.7, 0.16), (P) => { P.fill('#d9d4c8'); P.marks('panel', { color: '#9a9488', alpha: 0.6, size: 0.12, gap: 0.14 }); }],
  books: () => [P2.fromDrawing((g) => { D.rect(g, -0.5, 0, 0.25, 0.8); D.rect(g, -0.27, 0, 0.24, 0.9); D.rect(g, -0.05, 0, 0.25, 0.72); }, { w: 1.2, h: 1.0, name: 'books' }),
    (P) => { const { g } = P; P.draw(() => { [['#3f6fb0', -0.5, 0.22, 0.8], [C.red, -0.26, 0.2, 0.9], ['#e2b25a', -0.04, 0.24, 0.72]].forEach(([c, x, w2, h2]) => { g.fillStyle = c; g.fillRect(x, 0, w2, h2); g.fillStyle = 'rgba(255,240,210,0.7)'; g.fillRect(x + 0.04, h2 * 0.7, w2 - 0.08, 0.06); }); }); P.innerShade('#1a0c06', { alpha: 0.3, blurPx: 3 }); }],
  stool: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#7a4a2a'); D.rect(g, -0.55, 0, 0.16, 1.15); D.rect(g, 0.39, 0, 0.16, 1.15); D.rect(g, -0.5, 0.45, 1.0, 0.12);
    g.fillStyle = ink(C.red); D.rect(g, -0.75, 1.0, 1.5, 0.3, 0.14); }, { w: 1.7, h: 1.4, name: 'stool' }),
  /** the bookshelf, w x d x h, its front edge at z 0 and its left side at x 0 */
  shelf(w, d, h) {
    const front = (P) => { const { r: pr } = P; P.fill('#5a3420'); P.felt(0.5);
      const rows = [0.5, 2.1, 3.7, 5.3];
      for (const y of rows) { let x = 0.25; P.layer((g2) => { x = 0.25; while (x < w - 0.5) { const bw = 0.2 + pr() * 0.18, bh = 1.0 + pr() * 0.38; g2.fillStyle = ['#3f6fb0', C.red, '#e2b25a', C.green, '#7a4a8a', C.cream][Math.floor(pr() * 6)]; if (pr() < 0.12) { x += 0.4; continue; } D.rect(g2, x, y + 0.12, bw, bh); x += bw + 0.04; } }, C.red, { lip: 0.8, depth: 0.7 }); }
      P.layer((g2) => { for (const y of [...rows, 6.9]) D.rect(g2, -0.2, y, w + 0.4, 0.14); D.rect(g2, -0.2, 0, 0.26, h); D.rect(g2, w - 0.06, 0, 0.26, h); }, '#9a6440', { lip: 1, depth: 1 });
      P.layer((g2) => { D.ell(g2, w - 0.9, 5.75, 0.38, 0.3); }, '#c0703a', { lip: 1 });                                     // a little pot plant
      P.layer((g2) => { for (let i = 0; i < 5; i++) P2.fillLeaf(g2, w - 0.9, 5.95, 0.6, Math.PI / 2 + (i - 2) * 0.4, 0.35); }, C.green, { lip: 0.8 });
      P.innerShade('#1a0c06', { alpha: 0.3, blurPx: 8 }); };
    return prismFold([[0, 0], [w, 0], [w, -d], [0, -d]], { h, paper: H.paper, seed: 511, paints: { wall: [front, plain('#7a4a2a'), plain('#6a3a22'), plain('#7a4a2a')], roof: plain('#9a6440') }, print: { pxPerUnit: 40, effects: 1 } });
  },
  /** the sofa, w across, d deep: { seat (h tall), back: [pts, paint] (2.7 tall), arm(s, h) } */
  sofa(w, d, h) {
    const cushion = (P) => { P.gradient('#b8402e', '#9e2f24', 0); P.felt(0.6); const { g } = P; P.draw(() => { g.fillStyle = 'rgba(60,10,8,0.3)'; for (const x of [-w / 6, w / 6]) g.fillRect(x - 0.04, 0, 0.08, 9); }); P.innerShade('#3a0808', { alpha: 0.35, blurPx: 10 }); };
    const seat = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { h, paper: H.paper, seed: 521, paints: { wall: cushion, roof: (P) => { cushion(P); P.layer((g) => { D.rect(g, -w / 2 + 0.2, 0.2, w / 2 - 0.3, d - 0.4, 0.25); D.rect(g, 0.1, 0.2, w / 2 - 0.3, d - 0.4, 0.25); }, '#c24a36', { lip: 1 }); } }, print: { pxPerUnit: 36, effects: 1 } });
    const back = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#9e2f24'); D.rect(g, -w / 2, 0, w, 2.7, 0.5);
      g.fillStyle = ink('#c24a36'); D.rect(g, -w / 2 + 0.3, 1.0, w / 2 - 0.4, 1.5, 0.4); D.rect(g, 0.1, 1.0, w / 2 - 0.4, 1.5, 0.4);
      g.fillStyle = ink(C.cream); D.rect(g, -w / 2 + 0.6, 1.2, 1.1, 0.9, 0.3); g.fillStyle = ink(C.green); D.rect(g, w / 2 - 1.7, 1.2, 1.1, 0.9, 0.3);
      g.fillStyle = ink(C.red, 'print'); D.poly(g, [[-w / 2 + 1.15, 1.3], [-w / 2 + 1.45, 1.65], [-w / 2 + 1.15, 2.0], [-w / 2 + 0.85, 1.65]]); }, { w: w + 0.2, h: 2.8, name: 'sofa back' });
    const arm = (s, ah) => prismFold([[-0.4, 0], [0.4, 0], [0.4, -d - 0.2], [-0.4, -d - 0.2]], { h: ah, paper: H.paper, seed: 530 + s, paints: { wall: cushion, roof: plain('#b8402e') }, print: { pxPerUnit: 36, effects: 1 } });
    return { seat, back, arm };
  },
  /** the fireplace, w across, d deep, h tall (a wallpapered chimney breast with the brick surround and firebox):
   *  { breast, shelf: the mantel's top, face: its front edge } */
  fireplace(w, d, h) {
    const front = (P) => {
      paintWall(P, { w });
      P.layer((g2) => D.rect(g2, 0.0, 0, w, 3.5), BRICK, { lip: 0.8, depth: 1.2 });
      P.marks('brick', { color: '#4a2214', alpha: 0.5, size: 0.16, region: { x0: 0, x1: w, y0: 0.3, y1: 3.4 } });
      P.layer((g2) => { g2.beginPath(); g2.moveTo(w / 2 - 1.4, 0.3); g2.lineTo(w / 2 - 1.4, 1.6); g2.quadraticCurveTo(w / 2, 3.0, w / 2 + 1.4, 1.6); g2.lineTo(w / 2 + 1.4, 0.3); g2.closePath(); g2.fill(); }, '#2a140e', { lip: 0, shadow: 0, shade: 0 });
      P.layer((g2) => { g2.fillStyle = '#5a3220'; D.rect(g2, w / 2 - 1.0, 0.3, 2.0, 0.32, 0.14); g2.fillStyle = '#6b3d22'; D.rect(g2, w / 2 - 0.7, 0.55, 1.4, 0.3, 0.12); }, '#6b3d22');
      P.layer((g2) => D.rect(g2, -0.2, 0, w + 0.4, 0.32), '#8d93a3', { lip: 1 });
      P.glow((g2) => { g2.fillStyle = '#7a4a20'; g2.beginPath(); g2.ellipse(w / 2, 0.8, 1.2, 0.7, 0, 0, TAU); g2.fill(); }); };
    const breast = prismFold([[0, 0], [w, 0], [w, -d], [0, -d]], { h, paper: H.paper, seed: 541, paints: { wall: [front, wallBack, wallBack, wallBack], roof: plain(CREAM) }, print: { pxPerUnit: 40, effects: 1 } });
    const shelf = [P2.shape.rect(w + 0.6, 0.75), plain('#7a4526', 0.06)];
    const face = [P2.shape.rect(w + 0.6, 0.34), (P) => { P.fill('#8a5030'); P.felt(0.5); P.layer((g) => D.rect(g, -w / 2 - 0.3, 0.06, w + 0.6, 0.06), '#a8683e', { lip: 1, depth: 0.5 }); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 3 }); }];
    return { breast, shelf, face };
  },
  /** one flame, h tall (a glowing card: it flickers) */
  flame(h) {
    const pts = P2.fromDrawing((g) => P2.fillLeaf(g, 0, 0, h, Math.PI / 2, 0.44), { w: h * 0.9, h: h * 1.02, name: 'flame' });
    return makeCard(pts, { paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 60, seed: 5, folds: [], contact: { amount: 0, height: 0.4 }, glow: 1.2,
      paint: (P) => { P.fill('#f07f24'); P.layer((g) => P2.fillLeaf(g, 0, h * 0.05, h * 0.62, Math.PI / 2, 0.4), '#ffd24a', { lip: 0, shadow: 0.5 }); P.glow((g) => P2.fillLeaf(g, 0, 0, h, Math.PI / 2, 0.44)); } });
  },
  /** the clock's face (2.3 across, centred on its axle; the hands are the build's) */
  clock: () => [P2.shape.ngon(24, 1.15), (P) => { const { g } = P; P.fill('#6b3d22'); P.layer((g2) => D.ell(g2, 0, 0, 0.98, 0.98), '#f4ead6', { lip: 0.8, depth: 1 });
    P.draw(() => { for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0, r0 = big ? 0.74 : 0.82; g.fillStyle = '#2b2233'; g.save(); g.translate(Math.sin(a) * r0, Math.cos(a) * r0); g.rotate(-a); g.fillRect(-0.02 * (big ? 1.6 : 1), 0, 0.04 * (big ? 1.6 : 1), big ? 0.13 : 0.06); g.restore(); }
      [['12', 0, 0.55], ['3', 0.56, 0], ['6', 0, -0.56], ['9', -0.56, 0]].forEach(([s, tx, ty]) => printText(g, s, tx, ty, 0.24, '#2b2233', { weight: 'bold' })); }); }],
  /** the cupboard, w x d x h, open on its boxes of decorations: { body, door(s): one leaf, w/2 x h,
   *  centred (s -1 the left leaf, its knob on the right; 1 the right leaf) } */
  cupboard(w, d, h) {
    const inside = (P) => { const { g } = P; P.fill('#55331f'); P.felt(0.4);
      P.layer((g2) => { for (const y of [0.15, 2.2, 4.2]) D.rect(g2, 0, y, w, 0.16); }, '#7a4a2a', { lip: 1 });
      const boxes = [[0.25, 0.31, 1.7, 1.25, '#b98a5a'], [2.05, 0.31, 1.7, 1.45, '#a87a4a'], [0.35, 2.36, 1.5, 1.2, '#b98a5a'], [2.0, 2.36, 1.8, 1.0, C.red], [0.6, 4.36, 2.6, 1.1, '#a87a4a']];
      P.layer((g2) => { for (const [bx, by, bw, bh, c] of boxes) { g2.fillStyle = c; D.rect(g2, bx, by, bw, bh, 0.05); } }, '#b98a5a', { lip: 1, depth: 1 });
      P.layer((g2) => { for (const [bx, by, bw, bh] of boxes) D.rect(g2, bx + 0.15, by + bh * 0.25, bw - 0.3, bh * 0.45, 0.04); }, C.cream, { lip: 0.6, depth: 0.6 });
      P.draw(() => { for (const [bx, by, bw, bh] of boxes) { printText(g, 'CHRISTMAS', bx + bw / 2, by + bh * 0.56, Math.min(0.2, bw * 0.11), '#a3271f', { weight: 'bold' }); printText(g, 'Decorations', bx + bw / 2, by + bh * 0.36, Math.min(0.17, bw * 0.095), '#2b2233', { italic: true }); } });
      P.innerShade('#000000', { alpha: 0.4, blurPx: 10 }); };
    const body = prismFold([[0, 0], [w, 0], [w, -d], [0, -d]], { h, paper: H.paper, seed: 561, paints: { wall: [inside, plain('#7a4a2a'), plain('#6a3a22'), plain('#7a4a2a')], roof: plain('#9a6440') }, print: { pxPerUnit: 44, effects: 1 } });
    const door = (s) => [P2.shape.rect(w / 2, h), (P) => { const { g } = P, x0 = -w / 4; P.gradient('#a8703f', '#8a5a34', 0); P.felt(0.5); P.layer((g2) => { D.rect(g2, x0 + 0.3, 0.4, w / 2 - 0.6, h * 0.42, 0.08); D.rect(g2, x0 + 0.3, h * 0.5, w / 2 - 0.6, h * 0.42, 0.08); }, '#b98048', { lip: 1 });
      P.draw(() => { g.fillStyle = C.gold; D.ell(g, s < 0 ? w / 4 - 0.22 : -w / 4 + 0.22, h * 0.48, 0.1, 0.1); }); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 6 }); }];
    return { body, door };
  },
  /** the wreath (1.5 across), hung from its bow */
  wreath: () => hungPiece((g, ink) => { g.fillStyle = ink(C.green); g.beginPath(); g.arc(0, -0.75, 0.62, 0, TAU); g.arc(0, -0.75, 0.32, 0, TAU, true); g.fill('evenodd');
    g.fillStyle = ink(C.red); D.ell(g, -0.2, -0.22, 0.2, 0.13, 0.5); D.ell(g, 0.2, -0.22, 0.2, 0.13, -0.5); D.ell(g, 0, -0.22, 0.09, 0.09); D.rect(g, -0.06, -0.12, 0.12, 0.12);
    g.fillStyle = ink(C.red, 'print'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; D.ell(g, Math.cos(a) * 0.47, -0.75 + Math.sin(a) * 0.47, 0.06, 0.06); } }, { w: 1.5, h: 1.5, name: 'wreath' }),
  /** the bare fir, cut to F's outline (F: firs.js's fir, its size and tiers) */
  tree: (F) => [F.pts, (P) => { const { r: pr } = P, green = '#2e6b45';
    P.fill(P2.shade(green, -0.25)); P.felt(1);
    P.layer((g) => g.fillRect(-F.tw / 2 - 0.05, -1, F.tw + 0.1, F.tH + 1 + F.th * 0.3), '#6b4226', { lip: 0.6 });
    F.T.forEach((t, k) => { const n = Math.max(3, Math.round(t.hw * 2 / (F.w * 0.2))), sw = t.hw * 2.1 / n, dep = Math.min(sw * 0.3, F.th * 0.14), x0 = -t.hw * 1.05;
      P.layer((g) => { g.beginPath(); g.moveTo(x0, t.yb + dep); for (let i = 0; i < n; i++) g.quadraticCurveTo(x0 + (i + 0.5) * sw, t.yb - dep, x0 + (i + 1) * sw, t.yb + dep); g.lineTo(0, t.top + 0.5); g.closePath(); g.fill(); },
        k % 2 ? P2.mix(green, '#7fae7a', 0.18) : green, { rim: 0.5, lip: 0.7, rimColor: '#9cc49a' });
      P.draw((g) => { for (const [col, m] of [[P2.mix(green, '#dfe9a8', 0.45), 9], [P2.shade(green, -0.4), 7]]) { g.fillStyle = col;
        for (let i = 0; i < m; i++) { const u = (pr() - 0.5) * 1.6, y = t.yb + dep * 1.6 + pr() * (t.yv - t.yb) * 0.7; P2.fillLeaf(g, u * t.hw * (t.top + 0.5 - y) / (t.top + 0.5 - t.yb) * 0.85, y, (t.yv - t.yb) * 0.22, -Math.PI / 2 + u * 0.5, 0.18); } } }); });
    P.innerShade(P2.shade(green, -0.6), { alpha: 0.3, blurPx: 10 }); }],
  /** the tree's red pot (1.2 tall) */
  pot: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#b8402e'); D.poly(g, [[-0.75, 1.05], [0.75, 1.05], [0.6, 0], [-0.6, 0]]); g.fillStyle = ink(C.gold); D.rect(g, -0.82, 0.82, 1.64, 0.26, 0.06); g.fillStyle = ink(C.cream, 'print'); D.ell(g, 0, 0.45, 0.14, 0.14); }, { w: 1.8, h: 1.2, name: 'pot' }),
  /** ornaments, hung from their tops: a gold bell (0.95), a bauble of colour c (0.9), a red bow (0.8) */
  bell: () => hungPiece((g, ink) => { g.fillStyle = ink(C.gold); g.beginPath(); g.moveTo(-0.32, -0.62); g.quadraticCurveTo(-0.3, -0.15, 0, -0.12); g.quadraticCurveTo(0.3, -0.15, 0.32, -0.62); g.closePath(); g.fill(); D.rect(g, -0.36, -0.7, 0.72, 0.12, 0.05);
    g.fillStyle = ink('#b8862a'); D.ell(g, 0, -0.74, 0.08, 0.08); g.fillStyle = ink(C.red); D.ell(g, -0.12, -0.1, 0.13, 0.08, 0.5); D.ell(g, 0.12, -0.1, 0.13, 0.08, -0.5); D.rect(g, -0.04, -0.12, 0.08, 0.12); }, { w: 0.9, h: 0.95, name: 'bell' }),
  bauble: (c) => hungPiece((g, ink) => { g.fillStyle = ink(C.gold); D.rect(g, -0.09, -0.2, 0.18, 0.2); g.fillStyle = ink(c); D.ell(g, 0, -0.5, 0.32, 0.32);
    g.fillStyle = ink(P2.shade(c, 0.3), 'print'); D.rect(g, -0.3, -0.54, 0.6, 0.07); g.fillStyle = ink('#ffffff', 'print'); D.ell(g, -0.12, -0.38, 0.07, 0.05, -0.6); }, { w: 0.8, h: 0.9, name: 'bauble' }),
  bow: () => hungPiece((g, ink) => { g.fillStyle = ink(C.red); D.ell(g, -0.24, -0.16, 0.26, 0.15, 0.4); D.ell(g, 0.24, -0.16, 0.26, 0.15, -0.4); D.poly(g, [[-0.08, -0.2], [-0.26, -0.68], [-0.1, -0.62], [0, -0.2]]); D.poly(g, [[0.08, -0.2], [0.26, -0.66], [0.12, -0.6], [0, -0.2]]);
    g.fillStyle = ink('#a3271f'); D.ell(g, 0, -0.16, 0.1, 0.1); }, { w: 1.1, h: 0.8, name: 'bow' }),
  /** a red ribbon swag w across, hung from y 0 */
  swag(w) {
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = -w / 2 + t * w, sag = 0.55 * Math.abs(Math.sin(t * Math.PI * 3)); pts.push([x, -0.25 - sag]); } for (let i = 24; i >= 0; i--) { const t = i / 24, x = -w / 2 + t * w; pts.push([x, i % 8 === 0 ? 0 : -0.05]); }
    return [pts, (P) => { P.fill(C.red); P.felt(0.5); P.layer((g) => { for (let i = 0; i <= 3; i++) { const x = -w / 2 + i * w / 3; D.ell(g, x - 0.22, -0.18, 0.24, 0.14, 0.5); D.ell(g, x + 0.22, -0.18, 0.24, 0.14, -0.5); } }, '#a3271f', { lip: 1 }); P.innerShade('#3a0808', { alpha: 0.3, blurPx: 4 }); }];
  },
  /** the golden star topper (1.4 across), glowing */
  star() {
    const ray = (q0, q1) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? q0 : q1; return [Math.cos(a) * q, 0.72 + Math.sin(a) * q]; });
    return [P2.fromDrawing((g) => D.poly(g, ray(0.3, 0.7)), { w: 1.6, h: 1.6, name: 'star' }),
      (P) => { P.gradient('#f2cc62', '#d9a03a', 0); P.layer((g) => D.poly(g, ray(0.17, 0.42)), '#ffe08a', { lip: 1 }); P.glow((g) => { g.fillStyle = '#aaa'; D.ell(g, 0, 0.72, 0.45, 0.45); }); }];
  },
  /** a present, w x d x h, colour c with ribbon rb: { box, lid: [pts, paint] (the lid's hinge edge at y 0, lying over
   *  the top toward -y) }; i varies its seed and the toy inside */
  present(c, rb, w, d, h, i) {
    const side = (P) => { P.fill(c); P.felt(0.4); P.layer((g) => D.rect(g, -0.15 + P.box.x0 + P.box.w / 2, -1, 0.3, 9), rb, { lip: 1, depth: 0.7 }); P.innerShade(P2.shade(c, -0.5), { alpha: 0.3, blurPx: 5 }); };
    const inside = (P) => { P.fill('#3a2418'); P.layer((g) => { for (let j = 0; j < 5; j++) D.ell(g, P.box.x0 + 0.2 + j * P.box.w / 5, P.box.y0 + P.box.h / 2 + (j % 2) * 0.1, 0.28, 0.2, j); }, '#f4ead6', { lip: 0.8 }); P.layer((g) => D.ell(g, P.box.x0 + P.box.w / 2, P.box.y0 + P.box.h / 2, 0.24, 0.24), [C.gold, '#3f6fb0', C.red, C.green][i % 4], { lip: 1 }); };
    const box = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { h, paper: H.paper, seed: 580 + i * 5, paints: { wall: side, roof: inside }, print: { pxPerUnit: 50, effects: 1 } });
    const lid = [P2.shape.rect(w + 0.16, d + 0.16).map(([x, y]) => [x, y - 0.08]), (P) => { P.fill(P2.shade(c, 0.12)); P.felt(0.4); P.layer((g) => { D.rect(g, -0.15, -1, 0.3, 9); D.rect(g, -9, (d + 0.16) / 2 - 0.23, 18, 0.3); }, rb, { lip: 1, depth: 0.7 });
      P.layer((g) => { D.ell(g, -0.28, (d + 0.16) / 2 - 0.08, 0.32, 0.18, 0.5); D.ell(g, 0.28, (d + 0.16) / 2 - 0.08, 0.32, 0.18, -0.5); }, rb, { lip: 1 }); }];
    return { box, lid };
  },
  /** a stocking (1.45 long), colour c with a cuff, hung from its loop */
  stocking: (c, cuff) => hungPiece((g, ink) => { g.fillStyle = ink(c); D.rect(g, -0.28, -1.15, 0.56, 1.05, 0.1); D.ell(g, 0.18, -1.08, 0.42, 0.26);
    g.fillStyle = ink(cuff); D.rect(g, -0.36, -0.36, 0.72, 0.36, 0.1); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0, -0.8, 0.1, 0.1); D.rect(g, -0.02, -0.06, 0.04, 0.08); }, { w: 1.3, h: 1.45, name: 'stocking' }),
  basket: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#a5774a'); D.poly(g, [[-0.9, 0.9], [0.9, 0.9], [0.7, 0], [-0.7, 0]]); g.fillStyle = ink('#8a5a34'); D.rect(g, -0.95, 0.8, 1.9, 0.18, 0.08);
    g.fillStyle = ink('#c79254', 'print'); for (let i = 0; i < 4; i++) D.rect(g, -0.7 + i * 0.4, 0.15, 0.2, 0.6); }, { w: 2.2, h: 1.1, name: 'basket' }),
  train: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.red); D.rect(g, -1.1, 0.25, 1.3, 0.8, 0.08); D.rect(g, -0.8, 1.0, 0.7, 0.55, 0.06); g.fillStyle = ink('#3f6fb0'); D.rect(g, 0.25, 0.25, 0.9, 0.6, 0.08); D.rect(g, 0.75, 0.8, 0.22, 0.42, 0.05); D.rect(g, 0.1, 0.35, 0.25, 0.14);
    g.fillStyle = ink('#2b2233'); for (const x of [-0.8, -0.3, 0.45, 0.95]) D.ell(g, x, 0.2, 0.2, 0.2); g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.65, 1.15, 0.4, 0.25); }, { w: 2.6, h: 1.7, name: 'toy train' }),
  footstool: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6a3a22'); D.rect(g, -0.9, 0, 0.2, 0.7); D.rect(g, 0.7, 0, 0.2, 0.7); g.fillStyle = ink('#3f5f7c'); D.rect(g, -1.1, 0.5, 2.2, 0.6, 0.25); g.fillStyle = ink(C.cream, 'print'); for (let i = 0; i < 4; i++) D.ell(g, -0.75 + i * 0.5, 0.8, 0.08, 0.08); }, { w: 2.4, h: 1.2, name: 'footstool' }),
};

// ---- the room's pieces: where each stands, its hinge, its size -----------------------------------------------------
// the desk in the back-left corner: a kneehole desk with the monitor, keyboard and lamp; a stool in front
function buildDesk() {
  const [dx] = SPOT.desk, w = 4.0, d = 1.9, h = 2.0;
  const desk = ART.desk(w, d, h), dh = popNode(desk, dx, ZB + d + 0.05, h, { order: 1, solid: 0 }), top = desk.userData.top;
  // the monitor: a screen that glows a cool white with the date on it, on a little stand
  const mon = new THREE.Group();
  const screen = makeCard(P2.shape.roundedRect(2.3, 1.6, 0.12), { paper: H.paper, thickness: 0.08, edgeWidth: 0.05, pxPerUnit: 80, seed: 503, back: plain('#2b2a33'), glowColor: '#d8e4ff', folds: [],
    paint: (P) => { const { g } = P; P.fill('#2b2a33'); P.layer((g2) => D.rect(g2, -1.02, 0.12, 2.04, 1.36, 0.04), '#14204a', { lip: 0, shadow: 0.4 });
      P.draw(() => { g.fillStyle = '#e8eef8'; D.rect(g, -0.7, 0.32, 1.4, 1.0, 0.03); g.fillStyle = '#c8332b'; D.rect(g, -0.7, 1.08, 1.4, 0.24, 0.03); });
      P.draw(() => { printText(g, 'DECEMBER', 0, 1.2, 0.16, '#fff4dc', { weight: 'bold' }); printText(g, '24', 0, 0.74, 0.5, '#c8332b', { weight: 'bold' }); printText(g, 'Christmas Eve', 0, 0.42, 0.11, '#2b2233', { italic: true });
        g.fillStyle = '#7fb8ff'; D.rect(g, -0.95, 0.18, 0.3, 0.06); D.rect(g, 0.75, 1.3, 0.16, 0.08); });
      P.glow((g2) => { g2.fillStyle = '#3a4566'; D.rect(g2, -1.02, 0.12, 2.04, 1.36, 0.04); g2.fillStyle = '#6a6a6a'; D.rect(g2, -0.7, 0.32, 1.4, 1.0, 0.03); }); } });
  screen.position.y = 0.55; mon.add(screen);
  mon.add(makeCard(P2.shape.rect(0.3, 0.6), { paper: H.paper, thickness: 0.08, pxPerUnit: 40, seed: 504, paint: plain('#3a3946') }));
  mon.children[1].position.z = -0.12;
  H.glowing(mon); R.screen = screen;
  H.popup(null, null, { node: mon, height: 2.2, parent: top, x: 0.1, z: -0.35, yaw: 0, order: 1.2 });
  H.popup(null, null, { node: make(ART.keyboard(), { pxPerUnit: 60 }), height: 0.2, parent: top, x: 0.1, z: 0.55, yaw: 0, order: 1.25 });
  H.glowing(popArt(ART.lamp(), { parent: top, x: -1.45, z: -0.3, yaw: 0.25, order: 1.3, cross: 'half' }).group);
  H.popup(null, null, { node: make(ART.books()), height: 0.9, parent: top, x: 1.5, z: -0.35, yaw: -0.2, order: 1.35 });
  pop(ART.stool(), SPOT.desk[0], SPOT.desk[1] + 0.1, { cross: true, yaw: 0.6, order: 1.1 });   // the stool he sits on
  R.desk = dh; H.walk.solid(...W(dx, ZB + 0.9), 1.2);
}

function buildShelf() {
  const w = 4.2, d = 1.1, h = 7.0;
  popNode(ART.shelf(w, d, h), X0 + d + 0.05, -0.2, h, { yaw: Math.PI / 2, order: 1, solid: 0 });
  H.walk.solid(...W(X0 + 0.6, -0.2), 2.3);
}

function buildSofa() {
  const [sx] = SPOT.sofa, w = 6.4, d = 2.1, h = 1.15, armH = 1.8, back = ZB + 0.25, sofa = ART.sofa(w, d, h);
  popNode(sofa.seat, sx, back + d + 0.05, h, { order: 1 });
  pop(sofa.back, sx, back, { order: 0.9 });
  for (const s of [-1, 1]) popNode(sofa.arm(s, armH), sx + s * (w / 2 + 0.35), back + d + 0.25, armH, { order: 1.05 });
  for (const dx of [-1.8, 1.8]) H.walk.solid(...W(sx + dx, back + 0.3), 0.9);
}

// the fireplace: a chimney breast, a brick surround with the firebox, a mantel shelf, the fire and the clock above it
function buildFire() {
  const { x, w, d } = FIRE, fp = ART.fireplace(w, d, WH);
  const fh = popNode(fp.breast, x, ZB + d + 0.04, WH, { order: 0.2, sight: false });
  H.glowing(fh.group);
  H.walk.solid(...W(x, ZB + 0.4), 3.0);
  const zf = ZB + d + 0.06;
  // the mantel shelf: a wooden ledge standing proud of the breast
  const mantel = make(fp.shelf, { folds: [] }); mantel.rotation.x = -Math.PI / 2; mantel.position.set(...lw(x, 3.55, zf - 0.02)); H.scene.add(mantel);
  const mface = make(fp.face, { folds: [] });
  mface.position.set(...lw(x, 3.22, zf + 0.74)); H.scene.add(mface); R.mantelY = 3.22; R.mantelZ = zf + 0.78;
  // the fire: three flames in the firebox, flickering
  for (const [ddx, h, ddz] of [[-0.5, 1.0, 0.1], [0.05, 1.45, 0.18], [0.55, 0.95, 0.26]]) { const m = ART.flame(h); m.position.set(...lw(x + ddx, 0.55, zf + ddz)); H.scene.add(m); FLAMES.push(m); }
  // the clock over the mantel: a printed face and three hands on one axle (they turn, nothing else moves)
  const cg = new THREE.Group(); cg.position.set(...lw(x, 7.1, zf + 0.06)); cg.add(make(ART.clock(), { folds: [], pxPerUnit: 90 })); H.scene.add(cg);
  const hand = (len, wid, col, seed) => { const pts = P2.fromDrawing((g) => { g.translate(0, 0.3); D.rect(g, -wid / 2, -0.16, wid, len + 0.16, wid / 2); D.ell(g, 0, 0, wid * 1.1, wid * 1.1); }, { w: wid * 3 + 0.2, h: len + 0.5, name: 'hand' });
    const piv = new THREE.Group(); piv.add(sink(card(pts, (P) => { P.fill(col); P.innerShade('#000000', { alpha: 0.25, blurPx: 2 }); }, { folds: [], pxPerUnit: 90, thickness: 0.04, edgeWidth: 0.02, seed }), 0.3)); cg.add(piv); return piv; };
  clock = { hour: hand(0.5, 0.12, '#2b2233', 551), min: hand(0.78, 0.08, '#2b2233', 552), sec: hand(0.85, 0.04, C.red, 553) };
  clock.hour.position.z = 0.08; clock.min.position.z = 0.15; clock.sec.position.z = 0.22;
  const cap = card(P2.shape.ngon(10, 0.09), (P) => P.fill(C.gold), { folds: [], thickness: 0.04 }); cap.position.z = 0.27; cg.add(cap);
  R.clockAt = lw(x, 7.1, zf + 0.3);
}

// the cupboard by the front of the right wall: two doors that swing open on the boxes of decorations inside
function buildCupboard() {
  const w = 4.0, d = 1.4, h = 6.2, [, cz] = SPOT.cupboard, cb = ART.cupboard(w, d, h);
  const ch = popNode(cb.body, X1 - d - 0.05, cz, h, { yaw: -Math.PI / 2, order: 1, solid: 0 });
  H.walk.solid(...W(X1 - 0.7, cz), 2.2);
  // the doors, hinged on the cabinet's outer edges, in the cabinet's own frame (its front wall at local z 0, centred in x)
  const front = ch.pivot.children[0];
  R.cupDoors = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s / 2 * w, 0, 0.06); front.add(piv);
    const c = make(cb.door(s), { folds: [], back: plain('#7a4a2a') }); c.position.x = s < 0 ? w / 4 : -w / 4; piv.add(c);   // the leaf spans out from its hinge
    return mover((p) => { piv.rotation.y = s * 1.9 * p; }, 0.4); });
}

// the door out (right wall), a wreath swings onto it; outside it, a strip of the snowy night
function buildDoor() {
  const { z0, z1, h } = DOOR, wd = z1 - z0;
  const NW = wd + 3, night = card(P2.shape.rect(NW, h + 2), (P) => { const { g, r: pr } = P; P.gradient('#22346c', '#4a5c9a', 0); P.felt(0.4);
    P.draw(() => { for (let i = 0; i < 40; i++) { g.fillStyle = pr() < 0.3 ? '#fff2c8' : '#dfe6ff'; D.ell(g, (pr() - 0.5) * NW, 2.5 + pr() * (h - 1.5), 0.05, 0.05); } });
    P.layer((g2) => { for (const [x, s] of [[-1.6, 1], [1.4, 1.3], [2.6, 0.8]]) D.poly(g2, [[x - 0.9 * s, 1.0], [x, 1.0 + 3.2 * s], [x + 0.9 * s, 1.0]]); }, '#2a4a40', { lip: 0.6 });
    P.layer((g2) => D.rect(g2, -NW / 2, 0, NW, 1.4), '#dfe6f4', { lip: 0.8 });
    P.glow((g2) => { g2.fillStyle = '#3a3a3a'; D.rect(g2, -NW / 2, 0, NW, h + 2); }); }, { folds: [], pxPerUnit: 20, glowColor: '#9fb4ff' });
  H.glowing(night);
  night.rotation.y = -Math.PI / 2; night.position.set(...lw(X1 + 1.5, 0, (z0 + z1) / 2)); H.scene.add(night);
  const piv = new THREE.Group(); piv.position.set(...lw(X1 - 0.08, 0, z0)); piv.rotation.y = -Math.PI / 2; H.scene.add(piv);
  const door = card(P2.shape.rect(wd + 0.3, h + 0.4).map(([x, y]) => [x + wd / 2 + 0.1, y]), (P) => { const { g } = P; P.gradient('#7a3a24', '#5e2a1a', 0); P.felt(0.5);
    P.layer((g2) => { D.rect(g2, 0.35, 0.5, wd - 0.8, h * 0.4, 0.1); D.rect(g2, 0.35, h * 0.52, wd - 0.8, h * 0.4, 0.1); }, '#8a4630', { lip: 1 });
    P.draw(() => { g.fillStyle = C.gold; D.ell(g, wd - 0.45, h * 0.47, 0.12, 0.12); }); P.innerShade('#1a0806', { alpha: 0.35, blurPx: 8 }); }, { folds: [], back: plain('#5e2a1a') });
  piv.add(door);
  R.door = mover((p) => { piv.rotation.y = -Math.PI / 2 - 1.3 * p; }, 0.5);
  R.doorCard = door;
  // the wreath, hung on the door's room side
  const wreath = sink(make(ART.wreath(), { back: (P) => { P.gradient('#7a3a24', '#5e2a1a', 0); }, folds: [] }), 1.5);
  R.decor.wreath = [hang(wreath, door, wd / 2, h * 0.82, 0.12)];
}

// the tree: a fir in a pot (T: its depth behind, the front free for the decorations), carried in and set by the window
let F = null, treeMat = null;
function buildTree(S) {
  F = fir(P2.rng(77), { w: 4.4, h: 6.9, tiers: 5 });
  const [pts, paint] = ART.tree(F);
  treeMat = H.printed(pts, paint, { cross: true });
  const [tx, tz] = SPOT.tree;
  const th = R.tree = S.keepFlat(pop([pts, null], tx, tz, { materials: treeMat, cross: 'half', yaw: -0.18, order: 2, solid: 1.4 }));
  R.pot = S.keepFlat(pop(ART.pot(), tx + 0.12, tz + 0.55, { yaw: -0.18, order: 2.1 }));
  const A = th.pivot.children[0].children[0];                                            // the tree's front plane
  // the decorations, every one on its own hook, folded up against the tree (their backs printed green)
  const tierSpot = (k, u, f = 0.55) => { const t = F.T[k], y = t.yb + (t.yv - t.yb) * f, a = t.hw * (t.top + 0.5 - y) / (t.top + 0.5 - t.yb) * 0.82; return [u * a, y]; };
  const z = 0.32, onTree = { back: greenBack, folds: [], pxPerUnit: 70 };
  const bell = share(ART.bell(), onTree);
  R.decor.bells = [[1, -0.62], [2, 0.7], [3, -0.4]].map(([k, u]) => { const [x, y] = tierSpot(k, u, 0.42); return hang(sink(bell('bell'), 0.95), A, x, y, z); });
  R.baubles = [C.red, '#3f6fb0', C.cream, '#7a4a8a', C.gold].map((c) => share(ART.bauble(c), onTree));
  const bSpots = [[0, -0.15], [0, 0.45], [0, 0.85], [1, -0.85], [1, 0.25], [2, -0.2], [3, 0.5], [4, -0.3], [2, -0.8]];
  R.decor.baubles = bSpots.map(([k, u], i) => { const [x, y] = tierSpot(k, u, 0.3 + (i % 2) * 0.12); return hang(sink(R.baubles[i % 5]('bauble'), 0.9), A, x, y, z + 0.04 * (i % 2)); });
  // red ribbons: bows on the tree, and a swag over the window
  const bow = share(ART.bow(), onTree);
  R.decor.ribbons = [[0, 0.62], [1, -0.4], [2, 0.35], [3, -0.85]].map(([k, u]) => { const [x, y] = tierSpot(k, u, 0.72); return hang(sink(bow('bow'), 0.8), A, x, y, z + 0.06); });
  { const swag = make(ART.swag(WIN.x1 - WIN.x0 + 1.6), { back: wallBack, folds: [] });
    const g = new THREE.Group(); g.position.set(...lw((WIN.x0 + WIN.x1) / 2, 0, ZB + 0.62)); H.scene.add(g);
    R.decor.ribbons.push(hang(swag, g, 0, WIN.y1 + 0.45, 0)); }
  // fairy lights: three strings swagged across the tree, their bulbs dull until the lights come on
  R.decor.lights = [[1, 0.5], [2, 0.5], [3, 0.55]].map(([k, f], i) => { const t = F.T[k], y = t.yb + (t.yv - t.yb) * f, a = t.hw * (t.top + 0.5 - y) / (t.top + 0.5 - t.yb) * 0.88, s = i % 2 ? 1 : -1, pts = [], top = [];
    for (let j = 0; j <= 20; j++) { const u = j / 20, x = -a + 2 * a * u, sag = (0.32 + 0.12 * k) * Math.sin(u * Math.PI); pts.push([x, -sag - 0.1 + s * 0.12 * (u - 0.5)]); top.push([x, -sag + 0.02 + s * 0.12 * (u - 0.5)]); }
    const outline = [...pts, ...top.reverse()];
    const str = card(outline.map(([x, yy]) => [x, yy + 0.06]), (P) => { P.fill('#1e3a2a'); }, { back: greenBack, folds: [], pxPerUnit: 50, edgeWidth: 0.02, thickness: 0.05 });
    const list = []; for (let j = 1; j < 20; j += 2) { const [x, yy] = pts[j]; list.push([x, yy + 0.08, LIGHTS[(j + i * 3) % LIGHTS.length]]); }
    bulbs(str, list, 0.05);
    return hang(str, A, 0, y, z + 0.1 + i * 0.03); });
  // the golden star on top, folded down over the top tier until it flips up
  const starCard = make(ART.star(), onTree);
  H.glowing(starCard);
  R.decor.star = [hang(starCard, A, 0, F.h - 0.35, 0.12, { from: -Math.PI + 0.07 })];
  // hooks for the play (bare spots where a dragged ornament can hang)
  R.hooks = [[0, 0.55, 0.62], [1, 0.75, 0.6], [1, -0.3, 0.32], [2, 0.75, 0.42], [3, 0.1, 0.32], [4, 0.6, 0.4], [0, -0.75, 0.6]].map(([k, u, f]) => { const [x, y] = tierSpot(k, u, f); return { x, y, z: z + 0.08, used: false }; });
  R.treeA = A;
  // the presents: little boxes that rise beneath the tree, each with a lid that folds open (play)
  const gift = (c, rb, w, d, h, lx, lz, yaw, i) => {
    const art = ART.present(c, rb, w, d, h, i), box = art.box;
    const gh = S.keepFlat(popNode(box, lx, lz, h, { yaw, order: 3 + i * 0.1 }));
    // the lid: hinged on the box's back top edge, lying shut over the top; it flips back to open
    const lid = make(art.lid, { back: (P) => P.fill(P2.shade(c, -0.2)), folds: [], pxPerUnit: 50 });
    const piv = new THREE.Group(); piv.position.set(0, h + 0.04, -d); box.add(piv); piv.add(lid);
    const lm = mover((p) => { piv.rotation.x = Math.PI / 2 - 1.95 * p; }, 0.3);
    R.presents.push({ h: gh, lid: lm, box, at: [lx, lz], open: false });
  };
  const [gx, gz] = SPOT.tree;
  gift(C.red, C.gold, 1.4, 1.1, 1.0, gx - 1.9, gz + 1.3, 0.25, 0);
  gift('#3f6fb0', C.cream, 1.1, 1.0, 0.8, gx - 0.6, gz + 1.9, -0.1, 1);
  gift(C.gold, C.red, 1.2, 1.0, 1.2, gx + 1.0, gz + 1.6, -0.3, 2);
  gift(C.green, C.red, 0.9, 0.9, 0.7, gx + 2.1, gz + 1.0, -0.5, 3);
  // stockings on the mantel: lying on the shelf, they flop over its edge and hang
  R.decor.stockings = [[C.red, C.cream, -1.6], [C.green, C.cream, 0], ['#f4ead6', C.red, 1.6]].map(([c, cuff, dx]) => {
    const sc = sink(make(ART.stocking(c, cuff), { back: plain('#7a4526', 0.04), folds: [], pxPerUnit: 60 }), 1.45); const g = new THREE.Group(); g.position.set(...lw(FIRE.x + dx, R.mantelY + 0.1, R.mantelZ)); H.scene.add(g);
    return hang(sc, g, 0, 0, 0, { from: Math.PI / 2 - 0.06 }); });
}
/** The tree as he carries it: the same print on a cross, a little smaller (the boy holds it at his side). */
let carried = null;
export function carriedTree() {
  if (carried) return carried;
  const g = carried = crossCard(F.pts, { materials: treeMat, thickness: 0.08, halves: 'back', second: { scale: 0.8 } }); g.scale.setScalar(0.62); g.rotation.z = -0.06;
  const pot = make(ART.pot(), { folds: [] }); pot.position.set(0, -0.45, 0.4); pot.name = 'pot'; g.add(pot);
  g.traverse((o) => { if (o.isMesh) o.name ||= 'carried tree'; });
  return g;
}

// the apron in front of the set: a footstool, a toy train and the basket of spare ornaments (play)
function buildFront(S) {
  R.basket = pop(ART.basket(), SPOT.basket[0], SPOT.basket[1], { yaw: -0.2, order: 4 });
  pop(ART.train(), -5.5, 1.6, { yaw: 0.35, order: 4 });
  pop(ART.footstool(), SPOT.stool[0], SPOT.stool[1] - 0.25, { yaw: 0.45, order: 4 });
  // spare ornaments for the play, resting in the basket (play/house.js drags them onto hooks)
  R.tray = R.baubles.concat(R.baubles.slice(0, 2)).map((copy, i) => { const m = copy('spare bauble');
    const g = new THREE.Group(); g.add(m); g.visible = false; H.scene.add(g); return { g, home: lw(SPOT.basket[0] - 0.75 + i * 0.25, 0.45 + (i % 2) * 0.12, SPOT.basket[1] - 0.25 - (i % 2) * 0.12), hook: -1 }; });   // in the basket, behind its front
}

// ---- state: what the story and the play ask for --------------------------------------------------------------------------
const ALL = () => Object.values(R.decor).flat();
/** He is in the room (true) or out in the village (false): the room's light, its snow and the shared snow's centre. */
export function setIndoor(S, on) { R.inside = on; S.snowAt = on ? SNOW_SHARED : null; H.mixMood(on ? INDOOR : 'eve'); }
/** Story start: the bare room (decorations folded, the tree and presents flat, the lights off, doors shut). */
export function bare() {
  for (const m of MOVERS) setNow(m, 0);
  R.lampK = { desk: 1, fire: 1, tree: 0 }; R.litOn = false; R.snowK = 0; for (const p of R.presents) p.open = false;
  for (const o of R.tray) { o.g.visible = false; o.hook = -1; } for (const h of R.hooks) h.used = false;
}
/** Everything in place (exploration; a jump past the decorating). */
export function full() {
  for (const m of MOVERS) setNow(m, 0);
  for (const m of ALL()) setNow(m, 1);
  for (const h of [R.tree, R.pot, ...R.presents.map((p) => p.h)]) h.reset(1);
  R.lampK = { desk: 1, fire: 1, tree: 1 }; R.litOn = true; R.litAt = -99; R.snowK = 0.8; for (const p of R.presents) p.open = false;
}
/** The tree's fairy lights on or off: on, a dim flicker first, then the full glow. */
export function lightsOn(on) { R.litOn = on; R.litAt = R.now; }
/** Swing in one kind of decoration (bells, baubles, ribbons, lights, stockings, wreath, star), staggered. */
export function decorate(kind, delay = 0, gap = 0.12) { (R.decor[kind] || []).forEach((m, i) => go(m, true, delay + i * gap)); }

/** The clock: seconds before midnight shown at story time t (fast early, real seconds over the last six). */
export function clockLeft(t) { const rr = MIDNIGHT - t; return rr <= 6 ? rr : rr + 1.4966 * (rr - 6) ** 2; }
function setClock(tod, tick) {
  const s = tick ? Math.floor(tod) + sm(0, 0.14, tod % 1) : tod;
  clock.sec.rotation.z = -(s / 60 % 1) * TAU; clock.min.rotation.z = -(tod / 3600 % 1) * TAU; clock.hour.rotation.z = -(tod / 43200 % 1) * TAU;
}

// ---- every step ------------------------------------------------------------------------------------------------------
export function update(t, dt, S) {
  R.now = t; const lu = t - R.litAt;
  R.lit = !R.litOn ? 0 : lu < 0.6 ? 0.22 * sm(0, 0.1, lu) * (0.75 + 0.25 * Math.sin(lu * 47)) : 0.22 + 0.78 * sm(0.8, 1.9, lu);
  for (const m of MOVERS) {
    if (m.wait >= 0) { m.wait -= dt; if (m.wait < 0) { m.s.set(m.to); H.recordFlap({ size: m.size, up: !!m.to, key: 'room' + MOVERS.indexOf(m) }); } }
    m.apply(m.s.step(dt));
  }
  const flick = 0.82 + 0.18 * Math.sin(t * 11) * Math.sin(t * 7.3 + 1) + 0.1 * Math.sin(t * 23);
  FLAMES.forEach((f, i) => { f.rotation.z = 0.16 * Math.sin(t * (6 + i * 1.7) + i * 2); f.userData.setGlow(1.3 * flick); });
  // the clock: the story's countdown, or the time of day once the story is over
  if (S.mode === 'story') { const left = clockLeft(t); setClock(86400 - left, left < 12); }
  else { const d = new Date(); setClock(d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000, true); }
  // lamps: the fire flickers; the desk lamp; the tree's glow when its lights are on (fixed count, power varied)
  const L = H.lampLights, set = (k, v) => { const l = L[LAMP[k]]; if (l) l.intensity = 5 * l.userData.k * v; };
  set('fire', R.lampK.fire * flick); set('desk', R.lampK.desk); set('tree', R.lit * (0.9 + 0.1 * Math.sin(t * 3.1)));
  for (const { m, cols } of BULBS) { cols.forEach((c, i) => m.setColorAt(i, _c.copy(c).multiplyScalar(0.22 + R.lit * (1.0 + 1.6 * Math.max(0, Math.sin(t * (1.3 + (i % 5) * 0.35) + i * 2.4)) ** 2)))); m.instanceColor.needsUpdate = true; }
  // the room's snow outside the window, and the two first flakes
  if (S.mode === 'story' && R.snowCurve) R.snowK = R.snowCurve(t);
  life.group.visible = R.inside; life.setNight(R.snowK); if (R.inside) life.update(dt, SNOW_AT);
  for (const f of flakes) { const { t0, x } = f.userData.f, u = t - t0; f.visible = R.inside && S.mode === 'story' && u > 0 && u < 7;
    if (f.visible) f.position.set(...lw(x + 0.7 * Math.sin(u * 1.1) + u * 0.25, 9.6 - u * 1.05, ZB - 0.9 - u * 0.05)), f.rotation.set(0.3 * Math.sin(u), u * 0.6, u * 0.5); }
}
