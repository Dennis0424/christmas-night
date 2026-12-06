// The Christmas Market (round 2). E at the drinks cart: a steaming mug of hot chocolate in both hands for a while (the
// boy's 'cocoa' pose). E at each of the five stalls: a treat, shown on a paper card with the stall's own printed goods
// and counted there; all five and fireworks go up over the huts. The ornaments hut's treat is a glass bauble to hang
// on the giant tree in the square (play/baubles.js): another each time he comes back with empty hands.
//   card({ draw, title, line })   a paper card folding in at the bottom of the frame for a few seconds (giving.js too)
import { S } from '../story/director.js';
import { C } from '../parts/common.js';
import { interactable } from './controls.js';
import { stalls, goodsArt } from '../parts/village.js';
import * as B from '../parts/boy.js';
import * as baubles from './baubles.js';
import * as fireworks from '../parts/fireworks.js';
import * as sound from '../audio/sound.js';

const HOLD = 25, KEY = 'christmas-night.market.v1';   // HOLD: seconds he carries the mug
const BAUBLES = [C.red, C.gold, C.blue, C.green];
const TREATS = {   // per stall: what he gets, drawn with that stall's own goods (y up, about a unit tall)
  gingerbread: { name: 'A gingerbread heart', draw: (g) => goodsArt.heart(g, 0, 0.25, 1.9) },
  ornaments: { name: 'A glass bauble', draw: (g, c) => goodsArt.bauble(g, 0, 0.02, 2.1, c), line: 'Hang it on the giant tree in the square' },
  candles: { name: 'A beeswax candle', draw: (g) => goodsArt.candle(g, 0, 0.02, 1.4, C.red) },
  sweets: { name: 'A candy cane', draw: (g) => goodsArt.cane(g, -0.12, 0.05, 1.5) },
  gingerbread2: { name: 'A gingerbread man', draw: (g) => goodsArt.gingerbread(g, 0, 0.02, 1.3) },
};
const N = Object.keys(TREATS).length;
let until = -1, clock = 0, cardUntil = -1;
const got = new Set(), shows = [];   // shows: [time, x] fireworks still to go up
try { for (const k of JSON.parse(localStorage.getItem(KEY) || '[]')) if (TREATS[k]) got.add(k); } catch { /* private window */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch { /* not kept */ } };

// ---- the card --------------------------------------------------------------------------------------------------------
const style = document.createElement('style');
style.textContent = `
.market-card { position: fixed; z-index: 4; left: 50%; bottom: 15%; display: flex; align-items: center; gap: .7em; padding: .45em 1.3em .5em .6em;
  background: #f4ead6; color: #2b2233; font-family: Georgia, serif; border-radius: 2px; pointer-events: none; transform-origin: 50% 0; opacity: 0;
  box-shadow: 0 1px 0 #c9b896, 0 3px 0 rgba(60,40,20,.25), 0 10px 22px rgba(5,10,40,.5);
  transform: translateX(-50%) perspective(900px) rotateX(-80deg); transition: transform .5s cubic-bezier(.3,1.5,.5,1), opacity .15s; }
.market-card.on { opacity: 1; transform: translateX(-50%) perspective(900px) rotateX(0) rotate(-.6deg); }
.market-card canvas { width: 64px; height: 64px; }
.market-card b { display: block; font-weight: normal; font-style: italic; font-size: clamp(17px, 2.5vh, 26px); }
.market-card small { display: block; font-variant: small-caps; letter-spacing: .08em; font-size: clamp(11px, 1.5vh, 15px); color: #7a5a3a; }
@media (pointer: coarse) { .market-card { bottom: auto; top: 16%; } }   /* clear of the stick and buttons */`;
document.head.appendChild(style);
const cardEl = document.createElement('div'); cardEl.className = 'market-card';
cardEl.innerHTML = '<canvas width="128" height="128"></canvas><div><b></b><small></small></div>';
document.body.appendChild(cardEl);
const [canvas, words] = cardEl.children, [titleEl, lineEl] = words.children;
/** Fold a paper card in at the bottom of the frame: draw(g) paints the picture (y up, about a unit tall), or none. */
export function card({ draw = null, title, line = '', hold = 3.8 }) {
  const g = canvas.getContext('2d'); g.clearRect(0, 0, 128, 128);
  if (draw) { g.save(); g.translate(64, 118); g.scale(100, -100); draw(g); g.restore(); }
  canvas.style.display = draw ? '' : 'none';
  titleEl.textContent = title; lineEl.textContent = line;
  cardEl.classList.remove('on'); void cardEl.offsetWidth; cardEl.classList.add('on');   // fold in again for a new card
  cardUntil = clock + hold;
}

// ---- the stalls ------------------------------------------------------------------------------------------------------
function treat(id) {
  const T = TREATS[id], first = !got.has(id), color = BAUBLES[baubles.count() % BAUBLES.length];   // each one on the tree a new colour
  got.add(id); save(); sound.chime();
  if (id === 'ornaments') baubles.give(color);
  const n = got.size, all = first && n === N;
  card({ draw: (g) => T.draw(g, color), title: T.name, line: T.line || (all ? 'All five treats! Merry Christmas from the market' : `${n} of ${N} market treats`) });
  if (all) for (let i = 0; i < 5; i++) shows.push([clock + 0.8 + i * 0.7, 21 + i * 6]);
}

export function build() {
  const seen = new Set();
  for (const s of stalls) {
    if (s.goods === 'hot chocolate') {
      interactable({ x: s.front[0], z: s.front[1], r: 2.4, label: 'A cup of hot chocolate', when: () => S.mode === 'explore' && until < 0,
        use: () => { until = clock + HOLD; B.pose('cocoa'); sound.chime(); } });
      continue;
    }
    const id = seen.has(s.goods) ? `${s.goods}2` : s.goods; seen.add(s.goods);
    if (!TREATS[id]) continue;
    const bauble = id === 'ornaments';
    interactable({ x: s.front[0], z: s.front[1], r: 2.4, label: bauble ? 'Buy a glass bauble' : `Buy ${TREATS[id].name.toLowerCase()}`,
      when: () => S.mode === 'explore' && !(bauble && baubles.holding()), use: () => treat(id) });
  }
  S.onStory(() => { until = -1; cardUntil = -1; shows.length = 0; });
}
export function update(t) {
  clock = t;
  if (until >= 0 && t > until) { until = -1; if (B.posing('cocoa')) B.pose('stand'); }   // sat down or went in: leave that pose be
  if (cardEl.classList.contains('on') && (t > cardUntil || S.mode !== 'explore')) cardEl.classList.remove('on');
  while (shows.length && t > shows[0][0]) { const [, x] = shows.shift(); fireworks.burst(x, 20 + (x % 4), -68, ['gold', 'red']); }
}
