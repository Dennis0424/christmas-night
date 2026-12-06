// Session F owns this file (see PLAN.md): the sound engine. audio/score.js says what sounds when and how each sound is
// made; this file plays it.
//   Live: one AudioContext, unlocked on the first pointer or key. A lookahead scheduler plays the score and the story's
//         sounds by story time (a restart, ?t= or Skip re-anchors it), the beds follow their keyframes; in exploration
//         only ambience: wind, the fires, the square's crowd and carollers, louder and panned as the boy nears them,
//         and the quiet piano loop. Every sound is synthesised in a worker (score.js), never on a frame.
//   Offline: H.setMusicRenderer renders the score and every story sound for [from, from + sec) (capture.py --audio).
//   M or the paper speaker (bottom left) mutes every sound on the page, the harness's paper too; remembered per browser.
// Exports for the other sessions (call them guarded: sound?.boom?.(x, y, z)):
//   boom(x, y, z), whistle(x, y, z)   a firework bursting / going up at a world position (parts/fireworks.js)
//   play(name, { x, y, z, gain })      any of score.js's VARIANTS: boom whistle jingle cheer bell tick key
//   chime()                            a reward: a few quiet harp notes on the chord of the exploration music now
//   source(name, { x, z, r, g, kind })  place or move an ambient source in exploration, kind 'fire' | 'crowd' | 'carol'
//                                      (session A: source('roomFire', { x, z }) at the room's fireplace)
import { SURFACES, hashSeed } from 'papercraft/lib/paper-sound.js';
import { makeHallIR } from 'papercraft/lib/paper-music.js';
import { H } from '../parts/common.js';
import { INTERIOR, inRect } from '../parts/map.js';
import { toWorld, DOOR_X } from '../parts/house.js';
import { synth, cuesIn, BEDS, gainAt, exploreIn, loopChordAt, VARIANTS, LOOP_LEN } from './score.js';

const Q = new URLSearchParams(location.search), pc = () => window.__papercraft, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LOOKAHEAD = 0.4;   // s of sound scheduled ahead of the story clock
const TAIL = 10;         // s: the longest sound (a church bell) - an offline window starts this far back
const KIND = { fire: 'fire', crowd: 'crowd', carol: 'carol' };
let S = null;

// ---- mute: every live AudioContext on the page registers here (the harness's paper sounds too) -----------------------
const MUTE_KEY = 'christmas-night-muted', AC = window.AudioContext || window.webkitAudioContext, CTXS = new Set();
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* no storage: start with sound */ }
if (AC) window.AudioContext = class extends AC {
  constructor(o) { super(o); CTXS.add(this); if (muted) this.suspend(); }
  resume() { return muted ? Promise.resolve() : super.resume(); }   // the harness resumes its own on every key: not while muted
};
let btn = null;
function setMuted(m) {
  muted = m;
  try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* fine */ }
  for (const c of CTXS) if (m) c.suspend(); else AC.prototype.resume.call(c);
  drawButton();
}
function drawButton() {
  if (!btn) return;
  btn.title = muted ? 'Sound off (M)' : 'Sound on (M)';
  btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-pressed', String(muted));
  btn.innerHTML = `<svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5h3.5l5-4.2v13.4l-5-4.2H2.5z" fill="currentColor"/>${
    muted ? '<path d="M15 7.5l5 5M20 7.5l-5 5"/>' : '<path d="M14.6 7.2a4 4 0 0 1 0 5.6M17.2 4.6a7.6 7.6 0 0 1 0 10.8"/>'}</svg>`;
}

