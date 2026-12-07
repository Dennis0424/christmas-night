// Chapter III (session D), scenes 06-07: A Village Full of Happiness, then A Christmas Message (story/timeline.js has
// the times). The boy walks the road toward the square and stops to watch; the camera tours the village's small
// moments (the snowmen, the snowball fight and the dog, the sledding, the carols, the market) and comes back to him.
// Then he walks up to the giant tree, the camera pulls back wide, gold paper flecks gather out of the square and the
// message card folds in over them; it holds, the flecks fall away like golden snow, and the last move lands exactly on
// the exploration camera (S.followPose) with the boy at S.spawn, so the handoff has no jump.
import { H, THREE } from '../parts/common.js';
import { ZONES } from '../parts/map.js';
import { SPOTS } from '../parts/people.js';
import * as boy from '../parts/boy.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { T } from './timeline.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const add = (p, q) => [p.x + q[0], p.y + q[1], p.z + q[2]];
const hero = () => H.hero.group.position;

// a card for someone (?to=Mei&from=Guan, index.html's CARD) names them here; plain text, so escaped into the HTML
const { to = '', from = '' } = window.CARD || {}, esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const MESSAGE = `<h1>Merry Christmas${to ? `, ${esc(to)}` : ''}</h1>
<p>${to ? 'This little card was folded just for you.' : 'To everyone who finds their way here.'}</p>
<p><em>No matter where you are, how far you have travelled, or what this year has brought you, may this Christmas fill
your heart with warmth, peace, and happiness.</em></p>
<p>May the coming year bring you new adventures, beautiful memories, and countless reasons to smile.</p>
<small>December 25 &middot; ${from ? `With love, from ${esc(from)}` : to ? 'A little Christmas magic.' : 'A little Christmas magic, just for you.'}</small>`;

const WATCH = [0.6, -34.5];                    // where he stops on the road to watch the square
const MSG = [166, 190], FLECKS = [162.4, 194.6];

