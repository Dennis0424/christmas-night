// The boy built from the generated sheet (art/sheets/01-boy-outdoor.png, cut into art/cutouts/boy/ by
// extract_cutouts.py). The front/back and profile prints of each part share one anchor on the doll.
// Show one set of prints at a time so a turn cannot expose a second face or an edge-on copy of a limb.
// Legs and arms swing on hinges, and the scarf streams behind the profile.
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H, THREE } from './common.js';
import { INTERIOR } from './map.js';

const NAMES = ['head-front', 'head-side', 'head-back', 'torso-front', 'torso-side', 'torso-back', 'arm', 'leg', 'scarf-end'];
const load = (n) => { const i = new Image(); i.src = new URL(`../art/cutouts/boy/${n}.png`, import.meta.url).href; return i.decode().then(() => i); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const upright = (img) => {                 // the arm is drawn lying down: stand it up, sleeve on top, mitten below
  const [c, g] = canvas(img.height, img.width); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0); return c; };
const onto = (front, back) => {            // the back's art on a sheet the front's size, tops aligned, centred
  const [c, g] = canvas(front.width, front.height); g.drawImage(back, Math.round((front.width - back.width) / 2), 0); return c; };
const legFront = (leg, w = 146) => {       // no front view of the leg was drawn: the profile cut at the heel's width,
  const [c, g] = canvas(w, leg.height);    // the cut closed with the print's own dark line
  g.drawImage(leg, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#3a2418'; g.fillRect(w - 5, 0, 5, leg.height); return c; };

const S = 0.0037, PAD = 12 * S, T = 0.025, GAP = 0.012, PROFILE = -Math.PI / 2;
const TURN_MARGIN = 0.08;

function artDoll(A) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const frontCards = [], profileCards = [], cameraAt = new THREE.Vector3();
  const card = (img, { s = S, x = 0, y = 0, z = 0, parent = body, back = 'mirror', flipX = false, profile = false } = {}) => {
    const m = imageCard(img, { height: img.height * s, paper: H.paper, thickness: T, back, flipX, contact: 0 });
    m.position.set(x, y, z);
    (profile ? profileCards : frontCards).push(m);
    parent.add(m);
    return m;
  };
  const side = (img, options) => { card(img, { ...options, profile: true }).rotation.y = PROFILE; };

  const coatY = 0.85 - PAD;
  card(A['torso-front'], { y: coatY, back: onto(A['torso-front'], A['torso-back']) });
  side(A['torso-side'], { x: -T, y: coatY });
  // The scarf sits over the collar in both views, with one card thickness between the printed faces.
  const headY = 1.72 - PAD, headFront = 2 * T + GAP;
  card(A['head-front'], { y: headY, z: headFront, back: onto(A['head-front'], A['head-back']) });
  side(A['head-side'], { x: T, y: headY, z: headFront });
  // legs: hips under the hem, a layer behind the coat; the front card cut from the profile, the profile behind it
  const legZ = -(2 * T + GAP * 2), lf = legFront(A.leg);
  const legs = [-0.32, 0.32].map((x) => { const hip = new THREE.Group(); hip.position.set(x, 0.95, legZ); body.add(hip);
    card(lf, { y: -0.95 - PAD, parent: hip, flipX: x < 0 });
    side(A.leg, { x: -x * 0.45, y: -0.95 - PAD, parent: hip }); return hip; });
  // arms: shoulder pivots just outside the coat's edge, tilted out along it; the sleeve's top toward the body
  const armS = 0.95 / (A.arm.width - 24), arm = upright(A.arm);
  const arms = [-0.47, 0.47].map((x) => { const sh = new THREE.Group(); sh.position.set(x, 1.8, 2 * T + GAP); sh.rotation.z = Math.sign(x) * 0.25; body.add(sh);
    const y = -arm.height * armS + 12 * armS;
    card(arm, { s: armS, y, parent: sh, flipX: x > 0 });
    // The narrower profile coat needs the tops of the sleeves closer to its centre plane.
    side(arm, { x: -x * 0.55, y, s: armS, parent: sh }); return sh; });
  // the loose scarf end streams out behind, a profile card on a pivot at the nape, a plane aside from the head's
  const tailS = 0.9 / (A['scarf-end'].width - 24), tw = A['scarf-end'].width * tailS, th = A['scarf-end'].height * tailS;
  const tail = new THREE.Group(); tail.position.set(2 * T, 2.0, headFront - 0.25); body.add(tail);
  const tailH = new THREE.Group(); tailH.rotation.y = PROFILE; tail.add(tailH);
  card(A['scarf-end'], { s: tailS, x: -tw / 2 + 12 * tailS, y: -th / 2, parent: tailH, flipX: true, profile: true });

  // A small dead band keeps the chosen print steady while walking diagonally.
  let showProfile = false;
  for (const m of profileCards) m.visible = false;
  H.onStep(() => {
    g.worldToLocal(H.camera.getWorldPosition(cameraAt));
    const margin = TURN_MARGIN * Math.hypot(cameraAt.x, cameraAt.z);
    const difference = Math.abs(cameraAt.x) - Math.abs(cameraAt.z);
    showProfile = difference > (showProfile ? -margin : margin);
    for (const m of frontCards) m.visible = !showProfile;
    for (const m of profileCards) m.visible = showProfile;
  });

  // the stride: as parts/boy.js (legs linear in distance through the stance, arms opposite, a small bob)
  const stepLen = 1.2, R = stepLen / (2 * 1.25);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, a = gait * R; if (u >= 1) return a * (3 - 2 * u); const e = u * u * (3 - 2 * u); return a * (2 * e - 1); };
  g.userData.stride = (walked, gait) => { const ph = (walked / stepLen) * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.55; arms[1].rotation.x = l1 * 0.55;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait; tail.rotation.x = -0.6 + gait * (0.62 + 0.12 * Math.sin(ph * 2)); };
  return g;
}

/** The hero from the generated art (scene.js ?artboy): the same popup and stride as boy.placeBoy(). */
export async function placeArtBoy() {
  const imgs = await Promise.all(NAMES.map(load)), A = Object.fromEntries(NAMES.map((n, i) => [n, imgs[i]]));
  const doll = artDoll(A);
  const hero = H.popup(null, null, { node: doll, height: 3.1, x: INTERIOR.start[0], z: INTERIOR.start[1], sway: 0.15, scale: 1.25 });
  H.setHero(hero, { stride: doll.userData.stride, surface: () => 'path' });
  return hero;
}
