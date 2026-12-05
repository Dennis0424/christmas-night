// The printed ground: snow washes, torn drifts, the trodden paths with boot prints, the house's floor, sparkles.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, C, TAU } from './common.js';
import { HOUSE, toWorld, DOOR_X } from './house.js';

// the leading line: a trodden path from the door past the snowman to the tree, and one down to the bottom edge
export const path = P2.pathLine([toWorld(DOOR_X, 1.6), [-7, -2.6], [-1, -1.6], [4, -3.4], [7.4, -5.6]]);
export const path2 = P2.pathLine([[-1, -1.6], [1.2, 3], [-2, 9], [2, 16], [0, 28]]);

export function printGround() {
  H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
    washes([C.snowLo, C.snowLo, C.snowHi, C.snowHi, '#bcc7de']);
    for (let k = 0; k < 30; k++) {                                      // drifts: torn pale pieces on a periwinkle shadow
      const cx = -58 + r() * 116, cz = -52 + r() * 80, w = 6 + r() * 10, d = 2 + r() * 3.2, a = r() * 0.6 - 0.3;
      const blob = (ox, oz) => Array.from({ length: 22 }, (_, i) => { const t = i / 22 * TAU, q = 1 + 0.12 * Math.sin(t * 3 + k) + 0.08 * Math.sin(t * 5 + k * 2), u = Math.cos(t) * w / 2 * q, v = Math.sin(t) * d / 2 * q; return [cx + ox + u * Math.cos(a) - v * Math.sin(a), cz + oz + u * Math.sin(a) + v * Math.cos(a)]; });
      torn(blob(0.3, 0.35), P2.rgba(C.snowLo, 0.6), 'rgba(0,0,0,0)'); torn(blob(0, 0), P2.rgba(C.snowHi, 0.85), 'rgba(255,255,255,0.6)');
    }
    for (const p of [path, path2]) { torn(bandOf(p.pts, 1.45), C.path, 'rgba(244,247,253,0.75)'); line(p.pts, 1.2, P2.rgba('#a9b6d4', 0.45)); }
    for (const p of [path, path2]) for (let i = 2, s = 1; i < p.pts.length - 2; i += 2, s = -s) {   // boot prints, left and right
      const [x, z] = p.pts[i], [x1, z1] = p.pts[i + 1], a = Math.atan2(z1 - z, x1 - x), n = 0.32 * s;
      g.save(); g.translate(X(x - Math.sin(a) * n), Z(z + Math.cos(a) * n)); g.rotate(a); g.fillStyle = P2.rgba('#7f8fb8', 0.6);
      g.beginPath(); g.ellipse(0, 0, 0.3 * ppu, 0.15 * ppu, 0, 0, TAU); g.fill(); g.restore();
    }
    g.save(); g.translate(X(HOUSE.x), Z(HOUSE.z)); g.rotate(-HOUSE.yaw); g.scale(ppu, ppu);   // the house's plank floor and a rug by the fire
    g.fillStyle = '#9a6a42'; g.fillRect(-HOUSE.w / 2, -HOUSE.d, HOUSE.w, HOUSE.d);
    g.fillStyle = 'rgba(70,40,22,0.5)'; for (let x = -HOUSE.w / 2 + 0.9; x < HOUSE.w / 2; x += 0.9) g.fillRect(x, -HOUSE.d, 0.07, HOUSE.d);
    g.fillStyle = '#b8392f'; g.beginPath(); g.ellipse(DOOR_X, -0.75, 1.9, 0.6, 0, 0, TAU); g.fill();
    g.strokeStyle = '#f0dfc0'; g.lineWidth = 0.12; g.beginPath(); g.ellipse(DOOR_X, -0.75, 1.5, 0.4, 0, 0, TAU); g.stroke();
    g.restore();
    drifts((x, y) => {                                                  // sparkles gathered in drifts: dots and little crosses
      g.fillStyle = r() < 0.6 ? 'rgba(255,255,255,0.9)' : P2.rgba('#8fa2cf', 0.7); const s = 1.2 + r() * 1.6;
      if (r() < 0.7) { g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); } else { g.fillRect(x - s * 2, y - s * 0.4, s * 4, s * 0.8); g.fillRect(x - s * 0.4, y - s * 2, s * 0.8, s * 4); }
    });
  });
}
