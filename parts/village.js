// The village (session C): box-fold houses on the LOTS (four prints, each shared by its lots), the square's
// lanterns, benches and carol spot round the giant tree (scene.js builds the tree), the Christmas market's wooden huts
// and the cutout stall and cart, the sled hill (nested snow sails) with a walkable sled run, street lamps and fences along the PATHS,
// and chimney smoke. The street pieces (lamps, lanterns, benches, sleds, fences, signposts, the gingerbread stall and the
// hot drinks cart) are cutouts from art sheet 14. Everything stands from the story's first frame. The exports below are
// filled by build().
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, SN, TAU, snowShade } from './common.js';
import { LIGHTS, addBulbs } from './lights.js';
import { ZONES, LOTS, PATHS, GIFT_SPOTS, inZone, pathDist } from './map.js';

// the cutouts (art/cutouts/14-village-items, cut from art/sheets/14-village-items.png), loaded before build() runs
const ART = Object.fromEntries(await Promise.all(['market-stall', 'street-lamp', 'pole-lantern', 'bench', 'sled', 'fence', 'signpost', 'drinks-cart'].map(async (n) => {
  const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error(`village: missing cutout ${n}.png`)); img.src = new URL(`../art/cutouts/14-village-items/${n}.webp`, import.meta.url).href; }); return [n, img]; })));

export const houses = [];    // { x, z, yaw, w, d, style, door: [x, z] just outside it, chimney: { object, offset } }
export const lanterns = [];  // { x, z, y }: every lantern and street lamp (y = the lantern's height)
export const stage = {};     // the carol spot: { x, z, yaw, r }: carolers stand in an arc of radius r round (x, z), facing yaw
export const slope = [];     // the sled run, top to bottom: [x, y, z] on the deck's centre line
export const stalls = [];    // { x, z, yaw, goods, front: [x, z] where a buyer stands }

const THREE = H.THREE, rnd = P2.rng(7301), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const at = (x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];   // local (x across, z toward the front) -> world
const IRON = '#2e2a3a', WOOD = '#8a5a38', WOOD_L = '#9a6844', WOOD_D = '#5a3420';

// ---- walk blockers: box footprints (houses, huts, the hill) in one block -------------------------------------------------
const BOXES = [];
const inBox = (b, x, z, m = 0) => { const dx = x - b.x, dz = z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c; return Math.abs(u) < b.hw + m && v > b.v0 - m && v < b.v1 + m; };
const blockBox = (x, z, yaw, w, d, front = 0.6) => BOXES.push({ x, z, c: Math.cos(yaw), s: Math.sin(yaw), hw: w / 2 + 0.5, v0: -d - 0.5, v1: front });
H.walk.block((x, z) => BOXES.some((b) => inBox(b, x, z)));

// ---- shared print bits ------------------------------------------------------------------------------------------------
const footSnow = (P) => P.layer((g) => { const { box, r } = P, n = Math.round(box.w / 1.2), s = (box.w + 1) / n; g.beginPath(); g.moveTo(box.x0 - 0.5, -1); g.lineTo(box.x0 - 0.5, 0.3);
  for (let i = 0; i < n; i++) g.quadraticCurveTo(box.x0 - 0.5 + (i + 0.5) * s, 0.4 + r() * 0.35, box.x0 - 0.5 + (i + 1) * s, 0.3); g.lineTo(box.x1 + 0.5, -1); g.closePath(); g.fill(); }, C.snowHi, SN);
const snowBand = (P, y, drips = 9, amp = 0.5) => P.layer((g) => { const { box, r } = P, s = (box.w + 1) / drips; g.beginPath(); g.moveTo(box.x0 - 0.5, box.y1 + 0.5); g.lineTo(box.x0 - 0.5, y);
  for (let i = 0; i < drips; i++) g.quadraticCurveTo(box.x0 - 0.5 + (i + 0.5) * s, y - (0.2 + r() * amp), box.x0 - 0.5 + (i + 1) * s, y + r() * 0.15); g.lineTo(box.x1 + 0.5, box.y1 + 0.5); g.closePath(); g.fill(); }, C.snowHi, { ...SN, rim: 0.4 });
const wreath = (P, x, y, rad = 0.46) => {
  P.layer((g) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; D.ell(g, x + Math.cos(a) * rad, y + Math.sin(a) * rad, rad * 0.5, rad * 0.33, a + Math.PI / 2); } }, C.green, { lip: 0.8 });
  P.layer((g) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.9; D.ell(g, x + Math.cos(a) * rad, y + Math.sin(a) * rad, 0.08, 0.08); }
    D.ell(g, x - 0.17, y - rad + 0.02, 0.18, 0.11, 0.5); D.ell(g, x + 0.17, y - rad + 0.02, 0.18, 0.11, -0.5); D.rect(g, x - 0.22, y - rad - 0.42, 0.12, 0.42, 0.03); D.rect(g, x + 0.1, y - rad - 0.42, 0.12, 0.42, 0.03); }, C.red, { lip: 0.9, depth: 0.7 });
};
const garland = (P, x0, x1, y, dip = 0.32, n = 3) => {   // fir swags with red bows and gold baubles where they hang
  const sw = (x1 - x0) / n, pt = (t) => { const k = Math.floor(t), f = t - k; return [x0 + t * sw, y - Math.sin(f * Math.PI) * dip]; };
  P.layer((g) => { for (let i = 0; i <= n * 8; i++) { const [x, yy] = pt(i / 8); D.ell(g, x, yy, 0.24, 0.15, (i % 2 ? 0.4 : -0.4)); } }, C.green, { lip: 0.8 });
  P.layer((g) => { for (let k = 0; k < n; k++) { const [x, yy] = pt(k + 0.5); D.ell(g, x, yy - 0.12, 0.11, 0.11); } }, C.gold, { lip: 0.9, depth: 0.6 });
  P.layer((g) => { for (let k = 0; k <= n; k++) { const x = x0 + k * sw; D.ell(g, x - 0.14, y, 0.16, 0.1, 0.5); D.ell(g, x + 0.14, y, 0.16, 0.1, -0.5); D.ell(g, x, y, 0.07, 0.07); } }, C.red, { lip: 0.9, depth: 0.7 });
};

