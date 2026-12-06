// Singing with the carolers (round 2): E in front of the carolers by the giant tree and the boy joins the end of
// their line, looking up; they sing "Deck the Halls" through (audio/score.js's carol bed, close now, with a harp on the
// tune, the piano on the bass and sleigh bells), and the camera stands before the group. It ends with the song, or
// when he walks off (E steps back too).
import { H, THREE } from '../parts/common.js';
import { S } from '../story/director.js';
import { interactable } from './controls.js';
import { TREE } from '../parts/tree.js';
import * as B from '../parts/boy.js';
import * as sound from '../audio/sound.js';
import { DECK } from '../audio/score.js';

// parts/people.js stands the carolers on an arc round the giant tree (112..172 deg, 6.4..8.8 out), all facing (2, -44)
const polar = (deg, r) => [TREE[0] + Math.cos(deg * Math.PI / 180) * r, TREE[1] + Math.sin(deg * Math.PI / 180) * r];
const JOIN = polar(97, 9.0), MID = polar(140, 7.6), FACE = Math.atan2(2 - JOIN[0], -44 - JOIN[1]);
const OUT = (() => { const dx = 2 - MID[0], dz = -44 - MID[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();   // the way they face
const SONG = 64 * DECK.BEAT, pc = () => window.__papercraft;
let singing = false, since = 0, clock = 0, perf = null, fov0 = 0, back = null;

function notes() {
  const { BEAT, SOP, BASS } = DECK, ev = [{ t: 0, k: 'carol', g: 0.45, p: -0.1, w: 0.3 }];
  let b = 0; for (const [m, d] of SOP) { ev.push({ t: b * BEAT + 0.01, k: `harp:${m + 12}`, g: 0.05, p: 0.15, w: 0.45 }); b += d; }
  b = 0; for (const [m, d] of BASS) { ev.push({ t: b * BEAT, k: `piano:${m}`, g: 0.09, p: -0.2, w: 0.35 }); b += d; }
  for (let k = 0; k < 64; k += 2) ev.push({ t: k * BEAT, k: `jingle:${(k / 2) % 6}`, g: 0.022, p: 0.35, w: 0.25 });
  ev.push({ t: 64 * BEAT, k: 'wbell:72', g: 0.05, p: 0, w: 0.6 });
  return ev;
}

// ---- the camera: before the group at eye height, drifting a little ------------------------------------------------------
const look = new THREE.Vector3(...((p) => [p[0], 2.6, p[1]])(polar(126, 7.8)));   // the middle of the line, the boy at its near end
function cam(t, dt, ctx) {
  const s = Math.sin((clock - since) * 0.12) * 1.6;
  ctx.camera.position.set(look.x + OUT[0] * 14 - OUT[1] * s, 6, look.z + OUT[1] * 14 + OUT[0] * s);   // still in the square
  ctx.camera.lookAt(look);
  if (ctx.camera.fov !== 40) { ctx.camera.fov = 40; ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); ctx.fitShadow(ctx.lights, look); }
  ctx.setFocus(look.x, look.y, look.z);
}
function start() {
  if (pc().place(JOIN[0], JOIN[1]) == null) return;                       // someone stands there: not now
  singing = true; since = clock; fov0 = H.camera.fov; back.x = JOIN[0]; back.z = JOIN[1];
  B.pose('lookUp', { face: FACE });
  sound.source('carol', { g: 0 }); perf = sound.perform(notes());   // the far-off carol bed gives way to the near one
  H.setCameraController(cam);
}
function stop() {
  singing = false; perf?.stop(); perf = null; sound.source('carol', { g: 0.16 });
  B.pose('stand'); H.setCameraController(null);
  H.camera.fov = fov0; H.camera.near = 5; H.camera.updateProjectionMatrix();
  const p = pc().heroPos; pc().place(p.x, p.z);
}

export function build() {
  const at = [MID[0] + OUT[0] * 3, MID[1] + OUT[1] * 3];   // in front of the group
  interactable({ x: at[0], z: at[1], r: 2.8, label: 'Sing with the carolers', use: start, when: () => S.mode === 'explore' && !singing });
  back = interactable({ x: JOIN[0], z: JOIN[1], r: 2, label: 'Step back', use: stop, when: () => singing });
  S.onStory(() => { if (singing) stop(); });
  H.onRestart(() => { if (singing) stop(); });
}
export function update(t) {
  clock = t;
  if (!singing) return;
  const p = pc().heroPos, began = perf?.at ?? since + 0.4;
  if (Math.hypot(p.x - JOIN[0], p.z - JOIN[1]) > 0.6 || t > began + SONG + 1.5) stop();
}
