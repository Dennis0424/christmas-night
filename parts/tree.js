// The giant tree of the village square: the generated fir (art/sheets/11-trees.png, cell 3) as a slotted cross. Its
// lights, gold baubles, garland and star glow at night through a glow mask read from the art's warm yellow inks.
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H } from './common.js';
import { cutout } from './boy.js';
import { ZONES } from './map.js';

export const TREE = ZONES.square.tree, TREE_SCALE = 2.0;   // the giant tree of the village square
export let giantTree = null;                               // its cross card (play/baubles.js hangs the boy's baubles on it)
export const IMG = await cutout('11-trees/fir-giant');

const glowMask = (img) => {                // white where the print is a warm yellow (bulbs, gold, the star), black elsewhere
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const on = p[i + 3] > 128 && p[i] > 200 && p[i + 1] > 160 && p[i + 2] < 140; p[i] = p[i + 1] = p[i + 2] = on ? 255 : 0; p[i + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
};

export function buildTree() {
  const height = 28, node = giantTree = imageCard(IMG, { height, paper: H.paper, cross: true, back: 'mirror', glow: glowMask(IMG), glowColor: '#ffd27a' });
  const h = H.popup(null, null, { node, height, x: TREE[0], z: TREE[1], yaw: Math.PI / 4, sway: 0.08, solid: 2.6 * TREE_SCALE / 1.22 });
  H.glowing(h.group); H.lamp(TREE[0] - 0.5, 10, TREE[1] + 6, 0.8, 24);
  return h;
}
