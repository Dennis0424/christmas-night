// Session E. Hidden Gifts: the ten presents Santa dropped, one at each GIFT_SPOT (parts/map.js), each a folded paper
// box with a bow, tucked behind a drift, a bush or a log pile of its own. E picks one up (it folds away flat) and the
// paper tag at the top right counts them. After all ten a big present rises in the square; opening it lets its walls
// fall open, its lid swings up with the Christmas message printed inside, a little tree pops up, and Santa
// (santa.lowPass) and the fireworks (fireworks.finale) join in (session B's, called guarded). Exploration only; the
// finds are kept in localStorage. ?debug: window.__gifts = { pick(i), all(), reset() }.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { H, C, D, SN, THREE, snowShade } from '../parts/common.js';
import { GIFT_SPOTS } from '../parts/map.js';
import { interactable } from './controls.js';
import * as santa from '../parts/santa.js';
import * as fireworks from '../parts/fireworks.js';

const KEY = 'christmas-night.gifts.v1', N = GIFT_SPOTS.length;
const BIG = { x: 8, z: -51, w: 3.4, h: 2.6, yaw: -0.5 };                          // the big present in the square
const WRAPS = [[C.red, C.gold], [C.blue, C.cream], [C.green, C.red], [C.gold, C.red], [C.cream, C.green]];
const rr = P2.rng(5201), between = (a, b) => a + rr() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const catchUp = (u) => (u <= 0 ? 0 : u < 1 ? sm(0, 1, u) + 0.35 * Math.sin(Math.PI * u) * u : 1 + 0.16 * Math.exp(-3.5 * (u - 1)) * Math.sin(26 * (u - 1)));
const fall = (u) => (u <= 0 ? 0 : u < 1 ? u * u : 1 - 0.06 * Math.exp(-7 * (u - 1)) * Math.abs(Math.sin(14 * (u - 1))));   // accelerating, one slap

let S = null, clock = 0, life = null, sparkle = null, tagEl = null, swingT = -9;
const gifts = [];
const state = { found: new Array(N).fill(false), opened: false };
const count = () => state.found.filter(Boolean).length;
function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { o.found?.forEach((i) => { if (i < N) state.found[i] = true; }); state.opened = !!o.opened; } } catch { /* private window: nothing kept */ } }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ found: state.found.flatMap((f, i) => (f ? [i] : [])), opened: state.opened })); } catch { /* not kept */ } }

