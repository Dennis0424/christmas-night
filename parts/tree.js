// The big Christmas tree: a crossed fir with garlands, baubles, a gold star and twinkling bulbs.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, C, D } from './common.js';
import { fir, paintFir, bulbsOf } from './firs.js';
import { addBulbs } from './lights.js';

export const TREE = [9, -10];

export function buildTree() {
  const F = fir(P2.rng(7), { w: 9.6, h: 12.6, tiers: 6 }), cy = F.h + 0.5;
  const star = (R, r0) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r0 : R; return [Math.cos(a) * q, cy + Math.sin(a) * q]; });
  const pts = P2.fromDrawing((g) => { D.poly(g, F.pts); D.rect(g, -0.2, F.h - 0.7, 0.4, 0.9); D.poly(g, star(1.05, 0.48)); }, { w: 10.6, h: cy + 1.2, name: 'christmas tree' });
  const paint = paintFir(F, { fancy: true, extra: (P) => { P.layer(star(0.92, 0.42), C.gold, { lip: 1 }); P.glow((g) => D.poly(g, star(0.7, 0.32))); } });
  const h = H.popup(pts, paint, { cross: true, x: TREE[0], z: TREE[1], scale: 1.22, sway: 0.12, solid: 2.6 });
  addBulbs(h.pivot.children[0].children[0], bulbsOf(F));
  H.glowing(h.group); H.lamp(TREE[0] - 0.5, 6, TREE[1] + 4, 0.5, 14);
  return h;
}
