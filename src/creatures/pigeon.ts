import type { Painter } from '../painter';
import type { Creature } from '../types';

const GREY = '#a3adbd';
const GREY_LIGHT = '#cfd6e0';
const GREY_DARK = '#596274';
const GREEN = '#12c06a';
const PURPLE = '#a436d6';
const ORANGE = '#ff7a00';
const PINK = '#ff5c8a';
const WHITE = '#ffffff';
const BLACK = '#17171c';

const pigeon: Creature = {
  id: 'pigeon',
  name: 'Judgmental pigeon',
  order: 30,
  rig: {
    crown: { x: 32, y: 14.5, w: 13, tilt: 0 },
    face: { x: 32, y: 22.5, w: 17, h: 15 },
    chin: { x: 32, y: 30.5, w: 11 },
    torso: { x: 32, y: 46, w: 25, h: 22 },
    handL: { x: 17, y: 48 },
    handR: { x: 47, y: 48 },
    feet: { x: 32, y: 59.5, w: 22 },
    headgear: 'none',
  },
  body(p: Painter): void {
    // Tail feathers, peeking out behind.
    p.poly(
      [
        [36, 50],
        [50, 56],
        [46, 60],
        [34, 57],
      ],
      GREY_DARK,
    );
    // Legs and three-toed feet.
    for (const s of [-1, 1]) {
      const fx = 32 + s * 6;
      p.line(fx, 55, fx, 59, 1.6, PINK);
      p.line(fx - 3.5, 59.3, fx + 3.5, 59.3, 1.2, PINK);
      p.line(fx, 57.8, fx, 59.3, 1.2, PINK);
    }
    // Plump body.
    p.ellipse(32, 46, 12, 11, GREY);
    p.ellipse(32, 48, 7, 7.5, GREY_LIGHT);
    // Folded wings with the two dark bars.
    for (const s of [-1, 1]) {
      p.ellipse(32 + s * 11.5, 45.5, 4.2, 9.5, GREY_DARK, s * 0.22);
      p.rect(32 + s * 12.5 - 2.5, 46.4, 5, 1.6, BLACK);
      p.rect(32 + s * 12 - 2.5, 49.8, 5, 1.6, BLACK);
    }
    // Neck: petrol-station iridescence.
    p.ellipse(32, 33.5, 8.5, 6, GREEN);
    p.ellipse(32, 36.5, 9.5, 3.2, PURPLE);
    // Shimmer: each colour flecks the other.
    for (const x of [27, 31, 35]) p.rect(x, 32.4, 2, 0.9, PURPLE);
    for (const x of [25, 29, 33, 37]) p.rect(x, 36.6, 2, 0.9, GREEN);
    // Small head.
    p.circle(32, 22.5, 8, GREY);
  },
  face(p: Painter): void {
    // The neck sheen climbs onto the cheeks, so it survives a coat.
    p.ellipse(32, 28.8, 7.4, 2.8, GREEN);
    for (const x of [25.5, 28, 35, 37.5]) p.rect(x, 28.7, 1.5, 0.84, PURPLE);
    for (const x of [27, 35.5]) p.rect(x, 29.6, 2, 0.84, PURPLE);
    for (const s of [-1, 1]) {
      const ex = 32 + s * 4.6;
      // Orange eyes, tiny pupils.
      p.circle(ex, 21.6, 3, ORANGE);
      p.rect(ex - 0.5 - s * 0.6, 21.4, 1.6, 1.7, BLACK);
      // Flat lids and a ruler-straight brow: it saw what you did.
      p.rect(ex - 3.2, 18.4, 6.4, 2.2, GREY);
      p.rect(ex - 3.4, 19.7, 6.8, 0.9, BLACK);
    }
    // Beak, with the white cere on top.
    p.poly(
      [
        [29.6, 24.5],
        [34.4, 24.5],
        [32, 30.4],
      ],
      BLACK,
    );
    p.ellipse(32, 24.6, 2.9, 1.4, WHITE);
  },
};

export default pigeon;
