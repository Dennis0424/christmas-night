// Paper text cards over the frame and the black veil, both driven by the story clock: update(t) sets every card from
// the time alone (no CSS transitions), so the fixed-clock video capture shows them exactly as the live page does.
// Cards fold in about their top edge like paper and fold away again.
const css = `
.story { position: fixed; z-index: 3; pointer-events: none; overflow: hidden; font-family: Georgia, 'Times New Roman', serif; }
.story > div { position: absolute; opacity: var(--a, 0); transform-origin: 50% 0; }
.story-veil { inset: 0; background: #05081a; }
.story-note, .story-date, .story-message { background: #f4ead6; color: #2b2233; border-radius: 2px;
  box-shadow: 0 1px 0 #c9b896, 0 3px 0 rgba(60,40,20,.25), 0 10px 22px rgba(5,10,40,.5); }
.story-note { left: 50%; bottom: 13%; padding: .5em 1.2em .6em; font-style: italic; font-size: calc(var(--h) * .042); white-space: nowrap;
  transform: translateX(-50%) perspective(900px) rotateX(calc((1 - var(--a, 0)) * -70deg)) rotate(-.6deg); }
.story-date { left: 6%; top: 8%; padding: .45em 1em .5em; font-variant: small-caps; letter-spacing: .12em; font-size: calc(var(--h) * .036);
  transform: perspective(900px) rotateX(calc((1 - var(--a, 0)) * -70deg)) rotate(-1.2deg); }
.story-line { left: 50%; bottom: 12%; color: #fff4dc; font-style: italic; font-size: calc(var(--h) * .046); white-space: nowrap;
  text-shadow: 0 2px 10px #0a1030, 0 0 2px #0a1030; transform: translateX(-50%) translateY(calc((1 - var(--a, 0)) * 12px)); }
.story-title { left: 50%; top: 42%; color: #fff4dc; font-style: italic; font-size: calc(var(--h) * .07); white-space: nowrap; letter-spacing: .03em;
  text-shadow: 0 3px 14px #0a1030, 0 0 2px #0a1030; transform: translate(-50%, -50%) translateY(calc((1 - var(--a, 0)) * 14px)); }
.story-count { left: 50%; top: 50%; color: #fff4dc; font-size: calc(var(--h) * .22); text-shadow: 0 4px 24px #0a1030;
  transform: translate(-50%, -50%) scale(calc(1.15 - var(--a, 0) * .15)); }
.story-message { left: 50%; top: 50%; width: 58%; padding: 1.4em 2em 1.5em; text-align: center; font-size: calc(var(--h) * .03); line-height: 1.45;
  transform: translate(-50%, -50%) perspective(1200px) rotateX(calc((1 - var(--a, 0)) * -80deg)); transform-origin: 50% 0; }
.story-message h1 { margin: 0 0 .5em; font-size: 2em; font-weight: normal; font-style: italic; color: #a3271f; }
.story-message p { margin: .5em 0; } .story-message em { color: #4a3f5c; } .story-message small { display: block; margin-top: 1em; font-variant: small-caps; letter-spacing: .1em; color: #7a5a3a; }
`;
const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
const root = document.createElement('div'); root.className = 'story'; document.body.appendChild(root);
const veilEl = document.createElement('div'); veilEl.className = 'story-veil'; root.appendChild(veilEl);
const items = [], veil = [];
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** A card with `html` from t0 to t1 (it folds in over fadeIn s and away over fadeOut s). style: note (a paper strip,
 *  lower middle), line (spoken words), date (a tag, top left), title (big, middle), count (a numeral), message (a card). */
export function text(html, t0, t1, { style = 'note', fadeIn = 0.7, fadeOut = 0.7 } = {}) {
  const el = document.createElement('div'); el.className = `story-${style}`; el.innerHTML = html; root.appendChild(el);
  const it = { el, t0, t1, fadeIn, fadeOut, a: -1 }; items.push(it); return it;
}
/** The black veil goes from opacity `from` to `to` over [t0, t1] (and holds `to` until the next fade). */
export function fade(t0, t1, from, to) { veil.push([t0, t1, from, to]); veil.sort((a, b) => a[0] - b[0]); }

export function veilAt(t) {
  let k = null; for (const v of veil) if (v[0] <= t) k = v;
  if (!k) return veil.length && t < veil[0][0] ? veil[0][2] : 0;
  return t >= k[1] ? k[3] : k[2] + (k[3] - k[2]) * smooth((t - k[0]) / Math.max(1e-6, k[1] - k[0]));
}
export function update(t) {
  for (const it of items) {
    const a = Math.min(smooth((t - it.t0) / it.fadeIn), smooth((it.t1 - t) / it.fadeOut));
    if (Math.abs(a - it.a) < 1e-3) continue;
    it.a = a; it.el.style.setProperty('--a', a.toFixed(3)); it.el.style.visibility = a > 0 ? 'visible' : 'hidden';
  }
  veilEl.style.setProperty('--a', veilAt(t).toFixed(3));
}
/** Hide every card and the veil (exploration). */
export function setVisible(on) { root.style.display = on ? '' : 'none'; }
/** Keep the overlay on the canvas (the harness letterboxes it). */
export function fit(canvas) {
  const r = canvas.getBoundingClientRect();
  Object.assign(root.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  root.style.setProperty('--h', r.height + 'px');
}