// ---- houses: four styles, one print each (the first house of a style prints it, the others are clones) ------------
const STYLES = [
  { wall: '#efe0c0', board: '#e2cfa6', trim: '#8a4a2c', roof: '#8a3a2a', door: '#b8392f', shutter: '#3f7a5a', w: 9, d: 6.4, wallH: 4.4, roofH: 3.8, gable: 'round', doorX: -2.3, wins: [1.9], chimX: 2.2 },
  { wall: '#b8463a', board: '#a83d33', trim: '#f4ead6', roof: '#4e3436', door: '#f0dcae', shutter: '#2f5d4a', w: 10, d: 7, wallH: 4.0, roofH: 2.8, gable: 'timber', doorX: 0, wins: [-3, 3], chimX: -2.8 },
  { wall: '#5f84b4', board: '#557aa9', trim: '#f4ead6', roof: '#3a3f5a', door: '#c8332b', shutter: null, w: 8.4, d: 6.2, wallH: 5.0, roofH: 3.6, gable: 'arch', doorX: 1.9, wins: [-1.9], chimX: -1.7 },
  { wall: '#4a7d5e', board: '#41714f', trim: '#f0dcae', roof: '#6a3424', door: '#d9a03a', shutter: '#b8392f', w: 9.6, d: 6.8, wallH: 4.4, roofH: 3.2, gable: 'star', doorX: -2.6, wins: [1.2, 3.3], chimX: 2.5 },
];
const boards = (P, st) => { const { box } = P, n = Math.ceil(box.y1 / 0.46);
  P.fill(P2.shade(st.wall, -0.28)); P.felt(0.8);
  P.layer((g) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? st.wall : st.board; D.rect(g, box.x0 - 0.4, i * 0.46 + 0.03, box.w + 0.8, 0.43, 0.06); } }, st.wall, { lip: 0.6, depth: 0.6 });
  P.draw((g) => { g.fillStyle = P2.rgba(P2.shade(st.wall, -0.35), 0.45); for (let i = 0; i < 18; i++) g.fillRect(box.x0 + P.r() * box.w, Math.floor(P.r() * n) * 0.46 + 0.2, 0.25 + P.r() * 0.5, 0.04); });
  P.layer((g) => { D.rect(g, box.x0 - 0.1, 0, 0.42, box.h + 1); D.rect(g, box.x1 - 0.32, 0, 0.42, box.h + 1); }, st.trim, { lip: 0.7 });   // corner boards
};
const windowAt = (P, st, x, y, w, h, arch = false) => {
  const shape = (g, grow) => { if (!arch) return D.rect(g, x - grow, y - grow, w + 2 * grow, h + 2 * grow, 0.06);
    g.beginPath(); g.moveTo(x - grow, y - grow); g.lineTo(x + w + grow, y - grow); g.lineTo(x + w + grow, y + h - w / 2); g.arc(x + w / 2, y + h - w / 2, w / 2 + grow, 0, Math.PI); g.closePath(); g.fill(); };
  if (st.shutter) P.layer((g) => { D.rect(g, x - 0.66, y - 0.08, 0.52, h + 0.16, 0.05); D.rect(g, x + w + 0.14, y - 0.08, 0.52, h + 0.16, 0.05); }, st.shutter, { lip: 0.8 });
  P.layer((g) => shape(g, 0.2), st.trim, { lip: 0.8 });
  P.layer((g) => shape(g, 0), C.window, { lip: 0, shadow: 0.6 }); P.glow((g) => shape(g, 0));
  P.layer((g) => { D.rect(g, x + w / 2 - 0.07, y, 0.14, h); D.rect(g, x, y + h * (arch ? 0.4 : 0.5) - 0.07, w, 0.14); }, st.trim, { lip: 0.5, depth: 0.5 });
  P.layer((g) => D.rect(g, x - 0.42, y - 0.44, w + 0.84, 0.3, 0.14), C.snowHi, SN);
};
const paintFront = (st) => (P) => {
  boards(P, st);
  const x = st.doorX, w = 1.7, h = 2.8;
  P.layer((g) => D.rect(g, x - w / 2 - 0.22, 0, w + 0.44, h + 0.26, 0.1), st.trim, { lip: 0.8 });
  P.layer((g) => D.rect(g, x - w / 2, 0.05, w, h, 0.08), st.door, { lip: 0.6 });
  P.draw((g) => { g.fillStyle = P2.rgba(P2.shade(st.door, -0.4), 0.5); for (const [dx, dy, hh] of [[-0.62, 0.3, 0.85], [0.1, 0.3, 0.85], [-0.62, 1.35, 0.6], [0.1, 1.35, 0.6]]) D.rect(g, x + dx, dy, 0.52, hh, 0.05); });
  P.layer((g) => D.ell(g, x + 0.6, 1.3, 0.09, 0.09), C.gold, { lip: 0.8 });
  wreath(P, x, 2.2);
  const lx = x + (x > 0 ? -1.4 : 1.4), pane = (g) => D.poly(g, [[lx - 0.16, 2.3], [lx + 0.16, 2.3], [lx + 0.24, 2.85], [lx - 0.24, 2.85]]);   // a lantern by the door
  P.layer((g) => { D.rect(g, lx - 0.05, 2.85, 0.1, 0.35); D.poly(g, [[lx - 0.34, 2.82], [lx + 0.34, 2.82], [lx, 3.12]]); D.rect(g, lx - 0.22, 2.2, 0.44, 0.12, 0.04); }, IRON, { lip: 0.6 });
  P.layer(pane, '#ffd27a', { lip: 0, shadow: 0.5 }); P.glow(pane);
  for (const wx of st.wins) windowAt(P, st, wx - 0.8, 1.6, 1.6, Math.min(1.8, st.wallH - 2.4));
  footSnow(P); P.innerShade('#2a1408', { alpha: 0.28, blurPx: 10 });
};
const paintGable = (st) => (P) => {
  boards(P, st);
  const { box } = P, cx = (box.x0 + box.x1) / 2, gy = st.wallH + st.roofH * 0.38;
  if (st.gable === 'round') { P.layer((g) => D.ell(g, cx, gy, 0.78, 0.78), st.trim, { lip: 0.8 }); P.layer((g) => D.ell(g, cx, gy, 0.56, 0.56), C.window, { lip: 0, shadow: 0.6 }); P.glow((g) => D.ell(g, cx, gy, 0.56, 0.56));
    P.layer((g) => { D.rect(g, cx - 0.06, gy - 0.56, 0.12, 1.12); D.rect(g, cx - 0.56, gy - 0.06, 1.12, 0.12); }, st.trim, { depth: 0.5 }); }
  if (st.gable === 'timber') P.layer((g) => { g.lineWidth = 0.26; g.lineCap = 'round'; g.beginPath(); g.moveTo(box.x0, st.wallH + 0.1); g.lineTo(box.x1, st.wallH + 0.1);
    g.moveTo(cx, st.wallH + 0.1); g.lineTo(cx, st.wallH + st.roofH); g.moveTo(cx - 1.9, st.wallH + 0.1); g.lineTo(cx, st.wallH + st.roofH * 0.7); g.lineTo(cx + 1.9, st.wallH + 0.1); g.stroke(); }, st.trim, { lip: 0.8 });
  if (st.gable === 'arch') windowAt(P, st, cx - 0.55, st.wallH + 0.25, 1.1, 1.6, true);
  if (st.gable === 'star') { const star = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.3 : 0.7; return [cx + Math.cos(a) * q, gy + Math.sin(a) * q]; });
    P.layer((g) => D.poly(g, star), C.gold, { lip: 1 }); P.glow((g) => { g.globalAlpha = 0.5; D.poly(g, star); }); }
  windowAt(P, st, cx - 0.75, 1.5, 1.5, Math.min(1.7, st.wallH - 2.3));
  footSnow(P); P.innerShade('#2a1408', { alpha: 0.28, blurPx: 10 });
};
const paintRoof = (st) => (P) => { const { box, r } = P;
  P.fill(st.roof); P.felt(0.8);
  P2.scallopTiles(P, { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y0 + box.h * 0.3 }, { color: st.roof, rows: 2 });
  snowBand(P, box.y0 + box.h * 0.24, 10, 0.45);
  P.draw((g) => { g.fillStyle = P2.rgba(C.snowLo, 0.5); for (let i = 0; i < 8; i++) D.ell(g, box.x0 + r() * box.w, box.y0 + box.h * (0.35 + r() * 0.55), 0.5 + r() * 0.9, 0.1 + r() * 0.1, (r() - 0.5) * 0.3); });
};
const CHIM = P2.fromDrawing((g) => { D.rect(g, -0.6, 0, 1.2, 2.3); D.rect(g, -0.82, 2.1, 1.64, 0.56, 0.22); }, { w: 1.9, h: 2.8, name: 'chimney' });
let chimMats = null;
function houseNode(st, k) {
  if (!st.tpl) {     // the style's one print: a box fold kept off the page, its lit panes on the glow list (shared materials)
    st.tpl = boxFold({ w: st.w, d: st.d, wallH: st.wallH, roofH: st.roofH, overhang: 0.35, paper: H.paper, seed: 90 + k * 11, paints: { front: paintFront(st), gable: paintGable(st), roof: paintRoof(st) }, print: H.cardOpts(0, -60) });
    H.glowing(st.tpl);
  }
  const T = st.tpl, ud = T.userData; T.userData = {}; const g = T.clone(); T.userData = ud;   // meshes share geometry and print
  const [front, right, left, roofFront] = g.children, [, roofBack, ridge] = roofFront.children, parts = { front, right, left, roofFront, roofBack, ridge };
  g.userData = { parts, ridge, follow: (p) => { ud.follow(p); for (const n of ['right', 'left', 'roofFront', 'roofBack', 'ridge']) parts[n].rotation.copy(ud.parts[n].rotation); } };
  return g;
}
function buildHouses(smoke) {
  chimMats = H.printed(CHIM, (P) => { P.gradient(C.brick, P2.shade(C.brick, -0.2), 0.5); P.marks('brick', { color: '#4a2214', alpha: 0.5, size: 0.14 }); P.layer((g) => D.rect(g, -0.9, 2.08, 1.8, 0.7, 0.22), C.snowHi, SN); });
  const ORDER = [0, 2, 1, 3, 1, 0, 3, 2, 0, 1];
  LOTS.forEach(([x, z, yaw], i) => {
    const k = ORDER[i % ORDER.length], st = STYLES[k], g = houseNode(st, k);
    const chim = makeCard(CHIM, { materials: chimMats, paper: H.paper }); chim.position.set(st.chimX, -st.roofH * 0.2, 0); g.userData.ridge.add(chim);
    const eave = []; for (let ex = -st.w / 2 - 0.1, j = 0; ex <= st.w / 2 + 0.1; ex += 0.74, j++) eave.push([ex, -0.15 + (j % 2) * 0.1, LIGHTS[(j + i) % LIGHTS.length]]);
    addBulbs(g.userData.parts.roofFront.children[0], eave, { size: 0.15 });
    H.popup(null, null, { node: g, height: st.wallH + st.roofH, x, z, yaw, level: true });
    blockBox(x, z, yaw, st.w, st.d);
    const chimney = { object: chim, offset: [0, 2.8, 0] }; smoke.push(chimney);
    houses.push({ x, z, yaw, w: st.w, d: st.d, style: k, door: at(x, z, yaw, st.doorX, 1.3), chimney });
  });
}

