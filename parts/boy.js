// The boy ("me"): full-body cards for walking and gestures, with a jointed paper doll for views without a print.
// Both use the same paper hinge.
//   pose(name, { look, face })   name: stand | walk | type | turn | sit | mug | cocoa | carry | tree | lookUp | reach | wave
//                                look: head tilt (rad, negative = up); face: a world yaw to turn him to (null = his heading)
//                                seat: the height of what he sits on (world units, seated poses; default the chair and sofa)
//                                the seated ones (type, turn, sit, mug) are for the jumper: the coat's skirt would cross his legs
//   outfit('indoor' | 'outdoor')
//   carry(node | null)           put a construction in his hand at his side (the indoor tree), null drops it
//   skate(on, gliding)           wear skates on the rink and switch to the glide print after a push
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H, C, D, THREE } from './common.js';
import { INTERIOR } from './map.js';

export const HERO_AT = INTERIOR.start;   // the story opens with him at his desk
const BOY_HEIGHT = 3.1, STEP_LENGTH = 1.2, HERO_SCALE = 1.25;
// seated prints: where his seat is, as a share of the print's height up from his soles; the print is lifted so that
// line rests on the seat (a chair or the sofa ~1.2 high in the world), and his feet hang the way a child's do
const SEAT_LINE = { 'type-back': 0.22, 'type-side': 0.2, 'turn-side': 0.18, 'sit-front': 0.22, 'mug-front': 0.18, 'mug-lookup': 0.18, 'mug-side': 0.08 }, SEAT_Y = 1.2;
// text in a print: the print's y runs up, so flip it back for the glyphs (size in shape units)
export function printText(g, s, x, y, size, color, { font = 'Georgia, serif', weight = '', align = 'center', italic = false } = {}) {
  g.save(); g.translate(x, y); g.scale(0.01, -0.01); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.font = `${italic ? 'italic ' : ''}${weight} ${Math.round(size * 100)}px ${font}`; g.fillText(s, 0, 0); g.restore();
}