// ---- the output: per-voice gain, pan and hall send -> a soft knee (unity below 0.72) -> master --------------------------
const KNEE = (() => { const c = new Float32Array(4097), k = 0.72; for (let i = 0; i < c.length; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a <= k ? a : k + (1 - k) * Math.tanh((a - k) / (1 - k))); } return c; })();
function makeOut(c) {
  const bus = c.createGain(), wet = c.createGain(), conv = c.createConvolver(), pre = c.createGain(), shaper = c.createWaveShaper(), master = c.createGain();
  conv.normalize = false; conv.buffer = makeHallIR(c, { duration: 2.6, seed: 23, lpHz: 2000 });
  pre.gain.value = 0.5; shaper.curve = KNEE;
  wet.connect(conv); conv.connect(pre); bus.connect(pre); pre.connect(shaper); shaper.connect(master); master.connect(c.destination);
  return { bus, wet, master };
}
/** One sound: buffer -> (low-pass) -> gain -> pan -> dry bus + hall send. e: { g, p, w, lp }. */
function voice(c, o, buf, when, e, off = 0, loop = false) {
  const src = c.createBufferSource(), gn = c.createGain(), pn = c.createStereoPanner();
  src.buffer = buf; src.loop = loop;
  let node = src;
  if (e.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = e.lp; f.Q.value = 0.5; src.connect(f); node = f; }
  gn.gain.value = e.g; pn.pan.value = clamp(e.p || 0, -1, 1);
  node.connect(gn); gn.connect(pn); pn.connect(o.bus);
  if (e.w) { const s = c.createGain(); s.gain.value = e.w; pn.connect(s); s.connect(o.wet); }
  src.start(when, off);
  return { src, gn, pn, f: node === src ? null : node };
}
const toBuffer = (c, d, sr) => { const b = c.createBuffer(d.length, d[0].length, sr); d.forEach((ch, i) => b.copyToChannel(ch, i)); return b; };

// ---- live ----------------------------------------------------------------------------------------------------------------
let ctx = null, out = null, worker = null;
const bufs = new Map(), asked = new Set(), queue = [], voices = new Set(), chans = new Map();
let offset = 0, until = 0, anchored = false, lastT = -1, lastMode = null, exploreAt = 0, realtime = false, lastWall = 0, extFireworks = false, idling = false;
const recorded = [];     // story-time sounds other sessions asked for (fireworks), for the offline render

function unlock() {
  if (!AC) return;
  if (!ctx) {
    try { ctx = new window.AudioContext({ sampleRate: 48000, latencyHint: 'interactive' }); } catch { ctx = new window.AudioContext(); }
    out = makeOut(ctx);
    startWorker();
    prefetch();
  }
  if (!muted && ctx.state === 'suspended') ctx.resume();
}
function startWorker() {
  try {   // a module worker imports score.js and synthesises there: a new piano pitch costs ~60 ms, never on a frame
    const src = `import { synth } from ${JSON.stringify(new URL('./score.js', import.meta.url).href)};\nonmessage = (e) => { const d = synth(e.data.key, e.data.sr); postMessage({ key: e.data.key, d }, d.map((c) => c.buffer)); };`;
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), { type: 'module' });
    worker.onmessage = (e) => took(e.data.key, e.data.d);
    worker.onerror = (e) => { e.preventDefault?.(); worker = null; for (const k of asked) if (!bufs.has(k)) queue.push(k); idle(); };
  } catch { worker = null; }
}
function took(k, d) { if (!bufs.has(k)) bufs.set(k, toBuffer(ctx, d, ctx.sampleRate)); }
function ask(k) { if (asked.has(k)) return; asked.add(k); if (worker) worker.postMessage({ key: k, sr: ctx.sampleRate }); else { queue.push(k); idle(); } }
// without a worker: one sound per task on the page (a hitch per new sound, but sound)
function idle() { if (idling || !queue.length) return; idling = true; setTimeout(() => { idling = false; const k = queue.shift(); if (k && !bufs.has(k)) took(k, synth(k, ctx.sampleRate)); idle(); }, 40); }
/** Ask for every sound in the order it will be needed from now (the worker answers in order). */
function prefetch() {
  const t = pc()?.time ?? 0, keys = [];
  const explore = () => { keys.push('wind', 'room', 'fire', 'crowd', 'carol'); for (const e of exploreIn(0, LOOP_LEN)) keys.push(e.k); for (let m = 72; m < 84; m++) keys.push(`harp:${m}`); };
  if (S?.mode === 'explore') explore();
  for (const b of Object.values(BEDS)) keys.push(b.k);
  for (const e of cuesIn(Math.max(0, t - 1), Infinity)) keys.push(e.k);
  for (const v of Object.values(VARIANTS)) keys.push(...v.k);
  explore();
  for (const e of cuesIn(0, t)) keys.push(e.k);
  keys.forEach(ask);
}
function playLive(e, when) {
  const b = bufs.get(e.k); if (!b) { ask(e.k); return; }
  const now = ctx.currentTime, off = Math.max(0, now - when);   // a little late: start where it would be by now
  if (off > Math.min(0.15, b.duration)) return;
  const v = voice(ctx, out, b, Math.max(when, now), e, off);
  voices.add(v); v.src.onended = () => voices.delete(v);
}
function hush(now) { for (const v of voices) { v.gn.gain.cancelScheduledValues(now); v.gn.gain.setTargetAtTime(0, now, 0.05); try { v.src.stop(now + 0.4); } catch { /* stopped */ } } voices.clear(); }

