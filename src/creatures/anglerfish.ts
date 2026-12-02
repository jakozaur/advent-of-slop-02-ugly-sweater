import type { Painter } from '../painter';
import type { Creature } from '../types';

const SKIN = '#3a2f6b';
const SKIN_DARK = '#241c47';
const BELLY = '#6a5aa8';
const FIN = '#1fb5a8';
const MOUTH = '#5c0a1c';
const LIPS = '#ff2e6e';
const LID = '#ff7ac0';
const GLOW = '#ffe94a';
const WHITE = '#ffffff';
const BLACK = '#17171c';

const anglerfish: Creature = {
  id: 'anglerfish',
  name: 'Seductive anglerfish',
  order: 80,
  rig: {
    crown: { x: 32, y: 14, w: 14, tilt: 0 },
    face: { x: 32, y: 26, w: 28, h: 22 },
    chin: { x: 32, y: 38, w: 14 },
    torso: { x: 32, y: 47, w: 20, h: 18 },
    handL: { x: 17, y: 45 },
    handR: { x: 47, y: 45 },
    feet: { x: 32, y: 60, w: 22 },
    headgear: 'none',
  },
  body(p: Painter): void {
    // Tail fin, splayed on the floor: it stands on this.
    p.poly(
      [
        [32, 52],
        [20, 60],
        [26, 58.5],
        [32, 60],
        [38, 58.5],
        [44, 60],
      ],
      FIN,
    );
    // Body tapers from the huge head down to the tail.
    p.poly(
      [
        [21, 34],
        [43, 34],
        [36, 56],
        [28, 56],
      ],
      SKIN,
    );
    p.ellipse(32, 46, 5, 8, BELLY);
    // Pectoral fins, held like hands on hips.
    for (const s of [-1, 1]) {
      p.poly(
        [
          [32 + s * 8, 41],
          [32 + s * 16, 42],
          [32 + s * 15, 48],
          [32 + s * 9, 46],
        ],
        FIN,
      );
    }
    // Head: most of the fish.
    p.ellipse(32, 26, 15, 12, SKIN);
    // Warts, because deep sea.
    p.circle(20.5, 24.5, 1, SKIN_DARK);
    p.circle(44.5, 19.5, 1, SKIN_DARK);
  },
  face(p: Painter): void {
    // The gape, and the underbite: the lower jaw sticks out past the upper lip.
    p.ellipse(32, 31.5, 11.5, 4.6, MOUTH);
    p.bezier(20, 28.5, 32, 25.5, 44, 28.5, 1.3, LIPS);
    p.bezier(19, 31, 32, 42, 45, 31, 2.6, BELLY);
    // Needle teeth, one stitch wide. Lower ones are long and overshoot the lip.
    for (const [x, h] of [
      [22, 3],
      [25, 5],
      [28, 6.5],
      [31, 5.5],
      [34, 7],
      [37, 5.5],
      [40, 4],
      [42, 2.5],
    ] as const) {
      const base = 35.6 - Math.abs(x + 0.5 - 32) * Math.abs(x + 0.5 - 32) * 0.036;
      p.rect(x, base - h, 1, h, WHITE);
    }
    for (const x of [23.5, 26.5, 29.5, 32.5, 35.5, 38.5]) p.rect(x, 28, 1, 1.8, WHITE);
    // Bedroom eyes: heavy pink lids, lashes, pupils rolled towards you.
    for (const s of [-1, 1]) {
      const ex = 32 + s * 7;
      p.circle(ex, 21, 3.6, LID);
      p.ellipse(ex, 22.8, 3.4, 2, WHITE);
      p.rect(ex, 21.2, 2, 2.4, BLACK);
      // Lashes, flicked outwards.
      p.line(ex + s * 3.4, 19.4, ex + s * 6, 17, 0.6, BLACK);
      p.line(ex + s * 4, 21.4, ex + s * 6.6, 20.6, 0.6, BLACK);
    }
    // The lure: curves off to the viewer's left, so a hat still fits on the crown.
    p.bezier(23, 16, 21, 3, 10, 7, 1.2, BELLY);
    p.line(10, 7, 9, 10, 1.2, BELLY);
    p.circle(9, 13, 3.4, GLOW);
    p.circle(9, 13, 1.5, WHITE);
  },
};

export default anglerfish;