// ---- prints -------------------------------------------------------------------------------------------------------
const wrapPaint = (c, rb, { band = true, dots = true } = {}) => (P) => {
  const { box } = P; P.gradient(P2.shade(c, 0.06), P2.shade(c, -0.12), 0.4); P.felt(0.5);
  if (dots) P.draw((g) => { g.fillStyle = P2.mix(c, '#ffffff', 0.35); for (let y = box.y0 + 0.18; y < box.y1; y += 0.34) for (let x = box.x0 + ((y * 3) % 0.3) + 0.1; x < box.x1; x += 0.3) D.ell(g, x, y, 0.045, 0.045); });
  if (band) P.layer((g) => D.rect(g, (box.x0 + box.x1) / 2 - 0.13, box.y0 - 0.1, 0.26, box.h + 0.2), rb, { depth: 0.6 });
  P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 6 });
};
const lidPaint = (c, rb) => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  wrapPaint(c, rb, { band: false })(P);
  P.layer((g) => { D.rect(g, cx - 0.13, box.y0 - 0.1, 0.26, box.h + 0.2); D.rect(g, box.x0 - 0.1, cy - 0.13, box.w + 0.2, 0.26); }, rb, { depth: 0.6 });
};
const bow = (rb) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(P2.shade(rb, -0.12)); P2.fillLimb(g, -0.06, 0.05, -0.2, -0.05, -0.32, -0.18, 0.12, 0.1); P2.fillLimb(g, 0.06, 0.05, 0.2, -0.05, 0.3, -0.2, 0.12, 0.1);
  g.fillStyle = ink(rb); D.ell(g, -0.24, 0.2, 0.26, 0.17, 0.45); D.ell(g, 0.24, 0.2, 0.26, 0.17, -0.45);
  g.fillStyle = ink(P2.shade(rb, -0.2), 'print'); D.ell(g, -0.24, 0.2, 0.12, 0.06, 0.45); D.ell(g, 0.24, 0.2, 0.12, 0.06, -0.45);
  g.fillStyle = ink(P2.shade(rb, 0.1)); D.ell(g, 0, 0.12, 0.11, 0.11);
  g.fillStyle = ink(C.gold); D.poly(g, star(0, 0.62, 0.2, 0.09));
}, { w: 1.1, h: 0.95, name: 'bow' });
function star(cx, cy, R, r) { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r : R; p.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]); } return p; }
const sail = (w, h, lean) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, k = Math.min(1, Math.abs((0.5 - t) * 2 - lean)); p.push([w / 2 - t * w, h * (1 - k ** 1.8)]); } p.push([-w / 2, 0]); return P2.roughen(p, rr); };
// what each gift hides behind: a snow drift, a snowy bush, a log pile
const COVER = {
  drift(x, z) {
    H.stack(x, z, [0, 1, 2].map((k) => { const col = P2.mix('#8ea0c8', C.snowHi, 0.25 + k * 0.3);
      return { pts: sail(4.4 - k * 0.6, 2.2 - k * 0.5, k % 2 ? 0.25 : -0.2), d: k * 0.5, dx: (k - 1) * 0.5, paint: (P) => { P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.08), 0.5); P.felt(0.5); snowShade(P, 0.3); } }; }), { yaw: 0, solid: 0.9, res: 0.8 });
  },
  bush(x, z) {
    const w = between(3.2, 3.8), pts = P2.roughen(P2.shape.mound(rr, { w, h: w * 0.55, lobes: 6, depth: 0.16 }), rr);
    H.popup(pts, (P) => { const { box, r } = P; P.gradient(P2.shade(C.pineB, 0.08), P2.shade(C.pineB, -0.18), 0.5); P.felt(1);
      P.layer((g) => { for (let i = 0; i < 8; i++) D.ell(g, box.x0 + box.w * (0.12 + r() * 0.76), box.y0 + box.h * (0.12 + r() * 0.4), 0.13, 0.13); }, C.red, { lip: 0.8, depth: 0.6 });
      P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 0.2, box.y1 + 0.5); g.lineTo(box.x0 - 0.2, box.y1 - box.h * 0.45); for (let i = 0; i < 5; i++) g.quadraticCurveTo(box.x0 + (i + 0.5) * box.w / 5, box.y1 - box.h * (0.5 + r() * 0.15), box.x0 + (i + 1) * box.w / 5, box.y1 - box.h * 0.45); g.lineTo(box.x1 + 0.2, box.y1 + 0.5); g.closePath(); g.fill(); }, C.snowHi, { ...SN, lip: 0.8 });
      snowShade(P); }, { x, z, sway: 0.3, solid: 0.5, res: 0.8 });
  },
  logs(x, z) {
    H.popup(...P2.drawnPiece((g, ink) => {
      g.fillStyle = ink('#6e4428'); D.rect(g, -1.7, 0, 3.4, 1.45, 0.3);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - (j % 2); i++) { g.fillStyle = ink((i + j) % 2 ? '#d8a868' : '#c79254'); D.ell(g, -1.3 + i * 0.65 + (j % 2) * 0.32, 0.3 + j * 0.44, 0.27, 0.24); }
      g.fillStyle = ink(C.snowHi); D.ell(g, 0, 1.55, 1.8, 0.32);
    }, { w: 4, h: 2, name: 'log pile', layer: { depth: 0.7 } }), { x, z, solid: 0.55, res: 0.8 });
  },
};