// ---- the art: sheets 01 (outdoors) and 02 (indoors), cut into art/cutouts by extract_cutouts.py ----------------------
// One function per printed piece, each an imageCard at one print scale (never stretched). heroDoll lays them out:
// every pivot, layer and offset is there, in world units.
/** A cut-out of art/cutouts (p: '<sheet>/<piece>'), decoded. */
export const cutout = (p) => { const i = new Image(); i.src = new URL(`../art/cutouts/${p}.webp`, import.meta.url).href; return i.decode().then(() => i); };
const STEP_PHASES = ['contact', 'pass', 'opposite', 'return'];
const WALK_FRAMES = {
  front: STEP_PHASES.map((phase) => `walk-front-${phase}`),
  side: ['walk-contact', 'walk-pass', 'walk-opposite', 'walk-pass'],
  back: STEP_PHASES.map((phase) => `walk-back-${phase}`),
};
const BODY_FRAMES = ['stand-front', 'stand-side', 'stand-back', ...new Set(WALK_FRAMES.side)];
const FRONT_BACK_FRAMES = [...WALK_FRAMES.front, ...WALK_FRAMES.back];
const CARRY_FRAMES = ['box', 'tree'].flatMap((prop) => ['stand', ...STEP_PHASES.slice(0, 3)].map((phase) => `${prop}-${phase}`));
const SKATE_FRAMES = ['skate-front', 'skate-push', 'skate-glide', 'skate-back'];
const SHEETS = {
  outdoor: ['01-boy-outdoor', ['head-front', 'head-side', 'head-back', 'torso-front', 'torso-side', 'torso-back', 'arm', 'leg', 'scarf-end']],
  indoor: ['02-boy-indoor', ['head-front', 'head-side', 'head-back', 'torso-front', 'torso-side', 'torso-back', 'arm', 'leg-side', 'leg-front']],
  outdoorPoses: ['01-boy-outdoor-poses', BODY_FRAMES],
  indoorPoses: ['02-boy-indoor-poses', BODY_FRAMES],
  outdoorFrontBack: ['01-boy-outdoor-front-back-walk', FRONT_BACK_FRAMES],
  // The indoor walk-back-return cutout comes from 02-boy-indoor-front-back-walk-alternate.png.
  indoorFrontBack: ['02-boy-indoor-front-back-walk', FRONT_BACK_FRAMES],
  outdoorCocoa: ['01-boy-outdoor-cocoa-poses', BODY_FRAMES],
  outdoorCocoaFrontBack: ['01-boy-outdoor-cocoa-front-back-walk', FRONT_BACK_FRAMES],
  outdoorSkate: ['01-boy-outdoor-skate', SKATE_FRAMES],
  indoorDesk: ['02-boy-indoor-desk', ['type-back', 'type-side', 'turn-side', 'sit-front']],
  indoorCarry: ['02-boy-indoor-carry', CARRY_FRAMES],
  indoorGestures: ['02-boy-indoor-gestures', ['mug-front', 'mug-lookup', 'mug-side', 'reach-back', 'reach-side', 'look-up']],
};
const IMG = Object.fromEntries(Object.keys(SHEETS).map((name) => [name, {}]));
await Promise.all([...Object.entries(SHEETS).flatMap(([o, [dir, names]]) => names.map(async (n) => { IMG[o][n] = await cutout(`${dir}/${n}`); })),
  cutout('12-decorations/mug').then((i) => { IMG.mug = i; })]);

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const upright = (img) => { const [c, g] = canvas(img.height, img.width); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0); return c; };   // sleeve on top
const onto = (front, back) => { const [c, g] = canvas(front.width, front.height); g.drawImage(back, Math.round((front.width - back.width) / 2), 0); return c; };   // tops aligned
const cropTop = (img, px) => { const [c, g] = canvas(img.width, img.height - px); g.drawImage(img, 0, -px); return c; };
// no front view of the boot was drawn: the profile cut at the heel's width, the cut closed with the print's own dark line
const cutAt = (img, w) => { const [c, g] = canvas(w, img.height); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#3a2418'; g.fillRect(w - 5, 0, 5, img.height); return c; };
const ARM = { outdoor: upright(IMG.outdoor.arm), indoor: IMG.indoor.arm };
const LEG = { outdoor: cutAt(IMG.outdoor.leg, 146), indoor: cropTop(IMG.indoor['leg-front'], 35) };   // the trousers' top runs just under the jumper
const LEG_SIDE = { outdoor: IMG.outdoor.leg, indoor: cropTop(IMG.indoor['leg-side'], 35) };
/** An image's opaque rows ([x0, x1] or null) and extent in pixels, read from its alpha. */
const outlines = new WeakMap();
export function outline(img) {
  if (outlines.has(img)) return outlines.get(img);
  const [c, g] = canvas(img.width, img.height); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, rows = [];
  let y0 = -1, y1 = -1, x0 = 1e9, x1 = -1;
  for (let y = 0; y < c.height; y++) { let a = -1, b = -1; for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 110) { if (a < 0) a = x; b = x; }
    rows.push(a < 0 ? null : [a, b]); if (a >= 0) { if (y0 < 0) y0 = y; y1 = y; x0 = Math.min(x0, a); x1 = Math.max(x1, b); } }
  const e = { rows, y0, y1, x0, x1, W: img.width, H: img.height }; outlines.set(img, e); return e;
}
/** A second card from the same print (geometry and materials shared; clone() drops the cut-out shadow). */
export function twin(m) {
  const c = m.clone(), a = []; m.traverse((o) => a.push(o)); let i = 0; c.traverse((o) => { o.customDepthMaterial = a[i++].customDepthMaterial; }); return c;
}

