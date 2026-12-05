// The yard's snowman: the generated kit (art/sheets/08-snowman-parts.png, cut into art/cutouts/snowman) stacked as
// layered cards, each a layer in front of the one below: the bottom ball, the middle ball, the head, the scarf round the
// neck, the top hat. Two stick arms stand a layer behind the middle ball on shoulder pivots and wave.
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H, THREE } from './common.js';
import { cutout } from './boy.js';

const NAMES = ['ball-big', 'ball-buttons', 'ball-face', 'scarf-red', 'hat-top', 'arm-left', 'arm-right'];
const A = Object.fromEntries(await Promise.all(NAMES.map(async (n) => [n, await cutout(`snowman/${n}`)])));
const S = 0.0044, PAD = 12, T = 0.04, WAVERS = [];   // world units per sheet px, the cut's clear border (px), card

export function buildSnowman(x, z) {
  const node = new THREE.Group();
  const card = (n, bottom, z, parent = node, dx = 0) => {   // bottom: where the art's own bottom sits, in sheet px
    const img = A[n], m = imageCard(img, { height: img.height * S, paper: H.paper, thickness: T, back: 'mirror', contact: n === 'ball-big' ? 0.22 : 0 });
    m.position.set(dx, (bottom - PAD) * S, z); parent.add(m); return m; };
  card('ball-big', 0, 0);
  card('ball-buttons', 276, 0.06);
  card('ball-face', 510, 0.12);
  card('scarf-red', 322, 0.18);
  card('hat-top', 693, 0.24);
  // the arms: the stick's base at the shoulder, the twigs out and up (arm-left's twigs point right: it is his left arm)
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.55, 1.9, -0.06); node.add(piv); WAVERS.push([piv, s]);
    const img = A[s > 0 ? 'arm-left' : 'arm-right'], w = img.width * S;
    card(s > 0 ? 'arm-left' : 'arm-right', -60, 0, piv, s * (w / 2 - 34 * S));
  }
  return H.popup(null, null, { node, height: 4.1, x, z, yaw: 0.05 });
}

export function animateSnowman(t) {
  for (const [piv, s] of WAVERS) piv.rotation.z = s * (0.05 + 0.2 * Math.sin(t * 2.4 + s));
}
