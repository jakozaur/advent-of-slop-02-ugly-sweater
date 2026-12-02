import type { Painter } from '../painter';
import type { Creature } from '../types';

const PINK = '#f7a6b8';
const PINK_DARK = '#d9788f';
const NOSE = '#ffc4d0';
const BAG = '#a8688c';
const WHITE = '#ffffff';
const BLACK = '#17171c';
const MOUTH = '#7a1f3d';

const blobfish: Creature = {
  id: 'blobfish',
  name: 'Exhausted blobfish',
  order: 70,
  // Mostly face: the "torso" is the sagging lower third of the blob, under the frown.
  rig: {
    crown: { x: 32, y: 15, w: 18, tilt: 0 },
    face: { x: 32, y: 30, w: 30, h: 26 },
    chin: { x: 32, y: 44, w: 22 },
    torso: { x: 32, y: 51, w: 32, h: 15 },
    handL: { x: 10, y: 47 },
    handR: { x: 54, y: 47 },
    feet: { x: 32, y: 60, w: 30 },
    headgear: 'none',
  },
  body(p: Painter): void {
    // Tiny useless fins.
    for (const s of [-1, 1]) {
      p.poly(
        [
          [32 + s * 16, 43],
          [32 + s * 23, 46],
          [32 + s * 17, 50],
        ],
        PINK_DARK,
      );
      p.ellipse(32 + s * 7, 59, 4.5, 1.6, PINK_DARK);
    }
    // The blob: a dome that has given up and spread at the bottom.
    p.ellipse(32, 31, 16, 16.5, PINK);
    p.ellipse(32, 46, 18.5, 12.5, PINK);
    p.rect(14, 46, 36, 12.5, PINK);
    // Saggy fold.
    p.bezier(17, 52, 32, 57, 47, 52, 1, PINK_DARK);
  },
  face(p: Painter): void {
    // Eyes: half shut, with bags.
    for (const s of [-1, 1]) {
      const ex = 32 + s * 9.5;
      p.ellipse(ex, 27.6, 3.6, 2.4, BAG);
      p.circle(ex, 24.5, 3, WHITE);
      p.circle(ex, 25.3, 1.4, BLACK);
      // Heavy lid, drooping outward.
      p.poly(
        [
          [ex - 3.6, 21],
          [ex + 3.6, 21],
          [ex + 3.6, 24.4 + s * 0.9],
          [ex - 3.6, 24.4 - s * 0.9],
        ],
        PINK_DARK,
      );
    }
    // The frown, wide and final.
    p.bezier(20.5, 43.5, 32, 35, 43.5, 43.5, 1.8, MOUTH);
    // The nose: huge, drooping over the mouth.
    p.ellipse(32, 30.5, 6.2, 7, NOSE);
    p.bezier(27, 33.5, 32, 40, 37, 33.5, 1, PINK_DARK);
  },
};

export default blobfish;
