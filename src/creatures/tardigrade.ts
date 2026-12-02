import type { Painter } from '../painter';
import type { Creature } from '../types';

const SKIN = '#e9c49a';
const SKIN_DARK = '#b98652';
const SNOUT = '#f6dfc2';
const CLAW = '#4a2f1a';
const BLACK = '#17171c';
const SHAFT = '#7a4a22';
const STEEL = '#5d6470';
const FLETCH = '#ff2e4d';
const WOUND = '#b0303c';

const tardigrade: Creature = {
  id: 'tardigrade',
  name: 'Indestructible tardigrade',
  order: 100,
  rig: {
    crown: { x: 32, y: 14, w: 14, tilt: 0 },
    face: { x: 32, y: 23, w: 18, h: 13 },
    chin: { x: 32, y: 30.5, w: 12 },
    torso: { x: 32, y: 44, w: 24, h: 24 },
    handL: { x: 15, y: 36 },
    handR: { x: 49, y: 36 },
    feet: { x: 32, y: 60, w: 26 },
    headgear: 'none',
  },
  body(p: Painter): void {
    // Eight stubby legs, four a side, each ending in claws. The last pair is what it stands on.
    const legs: readonly (readonly [number, number, number, number])[] = [
      [11, 35, 16, 36.5],
      [12, 42, 17.5, 41],
      [12, 48, 17.5, 49],
      [7, 54, 10, 58],
    ];
    for (const s of [-1, 1]) {
      for (const [x0, y0, dx, y1] of legs) {
        const tx = 32 + s * dx;
        p.line(32 + s * x0, y0, tx, y1, 4.6, SKIN);
        // Three claws per leg, each one stitch thick with a gap between, or they knit into a blob.
        const down = y1 > 55;
        for (const a of [-2, 0, 2]) {
          if (down) p.rect(Math.floor(tx) + a, y1 + 1.4, 1, 2, CLAW);
          else p.rect(s > 0 ? tx + 1.5 : tx - 4, y1 + a * 0.9 - 0.42, 2.5, 0.84, CLAW);
        }
      }
    }
    // Four fat segments.
    p.ellipse(32, 36, 12, 6.5, SKIN);
    p.ellipse(32, 42.5, 13.5, 6.5, SKIN);
    p.ellipse(32, 49, 13, 6.5, SKIN);
    p.ellipse(32, 54.5, 10.5, 5, SKIN);
    for (const [y, w] of [
      [39.5, 11],
      [46, 12],
      [52, 10.5],
    ] as const) {
      p.bezier(32 - w, y - 1, 32, y + 1.5, 32 + w, y - 1, 0.8, SKIN_DARK);
    }
    // Head, with the first fold behind it.
    p.ellipse(32, 23, 10.5, 9, SKIN);
    p.bezier(23, 30.5, 32, 33.5, 41, 30.5, 0.8, SKIN_DARK);
  },
  face(p: Painter): void {
    // Tube snout with a round sucker mouth.
    p.circle(32, 25.5, 4, SNOUT);
    p.circle(32, 25.5, 2.6, SKIN_DARK);
    p.circle(32, 25.5, 1.4, BLACK);
    // Tiny eyes, set wide. Nothing behind them but peace.
    p.circle(24.5, 20.5, 1, BLACK);
    p.circle(39.5, 20.5, 1, BLACK);
    // Brow fold: the head is one more fat segment.
    p.bezier(25.5, 17.6, 32, 16, 38.5, 17.6, 0.8, SKIN_DARK);
    // Indestructible: an arrow clean through the head, and it has not noticed.
    p.rect(15, 18.5, 7, 0.84, SHAFT);
    p.rect(42, 18.5, 6, 0.84, SHAFT);
    p.poly(
      [
        [47, 16.2],
        [51.6, 18.95],
        [47, 21.6],
      ],
      STEEL,
    );
    for (const x of [13, 15]) {
      p.rect(x, 17.7, 2, 0.84, FLETCH);
      p.rect(x, 19.4, 2, 0.84, FLETCH);
    }
    p.dot(22.5, 18.9, WOUND);
    p.dot(41.5, 18.9, WOUND);
  },
};

export default tardigrade;