// ---- the street pieces: one cutout card each, kept off the page; every repeat is a copy sharing its textures --------------
const rcut = P2.rng(7302);   // the cutouts' small turns (their own stream: the hill's shapes stay as they were)
const litMask = (img, [x0, y0, x1, y1], test) => {   // white where the art is lit: test(r, g, b) inside a box (fractions of the art)
  const c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight, g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < w * h; i++) { const x = (i % w) / w, y = Math.floor(i / w) / h, on = p[i * 4 + 3] > 128 && x >= x0 && x <= x1 && y >= y0 && y <= y1 && test(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = on ? 255 : 0; p[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
};
const CUT = {}, wOf = (n) => CUT[n].userData.card.width;
function prints() {   // heights in world units (the boy is 3.6); widths follow the art
  CUT['street-lamp'] = imageCard(ART['street-lamp'], { height: 6.0, paper: H.paper, rim: 0, back: 'mirror', cross: true, glow: litMask(ART['street-lamp'], [0.1, 0.15, 0.9, 0.42], (r, g, b) => r > 200 && g > 140 && b < 120) });
  CUT['pole-lantern'] = imageCard(ART['pole-lantern'], { height: 6.4, paper: H.paper, rim: 0, back: 'mirror', glow: litMask(ART['pole-lantern'], [0.6, 0.28, 0.98, 0.64], (r, g, b) => r + g + b > 450) });
  H.glowing(CUT['street-lamp']); H.glowing(CUT['pole-lantern']);   // the copies share these materials: the mood lights them all
  for (const [n, height] of [['bench', 2.2], ['sled', 1.2], ['fence', 2.2], ['signpost', 4.2], ['market-stall', 5.2], ['drinks-cart', 4.4]]) CUT[n] = imageCard(ART[n], { height, paper: H.paper, rim: 0, back: 'mirror' });
}
function copyOf(n) {
  const T = CUT[n], c = T.clone(), src = [], dst = [];
  T.traverse((o) => src.push(o)); c.traverse((o) => dst.push(o));
  src.forEach((o, i) => { dst[i].customDepthMaterial = o.customDepthMaterial; });   // clone() drops the shadow cut to the silhouette
  c.userData = { card: T.userData.card };
  if (T.userData.follow) c.userData.follow = (p) => { T.userData.follow(p); c.children[1].rotation.y = T.children[1].rotation.y; c.children[2].rotation.y = T.children[2].rotation.y; };
  return c;
}
// a cutout standing at (x, z); wall: r blocks the walk along its width (a bench, a fence, a counter)
const cutout = (n, x, z, yaw, { wall = 0, ...o } = {}) => {
  const h = H.popup(null, null, { node: copyOf(n), height: CUT[n].userData.card.height, x, z, yaw, sight: false, ...o });
  if (wall) { const s = wOf(n) / 2 - wall, [ax, az] = at(x, z, yaw, -s, 0), [bx, bz] = at(x, z, yaw, s, 0); H.walk.wall(ax, az, bx, bz, { r: wall, name: n }); }
  return h;
};
const streetLamp = (x, z, { square = false, light = 0 } = {}) => {
  if (square) {    // a paper lantern hanging off a post: the post blocks, the lantern (right of it in the art) is the light
    const yaw = (rcut() - 0.5) * 0.4, w = wOf('pole-lantern'), [lx, lz] = at(x, z, yaw, 0.28 * w, 0), [px, pz] = at(x, z, yaw, -0.3 * w, 0), y = 6.4 * 0.55;
    cutout('pole-lantern', x, z, yaw); H.walk.solid(px, pz, 0.35);
    lanterns.push({ x: lx, z: lz, y }); if (light) H.lamp(lx, y, lz + 0.4, light, 14);
  } else {         // its panes sit 29% down the art
    const y = 6.0 * 0.71; cutout('street-lamp', x, z, 0.4 + (rcut() - 0.5) * 0.3, { solid: 0.35 });
    lanterns.push({ x, z, y }); if (light) H.lamp(x, y, z + 0.4, light, 14);
  }
};
const bench = (x, z) => cutout('bench', x, z, (rcut() - 0.5) * 0.5, { wall: 0.45 });
const fence = (x, z, yaw) => cutout('fence', x, z, yaw, { wall: 0.35 });

// ---- the square: lanterns round the tree, benches, the carol spot --------------------------------------------------------
const NOTE = (g, x, y, s = 1) => { D.ell(g, x, y, 0.17 * s, 0.12 * s, -0.4); D.rect(g, x + 0.12 * s, y, 0.06 * s, 0.6 * s); D.rect(g, x + 0.12 * s, y + 0.48 * s, 0.26 * s, 0.1 * s, 0.03); };
function buildSquare() {
  const Q = ZONES.square;
  for (const [x, z, L] of [[-9.5, -50.5, 0.75], [9.5, -50.5, 0.75], [-13.5, -64], [12.5, -68.5], [-6.5, -74], [5, -74.5]]) streetLamp(x, z, { square: true, light: L || 0 });
  for (const [x, z] of [[-12, -53.5], [-12.5, -69], [11.5, -64.5]]) bench(x, z);
  Object.assign(stage, { x: Q.x + 7.5, z: Q.z + 6.5, yaw: -0.45, r: 2.6 });
  const [sx, sz] = at(stage.x, stage.z, stage.yaw, 0, -3);                           // a music stand behind the singers
  H.popup(...P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(IRON); D.rect(g, -0.09, 0, 0.18, 2.2); D.rect(g, -0.6, 0, 1.2, 0.18, 0.05); D.rect(g, -1.1, 1.9, 2.2, 0.16, 0.05);
    g.fillStyle = ink(C.cream); D.rect(g, -1.05, 2.02, 2.1, 1.5, 0.08);
    g.fillStyle = ink(C.ink, 'print'); for (let i = 0; i < 5; i++) D.rect(g, -0.9, 2.3 + i * 0.13, 1.8, 0.025); NOTE(g, -0.5, 2.38); NOTE(g, 0.2, 2.5, 0.9); NOTE(g, -0.2, 3.0, 0.8);
    g.fillStyle = ink(C.green); for (const s of [-1, 1]) { D.ell(g, s * 0.85, 3.5, 0.32, 0.18, s * 0.4); D.ell(g, s * 0.55, 3.58, 0.26, 0.15, -s * 0.4); }
    g.fillStyle = ink(C.red); D.ell(g, -0.7, 3.55, 0.09, 0.09); D.ell(g, 0.7, 3.55, 0.09, 0.09); D.ell(g, 0, 3.55, 0.2, 0.13);
    g.fillStyle = ink(C.snowHi); D.rect(g, -1.1, 3.48, 2.2, 0.14, 0.07);
  }, { w: 2.6, h: 3.9, name: 'music stand' }), { x: sx, z: sz, solid: 0.5 });
}

