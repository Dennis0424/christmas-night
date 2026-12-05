// The house's room: a pop-up room set at INTERIOR (parts/map.js), a plank floor and three walls open toward the camera
// like a theatre set. Desk and glowing monitor, desk lamp, bookshelf, sofa under a big window, a fireplace with a
// flickering fire and a clock over the mantel that strikes midnight at MIDNIGHT, a cupboard of decoration boxes, the
// door. Beyond the window: a snowy yard, rooftops with lit windows, pines and the night sky as backdrop flats, with
// the room's own snow falling between the glass and the flats. The tree and every decoration start folded and swing
// or rise in on their cues (story/ch1.js, play/house.js); nothing scales or fades.
// Local coordinates: x across (-13 .. 13), z toward the camera (back wall -8, open front 8); world = INTERIOR + local.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, imageCard, FlapSpring } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, THREE, TAU, EVE } from './common.js';
import { INTERIOR as I } from './map.js';
import { LIGHTS } from './lights.js';
import { printText, outline, twin, cutout } from './boy.js';
import { MIDNIGHT } from '../story/timeline.js';

const r = P2.rng(4242), V3 = THREE.Vector3;
export const WH = 11, X0 = -I.w / 2, X1 = I.w / 2, ZB = -I.d / 2;
export const W = (lx, lz) => [I.x + lx, I.z + lz];                     // local -> world (x, z)
export const SPOT = {
  desk: [-10.5, -4.45], sofa: [-4.1, -6.45], tree: [2.9, -5.7], fire: [8.3, -7.0], rug: [7.6, -3.4], door: [11.7, -3.8], stool: [6.6, -2.7],
  cupboard: [10.3, 3.6], basket: [-0.7, -3.5], trim: [0.1, -2.2], switch: [12.0, -0.3], front: [0, 4],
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
// one print for many copies: copy(name) is another card on the same material (a node art: its twin)
const share = (art, o) => { const m = make(art, o), copy = Array.isArray(art) ? () => makeCard(art[0], { materials: m.material, thickness: 0.06 }) : () => twin(m);
  return (name) => { const c = copy(); c.name = name; return c; }; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const plain = (c, k = 0.08) => (P) => { P.gradient(P2.shade(c, k), P2.shade(c, -k), 0.4); P.felt(0.6); P.innerShade(P2.shade(c, -0.55), { alpha: 0.28, blurPx: 8 }); };
const greenBack = (P) => { P.fill('#2e6b45'); P.felt(0.6); P.marks('leaf', { color: '#3f7a52', alpha: 0.8, size: 0.18, density: 0.9 }); };   // folded against the tree, they read as more of it
// sink(): a card hung below its hook (it stands on y = 0, so it goes down by its height)
const sink = (m, h) => { m.position.y -= h; return m; };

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
  LAMP.desk = H.lamp(...lw(-12.0, 3.4, -6.4), 0.55, 9) - 1;
  LAMP.fire = H.lamp(...lw(FIRE.x, 1.6, ZB + 1.4), 1.2, 15) - 1;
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

// ---- the art: the cut-outs of sheets 09-13 (art/BRIEF.md), cut by extract_cutouts.py; one function per piece -----------
// Each returns a piece's card at the height the build code gives it (an imageCard: standing on y = 0, centred in x,
// facing +z, never stretched; a hung piece is sunk below its hook by the build). Where a piece stands, its hinge and its
// size stay in the build code below. The toys on the apron are not on a sheet: they stay printed here.
const IMG = {};
await Promise.all(Object.entries({
  '09-room-furniture': ['desk', 'chair', 'lamp', 'bookshelf', 'sofa', 'side-table'],
  '10-room-fireplace': ['fireplace', 'flames', 'logs', 'clock', 'cupboard-closed', 'cupboard-open'],
  '11-trees': ['fir-bare'],
  '12-decorations': ['bauble-red', 'bauble-gold', 'bauble-blue', 'bauble-green', 'bauble-cream', 'bell', 'bow', 'star', 'garland', 'stocking-red', 'stocking-green', 'wreath', 'mistletoe'],
  '13-presents': ['present-red', 'present-blue', 'present-gold', 'present-green'],
}).flatMap(([dir, names]) => names.map((n) => cutout(`${dir}/${n}`).then((i) => { IMG[n] = i; }))));
const cut = (img, height, o = {}) => imageCard(img, { height, paper: H.paper, rim: 0, back: 'mirror', ...o });
const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
const crop = (img, x0, y0, x1, y1) => sheet(x1 - x0, y1 - y0, (g) => g.drawImage(img, -x0, -y0));
const solid = (col) => sheet(4, 4, (g) => { g.fillStyle = col; g.fillRect(0, 0, 4, 4); });   // a plain back, cut to the piece's outline
const GREEN = solid('#2e6b45'), WALLPAPER = solid(WALL), WOODEN = solid('#7a4a2a'), DOORWOOD = solid('#5e2a1a');
// a glow mask: the art's light pixels between heights f0 and f1 (fractions from the top), white
const litRows = (img, f0, f1) => sheet(img.width, img.height, (g) => { g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, img.width, img.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const y = i / 4 / img.width, on = y > f0 * img.height && y < f1 * img.height && p[i] > 235 && p[i + 1] > 215 && p[i + 2] > 170; p[i] = p[i + 1] = p[i + 2] = on ? 255 : 0; p[i + 3] = 255; }
  g.putImageData(d, 0, 0); });
export const ART = {
  /** the desk with its monitor and keyboard (the screen's lit page is the build's, over the art's) */
  desk: (h) => cut(IMG.desk, h),
  /** the monitor's lit page, w x h: the date */
  screen: (w, h) => [P2.shape.roundedRect(w, h, 0.05), (P) => { const { g } = P; P.fill('#14204a');
    P.draw(() => { g.fillStyle = '#e8eef8'; D.rect(g, -0.42, 0.08, 0.84, h - 0.16, 0.03); g.fillStyle = '#c8332b'; D.rect(g, -0.42, h - 0.3, 0.84, 0.22, 0.03); });
    P.draw(() => { printText(g, 'DECEMBER', 0, h - 0.19, 0.12, '#fff4dc', { weight: 'bold' }); printText(g, '24', 0, h * 0.42, 0.32, '#c8332b', { weight: 'bold' }); printText(g, 'Christmas Eve', 0, 0.16, 0.075, '#2b2233', { italic: true });
      g.fillStyle = '#7fb8ff'; D.rect(g, -w / 2 + 0.08, 0.06, 0.24, 0.05); D.rect(g, w / 2 - 0.2, h - 0.12, 0.12, 0.06); });
    P.glow((g2) => { g2.fillStyle = '#3a4566'; D.rect(g2, -w / 2, 0, w, h); g2.fillStyle = '#6a6a6a'; D.rect(g2, -0.42, 0.08, 0.84, h - 0.16, 0.03); }); }],
  chair: (h) => cut(IMG.chair, h),
  /** the desk lamp, the underside of its shade lit */
  lamp: (h) => cut(IMG.lamp, h, { glow: litRows(IMG.lamp, 0.33, 0.43), glowColor: '#ffd9a0', glowIntensity: 1 }),
  bookshelf: (h) => cut(IMG.bookshelf, h),
  sofa: (h) => cut(IMG.sofa, h),
  sideTable: (h) => cut(IMG['side-table'], h),
  /** the fireplace: its stone surround, the mantel with its candles and holly */
  fireplace: (h) => cut(IMG.fireplace, h),
  logs: (h) => cut(IMG.logs, h, { contact: 0 }),
  /** the fire (it flickers: its colours glow) */
  flames: (h) => cut(IMG.flames, h, { glow: IMG.flames, glowColor: '#ffb04a', glowIntensity: 1.2, contact: 0 }),
  /** the clock (the hands are the build's) */
  clock: (h) => cut(IMG.clock, h),
  /** the cupboard, h tall: { body (open on its boxes), door(s): one leaf (s -1 the left), s: px to world, layout px } */
  cupboard(h) {
    const open = IMG['cupboard-open'], shut = IMG['cupboard-closed'], s = h / open.height;
    // the open art is the shut one 53 px to the right with its leaves swung out: the body is the open art between its
    // leaves; each leaf is the shut art's panel, laid over the body where it was drawn
    const body = cut(crop(open, 82, 0, 455, open.height), h), y0 = 131, y1 = 395, mid = 215;
    const door = (k) => cut(crop(shut, k < 0 ? 58 : mid, y0, k < 0 ? mid : 372, y1), (y1 - y0) * s, { back: WOODEN, contact: 0 });
    return { body, door, w: (mid - 58) * s, hinge: 157 * s, bottom: (open.height - y1) * s };
  },
  /** the wreath (on the door: back, the door's wood) and the mistletoe (on the wall over it), hung from their tops */
  wreath: (h) => cut(IMG.wreath, h, { back: DOORWOOD, contact: 0 }),
  mistletoe: (h) => cut(IMG.mistletoe, h, { back: WALLPAPER, contact: 0 }),
  /** the bare fir in its pot */
  tree: (h, o = {}) => cut(IMG['fir-bare'], h, o),
  /** what hangs on the tree, hung from their tops, backs green so folded up they read as more tree: a bauble of colour
   *  c (red, gold, blue, green, cream), a bell, a bow; the star stands on the tip, glowing */
  bauble: (c, h) => cut(IMG[`bauble-${c}`], h, { back: GREEN, contact: 0 }),
  bell: (h) => cut(IMG.bell, h, { back: GREEN, contact: 0 }),
  bow: (h) => cut(IMG.bow, h, { back: GREEN, contact: 0 }),
  star: (h) => cut(IMG.star, h, { back: GREEN, contact: 0, glow: IMG.star, glowColor: '#ffd36a', glowIntensity: 0.6 }),
  /** a strand of gold garland, hung from its two ends (back: the wall it folds against) */
  garland: (h) => cut(IMG.garland, h, { back: WALLPAPER, contact: 0 }),
  /** a stocking, c red or green */
  stocking: (c, h) => cut(IMG[`stocking-${c}`], h, { contact: 0 }),
  /** a present h tall (c red, blue, gold, green): { box, lid (its ribbon and bow, hinged on the box's top), boxH } */
  present(c, h) {
    const img = IMG[`present-${c}`], s = h / img.height, line = Math.round({ red: 0.43, blue: 0.54, gold: 0.515, green: 0.475 }[c] * img.height);
    return { box: cut(crop(img, 0, line, img.width, img.height), (img.height - line) * s), lid: cut(crop(img, 0, 0, img.width, line), line * s, { contact: 0 }), boxH: (img.height - line) * s };
  },
  basket: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#a5774a'); D.poly(g, [[-0.9, 0.9], [0.9, 0.9], [0.7, 0], [-0.7, 0]]); g.fillStyle = ink('#8a5a34'); D.rect(g, -0.95, 0.8, 1.9, 0.18, 0.08);
    g.fillStyle = ink('#c79254', 'print'); for (let i = 0; i < 4; i++) D.rect(g, -0.7 + i * 0.4, 0.15, 0.2, 0.6); }, { w: 2.2, h: 1.1, name: 'basket' }),
  train: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.red); D.rect(g, -1.1, 0.25, 1.3, 0.8, 0.08); D.rect(g, -0.8, 1.0, 0.7, 0.55, 0.06); g.fillStyle = ink('#3f6fb0'); D.rect(g, 0.25, 0.25, 0.9, 0.6, 0.08); D.rect(g, 0.75, 0.8, 0.22, 0.42, 0.05); D.rect(g, 0.1, 0.35, 0.25, 0.14);
    g.fillStyle = ink('#2b2233'); for (const x of [-0.8, -0.3, 0.45, 0.95]) D.ell(g, x, 0.2, 0.2, 0.2); g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.65, 1.15, 0.4, 0.25); }, { w: 2.6, h: 1.7, name: 'toy train' }),
  footstool: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6a3a22'); D.rect(g, -0.9, 0, 0.2, 0.7); D.rect(g, 0.7, 0, 0.2, 0.7); g.fillStyle = ink('#3f5f7c'); D.rect(g, -1.1, 0.5, 2.2, 0.6, 0.25); g.fillStyle = ink(C.cream, 'print'); for (let i = 0; i < 4; i++) D.ell(g, -0.75 + i * 0.5, 0.8, 0.08, 0.08); }, { w: 2.4, h: 1.2, name: 'footstool' }),
};

