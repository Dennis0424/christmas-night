// Session B owns this file (see PLAN.md): Chapter II, scenes 04-05, midnight outside (story/timeline.js has the times).
// For now: the boy steps out of the door and walks to the road, placeholder shots (behind him rising, a wide view of
// the village, a tilt up to the sky) and Santa's line. Replace the shots; add the bells, fireworks and Santa's pass.
import { toWorld, DOOR_X } from '../parts/house.js';
import { T, MIDNIGHT } from './timeline.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ease = (k) => k * k * (3 - 2 * k);

export function register(S) {
  const [dx, dz] = toWorld(DOOR_X, 1.2);
  S.fade(MIDNIGHT, MIDNIGHT + 1.2, 1, 0);
  S.place(MIDNIGHT, dx, dz);
  S.walk(MIDNIGHT + 2.5, [[-7, -2.6], [-1, -1.6], [0.5, 1.5]]);
  S.shot(T.s04[0], T.s04[0] + 10, (t, k) => ({ pos: mix([dx + 3, 4, dz + 11], [dx + 6, 14, dz + 20], ease(k)), look: mix([dx, 2.5, dz - 4], [-2, 5, -20], ease(k)) }));
  S.shot(T.s04[0] + 10, T.s04[1], (t, k) => ({ pos: mix([-8, 34, 36], [6, 30, 30], ease(k)), look: [0, 4, -34] }));
  S.shot(T.s05[0], T.s05[1], (t, k) => ({ pos: [3, 5, 14], look: mix([0, 6, -30], [0, 26, -60], ease(Math.min(1, k * 2))) }));
  S.text('&ldquo;Ho, ho, ho! Merry Christmas, everyone!&rdquo;', 108, 113, { style: 'line' });
}
