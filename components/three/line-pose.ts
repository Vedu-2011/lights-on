/** What the scroll timelines change on the power line. The render loop only reads it. (No three.js import in this file.) */
export interface LinePose {
  lit: number; // how far the power has come: 0 = every glass disc dark, 1 = all six lit
  turn: number; // roll around the long axis, in radians
}
/** The pose of the still picture too, so the live line can take its place without a jump. */
export const REST: Readonly<LinePose> = { lit: 0.52, turn: 0 };
