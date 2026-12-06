// Session F owns this file (see PLAN.md): the soundtrack's score. WHAT sounds WHEN, by story time, and the recipe that
// synthesises every sound. Pure: no page, no audio context, no Math.random. sound.js plays it live (a lookahead
// scheduler, spatial beds in exploration) and renders it offline for the video (H.setMusicRenderer); a worker imports
// this module to synthesise off the main thread, so it imports only lib/ and story/timeline.js, by relative path.
//   cuesIn(t0, t1)    the timed story sounds in [t0, t1): { t, k: buffer key, g: gain, p: pan, w: hall send, lp?, fw? }
//   BEDS, gainAt()    the story's looping beds (room tone, wind, fire, crowd) and their gain keyframes by story time
//   exploreIn(a, b)   the quiet exploration loop (felt piano), by seconds since exploration began
//   VARIANTS          what play(name) can play: buffer keys, level, hall send, falloff distance
//   synth(key, sr)    a buffer key ('piano:60', 'wind', 'boom:2') -> [Float32Array, ...] (1 or 2 channels), seeded
// The music: silence until MUSIC (108 s), then "Stille Nacht" (Franz Gruber, 1818, public domain) on felt piano,
// opening into harp, a distant choir, warm bells and soft sleigh bells; the peak under the message (162-186 s); a coda
// that ends on the last chord by 197 s; then an original quiet loop for exploration. The village's carollers in
// exploration sing "Deck the Halls" (Welsh traditional, public domain).
import { hashSeed, Biquad, noiseGen, grain, finish } from '../lib/paper-sound.js';
import { synthFeltPiano } from '../lib/paper-music.js';
import { MIDNIGHT, MUSIC } from '../story/timeline.js';

export function build() {}       // the module contract (scene.js): sound.js plays all of this
export function update() {}

const PI2 = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- the story's cue sheet --------------------------------------------------------------------------------------------
// Levels are linear output gains (sound.js's bus is unity below its soft knee at 0.72): the score peaks near -4 dBFS,
// the church bells near -8, a firework near -11, the beds sit 30-45 dB down. Paper flaps (the harness) stay ~16 dB
// under the music, as sound.md asks.
export const BEDS = {
  room:   { k: 'room', w: 0, g: [[0, 0], [3, 0.016], [74.9, 0.016], [75.05, 0]] },                          // indoors: room tone
  windIn: { k: 'wind', w: 0, lp: 420, g: [[0, 0], [3, 0.06], [55, 0.06], [74, 0.08], [74.9, 0.08], [75.05, 0]] },   // the wind, through the window
  fire:   { k: 'fire', w: 0.05, g: [[0, 0], [3, 0.05], [74.9, 0.05], [75.05, 0], [75.6, 0], [76.4, 0.035], [83, 0.03], [87, 0]] },   // the room's fire, then the house's hearth by the door
  wind:   { k: 'wind', w: 0.08, g: [[74.9, 0], [75.2, 0.13], [95, 0.13], [108, 0.07], [205, 0.07]] },        // outdoors
  crowd:  { k: 'crowd', w: 0.3, lp: 1700, g: [[75, 0], [77, 0.06], [92, 0.07], [98, 0.03], [123, 0.04], [150, 0.11], [160, 0.09], [175, 0.06], [205, 0.06]] },
};
/** A bed's gain at story time t (piecewise linear through its keyframes, held at both ends). */
export function gainAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, g0] = keys[i - 1], [t1, g1] = keys[i]; return g0 + (g1 - g0) * (t - t0) / (t1 - t0); }
  return keys[keys.length - 1][1];
}