// ---- the room's pieces: where each stands, its hinge, its size -----------------------------------------------------
// the desk in the back-left corner, its top a board back to the wall (the lamp stands on it), the monitor's page lit;
// the chair he sits on, side-on under him
function buildDesk() {
  const [dx] = SPOT.desk, h = 3.8, k = h / IMG.desk.height, z = ZB + 1.95, topY = (IMG.desk.height - 196) * k;
  const desk = ART.desk(h), dh = popNode(desk, dx, z, h, { order: 1, solid: 0 });
  const board = make([P2.shape.rect(IMG.desk.width * k * 0.9, z - ZB - 0.1), plain('#a86f3c', 0.05)], { folds: [] });
  board.rotation.x = -Math.PI / 2; board.position.set(0, topY, -0.04); desk.add(board);
  // the page over the art's screen (px 113-331 x 42-138)
  const sw = 218 * k, sh = 96 * k, screen = make(ART.screen(sw, sh), { folds: [], pxPerUnit: 120, back: plain('#2b2a33'), glowColor: '#d8e4ff', thickness: 0.03 });
  screen.position.set((222 - IMG.desk.width / 2) * k, (IMG.desk.height - 138) * k, 0.05); desk.add(screen);
  H.glowing(screen); R.screen = screen;
  const lamp = ART.lamp(1.9); lamp.position.set(-1.55, topY, -0.75); lamp.rotation.y = 0.25; desk.add(lamp); H.glowing(lamp);
  pop(ART.chair(2.3), SPOT.desk[0], SPOT.desk[1] + 0.15, { height: 2.3, yaw: Math.PI / 2, order: 1.1 });
  R.desk = dh; H.walk.solid(...W(dx, ZB + 0.9), 1.2);
}

