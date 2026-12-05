// The Ice Skating Rink (round 2): on the ice the boy skates. The harness walks him as it does everywhere; on the ice a
// glide follows how he moves and outlasts the keys, so he speeds up as he strides and slides on when they are let go,
// stopping dead against the barriers. He sways side to side as he goes. The ice is the ellipse parts/ground.js prints
// and parts/dressing.js rings with barriers.
import { H } from '../parts/common.js';
import { skate } from '../parts/boy.js';
import { ZONES } from '../parts/map.js';
import { S } from '../story/director.js';

const R = ZONES.rink, A = 9.4, B = 7.2;   // the skating ellipse, a little inside the barriers
export const onIce = (x, z) => ((x - R.x) / A) ** 2 + ((z - R.z) / B) ** 2 < 1;
const UP = 1.6, DOWN = 0.75, CARRY = 0.9;  // glide: how fast it picks up the stride and lets go; the share of the stride kept
const CUT = 20;                            // faster than any run: he was placed (a cut), not skating
const pc = () => window.__papercraft, glide = { x: 0, z: 0 }, last = { x: 0, z: 0, ok: false };
let phase = 0;

export function build() { H.onRestart(() => { glide.x = glide.z = 0; last.ok = false; skate(false, false); }); }
export function update(t, dt) {
  const p = pc()?.heroPos; if (!p || !H.hero || !(dt > 0)) return;
  const ice = S.mode === 'explore' && onIce(p.x, p.z);
  const mx = (p.x - last.x) / dt, mz = (p.z - last.z) / dt, cut = Math.hypot(mx, mz) > CUT;
  let gliding = false;
  if (!ice || !last.ok || cut) { glide.x = glide.z = 0; H.hero.pivot.rotation.z = 0; }
  else {
    const striding = Math.hypot(mx, mz) > 0.5;                                                       // the walk's own move this step
    const k = 1 - Math.exp(-dt * (striding ? UP : DOWN));
    glide.x += ((striding ? mx * CARRY : 0) - glide.x) * k; glide.z += ((striding ? mz * CARRY : 0) - glide.z) * k;
    const x0 = p.x, z0 = p.z, gx = glide.x * dt, gz = glide.z * dt;
    H.walk.move(p, gx, gz);
    if (Math.hypot(p.x - x0, p.z - z0) < Math.hypot(gx, gz) * 0.5) glide.x = glide.z = 0;   // a barrier: stop
    const v = Math.hypot(glide.x, glide.z); phase += v * dt * 0.9;
    gliding = !striding && v > 0.05;
    H.hero.pivot.rotation.z = 0.1 * Math.min(1, v / 4) * Math.sin(phase);                   // the skater's sway
    H.hero.group.position.x = p.x; H.hero.group.position.z = p.z;
  }
  skate(ice && onIce(p.x, p.z), gliding);
  last.x = p.x; last.z = p.z; last.ok = true;
}
