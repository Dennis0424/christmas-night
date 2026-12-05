// Session A owns this file (see PLAN.md): Chapter I, scenes 01-03 in the house's room set (story/timeline.js has the
// times). For now: a placeholder shot over the whole chapter and the doc's text cards at rough times. Replace the
// shots, retime the cards, add the cues (the decorating montage, the lights, the countdown).
import { INTERIOR as I } from '../parts/map.js';
import { T, MIDNIGHT } from './timeline.js';

export function register(S) {
  S.fade(0, 4, 1, 0);                                                          // fade in slowly from black
  S.shot(T.s01[0], T.s03[1], (t, k) => ({ pos: [I.x + 10 - 8 * k, 10, I.z + I.d / 2 + 14], look: [I.x - 2, 2, I.z] }));
  S.text('December 24 &middot; Christmas Eve', 6, 11, { style: 'date' });
  S.text('Christmas is almost here&hellip;', 12, 17);
  S.text('December 24 &middot; Christmas Eve', 60, 66, { style: 'date' });
  [5, 4, 3, 2, 1].forEach((n, i) => S.text(String(n), MIDNIGHT - 5 + i, MIDNIGHT - 4.15 + i, { style: 'count', fadeIn: 0.15, fadeOut: 0.3 }));
  S.fade(MIDNIGHT - 0.5, MIDNIGHT, 0, 1);                                      // a beat of black on the stroke of twelve
}