// the ambient sources of exploration (a channel each); the story's beds are channels too
const [hx, hz] = toWorld(DOOR_X, -0.7);
const SOURCES = {
  hearth:   { kind: 'fire', x: hx, z: hz, r: 9, g: 0.06 },
  roomFire: { kind: 'fire', x: INTERIOR.x - 8, z: INTERIOR.z - 5, r: 9, g: 0.06 },   // a guess until the room's fireplace calls source()
  square:   { kind: 'crowd', x: 0, z: -58, r: 24, g: 0.09 },
  market:   { kind: 'crowd', x: 35, z: -60, r: 16, g: 0.06 },
  carol:    { kind: 'carol', x: -7, z: -66, r: 20, g: 0.16, w: 0.4 },
};
export function source(name, o = {}) { SOURCES[name] = { kind: 'fire', r: 9, g: 0.06, ...SOURCES[name], ...o }; }

function channel(name, k, lp, w) {
  let ch = chans.get(name);
  if (!ch) { const b = bufs.get(k); if (!b) { ask(k); return null; } ch = voice(ctx, out, b, ctx.currentTime + 0.02, { g: 0, p: 0, w, lp }, (pc()?.time ?? 0) % b.duration, true); ch.g = 0; ch.p = 0; chans.set(name, ch); }
  return ch;
}
function steer(ch, g, p, now) {
  if (Math.abs(g - ch.g) > 1e-4) { ch.gn.gain.setTargetAtTime(g, now, 0.15); ch.g = g; }
  if (Math.abs(p - ch.p) > 0.01) { ch.pn.pan.setTargetAtTime(p, now, 0.15); ch.p = p; }
}
const _r = new H.THREE.Vector3();
/** Gain and pan of a sound at (x, y, z) heard by the boy (exploration) or the camera (the story). */
function place(x = 0, y = 0, z = 0, r = 30) {
  const story = S.mode === 'story', cam = H.camera, hp = pc()?.heroPos;
  const lx = story || !hp ? cam.position.x : hp.x, ly = story || !hp ? cam.position.y : hp.y + 2, lz = story || !hp ? cam.position.z : hp.z;
  const dx = x - lx, dz = z - lz, d = Math.hypot(dx, y - ly, dz);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); const rl = Math.hypot(_r.x, _r.z) || 1;
  return { g: 1 / (1 + (d / r) ** 2), p: clamp((dx * _r.x + dz * _r.z) / rl / (d + r * 0.25), -1, 1) * 0.7, d };
}
function beds(t, now) {
  const story = S.mode === 'story';
  for (const [name, b] of Object.entries(BEDS)) {
    let g = story ? gainAt(b.g, t) : 0;
    if (!story) {   // exploration: the wind outdoors, the room and the wind at the window indoors
      const hp = pc().heroPos, inside = inRect(INTERIOR.walk, hp.x, hp.z);
      g = name === 'wind' ? (inside ? 0 : 0.09) : name === 'windIn' ? (inside ? 0.06 : 0) : name === 'room' ? (inside ? 0.016 : 0) : 0;
    }
    const ch = g > 0 || chans.has(name) ? channel(name, b.k, b.lp, b.w) : null;
    if (ch) steer(ch, g, 0, now);
  }
  let duck = 1;
  for (const [name, s] of Object.entries(SOURCES)) {
    const k = KIND[s.kind] || 'fire', sp = story ? null : place(s.x, 1.5, s.z, s.r), g = sp ? s.g * sp.g : 0;
    if (name === 'carol') duck = 1 - 0.75 * (sp ? sp.g : 0);
    const ch = g > 1e-4 || chans.has(name) ? channel(name, k, k === 'crowd' ? 1700 : 0, s.w ?? 0.15) : null;
    if (ch) steer(ch, g, sp ? sp.p : 0, now);
  }
  return duck;
}

