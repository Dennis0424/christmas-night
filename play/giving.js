// Giving presents (round 2): every present found in the Hidden Gifts hunt (play/gifts.js) can be handed to a villager
// with E. It pops up on its hinge between them, they hop and twirl, a cheer and confetti; then it folds away (they took
// it home). How many he has given is kept in this browser.
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C } from '../parts/common.js';
import { S } from '../story/director.js';
import { interactable } from './controls.js';
import { nearest, delight } from '../parts/people.js';
import { foundCount, ART } from './gifts.js';
import { card } from './market.js';
import * as sound from '../audio/sound.js';

const KEY = 'christmas-night.given.v1', pc = () => window.__papercraft;
const boxes = [];   // one present card per print, flat and hidden till given
let given = 0, clock = 0, item = null, shown = null, foldAt = -1, hideAt = -1, sparkle = null, life = null;
try { given = Number(localStorage.getItem(KEY)) || 0; } catch { /* private window */ }
const left = () => foundCount() - given;

function give() {
  const p = item.p; if (!p || shown) return;
  const h = pc().heroPos, dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.max(p.r + 0.5, d / 2) / d, x = p.x + dx * k, z = p.z + dz * k;   // between them
  shown = boxes[given % boxes.length];
  shown.group.position.x = x; shown.group.position.z = z; shown.group.rotation.y = 0;                        // facing the camera, as the hunt's do
  shown.group.visible = true; H.fold(shown, true); foldAt = clock + 2.8;
  delight(p); sound.play('cheer', { x, z }); sound.chime();
  sparkle.spawn([x, 1.2, z], { count: 22, speed: [0.8, 1.6], life: [0.9, 1.4] });
  given++; try { localStorage.setItem(KEY, String(given)); } catch { /* not kept */ }
  card({ title: 'A present for a neighbour', line: left() > 0 ? `${left()} more to give` : 'Every present you found has a home' });
}

export function build() {
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 5311 });
  sparkle = life.bursts({ capacity: 60, cut: 'confetti', colors: [C.gold, C.red, C.cream], size: [0.06, 0.1], gravity: 1.2, drag: 1.6 });
  for (const img of ART) {
    const node = imageCard(img, { height: img.naturalHeight * 0.0043, paper: H.paper, rim: 0, back: 'mirror' });   // as the hunt prints them
    const h = S.keepFlat(H.popup(null, null, { node, height: node.userData.card.height, x: 0, z: -40, yaw: 0, sight: false }));
    h.group.visible = false; boxes.push(h);
  }
  item = interactable({ x: 0, z: 0, r: 0, label: 'Give a present', use: give, when: () => S.mode === 'explore' && !shown && left() > 0 && !!item.p });
  H.onRestart(() => life.reset());
  S.onStory(() => { for (const h of boxes) { H.fold(h, false); h.group.visible = false; } shown = null; foldAt = hideAt = -1; });
}
export function update(t, dt) {
  clock = t; life.update(dt);
  // the villager nearest him: the prompt sits on them, so a stall or a sign nearer still wins
  const h = pc()?.heroPos, p = h && S.mode === 'explore' ? nearest(h.x, h.z, 2.2) : null;
  item.p = p; if (p) { item.x = p.x; item.z = p.z; item.r = p.r + 2.2; }
  if (foldAt > 0 && t > foldAt) { H.fold(shown, false); foldAt = -1; hideAt = t + 1.2; }
  if (hideAt > 0 && t > hideAt) { shown.group.visible = false; shown = null; hideAt = -1; }
}
