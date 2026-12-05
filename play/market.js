// The Christmas Market (round 2): E at the drinks cart and he walks off with a steaming mug of hot chocolate in both
// hands (the doll's mug, boy.js pose 'cocoa') for a while, then it is drunk and his hands are free again.
import { S } from '../story/director.js';
import { interactable } from './controls.js';
import { stalls } from '../parts/village.js';
import * as B from '../parts/boy.js';
import * as sound from '../audio/sound.js';

const HOLD = 25;   // seconds he carries the mug
let until = -1, clock = 0;

export function build() {
  const cart = stalls.find((s) => s.goods === 'hot chocolate'); if (!cart) return;
  interactable({ x: cart.front[0], z: cart.front[1], r: 2.4, label: 'A cup of hot chocolate', when: () => S.mode === 'explore' && until < 0,
    use: () => { until = clock + HOLD; B.pose('cocoa'); sound.chime(); } });
  S.onStory(() => { until = -1; });
}
export function update(t) {
  clock = t;
  if (until >= 0 && t > until) { until = -1; if (B.posing('cocoa')) B.pose('stand'); }   // sat down or went in: leave that pose be
}