// ---- the module contract ---------------------------------------------------------------------------------------------
export function build(s) {
  S = s;
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, unlock, true);
  addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) setMuted(!muted); });
  document.addEventListener('visibilitychange', () => { for (const c of CTXS) if (document.hidden) c.suspend(); else if (!muted) AC.prototype.resume.call(c); });
  if (!Q.has('capture')) {
    btn = document.createElement('button');
    btn.style.cssText = 'position:fixed;z-index:4;left:22px;bottom:18px;width:44px;height:36px;padding:0;display:grid;place-items:center;color:#2b2233;background:#f4ead6;border:0;border-radius:2px;box-shadow:0 2px 0 rgba(60,40,20,.3),0 6px 16px rgba(5,10,40,.45);cursor:pointer';
    btn.addEventListener('click', () => { setMuted(!muted); btn.blur(); });
    document.body.appendChild(btn); drawButton();
  }
  // footsteps crunch in snow outdoors and knock on the boards indoors (the boy's surface is 'path' everywhere)
  SURFACES.snow = { ...SURFACES.grass, bedHz: 850, bedQ: 0.7, bedGain: 0.7, resHz: [620, 1250], resQ: [1.0, 1.2], grain: 0.32, scuffs: 6, lpHz: 1500, gain: 0.8 };
  const base = H.heroSurface;
  H.heroSurface = (x, z, s) => { const k = base ? base(x, z, s) : 'grass'; return k === 'path' || k === 'grass' ? (inRect(INTERIOR.walk, x, z) ? 'wood' : 'snow') : k; };
  // is this step the real-time loop (not a fast-forward like ?t= or a capture's step(T))? Only then is anything played.
  H.onStep((t, dt) => { const w = performance.now(); realtime = dt > 0 && w - lastWall > dt * 300; lastWall = w; });
  H.onRestart(() => { recorded.length = 0; });
  H.setMusicRenderer(renderStory);
}

export function update(t) {
  if (!ctx || ctx.state !== 'running' || !realtime) { anchored = false; return; }
  const now = ctx.currentTime, mode = S.mode, jumped = mode !== lastMode || t < lastT - 0.2;
  if (jumped || !anchored || Math.abs(now - offset - t) > 0.25) {
    if (jumped) { hush(now); if (mode === 'explore') exploreAt = t + (lastMode === 'story' ? 1.5 : 0.3); }
    offset = now - t; until = jumped ? t : Math.max(until, t); anchored = true;   // a drift re-anchor never replays
  }
  lastMode = mode; lastT = t;
  const heard = beds(t, now), duck = now < quietUntil ? 0 : heard, t1 = t + LOOKAHEAD;   // a performance (perform) silences the loop
  if (mode === 'story') { for (const e of cuesIn(until, t1)) if (!(e.fw && extFireworks)) playLive(e, offset + e.t); }
  else for (const e of exploreIn(until - exploreAt, t1 - exploreAt)) playLive({ ...e, g: e.g * duck }, offset + exploreAt + e.t);
  until = t1;
}

/** Play one of score.js's VARIANTS at a world position: louder and panned by where it is. Logged in the story for the
 *  offline render. Returns false when there is no such sound. */
export function play(name, { x = 0, y = 0, z = 0, gain = 1 } = {}) {
  const V = VARIANTS[name]; if (!V || !S) return false;
  const t = pc()?.time ?? 0, sp = place(x, y, z, V.r);
  const e = { t, k: V.k[hashSeed(name, Math.round(t * 30), Math.round(x), Math.round(z)) % V.k.length], g: V.g * gain * sp.g, p: sp.p, w: V.w, lp: Math.round(clamp(1200 + 9000 * V.r / (V.r + sp.d), 1200, 10200)) };
  if (S.mode === 'story') { recorded.push(e); if (name === 'boom' || name === 'whistle') extFireworks = true; }
  if (ctx && ctx.state === 'running' && realtime) playLive(e, ctx.currentTime + 0.005);
  return true;
}
export const boom = (x, y, z) => play('boom', { x, y, z });
export const whistle = (x, y, z) => play('whistle', { x, y, z });
/** A reward (sound.md section 7): three quiet harp notes on the chord the exploration music is playing now. */
export function chime() {
  if (!ctx || ctx.state !== 'running' || S?.mode !== 'explore') return false;
  loopChordAt((pc()?.time ?? 0) - exploreAt).slice(0, 3).forEach((m, i) => playLive({ k: `harp:${m}`, g: 0.06, p: (i - 1) * 0.2, w: 0.45 }, ctx.currentTime + 0.02 + i * 0.09));
  return true;
}