let CUES = null;
function cues() {
  if (CUES) return CUES;
  const ev = [], add = (t, k, g, o = {}) => ev.push({ t, k, g, p: 0, w: 0, ...o });
  // scene 01: typing at the desk, in bursts
  { const r = rng(hashSeed('typing')); let t = 2.4;
    while (t < 15.5) { const n = 3 + ((r() * 7) | 0); for (let i = 0; i < n; i++) { add(t, `key:${(r() * 6) | 0}`, 0.045 * (0.75 + 0.5 * r()), { p: 0.15 + (r() - 0.5) * 0.1, w: 0.04 }); t += 0.085 + r() * 0.12; } t += 0.35 + r() * 1.3; } }
  // the wall clock, tick-tock every second through scenes 01-03, louder toward midnight; the countdown ticks loudest
  for (let s = 1; s < MIDNIGHT; s++) add(s, `tick:${s & 1}`, s >= MIDNIGHT - 5 ? 0.16 : 0.018 + 0.09 * (s / MIDNIGHT) ** 4, { p: -0.35, w: 0.06 });
  // midnight: the church's hour bell strikes twelve; the peal rings rounds over it, fading after a dozen rows
  for (let i = 0; i < 12; i++) add(MIDNIGHT + i * 1.7, 'cbell:50', 0.3, { p: -0.2, w: 0.35 });
  { const r = rng(hashSeed('peal')), PEAL = [67, 65, 64, 62, 60, 55]; let t = MIDNIGHT + 1.2;
    for (let row = 0; row < 9; row++) { const fade = row < 6 ? 1 : 1 - (row - 5) * 0.24;
      PEAL.forEach((m, b) => add(t + b * 0.29 + (r() - 0.5) * 0.03, `cbell:${m}`, 0.085 * fade, { p: -0.55 + b * 0.22, w: 0.4 }));
      t += 6 * 0.29 + (row & 1 ? 0.29 : 0) + 0.1; } }
  // the village cheers at midnight, when Santa is seen, and as the village scene opens
  add(MIDNIGHT + 0.7, 'cheer:0', 0.12, { p: 0.25, w: 0.45 }); add(108.6, 'cheer:1', 0.07, { p: -0.2, w: 0.45 }); add(125, 'cheer:0', 0.08, { p: 0.1, w: 0.4 });
  // fireworks (fw: a stand-in that goes quiet once parts/fireworks.js calls boom() / whistle() itself)
  { const r = rng(hashSeed('fireworks'));
    for (const t of [76.4, 77.9, 78.8, 80.6, 81.9, 82.7, 84.5, 86.2, 87.1, 88.9, 90.3, 91, 92.6, 99.5, 104, 116.5, 121]) {
      const p = (r() - 0.5) * 1.2, far = r();
      add(t, `whistle:${(r() * 3) | 0}`, 0.07, { p: p * 0.6, w: 0.25, lp: 7000, fw: 1 });
      add(t + 1.45 + r() * 0.2, `boom:${(r() * 4) | 0}`, 0.2 * (1 - 0.4 * far), { p, w: 0.4, lp: 2500 + 5000 * (1 - far), fw: 1 }); } }
  // scene 05: Santa's sleigh bells at a gallop, far off, closest as he speaks (108), then away across the sky
  { const r = rng(hashSeed('sleigh'));
    for (let t = 96; t < 122; t += 0.64) for (const d of [0, 0.15, 0.36]) {
      const tt = t + d + (r() - 0.5) * 0.03, near = Math.exp(-(((tt - 108) / 6.5) ** 2)), k = (tt - 96) / 26;
      add(tt, `jingle:${(r() * 6) | 0}`, (0.008 + 0.075 * near) * (0.8 + 0.4 * r()), { p: -0.75 + 1.5 * k, lp: 1500 + 6500 * near, w: 0.25 }); } }
  score(add);
  CUES = ev.sort((a, b) => a.t - b.t);
  return CUES;
}
/** The story's timed sounds with t0 <= t < t1, in time order. */
export function cuesIn(t0, t1) {
  const c = cues(); let lo = 0, hi = c.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (c[m].t < t0) lo = m + 1; else hi = m; }
  const out = []; for (let i = lo; i < c.length && c[i].t < t1; i++) out.push(c[i]); return out;
}

// ---- the music: "Stille Nacht" in C, 3/4 at 60 bpm (a beat is one second, a bar three) ---------------------------------
const SILENT_NIGHT = [   // [midi, beats]: 24 bars
  [67, 1.5], [69, 0.5], [67, 1], [64, 3], [67, 1.5], [69, 0.5], [67, 1], [64, 3],
  [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
  [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3],
  [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3],
  [74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1], [72, 3], [76, 3],
  [72, 1.5], [67, 0.5], [64, 1], [67, 1.5], [65, 0.5], [62, 1], [60, 6],
];
const BARS = ['C', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G7', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C'];
const LH = { C: [36, 43, 48, 52], G7: [35, 43, 50, 53], F: [41, 48, 53, 57] };     // bass, then three tones
const ARP = { C: [60, 64, 67, 72], G7: [59, 62, 65, 67], F: [57, 60, 65, 69] };    // the harp's rising chord
const BELL = { C: 72, G7: 79, F: 77 };                                             // the warm bell on the downbeat
const BROKEN = [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 2], [2.5, 1]];             // a bar of left hand: bass, up and back

function score(add) {
  const r = rng(hashSeed('score')), M0 = MUSIC + 6;    // two bars of left hand, then the melody (114 s)
  const hum = (t, s = 0.02) => t + (r() - 0.5) * s, vel = (v) => v * (0.9 + r() * 0.2);
  const piano = (t, m, g, p = 0) => add(t, `piano:${m}`, g, { p, w: 0.32 });
  const harp = (t, m, g, p = 0) => add(t, `harp:${m}`, g, { p, w: 0.45 });
  const lh = (t, ch, v = 1, thin = false) => BROKEN.forEach(([b, i], j) => { if (!thin || !(j % 2)) piano(hum(t + b, 0.03), LH[ch][i], vel(i ? 0.11 : 0.2) * v, -0.2 + i * 0.08); });
  // the glowing snowflakes: a slow harp shimmer up, and the left hand begins
  [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => harp(MUSIC + i * 0.11, m, 0.075 * (1 - i * 0.06), -0.4 + i * 0.13));
  lh(MUSIC, 'C', 0.55); lh(MUSIC + 3, 'C', 0.65);
  // the melody: piano alone (bars 1-8); the harp, the choir and the sleigh bells join (9-16); the peak (17-24)
  let b = 0;
  for (const [m, d] of SILENT_NIGHT) {
    const sec = b < 24 ? 0 : b < 48 ? 1 : 2, t = hum(M0 + b, 0.03) + 0.015;
    piano(t, m, vel([0.15, 0.18, 0.24][sec]) * (d >= 1.5 ? 1.05 : 0.92), 0.12);
    if (sec === 2) harp(t + 0.01, m + 12, 0.045, 0.3);
    b += d;
  }
  BARS.forEach((ch, i) => {
    const t = M0 + i * 3, sec = i < 8 ? 0 : i < 16 ? 1 : 2;
    lh(t, ch, [0.7, 0.85, 1.1][sec]);
    if (sec) {
      ARP[ch].forEach((m, j) => harp(t + j * 0.12, m, 0.05 * (sec === 2 ? 1.25 : 1), -0.3 + j * 0.2));
      add(t, `choir:${ch}`, sec === 2 ? 0.11 : 0.065, { w: 0.6 });
      add(t, `jingle:${i % 6}`, 0.022, { p: 0.4, w: 0.3, lp: 5000 });
    }
    if (sec === 2) { add(t, `wbell:${BELL[ch]}`, 0.06, { p: -0.2, w: 0.5 }); add(t + 2, `jingle:${(i + 3) % 6}`, 0.018, { p: -0.4, w: 0.3, lp: 5000 }); }
  });
  // the coda: "sleep in heavenly peace" once more, softer and a little slower, onto the last chord
  const C0 = M0 + 72, slow = 1.06, E = C0 + 6 * slow;
  b = 0; for (const [m, d] of SILENT_NIGHT.slice(-7)) { piano(hum(C0 + b * slow) + 0.015, m, vel(0.17), 0.12); b += d; }
  ['C', 'G7'].forEach((ch, i) => lh(C0 + i * 3 * slow, ch, 0.7, true));
  LH.C.forEach((m, i) => piano(E + i * 0.09, m, 0.15, -0.2 + i * 0.1));
  [48, 55, 60, 64, 67, 72, 76, 84].forEach((m, i) => harp(E + 0.3 + i * 0.14, m, 0.045, -0.5 + i * 0.14));
  add(E + 0.2, 'wbell:72', 0.05, { w: 0.6 }); add(E, 'choir:C', 0.06, { w: 0.7 });
}