// ---- the ten gifts ----------------------------------------------------------------------------------------------
function buildGifts() {
  const bows = WRAPS.map(([, rb]) => { const [pts, paint] = bow(rb); return { pts, mat: H.printed(pts, (P) => { paint(P); P.glow((g) => D.poly(g, star(0, 0.62, 0.2, 0.09))); }) }; });
  GIFT_SPOTS.forEach(([x, z], i) => {
    const [c, rb] = WRAPS[i % WRAPS.length], w = between(1.05, 1.3), hh = between(0.85, 1.05);
    const node = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -w], [-w / 2, -w]], { h: hh, roof: 'flat', center: true, paper: H.paper, seed: 5210 + i * 13,
      paints: { wall: wrapPaint(c, rb), roof: lidPaint(c, rb) }, print: H.cardOpts(x, z) });
    const box = S.keepFlat(H.popup(null, null, { node, height: hh, x, z, yaw: between(0.35, 0.75) * (i % 2 ? 1 : -1), solid: 0.5, sight: false }));
    const b = bows[i % WRAPS.length], bowH = S.keepFlat(H.popup(b.pts, null, { materials: b.mat, parent: node.userData.top, x: 0, z: 0, yaw: 0, order: box.order + 0.3 }));
    H.glowing(bowH.group);
    COVER[['drift', 'bush', 'logs'][i % 3]](x + between(-0.4, 0.4), z + 1.5);
    const g = { i, x, z, box, bow: bowH, hideAt: -1 };
    g.item = interactable({ x, z, r: 2.8, label: 'Pick up the gift', when: () => S.mode === 'explore' && !state.found[i], use: () => pick(g) });
    gifts.push(g);
  });
}
function pick(g) {
  state.found[g.i] = true; save();
  H.fold(g.bow, false); H.fold(g.box, false, 0.1); g.hideAt = clock + 1.2;
  sparkle.spawn([g.x, 1.3, g.z], { count: 18, speed: [0.7, 1.4], life: [0.8, 1.3] });
  swingT = clock; tag();
  if (count() === N) { big.group.visible = true; H.fold(big.h, true, 0.6); }
}

