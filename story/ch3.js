// Session D owns this file (see PLAN.md): Chapter III, scenes 06-07, the village and the Christmas message
// (story/timeline.js has the times). For now: the boy walks the road to the square, a placeholder glide over the
// village, a wide pull-back over the square, the message, and a last move that lands exactly on the exploration
// camera (S.followPose) so the handoff has no jump. Replace the shots; add the village moments.
import { PATHS } from '../parts/map.js';
import { T } from './timeline.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ease = (k) => k * k * (3 - 2 * k);

const MESSAGE = `<h1>Merry Christmas</h1>
<p>To everyone who finds their way here.</p>
<p><em>No matter where you are, how far you have travelled, or what this year has brought you, may this Christmas fill
your heart with warmth, peace, and happiness.</em></p>
<p>May the coming year bring you new adventures, beautiful memories, and countless reasons to smile.</p>
<small>December 25 &middot; A little Christmas magic, just for you.</small>`;

export function register(S) {
  const [sx, sz] = S.spawn, wide = { pos: [0, 34, -16], look: [0, 10, -63] }, end = S.followPose(sx, sz);
  S.walk(T.s06[0] + 1, [...PATHS.road.slice(1), [sx, sz]]);
  S.shot(T.s06[0], T.s06[1], (t, k) => ({ pos: mix([14, 22, 12], [-6, 26, -24], ease(k)), look: mix([0, 3, -14], [0, 6, -58], ease(k)) }));
  S.shot(T.s07[0], T.s07[1] - 9, (t, k) => ({ pos: mix([0, 14, -40], wide.pos, ease(k)), look: mix([0, 9, -60], wide.look, ease(k)) }));
  S.shot(T.s07[1] - 9, T.s07[1], (t, k) => ({ pos: mix(wide.pos, end.pos, ease(k)), look: mix(wide.look, end.look, ease(k)) }));
  S.text(MESSAGE, 166, 190, { style: 'message', fadeIn: 1.6, fadeOut: 1.6 });
  S.text('The night is yours to explore.', 192, 202, { style: 'title', fadeIn: 1.2, fadeOut: 1.2 });
}
