// The story director: one clock (the harness's fixed clock), a shot list that drives the camera, cues, the boy's
// scripted walks, the paper text cards and the black veil, then the handoff to exploration (the follow camera, the
// keys). Chapters register into S (story/ch1.js .. ch3.js); parts and play modules get S in build(S).
//   ?explore      start in exploration (no story)
//   ?t=SEC        start the story at SEC (a fixed-clock fast-forward: every cue before it has run)
//   ?debug        show the story time and scene
import { H, VIEW } from '../parts/common.js';
import { ZONES } from '../parts/map.js';
import * as O from './overlay.js';
import { T, END, sceneAt } from './timeline.js';

const Q = new URLSearchParams(location.search);
const THREE = H.THREE, pc = () => window.__papercraft;

export const S = {
  mode: Q.has('explore') ? 'explore' : 'story',
  T, END, spawn: ZONES.square.spawn,
  shots: [], walks: [], flat: new Set(), exploreHooks: [], storyHooks: [],
  snowAt: null,          // a THREE.Vector3 where the snowfall centres (null: the camera's target); set it indoors
  /** A camera shot over [t0, t1): fn(t, k, ctx) -> { pos: [x,y,z], look: [x,y,z], fov?, near?, focus?: [x,y,z] }, k 0..1
   *  through the shot. fov defaults to the lens, near to 0.3; the lens focuses on `look` unless `focus` is given. */
  shot(t0, t1, fn) { this.shots.push({ t0, t1, fn }); this.shots.sort((a, b) => a.t0 - b.t0); },
  /** fn(t) once when the story clock reaches t (re-armed on restart; never in exploration). */
  at(t, fn) { H.cue(t, (time) => { if (S.mode === 'story') fn(time); }); },
  text: O.text, fade: O.fade,
  /** Cut the boy to (x, z) at time t. */
  place(t, x, z) { this.at(t, () => pc().place(x, z)); },
  /** From t0 the boy walks through `points`, steered like the keys (the walk field applies). A later walk takes over. */
  walk(t0, points, { near = 0.6 } = {}) { this.walks.push({ t0, points, near, i: 0 }); this.walks.sort((a, b) => a.t0 - b.t0); },
  /** Keep a popup flat when the story opens the world (a decoration that rises on its own cue: H.fold(h, true)). */
  keepFlat(h) { this.flat.add(h); return h; },
  /** fn() when exploration starts (the story's end, Skip, ?explore): put your pieces in their after-story state. */
  onExplore(fn) { this.exploreHooks.push(fn); },
  /** fn() when the story (re)starts (load, restart): put your pieces back in their before-story state. */
  onStory(fn) { this.storyHooks.push(fn); },
  /** The exploration camera's pose for the boy standing at (x, z): end the last shot on it and the handoff is seamless. */
  followPose(x, z) {
    const kd = VIEW.dist / 66, look = [x + VIEW.follow[0] * kd, 1.5, z + VIEW.follow[1] * kd], p = THREE.MathUtils.degToRad(VIEW.pitch);
    return { pos: [look[0], look[1] + Math.sin(p) * VIEW.dist, look[2] + Math.cos(p) * VIEW.dist], look };
  },
  goExplore: (o) => goExplore(o),
};

// ---- the camera -----------------------------------------------------------------------------------------------------
const _shadow = new THREE.Vector3(1e9, 0, 0);
function controller(t, dt, ctx) {
  let s = S.shots[0]; for (const x of S.shots) if (x.t0 <= t) s = x;
  if (!s) return;
  const k = Math.min(1, Math.max(0, (t - s.t0) / Math.max(1e-6, s.t1 - s.t0))), c = s.fn(t, k, ctx), cam = ctx.camera;
  cam.position.set(...c.pos); ctx.target.set(...c.look); cam.lookAt(ctx.target);
  const fov = c.fov ?? ctx.frame.fovY, near = c.near ?? 0.3;
  if (cam.fov !== fov || cam.near !== near) { cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); }
  if (c.focus) ctx.setFocus(...c.focus);
  if (ctx.target.distanceTo(_shadow) > 2) { _shadow.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.target); }   // shadows where we look
}

// ---- the boy's scripted walks -------------------------------------------------------------------------------------
let steering = false;
function walkStep(t) {
  let w = null; for (const x of S.walks) if (x.t0 <= t) w = x;
  if (!w || w.i >= w.points.length) { if (steering) { pc().steer(null); steering = false; } return; }
  const p = pc().heroPos, [tx, tz] = w.points[w.i], dx = tx - p.x, dz = tz - p.z;
  if (Math.hypot(dx, dz) < w.near) { w.i++; return; }
  pc().steer(dx, dz); steering = true;
}