// ---- the market: four wooden huts (box folds with a counter opening), the gingerbread stall and the drinks cart (cutouts) ---
export const goodsArt = {   // also drawn on the market's treat cards (play/market.js)
  gingerbread: (g, x, y, s = 1) => { g.fillStyle = '#a8622f'; D.ell(g, x, y + 0.62 * s, 0.18 * s, 0.18 * s); D.ell(g, x, y + 0.28 * s, 0.2 * s, 0.26 * s); D.ell(g, x - 0.22 * s, y + 0.38 * s, 0.17 * s, 0.07 * s, 0.4); D.ell(g, x + 0.22 * s, y + 0.38 * s, 0.17 * s, 0.07 * s, -0.4);
    D.ell(g, x - 0.1 * s, y + 0.06 * s, 0.07 * s, 0.14 * s); D.ell(g, x + 0.1 * s, y + 0.06 * s, 0.07 * s, 0.14 * s); g.fillStyle = '#f4ead6'; for (const dy of [0.2, 0.34]) D.ell(g, x, y + dy * s, 0.035 * s, 0.035 * s); g.fillStyle = C.red; D.rect(g, x - 0.1 * s, y + 0.45 * s, 0.2 * s, 0.05 * s); },
  heart: (g, x, y, s = 1) => { g.fillStyle = '#a8622f'; D.ell(g, x - 0.12 * s, y + 0.2 * s, 0.16 * s, 0.16 * s); D.ell(g, x + 0.12 * s, y + 0.2 * s, 0.16 * s, 0.16 * s); D.poly(g, [[x - 0.27 * s, y + 0.16 * s], [x + 0.27 * s, y + 0.16 * s], [x, y - 0.18 * s]]);
    g.strokeStyle = '#f4ead6'; g.lineWidth = 0.035 * s; g.beginPath(); g.arc(x, y + 0.12 * s, 0.13 * s, 0, TAU); g.stroke(); },
  bauble: (g, x, y, s = 1, c = C.red) => { g.fillStyle = c; D.ell(g, x, y + 0.2 * s, 0.2 * s, 0.2 * s); g.fillStyle = C.gold; D.rect(g, x - 0.06 * s, y + 0.37 * s, 0.12 * s, 0.08 * s); g.fillStyle = 'rgba(255,255,255,0.7)'; D.ell(g, x - 0.07 * s, y + 0.26 * s, 0.05 * s, 0.035 * s, -0.6); },
  candle: (g, x, y, s = 1, c = C.cream) => { g.fillStyle = c; D.rect(g, x - 0.09 * s, y, 0.18 * s, 0.5 * s, 0.03); g.fillStyle = '#ffc45a'; D.ell(g, x, y + 0.6 * s, 0.06 * s, 0.1 * s); },
  cane: (g, x, y, s = 1) => { g.strokeStyle = '#f4ead6'; g.lineWidth = 0.09 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 0.5 * s); g.arc(x + 0.12 * s, y + 0.5 * s, 0.12 * s, Math.PI, 0, true); g.stroke(); g.strokeStyle = C.red; g.lineWidth = 0.04 * s; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(x - 0.05 * s, y + k * 0.13 * s); g.lineTo(x + 0.05 * s, y + (k * 0.13 + 0.06) * s); } g.stroke(); },
};
const GOODS = {   // what each kind lays on its two shelves and hangs along the top, and its sign
  gingerbread: { shelf: (g, x, y, i) => (i % 2 ? goodsArt.heart : goodsArt.gingerbread)(g, x, y, 1.1), hang: (g, x, y, i) => goodsArt.heart(g, x, y - 0.3, 0.8), sign: (g) => goodsArt.gingerbread(g, 0, -0.36, 0.9), awning: [C.red, C.cream] },
  ornaments: { shelf: (g, x, y, i) => goodsArt.bauble(g, x, y, 1.1, [C.red, C.gold, C.blue, C.green][i % 4]), hang: (g, x, y, i) => goodsArt.bauble(g, x, y - 0.4, 0.9, [C.gold, C.red, C.blue][i % 3]), sign: (g) => goodsArt.bauble(g, 0, -0.3, 1.4, C.red), awning: [C.green, C.cream] },
  candles: { shelf: (g, x, y, i) => goodsArt.candle(g, x, y, 1.1, [C.cream, C.red, C.gold][i % 3]), hang: (g, x, y, i) => { g.fillStyle = C.gold; const st = Array.from({ length: 10 }, (_, k) => { const a = Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 0.1 : 0.24; return [x + Math.cos(a) * q, y - 0.35 + Math.sin(a) * q]; }); D.poly(g, st); }, sign: (g) => goodsArt.candle(g, 0, -0.35, 1.2, C.red), awning: [C.blue, C.cream] },
  sweets: { shelf: (g, x, y, i) => (i % 2 ? goodsArt.cane : goodsArt.bauble)(g, x, y, 1.1, C.red), hang: (g, x, y, i) => goodsArt.cane(g, x, y - 0.6, 0.9), sign: (g) => goodsArt.cane(g, -0.08, -0.36, 1.1), awning: [C.red, C.cream] },
};
const HUT = { w: 5.2, d: 3.4, wallH: 4.2, roofH: 1.7, ox: 2.0, oy0: 1.2, oy1: 2.85 };
const hutHole = [[-HUT.ox, HUT.oy0], [HUT.ox, HUT.oy0], [HUT.ox, HUT.oy1], [-HUT.ox, HUT.oy1]];
const planks = (P, vertical = true) => { const { box } = P; P.fill(WOOD_D); P.felt(0.8);
  P.layer((g) => { for (let v = (vertical ? box.x0 : box.y0) - 0.1, i = 0; v < (vertical ? box.x1 : box.y1); v += 0.58, i++) { g.fillStyle = i % 2 ? WOOD_L : WOOD; if (vertical) D.rect(g, v + 0.03, box.y0 - 0.2, 0.52, box.h + 0.4, 0.05); else D.rect(g, box.x0 - 0.2, v + 0.03, box.w + 0.4, 0.52, 0.05); } }, WOOD, { lip: 0.6, depth: 0.6 });
  P.draw((g) => { g.fillStyle = 'rgba(58,30,14,0.4)'; for (let i = 0; i < 14; i++) D.ell(g, box.x0 + P.r() * box.w, box.y0 + P.r() * box.h, 0.05, 0.035); }); };