const S = 0.0037, ARM_S = 0.0032, T = 0.03, GAP = 0.012;   // print scales (world units per pixel), card thickness, layer gap
const prints = new Map();   // one print per image and facing, twinned for every further card
const print = (img, { s = S, back = 'mirror', flipX = false } = {}) => {
  const key = `${flipX}${s}`, by = prints.get(img) ?? new Map(), first = by.get(key); prints.set(img, by);
  const m = first ? twin(first) : imageCard(img, { height: img.height * s, paper: H.paper, rim: 0, thickness: T, back, flipX, contact: 0 });
  if (!first) by.set(key, m);
  Object.assign(m.userData, { src: img, s, flipX }); return m;
};
export const ART = {
  /** the head (o: 'outdoor' | 'indoor'): his face, the back of his head printed behind it, and its profile */
  head: (o) => print(IMG[o]['head-front'], { back: onto(IMG[o]['head-front'], IMG[o]['head-back']) }),
  headSide: (o) => print(IMG[o]['head-side']),
  /** the coat or the jumper, its back printed behind it, and its profile */
  torso: (o) => print(IMG[o]['torso-front'], { back: onto(IMG[o]['torso-front'], IMG[o]['torso-back']) }),
  torsoSide: (o) => print(IMG[o]['torso-side']),
  /** an arm hanging from the shoulder (sleeve and mitten, or sleeve and hand); flipX for his left, thumb in */
  arm: (o, flipX = false) => print(ARM[o], { s: ARM_S, flipX }),
  /** a leg from the front and from the side */
  leg: (o, flipX = false) => print(LEG[o], { flipX }),
  legSide: (o) => print(LEG_SIDE[o]),
  /** the loose end of the red scarf (1 long), flipped so its knot end leads */
  scarfTail: () => print(IMG.outdoor['scarf-end'], { s: 1 / 411, flipX: true }),
  /** the mug of cocoa (0.45 tall) */
  mug: () => print(IMG.mug, { s: 0.45 / IMG.mug.height }),
  /** the box of decorations he carries (0.6 tall; not on a sheet, so drawn here) */
  box() {
    const [pts, paint] = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink('#b98a5a'); D.rect(gg, -0.36, 0, 0.72, 0.56, 0.03); gg.fillStyle = ink('#a5774a'); D.rect(gg, -0.39, 0.46, 0.78, 0.14, 0.03);
      gg.fillStyle = ink(C.red); D.rect(gg, -0.3, 0.12, 0.6, 0.26, 0.03); }, { w: 0.85, h: 0.65, name: 'box' });
    return [pts, (P) => { paint(P); P.draw((gg) => { printText(gg, 'CHRISTMAS', 0, 0.3, 0.085, C.cream, { weight: 'bold' }); printText(gg, 'Decorations', 0, 0.19, 0.08, C.cream, { italic: true }); }); }];
  },
  steam: () => [P2.fromDrawing((gg) => P2.fillLimb(gg, 0, 0.04, 0.13, 0.2, -0.02, 0.4, 0.11, 0.05), { w: 0.5, h: 0.5, name: 'steam' }),
    (P) => { P.gradient('#ffffff', '#e6ecf6', 0); P.innerShade('#9aa6c4', { alpha: 0.3, blurPx: 4 }); }],
};

// ---- the doll: each part a T of two cards (mechanisms.md section 12) on hip, shoulder and neck pivots -----------------
// Front cards in layers a thickness and a gap apart: the head in front, then the arms, the torso on the centre plane,
// the legs behind. Every profile card stands wholly behind the torso's front, the torso's and the head's a plane aside
// each way so they never meet. He shows one card of each T at a time (update): the fronts (their backs printed with his
// back) while seen more from the front or behind, the profiles while seen more from the side, so a turn never shows a
// second face beside the first nor a card edge-on as a thin line.
const L = T + GAP, PROFILE = -Math.PI / 2;   // a layer; a profile card's +x points forward (+z)
const NECK = 1.9, HIP = 0.95;
// per outfit: where the torso's hem sits (the jumper's above the hips, so he sits), the head's bottom under the torso's
// top, the shoulders [x, below the top, outward lean] and the hips' x (the leg's half-width and a gap)
const RIG = { outdoor: { hem: 0.85, chin: 0.25, arm: [0.47, 0.12, 0.25], hip: 0.3 }, indoor: { hem: 1.0, chin: 0.18, arm: [0.45, 0.12, 0.12], hip: 0.27 } };
const doll = {};   // the parts the poses move (filled by heroDoll)