// ---- exploration: an original quiet loop, C major, 4/4 at 58 bpm, 16 bars (~66 s) -------------------------------------
export const LOOP_BEAT = 60 / 58, LOOP_LEN = LOOP_BEAT * 4 * 16;
const LOOP = [   // [left-hand voicing, right hand [[beat, midi], ...]]
  [[36, 43, 52, 55], [[0, 76], [2, 74], [3, 72]]], [[35, 43, 50, 55], [[0, 74], [2.5, 71]]],
  [[33, 40, 48, 52], [[0, 72], [2, 76]]], [[40, 47, 52, 55], [[0, 71], [3, 67]]],
  [[41, 48, 53, 57], [[0, 69], [2, 72]]], [[40, 48, 52, 55], [[0, 67], [2, 64], [3, 67]]],
  [[38, 45, 53, 57], [[0, 69], [2, 65]]], [[43, 50, 55, 59], [[0, 74]]],
  [[41, 48, 53, 57], [[0, 72], [2, 69], [3, 72]]], [[40, 48, 52, 55], [[0, 76], [3, 74]]],
  [[38, 45, 50, 53], [[0, 74], [2, 69]]], [[43, 50, 55, 59], [[0, 71], [2, 74]]],
  [[40, 47, 52, 55], [[0, 76], [2.5, 71]]], [[33, 40, 48, 52], [[0, 72], [2, 69]]],
  [[38, 45, 53, 57], [[0, 69], [2, 72], [3, 71]]], [[43, 50, 53, 59], [[0, 74]]],
];
const LOOP_LH = [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2.5, 2], [3.5, 1]];
/** The loop's notes with a <= t < b (seconds since exploration began). Each pass differs a little, seeded by its
 *  index: every third thins the left hand, later passes drop a right-hand note now and then, odd ones play softer. */
export function exploreIn(a, b) {
  const out = [], bar = LOOP_BEAT * 4;
  for (let n = Math.max(0, Math.floor((a - 0.1) / bar)); n * bar - 0.1 < b; n++) {
    const k = Math.floor(n / 16), [ch, mel] = LOOP[n % 16], t0 = n * bar;
    const put = (t, m, g, p) => { if (t >= a && t < b) out.push({ t, k: `piano:${m}`, g, p, w: 0.34 }); };
    LOOP_LH.forEach(([bt, i], j) => { if (k % 3 === 2 && j % 2) return; const r = rng(hashSeed('loopL', n, j)); put(t0 + bt * LOOP_BEAT + (r() - 0.5) * 0.035, ch[i], (i ? 0.085 : 0.15) * (0.9 + r() * 0.2), -0.2 + i * 0.08); });
    mel.forEach(([bt, m], j) => { const r = rng(hashSeed('loopR', n, j)); if (k > 0 && j > 0 && r() < 0.22) return; put(t0 + bt * LOOP_BEAT + 0.015 + (r() - 0.5) * 0.03, m, 0.15 * (k % 2 ? 0.85 : 1) * (0.9 + r() * 0.2), 0.12); });
  }
  return out;
}
/** Chord tones (MIDI 72-83) of the loop's bar sounding t seconds into exploration: a reward chimes on them. */
export function loopChordAt(t) { const ch = LOOP[Math.floor(Math.max(0, t) / (LOOP_BEAT * 4)) % 16][0]; return [...new Set(ch.map((m) => 72 + (m % 12)))].sort((a, b) => a - b); }

// "Deck the Halls" (traditional), as the village's carollers sing it: [midi, beats] at BEAT s a beat, 64 beats. The
// carol bed is rendered from it, and play/carols.js accompanies it when the boy sings along.
const DA = [[67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5], [60, 1], [59, 1], [60, 2]];
const DB = [[48, 3], [43, 1], [48, 4], [43, 2], [48, 2], [48, 1], [43, 1], [48, 2]];
const DBASS = [...DB, ...DB, [50, 2], [43, 2], [48, 2], [43, 2], [52, 2], [50, 2], [43, 4], [48, 3], [43, 1], [48, 4], [41, 2], [43, 2], [48, 1], [43, 1], [48, 2]];
export const DECK = { BEAT: 0.6,
  SOP: [...DA, ...DA, [62, 1.5], [64, 0.5], [65, 1], [62, 1], [64, 1.5], [65, 0.5], [67, 1], [62, 1], [64, 0.5], [66, 0.5], [67, 1], [69, 0.5], [71, 0.5], [72, 1], [71, 1], [69, 1], [67, 2],
    [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 2]],
  BASS: DBASS, ALTO: DBASS.map(([m, d]) => [{ 48: 55, 43: 59, 50: 57, 52: 59, 41: 57 }[m], d]) };

