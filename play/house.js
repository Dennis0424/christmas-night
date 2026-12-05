// The house activity (exploration): E at the village house's door cuts into the room set (parts/interior.js), fully
// decorated. Inside: drag the spare ornaments from the basket onto the tree's bare hooks (they snap and swing), open
// the presents, sit by the fire with a mug of cocoa, switch the tree's lights on and off, and E at the room's door to
// go back out. A camera of its own follows him round the room (it holds even if C is pressed).
import { H } from '../parts/common.js';
import { toWorld, DOOR_X } from '../parts/house.js';
import * as IN from '../parts/interior.js';
import * as B from '../parts/boy.js';
import { interactable } from './controls.js';

const THREE = H.THREE, pc = () => window.__papercraft;
const OUT = toWorld(DOOR_X, 1.6), IN_AT = IN.W(10.4, -3.8), SEAT = IN.W(...IN.SPOT.stool);
let inside = false, sitting = false;

// ---- the room's camera: low and in front, easing after him, never past the open front -------------------------------
const cam = new THREE.Vector3(), look = new THREE.Vector3(), goal = new THREE.Vector3(), aim = new THREE.Vector3(), shadowAt = new THREE.Vector3(1e9, 0, 0);
let fresh = true;
function roomCam(t, dt, ctx) {
  const p = pc().heroPos, [cx, cz] = IN.W(0, 0);
  goal.set(cx + THREE.MathUtils.clamp((p.x - cx) * 0.7, -7, 7), 7.2, Math.min(p.z + 12, cz + 15));
  aim.set(cx + (p.x - cx) * 0.85, 2.6, p.z - 3);
  if (fresh) { cam.copy(goal); look.copy(aim); fresh = false; }
  else { const k = 1 - Math.exp(-dt * 4); cam.lerp(goal, k); look.lerp(aim, k); }
  const c = ctx.camera; c.position.copy(cam); ctx.target.copy(look); c.lookAt(look);
  if (c.near !== 0.3 || c.fov !== 40) { c.near = 0.3; c.fov = 40; c.updateProjectionMatrix(); }
  ctx.setFocus(p.x, 2, p.z);
  if (look.distanceTo(shadowAt) > 2) { shadowAt.copy(look); ctx.fitShadow(ctx.lights, look); }
}

// ---- in and out ---------------------------------------------------------------------------------------------------
function goIn(S) {
  inside = true; fresh = true; sitting = false;
  IN.setIndoor(S, true); B.outfit('indoor'); B.pose('stand'); B.snap();
  pc().place(...IN_AT); H.setCameraController(roomCam); tray(true);
}
function goOut(S, { place = true } = {}) {
  inside = false; sitting = false; drag = null;
  IN.setIndoor(S, false); B.outfit('outdoor'); B.pose('stand'); B.snap(); tray(false);
  H.setCameraController(null); const c = H.camera; c.near = 5; c.fov = H.frame.fovY; c.updateProjectionMatrix();
  if (place) pc().place(...OUT);
}

// ---- sitting by the fire with cocoa ---------------------------------------------------------------------------------
function sit() { sitting = true; pc().place(...SEAT); B.pose('mug', { face: 1.9 }); }   // half toward the fire, his mug in view
function stand() { sitting = false; B.pose('stand'); }