/** A one-off performance in exploration (play/carols.js): every { t, k, g, p, w } starts t s after its sounds are ready
 *  (at most ~3 s); the exploration loop rests until it ends. Returns { stop(), at } (at: the pc time it began, or null). */
let quietUntil = 0;
export function perform(events) {
  const mine = [], h = { at: null, stopped: false, stop() {
    this.stopped = true; quietUntil = 0; if (!ctx) return; const now = ctx.currentTime;
    for (const v of mine) { v.gn.gain.cancelScheduledValues(now); v.gn.gain.setTargetAtTime(0, now, 0.08); try { v.src.stop(now + 0.5); } catch { /* stopped */ } }
  } };
  if (!ctx || ctx.state !== 'running' || !realtime || S?.mode !== 'explore') return h;
  const keys = [...new Set(events.map((e) => e.k))]; keys.forEach(ask);
  (async () => {
    for (let i = 0; i < 30 && keys.some((k) => !bufs.has(k)); i++) await new Promise((r) => setTimeout(r, 100));
    if (h.stopped || S?.mode !== 'explore') return;
    const t0 = ctx.currentTime + 0.1; let end = t0;
    for (const e of events) { const b = bufs.get(e.k); if (!b) continue; const v = voice(ctx, out, b, t0 + e.t, e); mine.push(v); voices.add(v); v.src.onended = () => voices.delete(v); end = Math.max(end, t0 + e.t + b.duration); }
    quietUntil = end; h.at = pc()?.time ?? 0;
  })();
  return h;
}

/** For a console check: (await import('./audio/sound.js')).stats() */
export const stats = () => ({ state: ctx?.state ?? 'locked', muted, contexts: [...CTXS].map((c) => c.state), worker: !!worker, buffers: bufs.size, asked: asked.size, voices: voices.size, beds: [...chans].filter(([, c]) => c.g > 0).map(([n, c]) => `${n} ${c.g.toFixed(3)}`), mode: S?.mode, recorded: recorded.length });

// ---- offline: the score and every story sound in [from, from + sec), for capture.py --audio ----------------------------
const OFF = new Map();   // synthesised channels by sample rate and key, kept between renders
async function renderStory(sec, sr, from = 0) {
  const c = new OfflineAudioContext(2, Math.max(1, Math.ceil(sec * sr)), sr), o = makeOut(c), local = new Map();
  const get = (k) => { let b = local.get(k); if (!b) { const id = `${sr}|${k}`; if (!OFF.has(id)) OFF.set(id, synth(k, sr)); local.set(k, b = toBuffer(c, OFF.get(id), sr)); } return b; };
  const one = (e) => { const b = get(e.k), rel = e.t - from; if (rel < sec && rel + b.duration > 0) voice(c, o, b, Math.max(0, rel), e, Math.max(0, -rel)); };
  for (const e of cuesIn(from - TAIL, from + sec)) if (!(e.fw && extFireworks)) one(e);
  for (const e of recorded) if (e.t >= from - TAIL && e.t < from + sec) one(e);
  for (const b of Object.values(BEDS)) {
    let on = false; for (let s = 0; s <= sec + 0.5 && !on; s += 0.5) on = gainAt(b.g, from + s) > 0;
    if (!on) continue;
    const buf = get(b.k), g = voice(c, o, buf, 0, { ...b, g: 0 }, from % buf.duration, true).gn.gain;
    g.setValueAtTime(gainAt(b.g, from), 0);
    for (let s = 0.1; s < sec + 0.1; s += 0.1) g.linearRampToValueAtTime(gainAt(b.g, from + s), s);
  }
  o.master.gain.setValueAtTime(0, 0); o.master.gain.linearRampToValueAtTime(1, 0.02);   // a window that starts mid-sound: no click
  return c.startRendering();
}