// what sound.js's play(name, { x, y, z }) plays: a seeded pick of buffers, level, hall send, falloff (world units)
export const VARIANTS = {
  boom:    { k: ['boom:0', 'boom:1', 'boom:2', 'boom:3'], g: 0.22, w: 0.4, r: 90 },
  whistle: { k: ['whistle:0', 'whistle:1', 'whistle:2'], g: 0.08, w: 0.25, r: 70 },
  jingle:  { k: ['jingle:0', 'jingle:1', 'jingle:2', 'jingle:3', 'jingle:4', 'jingle:5'], g: 0.06, w: 0.25, r: 30 },
  cheer:   { k: ['cheer:0', 'cheer:1'], g: 0.1, w: 0.45, r: 40 },
  bell:    { k: ['cbell:60'], g: 0.15, w: 0.4, r: 90 },
  tick:    { k: ['tick:0', 'tick:1'], g: 0.08, w: 0.06, r: 12 },
  key:     { k: ['key:0', 'key:1', 'key:2', 'key:3', 'key:4', 'key:5'], g: 0.045, w: 0.04, r: 10 },
};

// ---- recipes ------------------------------------------------------------------------------------------------------------
// a decaying sinusoid added into buf from t0 (s): amp * exp(-t / tau) * sin(2 pi f t), by a two-pole recursion (cheap)
function ring(buf, sr, t0, f, amp, tau) {
  if (f <= 20 || f >= sr * 0.45) return;
  const w = PI2 * f / sr, rr = Math.exp(-1 / (tau * sr)), c = 2 * rr * Math.cos(w), r2 = rr * rr, i0 = Math.round(t0 * sr), end = Math.min(buf.length, i0 + Math.ceil(tau * sr * 7));
  let a = 0, b = amp * rr * Math.sin(w);
  for (let i = i0 + 1; i < end; i++) { buf[i] += b; const n = c * b - r2 * a; a = b; b = n; }
}
// a state-variable filter whose cutoff may move every sample (Simper's TPT form); run() returns the unity-peak band-pass
class SVF {
  constructor(sr) { this.sr = sr; this.s1 = this.s2 = this.lp = 0; }
  set(f, q) { const g = Math.tan(Math.PI * Math.min(f, this.sr * 0.45) / this.sr); this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; return this; }
  run(x) { const v3 = x - this.s2, v1 = this.a1 * this.s1 + this.a2 * v3, v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3; this.s1 = 2 * v1 - this.s1; this.s2 = 2 * v2 - this.s2; this.lp = v2; return this.k * v1; }
}
const apply = (x, sr, ...fs) => { const F = fs.map(([type, f, q = 0.7]) => new Biquad(type, f, q, sr)); for (let i = 0; i < x.length; i++) { let v = x[i]; for (const b of F) v = b.run(v); x[i] = v; } return x; };
const peakTo = (chs, p = 0.9) => { let m = 1e-9; for (const c of chs) for (let i = 0; i < c.length; i++) m = Math.max(m, Math.abs(c[i])); for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= p / m; return chs; };
const rmsTo = (chs, r) => { let s = 0, n = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { s += c[i] * c[i]; n++; } const k = r / Math.sqrt(s / n + 1e-20); for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k; return chs; };
const fade = (x, sr, a = 0.002, z = 0.05) => { const na = Math.max(1, Math.round(a * sr)), nz = Math.max(1, Math.round(z * sr)); for (let i = 0; i < na && i < x.length; i++) x[i] *= smooth(i / na); for (let i = 0; i < nz && i < x.length; i++) x[x.length - 1 - i] *= smooth(i / nz); return x; };
// a seamless loop of n samples from a longer render: the overflow cross-fades (equal power) into the start
const loopify = (x, n) => { const y = x.slice(0, n), f = x.length - n; for (let i = 0; i < f; i++) { const u = (i / f) * Math.PI / 2; y[i] = x[i] * Math.sin(u) + x[n + i] * Math.cos(u); } return y; };
// a loop of music: what rings past the end is added onto the start (the last bar's tail over the first bar)
const wrapAdd = (x, n) => { const y = x.slice(0, n); for (let i = n; i < x.length; i++) y[i - n] += x[i]; return y; };

// sung voices: one period of a vowel (harmonics weighted by its formants) read as a wavetable, with vibrato and glide
const VOWELS = { a: [[730, 90, 1], [1090, 110, 0.5], [2440, 160, 0.2]], e: [[530, 70, 1], [1840, 100, 0.45], [2480, 160, 0.25]],
  i: [[300, 60, 1], [2200, 120, 0.3], [3000, 200, 0.2]], o: [[500, 70, 1], [850, 80, 0.45], [2600, 160, 0.1]], u: [[330, 60, 1], [800, 80, 0.25], [2300, 160, 0.06]] };
