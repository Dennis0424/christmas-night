// The house: a log cabin box fold with an open arch, the fireplace standing just inside it (the front wall stands on
// the hinge line, the box runs back from it).
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { H, C, EVE, D, TAU, SN } from './common.js';
import { LIGHTS, addBulbs } from './lights.js';

export const HOUSE = { x: -11, z: -7, yaw: 0.3, w: 10, d: 6.6, wallH: 5.2, roofH: 3.4 };
export const toWorld = (lx, lz) => [HOUSE.x + lx * Math.cos(HOUSE.yaw) + lz * Math.sin(HOUSE.yaw), HOUSE.z - lx * Math.sin(HOUSE.yaw) + lz * Math.cos(HOUSE.yaw)];
export const DOOR = { x0: -3.7, x1: 0.7, y0: 0.14, yr: 2.6, ry: 1.5 }, DOOR_X = (DOOR.x0 + DOOR.x1) / 2;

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
export function buildHouse() {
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
  const [lx, lz] = toWorld(DOOR_X, -0.7); FIRE_LAMP = H.lamp(lx, 1.5, lz, 1.5, 15) - 1;                            // the fire's light, spilling out of the arch
  const c = Math.cos(HOUSE.yaw), s = Math.sin(HOUSE.yaw);
  H.walk.block((x, z) => { const dx = x - HOUSE.x, dz = z - HOUSE.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < w / 2 + 0.5 && v > -d - 0.5 && v < 0.6; });
  return house;
}

// the fire flickers, and its light with it
let FIRE_LAMP = 0;
export function animateHouse(t) {
  const flick = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 7.3 + 1) + 0.12 * Math.sin(t * 23);
  FLAMES.forEach((f, i) => { f.rotation.z = 0.16 * Math.sin(t * (6 + i * 1.7) + i * 2); f.userData.setGlow(1.25 * flick); });
  const L = H.lampLights[FIRE_LAMP]; if (L) L.intensity = EVE.lamp * L.userData.k * flick;
}
