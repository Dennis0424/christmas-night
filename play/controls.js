// Exploration controls on top of the harness's walk (WASD / arrows): Shift run, Space jump, E interact, F throw a
// snowball, C swap the camera (the high follow view / a closer one behind him). On a touch screen: a stick (push it
// to the edge to run) and E / F / jump buttons. Only in exploration: the story owns the keys (story/director.js).
//   interactable({ x, z, r, label, use, when })   something to use with E (when() false hides it)
//   onThrow(fn)                                   fn({ from: [x, y, z], dir: [dx, dz] }) on F (play/snowball.js)
import { H } from '../parts/common.js';
import { S } from '../story/director.js';

const THREE = H.THREE, pc = () => window.__papercraft;
const DIRS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const SPEED = 1.9 * H.heroHeight, RUN = 0.8, JUMP = { h: 1.3, dur: 0.55 };
const held = new Set(), items = [], throwHooks = [];
let jumpT = -1, clock = 0, nearCam = false, nearest = null, stick = null;

export function interactable(o) { const it = { r: 3, ...o }; items.push(it); return it; }
export function onThrow(fn) { throwHooks.push(fn); }

const facing = () => { const a = H.hero.group.rotation.y; return [Math.sin(a), Math.cos(a)]; };
function jump() { if (jumpT < 0) jumpT = clock; }
function use() { if (nearest) nearest.use(); }
function throwBall() { const p = H.hero.group.position; for (const fn of throwHooks) fn({ from: [p.x, p.y + 2.4, p.z], dir: facing() }); }

// the closer camera: low behind (south of) him, about 27 deg down, easing after him
const camAt = new THREE.Vector3(), camGoal = new THREE.Vector3(), lookAt = new THREE.Vector3(), shadowAt = new THREE.Vector3(1e9, 0, 0);
let camFresh = true;
function closeCam(t, dt, ctx) {
  const p = H.hero.group.position;
  camGoal.set(p.x, p.y + 13, p.z + 18); lookAt.set(p.x, p.y + 2.2, p.z - 3);
  if (camFresh) { camAt.copy(camGoal); ctx.target.copy(lookAt); camFresh = false; }
  else { const k = 1 - Math.exp(-dt * 5); camAt.lerp(camGoal, k); ctx.target.lerp(lookAt, k); }
  ctx.camera.position.copy(camAt); ctx.camera.lookAt(ctx.target);
  if (ctx.camera.near !== 0.3) { ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); }
  ctx.setFocus(p.x, p.y + 1.8, p.z);
  if (ctx.target.distanceTo(shadowAt) > 2) { shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.target); }
}
function setCloseCam(on) {
  nearCam = on; camFresh = true;
  if (on) { H.setCameraController(closeCam); return; }
  H.setCameraController(null); H.camera.near = 5; H.camera.updateProjectionMatrix();
  const p = pc().heroPos; pc().place(p.x, p.z);                               // the follow camera picks him up again
}
S.onStory(() => { nearCam = false; jumpT = -1; held.clear(); });

addEventListener('keydown', (e) => {
  if (S.mode !== 'explore' || e.metaKey || e.ctrlKey || e.altKey) return;
  held.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space') { jump(); e.preventDefault(); }
  else if (e.code === 'KeyE') use();
  else if (e.code === 'KeyF') throwBall();
  else if (e.code === 'KeyC') setCloseCam(!nearCam);
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());

// ---- the page: the E prompt, and the touch stick and buttons --------------------------------------------------------
const el = (css, html = '') => { const e = document.createElement('div'); e.style.cssText = css; e.innerHTML = html; document.body.appendChild(e); return e; };
const touch = matchMedia('(pointer: coarse)').matches;
const prompt = el(`position:fixed;z-index:3;left:50%;bottom:${touch ? 104 : 52}px;transform:translateX(-50%);font:italic 17px Georgia,serif;color:#2b2233;background:#f4ead6;padding:.35em .9em .4em;border-radius:2px;box-shadow:0 2px 0 rgba(60,40,20,.3),0 6px 16px rgba(5,10,40,.45);pointer-events:none;display:none`);
const pad = touch ? el('position:fixed;z-index:3;left:28px;bottom:28px;width:130px;height:130px;border-radius:50%;background:rgba(244,234,214,.25);border:2px solid rgba(244,234,214,.6);touch-action:none;display:none', '<div style="position:absolute;left:40px;top:40px;width:50px;height:50px;border-radius:50%;background:#f4ead6;box-shadow:0 3px 8px rgba(5,10,40,.5)"></div>') : null;
const btns = touch ? el('position:fixed;z-index:3;right:24px;bottom:30px;display:none;gap:12px') : null;
if (touch) {
  const knob = pad.firstChild, R = 65;
  const moveStick = (e) => { const r = pad.getBoundingClientRect(), dx = e.clientX - r.left - R, dz = e.clientY - r.top - R, d = Math.hypot(dx, dz), k = Math.min(1, d / R);
    stick = d > 8 ? [dx / d, dz / d, k] : null; knob.style.transform = `translate(${(dx / (d || 1)) * k * 40}px, ${(dz / (d || 1)) * k * 40}px)`; };
  pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); moveStick(e); });
  pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) moveStick(e); });
  pad.addEventListener('pointerup', () => { stick = null; knob.style.transform = ''; pc().steer(null); });
  for (const [label, fn] of [['E', use], ['F', throwBall], ['&#8679;', jump]]) {
    const b = document.createElement('button'); b.innerHTML = label; b.style.cssText = 'width:58px;height:58px;margin-left:12px;border:0;border-radius:50%;font:bold 20px Georgia,serif;color:#2b2233;background:#f4ead6;box-shadow:0 3px 8px rgba(5,10,40,.5);touch-action:none';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); }); btns.appendChild(b);
  }
}

/** Every step (scene.js's H.onStep). */
export function update(t, dt) {
  clock = t;
  const explore = S.mode === 'explore' && H.hero;
  if (pad) { pad.style.display = explore ? '' : 'none'; btns.style.display = explore ? 'flex' : 'none'; }
  if (!explore) { prompt.style.display = 'none'; return; }
  // run: Shift (or the stick pushed to its edge) adds speed along the way he is going, through the walk field
  let dx = 0, dz = 0; for (const c of held) if (DIRS[c]) { dx += DIRS[c][0]; dz += DIRS[c][1]; }
  if (stick) { pc().steer(stick[0], stick[1]); if (stick[2] > 0.85) { dx = stick[0]; dz = stick[1]; } else dx = dz = 0; }
  else if (!(held.has('ShiftLeft') || held.has('ShiftRight'))) dx = dz = 0;
  const len = Math.hypot(dx, dz);
  if (len > 0) H.walk.move(pc().heroPos, (dx / len) * SPEED * RUN * dt, (dz / len) * SPEED * RUN * dt);
  // jump: a hop on the pivot (the harness never moves it up or down)
  const u = jumpT < 0 ? 1 : (t - jumpT) / JUMP.dur;
  H.hero.pivot.position.y = u < 1 ? JUMP.h * 4 * u * (1 - u) : 0;
  if (u >= 1) jumpT = -1;
  // the nearest thing to use
  const p = pc().heroPos; nearest = null; let best = Infinity;
  for (const it of items) { const d = Math.hypot(p.x - it.x, p.z - it.z); if (d < it.r && d < best && it.when?.() !== false) { best = d; nearest = it; } }
  prompt.style.display = nearest ? '' : 'none';
  if (nearest) prompt.innerHTML = `${touch ? 'Tap E' : 'E'} &middot; ${nearest.label}`;
}