const TABLES = new Map();
function vowelTable(f0, v, N = 512) {
  const id = `${Math.round(f0)}|${v}`; let tab = TABLES.get(id); if (tab) return tab;
  const F = VOWELS[v], K = Math.max(1, Math.min(40, Math.floor(3800 / f0)));
  tab = new Float32Array(N + 1);
  for (let k = 1; k <= K; k++) {
    let a = 0.03; for (const [fc, bw, g] of F) a += g / (1 + ((k * f0 - fc) / bw) ** 2);
    a /= k ** 0.7; const ph = k * 1.3;
    for (let j = 0; j < N; j++) tab[j] += a * Math.sin(PI2 * k * j / N + ph);
  }
  let m = 1e-9; for (let j = 0; j < N; j++) m = Math.max(m, Math.abs(tab[j])); for (let j = 0; j < N; j++) tab[j] /= m; tab[N] = tab[0];
  TABLES.set(id, tab); return tab;
}
function sing(out, sr, t0, dur, f0, tab, { amp = 1, att = 0.06, rel = 0.12, vib = 0, vibHz = 5.2, glide = 0, seed = 1, pan = 0 } = {}) {
  const r = rng(seed), N = tab.length - 1, i0 = Math.round(t0 * sr), n = Math.round(dur * sr), nr = Math.max(1, Math.round(rel * sr)), na = Math.max(1, att * sr), nv = 0.3 * sr, gT = 0.15 * sr;
  const gs = out.length === 2 ? [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)] : [1];
  const wv = PI2 * vibHz / sr, vph = r() * PI2; let ph = r();
  for (let j = 0, len = out[0].length; j < n + nr; j++) {
    const i = i0 + j; if (i < 0) continue; if (i >= len) break;
    const e = (j < na ? smooth(j / na) : 1) * (j > n ? 1 - (j - n) / nr : 1);
    const f = f0 * (1 + (glide ? glide * (1 - Math.exp(-j / gT)) : 0) + (vib ? vib * Math.min(1, j / nv) * Math.sin(wv * j + vph) : 0));
    ph += f / sr; if (ph >= 1) ph -= 1;
    const x = ph * N, k = x | 0, s = amp * e * (tab[k] + (tab[k + 1] - tab[k]) * (x - k));
    for (let c = 0; c < out.length; c++) out[c][i] += s * gs[c];
  }
}

