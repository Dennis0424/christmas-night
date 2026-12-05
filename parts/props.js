// Small pieces (each returns [outline, print]) and snow drifts.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, C, D, SN, snowShade, rnd, between } from './common.js';

const mound = (w, h, lobes = 6, depth = 0.14) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth }), rnd);
const snowCap = (P, share = 0.45, drips = 5) => P.layer((g) => {       // snow on top of a mound-like piece
  const { box, r } = P, y = box.y1 - box.h * share, s = (box.w + 0.4) / drips; g.beginPath(); g.moveTo(box.x0 - 0.2, box.y1 + 0.5); g.lineTo(box.x0 - 0.2, y);
  for (let i = 0; i < drips; i++) g.quadraticCurveTo(box.x0 - 0.2 + (i + 0.5) * s, y - box.h * (0.08 + r() * 0.16), box.x0 - 0.2 + (i + 1) * s, y); g.lineTo(box.x1 + 0.2, box.y1 + 0.5); g.closePath(); g.fill();
}, C.snowHi, { ...SN, lip: 0.8 });
const hump = (w, h, lean = 0) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, k = Math.min(1, Math.abs((0.5 - t) * 2 - lean)); p.push([w / 2 - t * w, h * (1 - Math.pow(k, 1.8))]); } p.push([-w / 2, 0]); return p; };
export const gift = (c, ribbon, w = 1.5, h = 1.3) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(c); D.rect(g, -w / 2, 0, w, h, 0.05);
  g.fillStyle = ink(P2.shade(c, 0.14)); D.rect(g, -w / 2 - 0.08, h - 0.3, w + 0.16, 0.34, 0.06);
  g.fillStyle = ink(ribbon); D.rect(g, -0.13, 0, 0.26, h + 0.04); D.ell(g, -0.26, h + 0.2, 0.28, 0.17, 0.5); D.ell(g, 0.26, h + 0.2, 0.28, 0.17, -0.5);
}, { w: w + 0.4, h: h + 0.5, name: 'gift' });
export const K = {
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
export function drift(x, z, { w = 6, h = 2.8, n = 3 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => { const col = P2.mix('#8ea0c8', C.snowHi, 0.25 + k * 0.3);
    return { pts: P2.roughen(hump(w * (1 - k * 0.12), h * (1 - k * 0.24), k % 2 ? 0.25 : -0.2), rnd), d: k * 0.55, dx: (k - 1) * w * 0.14,
      paint: (P) => { const { box } = P; P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.08), 0.5); P.felt(0.5);
        P.layer((g) => { g.lineWidth = box.h * 0.12; g.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20, px = box.x0 + box.w * (0.08 + 0.84 * t), py = box.h * (0.92 - Math.pow(Math.abs(t - 0.5) * 2, 1.8) * 0.85); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }, P2.mix(col, '#ffffff', 0.5), { ...SN, shadow: 0.4 }); } }; });
  return H.stack(x, z, layers, { solid: w * 0.3 });
}
