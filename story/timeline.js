// The story's clock, in seconds from the first frame (the harness's fixed clock: restart(); step(t) shows any moment).
// One source for every chapter, the text cards and the music: retime a scene here and everything follows.
export const T = {
  s01: [0, 18],      // An Ordinary Winter Evening         (ch1, session A)
  s02: [18, 55],     // Preparing for Christmas            (ch1, session A)
  s03: [55, 75],     // Waiting for Midnight               (ch1, session A)
  s04: [75, 95],     // Christmas Has Arrived              (ch2, session B)
  s05: [95, 123],    // Santa Claus Appears                (ch2, session B)
  s06: [123, 160],   // A Village Full of Happiness        (ch3, session D)
  s07: [160, 205],   // A Christmas Message                (ch3, session D)
};
export const MIDNIGHT = 75;     // the clock strikes twelve: bells, fireworks
export const MUSIC = 108;       // the main Christmas music begins as the glowing snowflakes fall
export const END = 205;         // the story hands over to exploration
export const SCENES = [
  ['s01', 'An Ordinary Winter Evening'], ['s02', 'Preparing for Christmas'], ['s03', 'Waiting for Midnight'],
  ['s04', 'Christmas Has Arrived'], ['s05', 'Santa Claus Appears'], ['s06', 'A Village Full of Happiness'], ['s07', 'A Christmas Message'],
];
export const sceneAt = (t) => SCENES.find(([k]) => t >= T[k][0] && t < T[k][1]) || SCENES[SCENES.length - 1];
