// The northern lights (session B): tissue-paper ribbons above the north mountains, each a long strip pleated like a
// fan whose creases wave slowly, printed with a translucent green-to-violet gradient (alternate pleats catch a little
// more light). They rise from behind the peaks on a hinge with a small overshoot, stay a while and fold back down:
// in the story as Santa flies off (scene 05) until the message, and now and then in exploration. The 44 deg
// exploration view looks down past them; the round-2 viewpoint's camera will see them.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { H, THREE, TAU } from './common.js';

const STORY_UP = [112.8, 172], PERIOD = 170, SHOW = 55, PANELS = 22;
// [x from, x to, z, base y, height, phase]: behind the back row of peaks (parts/sky.js), their feet hidden by them
const RIBBONS = [[-175, -70, -196, 40, 34, 0.0], [-95, 10, -206, 46, 40, 1.7], [-15, 100, -200, 42, 44, 3.1], [70, 175, -192, 38, 32, 4.4]];

function tissue() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, 'rgba(120,255,170,0)'); gr.addColorStop(0.07, 'rgba(120,255,170,0.85)'); gr.addColorStop(0.3, 'rgba(80,226,170,0.62)');
  gr.addColorStop(0.62, 'rgba(70,190,200,0.38)'); gr.addColorStop(0.85, 'rgba(150,120,255,0.22)'); gr.addColorStop(1, 'rgba(160,120,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  const q = P2.rng(77);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(230,255,240,${0.08 + q() * 0.14})`; const x = q() * 128, w = 1 + q() * 4; g.fillRect(x, 0, w, 256 * (0.4 + q() * 0.6)); }   // rays
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${q() < 0.5 ? '255,255,255' : '20,40,60'},${0.04 + q() * 0.08})`; g.fillRect(q() * 128, q() * 256, 1 + q() * 3, 1); }      // the tissue's fibre
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const ribbons = [];
let mode = () => 'story';
export function build(S) {
  mode = () => S.mode;
  const mat = new THREE.MeshBasicMaterial({ map: tissue(), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, vertexColors: true });
  mat.color.setScalar(1.35);
  for (const [x0, x1, z, y, h, ph] of RIBBONS) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(PANELS * 4 * 3), uv = new Float32Array(PANELS * 4 * 2), col = new Float32Array(PANELS * 4 * 3), idx = [];
    for (let i = 0; i < PANELS; i++) {
      const o = i * 4, k = i % 2 ? 0.78 : 1;
      [[i / PANELS, 0], [(i + 1) / PANELS, 0], [i / PANELS, 1], [(i + 1) / PANELS, 1]].forEach(([u, v], j) => { uv[(o + j) * 2] = u; uv[(o + j) * 2 + 1] = v; col.set([k, k, k], (o + j) * 3); });
      idx.push(o, o + 1, o + 3, o, o + 3, o + 2);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 2;
    const hinge = new THREE.Group(); hinge.position.set((x0 + x1) / 2, y, z); hinge.add(m); hinge.visible = false; H.scene.add(hinge);
    ribbons.push({ hinge, m, pos, w: (x1 - x0) / PANELS, h, ph });
  }
}

// how far up (0 flat behind the peaks .. 1 standing, with a small overshoot) at time t for a show [t0, t1]
const rise = (t, t0, t1) => {
  if (t < t0) return 0;
  if (t < t1) { const u = t - t0; return 1 - Math.exp(-3.2 * u) * Math.cos(4.2 * u); }
  const u = Math.min(1, (t - t1) / 1.8); return 1 - u * u * (3 - 2 * u);
};
let called = null;   // a show the viewpoint's telescope asked for (play/lookout.js)
/** Raise the lights now for a while (exploration only; the story keeps its own times). */
export function summon(t, dur = 30) { if (!called || t > called[1]) called = [t, t + dur]; }
const showAt = (t) => {
  if (mode() === 'story') return STORY_UP;
  if (called && t < called[1] + 2) return called;
  const k = Math.floor(t / PERIOD), q = P2.rng(3300 + k * 13), t0 = k * PERIOD + 30 + q() * 60;
  return [t0, t0 + SHOW];
};

export function update(t) {
  const [t0, t1] = showAt(t);
  ribbons.forEach((R, n) => {
    const k = rise(t, t0 + n * 0.4, t1 + n * 0.3);
    R.hinge.visible = k > 0.002;
    if (!R.hinge.visible) return;
    R.hinge.rotation.x = -(1 - k) * Math.PI / 2;                     // folded back away from the village, lying on the peaks
    // the pleats: alternate creases fold +-, a slow wave travels along the strip; the strip starts at its left end
    let x = -R.w * PANELS * 0.43, z = 0, a = 0; const p = R.pos;
    for (let i = 0; i < PANELS; i++) {
      const fold = (i % 2 ? 1 : -1) * (0.55 + 0.25 * Math.sin(t * 0.5 + i * 0.4 + R.ph)) + 0.12 * Math.sin(t * 0.23 - i * 0.3 + R.ph);
      const ang = a + fold, nx = x + Math.cos(ang) * R.w, nz = z - Math.sin(ang) * R.w, o = i * 12;
      const lo0 = 3 * Math.sin(i * 0.5 + t * 0.3 + R.ph), lo1 = 3 * Math.sin((i + 1) * 0.5 + t * 0.3 + R.ph);
      const h0 = R.h * (0.75 + 0.25 * Math.sin(i * 0.37 + t * 0.21 + R.ph * 2)), h1 = R.h * (0.75 + 0.25 * Math.sin((i + 1) * 0.37 + t * 0.21 + R.ph * 2));
      p.set([x, lo0, z, nx, lo1, nz, x, lo0 + h0, z, nx, lo1 + h1, nz], o);
      x = nx; z = nz; a += 0.12 * Math.sin(t * 0.17 + i * 0.6 + R.ph) * 0.3;
    }
    R.m.geometry.attributes.position.needsUpdate = true;
  });
}