function fullBodyFigure(body, outfit, height) {
  const group = new THREE.Group();
  group.name = `${outfit} boy poses`;
  body.add(group);
  const prints = { ...IMG[`${outfit}Poses`], ...IMG[`${outfit}FrontBack`] };
  if (outfit === 'outdoor') {
    for (const [name, img] of Object.entries({ ...IMG.outdoorCocoa, ...IMG.outdoorCocoaFrontBack })) prints[`cocoa-${name}`] = img;
    Object.assign(prints, IMG.outdoorSkate);
  } else {
    Object.assign(prints, IMG.indoorDesk, IMG.indoorCarry, IMG.indoorGestures);
  }
  const poses = Object.fromEntries(Object.entries(prints).map(([name, img]) => {
    const { rows, x0, x1, y0, y1 } = outline(img);
    const seated = /^(type-|turn-|sit-|mug-)/.test(name);
    const tree = name.startsWith('tree-');
    // Match the boy's standing proportions. A seated print is shorter, and the fir tip stands above his hair.
    const scale = height * (seated ? 0.82 : tree ? 1.075 : 1) / (y1 - y0 + 1);
    const [left, right] = rows[y0 + Math.round((y1 - y0) * 0.3)] || [x0, x1];
    // The tree and raised arm extend the outline past his face.
    const centre = tree || name.startsWith('reach-') ? x0 + (x1 - x0) * 0.33 : (left + right) / 2;
    const m = print(img, { s: scale });
    m.name = name;
    m.position.set(((img.width - 1) / 2 - centre) * scale, -(img.height - y1 - 1) * scale, 0);
    if (SEAT_LINE[name] != null) m.userData.seatAt = SEAT_LINE[name] * (y1 - y0 + 1) * scale;
    m.visible = false;
    group.add(m);
    return [name, m];
  }));
  return { group, poses };
}

