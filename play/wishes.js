// The Wishing Tree (round 2). E at the table of blank tags: write a wish (60 letters at most) and it is tied onto the
// ribbon tree with the others, dropping and swinging. E at the tree: read them, the camera gliding from tag to tag
// with the wish on a paper note. The tags hang on the tree's cross card (parts/dressing.js wishTree), on the two faces
// that look south toward the camera, each from a spot on a branch.
// Shared wishes: once SUPABASE_URL and SUPABASE_KEY are set (supabase/wishes.sql makes the table), the newest come
// down when exploring begins and a new wish goes up. Without them, or offline, the tree holds the village's own
// wishes and the ones written in this browser. The story always shows the village's own, so the video never changes.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { H, THREE, TAU } from '../parts/common.js';
import { S } from '../story/director.js';
import { interactable } from './controls.js';
import { cutout } from '../parts/boy.js';
import { wishTree, TAG_TABLE } from '../parts/dressing.js';
import * as sound from '../audio/sound.js';

// The Supabase project (Project Settings > API): its URL and publishable (anon) key. Both are public by design: the
// row-level security in supabase/wishes.sql decides what a visitor may do (read the shown wishes, add one).
const SUPABASE_URL = 'https://qctwyzdxjujtrkswtctk.supabase.co', SUPABASE_KEY = 'sb_publishable_gYA4Alb4vv7CLkq0CSnAtg_wfhPH3sI';

const SEEDS = [
  'Snow on Christmas morning', 'That Grandpa feels better soon', 'A sled faster than Tom’s', 'Peace, everywhere',
  'Hot cocoa that never gets cold', 'To see Santa, just once', 'That my brother comes home', 'A puppy. Please!',
  'More time with the people I love', 'Warm mittens for everyone', 'To find all ten gifts', 'That the pond freezes early',
  'A quiet, happy new year', 'Friends who stay', 'That Mum gets some rest', 'More kindness',
  'To learn the piano', 'Lights on every street', 'A white Christmas next year too', 'That nobody is lonely tonight',
  'The biggest snowman in the village', 'A good harvest', 'Laughter at our table', 'Another year here, together',
];
const TAGS = 24, TAG_H = 1.4, LIMIT = 60, READ = 4.5, STORE = 'christmas-night:wishes';
const [treeImg, tagImg] = await Promise.all(['wish-tree', 'wish-tag'].map((n) => cutout(`19-wishing-tree-viewpoint/${n}`)));
const pc = () => window.__papercraft, touch = matchMedia('(pointer: coarse)').matches;
const tags = [];   // { pivot (at the knot, facing out), swing, card, text, t0 (tied on), kick (nudged), phase }
let clock = 0, reading = false, writing = false, busy = false, cur = 0, nextAt = 0, from = null, fov0 = 0, back = null;

// ---- the tags: the blank tag print with the wish written on it in ink ------------------------------------------------
const wrap = (g, text, w) => text.split(/\s+/).reduce((L, word) => {
  const t = L.length ? `${L[L.length - 1]} ${word}` : word;
  if (L.length && g.measureText(t).width <= w) L[L.length - 1] = t; else L.push(word);
  return L;
}, []);
function print(text) {
  const c = document.createElement('canvas'), w = c.width = Math.round(tagImg.naturalWidth * 1.5), h = c.height = Math.round(tagImg.naturalHeight * 1.5), g = c.getContext('2d');
  g.drawImage(tagImg, 0, 0, w, h);
  const bw = w * 0.7, bh = h * 0.48, cy = h * 0.66;                  // the tag's body, below its hole
  let px = 34, lines;
  for (; px > 14; px -= 2) {
    g.font = `italic ${px}px Georgia, serif`; lines = wrap(g, text, bw);
    if (lines.length * px * 1.2 <= bh && lines.every((l) => g.measureText(l).width <= bw)) break;
  }
  g.font = `italic ${px}px Georgia, serif`; lines = wrap(g, text, bw);
  g.fillStyle = '#3b2a40'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, w / 2, cy + (i - (lines.length - 1) / 2) * px * 1.2, bw));
  return c;
}
function write(i, text) {
  const T = tags[i]; if (!T || T.text === text) return;
  if (T.card) {
    T.swing.remove(T.card);
    T.card.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
  }
  T.card = imageCard(print(text), { height: TAG_H, paper: H.paper, rim: 0, thickness: 0.03, maxPx: 384 });
  T.card.position.y = -TAG_H;                                         // it hangs from its string loop
  T.card.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  T.swing.add(T.card); T.text = text;
}

