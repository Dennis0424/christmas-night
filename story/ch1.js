// Chapter I (scenes 01-03, story time 0-75 s) in the house's room set (parts/interior.js), the boy from parts/boy.js.
//   01  0-18   An ordinary winter evening: he types at his desk; flakes pass the window, one, another, then hundreds;
//              he turns to the glass, looks back at the date on the screen. "Christmas is almost here..."
//   02 18-55   Preparing: the cupboard of decorations, the tree carried in, the decorating montage in the doc's order
//              (bells, ornaments, ribbons, lights, presents, stockings, wreath, star), the lights come on, the camera
//              circles the room.
//   03 55-75   Waiting: the sofa, hot chocolate and its steam, heavier snow; the clock and the date; cuts between the
//              clock, the tree, the snow and the boy over the countdown; coat and scarf on, he heads for the door.
// Session B takes him from outside the house's door at 75 s.
import { H } from '../parts/common.js';
import { INTERIOR as I } from '../parts/map.js';
import * as IN from '../parts/interior.js';
import * as B from '../parts/boy.js';
import { T, MIDNIGHT } from './timeline.js';

const pc = () => window.__papercraft;
const at3 = (x, y, z) => [I.x + x, y, I.z + z];                               // room-local -> world
const sm = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** A shot gliding from one framing to another (room-local): pos p0 -> p1, look l0 -> l1, eased. */
const LENS = { near: 0.3, fov: 38 };                                           // a wider lens than the village's, for the room
const glide = (p0, p1, l0, l1, o = {}) => (t, k) => ({ pos: at3(...mix(p0, p1, sm(k))), look: at3(...mix(l0, l1, sm(k))), ...LENS, ...o });
const hold = (p, l, o = {}) => glide(p, p, l, l, o);
const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);       // the world yaw from one spot to another
const S_ = IN.SPOT, DESK = S_.desk, SOFA = [-4.1, -6.3], TRIM = S_.trim, DOORIN = [10.9, -3.8], WINDOW = [-4.1, -8], TREE = S_.tree;

// the snow outside the window over the chapter (the room's own fall; 0 = none, 1 = the heaviest)
const SNOW = [[0, 0], [8.2, 0], [9.2, 0.08], [12.5, 0.62], [55, 0.62], [60, 1], [80, 1]];
const snowCurve = (t) => { for (let i = 1; i < SNOW.length; i++) if (t < SNOW[i][0]) { const [t0, a] = SNOW[i - 1], [t1, b] = SNOW[i]; return a + (b - a) * sm((t - t0) / (t1 - t0)); } return 1; };