const heroDoll = () => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const cards = [], lists = { outdoor: [], indoor: [] };
  const pivot = (x, y, z, parent = body) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const head = pivot(0, NECK, 0), legs = [-1, 1].map(() => pivot(0, HIP, -L)), arms = [-1, 1].map(() => pivot(0, 0, L));
  // a print on the doll: (x, y) its art's bottom centre; z its plane, or for a profile the z of its front edge
  const lay = (m, o, name, parent, { x = 0, y = 0, z = 0, profile = false } = {}) => {
    const e = outline(m.userData.src), s = m.userData.s, k = m.userData.flipX ? -1 : 1;
    const mid = ((e.x0 + e.x1 + 1) / 2 - e.W / 2) * s * k, front = (k > 0 ? e.x1 + 1 - e.W / 2 : e.W / 2 - e.x0) * s;
    m.position.set(profile ? x : x - mid, y - (e.H - 1 - e.y1) * s, profile ? z - front : z); if (profile) m.rotation.y = PROFILE;
    m.name = name; parent.add(m); cards.push(m); if (o) { lists[o].push(m); m.userData.profile = profile; } return { m, h: (e.y1 - e.y0 + 1) * s };
  };
  const behind = (pz) => -T / 2 - GAP - pz;   // a profile's front edge, from a pivot at z pz: just behind the torso's front
  for (const o of ['outdoor', 'indoor']) {
    const r = RIG[o], top = r.top = r.hem + lay(ART.torso(o), o, 'torso', body, { y: r.hem }).h;
    lay(ART.torsoSide(o), o, 'torso side', body, { x: -1.2 * T, y: r.hem, z: behind(0), profile: true });
    // the head, its scarf over the collar; its profile's top kept under the face's, so it never pokes up as an "ear"
    const hy = top - r.chin - NECK, face = lay(ART.head(o), o, 'head', head, { y: hy, z: 2 * L });
    const side = ART.headSide(o), sh = outline(side.userData.src), sideH = (sh.y1 - sh.y0 + 1) * S;
    lay(side, o, 'head side', head, { x: 1.2 * T, y: Math.min(hy, hy + face.h - 0.06 - sideH), z: behind(0), profile: true });
    // the arms hang beside the torso's edge from the shoulders, leaning out along it (the lean on a frame of their own:
    // the poses and the stride turn the shoulder), the sleeve's top at the pivot
    arms.forEach((shoulder, i) => { const s = i ? 1 : -1, ln = pivot(0, 0, 0, shoulder); ln.rotation.z = s * r.arm[2];
      const a = lay(ART.arm(o, s > 0), o, `arm ${i}`, ln); a.m.position.y -= a.h;
      lay(ART.arm(o), o, `arm ${i} side`, ln, { y: -a.h, z: behind(L), profile: true }); });
    // the legs, their front cards clear of each other and of the torso's profile; the profiles behind them
    legs.forEach((hip, i) => { lay(ART.leg(o, o === 'outdoor' ? i === 0 : i === 1), o, `leg ${i}`, hip, { y: -HIP });
      lay(ART.legSide(o), o, `leg ${i} side`, hip, { y: -HIP, z: behind(0), profile: true }); });
  }
  // the loose scarf end streams out behind from the nape, a profile card a plane aside from the head's
  const tail = pivot(2.4 * T, 1.84, -0.55);
  const tc = ART.scarfTail(), te = outline(tc.userData.src), ts = tc.userData.s; tail.add(tc); tc.rotation.y = PROFILE; tc.name = 'scarf tail';
  tc.position.set(0, -(te.H - 1 - te.y1) * ts - (te.y1 - te.y0 + 1) * ts / 2, 0.04 - (te.W / 2 - te.x0) * ts);   // its knot end at the pivot
  cards.push(tc); lists.outdoor.push(tc);
  // carried things: a box of decorations held in front, a mug of cocoa with paper steam, a slot at his side
  const props = { box: pivot(0, 1.25, 0.9), mug: pivot(0, 1.42, 0.76), side: pivot(-2.1, 0.25, -0.25) };
  const [bp, bpaint] = ART.box(); const box = makeCard(bp, { paint: bpaint, paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 64, seed: 380, back: 'mirror', folds: [] });
  box.name = 'box'; props.box.add(box); cards.push(box);
  // each held thing a front and a profile card through its middle, shown as his are
  const sides = (m) => { const p = twin(m); p.rotation.y = PROFILE; p.name = `${m.name} side`; m.parent.add(p); cards.push(p); m.userData.profile = false; p.userData.profile = true; };
  sides(box); sides(lay(ART.mug(), null, 'mug', props.mug).m);
  const [curl, steamPaint] = ART.steam();
  const steamMat = makeCard(curl, { paper: H.paper, thickness: 0.05, edgeWidth: 0.03, pxPerUnit: 64, seed: 382, back: 'mirror', folds: [], paint: steamPaint }).material;
  const steam = [[-0.06, 0.44, 0.06], [0.04, 0.46, 0], [0.1, 0.43, -0.06]].map(([x, y, z], i) => { const piv = pivot(x, y, z, props.mug);
    const m = makeCard(curl, { materials: steamMat, thickness: 0.05 }); m.name = `steam ${i}`; m.scale.setScalar(0.45 + i * 0.08); piv.add(m); return piv; });
  for (const k in props) props[k].visible = false;
  const figures = { outdoor: fullBodyFigure(body, 'outdoor', BOY_HEIGHT), indoor: fullBodyFigure(body, 'indoor', 2.9) };
  Object.assign(doll, { g, body, head, legs, arms, tail, props, steam, cards, lists, figures, walked: 0, gait: 0 });
  // the stride: legs linear in distance through the stance (the planted foot stays put), arms opposite, a small bob
  const legLen = HIP * 1.25, R = STEP_LENGTH / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => { const ph = (walked / STEP_LENGTH) * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    doll.walked = walked; doll.gait = gait;
    arms[0].rotation.z = arms[1].rotation.z = 0; body.rotation.y = 0; head.rotation.x = 0;   // pose() (update) bends them again after
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait; tail.rotation.x = -0.6 + gait * (0.62 + 0.12 * Math.sin(ph * 2)); };
  return g;
};
// which half of each T shows: the profiles while the camera is more to his side than in front or behind (in his body's
// frame, with a dead band so it doesn't flicker on a diagonal); any card still seen within ~9 degrees of edge-on (a limb
// swung toward the camera, the scarf end, a prop) is hidden too
const EDGE = [0.15, 0.2], eye = new THREE.Vector3(), at = new THREE.Vector3(), nrm = new THREE.Vector3();