const signBoard = (P, G, y) => { P.layer((g) => D.rect(g, -1.2, y, 2.4, 0.8, 0.12), C.cream, { lip: 0.8 }); P.layer((g) => { g.save(); g.translate(0, y + 0.4); G.sign(g); g.restore(); }, C.ink, { depth: 0.5 }); };
const hutFront = (G) => (P) => {
  planks(P);
  P.layer((g) => { g.lineWidth = 0.3; g.strokeRect(-HUT.ox - 0.1, HUT.oy0 - 0.1, 2 * HUT.ox + 0.2, HUT.oy1 - HUT.oy0 + 0.2); }, WOOD_D, { lip: 0.7 });
  P.layer((g) => D.rect(g, -HUT.ox - 0.35, HUT.oy0 - 0.3, 2 * HUT.ox + 0.7, 0.3, 0.06), '#b07a4a', { lip: 0.9 });           // the counter
  signBoard(P, G, 2.98); garland(P, -HUT.w / 2 + 0.1, HUT.w / 2 - 0.1, HUT.wallH - 0.12, 0.3, 3);
  footSnow(P); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 9 });
};
const hutGable = (P) => { planks(P); const { box } = P, cx = (box.x0 + box.x1) / 2; P.layer((g) => D.ell(g, cx, HUT.wallH + 0.45, 0.42, 0.42), C.window, { lip: 0, shadow: 0.6 }); P.glow((g) => D.ell(g, cx, HUT.wallH + 0.45, 0.42, 0.42)); wreath(P, cx, 2.3, 0.4); footSnow(P); P.innerShade('#2a1408', { alpha: 0.3, blurPx: 9 }); };
const hutRoof = (P) => { const { box, r } = P; planks(P, false); P.layer((g) => { const s = (box.w + 1) / 8, y0 = box.y0 + box.h * 0.2, y1 = box.y1 - box.h * 0.12; g.beginPath(); g.moveTo(box.x0 - 0.5, y1);
  for (let i = 0; i < 8; i++) g.quadraticCurveTo(box.x0 - 0.5 + (i + 0.5) * s, y1 + 0.15 + r() * 0.2, box.x0 - 0.5 + (i + 1) * s, y1); g.lineTo(box.x1 + 0.5, y0); for (let i = 8; i > 0; i--) g.quadraticCurveTo(box.x0 - 0.5 + (i - 0.5) * s, y0 - 0.2 - r() * 0.35, box.x0 - 0.5 + (i - 1) * s, y0); g.closePath(); g.fill(); }, C.snowHi, { ...SN, rim: 0.4 }); };