// ---- the page around the story: Skip, the hint, the greeting, the debug readout -----------------------------------
const el = (tag, css, html = '') => { const e = document.createElement(tag); e.style.cssText = css; e.innerHTML = html; document.body.appendChild(e); return e; };
const skipBtn = el('button', 'position:fixed;z-index:4;right:22px;bottom:18px;font:italic 15px Georgia,serif;color:#2b2233;background:#f4ead6;border:0;border-radius:2px;padding:.45em 1em;box-shadow:0 2px 0 rgba(60,40,20,.3),0 6px 16px rgba(5,10,40,.45);cursor:pointer', 'Skip the story &rsaquo;');
skipBtn.addEventListener('click', () => goExplore({ skip: true }));
const debugEl = Q.has('debug') ? el('div', 'position:fixed;z-index:5;left:10px;top:8px;font:12px monospace;color:#fff;background:rgba(0,0,0,.45);padding:2px 6px;pointer-events:none') : null;
const ui = (story) => {
  skipBtn.style.display = story && !Q.has('capture') ? '' : 'none';
  O.setVisible(story);
  for (const id of ['hint', 'greet']) { const e = document.getElementById(id); if (e) e.style.display = story ? 'none' : ''; }
};

// the story owns the keys: walking, run, jump, interact, throw and camera are the player's only in exploration
addEventListener('keydown', (e) => {
  if (S.mode !== 'story') return;
  if (e.code === 'Escape' && !Q.has('capture')) { goExplore({ skip: true }); return; }
  if (/^(Arrow|Key[WASDECF]$|Space$|Shift)/.test(e.code)) e.stopImmediatePropagation();
}, true);

// ---- lifecycle ------------------------------------------------------------------------------------------------------
function openAll() { for (const h of H.hinges) if (!S.flat.has(h)) h.reset(1); }

function goExplore({ skip = false } = {}) {
  const first = S.mode !== 'explore';
  S.mode = 'explore';
  H.setCameraController(null);
  const cam = H.camera; cam.fov = H.frame.fovY; cam.near = 5; cam.updateProjectionMatrix();
  pc().steer(null); steering = false;
  const p = pc().heroPos, far = Math.hypot(p.x - S.spawn[0], p.z - S.spawn[1]) > 12;
  if (skip || far) pc().place(...S.spawn); else pc().place(p.x, p.z);   // the follow camera picks him up
  openAll();
  for (const fn of S.exploreHooks) fn();
  ui(false);
  if (skip && first) { const v = el('div', 'position:fixed;inset:0;z-index:6;background:#05081a;transition:opacity 1s;pointer-events:none'); requestAnimationFrame(() => requestAnimationFrame(() => { v.style.opacity = 0; setTimeout(() => v.remove(), 1100); })); }
}

/** Before H.start(): the camera controller, the end of the story, the restart hook. */
export function install() {
  if (S.mode === 'story') H.setCameraController(controller);
  H.cue(END, () => { if (S.mode === 'story') goExplore(); });
  H.cue(0, () => { if (S.mode === 'explore') goExplore({ skip: false }); });   // ?explore, and a restart in exploration
  H.onRestart(() => {
    openAll(); for (const w of S.walks) w.i = 0; steering = false;
    if (!Q.has('explore')) { S.mode = 'story'; H.setCameraController(controller); ui(true); for (const fn of S.storyHooks) fn(); }
  });
}

/** After H.start(): open the world, show the story's page, honour ?t= and ?explore. */
export function begin() {
  openAll();
  O.fit(H.renderer.domElement); addEventListener('resize', () => O.fit(H.renderer.domElement));
  if (S.mode === 'story') {                                                  // in exploration the cue at 0 hands over
    ui(true); for (const fn of S.storyHooks) fn();
    const t0 = Number(Q.get('t'));
    if (t0 > 0) { pc().restart(); pc().step(t0); pc().resume(); }
    waiting = !(t0 > 0);
  }
  phone();
}

// ---- phones: the story waits for a tap (the sound unlocks on it, so they start together); held upright, a card asks
// to turn the phone and the clock waits (index.html's .gate). Full screen where the browser allows it (not iPhone).
const upright = matchMedia('(pointer: coarse) and (orientation: portrait)');
let waiting = false, held = false;
const hold = (on) => { if (on === held) return; held = on; if (on) pc().step(0); else pc().resume(); };   // step: the clock stops
function phone() {
  const gate = document.getElementById('gate');
  if (!gate) return;
  gate.dataset.ready = 1; gate.classList.remove('help');                    // built: the loading card's work is done
  if (!matchMedia('(pointer: coarse)').matches || Q.has('capture')) { waiting = false; gate.classList.remove('on'); return; }
  const b = gate.querySelector('.begin'); b.innerHTML = '<b>Christmas Night</b><i>Tap to begin</i><small></small>';
  b.querySelector('small').textContent = window.CARD?.line ? `${CARD.line} · sound on` : 'sound on · a short story, then the village is yours';
  const settle = () => hold(waiting || upright.matches);
  gate.classList.toggle('on', waiting);
  gate.addEventListener('click', () => {
    if (!waiting || upright.matches) return;
    waiting = false; gate.classList.remove('on');
    document.documentElement.requestFullscreen?.()?.then(() => screen.orientation?.lock?.('landscape'))?.catch(() => {});
    pc().restart(); settle();
  });
  upright.addEventListener('change', settle);
  addEventListener('resize', () => { if (held) pc().step(0); });            // a held frame is drawn again at the new size
  settle();
}

/** Every step (scene.js's H.onStep). */
export function update(t) {
  if (S.mode === 'story') { walkStep(t); O.update(t); }
  if (debugEl) debugEl.textContent = S.mode === 'story' ? `t ${t.toFixed(1)}  ${sceneAt(t)[0]} ${sceneAt(t)[1]}` : `explore  t ${t.toFixed(1)}`;
}