function fullBodyPose(view) {
  const moving = doll.gait > 0.16;
  const stride = Math.round(doll.walked * 2 / STEP_LENGTH) % STEP_PHASES.length;
  const walk = moving ? WALK_FRAMES[view][stride] : `stand-${view}`;
  if (doll.outfit === 'outdoor' && skating) {
    return view === 'side' ? (moving ? skating : 'skate-glide') : `skate-${view}`;
  }
  if ((want === POSES.stand || want === POSES.walk) && wantLook == null) return walk;
  if (doll.outfit === 'outdoor') return want === POSES.cocoa ? `cocoa-${walk}` : null;
  switch (want) {
    case POSES.type: return view !== 'front' ? `type-${view}` : null;
    case POSES.turn: return { side: 'turn-side', front: 'sit-front' }[view];
    case POSES.sit: return view === 'front' ? 'sit-front' : null;
    case POSES.carry:
    case POSES.tree: {
      if (view !== 'side') return null;
      const phase = moving ? WALK_FRAMES.side[stride].slice('walk-'.length) : 'stand';
      return `${want === POSES.carry ? 'box' : 'tree'}-${phase}`;
    }
    case POSES.mug:
      if (wantLook != null) return view === 'front' ? 'mug-lookup' : null;
      return view === 'back' ? null : `mug-${view}`;
    case POSES.reach: return view !== 'front' ? `reach-${view}` : null;
    case POSES.lookUp: return view === 'front' ? 'look-up' : null;
    default: return null;
  }
}

function showFullBodyPose({ group, poses }, camera, view, name) {
  const yaw = view === 'side' ? PROFILE : view === 'front' ? 0 : Math.PI;
  // The profile's mirrored back supplies leftward movement. Turn partway toward the lens for a readable print in a turn.
  const normal = doll.side && camera.x > 0 ? -PROFILE : yaw;
  group.rotation.y = yaw + 0.45 * wrapA(Math.atan2(camera.x, camera.z) - normal);
  for (const [key, m] of Object.entries(poses)) m.visible = key === name;
  const seatAt = poses[name].userData.seatAt;   // up onto the seat (the body is already lifted cur.lift by the pose)
  group.position.y = seatAt == null ? 0 : wantSeat / HERO_SCALE - cur.lift - seatAt;
}

function showCards() {
  doll.g.updateWorldMatrix(true, true); H.camera.getWorldPosition(eye);
  const c = doll.body.worldToLocal(at.copy(eye)), side = Math.abs(c.x) / Math.max(1e-6, Math.abs(c.z));
  doll.side = side > (doll.side ? 0.85 : 1.18);
  const view = doll.side ? 'side' : c.z >= 0 ? 'front' : 'back';
  const figure = doll.figures[doll.outfit];
  const name = fullBodyPose(view), useFullFigure = !!figure.poses[name];
  for (const candidate of Object.values(doll.figures)) candidate.group.visible = useFullFigure && candidate === figure;
  for (const k in doll.props) doll.props[k].visible = !useFullFigure && want.prop === k;
  if (useFullFigure) {
    showFullBodyPose(figure, c, view, name);
    for (const m of doll.cards) m.visible = false;
    return;
  }
  for (const m of doll.cards) {
    m.getWorldPosition(at); nrm.set(0, 0, 1).transformDirection(m.matrixWorld);
    const d = Math.abs(nrm.dot(at.sub(eye).normalize()));
    m.userData.edge = d < EDGE[m.userData.edge ? 1 : 0];
    m.visible = m.userData.on !== false && (m.userData.profile == null || m.userData.profile === doll.side) && !m.userData.edge;
  }
}

// the hero
let hero = null, skating = null;
export function placeBoy() {
  hero = H.popup(null, null, { node: heroDoll(), height: BOY_HEIGHT, x: HERO_AT[0], z: HERO_AT[1], sway: 0.15, scale: HERO_SCALE });
  H.setHero(hero, { stride: doll.g.userData.stride, surface: () => 'path' });
  outfit('outdoor');
  return hero;
}

export function outfit(name) {
  const r = RIG[name];
  for (const o in doll.lists) for (const m of doll.lists[o]) m.userData.on = o === name;
  doll.arms.forEach((a, i) => a.position.set((i ? 1 : -1) * r.arm[0], r.top - r.arm[1], L));
  doll.legs.forEach((l, i) => { l.position.x = (i ? 1 : -1) * r.hip; });
  doll.outfit = name;
  showCards();
}
export function carry(node) {
  for (const c of [...doll.props.side.children]) doll.props.side.remove(c);
  if (node) doll.props.side.add(node);
  doll.carried = node;
}
export function skate(on, gliding) {
  const next = on ? (gliding ? 'skate-glide' : 'skate-push') : null;
  if (skating === next) return;
  skating = next;
  // The rink runs after the boy's usual update, so swap the print on the step that enters or leaves it.
  if (hero) showCards();
}