const hutInside = (G) => (P) => { const { box } = P;
  P.gradient('#7a4a2a', '#4a2c1a', 0); P.felt(0.6);
  P.layer((g) => { D.rect(g, box.x0 - 0.1, 0.95, box.w + 0.2, 0.14); D.rect(g, box.x0 - 0.1, 1.8, box.w + 0.2, 0.14); }, '#b07a4a', { lip: 0.8 });
  P.layer((g) => { for (let i = 0; i < 6; i++) { G.shelf(g, -1.75 + i * 0.7, 1.09, i); G.shelf(g, -1.6 + i * 0.64, 1.94, i + 1); } if (G.hang) for (let i = 0; i < 5; i++) G.hang(g, -1.6 + i * 0.8, 3.2 - (i % 2) * 0.2, i); }, C.ink, { depth: 0.6 });   // one layer: the wares print in their own inks
  P.glow((g) => { g.globalAlpha = 0.55; D.rect(g, box.x0, 0.9, box.w, 2.4); });   // warm lamplight inside
};
const awningPts = (w, h) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 21 }, (_, i) => [w / 2 - i * w / 20, -h + 0.22 * (1 - Math.abs(Math.sin(i / 20 * 5 * Math.PI)))])];   // five scalloped tongues
const awningPaint = ([a, b]) => (P) => { const { box } = P; P.fill(b); P.felt(0.6);
  P.layer((g) => { for (let x = box.x0, i = 0; x < box.x1; x += box.w / 10, i++) if (i % 2 === 0) D.rect(g, x, box.y0 - 0.2, box.w / 10, box.h + 0.4); }, a, { lip: 0.6, depth: 0.5 });
  P.layer((g) => D.rect(g, box.x0 - 0.2, box.y1 - 0.22, box.w + 0.4, 0.3, 0.1), C.snowHi, SN); };
function hut(x, z, yaw, goods, k) {
  const G = GOODS[goods], print = H.cardOpts(x, z);
  const g = boxFold({ w: HUT.w, d: HUT.d, wallH: HUT.wallH, roofH: HUT.roofH, overhang: 0.4, paper: H.paper, seed: 300 + k * 13, paints: { front: hutFront(G), gable: hutGable, roof: hutRoof }, holes: { front: [hutHole] }, print });
  const inside = makeCard(P2.shape.rect(HUT.w - 0.7, 3.5), { ...H.cardOpts(x, z), paint: hutInside(G) }); inside.position.set(0, 0, -1.0); g.add(inside);
  const aw = makeCard(awningPts(HUT.w - 0.4, 0.85), { ...H.cardOpts(x, z), paint: awningPaint(G.awning), folds: [] }); aw.position.set(0, HUT.oy1 + 0.1, 0.12); aw.rotation.x = -1.05; g.add(aw);
  addBulbs(aw, Array.from({ length: 9 }, (_, i) => [-2.2 + i * 0.55, -0.55, LIGHTS[(i + k) % LIGHTS.length]]), { size: 0.12 });
  const ledge = makeCard(P2.shape.rect(2 * HUT.ox + 0.6, 0.6), { ...H.cardOpts(x, z), paint: (P) => planks(P, false) }); ledge.rotation.x = -Math.PI / 2; ledge.position.set(0, HUT.oy0 - 0.06, 0.62); g.add(ledge);
  const row = (g2) => { D.rect(g2, -2.0, 0, 4.0, 0.3, 0.06); for (let i = 0; i < 6; i++) G.shelf(g2, -1.55 + i * 0.62, 0.25, i); };   // the wares laid out on a tray on the counter (one piece)
  const wares = makeCard(P2.fromDrawing(row, { w: 4.6, h: 1.4, name: 'wares' }), { ...H.cardOpts(x, z), paint: (P) => { P.fill(WOOD_D); P.layer(row, C.ink, { depth: 0.5 }); } }); wares.position.set(0, HUT.oy0 - 0.04, 0.32); g.add(wares);
  const h = H.popup(null, null, { node: g, height: HUT.wallH + HUT.roofH, x, z, yaw, level: true }); H.glowing(h.group);
  blockBox(x, z, yaw, HUT.w, HUT.d, 0.5);
  stalls.push({ x, z, yaw, goods, front: at(x, z, yaw, 0, 2.2) });
}
function stand(n, x, z, yaw, goods, steam = null) {     // a cutout stall or cart: its counter blocks the walk, a buyer stands in front
  const h = cutout(n, x, z, yaw, { wall: 0.5, sight: true });
  stalls.push({ x, z, yaw, goods, front: at(x, z, yaw, 0, 1.4) });
  if (steam) steam.push({ object: h.pivot.children[0], offset: [-0.23 * wOf(n), 0.8 * CUT[n].userData.card.height, 0.1] });   // the pot, left on the cart
}
function buildMarket(steam) {
  [['gingerbread', 23], ['ornaments', 30], ['candles', 37], ['sweets', 44]].forEach(([goods, x], k) => hut(x, -63, (37 - x) * 0.012, goods, k));
  stand('drinks-cart', 30.5, -55.4, 0.08, 'hot chocolate', steam); stand('market-stall', 43.5, -55.6, -0.1, 'gingerbread');
  for (const [x, z, L] of [[18.8, -63.5, 0.65], [48.5, -64.5], [24.5, -55.2], [37, -55.2, 0.65], [50, -55.5]]) streetLamp(x, z, { light: L || 0 });
}

