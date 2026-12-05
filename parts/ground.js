// The printed ground: snow washes, torn drifts, the trodden paths with boot prints (parts/map.js), the trampled square
// and play areas, the rink's ice, the house's floor, sparkles.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, C, TAU } from './common.js';
import { HOUSE, toWorld, DOOR_X } from './house.js';
import { BOUNDS, PATHS, ZONES } from './map.js';

// the leading lines: from the door to the road, the road to the square, and the branches to every zone
const LINES = [P2.pathLine([toWorld(DOOR_X, 1.6), [-7, -2.6], PATHS.road[0]]), ...Object.values(PATHS).map((p) => P2.pathLine(p))];

export function printGround() {
  H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
    const B = BOUNDS, n = Math.round(30 * ((B.x1 - B.x0) * (B.z1 - B.z0)) / (116 * 80));
    const blob = (cx, cz, w, d, a, k, ox = 0, oz = 0) => Array.from({ length: 22 }, (_, i) => { const t = i / 22 * TAU, q = 1 + 0.12 * Math.sin(t * 3 + k) + 0.08 * Math.sin(t * 5 + k * 2), u = Math.cos(t) * w / 2 * q, v = Math.sin(t) * d / 2 * q; return [cx + ox + u * Math.cos(a) - v * Math.sin(a), cz + oz + u * Math.sin(a) + v * Math.cos(a)]; });
    washes([C.snowLo, C.snowLo, C.snowHi, C.snowHi, '#bcc7de']);
    for (let k = 0; k < n; k++) {                                       // drifts: torn pale pieces on a periwinkle shadow
      const cx = B.x0 + 6 + r() * (B.x1 - B.x0 - 12), cz = B.z0 + 6 + r() * (B.z1 - B.z0 - 12), w = 6 + r() * 10, d = 2 + r() * 3.2, a = r() * 0.6 - 0.3;
      torn(blob(cx, cz, w, d, a, k, 0.3, 0.35), P2.rgba(C.snowLo, 0.6), 'rgba(0,0,0,0)'); torn(blob(cx, cz, w, d, a, k), P2.rgba(C.snowHi, 0.85), 'rgba(255,255,255,0.6)');
    }
    // trampled ground where people gather: the square, the market lane, the playground
    const S = ZONES.square, M = ZONES.market, Pg = ZONES.playground;
    torn(blob(S.x, S.z, S.r * 2.1, S.r * 1.9, 0, 3), C.path, 'rgba(244,247,253,0.75)');
    torn(blob(M.x, M.z, M.x1 - M.x0, 7, 0, 5), C.path, 'rgba(244,247,253,0.75)');
    torn(blob(Pg.x, Pg.z, Pg.x1 - Pg.x0 - 4, Pg.z1 - Pg.z0 - 4, 0.2, 7), P2.mix(C.path, C.snowHi, 0.4), 'rgba(244,247,253,0.75)');
    const Rk = ZONES.rink;                                              // the rink: pale ice with skate scratches
    torn(blob(Rk.x, Rk.z, 21, 16.4, 0, 9), '#c4d3ec', 'rgba(255,255,255,0.85)');
    torn(blob(Rk.x, Rk.z, 17, 12.6, 0, 13), '#d6e2f3', 'rgba(255,255,255,0.6)');
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.07 * ppu;
    for (let k = 0; k < 14; k++) { const a0 = r() * TAU; g.beginPath(); g.ellipse(X(Rk.x), Z(Rk.z), (3 + r() * 6) * ppu, (2.2 + r() * 4.4) * ppu, (r() - 0.5) * 0.3, a0, a0 + 0.8 + r() * 1.6); g.stroke(); }
    for (const p of LINES) { torn(bandOf(p.pts, 1.45), C.path, 'rgba(244,247,253,0.75)'); line(p.pts, 1.2, P2.rgba('#a9b6d4', 0.45)); }
    for (const p of LINES) for (let i = 2, s = 1; i < p.pts.length - 2; i += 2, s = -s) {   // boot prints, left and right
      const [x, z] = p.pts[i], [x1, z1] = p.pts[i + 1], a = Math.atan2(z1 - z, x1 - x), o = 0.32 * s;
      g.save(); g.translate(X(x - Math.sin(a) * o), Z(z + Math.cos(a) * o)); g.rotate(a); g.fillStyle = P2.rgba('#7f8fb8', 0.6);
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