// poses: legs (hip angle, null = the stride), lift (body up when seated), arms [[x, z], [x, z]] (null = the stride's
// swing), head tilt, the prop shown, flutter (typing), wave. Arm 0 is his right (at -x); +z swings arm 0 in, -z arm 1.
const SIT = { legs: -1.42, lift: 0.1 };
const POSES = {
  stand: {}, walk: {},
  type: { ...SIT, legs: -1.3, arms: [[-1.12, 0.22], [-1.12, -0.22]], flutter: 1 },
  turn: { ...SIT, legs: -1.3, arms: [[-0.55, 0.12], [-0.55, -0.12]], head: -0.08 },
  sit: { ...SIT, arms: [[-0.3, 0.06], [-0.3, -0.06]] },
  mug: { ...SIT, arms: [[-1.05, 0.34], [-1.05, -0.34]], prop: 'mug' },
  cocoa: { arms: [[-1.05, 0.34], [-1.05, -0.34]], prop: 'mug' },     // the mug held while he stands and walks (play/market.js)
  carry: { arms: [[-1.25, 0.26], [-1.25, -0.26]], prop: 'box' },
  tree: { arms: [[-0.3, -0.72], [0, 0]], prop: 'side' },
  lookUp: { head: -0.32 },
  reach: { head: -0.16, arms: [[-2.35, 0.1], [-0.35, -0.05]] },
  wave: { arms: [[0, -2.5], [0, 0.03]], wave: 1, head: -0.06 },
};
let want = POSES.stand, wantLook = null, wantFace = null, wantSeat = SEAT_Y;
const cur = { legs: 0, lw: 0, lift: 0, a: [[0, 0], [0, 0]], aw: 0, head: 0, yaw: 0 };
/** Pose him (eased over ~0.3 s). look: head tilt override (negative looks up); face: world yaw to turn to, or null. */
export function pose(name, { look = null, face = null, seat = SEAT_Y } = {}) {
  want = POSES[name] || POSES.stand; wantLook = look; wantFace = face; wantSeat = seat;
}
/** Is he in this pose now? */
export const posing = (name) => want === POSES[name];
/** Jump straight to the pose (a cut, a restart). */
export function snap() { ease(1, 0); showCards(); }
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function ease(k, t) {
  const legsOn = want.legs != null, armsOn = !!want.arms;
  cur.lw += ((legsOn ? 1 : 0) - cur.lw) * k; if (legsOn) cur.legs += (want.legs - cur.legs) * k;
  cur.lift += ((want.lift || 0) - cur.lift) * k;
  cur.aw += ((armsOn ? 1 : 0) - cur.aw) * k;
  if (armsOn) want.arms.forEach(([x, z], i) => { cur.a[i][0] += (x - cur.a[i][0]) * k; cur.a[i][1] += (z - cur.a[i][1]) * k; });
  cur.head += ((wantLook ?? want.head ?? 0) - cur.head) * k;
  const yawTo = wantFace == null ? 0 : wrapA(wantFace - hero.group.rotation.y);
  cur.yaw += wrapA(yawTo - cur.yaw) * k;
  // apply over the stride (it set the legs, arms and bob this step)
  const { legs, arms, body, head, steam } = doll;
  for (const L of legs) L.rotation.x += (cur.legs - L.rotation.x) * cur.lw;
  arms.forEach((A, i) => {
    let [x, z] = cur.a[i];
    if (want.flutter) x += 0.07 * Math.sin(t * 17 + i * 2.6);
    if (want.wave && i === 0) z += 0.32 * Math.sin(t * 8.5);
    A.rotation.x += (x - A.rotation.x) * cur.aw; A.rotation.z = z * cur.aw;
  });
  body.position.y += cur.lift; body.rotation.y = cur.yaw; head.rotation.x = cur.head;
  if (doll.props.mug.visible) steam.forEach((s, i) => { s.rotation.z = 0.22 * Math.sin(t * 1.7 + i * 2.1); });
}

// every step (scene.js), after the harness's stride: ease to the pose, then pick the cards that show
export function update(t, dt, S) {
  if (hero) { ease(1 - Math.exp(-dt * 9), t); showCards(); }
}
