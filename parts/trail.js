// Footprints and breath (round 2). Each step the boy takes outdoors stamps a boot print into the snow, left and right
// of his line (the last PRINTS stay; the oldest is lifted for the next); not on the ice, not in the air. His breath is
// a faint paper wisp at his mouth in the cold, none indoors.
import { H, THREE } from './common.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { onIce } from '../play/rink.js';

const PRINTS = 180, STEP = 1.3, SIDE = 0.26, INDOORS = 150;   // INDOORS: z past this is the interior set (map.js INTERIOR)
let mesh, life, mouth, n = 0, last = null, foot = 1;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(0.26, 1, 0.44), _Y = new THREE.Vector3(0, 1, 0);

function clear() { n = 0; mesh.count = 0; last = null; }
function stamp(x, y, z, a) {
  _p.set(x, y + 0.02, z); _q.setFromAxisAngle(_Y, a);
  mesh.setMatrixAt(n++ % PRINTS, _m.compose(_p, _q, _s)); mesh.count = Math.min(n, PRINTS); mesh.instanceMatrix.needsUpdate = true;
}

export function build() {
  const geo = new THREE.CircleGeometry(0.5, 14); geo.rotateX(-Math.PI / 2);
  mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#b3bfd8', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), PRINTS);
  mesh.count = 0; mesh.receiveShadow = true; mesh.frustumCulled = false; H.scene.add(mesh);
  mouth = new THREE.Object3D(); H.scene.add(mouth);
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 4611, wind: [0.9, 0.3] });
  life.puffs({ at: [{ object: mouth }], perEmitter: 3, life: 1.4, rise: 0.06, drift: 0.22, wobble: 0.02, size: [0.02, 0.075], colors: ['#f4f6fb', '#e6ebf5'], night: 1 });
  life.reset(); H.onRestart(() => { clear(); life.reset(); });
}

export function update(t, dt) {
  const g = H.hero?.group; if (!g) return;
  const { x, y, z } = g.position, a = g.rotation.y, inside = z > INDOORS;
  mouth.position.set(x + Math.sin(a) * 0.35, y + H.heroHeight * 0.72, z + Math.cos(a) * 0.35);
  mouth.rotation.x = inside ? Math.PI / 2 : 0;                     // lying down: the emitter is off (paper-life puffs)
  life.update(dt);
  if (!last || inside) { last = [x, z]; return; }
  const dx = x - last[0], dz = z - last[1], d = Math.hypot(dx, dz);
  if (d < STEP) return;
  last = [x, z];
  if (d > 4 || H.hero.pivot.position.y > 0.05 || onIce(x, z)) return;   // a cut, a jump, the ice
  const h = Math.atan2(dx, dz), s = (foot = -foot) * SIDE;
  stamp(x + Math.cos(h) * s, y, z - Math.sin(h) * s, h);
}