export function register(S) {
  const [sx, sz] = S.spawn, [tx, tz] = ZONES.square.tree, end = S.followPose(sx, sz);
  // the wide: back down the road, the tree's star near the top edge and the boy small at the bottom, the sky above
  const wide = { pos: [0, 22, 12], look: [tx, 11.7, tz + 8], focus: [tx, 3, tz + 11] }, wide2 = { pos: [-2, 23, 10.5], look: [tx - 0.4, 11.4, tz + 8] };
  const [s1x, s1z] = SPOTS.snowmen[0], [fx, fz] = SPOTS.fight, [cx, cz] = SPOTS.carols, [mx, mz] = SPOTS.market[1];

  // ---- the boy: out along the road, a stop to watch, then up to the tree --------------------------------------------
  S.walk(T.s06[0] + 1, [[4, -6], [4.2, -16], [1.8, -27], WATCH]);
  S.walk(T.s07[0] + 0.6, [[0.4, -41], [sx, sz]]);
  S.place(T.s07[1] - 10, sx, sz);              // exactly on the spawn (a hair's move, unseen in the wide shot)
  S.at(T.s06[1] - 5, () => boy.pose?.('watch'));
  S.at(MSG[0], () => boy.pose?.('look-up'));
  S.at(T.s07[1] - 9, () => boy.pose?.('idle'));

  // ---- scene 06: a village full of happiness ---------------------------------------------------------------------
  // out of the yard behind him, rising to show the village ahead
  S.shot(123, 129.5, (t, k) => { const p = hero(), e = ease(k);
    return { pos: add(p, mix([-3.4, 5.4, 12.5], [-5, 10, 14], e)), look: add(p, mix([0.4, 0.6, -9], [0.6, 0.6, -14], e)), focus: [p.x, p.y + 2, p.z] }; });
  // a vignette: an orbit move round `look` from angle a0 to a1 (deg, 0 = from the south), distance d, height y; the angles
  // were chosen clear of the woods and the house lots (no tree or wall between the lens and the subject)
  const orbit = (look, a0, a1, d, y0, y1 = y0) => (t, k) => { const e = ease(k), a = (a0 + (a1 - a0) * e) * Math.PI / 180;
    return { pos: [look[0] + Math.sin(a) * d, y0 + (y1 - y0) * e, look[2] + Math.cos(a) * d], look }; };
  const [ax, ay, az] = SPOTS.sled.top, [bx, by, bz] = SPOTS.sled.bottom;
  S.shot(129.5, 134.5, orbit([s1x + 0.4, 2.3, s1z - 0.6], 32, 12, 12.5, 4.8, 4.4));   // the snowmen: the hat goes on (~132.4)
  S.shot(134.5, 139.5, orbit([fx + 0.8, 1.6, fz - 0.2], -60, -48, 15.5, 6.8, 6.2));            // the snowball fight and the dog
  S.shot(139.5, 144.5, orbit([(ax + bx) / 2, 1.5 + (ay + by) / 2, (az + bz) / 2], 300, 322, 17, 7.5 + (ay + by) / 2, 8.5 + (ay + by) / 2)); // the sled run, side on
  S.shot(144.5, 150, orbit([cx + 0.2, 3.2, cz - 0.8], 40, 18, 16.5, 7.2, 6.2));             // the carolers under the giant tree
  S.shot(150, 155, orbit([mx + 0.3, 2.3, mz - 0.2], -42, -33, 12, 5.4, 4.9));             // the market: cocoa, a present going round
  // back to him: over his shoulder, the square and the tree glowing ahead
  const shoulder = (p, e) => ({ pos: add(p, mix([0.55, 5.0, 6.4], [0.35, 4.6, 4.9], e)), look: mix([tx, 2.2, tz], [tx, 2.9, tz], e), fov: 30 });
  S.shot(155, 160, (t, k) => { const p = hero(), c = shoulder(p, ease(k)); return { ...c, focus: [p.x, p.y + 2.2, p.z] }; });

  // ---- scene 07: a Christmas message -----------------------------------------------------------------------------
  // he walks up to the tree; the camera keeps behind him, then pulls back and up into the wide
  S.shot(160, 176, (t, k) => { const p = hero(), c = shoulder(p, 1), e = ease((t - 161.5) / 14.5);
    return { pos: mix(c.pos, wide.pos, e), look: mix(c.look, wide.look, e), fov: 30 + (H.frame.fovY - 30) * e, focus: mix([p.x, p.y + 2.2, p.z], wide.focus, ease((t - 162) / 6)) }; });
  S.shot(176, T.s07[1] - 9, (t, k) => { const e = ease(k); return { pos: mix(wide.pos, wide2.pos, e), look: mix(wide.look, wide2.look, e), focus: wide.focus }; });
  S.shot(T.s07[1] - 9, T.s07[1], (t, k) => { const e = ease(k); return { pos: mix(wide2.pos, end.pos, e), look: mix(wide2.look, end.look, e), focus: mix(wide.focus, end.look, e) }; });

  S.text(MESSAGE, MSG[0], MSG[1], { style: 'message', fadeIn: 1.6, fadeOut: 1.6 });
  S.text('The night is yours to explore.', 192, 202, { style: 'title', fadeIn: 1.2, fadeOut: 1.2 });

  goldFlecks(S, [tx, tz]);
}