function buildShelf() {
  popNode(ART.bookshelf(6.4), X0 + 0.2, -0.2, 6.4, { yaw: Math.PI / 2, order: 1, solid: 0 });
  H.walk.solid(...W(X0 + 0.6, -0.2), 2.3);
}

// the sofa under the window (he sits in front of its back, on its seat), a side table at its end
function buildSofa() {
  const [sx] = SPOT.sofa;
  popNode(ART.sofa(2.8), sx, ZB + 1.15, 2.8, { order: 1 });
  popNode(ART.sideTable(1.4), sx - 3.3, ZB + 0.9, 1.4, { order: 1.05 });
  for (const dx of [-1.8, 1.8]) H.walk.solid(...W(sx + dx, ZB + 0.55), 0.9);
  H.walk.solid(...W(sx - 3.3, ZB + 0.9), 0.6);
}

// the fireplace against the back wall: logs and a flickering fire in its firebox, the clock above it
function buildFire() {
  const { x, w } = FIRE, fh = w * IMG.fireplace.height / IMG.fireplace.width, k = fh / IMG.fireplace.height, zf = ZB + 0.15;
  popNode(ART.fireplace(fh), x, zf, fh, { order: 0.2, sight: false });
  H.walk.solid(...W(x, ZB + 0.4), 3.0);
  R.mantelY = (IMG.fireplace.height - 212) * k - 0.1; R.mantelZ = zf + 0.12;   // under the mantel shelf's front edge
  // the fire: logs in the firebox (px 136-368 x 256-410), the flames behind them, flickering
  const hearth = (IMG.fireplace.height - 410) * k;
  const logs = ART.logs(1.05); logs.position.set(...lw(x, hearth - 0.02, zf + 0.2)); H.scene.add(logs);
  const flame = ART.flames(1.35); flame.position.set(...lw(x - 0.05, hearth + 0.12, zf + 0.1)); H.scene.add(flame); FLAMES.push(flame);
  const small = twin(flame); small.scale.setScalar(0.62); small.position.set(...lw(x + 0.55, hearth + 0.12, zf + 0.14)); H.scene.add(small); FLAMES.push(small);
  // the clock over the mantel: the printed clock and three hands on one axle at its dial's centre (px 196, 250)
  const ch = 2.73, ck = ch / IMG.clock.height, cg = new THREE.Group(); cg.position.set(...lw(x, 7.1, ZB + 0.12));
  const face = ART.clock(ch); face.position.set((IMG.clock.width / 2 - 196) * ck, -(IMG.clock.height - 250) * ck, 0); cg.add(face); H.scene.add(cg);
  const hand = (len, wid, col, seed) => { const pts = P2.fromDrawing((g) => { g.translate(0, 0.3); D.rect(g, -wid / 2, -0.16, wid, len + 0.16, wid / 2); D.ell(g, 0, 0, wid * 1.1, wid * 1.1); }, { w: wid * 3 + 0.2, h: len + 0.5, name: 'hand' });
    const piv = new THREE.Group(); piv.add(sink(card(pts, (P) => { P.fill(col); P.innerShade('#000000', { alpha: 0.25, blurPx: 2 }); }, { folds: [], pxPerUnit: 90, thickness: 0.04, edgeWidth: 0.02, seed }), 0.3)); cg.add(piv); return piv; };
  clock = { hour: hand(0.45, 0.12, '#2b2233', 551), min: hand(0.7, 0.08, '#2b2233', 552), sec: hand(0.76, 0.04, C.red, 553) };
  clock.hour.position.z = 0.08; clock.min.position.z = 0.15; clock.sec.position.z = 0.22;
  const cap = card(P2.shape.ngon(10, 0.09), (P) => P.fill(C.gold), { folds: [], thickness: 0.04 }); cap.position.z = 0.27; cg.add(cap);
  R.clockAt = lw(x, 7.1, ZB + 0.36);
}

