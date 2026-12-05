// Firs: tiered, every tier its own cut layer with a snow cap; the big one carries garlands, baubles and a star.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, C, D, SN, rnd, between } from './common.js';
import { LIGHTS } from './lights.js';

export function fir(r, { w, h, tiers = 4 }) {
  const tw = w * 0.13, tH = h * 0.1, th = (h - tH) / tiers, T = [];
  for (let i = 0; i < tiers; i++) T.push({ hw: (w / 2) * (1 - (i / tiers) * 0.7) * (0.95 + r() * 0.1), yb: tH + i * th * 0.94 });
  T.forEach((t, i) => { t.yv = i + 1 < tiers ? T[i + 1].yb : h; t.top = i + 1 < tiers ? T[i + 1].yb + (h - T[i + 1].yb) * 0.55 : h; });
  const R = [[tw / 2, 0], [tw / 2, tH * 0.9], [T[0].hw * 0.5, T[0].yb - th * 0.03]];
  T.forEach((t, i) => { R.push([t.hw, t.yb + th * 0.08], [t.hw * 0.97, t.yb + th * 0.2]); if (i + 1 < tiers) R.push([T[i + 1].hw * 0.6, t.yv + th * 0.04]); });
  R.push([0.02, h]);
  return { pts: [...R, ...R.slice().reverse().map(([x, y]) => [-x, y])], T, tw, tH, th, w, h };
}
const tierEdge = (F, t, y) => t.hw * 1.05 * (t.top + 0.5 - y) / (t.top + 0.5 - t.yb);      // a tier's half-width at height y
export const paintFir = (F, { green = C.pine, fancy = false, extra = null } = {}) => (P) => {
  const { r } = P;
  P.fill(P2.shade(green, -0.22)); P.felt(1);
  P.layer((g) => g.fillRect(-F.tw / 2 - 0.05, -1, F.tw + 0.1, F.tH + 1 + F.th * 0.3), C.trunk, { lip: 0.6 });
  F.T.forEach((t, k) => {
    const n = Math.max(3, Math.round(t.hw * 2 / (F.w * 0.2))), sw = t.hw * 2.1 / n, dep = Math.min(sw * 0.3, F.th * 0.14), x0 = -t.hw * 1.05;
    P.layer((g) => { g.beginPath(); g.moveTo(x0, t.yb + dep); for (let i = 0; i < n; i++) g.quadraticCurveTo(x0 + (i + 0.5) * sw, t.yb - dep, x0 + (i + 1) * sw, t.yb + dep); g.lineTo(0, t.top + 0.5); g.closePath(); g.fill(); },
      k % 2 ? P2.mix(green, '#7fae7a', 0.16) : green, { rim: 0.5, lip: 0.7, rimColor: '#9cc49a' });
    const band = t.yv - t.yb, ys = t.yb + band * (fancy ? 0.64 : 0.46);
    P.draw((g) => {                                                   // needle dashes in the green fringe
      for (const [col, m] of [[P2.mix(green, '#dfe9a8', 0.5), 5], [P2.shade(green, -0.4), 4]]) { g.fillStyle = col;
        for (let i = 0; i < m; i++) { const u = (r() - 0.5) * 1.5, y = t.yb + dep * 1.6 + r() * (ys - t.yb) * 0.6; P2.fillLeaf(g, u * tierEdge(F, t, y) * 0.8, y, band * 0.2, -Math.PI / 2 + u * 0.5, 0.18); } }
    });
    P.layer((g) => {                                                  // the snow lying on this tier: a drippy lower edge
      const a = tierEdge(F, t, ys) * 0.97, m = Math.max(2, Math.round(a * 2 / (F.w * 0.22))), s = a * 2 / m;
      g.beginPath(); g.moveTo(-a, ys + 0.04); for (let i = 0; i < m; i++) g.quadraticCurveTo(-a + (i + 0.5) * s, ys - (0.1 + r() * 0.2) * band, -a + (i + 1) * s, ys + 0.04); g.lineTo(0, t.top + 0.5); g.closePath(); g.fill();
    }, C.snowHi, { ...SN, lip: 0.8 });
  });
  if (fancy) {
    F.T.forEach((t, k) => {                                           // a gold garland swagged across every tier
      const band = t.yv - t.yb, s = k % 2 ? 1 : -1, y0 = t.yb + band * 0.5, y1 = t.yb + band * 0.2, a0 = tierEdge(F, t, y0) * 0.92, a1 = tierEdge(F, t, y1) * 0.92;
      P.layer((g) => { g.lineWidth = 0.17; g.beginPath(); g.moveTo(-s * a0, y0); g.quadraticCurveTo(0, y1 - band * 0.16, s * a1, y1); g.stroke(); }, C.gold, { lip: 0.8, depth: 0.6 });
    });
    const B = baubles(F);
    P.layer((g) => { for (const [x, y, c] of B) { g.fillStyle = c; D.ell(g, x, y, 0.3, 0.3); } }, C.red, { lip: 1, depth: 0.8 });
    P.draw((g) => { for (const [x, y] of B) { g.fillStyle = C.gold; g.fillRect(x - 0.08, y + 0.27, 0.16, 0.12); g.fillStyle = 'rgba(255,255,255,0.75)'; D.ell(g, x - 0.1, y + 0.1, 0.07, 0.05, -0.6); } });
  }
  if (extra) extra(P);
  P.innerShade(P2.shade(green, -0.6), { alpha: 0.3, blurPx: 10 });
};
// decorations of the big tree, from its tiers alone (so the print and the 3D bulbs agree)
const BAUBLE = [C.red, C.gold, C.cream, C.blue];
function baubles(F) { const out = []; F.T.forEach((t, k) => { const band = t.yv - t.yb, n = Math.max(1, Math.round(t.hw / 1.05)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1 + (k % 2 ? 0.12 : -0.12), y = t.yb + band * (0.22 + 0.12 * ((i + k) % 2)); out.push([u * tierEdge(F, t, y) * 0.8, y, BAUBLE[(i + k * 3) % 4]]); } }); return out; }
export function bulbsOf(F) { const out = []; F.T.forEach((t, k) => { const band = t.yv - t.yb, y = t.yb + band * 0.74, a = tierEdge(F, t, y) * 0.86, n = Math.max(2, Math.round(a * 2 / 0.95)); for (let i = 0; i <= n; i++) out.push([-a + (2 * a * i) / n, y + Math.sin((i / n) * Math.PI) * band * 0.08, LIGHTS[(i + k * 2) % LIGHTS.length]]); }); return out; }

// the forest: five fir prints stamped on many crosses (varied in size and turn)
let FIRS = [];
export function printFirs() {
  FIRS = Array.from({ length: 5 }, (_, i) => { const h = 7.4 + i * 0.9, F = fir(rnd, { w: h * between(0.54, 0.62), h, tiers: i > 2 ? 5 : 4 }); return { pts: F.pts, m: H.printed(F.pts, paintFir(F, { green: i % 2 ? C.pineB : C.pine }), { cross: true, res: 0.8 }) }; });
}
export const pine = (x, z, s = 1) => { const p = FIRS[Math.floor(rnd() * FIRS.length)]; return H.popup(p.pts, null, { materials: p.m, cross: true, x, z, scale: s * between(0.85, 1.15), sway: 0.35, solid: 0.6 }); };