// where the tags tie on: spots on the branches (the print is solid there), spread out, none near the trunk where the
// two planes cross. Plane A is the card's z = 0 plane, plane B its x = 0 plane (paperkit imageCard cross); with the
// tree's yaw of 45 deg (dressing.js) A's +z face and B's -x face look south.
function spots() {
  const W = treeImg.naturalWidth, Hp = treeImg.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = Hp;
  const g = c.getContext('2d'); g.drawImage(treeImg, 0, 0);
  const a = g.getImageData(0, 0, W, Hp).data, { width: w, height: h } = wishTree.userData.card;
  const solid = (u, y) => { const x = Math.round((0.5 + u / w) * (W - 1)), r = Math.round((1 - y / h) * (Hp - 1)); return x >= 0 && x < W && r >= 0 && r < Hp && a[(r * W + x) * 4 + 3] > 200; };
  const rng = P2.rng(4613), out = [];
  for (const plane of [0, 1]) {
    const cand = [];
    for (let u = -w / 2 + 0.6; u <= w / 2 - 0.6; u += 0.3) for (let y = h * 0.48; y <= h * 0.9; y += 0.3) if (Math.abs(u) > 0.85 && solid(u, y) && solid(u, y + 0.2)) cand.push([u, y]);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const pick = [];
    for (const p of cand) if (pick.length < TAGS / 2 && pick.every((q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.7) > 1.25)) pick.push(p);
    out.push(...pick.map(([u, y]) => ({ plane, u, y, phase: rng() * TAU })));
  }
  return out.sort((p, q) => p.u - q.u);                               // left to right as the camera sees the tree
}

// ---- reading: the camera glides from tag to tag, the wish on a paper note -----------------------------------------------
const camAt = new THREE.Vector3(), look = new THREE.Vector3(), goal = new THREE.Vector3(), aim = new THREE.Vector3(), dir = new THREE.Vector3(), fitAt = new THREE.Vector3();
let fresh = true;
function cam(t, dt, ctx) {
  const T = tags[cur];
  T.pivot.getWorldPosition(aim); aim.y -= TAG_H * 0.55; T.pivot.getWorldDirection(dir);
  goal.copy(aim).addScaledVector(dir, 5); goal.y += 1.1;
  if (fresh) { camAt.copy(goal); look.copy(aim); fresh = false; }
  else { const k = 1 - Math.exp(-dt * 2.2); camAt.lerp(goal, k); look.lerp(aim, k); }
  ctx.camera.position.copy(camAt); ctx.camera.lookAt(look);
  if (ctx.camera.fov !== 36) { ctx.camera.fov = 36; ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); }
  ctx.setFocus(look.x, look.y, look.z);
  if (look.distanceTo(fitAt) > 2) { fitAt.copy(look); ctx.fitShadow(ctx.lights, look); }
}
function show() { tags[cur].kick = clock; noteText.textContent = `“${tags[cur].text}”`; noteCount.textContent = `${cur + 1} of ${tags.length}`; }
function read(i) {
  const p = pc().heroPos; from = [p.x, p.z]; back.x = p.x; back.z = p.z;
  reading = true; fresh = true; fitAt.set(1e9, 0, 0); cur = i; nextAt = clock + READ; fov0 = H.camera.fov;
  note.style.display = 'block'; show(); H.setCameraController(cam);
}
function stopReading() {
  reading = false; note.style.display = 'none'; H.setCameraController(null);
  H.camera.fov = fov0; H.camera.near = 5; H.camera.updateProjectionMatrix();
  const p = pc().heroPos; pc().place(p.x, p.z);                                // the follow camera picks him up again
}