// ---- the spare ornaments: drag them onto the tree's bare hooks ------------------------------------------------------
// R.tray: { g, home, hook } (a bauble card in a group, its home in the basket); hooks: { x, y, z, used } in the tree's
// front plane (R.treeA's frame). Hung, the card drops below its hook and swings to rest.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion();
let drag = null;
function home(o) {
  if (o.hook >= 0) { IN.R.hooks[o.hook].used = false; o.hook = -1; }
  H.scene.attach(o.g); o.g.position.set(...o.home); o.g.rotation.set(0, -0.2, 0); o.g.children[0].position.y = 0; o.swing = 0;
}
function hang(o, i) {
  const h = IN.R.hooks[i]; h.used = true; o.hook = i;
  IN.R.treeA.add(o.g); o.g.position.set(h.x, h.y, h.z); o.g.rotation.set(0, 0, 0); o.g.children[0].position.y = -0.9; o.swing = 0.5; o.t0 = IN.R.now;
  H.recordFlap({ size: 0.12, up: true, key: 'ornament' });
}
function tray(show) {
  for (const o of IN.R.tray) { if (!show || o.hook < 0) home(o); o.g.visible = show; }
  if (!show) for (const h of IN.R.hooks) h.used = false;
}
const freeHook = () => IN.R.hooks.findIndex((h) => !h.used);
function pointer(e) {
  const r = H.renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, H.camera);
}
function treePlane() {
  const A = IN.R.treeA; A.updateMatrixWorld(); A.getWorldQuaternion(_q); _n.set(0, 0, 1).applyQuaternion(_q);
  return plane.setFromNormalAndCoplanarPoint(_n, A.getWorldPosition(hit).addScaledVector(_n, 0.5));
}
function onDown(e) {
  if (!inside || e.button > 0) return;
  pointer(e);
  const free = IN.R.tray.filter((o) => o.g.visible && o.hook < 0).map((o) => o.g);
  const h = ray.intersectObjects(free, true)[0]; if (!h) return;
  let g = h.object; while (g.parent && !free.includes(g)) g = g.parent;
  drag = IN.R.tray.find((o) => o.g === g); H.scene.attach(drag.g); drag.g.children[0].position.y = -0.45;   // held by its middle
  e.stopImmediatePropagation(); e.preventDefault();
}
function onMove(e) {
  if (!drag) return;
  pointer(e); if (ray.ray.intersectPlane(treePlane(), hit)) { drag.g.position.copy(hit); drag.g.lookAt(hit.clone().add(_n)); }
  e.stopImmediatePropagation();
}
function onUp(e) {
  if (!drag) return;
  const o = drag; drag = null; e.stopImmediatePropagation();
  const A = IN.R.treeA, p = A.worldToLocal(o.g.position.clone()); let best = -1, bd = 1.3;
  IN.R.hooks.forEach((h, i) => { const d = Math.hypot(h.x - p.x, h.y - (p.y + 0.45)); if (!h.used && d < bd) { bd = d; best = i; } });
  if (best >= 0) hang(o, best); else home(o);
}
addEventListener('pointerdown', onDown, true); addEventListener('pointermove', onMove, true); addEventListener('pointerup', onUp, true);

// ---- build and step -----------------------------------------------------------------------------------------------
const items = {};
export function build(S) {
  const exploring = () => S.mode === 'explore';
  interactable({ x: OUT[0], z: OUT[1], r: 3.2, label: 'Go inside', use: () => goIn(S), when: () => exploring() && !inside });
  items.door = interactable({ x: IN_AT[0], z: IN_AT[1], r: 2.4, label: 'Go outside', use: () => goOut(S), when: () => inside });
  const sw = IN.W(11.2, -0.6);
  items.lights = interactable({ x: sw[0], z: sw[1], r: 2.4, label: 'Lights off', use: () => IN.lightsOn(!IN.R.litOn), when: () => inside });
  const gifts = IN.W(3.0, -2.6);
  items.gifts = interactable({ x: gifts[0], z: gifts[1], r: 2.4, label: 'Open a present', when: () => inside && !sitting, use: () => {
    const p = IN.R.presents.find((q) => !q.open);
    if (p) { p.open = true; IN.go(p.lid, true); } else for (const q of IN.R.presents) { q.open = false; IN.go(q.lid, false, Math.random() * 0.2); }
  } });
  items.seat = interactable({ x: SEAT[0], z: SEAT[1] + 0.6, r: 2.2, label: 'Sit by the fire', use: () => (sitting ? stand() : sit()), when: () => inside });
  const basket = IN.W(...IN.SPOT.basket);
  items.hang = interactable({ x: basket[0], z: basket[1] + 1, r: 2.2, label: 'Hang an ornament (or drag one onto the tree)', when: () => inside && freeHook() >= 0 && IN.R.tray.some((o) => o.hook < 0),
    use: () => { const o = IN.R.tray.find((q) => q.hook < 0), i = freeHook(); if (o && i >= 0) hang(o, i); } });
  S.onExplore(() => { if (inside) goOut(S, { place: false }); });
  S.onStory(() => { inside = false; sitting = false; drag = null; tray(false); });
}

export function update(t, dt, S) {
  if (!inside) return;
  if (H.cameraController !== roomCam) { fresh = true; H.setCameraController(roomCam); }   // C swaps cameras outdoors only
  items.lights.label = IN.R.litOn ? 'Lights off' : 'Lights on';
  items.seat.label = sitting ? 'Stand up' : 'Sit by the fire with cocoa';
  items.gifts.label = IN.R.presents.some((q) => !q.open) ? 'Open a present' : 'Close the presents';
  const p = pc().heroPos;
  if (sitting && Math.hypot(p.x - SEAT[0], p.z - SEAT[1]) > 0.25) stand();               // walking off gets him up
  for (const o of IN.R.tray) if (o.hook >= 0 && o.swing) { const u = t - o.t0; o.g.rotation.z = o.swing * Math.exp(-u * 2.2) * Math.sin(u * 8); }
}