// the cupboard against the right wall by the front: two doors that swing open on the boxes of decorations inside
function buildCupboard() {
  const h = 5.4, [, cz] = SPOT.cupboard, cb = ART.cupboard(h);
  popNode(cb.body, X1 - 0.3, cz, h, { yaw: -Math.PI / 2, order: 1, solid: 0 });
  H.walk.solid(...W(X1 - 0.4, cz), 2.0);
  // the doors, hinged on the cabinet's edges in its own frame (its front at z 0), laid where the shut art has them
  R.cupDoors = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * cb.hinge, 0, 0.06); cb.body.add(piv);
    const c = cb.door(s); c.position.set(-s * cb.w / 2, cb.bottom, 0); piv.add(c);   // the leaf spans in from its hinge
    return mover((p) => { piv.rotation.y = s * 1.9 * p; }, 0.4); });
}

// the door out (right wall), a wreath swings onto it and a sprig of mistletoe over it; outside it, a strip of the snowy night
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
  // the wreath on the door's room side; the mistletoe on the wall over the door, folded up flat until they swing down
  const over = new THREE.Group(); over.position.set(...lw(X1 - 0.1, 0, (z0 + z1) / 2)); over.rotation.y = -Math.PI / 2; H.scene.add(over);
  R.decor.wreath = [hang(sink(ART.wreath(1.5), 1.5), door, wd / 2, h * 0.82, 0.12), hang(sink(ART.mistletoe(1.1), 1.1), over, 0, h + 1.4, 0)];
}

