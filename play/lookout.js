// The Mountain Viewpoint (round 2): E at the telescope and the camera stands at the railing looking up at the
// mountains and the sky panorama (parts/sky.js), panning slowly; the northern lights rise (parts/aurora.js summon) and
// shooting stars cross: glowing paper streaks, one every second or two. E again, or a step away, ends the look.
import { H, THREE } from '../parts/common.js';
import { S } from '../story/director.js';
import { interactable } from './controls.js';
import * as aurora from '../parts/aurora.js';
import * as sound from '../audio/sound.js';

const SCOPE = [2.6, -101.6];   // parts/dressing.js stands the telescope here
const pc = () => window.__papercraft;
let looking = false, since = 0, clock = 0, from = null, nextStar = 0, chimed = false, fov0 = 0;

// ---- shooting stars: a tapered cream streak, a bright head, crossing high over the peaks --------------------------------
const STARS = [];
function streakTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 16;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, 'rgba(255,246,216,0)'); gr.addColorStop(0.75, 'rgba(255,246,216,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 8); g.lineTo(240, 2); g.arc(244, 8, 6, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 8); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stars() {
  const mat = new THREE.MeshBasicMaterial({ map: streakTexture(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.4), mat); m.visible = false; H.scene.add(m); STARS.push({ m, t0: -1, x: 0, y: 0, z: 0, dx: 0, dy: 0 }); }
}
function launch(t) {
  const s = STARS.find((q) => q.t0 < 0); if (!s) return;
  const dir = Math.random() < 0.5 ? -1 : 1;
  Object.assign(s, { t0: t, x: (Math.random() - 0.5) * 160, y: 76 + Math.random() * 30, z: -215 - Math.random() * 20, dx: dir * (90 + Math.random() * 40), dy: -(35 + Math.random() * 25) });
  s.m.rotation.set(0, 0, Math.atan2(s.dy, s.dx)); s.m.visible = true;
  if (!chimed) { sound.chime(); chimed = true; }
}
function flyStars(t) {
  for (const s of STARS) {
    if (s.t0 < 0) continue;
    const u = t - s.t0; if (u > 0.9 || !looking) { s.t0 = -1; s.m.visible = false; continue; }
    s.m.position.set(s.x + s.dx * u, s.y + s.dy * u, s.z);
  }
}

// ---- the look: at the railing, eye height, up at the peaks; a slow pan across them -------------------------------------
function cam(t, dt, ctx) {
  const u = Math.min(1, (clock - since) / 18), a = (-18 + 36 * (0.5 - 0.5 * Math.cos(u * Math.PI))) * Math.PI / 180;
  ctx.camera.position.set(SCOPE[0] - 2.4, 12, SCOPE[1] + 1.2);
  ctx.target.set(ctx.camera.position.x + Math.sin(a) * 120, 60, ctx.camera.position.z - Math.cos(a) * 120);
  ctx.camera.lookAt(ctx.target);
  if (ctx.camera.fov !== 44) { ctx.camera.fov = 44; ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); }
  ctx.setFocus(ctx.target.x, ctx.target.y, ctx.target.z);
}
function start() {
  const p = pc().heroPos; from = [p.x, p.z]; looking = true; since = nextStar = clock + 1.2; chimed = false; fov0 = H.camera.fov;
  aurora.summon(clock, 34); H.setCameraController(cam);
}
function stop() {
  looking = false; H.setCameraController(null);
  H.camera.fov = fov0; H.camera.near = 5; H.camera.updateProjectionMatrix();
  const p = pc().heroPos; pc().place(p.x, p.z);                                  // the follow camera picks him up again
}

export function build() {
  stars();
  interactable({ x: SCOPE[0], z: SCOPE[1] + 1.4, r: 2.6, label: 'Look through the telescope', use: start, when: () => S.mode === 'explore' && !looking });
  interactable({ x: SCOPE[0], z: SCOPE[1] + 1.4, r: 2.6, label: 'Step back', use: stop, when: () => looking });
  S.onStory(() => { if (looking) stop(); });
}
export function update(t) {
  clock = t;
  if (looking) {
    const p = pc().heroPos; if (Math.hypot(p.x - from[0], p.z - from[1]) > 0.6) stop();   // he walked off
    else if (t > nextStar) { launch(t); nextStar = t + 1.1 + Math.random() * 1.6; }
  }
  flyStars(t);
}