// ---- the big present in the square: walls on base creases, the lid on the back wall's top edge, a tree inside ----
const big = { walls: [], p: 0, openT: null };
function buildBig() {
  const { w: W, h: Hh } = BIG, [c, rb] = [C.red, C.gold], g = new THREE.Group(), o = H.cardOpts(BIG.x, BIG.z);
  const lining = (P) => { const { box } = P; P.fill(C.cream); P.felt(0.5); P.draw((gg) => { gg.fillStyle = P2.mix(C.gold, C.cream, 0.3); for (let y = box.y0 + 0.3; y < box.y1; y += 0.6) for (let x = box.x0 + 0.3 + ((y * 1.7) % 0.6); x < box.x1; x += 0.6) D.poly(gg, star(x, y, 0.12, 0.05)); }); P.innerShade('#7a5a3a', { alpha: 0.25, blurPx: 10 }); };
  const card = (pts, paint, back, seed) => makeCard(pts, { ...o, paint, back, backRes: 1, seed, folds: ['bottom'] });
  for (let k = 0; k < 4; k++) {   // front, right, back, left
    const yawG = new THREE.Group(), pivot = new THREE.Group(), ww = k % 2 ? W - 0.18 : W;
    yawG.rotation.y = k * Math.PI / 2; pivot.position.z = W / 2; yawG.add(pivot); g.add(yawG);
    pivot.add(card(P2.shape.rect(ww, Hh), wrapPaint(c, rb), lining, o.seed + k));
    big.walls.push(pivot);
  }
  const back = big.walls[2], lidPivot = new THREE.Group(); lidPivot.position.y = Hh; back.add(lidPivot);
  const msg = (P) => { const { box } = P; P.fill(C.cream); P.felt(0.5);
    P.layer((gg) => { gg.lineWidth = 0.16; gg.strokeRect(box.x0 + 0.2, box.y0 + 0.2, box.w - 0.4, box.h - 0.4); }, '#a3271f', { depth: 0.5 });
    P.layer((gg) => { for (const [x, y] of [[box.x0 + 0.42, box.y1 - 0.42], [box.x1 - 0.42, box.y1 - 0.42]]) { D.ell(gg, x - 0.14, y, 0.2, 0.1, 0.6); D.ell(gg, x + 0.14, y, 0.2, 0.1, -0.6); } }, C.green, { depth: 0.5 });
    P.draw((gg) => { gg.textAlign = 'center'; const t = (s, y, size, col, style = 'italic') => { gg.save(); gg.translate((box.x0 + box.x1) / 2, y); gg.scale(1, -1); gg.fillStyle = col; gg.font = `${style} ${size}px Georgia, serif`; gg.fillText(s, 0, 0); gg.restore(); };
      t('Merry', box.y1 - 1.15, 0.66, '#a3271f'); t('Christmas', box.y1 - 1.92, 0.62, '#a3271f'); t('you found all ten gifts', box.y1 - 2.65, 0.26, C.ink); }); };
  lidPivot.add(card(P2.shape.rect(W + 0.12, W + 0.12), lidPaint(c, rb), msg, o.seed + 9));
  const bowG = new THREE.Group(); bowG.rotation.x = Math.PI / 2; bowG.position.set(0, (W + 0.12) / 2, 0.06); lidPivot.add(bowG);   // on the lid's top face
  const [bp, bpaint] = bow(rb), bowCard = makeCard(bp, { ...o, paint: bpaint, seed: o.seed + 11, back: 'mirror' }); bowCard.scale.setScalar(2.2); bowG.add(bowCard);
  const floor = new THREE.Group(); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.03, W / 2); floor.add(card(P2.shape.rect(W - 0.2, W - 0.1), lining, 'kraft', o.seed + 12)); g.add(floor);
  const tree = new THREE.Group(); tree.position.set(0, 0.06, 0.2); g.add(tree);
  const [tp, tpaint] = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.trunk); D.rect(gg, -0.18, 0, 0.36, 0.5);
    for (const [y, w2] of [[0.4, 1.1], [1.05, 0.85], [1.65, 0.6]]) { gg.fillStyle = ink(C.pine); D.poly(gg, [[-w2, y], [w2, y], [0, y + 1.0]]); }
    gg.fillStyle = ink(C.gold); D.poly(gg, star(0, 2.75, 0.32, 0.14));
    for (const [x, y, col] of [[-0.5, 0.6, C.red], [0.45, 0.75, C.gold], [-0.2, 1.3, C.blue], [0.3, 1.45, C.red], [0, 2.0, C.gold]]) { gg.fillStyle = ink(col); D.ell(gg, x, y, 0.11, 0.11); }
  }, { w: 2.6, h: 3.2, name: 'little tree' });
  tree.add(makeCard(tp, { ...o, seed: o.seed + 13, paint: (P) => { tpaint(P); P.glow((gg) => D.poly(gg, star(0, 2.75, 0.32, 0.14))); } }));
  big.tree = tree; big.lid = lidPivot;
  g.userData.follow = (p) => { big.p = p; };
  big.group = g;
  big.h = S.keepFlat(H.popup(null, null, { node: g, height: Hh, x: BIG.x, z: BIG.z, yaw: BIG.yaw, self: true, solid: 1.6, sight: false }));
  H.glowing(g);
  big.item = interactable({ x: BIG.x, z: BIG.z + W / 2, r: 4, label: 'Open the present', when: () => S.mode === 'explore' && count() === N && !state.opened, use: openBig });
  g.visible = count() === N;
}
function openBig() {
  state.opened = true; save(); big.openT = clock; tag();
}
function poseBig(t) {
  const u = big.openT == null ? null : t - big.openT, W = Math.PI / 2;
  const e1 = sm(0, 0.65, big.p), e2 = sm(0.5, 0.95, big.p);   // rising with the page: walls up, then the lid closes
  big.walls.forEach((w, k) => { w.rotation.x = W * (1 - e1); if (u != null && k !== 2) w.rotation.x = W * fall((u - 0.3 - (k % 2) * 0.12) / 0.55); });
  big.lid.rotation.x = u == null ? -W * e2 : -W * (1 - catchUp(u / 0.7));
  big.tree.rotation.x = u == null ? -W : -W * (1 - catchUp((u - 0.8) / 0.6));
  if (u != null && !big.fired && u > 0.9) {
    big.fired = true;
    sparkle.spawn([BIG.x, 2.5, BIG.z], { count: 60, speed: [1.2, 2.4], life: [1.4, 2.4], upBoost: 1.4 });
    santa.lowPass?.(); fireworks.finale?.();
  }
}