// the tree: the bare fir in its pot (a card: its front free for the decorations), carried in and set by the window.
// The decorations hang at spots on its art: at v (0 the pot's foot, 1 the tip) and u (-1 .. 1 across its branches there)
const TREE_H = 7.6;
const firAt = (v, u, k = 0.8) => { const e = outline(IMG['fir-bare']), s = TREE_H / e.H, row = Math.round(e.y1 - v * (e.y1 - e.y0)), [a, b] = e.rows[row] ?? [e.W / 2, e.W / 2];
  return [u * k * Math.min(e.W / 2 - a, b - e.W / 2) * s, (e.H - row) * s]; };
function buildTree(S) {
  const [tx, tz] = SPOT.tree, A = ART.tree(TREE_H);
  R.tree = S.keepFlat(pop(A, tx, tz, { height: TREE_H, yaw: -0.18, order: 2, solid: 1.4 }));
  // the decorations, every one on its own hook, folded up against the tree (their backs green)
  const z = 0.14, hung = (m, h, [x, y], dz = 0) => hang(sink(m, h), A, x, y, z + dz);
  const bell = share(ART.bell(0.95));
  R.decor.bells = [[0.52, -0.6], [0.68, 0.6], [0.83, -0.4]].map(([v, u]) => hung(bell('bell'), 0.95, firAt(v, u)));
  R.baubles = ['red', 'blue', 'cream', 'green', 'gold'].map((c) => share(ART.bauble(c, 0.9)));
  const bSpots = [[0.46, -0.15], [0.47, 0.5], [0.44, 0.9], [0.6, -0.8], [0.62, 0.2], [0.72, -0.2], [0.79, 0.5], [0.9, -0.2], [0.57, -0.3]];
  R.decor.baubles = bSpots.map(([v, u], i) => hung(R.baubles[i % 5]('bauble'), 0.9, firAt(v, u), 0.04 * (i % 2)));
  // ribbons: bows on the tree, and strands of gold garland over the window
  const bow = share(ART.bow(0.8));
  R.decor.ribbons = [[0.54, 0.25], [0.66, -0.4], [0.76, 0.3], [0.86, 0.45]].map(([v, u]) => hung(bow('bow'), 0.8, firAt(v, u), 0.06));
  { const g = new THREE.Group(); g.position.set(...lw((WIN.x0 + WIN.x1) / 2, 0, ZB + 0.62)); H.scene.add(g);
    const strand = share(ART.garland(0.9)), sw = 0.9 * IMG.garland.width / IMG.garland.height;
    for (let i = 0; i < 4; i++) R.decor.ribbons.push(hang(sink(strand('garland'), 0.9), g, (i - 1.5) * sw * 0.97, WIN.y1 + 0.5, 0.02 * (i % 2))); }
  // fairy lights: three strings swagged across the tree, their bulbs dull until the lights come on
  R.decor.lights = [0.5, 0.65, 0.8].map((v, i) => { const [a, y] = firAt(v, 1, 0.88), s = i % 2 ? 1 : -1, pts = [], top = [];
    for (let j = 0; j <= 20; j++) { const u = j / 20, x = -a + 2 * a * u, sag = (0.36 + 0.1 * i) * Math.sin(u * Math.PI); pts.push([x, -sag - 0.1 + s * 0.12 * (u - 0.5)]); top.push([x, -sag + 0.02 + s * 0.12 * (u - 0.5)]); }
    const str = card([...pts, ...top.reverse()].map(([x, yy]) => [x, yy + 0.06]), (P) => { P.fill('#1e3a2a'); }, { back: greenBack, folds: [], pxPerUnit: 50, edgeWidth: 0.02, thickness: 0.05 });
    const list = []; for (let j = 1; j < 20; j += 2) { const [x, yy] = pts[j]; list.push([x, yy + 0.08, LIGHTS[(j + i * 3) % LIGHTS.length]]); }
    bulbs(str, list, 0.05);
    return hang(str, A, 0, y, z + 0.1 + i * 0.03); });
  // the golden star on the tip, folded down over the top tier until it flips up
  const star = ART.star(1.3); H.glowing(star);
  R.decor.star = [hang(star, A, 0, firAt(1, 0)[1] - 0.3, z, { from: -Math.PI + 0.07 })];
  // hooks for the play (bare spots where a dragged ornament can hang)
  R.hooks = [[0.5, 0.75], [0.66, 0.85], [0.64, -0.45], [0.75, -0.75], [0.84, 0.0], [0.93, 0.4], [0.49, -0.6]].map(([v, u]) => { const [x, y] = firAt(v, u); return { x, y, z: z + 0.08, used: false }; });
  R.treeA = A;
  // the presents beneath the tree: each a box with its lid (ribbon and bow) hinged on its top, folding back to open (play)
  const gift = (c, h, lx, lz, yaw, i) => {
    const { box, lid, boxH } = ART.present(c, h), gh = S.keepFlat(popNode(box, lx, lz, boxH, { yaw, order: 3 + i * 0.1 }));
    const piv = new THREE.Group(); piv.position.set(0, boxH, 0.005); box.add(piv); piv.add(lid);
    R.presents.push({ h: gh, lid: mover((p) => { piv.rotation.x = -1.9 * p; }, 0.3), box, at: [lx, lz], open: false });
  };
  const [gx, gz] = SPOT.tree;
  gift('red', 1.7, gx - 1.9, gz + 1.3, 0.25, 0);
  gift('blue', 1.25, gx - 0.6, gz + 1.9, -0.1, 1);
  gift('gold', 1.5, gx + 1.0, gz + 1.6, -0.3, 2);
  gift('green', 1.35, gx + 2.1, gz + 1.0, -0.5, 3);
  // stockings under the mantel shelf, either side of the firebox: lying back on the shelf, they flop over and hang
  R.decor.stockings = [['red', -1.95], ['green', 1.95]].map(([c, dx]) => {
    const g = new THREE.Group(); g.position.set(...lw(FIRE.x + dx, R.mantelY + 0.1, R.mantelZ)); H.scene.add(g);
    return hang(sink(ART.stocking(c, 1.45), 1.45), g, 0, 0, 0, { from: Math.PI / 2 - 0.06 }); });
}
/** The tree as he carries it: the same art on a cross (it reads from his side), a little smaller. */
let carried = null;
export function carriedTree() {
  if (carried) return carried;
  carried = ART.tree(TREE_H * 0.62, { cross: true }); carried.rotation.z = -0.06;
  carried.traverse((o) => { if (o.isMesh) o.name ||= 'carried tree'; });
  return carried;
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
  for (const h of [R.tree, ...R.presents.map((p) => p.h)]) h.reset(1);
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
  FLAMES.forEach((f, i) => { f.rotation.z = 0.16 * Math.sin(t * (6 + i * 1.7) + i * 2); f.userData.setGlow?.(1.3 * flick); });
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
