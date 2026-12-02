import type { Painter } from '../painter';
import type { Creature } from '../types';

const FUR = '#8d8d94';
const FUR_DARK = '#5f5f68';
const PINK = '#f29bb0';
const PINK_DARK = '#c9607d';
const WHITE = '#ffffff';
const BLACK = '#17171c';
const BELLY = '#b9b9bf';
const TOOTH = '#ffe066';
const TOOTH_DARK = '#c99a1e';

const rat: Creature = {
  id: 'rat',
  name: 'Dumpster rat',
  order: 10,
  rig: {
    crown: { x: 32, y: 14, w: 14, tilt: 0 },
    face: { x: 32, y: 24, w: 18, h: 14 },
    chin: { x: 32, y: 32, w: 12 },
    torso: { x: 32, y: 45, w: 24, h: 24 },
    handL: { x: 17, y: 44 },
    handR: { x: 47, y: 44 },
    feet: { x: 32, y: 59, w: 26 },
    headgear: 'side-ears',
  },
  body(p: Painter): void {
    // Tail: long, bald, ringed, and far too visible.
    p.bezier(42, 54, 60, 58, 56, 40, 2.2, PINK);
    p.bezier(56, 40, 54, 32, 60, 30, 1.8, PINK);
    for (const [x, y] of [
      [47.5, 55.5],
      [52.5, 54],
      [56, 50],
      [56.5, 45],
      [56, 40],
      [56, 35],
    ] as const) {
      p.rect(x - 1, y, 2.4, 0.84, PINK_DARK);
    }
    // Ears: smaller than a mouse's, and the right one lost an argument.
    for (const s of [-1, 1]) {
      const cx = 32 + s * 12.5;
      const cy = 16.5;
      const rim: [number, number][] = [];
      for (let i = 0; i < 24; i++) {
        // The bite: a notch in the top outer edge of the right ear.
        const a = (i / 24) * Math.PI * 2;
        const r = s > 0 && i === 21 ? 1.8 : 5.4;
        rim.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      p.poly(rim, FUR_DARK);
      p.circle(cx - s * 0.6, cy + 0.6, 2.9, PINK);
    }
    // Body, a pear.
    p.ellipse(32, 46, 12.5, 13, FUR);
    p.ellipse(32, 48, 7.5, 9, BELLY);
    // Head: a wedge that narrows into a long snout, nose first.
    p.ellipse(32, 21.5, 10.5, 8, FUR);
    p.poly(
      [
        [22.5, 23],
        [41.5, 23],
        [35.5, 31.5],
        [28.5, 31.5],
      ],
      FUR,
    );
    // Arms and hands.
    for (const s of [-1, 1]) {
      p.line(32 + s * 10, 40, 32 + s * 15, 44, 3, FUR_DARK);
      p.circle(32 + s * 15.5, 44.5, 1.6, PINK);
    }
    // Feet.
    for (const s of [-1, 1]) p.ellipse(32 + s * 7, 58.5, 5, 1.8, PINK);
  },
  face(p: Painter): void {
    // Long pale snout, nose at the very tip.
    p.ellipse(32, 26.6, 4.4, 4.8, BELLY);
    p.ellipse(32, 26.4, 2.4, 1.6, PINK_DARK);
    p.dot(31, 25.8, PINK);
    // Eyes: beady, red-rimmed, and not the same size. It has not slept since the bins were moved.
    p.circle(26.4, 19.8, 2.9, PINK_DARK);
    p.circle(26.4, 19.8, 2.2, WHITE);
    p.rect(26.4, 19.6, 1.6, 1.7, BLACK);
    p.circle(37.4, 20.2, 2.2, PINK_DARK);
    p.circle(37.4, 20.2, 1.5, WHITE);
    p.dot(36.6, 20.2, BLACK);
    // Buck teeth, the colour of a smoker's ceiling.
    p.rect(30, 28.6, 4, 3.6, TOOTH);
    p.rect(32, 29, 0.6, 3.2, TOOTH_DARK);
    // Whiskers, bent.
    for (const s of [-1, 1]) {
      p.line(32 + s * 4.5, 27, 32 + s * 13, 25, 0.6, BLACK);
      p.line(32 + s * 4.5, 28.4, 32 + s * 12.5, 30.4, 0.6, BLACK);
    }
  },
};

export default rat;