// ---- the counter: a paper tag on a red thread, top right -----------------------------------------------------------
function tag() {
  const n = count();
  tagEl.querySelector('b').textContent = `${n} / ${N}`;
  tagEl.querySelector('i').textContent = state.opened ? 'Merry Christmas!' : n === N ? 'A present waits in the square' : '';
}
function buildTag() {
  const st = document.createElement('style');
  st.textContent = `.gift-tag { position: fixed; z-index: 3; right: 26px; top: 0; padding: 30px 18px 12px; min-width: 92px; text-align: center; pointer-events: none;
  background: #f4ead6; color: #2b2233; font-family: Georgia, 'Times New Roman', serif; transform-origin: 50% -40px;
  clip-path: polygon(22% 18px, 50% 0, 78% 18px, 100% 18px, 100% 100%, 0 100%, 0 18px); border-radius: 0 0 3px 3px;
  filter: drop-shadow(0 2px 0 rgba(60,40,20,.3)) drop-shadow(0 6px 10px rgba(5,10,40,.45)); }
.gift-tag::before { content: ''; position: absolute; left: 50%; top: 22px; width: 9px; height: 9px; margin-left: -4.5px; border-radius: 50%; background: #3a2a48; box-shadow: inset 0 1px 1px #000; }
.gift-tag span { display: block; font-size: 11px; font-weight: 600; letter-spacing: .15em; text-transform: uppercase; opacity: .72; margin-top: 6px; }
.gift-tag b { display: block; font-size: 24px; font-style: italic; font-weight: normal; opacity: .86; }
.gift-tag i { display: block; max-width: 130px; font-size: 12px; color: #a3271f; }
.gift-thread { position: fixed; z-index: 3; right: 76px; top: -10px; width: 2px; height: 34px; background: #c8332b; pointer-events: none; transform-origin: 50% 0; }`;
  document.head.appendChild(st);
  const thread = document.createElement('div'); thread.className = 'gift-thread'; document.body.appendChild(thread);
  tagEl = document.createElement('div'); tagEl.className = 'gift-tag'; tagEl.innerHTML = '<span>Gifts found</span><b></b><i></i>'; document.body.appendChild(tagEl);
  tagEl.thread = thread; tag();
}

export function build(s) {
  S = s; load();
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 5207 });
  sparkle = life.bursts({ capacity: 160, cut: 'confetti', colors: [C.gold, C.red, C.cream, '#7fe0a0'], size: [0.06, 0.1], gravity: 1.2, drag: 1.6 });
  H.onRestart(() => life.reset());
  buildGifts(); buildBig(); buildTag();
  for (const g of gifts) if (state.found[g.i]) { g.box.group.visible = false; g.bow.group.visible = false; }
  S.onExplore(() => {   // the gifts Santa dropped stand up for the hunt; the big present if it was earned
    gifts.forEach((g, k) => { if (!state.found[g.i]) { H.fold(g.box, true, 0.4 + k * 0.08); H.fold(g.bow, true, 0.75 + k * 0.08); } });
    if (count() === N) { big.group.visible = true; H.fold(big.h, true, 0.5); if (state.opened) big.openT = -1e3; }
  });
  if (new URLSearchParams(location.search).has('debug')) window.__gifts = { pick: (i) => pick(gifts[i]), all: () => gifts.forEach((g) => !state.found[g.i] && pick(g)), reset: () => { try { localStorage.removeItem(KEY); } catch { /* */ } location.reload(); } };
}

export function update(t, dt) {
  clock = t; life.update(dt);
  for (const g of gifts) if (g.hideAt > 0 && t > g.hideAt) { g.box.group.visible = false; g.bow.group.visible = false; g.hideAt = -1; }
  poseBig(t);
  const show = S.mode === 'explore' && !new URLSearchParams(location.search).has('capture');
  tagEl.style.display = tagEl.thread.style.display = show ? '' : 'none';
  const u = t - swingT, a = u < 3 ? 8 * Math.exp(-2.6 * u) * Math.sin(11 * u) : 0;   // a find swings the tag on its thread
  tagEl.style.transform = `rotate(${a.toFixed(2)}deg)`;
}
