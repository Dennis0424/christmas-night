// Session E. Snowballs: F throws a paper disc on an arc the way the boy faces (eased onto a target just ahead of him,
// so a fight is fun); it lands in a puff of white paper bits. Exploration only.
//   addTarget({ x, z, r, h, team, onHit })   something a snowball can hit; move it by setting .x / .z, .off = true
//                                            ignores it; onHit({ x, y, z, team }) on a hit; balls skip their own team
//   throwBall(from, to, { team, y })         anyone's throw (the playground kids): from [x, y, z] to the point [x, z],
//                                            arriving at height y
// Every landing (on the page, a target or a solid) also calls people.hitAt?.(x, z): session D's residents react.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, SN, THREE } from '../parts/common.js';
import { onThrow } from './controls.js';
import * as people from '../parts/people.js';

const G = 26, R = 0.32, SPEED = 15, POOL = 10;      // gravity, the ball's radius, the player's throw speed
const targets = [], balls = [];
let S = null, life = null, puff = null, clock = 0, lastThrow = -9;

export function addTarget(o) { const t = { r: 1, h: 4, team: '', ...o }; targets.push(t); return t; }

// one printed disc, stamped on every ball in the pool
function ballCard(materials) {
  const rr = P2.rng(5101), pts = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, k = 1 + (rr() - 0.5) * 0.08; pts.push([Math.cos(a) * R * k, Math.sin(a) * R * k]); }
  return makeCard(pts, { paper: H.paper, materials, seed: 5101, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 90, folds: [], back: 'mirror', contact: { amount: 0 },
    paint: (P) => { P.gradient('#ffffff', C.snowLo, 0.6); P.felt(0.4);
      P.layer((g) => { D.ell(g, -0.08, 0.09, 0.13, 0.09); D.ell(g, 0.1, -0.06, 0.09, 0.07); }, C.snowHi, { ...SN, depth: 0.5 });
      P.innerShade('#4f66a6', { alpha: 0.4, blurPx: 5 }); } });
}

/** A throw from anyone: from [x, y, z] to the page point to = [x, z], arriving at height y. */
export function throwBall(from, to, { team = '', y = 0 } = {}) {
  const b = balls.find((q) => !q.on); if (!b) return null;
  const dx = to[0] - from[0], dz = to[1] - from[2], d = Math.hypot(dx, dz), T = THREE.MathUtils.clamp(d / SPEED, 0.3, 1.1);
  Object.assign(b, { on: true, team, x: from[0], y: from[1], z: from[2], vx: dx / T, vz: dz / T, vy: (y - from[1] + 0.5 * G * T * T) / T, spin: 0, ws: (dx > 0 ? -1 : 1) * 9 });
  b.m.visible = true; return b;
}

// the player's throw: straight ahead, or onto a target within ~25 deg of it and 3-20 units away
function playerThrow({ from, dir }) {
  if (S?.mode !== 'explore' || clock - lastThrow < 0.35) return;
  lastThrow = clock;
  let best = null, bs = Infinity;
  for (const t of targets) {
    if (t.off || t.team === 'me') continue;
    const dx = t.x - from[0], dz = t.z - from[2], d = Math.hypot(dx, dz), c = (dx * dir[0] + dz * dir[1]) / (d || 1);
    if (d > 3 && d < 20 && c > 0.9 && d / c < bs) { best = t; bs = d / c; }
  }
  const start = [from[0] + dir[0] * 0.7, from[1], from[2] + dir[1] * 0.7];
  if (best) throwBall(start, [best.x, best.z], { team: 'me', y: Math.min(best.h * 0.75, 2.6) });
  else throwBall(start, [start[0] + dir[0] * 13, start[2] + dir[1] * 13], { team: 'me', y: 0 });
}

function land(b, t) {
  b.on = false; b.m.visible = false;
  puff.spawn([b.x, Math.max(0.25, b.y), b.z], { count: 14, speed: [0.25, 0.7], life: [0.45, 0.85], upBoost: 0.9 });
  t?.onHit?.({ x: b.x, y: b.y, z: b.z, team: b.team });
  people.hitAt?.(b.x, b.z);
}

export function build(s) {
  S = s;
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 5103 });
  puff = life.bursts({ capacity: 160, cut: 'flake', colors: ['#ffffff', '#f3f6fc', '#dfe7f6'], size: [0.05, 0.09], gravity: 1.3, drag: 2.6 });
  let first = null;
  for (let i = 0; i < POOL; i++) {
    const m = ballCard(first?.material); first ??= m;
    m.visible = false; m.castShadow = true; H.scene.add(m); balls.push({ m, on: false });
  }
  onThrow(playerThrow);
  H.onRestart(() => life.reset());
  S.onStory(() => { for (const b of balls) { b.on = false; b.m.visible = false; } });
}

export function update(t, dt) {
  clock = t; life.update(dt);
  for (const b of balls) {
    if (!b.on) continue;
    b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.spin += b.ws * dt;
    b.m.position.set(b.x, b.y, b.z); b.m.quaternion.copy(H.camera.quaternion); b.m.rotateZ(b.spin);   // a disc turned to the eye, tumbling
    const hit = targets.find((q) => !q.off && q.team !== b.team && Math.hypot(b.x - q.x, b.z - q.z) < q.r + R && b.y < (q.y0 || 0) + q.h);
    if (hit) land(b, hit);
    else if (b.y < R || (b.y < 1.6 && b.vy < 0 && H.walk.why(b.x, b.z, 0, false))) land(b, null);   // the page, or low on a wall or a tree (a snow fort is cleared)
  }
}