const SYNTH = {
  // indoors: a low, still room tone (4 s loop)
  room(sr) { const n = 4 * sr, nz = noiseGen(hashSeed('room')), x = new Float32Array(n + sr); for (let i = 0; i < x.length; i++) x[i] = nz(); apply(x, sr, ['lp', 240], ['lp', 240], ['hp', 45]); return rmsTo([loopify(x, n)], 0.2); },
  // wind: a brown-noise body whose band and level follow slow gusts, a faint whistle at the top of a gust (16 s, stereo)
  wind(sr) {
    const L = 16, n = L * sr, out = [];
    for (let ch = 0; ch < 2; ch++) {
      const nz = noiseGen(hashSeed('wind', ch)), x = new Float32Array(n + sr), body = new SVF(sr), whis = new SVF(sr), rum = new Biquad('lp', 90, 0.7, sr), hp = new Biquad('hp', 55, 0.7, sr), ph = ch * 0.6;
      let br = 0, g = 0.5;
      for (let i = 0; i < x.length; i++) {
        if ((i & 31) === 0) { const u = PI2 * i / sr / L; g = 0.5 + 0.22 * Math.sin(u + ph) + 0.15 * Math.sin(3 * u + 1.7 + ph) + 0.09 * Math.sin(5 * u + 0.4 + 2 * ph) + 0.05 * Math.sin(8 * u + 3 * ph); body.set(150 + 560 * g * g, 0.6); whis.set(480 + 820 * g, 10); }
        const w = nz(); br += 0.06 * (w - br);
        x[i] = hp.run(body.run(br * 4) * g ** 1.6 + whis.run(w) * 3 * g ** 4 + rum.run(br) * 0.6 * g);
      }
      out.push(loopify(x, n));
    }
    return rmsTo(out, 0.2);
  },
  // a wood fire: a low roar, a stream of crackle grains and now and then a pop (8 s loop)
  fire(sr) {
    const L = 8, n = L * sr, N = n + Math.round(0.5 * sr), r = rng(hashSeed('fire')), nz = noiseGen(hashSeed('fire', 1)), roar = new Float32Array(N), gr = new Float32Array(N), out = new Float32Array(N);
    for (let i = 0; i < N; i++) roar[i] = nz(); apply(roar, sr, ['lp', 200], ['lp', 200], ['hp', 50]);
    for (let i = 0; i < N; i++) { const u = PI2 * i / sr / L; roar[i] *= 0.7 + 0.18 * Math.sin(3 * u + 1) + 0.12 * Math.sin(7 * u); }
    for (let t = 0.01; t < N / sr - 0.05; t += -Math.log(1 - r() * 0.999) / 11) grain(gr, sr, nz, t, 0.04 + 0.5 * r() ** 4, 0.0002 + r() * 0.0009);
    for (let t = 0.2; t < N / sr - 0.1; t += 0.6 + r() * 2.2) { const k = 3 + r() * 4; for (let j = 0; j < k; j++) grain(gr, sr, nz, t + r() * 0.012, 0.5 + r() * 0.5, 0.0003 + r() * 0.0008); ring(gr, sr, t, 650 + r() * 500, 0.25, 0.006); }
    const b1 = new Biquad('bp', 2100, 0.8, sr), b2 = new Biquad('bp', 900, 1.2, sr), lp = new Biquad('lp', 5000, 0.7, sr);
    for (let i = 0; i < N; i++) out[i] = roar[i] * 2.2 + lp.run(b1.run(gr[i]) * 0.9 + b2.run(gr[i]) * 0.5 + gr[i] * 0.15);
    return peakTo([loopify(out, n)]);
  },
  // a distant crowd: a dozen talkers' syllables (sung vowels with speech-like pitch), some laughing (12 s, stereo)
  crowd(sr) {
    const L = 12, n = L * sr, out = [];
    for (let ch = 0; ch < 2; ch++) {
      const r = rng(hashSeed('crowd', ch)), x = new Float32Array(n + sr), end = (n + sr) / sr;
      for (let v = 0; v < 7; v++) {
        const f0 = r() < 0.5 ? 100 + r() * 50 : 180 + r() * 70, amp = 0.4 + r() * 0.6, tabs = [...'aeiou'].map((c) => vowelTable(f0, c));
        for (let t = r() * 1.5; t < end;) {
          const laugh = r() < 0.12, stop = t + (laugh ? 0.6 + r() * 0.6 : 0.8 + r() * 2.4); let f = f0 * (0.95 + r() * 0.15);
          while (t < stop) { const d = laugh ? 0.07 : 0.07 + r() * 0.18; sing([x], sr, t, d, f * (laugh ? 1.25 : 1), tabs[laugh ? 0 : (r() * 5) | 0], { amp: amp * (laugh ? 0.8 : 0.5 + r() * 0.5), att: 0.015, rel: 0.035, glide: (r() - 0.5) * 0.12, seed: (r() * 1e9) | 0 }); t += d + (laugh ? 0.08 : 0.02 + r() * 0.1); f *= laugh ? 0.97 : 0.98 + r() * 0.04; }
          t += 0.3 + r() * 1.4;
        }
      }
      out.push(loopify(apply(x, sr, ['lp', 1400], ['lp', 1400], ['hp', 150]), n));
    }
    return rmsTo(out, 0.2);
  },
  // carollers far off: "Deck the Halls" for sopranos, altos and basses, 16 bars at 100 bpm (38.4 s loop, mono)
  carol(sr) {
    const { BEAT } = DECK, L = 64 * BEAT, n = Math.round(L * sr), x = new Float32Array(n + 2 * sr), r = rng(hashSeed('carol'));
    const { SOP, BASS, ALTO } = DECK;
    const part = (notes, vowel, amp, voices) => { let b = 0; for (const [m, d] of notes) { for (let k = 0; k < voices; k++) { const f0 = midiHz(m) * (1 + (r() - 0.5) * 0.007); sing([x], sr, b * BEAT + (r() - 0.5) * 0.025, d * BEAT * 0.9, f0, vowelTable(midiHz(m), vowel), { amp, att: 0.05, rel: 0.12, vib: 0.004, vibHz: 5 + r(), seed: (r() * 1e9) | 0 }); } b += d; } };
    part(SOP, 'a', 1, 3); part(ALTO, 'o', 0.5, 2); part(BASS, 'o', 0.6, 2);
    return peakTo([apply(wrapAdd(x, n), sr, ['lp', 1700], ['lp', 1700], ['hp', 110])]);
  },
  // a distant cheer: voices swelling up into "yay", and some clapping (3.6 s, stereo)
  cheer(sr, v) {
    const r = rng(hashSeed('cheer', v)), nz = noiseGen(hashSeed('cheer', v, 1)), n = Math.round(3.6 * sr), out = [new Float32Array(n), new Float32Array(n)];
    for (let k = 0; k < 18; k++) { const f0 = 170 + r() * 280; sing(out, sr, r() * 0.45, 0.9 + r() * 1.3, f0, vowelTable(f0, r() < 0.6 ? 'a' : 'e'), { amp: 0.4 + r() * 0.6, att: 0.15 + r() * 0.3, rel: 0.7, vib: 0.012, vibHz: 4 + r() * 3, glide: 0.1 + r() * 0.15, seed: (r() * 1e9) | 0, pan: r() * 1.6 - 0.8 }); }
    for (let k = 0; k < 14; k++) grain(out[r() < 0.5 ? 0 : 1], sr, nz, 0.3 + r() * 2.6, 0.25 + 0.3 * r(), 0.0015 + r() * 0.002);
    for (const x of out) fade(apply(x, sr, ['lp', 1600], ['lp', 1600], ['hp', 150]), sr, 0.002, 0.3);
    return peakTo(out);
  },
  // the choir's "ooh" on one chord of the music, held a bar (4.4 s, stereo)
  choir(sr, name) {
    const CH = { C: [48, 55, 60, 64], G7: [43, 53, 59, 62], F: [41, 53, 57, 60] }[name], r = rng(hashSeed('choir', name)), n = Math.round(4.4 * sr), out = [new Float32Array(n), new Float32Array(n)];
    CH.forEach((m, j) => { for (let k = 0; k < 2; k++) { const f0 = midiHz(m) * (1 + (k ? 0.003 : -0.003) + (r() - 0.5) * 0.002); sing(out, sr, r() * 0.06, 3, f0, vowelTable(f0, j ? 'u' : 'o'), { amp: j ? 0.8 : 1, att: 0.7, rel: 1.2, vib: 0.0035, vibHz: 4.8 + r(), seed: (r() * 1e9) | 0, pan: (j - 1.5) * 0.35 + (k ? 0.15 : -0.15) }); } });
    for (const x of out) apply(x, sr, ['lp', 2000], ['lp', 2000]);
    return peakTo(out);
  },
  // a key on the computer's keyboard: a soft click down, a lighter one back up
  key(sr, v) {
    const r = rng(hashSeed('key', v)), nz = noiseGen(hashSeed('key', v, 1)), n = Math.round(0.14 * sr), g = new Float32Array(n), out = new Float32Array(n), k = 0.85 + r() * 0.3;
    grain(g, sr, nz, 0.0006, 1, 0.00035); grain(g, sr, nz, 0.0018 + r() * 0.001, 0.45, 0.0004); grain(g, sr, nz, 0.05 + r() * 0.04, 0.3, 0.0003);
    const b1 = new Biquad('bp', 2700 * k, 2.2, sr), b2 = new Biquad('bp', 1250 * k, 1.6, sr), lp = new Biquad('lp', 4200, 0.6, sr);
    for (let i = 0; i < n; i++) out[i] = lp.run(b1.run(g[i]) * 0.8 + b2.run(g[i]) * 0.9 + g[i] * 0.15);
    ring(out, sr, 0.001, 430 * k, 0.05, 0.01);
    return [finish(out, sr, { attack: 0.0008, tailFrom: 0.85 })];
  },
  // the wall clock: the escapement's tick (v 0) and tock (v 1), ringing in its wooden case
  tick(sr, v) {
    const nz = noiseGen(hashSeed('tick', v)), n = Math.round(0.2 * sr), g = new Float32Array(n), out = new Float32Array(n), k = v ? 0.82 : 1;
    grain(g, sr, nz, 0.0005, 1, 0.0003); grain(g, sr, nz, 0.0016, 0.4, 0.0003);
    const b = new Biquad('bp', 3000 * k, 4, sr), w = new Biquad('bp', 900 * k, 2, sr);
    for (let i = 0; i < n; i++) out[i] = b.run(g[i]) + w.run(g[i]) * 0.8 + g[i] * 0.1;
    ring(out, sr, 0.0005, 3150 * k, 0.04, 0.012); ring(out, sr, 0.0005, 1780 * k, 0.03, 0.02); ring(out, sr, 0.0005, 560 * k, 0.03, 0.03);
    return [finish(apply(out, sr, ['lp', 5000]), sr, { attack: 0.0006, tailFrom: 0.8 })];
  },
  // a church bell, m = its strike note: hum, prime, minor-third tierce, quint, nominal and the upper partials, the
  // lowest two beating slowly; the clapper's clang; heard across the village (9 s)
  cbell(sr, m) {
    const p = midiHz(m) / 2, n = 9 * sr, x = new Float32Array(n), r = rng(hashSeed('cbell', m)), s = clamp((200 / p) ** 0.4, 0.6, 1.8);
    for (const [k, a, tau] of [[0.5, 0.42, 6], [1, 0.55, 4], [1.183, 0.48, 3.2], [1.506, 0.2, 2.2], [2, 0.75, 2], [2.51, 0.3, 1.1], [2.66, 0.2, 0.9], [3.01, 0.17, 0.75], [4.07, 0.12, 0.5], [5.2, 0.07, 0.32], [6.3, 0.04, 0.2]]) {
      const f = p * k * (1 + (r() - 0.5) * 0.004); ring(x, sr, 0.002, f, a, tau * s);
      if (k <= 2) ring(x, sr, 0.002, f * (1.0016 + r() * 0.001), a * 0.45, tau * s * 0.9);
    }
    const nz = noiseGen(hashSeed('cbell', m, 1)), cl = new Float32Array(Math.round(0.08 * sr)), bp = new Biquad('bp', Math.min(sr * 0.4, p * 10), 1.5, sr);
    grain(cl, sr, nz, 0.001, 1, 0.004); for (let i = 0; i < cl.length; i++) x[i] += bp.run(cl[i]) * 0.5;
    return peakTo([fade(apply(x, sr, ['lp', 3000, 0.6]), sr, 0.002, 0.5)]);
  },
  // the music's warm bell: near-harmonic partials and a slow beat (4.5 s)
  wbell(sr, m) {
    const f = midiHz(m), n = Math.round(4.5 * sr), x = new Float32Array(n), s = clamp(400 / f, 0.5, 1.6);
    for (const [k, a, tau] of [[1, 1, 2.4], [2, 0.32, 1.3], [3, 0.1, 0.7], [4.17, 0.05, 0.35], [5.43, 0.025, 0.2]]) ring(x, sr, 0, f * k, a, tau * s);
    ring(x, sr, 0, f * 1.0013, 0.4, 2 * s);
    return peakTo([fade(apply(x, sr, ['lp', 3500]), sr, 0.003, 0.3)]);
  },
  // a harp string: Karplus-Strong (a noise pluck circulating in a delay line one period long, softened each pass)
  harp(sr, m) {
    const f = midiHz(m), D = sr / f - 0.5, n = Math.round(2.6 * sr), y = new Float32Array(n), nz = noiseGen(hashSeed('harp', m)), P = Math.ceil(D) + 1;
    const rho = 10 ** (-3 / (clamp(5.5 - (m - 48) * 0.06, 1.6, 6) * f)), lp = new Biquad('lp', Math.min(5200, f * 6), 0.6, sr);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      let v = 0; const at = i - D;
      if (at >= 0) { const k = Math.floor(at), fr = at - k; v = y[k] + ((k + 1 < i ? y[k + 1] : y[k]) - y[k]) * fr; }
      y[i] = (i < P ? lp.run(nz()) * (1 - 0.3 * i / P) : 0) + rho * 0.5 * (v + prev); prev = v;
    }
    return peakTo([fade(apply(y, sr, ['hp', 40]), sr, 0.002, 0.25)]);
  },
  // a sleigh-bell shake: a cluster of small bells (inharmonic partials, two strikes each) and the pellets' rattle
  jingle(sr, v) {
    const r = rng(hashSeed('jingle', v)), nz = noiseGen(hashSeed('jingle', v, 1)), n = Math.round(0.7 * sr), x = new Float32Array(n), g = new Float32Array(n), nb = 7 + ((r() * 6) | 0);
    for (let b = 0; b < nb; b++) {
      const f = 2300 + r() * 2400, t0 = 0.002 + r() ** 1.6 * 0.06, a = 0.4 + r() * 0.6, tau = 0.08 + r() * 0.14;
      for (const [t, aa] of [[t0, 1], [t0 + 0.012 + r() * 0.03, 0.45]]) for (const [k, ak, tk] of [[1, 1, 1], [1.48, 0.55, 0.7], [2.13, 0.35, 0.5], [2.62, 0.2, 0.35]]) ring(x, sr, t, f * k, a * aa * ak, tau * tk);
    }
    for (let k = 0; k < 40; k++) grain(g, sr, nz, 0.001 + r() * 0.07, 0.3 * r(), 0.0002);
    const bp = new Biquad('bp', 6500, 1, sr); for (let i = 0; i < n; i++) x[i] += bp.run(g[i]);
    return peakTo([fade(apply(x, sr, ['lp', 9000]), sr, 0.0015, 0.05)]);
  },
  // a firework bursting: a sharp crack, a low boom with an echo off the hills; v 1 a willow's hiss, v 2-3 crackle
  boom(sr, v) {
    const r = rng(hashSeed('boom', v)), nz = noiseGen(hashSeed('boom', v, 1)), n = 4 * sr, x = new Float32Array(n), fb = 110 + r() * 60;
    { const b = new Biquad('bp', 1600 + r() * 800, 0.7, sr); for (let i = 0; i < 0.03 * sr; i++) x[i] += b.run(nz()) * Math.exp(-i / (0.006 * sr)) * 1.4; }
    const body = (t0, a, tau, f) => { const l1 = new Biquad('lp', f, 0.8, sr), l2 = new Biquad('lp', f, 0.8, sr), i0 = Math.round(t0 * sr); for (let i = i0; i < n; i++) { const t = (i - i0) / sr; if (t > tau * 8) break; x[i] += l2.run(l1.run(nz())) * a * (1 - Math.exp(-t / 0.004)) * Math.exp(-t / tau); } };
    body(0, 5, 0.32 + r() * 0.2, fb); body(0, 3, 0.7, fb * 0.5); body(0.38 + r() * 0.3, 1.8, 0.6, fb * 0.8);
    if (v === 1) { const b = new Biquad('bp', 3200, 0.6, sr); for (let i = 0; i < n; i++) { const t = i / sr; x[i] += b.run(nz()) * 0.12 * Math.min(1, t / 0.3) * Math.exp(-t / 1.1); } }
    if (v >= 2) { const g = new Float32Array(n), b = new Biquad('bp', 2600, 0.8, sr); for (let k = 0; k < 260; k++) { const t = 0.45 + 2.2 * r() ** 1.4; grain(g, sr, nz, t, (0.1 + 0.9 * r() ** 3) * Math.exp(-(t - 0.45) / 1.6), 0.0002 + r() * 0.0006); } for (let i = 0; i < n; i++) x[i] += b.run(g[i]) * 1.2; }
    return peakTo([fade(x, sr, 0.001, 0.3)]);
  },
  // a firework going up: the launch thud, the rocket's hiss and (v 0-1) a whistle gliding up a narrow band of noise
  whistle(sr, v) {
    const r = rng(hashSeed('whistle', v)), nz = noiseGen(hashSeed('whistle', v, 1)), n = 2 * sr, x = new Float32Array(n);
    { const l = new Biquad('lp', 220, 0.8, sr); for (let i = 0; i < 0.12 * sr; i++) x[i] += l.run(nz()) * 6 * Math.exp(-i / (0.025 * sr)); }
    { const s = new SVF(sr); for (let i = 0; i < n; i++) { const t = i / sr; if ((i & 31) === 0) s.set(700 + 2600 * Math.min(1, t / 1.5), 0.8); x[i] += s.run(nz()) * 0.25 * smooth(t / 0.06) * (1 - smooth((t - 1.1) / 0.5)); } }
    if (v !== 2) {
      const s = new SVF(sr), f0 = 1000 + r() * 350, up = 1.4 + r() * 0.5, w = new Float32Array(n); let m = 1e-9;
      for (let i = 0; i < n; i++) { const t = i / sr; if ((i & 15) === 0) s.set(f0 * (1 + up * Math.min(1, t / 1.45) ** 0.75) * (1 + 0.015 * Math.sin(PI2 * 6.5 * t)), 28); w[i] = s.run(nz()) * smooth((t - 0.05) / 0.2) * (1 - smooth((t - 1.2) / 0.4)); m = Math.max(m, Math.abs(w[i])); }
      for (let i = 0; i < n; i++) x[i] += w[i] / m * 0.6;
    }
    return peakTo([fade(apply(x, sr, ['lp', 7000]), sr, 0.001, 0.1)]);
  },
  // the felt piano (lib/paper-music.js), one seed for the whole score
  piano(sr, m) { return [synthFeltPiano(m, 17, sr)]; },
};

/** A buffer key -> its channels ([mono] or [L, R]), synthesised at sr. The same key always gives the same samples. */
export function synth(key, sr = 48000) {
  const [name, arg] = key.split(':'), f = SYNTH[name];
  if (!f) throw new Error(`audio/score.js: no sound "${key}"`);
  const d = f(sr, arg === undefined ? undefined : Number.isNaN(+arg) ? arg : +arg);
  return Array.isArray(d) ? d : [d];
}