// ---- writing: a paper card with one line; the wish goes up to the shared tree, then onto a tag --------------------------
const mine = () => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; } };
const remember = (text) => { try { localStorage.setItem(STORE, JSON.stringify([text, ...mine().filter((w) => w !== text)].slice(0, 12))); } catch { /* private mode */ } };
const headers = () => (SUPABASE_KEY.startsWith('eyJ') ? { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } : { apikey: SUPABASE_KEY });   // a legacy anon JWT, or a publishable key
async function send(text) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return 'local';
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/wishes`, { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ text }) });
    if (r.ok) return 'ok';
    const e = await r.json().catch(() => ({}));
    return e.code === '23514' ? 'unkind' : 'busy';                     // 23514: the table's check turned it down
  } catch { return 'offline'; }                                         // ponytail: an offline wish stays on this device only
}
async function load() {
  let shared = [];
  if (SUPABASE_URL && SUPABASE_KEY) {
    try { const r = await fetch(`${SUPABASE_URL}/rest/v1/wishes?select=text&order=id.desc&limit=${TAGS}`, { headers: headers() }); if (r.ok) shared = (await r.json()).map((w) => w.text); }
    catch (e) { console.warn('wishes: the shared tree is out of reach', e); }
  }
  if (S.mode !== 'explore') return;
  const seen = new Set(), list = [];
  for (const s of [...mine(), ...shared, ...SEEDS]) { const k = String(s).trim(); if (k && !seen.has(k.toLowerCase()) && list.length < tags.length) { seen.add(k.toLowerCase()); list.push(k); } }
  list.forEach((s, i) => write(i, s));
}
function hang(text) {
  let i = tags.findIndex((T) => T.text === text);
  if (i < 0) { i = tags.map((T) => SEEDS.includes(T.text)).lastIndexOf(true); if (i < 0) i = tags.length - 1; write(i, text); tags[i].t0 = clock; }
  sound.chime(); read(i);
}
function openForm() { writing = true; form.style.display = 'block'; msg.textContent = ''; input.value = ''; if (touch) input.focus(); else setTimeout(() => input.focus()); }   // later: the E that opened it must not type
function closeForm() { writing = false; form.style.display = 'none'; input.blur(); }

// ---- the page: the writing card and the reading note ------------------------------------------------------------------
const style = document.createElement('style');
style.textContent = `
.wish-form, .wish-note { position: fixed; z-index: 4; left: 50%; display: none; background: #f4ead6; color: #2b2233; font-family: Georgia, serif;
  border-radius: 2px; box-shadow: 0 1px 0 #c9b896, 0 3px 0 rgba(60,40,20,.25), 0 10px 22px rgba(5,10,40,.5); }
.wish-form { top: 50%; transform: translate(-50%, -50%) rotate(-.5deg); width: min(88vw, 420px); box-sizing: border-box; padding: 1.1em 1.4em 1.2em; text-align: center; }
.wish-form p { margin: 0 0 .6em; }
.wish-form .wish-title { font-style: italic; font-size: 1.35em; color: #a3271f; }
.wish-form input { width: 100%; box-sizing: border-box; font: italic 1.15em Georgia, serif; color: #2b2233; background: #fffaf0; border: 0; border-bottom: 2px solid #c9b896; padding: .4em .3em; outline: none; margin-bottom: .5em; }
.wish-form .wish-hint { font-size: .8em; color: #7a5a3a; }
.wish-form .wish-msg { font-size: .9em; color: #a3271f; min-height: 1.2em; }
.wish-form button { font: 1em Georgia, serif; border: 0; border-radius: 2px; padding: .45em 1em; margin: .2em .3em 0; cursor: pointer; }
.wish-form button[type=submit] { background: #a3271f; color: #f4ead6; }
.wish-form button[type=button] { background: none; color: #4a3f5c; text-decoration: underline; }
.wish-note { bottom: 15%; transform: translateX(-50%) rotate(-.5deg); max-width: 70vw; padding: .5em 1.2em .55em; font-style: italic; font-size: clamp(17px, 2.6vh, 28px); text-align: center; pointer-events: none; }
.wish-note small { display: block; font-style: normal; font-variant: small-caps; letter-spacing: .1em; font-size: .55em; color: #7a5a3a; margin-top: .2em; }`;
document.head.appendChild(style);
const form = document.createElement('form'); form.className = 'wish-form';
form.innerHTML = `<p class="wish-title">Write a wish on a tag</p><input maxlength="${LIMIT}" placeholder="I wish…" autocomplete="off" enterkeyhint="done" aria-label="Your wish">
<p class="wish-hint">Everyone who visits can read it. No names, please.</p><p class="wish-msg" role="status"></p><button type="submit">Hang it on the tree</button><button type="button">Never mind</button>`;
const input = form.querySelector('input'), msg = form.querySelector('.wish-msg');
const note = document.createElement('div'); note.className = 'wish-note'; note.innerHTML = '<span></span><small></small>';
const [noteText, noteCount] = note.children;
document.body.append(form, note);
for (const ev of ['keydown', 'keyup']) form.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape') closeForm(); });   // typing never walks him
form.querySelector('button[type=button]').addEventListener('click', closeForm);
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = input.value.replace(/\s+/g, ' ').trim().slice(0, LIMIT); if (!text || busy) return;
  busy = true; msg.textContent = 'Tying it on…'; const r = await send(text); busy = false;
  if (r === 'unkind') { msg.textContent = 'That one can’t go on the tree. Try another wish?'; return; }
  if (r === 'busy') { msg.textContent = 'The tree is busy. Try again in a minute.'; return; }
  remember(text); closeForm(); hang(text);
});

export function build() {
  for (const s of spots()) {
    const pivot = new THREE.Group(), swing = new THREE.Group();
    if (s.plane === 0) pivot.position.set(s.u, s.y, 0.15);
    else { pivot.position.set(-0.15, s.y, s.u); pivot.rotation.y = -Math.PI / 2; }
    pivot.add(swing); wishTree.add(pivot);
    tags.push({ pivot, swing, card: null, text: null, t0: -9, kick: -9, phase: s.phase });
  }
  SEEDS.forEach((s, i) => write(i, s));
  wishTree.updateWorldMatrix(true, false);
  const tree = wishTree.getWorldPosition(new THREE.Vector3()), [tx, tz, ty] = TAG_TABLE;
  const free = () => S.mode === 'explore' && !writing && !reading;
  interactable({ x: tx + Math.sin(ty) * 1.6, z: tz + Math.cos(ty) * 1.6, r: 2.4, label: 'Write a wish on a tag', use: openForm, when: free });
  interactable({ x: tree.x, z: tree.z + 2.8, r: 3, label: 'Read the wishes', use: () => read(0), when: free });
  back = interactable({ x: 0, z: 0, r: 3, label: 'Step back', use: stopReading, when: () => reading });
  S.onExplore(load);
  S.onStory(() => { if (reading) stopReading(); closeForm(); SEEDS.forEach((s, i) => write(i, s)); });
  H.onRestart(() => { if (reading) stopReading(); });
}
export function update(t) {
  clock = t;
  for (const T of tags) {
    const s = t - T.t0, k = t - T.kick;
    T.swing.rotation.x = s >= 0 && s < 3 ? -1.35 * Math.exp(-6 * s) * (1 + 6 * s) : 0;        // tied on: it drops from flat and hangs
    T.swing.rotation.z = 0.035 * Math.sin(t * 1.1 + T.phase) + (k >= 0 && k < 4 ? 0.22 * Math.exp(-2.2 * k) * Math.sin(6 * k) : 0);
  }
  if (!reading) return;
  const p = pc().heroPos;
  if (Math.hypot(p.x - from[0], p.z - from[1]) > 0.6) stopReading();         // he walked off
  else if (t > nextAt) { cur = (cur + 1) % tags.length; nextAt = t + READ; show(); }
}