// ---- the sled hill: nested snow sails, and a run (a walkable ramp between snow-bank cheeks) coming down out of it ---------
// a sail's profile: zero at both ends, its crest at lean * w / 2 (lean > 0: toward +x), so a bank can rise steeply by the run
const humpY = (w, h, lean, x) => { const t = (w / 2 - x) / w, tp = 0.5 - lean / 2, k = t < tp ? (tp - t) / tp : (t - tp) / (1 - tp); return h * (1 - Math.pow(Math.min(1, k), 1.8)); };
const hump = (w, h, lean = 0, n = 30) => P2.roughen([[w / 2, 0], ...Array.from({ length: n - 1 }, (_, i) => { const x = w / 2 - (i + 1) / n * w; return [x, humpY(w, h, lean, x)]; }), [-w / 2, 0]], rnd);
const FIRS_ON = [[-10.5, 1.0], [-7.6, 1.25], [-4.9, 0.9], [5.2, 1.1], [8.2, 1.35], [10.8, 0.95]];   // little firs along the back crest: [x, size]
const firShape = (g, x, y, s) => { D.rect(g, x - 0.18 * s, y - 0.5, 0.36 * s, 0.8 * s); for (let k = 0; k < 3; k++) D.poly(g, [[x - (1.1 - k * 0.28) * s, y + (0.2 + k * 0.75) * s], [x + (1.1 - k * 0.28) * s, y + (0.2 + k * 0.75) * s], [x, y + (1.3 + k * 0.75) * s]]); };
const sailPaint = (col, crest = null) => (P) => { const { box } = P; P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.1), 0.5); P.felt(0.5);
  const lw = Math.min(0.55, box.h * 0.1), top = crest || P.pts.filter(([, y]) => y > 0.05);                     // a pale crest band along the top
  P.layer((g) => { g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); top.forEach(([x, y], i) => (i ? g.lineTo(x, y - lw * 0.7) : g.moveTo(x, y - lw * 0.7))); g.stroke(); }, P2.mix(col, '#ffffff', 0.55), { ...SN, shadow: 0.4 });
  P.marks('dot', { color: '#ffffff', alpha: 0.5, size: 0.02, density: 0.3 }); snowShade(P, 0.25); };
const RUN = { x: -37, z: -84.8, yaw: 0.42, h: 4.4, run: 11.5, w: 3.4 };   // its foot is where the sled hill path ends
function sledRun() {
  const { h, run, w } = RUN, g = new THREE.Group(), a = Math.atan2(h, run), L = Math.hypot(h, run) + 0.16, print = { ...H.cardOpts(RUN.x, RUN.z), effects: 1 };
  const dp = new THREE.Group(); dp.position.y = 0.012; g.add(dp);
  dp.add(makeCard(P2.shape.rect(w, L), { ...print, paint: (P) => { const { box } = P; P.gradient(C.snowHi, '#dfe6f3', 0); P.felt(0.5);
    P.layer((g2) => { for (const x of [-0.6, 0.6]) D.rect(g2, x - 0.12, box.y0 - 0.2, 0.24, box.h + 0.4); }, '#b9c6e2', { ...SN, lip: 0.3, shadow: 0.3 });
    P.layer((g2) => { for (const s of [-1, 1]) D.rect(g2, s * (w / 2 - 0.2) - 0.2, box.y0 - 0.2, 0.4, box.h + 0.4); }, C.snowLo, { ...SN, lip: 0.2 }); snowShade(P, 0.2); }, folds: ['bottom'], back: 'kraft' }));
  const cheeks = [], lip = (t) => h * t + 0.62 + 0.14 * Math.sin(t * 23) + 0.08 * Math.sin(t * 57);   // the bank's lumpy top over the deck line
  for (const side of [1, -1]) {
    const pts = [[-0.25, 0], [run + 0.3, 0], [run + 0.3, h + 0.5]]; for (let i = 1; i <= 16; i++) { const t = 1 - i / 16; pts.push([run * t, lip(t)]); } pts.push([-0.25, 0.4]);
    const lean = new THREE.Group(); lean.position.x = side * (w / 2 + 0.02); lean.rotation.z = -side * 0.3; g.add(lean);
    const F = new THREE.Group(); F.rotation.y = Math.PI / 2; lean.add(F); const pv = new THREE.Group(); F.add(pv);
    // the back is printed too, mirrored to match ('mirror' samples the mirror-image point of the box, off this lopsided card)
    const bank = (sx) => (P) => { P.gradient('#e3e9f5', '#a9b7d8', 0); P.felt(0.5);
      P.layer((g2) => { g2.beginPath(); g2.moveTo(-0.3 * sx, 0.1); for (let i = 0; i <= 16; i++) { const t = i / 16; g2.lineTo(sx * run * t, lip(t) - 0.28); } g2.lineTo(sx * (run + 0.4), h + 0.2); g2.lineTo(sx * (run + 0.4), -0.2); g2.lineTo(-0.3 * sx, -0.2); g2.closePath(); g2.fill(); }, P2.mix('#b6c3df', C.snowHi, 0.1), { ...SN, lip: 0.5 });   // the bank in the hill's blues, under a pale crest
      P.layer((g2) => { for (let i = 0; i < 9; i++) { const t = 0.08 + i * 0.11; D.ell(g2, sx * run * t, h * t * 0.55 + 0.3, 0.35, 0.12); } }, P2.mix('#8496c2', C.snowHi, 0.2), { ...SN, lip: 0.3 });
      snowShade(P, 0.3); if (sx < 0) P.rim({ width: 0.06, skip: (x0, y0, x1, y1) => y0 < 0.05 && y1 < 0.05 }); };   // the front gets its cut edge from makeCard
    pv.add(makeCard(pts, { ...print, seed: print.seed + side + 3, back: bank(-1), paint: bank(1), folds: ['bottom'] }));
    cheeks.push([pv, side]);
  }
  g.userData.follow = (p) => { const k = sm(0, 0.7, p), kc = sm(0.3, 1, p); dp.rotation.x = -Math.PI / 2 + a * k; for (const [pv, side] of cheeks) pv.rotation.x = side * (Math.PI / 2 - 0.01) * (1 - kc); };
  g.userData.follow(1);
  g.userData.walk = { heightAt: (x, z) => (Math.abs(x) <= w / 2 - 0.1 && z <= 0.1 && z >= -run - 0.1 ? h * Math.min(1, Math.max(0, -z / run)) + 0.1 : null) };
  g.name = 'sled run';
  return g;
}
function buildHill() {
  const hx = -40.5, hz = -97.6, bands = ['#8496c2', '#9dadd2', '#b6c3df', '#ccd6ea'];
  const col = (k) => P2.mix(bands[k], C.snowHi, 0.1), back = hump(27, 8.8, -0.12), firs = FIRS_ON.map(([x, s]) => [x, humpY(27, 8.8, -0.12, x) - 0.25, s]);
  const backPts = P2.fromDrawing((g) => { D.poly(g, back); for (const [x, y, s] of firs) firShape(g, x, y, s); }, { w: 28, h: 12.6, res: 24, name: 'hill' }), crest = back.filter(([, y]) => y > 0.05);
  const backPaint = (P) => { sailPaint(col(0), crest)(P);
    P.layer((g) => { for (const [x, y, s] of firs) firShape(g, x, y, s); }, C.pine, { rim: 0.4, lip: 0.6, rimColor: '#9cc49a' });
    P.layer((g) => { for (const [x, y, s] of firs) for (let k = 0; k < 3; k++) D.poly(g, [[x - (0.75 - k * 0.2) * s, y + (0.95 + k * 0.75) * s], [x + (0.75 - k * 0.2) * s, y + (0.95 + k * 0.75) * s], [x, y + (1.3 + k * 0.75) * s]]); }, C.snowHi, SN); };
  H.stack(hx, hz, [
    { pts: backPts, paint: backPaint, d: 0 },
    { pts: hump(21, 6.8, 0.1), paint: sailPaint(col(1)), d: 1.25, dx: -0.5 },
    { pts: hump(9, 5.0, 0.55), paint: sailPaint(col(2)), d: 2.5, dx: -7.6 },
    { pts: hump(8.5, 4.6, -0.55), paint: sailPaint(col(2)), d: 2.5, dx: 6.2 },
    { pts: hump(7, 3.3, 0.5), paint: sailPaint(col(3)), d: 3.8, dx: -7.0 },
    { pts: hump(7, 3.0, -0.5), paint: sailPaint(col(3)), d: 3.8, dx: 6.8 },
  ], { yaw: 0, res: 0.7 });
  BOXES.push({ x: -40.5, z: -93.2, c: 1, s: 0, hw: 10.8, v0: -5.4, v1: 0 });     // the hill itself: the run's deck is higher, so it wins there
  const node = sledRun(); H.popup(null, null, { node, height: RUN.h, x: RUN.x, z: RUN.z, yaw: RUN.yaw, self: true }); H.walk.add(node);
  for (const s of [-1, 1]) { const [ax, az] = at(RUN.x, RUN.z, RUN.yaw, s * (RUN.w / 2 + 0.1), 0.2), [bx, bz] = at(RUN.x, RUN.z, RUN.yaw, s * (RUN.w / 2 + 0.1), -RUN.run); H.walk.wall(ax, az, bx, bz, { r: 0.3, name: 'sled run' }); }
  for (let i = 0; i <= 10; i++) { const t = i / 10, [x, z] = at(RUN.x, RUN.z, RUN.yaw, 0, -RUN.run * (1 - t)); slope.push([+x.toFixed(2), +(RUN.h * (1 - t) + 0.1).toFixed(2), +z.toFixed(2)]); }
  for (const [x, z] of [[-31.2, -86.6], [-41, -82.8]]) cutout('sled', x, z, (rcut() - 0.5) * 0.6, { wall: 0.4 });
  streetLamp(-29.5, -88.5);
}