export function register(S) {
  const place = (t, [x, z]) => S.at(t, () => pc().place(I.x + x, I.z + z));
  const pose = (t, name, o = {}) => S.at(t, () => { B.pose(name, o); if (o.snap) B.snap(); });
  const walk = (t, pts, o) => S.walk(t, pts.map(([x, z]) => [I.x + x, I.z + z]), o);
  IN.R.snowCurve = snowCurve;
  // the bare room, the boy at his desk in his jumper (load, restart, ?t=)
  S.onStory(() => {
    IN.bare(); IN.setIndoor(S, true); S.snowAt = new H.THREE.Vector3(0, 0, -4000);   // no shared snow until the first flakes have passed
    B.outfit('indoor'); B.carry(null); B.pose('type', { face: Math.PI }); B.snap();
    pc().place(I.x + DESK[0], I.z + DESK[1]);
  });
  S.onExplore(() => { IN.full(); IN.setIndoor(S, false); B.outfit('outdoor'); B.carry(null); B.pose('stand'); B.snap(); });
  place(0, DESK); pose(0, 'type', { face: Math.PI, snap: true });

  // ---- 01: an ordinary winter evening ------------------------------------------------------------------------------
  S.fade(0, 4, 1, 0);
  // low over his shoulder: the glowing screen, the lamp, the window's edge; a slow push in
  S.shot(0, 7.6, glide([-7.0, 4.3, 1.6], [-7.9, 4.0, -0.4], [-9.4, 3.0, -7.4], [-8.4, 3.6, -7.6]));
  // he stops and turns; the camera drifts toward the glass as the snow sets in
  pose(7.3, 'turn', { face: face(DESK, WINDOW) });
  S.at(8.6, () => { S.snowAt = IN.SNOW_SHARED; });
  S.shot(7.6, 13.2, glide([-7.6, 4.0, -1.4], [-4.6, 5.2, -4.4], [-5.2, 5.0, -8.2], [-4.1, 5.8, -8.6]));
  // he looks back at the date on the screen
  pose(13.2, 'turn', { face: Math.PI });
  S.shot(13.2, 18, glide([-6.8, 3.7, -3.0], [-7.4, 3.5, -3.6], [-10.4, 2.8, -5.4], [-10.5, 2.9, -5.8]));
  S.text('Christmas is almost here&hellip;', 14, 17.6);

  // ---- 02: preparing for Christmas ---------------------------------------------------------------------------------
  // he gets up and crosses the room to the cupboard (a wide shot, panning with him)
  pose(18, 'stand');
  walk(18.2, [[-6.5, -2.2], [2.5, 1.6], [10.3, 3.4]]);
  S.shot(18, 22, glide([-5, 7.2, 13], [3, 7.4, 13.5], [-6, 2.6, -2], [7, 2.8, 1]));
  // the doors swing open on the boxes: CHRISTMAS Decorations
  S.at(21.6, () => { B.pose('stand', { face: Math.PI / 2 }); IN.R.cupDoors.forEach((m, i) => IN.go(m, true, i * 0.15)); });
  S.shot(22, 25.4, glide([3.2, 5.0, 9.4], [4.4, 4.6, 8.4], [11.0, 3.0, 2.6], [11.2, 2.9, 3.0]));
  S.at(24.2, () => B.pose('carry', { face: -Math.PI / 2 }));
  // he carries a box to the middle of the room; the doors close behind him
  walk(24.6, [[4.0, 0.4], [TRIM[0] + 0.6, TRIM[1] + 0.8]]);
  S.at(25.6, () => { B.pose('carry'); IN.R.cupDoors.forEach((m) => IN.go(m, false)); });
  S.shot(25.4, 28, glide([-2.5, 5.2, 10.5], [-1.5, 5.0, 9.5], [6, 2.6, 1.5], [2, 2.4, -1.5]));
  // the tree comes in at the door
  S.at(28, () => { IN.go(IN.R.door, true); B.pose('tree', { face: -Math.PI / 2 }); B.carry(IN.carriedTree()); B.snap(); });
  place(28, DOORIN);
  walk(28.4, [[7.6, -2.6], [TREE[0] + 2.3, TREE[1] + 2.7]]);
  S.at(29.6, () => IN.go(IN.R.door, false));
  S.shot(28, 31.4, glide([2.0, 4.6, 6.5], [1.2, 4.4, 5.2], [11.5, 3.2, -3.6], [6.5, 3.0, -4.2]));
  // he stands it by the window and the fireplace: the tree and its pot rise from the floor
  S.at(31.4, () => { B.carry(null); B.pose('stand', { face: face(TRIM, TREE) }); B.snap(); H.fold(IN.R.tree, true); });
  place(31.4, TRIM);
  // the montage, in the doc's order, each swinging in on its hooks; the boy reaches up, then looks on
  const treeClose = (p0, p1, l0, l1) => glide(p0, p1, l0, l1);
  S.shot(31.4, 34, treeClose([-1.5, 3.4, 4.5], [-0.8, 3.7, 3.6], [3.0, 3.6, -5.2], [3.0, 3.9, -5.4]));
  S.at(32.2, () => { B.pose('reach', { face: face(TRIM, TREE) }); IN.decorate('bells', 0, 0.35); });
  S.at(34.0, () => IN.decorate('baubles', 0, 0.16));
  S.shot(34, 36, treeClose([5.6, 3.0, 2.0], [4.8, 3.3, 1.2], [2.8, 3.4, -5.4], [2.8, 3.6, -5.6]));
  S.at(36.0, () => { B.pose('stand', { face: face(TRIM, TREE) }); IN.decorate('ribbons', 0, 0.3); });
  S.shot(36, 38, glide([-2.6, 5.0, 3.0], [0.2, 4.6, 2.4], [-3.4, 7.4, -7.6], [1.8, 4.6, -6.6]));
  S.at(38.0, () => { B.pose('reach', { face: face(TRIM, TREE) }); IN.decorate('lights', 0, 0.4); });
  S.shot(38, 40, treeClose([0.8, 2.6, 0.6], [1.6, 2.9, 0.2], [2.9, 3.4, -5.6], [2.9, 3.8, -5.6]));
  S.at(40.0, () => { B.pose('stand', { face: face(TRIM, TREE) }); IN.R.presents.forEach((p, i) => H.fold(p.h, true, i * 0.3)); });
  S.shot(40, 42, glide([1.0, 2.0, 2.4], [2.2, 2.2, 1.8], [2.6, 0.8, -4.2], [3.2, 0.9, -4.4]));
  S.at(42.0, () => IN.decorate('stockings', 0.2, 0.35));
  S.shot(42, 44, glide([5.4, 3.6, 1.0], [6.2, 3.8, 0.0], [8.3, 3.0, -6.6], [8.3, 3.2, -6.8]));
  S.at(44.0, () => IN.decorate('wreath', 0.3));
  S.shot(44, 46, glide([5.0, 4.2, 1.4], [6.0, 4.4, 0.4], [12.6, 4.6, -3.8], [12.6, 4.8, -3.8]));
  S.at(46.0, () => { B.pose('lookUp', { face: face(TRIM, TREE) }); IN.decorate('star', 0.5); });
  S.shot(46, 48.4, treeClose([0.2, 4.2, 3.2], [0.7, 4.6, 2.4], [2.6, 5.2, -5.6], [2.9, 5.9, -5.7]));
  // the lights: a dim flicker, then the glow; the camera circles the room
  S.at(48.6, () => { B.pose('stand', { face: face(TRIM, TREE) }); IN.lightsOn(true); });
  S.shot(48.4, 50.2, hold([-0.6, 3.1, 1.6], [2.9, 4.0, -5.6]));
  S.shot(50.2, 55, (t, k) => { const a = -0.85 + 1.5 * sm(k), c = [1.5, 0, -2.5], R = 10.5;
    return { pos: at3(c[0] + Math.sin(a) * R, 6.2 - 0.8 * k, c[2] + Math.cos(a) * R), look: at3(c[0] + 0.5, 3.4, c[2] - 1.5), ...LENS }; });

  // ---- 03: waiting for midnight ------------------------------------------------------------------------------------
  // on the sofa with a mug of hot chocolate, the snow heavier behind him
  place(55, SOFA); pose(55, 'mug', { face: 0, snap: true });
  S.shot(55, 60, glide([-2.2, 3.8, 3.8], [-3.5, 3.1, -1.6], [-4.1, 3.6, -6.8], [-4.1, 2.6, -6.6]));   // ends on his face and the mug (the seated print)
  // the clock and the date
  S.text('December 24 &middot; Christmas Eve', 60, 65, { style: 'date' });
  const CLOCK = [8.3, 7.1, -6.6];
  S.shot(60, 63.4, glide([6.4, 5.8, -1.2], [7.2, 6.4, -2.6], CLOCK, CLOCK));
  S.shot(63.4, 66, glide([-0.4, 3.0, 1.0], [0.2, 3.4, 0.0], [2.9, 3.6, -5.6], [2.9, 4.0, -5.6]));
  S.shot(66, 68.4, glide([-2.4, 3.9, -2.6], [-3.0, 4.4, -3.6], [-4.4, 5.6, -8.6], [-4.4, 6.0, -8.6]));
  pose(68.4, 'mug', { look: -0.3, face: 0.45 });                                // he looks up at the clock
  S.shot(68.4, 70, glide([-2.6, 2.6, -2.5], [-2.9, 2.7, -3.0], [-4.1, 2.7, -6.3], [-4.1, 2.8, -6.3]));
  // the countdown: the clock, the tree, the snow, the boy (now in his coat and scarf) heading for the door, the clock
  [5, 4, 3, 2, 1].forEach((n, i) => S.text(String(n), MIDNIGHT - 5 + i, MIDNIGHT - 4.15 + i, { style: 'count', fadeIn: 0.15, fadeOut: 0.3 }));
  S.shot(70, 71, hold([7.6, 6.6, -4.4], CLOCK));
  S.shot(71, 72, hold([1.2, 3.4, -1.0], [2.9, 4.4, -5.6]));
  S.shot(72, 73, hold([-4.0, 4.6, -5.0], [-4.1, 6.0, -8.8]));
  S.at(73, () => { B.outfit('outdoor'); B.pose('stand'); B.snap(); IN.go(IN.R.door, true, 0.2); });
  place(73, [6.4, -1.6]); walk(73.05, [[DOORIN[0] + 0.6, DOORIN[1]]]);
  S.shot(73, 74, glide([2.0, 3.8, 2.6], [2.6, 3.8, 2.0], [9.0, 2.8, -2.6], [11.0, 2.9, -3.6]));
  S.shot(74, 75, hold([7.4, 6.4, -4.2], CLOCK));
  S.fade(MIDNIGHT - 0.5, MIDNIGHT, 0, 1);                                      // a beat of black on the stroke of twelve
  // out into the night: the village's light and snow again (session B puts him outside the house's door at 75)
  S.at(MIDNIGHT - 0.05, () => { IN.setIndoor(S, false); IN.setNow(IN.R.door, 0); });
}