// ---- gold paper flecks: they rise out of the square and the tree's star, gather where the card will be, hold round it,
// then fall away like golden snow. Positions come from the story clock and the camera alone (no state), so any frame
// replays exactly. Small cut stars, lit (they glow like the tree's bulbs).
function goldFlecks(S, [tx, tz]) {
  const N = 150, r = P2.rng(2512), star = () => { const p = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, q = i % 2 ? 0.2 : 0.5; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; };
  const geo = new THREE.ShapeGeometry(new THREE.Shape(star().map(([x, y]) => new THREE.Vector2(x, y))));
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), N);
  mesh.frustumCulled = false; mesh.visible = false; H.scene.add(mesh);
  const col = new THREE.Color(), GOLD = ['#ffd97a', '#e6b548', '#fff0c0', '#f2c45a'];
  const F = Array.from({ length: N }, (_, i) => {
    const fromStar = i % 5 === 0, a = r() * Math.PI * 2, rr = 2.5 + r() * 12;
    const border = i % 3 === 0, edge = r() * 4, u = edge % 1, side = Math.floor(edge);   // a third trace the card's edge
    const [vx, vy] = border ? [[-1 + 2 * u, 1], [1, 1 - 2 * u], [1 - 2 * u, -1], [-1, -1 + 2 * u]][side] : [(r() * 2 - 1) * 0.92, (r() * 2 - 1) * 0.9];
    mesh.setColorAt(i, col.set(GOLD[i % GOLD.length]).multiplyScalar(1.5 + r() * 0.6));
    return { from: fromStar ? [tx + (r() - 0.5) * 2, 24 + r() * 3, tz + (r() - 0.5) * 2] : [tx + Math.cos(a) * rr, 0.4 + r() * 2.5, tz + 4 + Math.sin(a) * rr * 0.8],
      v: [vx * 0.66 + (border ? (r() - 0.5) * 0.04 : 0), vy * 0.7 + (border ? (r() - 0.5) * 0.04 : 0)], t0: FLECKS[0] + r() * 2.6, t1: MSG[1] - 1.8 + r() * 1.4,
      size: 0.28 + r() * 0.26, swirl: (r() - 0.5) * 6, ph: r() * 6.28, spin: (r() - 0.5) * 3 };
  });
  mesh.instanceColor.needsUpdate = true;
  const cam = H.camera, R = new THREE.Vector3(), U = new THREE.Vector3(), Fw = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), m = new THREE.Matrix4(),
    q = new THREE.Quaternion(), qz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), qy = new THREE.Quaternion(), s3 = new THREE.Vector3();
  S.onExplore(() => { mesh.visible = false; });
  H.onStep((t) => {
    if (S.mode !== 'story' || t < FLECKS[0] || t > FLECKS[1]) { mesh.visible = false; return; }
    mesh.visible = true; cam.updateMatrixWorld();
    R.setFromMatrixColumn(cam.matrixWorld, 0); U.setFromMatrixColumn(cam.matrixWorld, 1); Fw.setFromMatrixColumn(cam.matrixWorld, 2).negate();
    const d = Math.max(12, cam.position.distanceTo(H.target) * 0.78), hh = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), hw = hh * cam.aspect;
    F.forEach((f, i) => {
      V.copy(cam.position).addScaledVector(Fw, d).addScaledVector(R, f.v[0] * hw + 0.06 * Math.sin(t * 1.1 + f.ph)).addScaledVector(U, f.v[1] * hh + 0.06 * Math.cos(t * 0.9 + f.ph));
      let s = f.size, u = (t - f.t0) / 2.4;
      if (u < 1) {                                   // gathering: rise from the square, swirl in
        const e = ease(u), b = Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
        P.set(...f.from).lerp(V, e).addScaledVector(U, b * 2.2).addScaledVector(R, b * f.swirl); s *= Math.min(1, Math.max(0, u / 0.12));
      } else if (t < f.t1) P.copy(V);                  // holding round the card
      else {                                           // falling away like golden snow, settling out of sight
        const w = t - f.t1; P.copy(V).addScaledVector(U, -(0.55 * w * w + 0.7 * w)).addScaledVector(R, 0.7 * Math.sin(w * 2.1 + f.ph) * Math.min(1, w));
        s *= Math.max(0, 1 - Math.max(0, w - 2.2) / 1.6);
      }
      q.copy(cam.quaternion).multiply(qz.setFromAxisAngle(Z, f.ph + t * f.spin)).multiply(qy.setFromAxisAngle(Y, 0.9 * Math.sin(t * 2.6 + f.ph)));
      mesh.setMatrixAt(i, m.compose(P, q, s3.setScalar(Math.max(1e-3, s * d / 40))));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}