// ---- lamps and fences along the paths ------------------------------------------------------------------------------------
function buildPaths() {
  const ok = (x, z, m, gap = 5) => !inZone(x, z, 1.5) && !BOXES.some((b) => inBox(b, x, z, m)) && pathDist(x, z) > 2.2 && GIFT_SPOTS.every(([gx, gz]) => Math.hypot(x - gx, z - gz) > 2.5)
    && lanterns.every((L) => Math.hypot(x - L.x, z - L.z) > gap) && z < 12;
  const fences = [], FW = wOf('fence');
  for (const h of houses) {                                  // a garden fence off the front corner away from the door
    const st = STYLES[h.style], side = st.doorX <= 0 ? 1 : -1, [x, z] = at(h.x, h.z, h.yaw, side * (st.w / 2 + 0.6 + FW / 2), -1.0), [ex, ez] = at(h.x, h.z, h.yaw, side * (st.w / 2 + 0.7 + FW), -1.0);
    if (ok(x, z, 0, 2.8) && ok(ex, ez, 0, 2.8)) { fence(x, z, h.yaw); fences.push([x, z]); }
  }
  for (const [name, p] of Object.entries(PATHS)) {
    let side = name.length % 2 ? 1 : -1, nextLamp = 5, nextFence = 9, s = 0;
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
      for (; nextLamp < s + L; nextLamp += 11) { const u = nextLamp - s, x = ax + tx * u - tz * 2.8 * side, z = az + tz * u + tx * 2.8 * side; if (ok(x, z, 1.2)) { streetLamp(x, z); side = -side; } }
      if (Math.abs(tz) < 0.55) for (; nextFence < s + L - 6; nextFence += 7) {   // fences only along paths that run across the view (never edge-on)
        const u = nextFence - s, fit = (fs) => { const x = ax + tx * u - tz * 2.9 * fs, z = az + tz * u + tx * 2.9 * fs; return ok(x, z, 2.5, 2.8) && ok(x + tx * FW, z + tz * FW, 2.5, 2.8) ? [x, z] : null; };
        const xz = fit(1) || fit(-1); if (!xz || fences.some(([fx, fz]) => Math.hypot(xz[0] - fx, xz[1] - fz) < 14)) continue;
        const [x, z] = xz;
        let yaw = Math.atan2(-tz, tx); if (Math.cos(yaw) < 0) yaw += Math.PI;
        fence(x, z, yaw); fence(x + tx * FW, z + tz * FW, yaw); fences.push([x, z]);
      } else nextFence = Math.max(nextFence, s + L);
      s += L;
    }
  }
  for (const name of ['rink', 'market', 'playground', 'sledHill', 'wishing']) {   // a signpost a few steps along each branch
    const [[ax, az], [bx, bz]] = PATHS[name], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    for (const fs of [1, -1]) {
      const x = ax + tx * 3.5 - tz * 2.6 * fs, z = az + tz * 3.5 + tx * 2.6 * fs;
      if (ok(x, z, 1, 3) && fences.every(([fx, fz]) => Math.hypot(x - fx, z - fz) > 4)) { cutout('signpost', x, z, (rcut() - 0.5) * 0.5, { solid: 0.35 }); break; }
    }
  }
}

// ---- build and update --------------------------------------------------------------------------------------------------
let life = null;
export let buildMs = 0, pieces = 0;      // this part's share of the build, and the hinged pieces it added
export function build(S) {
  const t0 = performance.now(), n0 = H.hinges.length, smoke = [], steam = [];
  prints();
  buildHouses(smoke);
  buildSquare();
  buildMarket(steam);
  buildHill();
  buildPaths();
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 61, wind: [0.9, 0.3] });
  life.puffs({ at: smoke, perEmitter: 4, life: 4.5, rise: 0.45, size: [0.2, 0.5], colors: ['#eef1f8', '#dfe5f2'], night: 1 });
  life.puffs({ at: steam, perEmitter: 3, life: 2.4, rise: 0.28, size: [0.08, 0.22], colors: ['#f6f3ee'], night: 1 });
  life.reset(); H.onRestart(() => life.reset());
  buildMs = Math.round(performance.now() - t0); pieces = H.hinges.length - n0;
}
export function update(t, dt, S) { life?.update(dt); }
