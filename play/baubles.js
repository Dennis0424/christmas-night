// The boy's baubles on the giant tree (round 2): a glass bauble from the market's ornaments hut (play/market.js) is
// hung with E at the tree in the square. The camera turns to it as it drops onto a branch and swings; it stays there
// (kept in this browser, about 20 at most). The story shows the tree as it was printed.
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H, THREE, crossSpots, hangOn } from '../parts/common.js';
import { S } from '../story/director.js';
import { interactable } from './controls.js';
import { TREE, IMG, giantTree } from '../parts/tree.js';
import { goodsArt } from '../parts/village.js';
import * as sound from '../audio/sound.js';

const KEY = 'christmas-night.baubles.v1', SIZE = 2.2, LOOK = 3.5;   // LOOK: seconds the camera watches one go on
const pc = () => window.__papercraft;
const spots = [], hung = [];   // spots: { pivot, swing, phase } in the order they fill; hung: { card, color, t0 }
let holdingColor = null, clock = 0, looking = -1, from = null, fov0 = 0;
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(hung.map((b) => b.color))); } catch { /* not kept */ } };

/** Is he carrying a bauble? */
export const holding = () => holdingColor != null;
/** How many hang on the tree. */
export const count = () => hung.length;
/** The market hands him one. */
export function give(color) { holdingColor = color; }

function bauble(color) {   // the market's printed bauble, hung from its cap
  const c = document.createElement('canvas'); c.width = 140; c.height = 150;
  const g = c.getContext('2d'); g.translate(70, 148); g.scale(300, -300); goodsArt.bauble(g, 0, 0, 1, color);
  const m = imageCard(c, { height: SIZE, paper: H.paper, rim: 0, thickness: 0.04, maxPx: 256 });
  m.position.y = -SIZE; m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return m;
}
function hang(color, t0 = -9) {
  const s = spots[hung.length]; if (!s) return null;
  const card = bauble(color); s.swing.add(card);
  const b = { card, color, t0, s }; hung.push(b); return b;
}

// ---- the camera turns to the new bauble, then gives him back ----------------------------------------------------------
const aim = new THREE.Vector3(), dir = new THREE.Vector3();
function cam(t, dt, ctx) {
  const s = hung[hung.length - 1].s;
  s.pivot.getWorldPosition(aim); aim.y -= SIZE * 0.5; s.pivot.getWorldDirection(dir);
  ctx.camera.position.copy(aim).addScaledVector(dir, 16); ctx.camera.position.y += 2.5; ctx.camera.lookAt(aim);
  if (ctx.camera.fov !== 34) { ctx.camera.fov = 34; ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); ctx.fitShadow(ctx.lights, aim); }
  ctx.setFocus(aim.x, aim.y, aim.z);
}
function stopLooking() {
  looking = -1; H.setCameraController(null);
  H.camera.fov = fov0; H.camera.near = 5; H.camera.updateProjectionMatrix();
  const p = pc().heroPos; pc().place(p.x, p.z);
}
function use() {
  const b = hang(holdingColor, clock); holdingColor = null; if (!b) return;
  save(); sound.chime();
  const p = pc().heroPos; from = [p.x, p.z]; looking = clock; fov0 = H.camera.fov; H.setCameraController(cam);
}

export function build() {
  // on the foliage (the print's greens), low and middle where the camera sees them, filling from the middle out
  const all = crossSpots(IMG, giantTree.userData.card, { per: 20, y0: 0.16, y1: 0.62, gap: 3.0, minU: 1.0, step: 0.5, seed: 7301, ok: (r, g) => g > r + 15 });
  all.sort((a, b) => Math.abs(a.u) + Math.abs(a.y - 10) * 0.6 - (Math.abs(b.u) + Math.abs(b.y - 10) * 0.6));
  for (const s of all) spots.push({ ...hangOn(giantTree, s), phase: s.phase });
  for (const c of saved()) hang(c);
  interactable({ x: TREE[0], z: TREE[1] + 5.4, r: 3, label: 'Hang your bauble on the tree', when: () => S.mode === 'explore' && holdingColor != null && looking < 0 && hung.length < spots.length, use });
  const show = (on) => { for (const s of spots) s.pivot.visible = on; };
  show(false); S.onExplore(() => show(true)); S.onStory(() => { show(false); holdingColor = null; if (looking >= 0) stopLooking(); });
}
export function update(t) {
  clock = t;
  for (const b of hung) {
    const u = t - b.t0, { swing, phase } = b.s;
    swing.rotation.x = u >= 0 && u < 3 ? -1.4 * Math.exp(-6 * u) * (1 + 6 * u) : 0;           // hung: it drops from flat and hangs
    swing.rotation.z = 0.03 * Math.sin(t * 0.9 + phase) + (u >= 0 && u < 4 ? 0.2 * Math.exp(-2 * u) * Math.sin(5 * u) : 0);
  }
  if (looking >= 0) { const p = pc().heroPos; if (t - looking > LOOK || Math.hypot(p.x - from[0], p.z - from[1]) > 0.6) stopLooking(); }
}
