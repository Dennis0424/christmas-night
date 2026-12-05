// The village map: every zone's anchor and footprint, the paths, the house lots, the gift spots and the interior set.
// One source for every part and every session: build inside your zone's footprint, never move a zone here yourself
// (ask in your report). Units: the hero stands ~3.9 tall. +x is east, -z is north (away from the overview camera).
export const inRect = (R, x, z, m = 0) => x > R.x0 - m && x < R.x1 + m && z > R.z0 - m && z < R.z1 + m;

export const VILLAGE = { x0: -62, x1: 58, z0: -106, z1: 14 };         // where the hero may walk outdoors
export const BOUNDS = { x0: -112, x1: 108, z0: -156, z1: 64 };        // the printed sheet (the camera sees ~30 past VILLAGE)

export const ZONES = {
  home:        { x: -4, z: -6, x0: -24, x1: 14, z0: -18, z1: 8, label: 'Your Christmas House' },
  square:      { x: 0, z: -60, r: 15, x0: -15, x1: 15, z0: -75, z1: -45, label: 'Village square', tree: [0, -63], spawn: [0, -47] },
  market:      { x: 35, z: -60, x0: 20, x1: 52, z0: -68, z1: -52, label: 'Christmas Market' },
  playground:  { x: -38, z: -36, x0: -52, x1: -26, z0: -46, z1: -27, label: 'Snowman Playground' },
  sledHill:    { x: -44, z: -86, x0: -60, x1: -28, z0: -100, z1: -74, label: 'Sled hill' },
  rink:        { x: 42, z: -20, r: 10, x0: 31, x1: 53, z0: -31, z1: -9, label: 'Ice Skating Rink (round 2)' },
  wishingTree: { x: 36, z: -96, x0: 28, x1: 46, z0: -104, z1: -88, label: 'Christmas Wishing Tree (round 2)' },
  viewpoint:   { x: 0, z: -98, x0: -8, x1: 8, z0: -106, z1: -90, label: 'Winter Mountain Viewpoint (round 2)' },
};

// lots for the village houses (session C): [x, z, yaw] of the front wall's middle; a 10 x 7 house runs back (north)
// from it. A house may shift up to ~3 units inside free ground.
export const LOTS = [
  [-28, -53, 0.35], [-27, -66, -0.15], [-42, -58, 0.4], [-18, -28, 0.25], [18, -42, -0.3],
  [38, -40, -0.5], [42, -78, -0.35], [14, -94, -0.15], [-17, -86, 0.1], [22, -13, -0.2],
  // added with the village dressing: a street of houses along the road, and the gaps between the zones
  [14, -30, 0], [-7, -33, 0.1], [26.5, -32.5, 0.5], [26, -76.5, -0.5], [-31, -12, 0], [52.5, -71, 0], [-55, -55, 0],
];

// the trodden paths (polylines): the main road from the house door to the square, and the branches to every zone
export const PATHS = {
  road:      [[-1, -1.6], [4, -6], [4.2, -16], [1, -30], [0, -45]],
  south:     [[-1, -1.6], [1.2, 3], [-2, 9], [2, 16], [0, 28]],
  market:    [[14, -60], [24, -60], [36, -59], [52, -61]],
  playground:[[-13, -56], [-24, -44], [-34, -38]],
  sledHill:  [[-10, -72], [-26, -80], [-38, -86]],
  rink:      [[4.2, -18], [18, -26], [32, -22]],
  north:     [[0, -75], [0, -90]],
  wishing:   [[8, -74], [24, -88], [32, -94]],
};

// the ten presents Santa dropped (session E): one per spot, hidden near something
export const GIFT_SPOTS = [
  [12, -9], [-21, 4], [-30, -22], [9, -38], [-36, -66], [27, -71], [48, -46], [-52, -94], [22, -104], [47, -98],
];

// the house's room, built away from the village (going in or out is a cut). The boy starts the story at `start`.
export const INTERIOR = { x: 0, z: 240, w: 26, d: 16, start: [-6, 238] };
INTERIOR.walk = { x0: INTERIOR.x - INTERIOR.w / 2 + 1, x1: INTERIOR.x + INTERIOR.w / 2 - 1, z0: INTERIOR.z - INTERIOR.d / 2 + 1, z1: INTERIOR.z + INTERIOR.d / 2 + 4 };

export const inZone = (x, z, m = 0) => Object.values(ZONES).some((Z) => inRect(Z, x, z, m));
const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
export const pathDist = (x, z) => { let d = Infinity; for (const p of Object.values(PATHS)) for (let i = 1; i < p.length; i++) d = Math.min(d, segDist(x, z, p[i - 1], p[i])); return d; };
export const lotDist = (x, z) => Math.min(...LOTS.map(([lx, lz]) => Math.hypot(x - lx, z - (lz - 3.5))));
