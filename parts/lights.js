// Little lights (tree, eaves): unlit discs just proud of a card, each twinkling on its own.
import { THREE } from './common.js';

export const LIGHTS = ['#ffd27a', '#ff5a4a', '#7fe0a0', '#7fb8ff', '#ffd27a', '#ff9a4a'];
const BULBS = [], _col = new THREE.Color(), _o = new THREE.Object3D();
export function addBulbs(parent, list, { z = 0.11, size = 0.17 } = {}) {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(size, 12), new THREE.MeshBasicMaterial({ toneMapped: false }), list.length), cols = [];
  list.forEach(([x, y, c], i) => { _o.position.set(x, y, z); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); cols.push(new THREE.Color(c)); m.setColorAt(i, cols[i]); });
  m.castShadow = false; m.frustumCulled = false; parent.add(m); BULBS.push({ m, cols });
}

export function twinkle(t) {
  for (const { m, cols } of BULBS) { cols.forEach((c, i) => m.setColorAt(i, _col.copy(c).multiplyScalar(1.2 + 1.6 * Math.max(0, Math.sin(t * (1.3 + (i % 5) * 0.35) + i * 2.4)) ** 2))); m.instanceColor.needsUpdate = true; }
}
